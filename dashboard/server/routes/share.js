const express = require('express');
const router = express.Router();
const { get, run } = require('../db');
const { verifyPasscode, getFullAccountDetails } = require('../services/shareService');
const { createRateLimiter } = require('../middleware/rateLimit');

const shareUnlockLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 12, keyPrefix: 'share' });

// Public metadata check for a shared account link (no sensitive fields exposed)
router.get('/:token', (req, res) => {
  try {
    const { token } = req.params;
    const share = get('SELECT id, share_token, uid, created_at, expires_at, views FROM account_shares WHERE share_token = ?', [token]);
    if (!share) {
      return res.status(404).json({ success: false, error: 'Share link not found or revoked' });
    }
    if (share.expires_at && Date.now() > share.expires_at) {
      return res.status(410).json({ success: false, error: 'This share link has expired' });
    }

    const account = get('SELECT username, ownsmc, time FROM accounts WHERE uid = ?', [share.uid]);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Shared account no longer exists' });
    }

    res.json({
      success: true,
      data: {
        share_token: share.share_token,
        locked: true,
        username: account.username || 'Account',
        ownsmc: account.ownsmc || 'Unknown',
        created_at: share.created_at,
        expires_at: share.expires_at,
        views: share.views || 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Verify passcode and return full shared account details
router.post('/:token/unlock', shareUnlockLimit, (req, res) => {
  try {
    const { token } = req.params;
    const { passcode } = req.body || {};

    if (!passcode || !String(passcode).trim()) {
      return res.status(400).json({ success: false, error: 'Passcode is required' });
    }

    const share = get('SELECT * FROM account_shares WHERE share_token = ?', [token]);
    if (!share) {
      return res.status(404).json({ success: false, error: 'Share link not found or revoked' });
    }
    if (share.expires_at && Date.now() > share.expires_at) {
      return res.status(410).json({ success: false, error: 'This share link has expired' });
    }

    if (!verifyPasscode(String(passcode), share.passcode_hash)) {
      return res.status(403).json({ success: false, error: 'Incorrect passcode' });
    }

    const account = getFullAccountDetails(share.uid);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Shared account no longer exists' });
    }

    run('UPDATE account_shares SET views = COALESCE(views, 0) + 1 WHERE id = ?', [share.id]);

    res.json({
      success: true,
      data: {
        ...account,
        share: {
          created_at: share.created_at,
          expires_at: share.expires_at,
          views: (share.views || 0) + 1
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
