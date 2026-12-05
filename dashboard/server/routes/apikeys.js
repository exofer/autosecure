const express = require('express');
const router = express.Router();
const { query, get, run, getConfig } = require('../db');
const { API_TIERS, generateApiKey } = require('../middleware/apiKeyAuth');

// List current user's API keys + available API tiers
router.get('/', (req, res) => {
  try {
    const keys = query(
      `SELECT id, key_prefix, name, user_id, tier, rate_limit_per_min, daily_quota, monthly_quota,
              requests_today, requests_month, is_active, created_at, last_used_at
       FROM api_keys
       WHERE user_id = ? OR web_user_id = ?
       ORDER BY id DESC`,
      [req.user.id, req.user.webUserId]
    );

    const cfg = getConfig();
    res.json({
      success: true,
      data: {
        keys,
        tiers: Object.values(API_TIERS),
        discordServer: cfg.discordServer || 'https://discord.gg/'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create a new API key (admins can pick any tier or target user; standard users require active licence or get starter)
router.post('/', (req, res) => {
  try {
    const { name = 'Default API Key', tier = 'starter', targetUserId } = req.body || {};
    const cleanName = String(name).trim().slice(0, 48) || 'Default API Key';
    const chosenTierId = req.user.isAdmin && API_TIERS[tier] ? tier : 'starter';
    const tierSpec = API_TIERS[chosenTierId];

    // Check active licence for non-admins before issuing a live API key
    if (!req.user.isAdmin) {
      const lic = get('SELECT expiry FROM usedLicenses WHERE user_id = ? ORDER BY expiry DESC LIMIT 1', [req.user.id]);
      const expMs = lic?.expiry ? (Number(lic.expiry) > 1e12 ? Number(lic.expiry) : Number(lic.expiry) * 1000) : 0;
      if (!lic || (expMs > 0 && expMs <= Date.now())) {
        return res.status(403).json({
          success: false,
          error: 'An active paid API plan or licence is required to issue an API key. Visit the Purchase tab.'
        });
      }
    }

    const ownerId = (req.user.isAdmin && targetUserId) ? String(targetUserId).trim() : req.user.id;
    const { fullKey, prefix, hash } = generateApiKey();
    const today = new Date().toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    const now = Date.now();

    const result = run(
      `INSERT INTO api_keys (
        key_hash, key_prefix, name, user_id, web_user_id, tier,
        rate_limit_per_min, daily_quota, monthly_quota,
        requests_today, requests_month, last_reset_day, last_reset_month, is_active, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, 1, ?)`,
      [
        hash,
        prefix,
        cleanName,
        ownerId,
        req.user.webUserId || null,
        tierSpec.id,
        tierSpec.rateLimitPerMin,
        tierSpec.dailyQuota,
        tierSpec.monthlyQuota,
        today,
        month,
        now
      ]
    );

    res.json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        apiKey: fullKey,
        key_prefix: prefix,
        name: cleanName,
        tier: tierSpec.id,
        rate_limit_per_min: tierSpec.rateLimitPerMin,
        daily_quota: tierSpec.dailyQuota,
        monthly_quota: tierSpec.monthlyQuota,
        created_at: now
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Revoke an API key
router.delete('/:id', (req, res) => {
  try {
    const id = req.params.id;
    const del = req.user.isAdmin
      ? run('UPDATE api_keys SET is_active = 0 WHERE id = ?', [id])
      : run('UPDATE api_keys SET is_active = 0 WHERE id = ? AND (user_id = ? OR web_user_id = ?)', [id, req.user.id, req.user.webUserId]);

    if (!del.changes) {
      return res.status(404).json({ success: false, error: 'API key not found' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
