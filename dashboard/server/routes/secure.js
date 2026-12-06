const express = require('express');
const router = express.Router();
const {
  getOrCreateUserSecureConfig,
  updateSecureConfig,
  secureWithOTP,
  secureWithRecoveryCode,
  secureWithZyger,
  generateUid
} = require('../services/secureService');
const { query, get, run, queueBotSync } = require('../db');

// In-memory live securing job tracker keyed by uid
const liveSecureJobs = new Map();

// Start async securing job with live status tracking
router.post('/start', (req, res) => {
  try {
    const { method, email, otp, recoveryCode, password, secretKey, mcign } = req.body || {};
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }
    if (!['otp', 'rec', 'zyger'].includes(method)) {
      return res.status(400).json({ success: false, error: 'Invalid method (otp, rec, zyger)' });
    }
    if (method === 'otp' && !String(otp || '').trim()) {
      return res.status(400).json({ success: false, error: 'OTP code is required' });
    }
    if (method === 'rec' && !String(recoveryCode || '').trim()) {
      return res.status(400).json({ success: false, error: 'Recovery code is required' });
    }
    if (method === 'zyger' && (!String(password || '').trim() || !String(secretKey || '').trim())) {
      return res.status(400).json({ success: false, error: 'Password and 2FA Secret Key are required' });
    }

    const uid = generateUid();
    const job = {
      uid,
      userId: req.user.id,
      method,
      status: 'running',
      stage: 'Authenticating Microsoft session…',
      startedAt: Date.now(),
      result: null,
      error: null
    };
    liveSecureJobs.set(uid, job);

    setImmediate(async () => {
      try {
        let out;
        if (method === 'otp') {
          out = await secureWithOTP({
            userId: req.user.id,
            email: cleanEmail,
            otp: String(otp).trim(),
            mcign: mcign ? String(mcign).trim() : null,
            uid
          });
        } else if (method === 'rec') {
          job.stage = 'Swapping security email via recovery code…';
          out = await secureWithRecoveryCode({
            userId: req.user.id,
            email: cleanEmail,
            recoveryCode: String(recoveryCode).trim(),
            mcign: mcign ? String(mcign).trim() : null,
            uid
          });
        } else {
          out = await secureWithZyger({
            userId: req.user.id,
            email: cleanEmail,
            password: String(password).trim(),
            secretKey: String(secretKey).trim(),
            mcign: mcign ? String(mcign).trim() : null,
            uid
          });
        }

        if (out?.success) {
          job.status = 'completed';
          job.stage = out.partial ? 'Recovered (Partial)' : 'Account secured!';
          job.result = out;
        } else {
          job.status = 'failed';
          job.stage = 'Failed';
          job.error = out?.error || 'Securing failed';
        }
      } catch (err) {
        job.status = 'failed';
        job.stage = 'Failed';
        job.error = err.message;
      }
    });

    // Prune old jobs > 30 mins
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [k, v] of liveSecureJobs.entries()) {
      if (v.startedAt < cutoff) liveSecureJobs.delete(k);
    }

    res.json({ success: true, uid });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List active / recent securing jobs for Operations queue
router.get('/jobs', (req, res) => {
  try {
    const jobs = [];
    for (const [uid, job] of liveSecureJobs.entries()) {
      if (req.user.isAdmin || job.userId === req.user.id) {
        jobs.push({
          uid,
          email: job.email,
          method: job.method,
          status: job.status,
          stage: job.stage || 'init',
          startedAt: job.startedAt || Date.now(),
          finishedAt: job.finishedAt || null,
          error: job.error || null
        });
      }
    }
    jobs.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0));
    res.json({ success: true, data: jobs.slice(0, 40) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Poll live securing status + status table rows for uid
router.get('/status/:uid', (req, res) => {
  try {
    const { uid } = req.params;
    const job = liveSecureJobs.get(uid);
    if (!job || (!req.user.isAdmin && job.userId !== req.user.id)) {
      return res.status(404).json({ success: false, error: 'Securing job not found' });
    }

    let liveFields = {};
    try {
      const st = get('SELECT username, email, secemail, recoverycode, password, msauth, cookie FROM status WHERE uid = ?', [uid]);
      if (st) liveFields = st;
    } catch (_) {}

    let savedAccount = null;
    if (job.status === 'completed') {
      try {
        savedAccount = get('SELECT uid, username, ownsmc, capes, email, recoverycode, secemail, secretkey, password, time FROM accounts WHERE uid = ?', [uid]);
      } catch (_) {}
    }

    res.json({
      success: true,
      data: {
        uid: job.uid,
        method: job.method,
        status: job.status,
        stage: job.stage,
        elapsedMs: Date.now() - job.startedAt,
        liveFields,
        savedAccount,
        partial: Boolean(job.result?.partial),
        warning: job.result?.warning || null,
        error: job.error
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user secureconfig
router.get('/config', (req, res) => {
  try {
    const config = getOrCreateUserSecureConfig(req.user.id);
    res.json({ success: true, config });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update user secureconfig & sync to user's autosecure bots
router.post('/config', (req, res) => {
  try {
    const updated = updateSecureConfig(req.user.id, req.body);
    try {
      const syncFields = [
        'exploit', 'auto_secure', 'change_ign', 'multiplayer', 'oauthapps',
        'removedevices', 'changegamertag', 'signout', 'autoquarantine', 'checkban',
        'changeprimary', 'secureifnomc', 'addzyger', 'subscribemail', 'changedob',
        'changename', 'changepfp', 'changelanguage', 'language', 'prefix', 'dob',
        'name', 'pfp', 'domain'
      ];
      const sets = syncFields.map(f => `${f} = ?`).join(', ');
      const vals = syncFields.map(f => updated[f]);
      run(`UPDATE autosecure SET ${sets} WHERE user_id = ?`, [...vals, req.user.id]);
      queueBotSync('reload_config', req.user.id, 1);
    } catch (_) {}
    res.json({ success: true, message: 'Settings saved and synced to bots', config: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Secure with OTP
router.post('/otp', async (req, res) => {
  try {
    const { email, otp, mcign } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ success: false, error: 'Email and OTP are required' });
    }

    const result = await secureWithOTP({
      userId: req.user.id,
      email: email.trim(),
      otp: otp.trim(),
      mcign: mcign ? mcign.trim() : null
    });

    if (result.success) {
      res.json({ success: true, message: 'Account secured with OTP!', ...result });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Secure with Recovery Code
router.post('/rec', async (req, res) => {
  try {
    const { email, recoveryCode, mcign } = req.body;
    if (!email || !recoveryCode) {
      return res.status(400).json({ success: false, error: 'Email and Recovery Code are required' });
    }

    const result = await secureWithRecoveryCode({
      userId: req.user.id,
      email: email.trim(),
      recoveryCode: recoveryCode.trim(),
      mcign: mcign ? mcign.trim() : null
    });

    if (result.success) {
      res.json({ success: true, message: 'Account secured with Recovery Code!', ...result });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Secure with Zyger (Password + Secret Key)
router.post('/zyger', async (req, res) => {
  try {
    const { email, password, secretKey, mcign } = req.body;
    if (!email || !password || !secretKey) {
      return res.status(400).json({ success: false, error: 'Email, Password, and Secret Key are required' });
    }

    const result = await secureWithZyger({
      userId: req.user.id,
      email: email.trim(),
      password: password.trim(),
      secretKey: secretKey.trim(),
      mcign: mcign ? mcign.trim() : null
    });

    if (result.success) {
      res.json({ success: true, message: 'Account secured with Zyger!', ...result });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Bulk Recovery Code Securing
router.post('/bulk-rec', async (req, res) => {
  try {
    const { lines } = req.body; // e.g. "email:recoverycode:mcign" or array of objects
    if (!lines) {
      return res.status(400).json({ success: false, error: 'Input lines required' });
    }

    const rawList = Array.isArray(lines) ? lines : lines.split('\n');
    const items = rawList
      .map(l => l.trim())
      .filter(Boolean)
      .map(line => {
        const parts = line.split(':');
        return {
          email: parts[0]?.trim(),
          recoveryCode: parts[1]?.trim(),
          mcign: parts[2]?.trim() || null
        };
      })
      .filter(item => item.email && item.recoveryCode);

    if (items.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid lines formatted as email:recoverycode(:mcign)' });
    }

    const results = [];
    for (const item of items) {
      try {
        const resSec = await secureWithRecoveryCode({
          userId: req.user.id,
          email: item.email,
          recoveryCode: item.recoveryCode,
          mcign: item.mcign
        });
        results.push({
          email: item.email,
          success: resSec.success,
          uid: resSec.uid || null,
          error: resSec.error || null
        });
      } catch (e) {
        results.push({
          email: item.email,
          success: false,
          error: e.message
        });
      }
    }

    res.json({
      success: true,
      total: items.length,
      successful: results.filter(r => r.success).length,
      results
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Bulk OTP Securing
router.post('/bulk-otp', async (req, res) => {
  try {
    const { items } = req.body; // [{ email, otp, mcign }]
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Array of items required' });
    }

    const results = [];
    for (const item of items) {
      try {
        const resSec = await secureWithOTP({
          userId: req.user.id,
          email: item.email,
          otp: item.otp,
          mcign: item.mcign
        });
        results.push({
          email: item.email,
          success: resSec.success,
          uid: resSec.uid || null,
          error: resSec.error || null
        });
      } catch (e) {
        results.push({
          email: item.email,
          success: false,
          error: e.message
        });
      }
    }

    res.json({
      success: true,
      total: items.length,
      successful: results.filter(r => r.success).length,
      results
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
