const express = require('express');
const router = express.Router();
const { query, get, run, queueBotSync, getConfig } = require('../db');

const discordUserCache = new Map();

async function resolveDiscordUserProfile(userId, botToken = null) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) return { username: 'Unknown', displayName: 'Unknown', avatarUrl: null };

  const cached = discordUserCache.get(cleanId);
  if (cached && Date.now() - cached.fetchedAt < 10 * 60 * 1000) {
    return cached.profile;
  }

  const cfg = getConfig() || {};
  const token = botToken || (Array.isArray(cfg.tokens) && cfg.tokens[0]) || null;
  if (!token) {
    return { username: cleanId, displayName: `User ${cleanId.slice(-4)}`, avatarUrl: null };
  }

  try {
    const res = await fetch(`https://discord.com/api/v10/users/${encodeURIComponent(cleanId)}`, {
      headers: { Authorization: `Bot ${token}` }
    });
    if (res.ok) {
      const u = await res.json();
      const avUrl = u.avatar
        ? `https://cdn.discordapp.com/avatars/${cleanId}/${u.avatar}.png?size=128`
        : `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(cleanId) >> 22n) % 6}.png`;
      const profile = {
        username: u.username || cleanId,
        displayName: u.global_name || u.username || cleanId,
        avatarUrl: avUrl
      };
      discordUserCache.set(cleanId, { profile, fetchedAt: Date.now() });
      return profile;
    }
  } catch (_) {}

  const fallback = { username: cleanId, displayName: `User ${cleanId.slice(-4)}`, avatarUrl: null };
  discordUserCache.set(cleanId, { profile: fallback, fetchedAt: Date.now() });
  return fallback;
}

// --- EMBEDS ---
router.get('/embeds', (req, res) => {
  try {
    const userId = req.user.id;
    const { type } = req.query;

    if (type) {
      const embedRow = get('SELECT * FROM embeds WHERE user_id = ? AND type = ?', [userId, type]);
      let parsed = null;
      if (embedRow && embedRow.embed) {
        try {
          parsed = JSON.parse(embedRow.embed);
        } catch {
          parsed = embedRow.embed;
        }
      }
      return res.json({ success: true, custom: !!embedRow, embed: parsed, type });
    }

    const embeds = query('SELECT * FROM embeds WHERE user_id = ? ORDER BY id DESC', [userId]);
    const parsedEmbeds = embeds.map(e => {
      let parsed = null;
      try { parsed = JSON.parse(e.embed); } catch { parsed = e.embed; }
      return { ...e, embed: parsed };
    });
    res.json({ success: true, embeds: parsedEmbeds });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/embeds', (req, res) => {
  try {
    const userId = req.user.id;
    const { type = 'main', embed, botnumber = 1 } = req.body;

    if (!embed) return res.status(400).json({ success: false, error: 'Embed data required' });

    // Normalize embed data into Discord-compatible JSON
    let embedObj = typeof embed === 'string' ? JSON.parse(embed) : { ...embed };

    // Format color to int if given as hex string
    let colorInt = embedObj.color;
    if (typeof colorInt === 'string' && colorInt.startsWith('#')) {
      colorInt = parseInt(colorInt.slice(1), 16);
    }

    const discordEmbed = {
      type: 'rich',
      componentsV2: Boolean(embedObj.componentsV2),
      separator: embedObj.separator !== false,
      title: embedObj.title || '',
      description: embedObj.description || '',
      color: isNaN(colorInt) ? 0xF06BCB : colorInt
    };

    if (embedObj.authorName) {
      discordEmbed.author = {
        name: embedObj.authorName,
        iconURL: embedObj.authorIcon || undefined,
        icon_url: embedObj.authorIcon || undefined
      };
    } else if (embedObj.author) {
      discordEmbed.author = embedObj.author;
    }

    if (embedObj.thumbnail) {
      discordEmbed.thumbnail = typeof embedObj.thumbnail === 'object' ? embedObj.thumbnail : { url: embedObj.thumbnail };
    }

    if (embedObj.image) {
      discordEmbed.image = typeof embedObj.image === 'object' ? embedObj.image : { url: embedObj.image };
    }

    if (embedObj.footerText) {
      discordEmbed.footer = {
        text: embedObj.footerText,
        iconURL: embedObj.footerIcon || undefined,
        icon_url: embedObj.footerIcon || undefined
      };
    } else if (embedObj.footer) {
      discordEmbed.footer = embedObj.footer;
    }

    if (Array.isArray(embedObj.fields) && embedObj.fields.length > 0) {
      discordEmbed.fields = embedObj.fields.map(f => ({
        name: f.name || '',
        value: f.value || '',
        inline: !!f.inline
      }));
    }

    const embedStr = JSON.stringify(discordEmbed);
    const existing = get('SELECT id FROM embeds WHERE user_id = ? AND type = ?', [userId, type]);

    if (existing) {
      run('UPDATE embeds SET embed = ?, botnumber = ? WHERE id = ?', [embedStr, botnumber, existing.id]);
    } else {
      run('INSERT INTO embeds (user_id, type, embed, botnumber) VALUES (?, ?, ?, ?)', [userId, type, embedStr, botnumber]);
    }

    queueBotSync('reload_config', userId, botnumber);
    res.json({ success: true, message: `Embed configuration for "${type}" saved` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/embeds', (req, res) => {
  try {
    const userId = req.user.id;
    const type = req.query.type || req.body.type;
    if (!type) return res.status(400).json({ success: false, error: 'Embed type required' });

    run('DELETE FROM embeds WHERE user_id = ? AND type = ?', [userId, type]);
    res.json({ success: true, message: `Embed for "${type}" reset to default` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- BUTTONS ---
router.get('/buttons', (req, res) => {
  try {
    const userId = req.user.id;
    const buttons = query('SELECT * FROM buttons WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json({ success: true, buttons });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/buttons', (req, res) => {
  try {
    const userId = req.user.id;
    const { type = 'default', button, botnumber = 1 } = req.body;

    if (!button) return res.status(400).json({ success: false, error: 'Button data required' });

    const btnStr = typeof button === 'object' ? JSON.stringify(button) : button;
    const existing = get('SELECT id FROM buttons WHERE user_id = ? AND type = ? AND (botnumber = ? OR botnumber IS NULL)', [userId, type, botnumber]);

    if (existing) {
      run('UPDATE buttons SET button = ?, botnumber = ? WHERE id = ?', [btnStr, botnumber, existing.id]);
    } else {
      run('INSERT INTO buttons (user_id, type, button, botnumber) VALUES (?, ?, ?, ?)', [userId, type, btnStr, botnumber]);
    }

    queueBotSync('reload_config', userId, botnumber);
    res.json({ success: true, message: 'Button configuration saved and synced' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/buttons', (req, res) => {
  try {
    const userId = req.user.id;
    const type = req.query.type || req.body?.type;
    if (!type) return res.status(400).json({ success: false, error: 'Button type required' });
    run('DELETE FROM buttons WHERE user_id = ? AND type = ?', [userId, type]);
    res.json({ success: true, message: `Button for "${type}" reset to default` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- MODALS ---
router.get('/modals', (req, res) => {
  try {
    const userId = req.user.id;
    const modals = query('SELECT * FROM modals WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json({ success: true, modals });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/modals', (req, res) => {
  try {
    const userId = req.user.id;
    const { type = 'default', modal, botnumber = 1 } = req.body;

    if (!modal) return res.status(400).json({ success: false, error: 'Modal data required' });

    const modalStr = typeof modal === 'object' ? JSON.stringify(modal) : modal;
    const existing = get('SELECT id FROM modals WHERE user_id = ? AND type = ? AND (botnumber = ? OR botnumber IS NULL)', [userId, type, botnumber]);

    if (existing) {
      run('UPDATE modals SET modal = ?, botnumber = ? WHERE id = ?', [modalStr, botnumber, existing.id]);
    } else {
      run('INSERT INTO modals (user_id, type, modal, botnumber) VALUES (?, ?, ?, ?)', [userId, type, modalStr, botnumber]);
    }

    queueBotSync('reload_config', userId, botnumber);
    res.json({ success: true, message: 'Modal configuration saved and synced' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/modals', (req, res) => {
  try {
    const userId = req.user.id;
    const type = req.query.type || req.body?.type;
    if (!type) return res.status(400).json({ success: false, error: 'Modal type required' });
    run('DELETE FROM modals WHERE user_id = ? AND type = ?', [userId, type]);
    res.json({ success: true, message: `Modal for "${type}" reset to default` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- PRESETS ---
router.get('/presets', (req, res) => {
  try {
    const userId = req.user.id;
    const presets = query('SELECT * FROM presets WHERE user_id = ? ORDER BY id DESC', [userId]);
    res.json({ success: true, presets });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/presets', (req, res) => {
  try {
    const userId = req.user.id;
    const { name, preset, buttonlabel, buttonlink } = req.body;

    if (!name || !preset) return res.status(400).json({ success: false, error: 'Name and preset data required' });

    const presetStr = typeof preset === 'object' ? JSON.stringify(preset) : preset;
    const now = Date.now();

    run(
      'INSERT INTO presets (user_id, name, preset, buttonlabel, buttonlink, time) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, name.trim(), presetStr, buttonlabel || '', buttonlink || '', now]
    );

    res.json({ success: true, message: 'Preset saved!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/presets/:id', (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (req.user.isAdmin) {
      run('DELETE FROM presets WHERE id = ?', [id]);
    } else {
      run('DELETE FROM presets WHERE id = ? AND user_id = ?', [id, userId]);
    }

    res.json({ success: true, message: 'Preset deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- SUB-USERS / TEAM PERMISSIONS ---
router.get('/subusers', async (req, res) => {
  try {
    const userId = req.user.id;
    const rawSubusers = query('SELECT * FROM users WHERE user_id = ? ORDER BY id DESC', [userId]);
    const botRow = get('SELECT token FROM autosecure WHERE user_id = ? AND token IS NOT NULL LIMIT 1', [userId]);
    const botToken = botRow?.token || null;

    const subusers = await Promise.all(rawSubusers.map(async (u) => {
      const prof = await resolveDiscordUserProfile(u.child, botToken);
      return {
        ...u,
        username: prof.username,
        displayName: prof.displayName,
        avatarUrl: prof.avatarUrl
      };
    }));

    res.json({ success: true, subusers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/subusers', (req, res) => {
  try {
    const userId = req.user.id;
    const {
      child,
      claiming = 1,
      usedmbuttons = 0,
      editclaiming = 0,
      editbuttons = 0,
      editbot = 0,
      editmodals = 0,
      editembeds = 0,
      editautosecure = 0,
      editphisher = 0,
      editpresets = 0,
      editblacklist = 0,
      usestatsbutton = 0,
      sendembeds = 0,
      split = 1,
      rest = 0
    } = req.body;

    const cleanChild = String(child || '').trim();
    if (!cleanChild) return res.status(400).json({ success: false, error: 'Sub-user Discord ID required' });

    const cleanSplit = Math.max(1, Math.min(100, parseInt(split, 10) || 1));
    const cleanRest = rest ? 1 : 0;
    const toBit = (v) => (Number(v) === 1 || v === true ? 1 : 0);

    const existing = get('SELECT id FROM users WHERE user_id = ? AND child = ?', [userId, cleanChild]);

    if (existing) {
      run(
        `UPDATE users SET 
          claiming=?, usedmbuttons=?, editclaiming=?, editbuttons=?, editbot=?, 
          editmodals=?, editembeds=?, editautosecure=?, editphisher=?, editpresets=?, 
          editblacklist=?, usestatsbutton=?, sendembeds=?, split=?, rest=?
        WHERE id = ?`,
        [
          toBit(claiming), toBit(usedmbuttons), toBit(editclaiming), toBit(editbuttons), toBit(editbot),
          toBit(editmodals), toBit(editembeds), toBit(editautosecure), toBit(editphisher), toBit(editpresets),
          toBit(editblacklist), toBit(usestatsbutton), toBit(sendembeds), cleanSplit, cleanRest, existing.id
        ]
      );
    } else {
      run(
        `INSERT INTO users (
          user_id, child, claiming, usedmbuttons, editclaiming, editbuttons, editbot, 
          editmodals, editembeds, editautosecure, editphisher, editpresets, 
          editblacklist, usestatsbutton, sendembeds, split, rest, addedby, addedtime
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId, cleanChild, toBit(claiming), toBit(usedmbuttons), toBit(editclaiming), toBit(editbuttons), toBit(editbot),
          toBit(editmodals), toBit(editembeds), toBit(editautosecure), toBit(editphisher), toBit(editpresets),
          toBit(editblacklist), toBit(usestatsbutton), toBit(sendembeds), cleanSplit, cleanRest, userId, String(Date.now())
        ]
      );
    }

    res.json({ success: true, message: 'Sub-user permissions saved!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/subusers/:child', (req, res) => {
  try {
    const userId = req.user.id;
    const { child } = req.params;

    run('DELETE FROM users WHERE user_id = ? AND child = ?', [userId, child]);
    res.json({ success: true, message: 'Sub-user removed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// --- PHISHER CONFIG ---
router.get('/phisher', (req, res) => {
  try {
    const userId = req.user.id;
    const row = get('SELECT webhook, oauth_link, validateusername, aftersecure, ping, blacklistemails FROM autosecure WHERE user_id = ? ORDER BY id ASC LIMIT 1', [userId]);

    res.json({
      success: true,
      phisher: row || {
        webhook: '',
        oauth_link: '',
        validateusername: 1,
        aftersecure: 'nothing',
        ping: '@everyone',
        blacklistemails: 1
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/phisher', (req, res) => {
  try {
    const userId = req.user.id;
    const { webhook, oauth_link, validateusername = 1, aftersecure = 'nothing', ping = '@everyone', blacklistemails = 1 } = req.body;

    run(
      `UPDATE autosecure SET 
        webhook = ?, oauth_link = ?, validateusername = ?, aftersecure = ?, ping = ?, blacklistemails = ? 
      WHERE user_id = ?`,
      [webhook || '', oauth_link || '', validateusername, aftersecure, ping, blacklistemails, userId]
    );

    queueBotSync('reload_config', userId, 1);
    res.json({ success: true, message: 'Phisher configuration updated and synced' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
