const express = require('express');
const router = express.Router();
const { query, get, run, getDefaultDomain, getConfig, queueBotSync, logBotAudit } = require('../db');

const botProfileCache = new Map();

async function fetchBotDiscordProfile(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const cached = botProfileCache.get(token);
  if (cached && Date.now() - cached.ts < 60000) return cached.profile;
  try {
    const resp = await fetch('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bot ${token.trim()}` }
    });
    if (!resp.ok) return null;
    const u = await resp.json();
    const avatarUrl = u.avatar
      ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith('a_') ? 'gif' : 'png'}?size=128`
      : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(u.id || '0') >> 22n) % 6}.png`;
    const profile = { id: u.id, username: u.username || u.global_name || 'Bot', avatarUrl };
    botProfileCache.set(token, { profile, ts: Date.now() });
    return profile;
  } catch {
    return null;
  }
}

function parseExtra(raw) {
  try { return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}

// List bots
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    const { scope = 'user' } = req.query;

    const rawBots = query(
      isAdmin && scope === 'all'
        ? 'SELECT id, botnumber, lastsavedname, server_id, user_id, prefix, domain, activity, verification_type, token, extra_settings FROM autosecure ORDER BY id ASC'
        : 'SELECT id, botnumber, lastsavedname, server_id, user_id, prefix, domain, activity, verification_type, token, extra_settings FROM autosecure WHERE user_id = ? ORDER BY id ASC',
      isAdmin && scope === 'all' ? [] : [userId]
    );

    const bots = await Promise.all(rawBots.map(async (b) => {
      const extra = parseExtra(b.extra_settings);
      const prof = await fetchBotDiscordProfile(b.token);
      if (prof?.username && prof.username !== b.lastsavedname) {
        try { run('UPDATE autosecure SET lastsavedname = ? WHERE id = ?', [prof.username, b.id]); } catch (_) {}
      }
      return {
        id: b.id,
        botnumber: b.botnumber,
        lastsavedname: prof?.username || b.lastsavedname,
        avatarUrl: prof?.avatarUrl || '',
        isRunning: extra.is_running !== false,
        server_id: b.server_id,
        user_id: b.user_id,
        prefix: b.prefix,
        domain: b.domain,
        activity: b.activity,
        verification_type: b.verification_type
      };
    }));

    // Slots info
    const slotsRow = get('SELECT slots FROM slots WHERE user_id = ?', [userId]);
    const maxSlots = slotsRow?.slots || 1;

    res.json({
      success: true,
      data: {
        bots,
        usedSlots: bots.length,
        maxSlots,
        defaultDomain: getDefaultDomain()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add new bot
router.post('/', (req, res) => {
  try {
    const userId = req.user.id;
    const defaultDomain = getDefaultDomain();
    const { token, prefix = 'cat', domain = defaultDomain, server_id = '', activity = '' } = req.body;

    if (!token) {
      return res.status(400).json({ success: false, error: 'Bot token is required' });
    }

    // Check user slots
    const slotsRow = get('SELECT slots FROM slots WHERE user_id = ?', [userId]);
    const maxSlots = slotsRow?.slots || 1;
    const currentBots = get('SELECT COUNT(*) as count FROM autosecure WHERE user_id = ?', [userId])?.count || 0;

    if (currentBots >= maxSlots && !req.user.isAdmin) {
      return res.status(400).json({
        success: false,
        error: `Slot limit reached (${currentBots}/${maxSlots}). Contact administrator to upgrade bot slots.`
      });
    }

    const nextBotNumber = currentBots + 1;
    const nowEpoch = Math.floor(Date.now() / 1000);

    run(
      `INSERT INTO autosecure (
        botnumber, user_id, token, prefix, domain, server_id, activity, creationdate
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [nextBotNumber, userId, token.trim(), prefix.trim(), domain.trim(), server_id.trim(), activity.trim(), nowEpoch]
    );

    queueBotSync('start_bot', userId, nextBotNumber);
    res.json({ success: true, message: `Bot #${nextBotNumber} added and queued to start!` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update bot activity
router.put('/:id/activity', (req, res) => {
  try {
    const { id } = req.params;
    const { activity } = req.body;

    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });

    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to edit this bot' });
    }

    run('UPDATE autosecure SET activity = ? WHERE id = ?', [activity || '', id]);
    queueBotSync('update_activity', bot.user_id, bot.botnumber || 1, { activity: activity || '' });
    res.json({ success: true, message: 'Bot activity updated and synced' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete bot
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });

    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to delete this bot' });
    }

    run('DELETE FROM autosecure WHERE id = ?', [id]);
    queueBotSync('stop_bot', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, message: 'Bot deleted and stopped' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Stop bot on the running bot engine
router.post('/:id/stop', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    const extra = parseExtra(bot.extra_settings);
    extra.is_running = false;
    run('UPDATE autosecure SET extra_settings = ? WHERE id = ?', [JSON.stringify(extra), id]);
    queueBotSync('stop_bot', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, isRunning: false, message: `Bot #${bot.botnumber || 1} stopped` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start bot on the running bot engine
router.post('/:id/start', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    const extra = parseExtra(bot.extra_settings);
    extra.is_running = true;
    run('UPDATE autosecure SET extra_settings = ? WHERE id = ?', [JSON.stringify(extra), id]);
    queueBotSync('start_bot', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, isRunning: true, message: `Bot #${bot.botnumber || 1} starting` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Sync slash commands on the running bot
router.post('/:id/sync-commands', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    queueBotSync('sync_commands', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, message: `Slash command sync queued for Bot #${bot.botnumber || 1}` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send verification embed to configured channel
router.post('/:id/send-verify', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    const channelId = String(req.body?.channelId || bot.notification_channel || '').trim();
    if (!channelId) {
      return res.status(400).json({ success: false, error: 'Set a Verify / Notification channel ID first.' });
    }
    queueBotSync('send_verify', bot.user_id, bot.botnumber || 1, { channelId });
    res.json({ success: true, message: `Verification embed dispatch queued to #${channelId}` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Apply server template (autosetup)
router.post('/:id/apply-template', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    const { templateId = 'bare_logs', gamePreset = 'bedwars', keepChannels = '', keepRoles = '', serverId = '' } = req.body || {};
    const targetGuild = String(serverId || bot.server_id || '').trim();
    if (!targetGuild) {
      return res.status(400).json({ success: false, error: 'Primary Server ID is required before applying a template.' });
    }

    let extra = {};
    try { extra = bot.extra_settings ? JSON.parse(bot.extra_settings) : {}; } catch (_) {}
    extra.last_template = { templateId, gamePreset, appliedAt: Date.now() };
    run('UPDATE autosecure SET extra_settings = ?, server_id = ? WHERE id = ?', [JSON.stringify(extra), targetGuild, id]);

    queueBotSync('apply_template', bot.user_id, bot.botnumber || 1, {
      serverId: targetGuild,
      templateId,
      gamePreset,
      keepChannels: String(keepChannels || ''),
      keepRoles: String(keepRoles || '')
    });
    res.json({ success: true, message: `Template "${templateId}" (${gamePreset}) queued for server ${targetGuild}` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Import bot config JSON
router.post('/:id/import-config', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }
    const incoming = req.body?.config || req.body || {};
    if (!incoming || typeof incoming !== 'object') {
      return res.status(400).json({ success: false, error: 'Invalid JSON configuration object' });
    }
    const allowedBool = [
      'auto_secure', 'changeprimary', 'change_ign', 'multiplayer', 'oauthapps',
      'removedevices', 'changegamertag', 'signout', 'autoquarantine', 'checkban',
      'claiming', 'changedob', 'changename', 'changepfp', 'changelanguage',
      'secureifnomc', 'addzyger', 'subscribemail', 'validateusername', 'exploit', 'blacklistemails'
    ];
    const allowedStr = [
      'prefix', 'activity', 'server_id', 'domain', 'aftersecure', 'ping', 'dob',
      'name', 'pfp', 'language', 'webhook', 'verifymsg', 'oauth_link',
      'logs_channel', 'notification_channel', 'hits_channel', 'users_channel',
      'high_value_channel', 'claim_role'
    ];
    const sets = [];
    const params = [];
    for (const c of allowedBool) {
      if (c in incoming) { sets.push(`${c} = ?`); params.push(incoming[c] ? 1 : 0); }
    }
    for (const c of allowedStr) {
      if (c in incoming) { sets.push(`${c} = ?`); params.push(String(incoming[c] ?? '').trim()); }
    }
    if (incoming.extra && typeof incoming.extra === 'object') {
      sets.push('extra_settings = ?');
      params.push(JSON.stringify(incoming.extra));
    }
    if (!sets.length) {
      return res.status(400).json({ success: false, error: 'No recognized settings fields in imported JSON' });
    }
    params.push(id);
    run(`UPDATE autosecure SET ${sets.join(', ')} WHERE id = ?`, params);
    queueBotSync('reload_config', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, message: 'Configuration imported and synced to bot' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Restart bot on the running bot engine
router.post('/:id/restart', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });

    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to restart this bot' });
    }

    const extra = parseExtra(bot.extra_settings);
    extra.is_running = true;
    run('UPDATE autosecure SET extra_settings = ? WHERE id = ?', [JSON.stringify(extra), id]);
    queueBotSync('restart_bot', bot.user_id, bot.botnumber || 1);
    res.json({ success: true, isRunning: true, message: `Restarting Bot #${bot.botnumber || 1}` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export bot config
router.get('/:id/config', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });

    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    // Mask sensitive token
    const safeBot = {
      ...bot,
      token: bot.token ? `${bot.token.substring(0, 10)}...` : ''
    };

    res.json({ success: true, config: safeBot });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get full Discord-/bots-equivalent settings & blacklists for a specific bot
router.get('/:id/settings', async (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const botNum = bot.botnumber || 1;
    const blacklistedUsers = query(
      'SELECT id, user_id FROM blacklisted WHERE client_id = ? AND (botnumber = ? OR botnumber IS NULL)',
      [bot.user_id, botNum]
    );
    const blacklistedEmails = query(
      'SELECT id, email FROM blacklistedemails WHERE client_id = ? AND (botnumber = ? OR botnumber IS NULL)',
      [bot.user_id, botNum]
    );
    const claimUsers = query(
      'SELECT id, child, addedby, claiming FROM users WHERE user_id = ? AND (botnumber = ? OR botnumber IS NULL)',
      [bot.user_id, botNum]
    );

    const cfg = getConfig() || {};
    let clientId = '';
    try {
      if (bot.token && bot.token.includes('.')) {
        const decoded = Buffer.from(bot.token.split('.')[0], 'base64').toString('utf8');
        if (/^\d{17,20}$/.test(decoded)) clientId = decoded;
      }
    } catch (_) {}

    const extra = parseExtra(bot.extra_settings);
    const prof = await fetchBotDiscordProfile(bot.token);

    const safeBot = {
      ...bot,
      lastsavedname: prof?.username || bot.lastsavedname,
      avatarUrl: prof?.avatarUrl || '',
      isRunning: extra.is_running !== false,
      token: bot.token ? `${bot.token.slice(0, 8)}...${bot.token.slice(-4)}` : '',
      hasToken: Boolean(bot.token),
      clientId: prof?.id || clientId,
      extra
    };

    res.json({
      success: true,
      data: {
        bot: safeBot,
        blacklistedUsers,
        blacklistedEmails,
        claimUsers,
        availableDomains: Array.isArray(cfg.domains) ? cfg.domains : [getDefaultDomain()].filter(Boolean)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update bot settings (Identity, Autosecure modules/profile, Phisher/channels) and sync to running bot
router.put('/:id/settings', (req, res) => {
  try {
    const { id } = req.params;
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    const body = req.body || {};
    const boolCols = [
      'auto_secure', 'changeprimary', 'change_ign', 'multiplayer', 'oauthapps',
      'removedevices', 'changegamertag', 'signout', 'autoquarantine', 'checkban',
      'claiming', 'changedob', 'changename', 'changepfp', 'changelanguage',
      'secureifnomc', 'addzyger', 'subscribemail', 'validateusername', 'exploit',
      'blacklistemails'
    ];
    const strCols = [
      'prefix', 'activity', 'server_id', 'postserver', 'domain', 'aftersecure',
      'ping', 'dob', 'name', 'pfp', 'language', 'webhook', 'verifymsg', 'oauth_link',
      'logs_channel', 'notification_channel', 'hits_channel', 'users_channel',
      'high_value_channel', 'claim_role'
    ];
    const intCols = ['verification_type', 'high_value_threshold'];

    const sets = [];
    const params = [];

    for (const col of boolCols) {
      if (Object.prototype.hasOwnProperty.call(body, col)) {
        sets.push(`${col} = ?`);
        params.push(body[col] ? 1 : 0);
      }
    }
    for (const col of strCols) {
      if (Object.prototype.hasOwnProperty.call(body, col)) {
        sets.push(`${col} = ?`);
        params.push(String(body[col] ?? '').trim());
      }
    }
    for (const col of intCols) {
      if (Object.prototype.hasOwnProperty.call(body, col)) {
        sets.push(`${col} = ?`);
        params.push(parseInt(body[col], 10) || 0);
      }
    }

    let tokenChanged = false;
    if (typeof body.token === 'string' && body.token.trim() && !body.token.includes('...')) {
      sets.push('token = ?');
      params.push(body.token.trim());
      tokenChanged = true;
    }

    if (body.extra && typeof body.extra === 'object') {
      let curExtra = {};
      try { curExtra = bot.extra_settings ? JSON.parse(bot.extra_settings) : {}; } catch (_) {}
      const mergedExtra = { ...curExtra, ...body.extra };
      sets.push('extra_settings = ?');
      params.push(JSON.stringify(mergedExtra));
    }

    if (!sets.length) {
      return res.status(400).json({ success: false, error: 'No valid settings fields provided' });
    }

    params.push(id);
    run(`UPDATE autosecure SET ${sets.join(', ')} WHERE id = ?`, params);

    const botNum = bot.botnumber || 1;
    logBotAudit(bot.user_id, botNum, tokenChanged ? 'token_updated' : 'settings_updated', req.user.id, `Updated ${sets.length} field(s)`);
    if (tokenChanged) {
      queueBotSync('restart_bot', bot.user_id, botNum);
    } else {
      if (Object.prototype.hasOwnProperty.call(body, 'activity')) {
        queueBotSync('update_activity', bot.user_id, botNum, { activity: String(body.activity || '') });
      }
      queueBotSync('reload_config', bot.user_id, botNum);
    }

    res.json({ success: true, message: tokenChanged ? 'Settings saved and bot restarting with new token' : 'Bot settings saved and synced to live bot' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Blacklisted Users for a bot
router.post('/:id/blacklist/users', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const targetId = String(req.body?.userId || '').trim();
    if (!targetId) return res.status(400).json({ success: false, error: 'Discord User ID is required' });

    const botNum = bot.botnumber || 1;
    const exists = get('SELECT id FROM blacklisted WHERE client_id = ? AND botnumber = ? AND user_id = ?', [bot.user_id, botNum, targetId]);
    if (!exists) {
      run('INSERT INTO blacklisted (botnumber, client_id, user_id) VALUES (?, ?, ?)', [botNum, bot.user_id, targetId]);
      queueBotSync('reload_config', bot.user_id, botNum);
    }
    res.json({ success: true, message: 'User added to bot blacklist' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/:id/blacklist/users/:targetId', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const botNum = bot.botnumber || 1;
    run('DELETE FROM blacklisted WHERE client_id = ? AND (botnumber = ? OR botnumber IS NULL) AND user_id = ?', [bot.user_id, botNum, req.params.targetId]);
    queueBotSync('reload_config', bot.user_id, botNum);
    res.json({ success: true, message: 'User removed from bot blacklist' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Blacklisted Emails for a bot
router.post('/:id/blacklist/emails', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ success: false, error: 'Email is required' });

    const botNum = bot.botnumber || 1;
    const exists = get('SELECT id FROM blacklistedemails WHERE client_id = ? AND botnumber = ? AND LOWER(email) = ?', [bot.user_id, botNum, email]);
    if (!exists) {
      run('INSERT INTO blacklistedemails (botnumber, client_id, email) VALUES (?, ?, ?)', [botNum, bot.user_id, email]);
      queueBotSync('reload_config', bot.user_id, botNum);
    }
    res.json({ success: true, message: 'Email added to bot blacklist' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/:id/blacklist/emails', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const email = String(req.body?.email || req.query?.email || '').trim().toLowerCase();
    const botNum = bot.botnumber || 1;
    run('DELETE FROM blacklistedemails WHERE client_id = ? AND (botnumber = ? OR botnumber IS NULL) AND LOWER(email) = ?', [bot.user_id, botNum, email]);
    queueBotSync('reload_config', bot.user_id, botNum);
    res.json({ success: true, message: 'Email removed from bot blacklist' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Real-time SSE stream for bot status & audit updates
router.get('/events/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendSnapshot = () => {
    try {
      const bots = query(
        req.user.isAdmin
          ? 'SELECT id, botnumber, user_id, lastsavedname, extra_settings FROM autosecure ORDER BY id ASC'
          : 'SELECT id, botnumber, user_id, lastsavedname, extra_settings FROM autosecure WHERE user_id = ? ORDER BY id ASC',
        req.user.isAdmin ? [] : [req.user.id]
      );
      const payload = bots.map(b => {
        const ex = parseExtra(b.extra_settings);
        const unclaimedRow = get('SELECT COUNT(*) AS cnt FROM unclaimed WHERE user_id = ?', [b.user_id]);
        return {
          id: b.id,
          botnumber: b.botnumber,
          online: ex._online === true,
          unclaimed: Number(unclaimedRow?.cnt || 0)
        };
      });
      res.write(`event: snapshot\ndata: ${JSON.stringify({ bots: payload, ts: Date.now() })}\n\n`);
    } catch (_) {}
  };

  sendSnapshot();
  const timer = setInterval(sendSnapshot, 5000);
  req.on('close', () => clearInterval(timer));
});

// Per-bot audit log & recent claims
router.get('/:id/audit', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const logs = query(
      'SELECT id, action, actor_id, details, created_at FROM bot_audit_logs WHERE bot_user_id = ? ORDER BY created_at DESC LIMIT 50',
      [bot.user_id]
    );
    const claims = query(
      'SELECT id, claimer_id, username, claim_mode, claimed_at FROM claim_logs WHERE bot_user_id = ? ORDER BY claimed_at DESC LIMIT 20',
      [bot.user_id]
    );
    res.json({ success: true, logs, claims });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export bot config JSON (without token)
router.get('/:id/export', (req, res) => {
  try {
    const bot = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!bot) return res.status(404).json({ success: false, error: 'Bot not found' });
    if (!req.user.isAdmin && bot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    const exportData = {
      auto_secure: bot.auto_secure,
      addzyger: bot.addzyger,
      signout: bot.signout,
      exploit: bot.exploit,
      oauthapps: bot.oauthapps,
      removedevices: bot.removedevices,
      subscribemail: bot.subscribemail,
      autoquarantine: bot.autoquarantine,
      changename: bot.changename,
      changedob: bot.changedob,
      changepfp: bot.changepfp,
      changelanguage: bot.changelanguage,
      change_ign: bot.change_ign,
      secureifnomc: bot.secureifnomc,
      checkban: bot.checkban,
      changegamertag: bot.changegamertag,
      multiplayer: bot.multiplayer,
      changeprimary: bot.changeprimary,
      domain: bot.domain,
      claiming: bot.claiming,
      verification_type: bot.verification_type,
      extra: parseExtra(bot.extra_settings)
    };
    res.json({ success: true, config: exportData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Clone config from another bot or imported JSON
router.post('/:id/clone', (req, res) => {
  try {
    const target = get('SELECT * FROM autosecure WHERE id = ?', [req.params.id]);
    if (!target) return res.status(404).json({ success: false, error: 'Target bot not found' });
    if (!req.user.isAdmin && target.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized' });

    let src = req.body?.config || null;
    if (!src && req.body?.source_bot_id) {
      const sourceBot = get('SELECT * FROM autosecure WHERE id = ?', [req.body.source_bot_id]);
      if (!sourceBot) return res.status(404).json({ success: false, error: 'Source bot not found' });
      if (!req.user.isAdmin && sourceBot.user_id !== req.user.id) return res.status(403).json({ success: false, error: 'Unauthorized source bot' });
      src = { ...sourceBot, extra: parseExtra(sourceBot.extra_settings) };
    }
    if (!src || typeof src !== 'object') {
      return res.status(400).json({ success: false, error: 'Provide source_bot_id or config JSON' });
    }

    const fields = [
      'auto_secure', 'addzyger', 'signout', 'exploit', 'oauthapps', 'removedevices',
      'subscribemail', 'autoquarantine', 'changename', 'changedob', 'changepfp', 'changelanguage',
      'change_ign', 'secureifnomc', 'checkban', 'changegamertag', 'multiplayer', 'changeprimary',
      'domain', 'claiming', 'verification_type'
    ];
    const sets = [];
    const params = [];
    for (const f of fields) {
      if (src[f] !== undefined) {
        sets.push(`${f} = ?`);
        params.push(src[f]);
      }
    }
    if (src.extra && typeof src.extra === 'object') {
      const cur = parseExtra(target.extra_settings);
      const merged = { ...cur, ...src.extra, _online: cur._online };
      sets.push('extra_settings = ?');
      params.push(JSON.stringify(merged));
    }

    if (sets.length) {
      params.push(target.id);
      run(`UPDATE autosecure SET ${sets.join(', ')} WHERE id = ?`, params);
      queueBotSync('reload_config', target.user_id, target.botnumber || 1);
      logBotAudit(target.user_id, target.botnumber || 1, 'config_cloned', req.user.id, `Cloned ${sets.length} setting(s)`);
    }

    res.json({ success: true, message: 'Configuration cloned and synced to bot' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
