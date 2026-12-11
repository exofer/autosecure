const { autosecureMap } = require('./botHandler');
const autosecure = require('../../autosecure/autosecure');
const { queryParams } = require('../../db/database');
const { ActivityType } = require('discord.js');

let pollerTimer = null;

function findBotClient(userId, botnumber) {
  const num = Number(botnumber) || 1;
  const key = `${userId}|${num}`;
  const direct = autosecureMap.get(key);
  if (direct) return { key, client: direct };
  for (const [k, c] of autosecureMap.entries()) {
    if (String(c?.username) === String(userId) && Number(c?.botnumber || 1) === num) {
      return { key: k, client: c };
    }
  }
  return { key, client: null };
}

async function setBotExtraFlags(userId, botnumber, patch) {
  try {
    const num = Number(botnumber) || 1;
    const rows = await queryParams('SELECT id, extra_settings FROM autosecure WHERE user_id = ? AND botnumber = ? LIMIT 1', [String(userId), num]);
    if (!rows || !rows.length) return;
    let ex = {};
    try { ex = rows[0].extra_settings ? JSON.parse(rows[0].extra_settings) : {}; } catch (_) {}
    const merged = { ...ex, ...patch };
    await queryParams('UPDATE autosecure SET extra_settings = ? WHERE id = ?', [JSON.stringify(merged), rows[0].id]);
  } catch (e) {
    console.error('[BotSync] Failed updating extra_settings:', e.message);
  }
}

function resolveActivityType(typeStr) {
  const map = {
    Playing: ActivityType.Playing,
    Streaming: ActivityType.Streaming,
    Listening: ActivityType.Listening,
    Watching: ActivityType.Watching,
    Competing: ActivityType.Competing
  };
  return map[typeStr] ?? ActivityType.Playing;
}

async function processEvent(ev) {
  const botNum = Number(ev.botnumber) || 1;
  const { key, client: existingClient } = findBotClient(ev.user_id, botNum);
  let payload = {};
  if (ev.payload) {
    try { payload = JSON.parse(ev.payload); } catch (_) {}
  }

  if (ev.event_type === 'stop_bot') {
    if (existingClient) {
      autosecureMap.delete(key);
      try { existingClient.destroy(); } catch (_) {}
    }
    await setBotExtraFlags(ev.user_id, botNum, { is_running: false, _online: false });
    console.log(`[BotSync] Stopped bot ${key}`);
    return;
  }

  if (ev.event_type === 'update_activity') {
    if (existingClient && existingClient.user) {
      try {
        const rows = await queryParams('SELECT extra_settings FROM autosecure WHERE user_id = ? AND botnumber = ? LIMIT 1', [String(ev.user_id), botNum]);
        let ex = {};
        try { ex = rows?.[0]?.extra_settings ? JSON.parse(rows[0].extra_settings) : {}; } catch (_) {}
        const actType = resolveActivityType(payload.activity_type || ex.activity_type);
        existingClient.user.setActivity(String(payload.activity || ''), { type: actType });
      } catch (e) {
        console.error(`[BotSync] Activity update failed for ${key}:`, e.message);
      }
    }
    return;
  }

  if (ev.event_type === 'start_bot' || ev.event_type === 'restart_bot') {
    const rows = await queryParams('SELECT * FROM autosecure WHERE user_id = ? AND botnumber = ?', [String(ev.user_id), botNum]);
    if (!rows || !rows.length || !rows[0].token) return;
    const token = rows[0].token;

    if (existingClient) {
      autosecureMap.delete(key);
      try { existingClient.destroy(); } catch (_) {}
    }

    const instance = await autosecure(token, String(ev.user_id), botNum);
    if (instance) {
      autosecureMap.set(key, instance);
      await setBotExtraFlags(ev.user_id, botNum, { is_running: true, _online: true });
      console.log(`[BotSync] Started/restarted bot ${key}`);
    } else {
      await setBotExtraFlags(ev.user_id, botNum, { _online: false });
      console.warn(`[BotSync] Failed to start/restart bot ${key}`);
    }
    return;
  }

  if (ev.event_type === 'sync_commands') {
    const botClient = autosecureMap.get(key);
    if (!botClient || !botClient.application) return;
    const rows = await queryParams('SELECT * FROM autosecure WHERE user_id = ? AND botnumber = ?', [ev.user_id, ev.botnumber || 1]);
    let ex = {};
    try { ex = rows?.[0]?.extra_settings ? JSON.parse(rows[0].extra_settings) : {}; } catch (_) {}
    const overrides = ex.slash_commands || {};

    if (Array.isArray(botClient.slashCommands)) {
      const payloadCmds = botClient.slashCommands
        .filter((cmd) => {
          const ov = overrides[cmd.name];
          return !ov || ov.enabled !== false;
        })
        .map((cmd) => {
          const ov = overrides[cmd.name] || {};
          const raw = typeof cmd.toJSON === 'function' ? cmd.toJSON() : { ...cmd };
          if (ov.name && /^[a-z0-9_-]{1,32}$/.test(ov.name)) raw.name = ov.name;
          if (ov.description) raw.description = String(ov.description).slice(0, 100);
          return raw;
        });
      await botClient.application.commands.set(payloadCmds).catch((err) => {
        console.error(`[BotSync] Command sync failed for ${key}:`, err.message);
      });
    }
    return;
  }

  if (ev.event_type === 'send_verify') {
    const botClient = autosecureMap.get(key);
    if (!botClient) return;
    const chId = payload.channelId;
    if (!chId) return;
    const ch = botClient.channels.cache.get(chId) || await botClient.channels.fetch(chId).catch(() => null);
    if (!ch || !ch.isTextBased?.()) return;

    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const embRows = await queryParams("SELECT embed FROM embeds WHERE user_id = ? AND type = 'verify'", [ev.user_id]).catch(() => []);
    let embJson = null;
    try { embJson = embRows?.[0]?.embed ? JSON.parse(embRows[0].embed) : null; } catch (_) {}

    const emb = embJson
      ? EmbedBuilder.from(embJson)
      : new EmbedBuilder()
          .setColor(0xF06BCB)
          .setTitle('Minecraft Verification')
          .setDescription('Click **Verify** below to link your Minecraft account and unlock server access.');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('link account').setLabel('Verify Account').setStyle(ButtonStyle.Success)
    );
    await ch.send({ embeds: [emb], components: [row] }).catch((err) => {
      console.error(`[BotSync] send_verify failed for ${key}:`, err.message);
    });
    return;
  }

  if (ev.event_type === 'apply_template') {
    const botClient = autosecureMap.get(key);
    if (!botClient) return;
    const guild = botClient.guilds.cache.get(payload.serverId) || await botClient.guilds.fetch(payload.serverId).catch(() => null);
    if (!guild) return;

    const { ChannelType, PermissionFlagsBits } = require('discord.js');
    const gameChMap = { bedwars: '🎮・bedwars', skyblock: '🏝️・skyblock', donutsmp: '🍩・donutsmp' };
    const gameCh = gameChMap[payload.gamePreset] || '🎮・bedwars';
    const tplId = payload.templateId || 'bare_logs';
    const needsCommunity = tplId === 'bare_server' || tplId === 'logs_server';
    const needsLogs = tplId !== 'bare_server';

    const ensureRole = async (name) => {
      let r = guild.roles.cache.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (!r) r = await guild.roles.create({ name }).catch(() => null);
      return r;
    };

    const claimerRole = needsLogs ? await ensureRole('Claimer') : null;
    if (needsCommunity || tplId === 'verify_desk') await ensureRole('Verified');

    const ensureChannel = async (name, overwrites = []) => {
      let c = guild.channels.cache.find((x) => x.name === name);
      if (!c) {
        c = await guild.channels.create({
          name,
          type: ChannelType.GuildText,
          permissionOverwrites: overwrites
        }).catch(() => null);
      }
      return c;
    };

    const updates = {};
    if (tplId !== 'bare_logs') {
      const vCh = await ensureChannel('✅・verify');
      if (vCh) updates.notification_channel = vCh.id;
    }
    if (needsCommunity) {
      for (const n of ['📜・rules', '📣・announcements', '💬・general', gameCh, '🎉・party-up', '🎁・giveaways']) {
        await ensureChannel(n);
      }
    }
    if (needsLogs) {
      const priv = [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        ...(claimerRole ? [{ id: claimerRole.id, allow: [PermissionFlagsBits.ViewChannel] }] : [])
      ];
      const lCh = await ensureChannel('📋・logs', priv);
      const hCh = await ensureChannel('🎯・hits', priv);
      const cCh = await ensureChannel('🏷️・claims', priv);
      await ensureChannel('🔒・logs-censored', priv);
      await ensureChannel('📝・claim-attempts', priv);
      await ensureChannel('🔔・claim-alerts', priv);
      if (lCh) updates.logs_channel = lCh.id;
      if (hCh) updates.hits_channel = hCh.id;
      if (cCh) updates.users_channel = cCh.id;
      if (claimerRole) updates.claim_role = claimerRole.id;
    }

    const keys = Object.keys(updates);
    if (keys.length) {
      const setSql = keys.map((k) => `${k} = ?`).join(', ');
      await queryParams(`UPDATE autosecure SET ${setSql} WHERE user_id = ? AND botnumber = ?`, [...keys.map((k) => updates[k]), ev.user_id, ev.botnumber || 1]);
    }
    return;
  }

  if (ev.event_type === 'reload_config') {
    // Refresh in-memory config/activity/running state on all bots for this user
    const rows = await queryParams('SELECT * FROM autosecure WHERE user_id = ?', [String(ev.user_id)]);
    for (const r of rows || []) {
      const num = Number(r.botnumber) || 1;
      const { key: k, client: c } = findBotClient(r.user_id, num);
      let ex = {};
      try { ex = r.extra_settings ? JSON.parse(r.extra_settings) : {}; } catch (_) {}

      if (ex.is_running === false && c) {
        autosecureMap.delete(k);
        try { c.destroy(); } catch (_) {}
        await setBotExtraFlags(r.user_id, num, { _online: false });
        continue;
      }

      if (ex.is_running !== false && !c && r.token) {
        const instance = await autosecure(r.token, String(r.user_id), num);
        if (instance) {
          autosecureMap.set(k, instance);
          await setBotExtraFlags(r.user_id, num, { _online: true });
        }
        continue;
      }

      if (c) {
        c.botConfig = r;
        c.prefix = r.prefix;
        c.domain = r.domain;
        if (c.user && typeof r.activity === 'string') {
          try {
            c.user.setActivity(r.activity, { type: resolveActivityType(ex.activity_type) });
          } catch (_) {}
        }
      }
    }
  }
}

function startBotSyncPoller() {
  if (pollerTimer) return;
  pollerTimer = setInterval(async () => {
    try {
      const events = await queryParams('SELECT * FROM bot_sync_events WHERE processed = 0 ORDER BY id ASC LIMIT 20');
      if (!events || !events.length) return;
      for (const ev of events) {
        try {
          await processEvent(ev);
        } catch (err) {
          console.error(`[BotSync] Error processing event #${ev.id} (${ev.event_type}):`, err.message);
        } finally {
          await queryParams('UPDATE bot_sync_events SET processed = 1 WHERE id = ?', [ev.id]);
        }
      }
    } catch (_) {
      // Table may not exist yet before dashboard initializes it
    }
  }, 3000);
  console.log('[BotSync] Dashboard <-> Bot sync poller active (3s interval)');
}

module.exports = { startBotSyncPoller };
