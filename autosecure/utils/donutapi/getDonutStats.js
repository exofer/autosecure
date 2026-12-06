const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { queryParams } = require('../../../db/db');

function getConfiguredDonutKey() {
  const envKey = process.env.DONUT_API_KEY && process.env.DONUT_API_KEY.trim();
  if (envKey) return envKey;

  try {
    const configPath = path.join(__dirname, '../../../config.json');
    if (fs.existsSync(configPath)) {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      const cfgKey = cfg && typeof cfg.donutApiKey === 'string' ? cfg.donutApiKey.trim() : '';
      if (cfgKey) return cfgKey;
    }
  } catch (_) {}
  return null;
}

async function getDonutApiKey() {
  const configured = getConfiguredDonutKey();
  if (configured) return configured;

  try {
    const rows = await queryParams('SELECT apikey FROM apikey WHERE id = ? LIMIT 1', [3]);
    if (Array.isArray(rows) && rows.length > 0 && rows[0]?.apikey) {
      return String(rows[0].apikey).trim();
    }
  } catch (_) {}
  return null;
}

function normalizeDonutPayload(raw) {
  const r = raw?.result || raw?.data || raw || {};
  const money = Number(r.money) || 0;
  const playtimeMs = Number(r.playtime) || 0;
  const playtimeHours = Math.round((playtimeMs / 3_600_000) * 100) / 100;
  const playtimeDays = Math.round((playtimeMs / 86_400_000) * 100) / 100;
  const moneyMillions = Math.round((money / 1_000_000) * 100) / 100;

  return {
    money,
    moneyMillions,
    playtimeMs,
    playtimeHours,
    playtimeDays,
    kills: Number(r.kills) || 0,
    deaths: Number(r.deaths) || 0,
    mobsKilled: Number(r.mobs_killed) || 0,
    shards: Number(r.shards) || 0,
    brokenBlocks: Number(r.broken_blocks) || 0,
    placedBlocks: Number(r.placed_blocks) || 0,
    moneyMadeFromSell: Number(r.money_made_from_sell) || 0,
    moneySpentOnShop: Number(r.money_spent_on_shop) || 0,
    fetchedAt: Date.now()
  };
}

async function getDonutStats(username, explicitKey = null) {
  const cleanUser = String(username || '').trim();
  if (!cleanUser) {
    return { ok: false, error: 'Username is required' };
  }

  const apiKey = explicitKey || await getDonutApiKey();
  if (!apiKey) {
    return {
      ok: false,
      needsKey: true,
      error: 'DonutAPI key is not configured. Set it in Admin → System (DonutAPI Key) or config.json (donutApiKey).'
    };
  }

  try {
    const res = await axios.get(`https://donutapi.xyz/v1/stats/${encodeURIComponent(cleanUser)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      timeout: 8000,
      validateStatus: () => true
    });

    if (res.status === 401 || res.status === 403) {
      return { ok: false, needsKey: true, error: res.data?.message || 'Invalid DonutAPI key' };
    }
    if (res.status === 404) {
      return { ok: false, error: `Player "${cleanUser}" has no DonutSMP stats.` };
    }
    if (res.status >= 400 || !res.data) {
      return { ok: false, error: res.data?.message || `DonutAPI returned HTTP ${res.status}` };
    }

    return {
      ok: true,
      username: cleanUser,
      stats: normalizeDonutPayload(res.data)
    };
  } catch (err) {
    return { ok: false, error: err.message || 'Failed to reach donutapi.xyz' };
  }
}

module.exports = {
  getDonutApiKey,
  getDonutStats,
  normalizeDonutPayload
};
