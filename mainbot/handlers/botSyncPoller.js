const { autosecureMap } = require('./botHandler');
const autosecure = require('../../autosecure/autosecure');
const { queryParams } = require('../../db/database');
const checkToken = require('../../autosecure/utils/utils/checkToken');

let pollerTimer = null;

async function processEvent(ev) {
  const key = `${ev.user_id}|${ev.botnumber || 1}`;
  let payload = {};
  if (ev.payload) {
    try { payload = JSON.parse(ev.payload); } catch (_) {}
  }

  if (ev.event_type === 'stop_bot') {
    const existing = autosecureMap.get(key);
    if (existing) {
      autosecureMap.delete(key);
      try { existing.destroy(); } catch (_) {}
    }
    return;
  }

  if (ev.event_type === 'update_activity') {
    const botClient = autosecureMap.get(key);
    if (botClient && botClient.user) {
      try {
        botClient.user.setActivity(payload.activity || '');
      } catch (e) {
        console.error(`[BotSync] Activity update failed for ${key}:`, e.message);
      }
    }
    return;
  }

  if (ev.event_type === 'start_bot' || ev.event_type === 'restart_bot') {
    const rows = await queryParams('SELECT * FROM autosecure WHERE user_id = ? AND botnumber = ?', [ev.user_id, ev.botnumber || 1]);
    if (!rows || !rows.length || !rows[0].token) return;
    const token = rows[0].token;
    const ok = await checkToken(token).catch(() => false);
    if (!ok) {
      console.warn(`[BotSync] Invalid token for ${key}`);
      return;
    }

    const old = autosecureMap.get(key);
    if (old) {
      autosecureMap.delete(key);
      try { old.destroy(); } catch (_) {}
    }

    const instance = await autosecure(token, ev.user_id, ev.botnumber || 1);
    if (instance) {
      autosecureMap.set(key, instance);
      console.log(`[BotSync] Started/restarted bot ${key}`);
    }
    return;
  }

  if (ev.event_type === 'reload_config') {
    // Refresh in-memory config/activity on all running bots for this user
    const rows = await queryParams('SELECT * FROM autosecure WHERE user_id = ?', [ev.user_id]);
    for (const r of rows || []) {
      const k = `${r.user_id}|${r.botnumber || 1}`;
      const c = autosecureMap.get(k);
      if (c) {
        c.botConfig = r;
        if (c.user && typeof r.activity === 'string') {
          try { c.user.setActivity(r.activity); } catch (_) {}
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
