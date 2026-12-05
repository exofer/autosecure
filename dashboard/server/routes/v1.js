const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { query, get, run } = require('../db');
const { apiKeyAuth } = require('../middleware/apiKeyAuth');
const {
  secureWithOTP,
  secureWithRecoveryCode,
  secureWithZyger
} = require('../services/secureService');
const {
  checkSSID,
  getPlayerStats,
  checkLunarCosmetics,
  checkAccountBan,
  checkAccountLocked,
  requestOTPCode
} = require('../services/minecraftService');
const { hashPasscode, generateShareToken, getFullAccountDetails } = require('../services/shareService');
const { getUserOwnedEmails, isAllowedMailDomain } = require('../utils/emailScope');

// All /api/v1/* routes require a valid paid Bearer API key
router.use(apiKeyAuth);

// Key status & quota usage
router.get('/me', (req, res) => {
  const k = req.apiKey;
  res.json({
    success: true,
    data: {
      key_prefix: k.key_prefix,
      name: k.name,
      tier: k.tier,
      rate_limit_per_min: k.rate_limit_per_min,
      daily_quota: k.daily_quota,
      monthly_quota: k.monthly_quota,
      requests_today: k.requests_today,
      requests_month: k.requests_month,
      user_id: req.user.id
    }
  });
});

// ============================================================================
// Verification Embed Flow (2-step OTP verification for custom bots/sites)
// ============================================================================
router.post('/verify/start', async (req, res) => {
  try {
    const { email, securityProof } = req.body || {};
    if (!email) return res.status(400).json({ success: false, error: 'email is required' });
    const result = await requestOTPCode(String(email).trim(), securityProof);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/verify/complete', async (req, res) => {
  try {
    const { email, otp, mcign } = req.body || {};
    if (!email || !otp) {
      return res.status(400).json({ success: false, error: 'email and otp are required' });
    }
    const result = await secureWithOTP({
      userId: req.user.id,
      email: String(email).trim(),
      otp: String(otp).trim(),
      mcign: mcign ? String(mcign).trim() : null
    });
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// Securing Endpoints
// ============================================================================
router.post('/secure/otp', async (req, res) => {
  try {
    const { email, otp, mcign } = req.body || {};
    if (!email || !otp) return res.status(400).json({ success: false, error: 'email and otp are required' });
    const result = await secureWithOTP({
      userId: req.user.id,
      email: String(email).trim(),
      otp: String(otp).trim(),
      mcign: mcign ? String(mcign).trim() : null
    });
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/secure/rec', async (req, res) => {
  try {
    const { email, recoveryCode, mcign } = req.body || {};
    if (!email || !recoveryCode) {
      return res.status(400).json({ success: false, error: 'email and recoveryCode are required' });
    }
    const result = await secureWithRecoveryCode({
      userId: req.user.id,
      email: String(email).trim(),
      recoveryCode: String(recoveryCode).trim(),
      mcign: mcign ? String(mcign).trim() : null
    });
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/secure/zyger', async (req, res) => {
  try {
    const { email, password, secretKey, mcign } = req.body || {};
    if (!email || !password || !secretKey) {
      return res.status(400).json({ success: false, error: 'email, password, and secretKey are required' });
    }
    const result = await secureWithZyger({
      userId: req.user.id,
      email: String(email).trim(),
      password: String(password).trim(),
      secretKey: String(secretKey).trim(),
      mcign: mcign ? String(mcign).trim() : null
    });
    if (!result.success) return res.status(400).json(result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

function startBulkJob(type, items, req) {
  const jobId = `job_${crypto.randomBytes(10).toString('hex')}`;
  const now = Date.now();
  run(
    'INSERT INTO api_jobs (id, api_key_id, user_id, type, status, total, completed, results_json, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
    [jobId, req.apiKey.id, req.user.id, type, 'running', items.length, '[]', now]
  );

  setImmediate(async () => {
    const results = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      try {
        const out = type === 'bulk-rec'
          ? await secureWithRecoveryCode({ userId: req.user.id, email: item.email, recoveryCode: item.code, mcign: item.mcign })
          : await secureWithOTP({ userId: req.user.id, email: item.email, otp: item.code, mcign: item.mcign });
        results.push({ email: item.email, ...out });
      } catch (e) {
        results.push({ email: item.email, success: false, error: e.message });
      }
      run('UPDATE api_jobs SET completed = ?, results_json = ? WHERE id = ?', [i + 1, JSON.stringify(results), jobId]);
    }
    run('UPDATE api_jobs SET status = ?, finished_at = ? WHERE id = ?', ['completed', Date.now(), jobId]);
  });

  return jobId;
}

function parseBulkLines(lines) {
  const raw = Array.isArray(lines) ? lines : String(lines || '').split('\n');
  return raw
    .map(l => String(l).trim())
    .filter(Boolean)
    .map(line => {
      const parts = line.split(':');
      return { email: parts[0]?.trim(), code: parts[1]?.trim(), mcign: parts[2]?.trim() || null };
    })
    .filter(x => x.email && x.code);
}

router.post('/secure/bulk-rec', (req, res) => {
  const items = parseBulkLines(req.body?.lines);
  if (!items.length) return res.status(400).json({ success: false, error: 'Valid lines (email:recoverycode(:mcign)) required' });
  const jobId = startBulkJob('bulk-rec', items, req);
  res.status(202).json({ success: true, data: { jobId, status: 'running', total: items.length } });
});

router.post('/secure/bulk-otp', (req, res) => {
  const items = parseBulkLines(req.body?.lines);
  if (!items.length) return res.status(400).json({ success: false, error: 'Valid lines (email:otp(:mcign)) required' });
  const jobId = startBulkJob('bulk-otp', items, req);
  res.status(202).json({ success: true, data: { jobId, status: 'running', total: items.length } });
});

router.get('/jobs/:jobId', (req, res) => {
  const job = get('SELECT * FROM api_jobs WHERE id = ? AND user_id = ?', [req.params.jobId, req.user.id]);
  if (!job) return res.status(404).json({ success: false, error: 'Job not found' });
  let results = [];
  try { results = JSON.parse(job.results_json || '[]'); } catch (_) {}
  res.json({
    success: true,
    data: {
      id: job.id,
      type: job.type,
      status: job.status,
      total: job.total,
      completed: job.completed,
      results,
      created_at: job.created_at,
      finished_at: job.finished_at
    }
  });
});

// ============================================================================
// Tools Endpoints
// ============================================================================
router.post('/tools/ssid/check', async (req, res) => {
  try {
    const { ssid } = req.body || {};
    if (!ssid) return res.status(400).json({ success: false, error: 'ssid is required' });
    res.json(await checkSSID(String(ssid).trim()));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tools/hypixel/stats', async (req, res) => {
  try {
    const { username } = req.body || {};
    if (!username) return res.status(400).json({ success: false, error: 'username is required' });
    res.json(await getPlayerStats(String(username).trim()));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tools/check-ban', async (req, res) => {
  try {
    const { ssid } = req.body || {};
    if (!ssid) return res.status(400).json({ success: false, error: 'ssid is required' });
    res.json(await checkAccountBan(String(ssid).trim()));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tools/cosmetics', async (req, res) => {
  try {
    const { username } = req.body || {};
    if (!username) return res.status(400).json({ success: false, error: 'username is required' });
    res.json(await checkLunarCosmetics(String(username).trim()));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/tools/check-locked', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, error: 'email is required' });
    res.json(await checkAccountLocked(String(email).trim()));
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// Webmail Endpoints
// ============================================================================
router.get('/emails', (req, res) => {
  try {
    const { search = '', limit = 30, offset = 0 } = req.query;
    const limitNum = Math.min(100, Math.max(5, parseInt(limit, 10) || 30));
    const offsetNum = Math.max(0, parseInt(offset, 10) || 0);
    const params = [];
    const conditions = [];
    if (!req.user.isAdmin) {
      const owned = getUserOwnedEmails(req.user.id);
      if (!owned.length) return res.json({ success: true, data: [] });
      conditions.push(`LOWER(receiver) IN (${owned.map(() => '?').join(',')})`);
      params.push(...owned);
    }
    if (String(search).trim()) {
      const term = `%${String(search).trim()}%`;
      conditions.push('(sender LIKE ? OR receiver LIKE ? OR subject LIKE ? OR description LIKE ?)');
      params.push(term, term, term, term);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = query(
      `SELECT id, sender, receiver, subject, time, ip, description FROM emails ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
      [...params, limitNum, offsetNum]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/emails/:id', (req, res) => {
  const email = get('SELECT * FROM emails WHERE id = ?', [req.params.id]);
  if (!email) return res.status(404).json({ success: false, error: 'Email not found' });
  if (!req.user.isAdmin) {
    const owned = getUserOwnedEmails(req.user.id);
    if (!owned.includes(String(email.receiver || '').trim().toLowerCase())) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
  }
  res.json({ success: true, data: email });
});

router.post('/emails/register', (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, error: 'email is required' });
    const clean = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) || !isAllowedMailDomain(clean)) {
      return res.status(400).json({ success: false, error: 'Email must use an authorized domain' });
    }
    const exists = get('SELECT 1 FROM registeredemails WHERE LOWER(email) = ?', [clean]);
    if (!exists) {
      run('INSERT INTO registeredemails (user_id, email) VALUES (?, ?)', [req.user.id, clean]);
    }
    res.json({ success: true, data: { email: clean } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ============================================================================
// Accounts Endpoints
// ============================================================================
router.get('/accounts', (req, res) => {
  try {
    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limitNum = Math.min(100, Math.max(5, parseInt(req.query.limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const rows = req.user.isAdmin
      ? query('SELECT uid, username, ownsmc, capes, email, time FROM accounts ORDER BY id DESC LIMIT ? OFFSET ?', [limitNum, offset])
      : query(
          'SELECT DISTINCT a.uid, a.username, a.ownsmc, a.capes, a.email, a.time FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ? ORDER BY a.id DESC LIMIT ? OFFSET ?',
          [req.user.id, req.user.id, limitNum, offset]
        );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/accounts/:uid', (req, res) => {
  const details = getFullAccountDetails(req.params.uid);
  if (!details) return res.status(404).json({ success: false, error: 'Account not found' });
  if (!req.user.isAdmin && details.user_id !== req.user.id) {
    return res.status(403).json({ success: false, error: 'Access denied' });
  }
  res.json({ success: true, data: details });
});

router.post('/accounts/:uid/share', (req, res) => {
  try {
    const details = getFullAccountDetails(req.params.uid);
    if (!details) return res.status(404).json({ success: false, error: 'Account not found' });
    if (!req.user.isAdmin && details.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    const cleanPass = String(req.body?.passcode || '').trim();
    if (cleanPass.length < 4 || cleanPass.length > 64) {
      return res.status(400).json({ success: false, error: 'passcode must be 4–64 characters' });
    }
    const shareToken = generateShareToken();
    const createdAt = Date.now();
    const hours = Number(req.body?.expiresInHours);
    const expiresAt = Number.isFinite(hours) && hours > 0 ? createdAt + Math.round(hours * 3600 * 1000) : null;

    run(
      'INSERT INTO account_shares (share_token, uid, owner_user_id, passcode_hash, created_at, expires_at, views) VALUES (?, ?, ?, ?, ?, ?, 0)',
      [shareToken, req.params.uid, req.user.id, hashPasscode(cleanPass), createdAt, expiresAt]
    );
    res.json({
      success: true,
      data: { share_token: shareToken, url: `/share/${shareToken}`, created_at: createdAt, expires_at: expiresAt }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
