const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { get, run } = require('../db');
const { getSessionFromRequest } = require('../auth');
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

// Save a shared account into the logged-in user's own account list
router.post('/:token/save', (req, res) => {
  try {
    const session = getSessionFromRequest(req);
    if (!session || !session.user) {
      return res.status(401).json({ success: false, error: 'You must be logged in to save this account' });
    }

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

    const src = getFullAccountDetails(share.uid);
    if (!src) {
      return res.status(404).json({ success: false, error: 'Shared account no longer exists' });
    }

    const targetUserId = session.user.id;
    const alreadyOwned = get(
      'SELECT uid FROM accounts WHERE uid = ? AND user_id = ?',
      [share.uid, targetUserId]
    );
    if (alreadyOwned) {
      return res.json({ success: true, uid: share.uid, alreadySaved: true, message: 'Account is already in your list' });
    }

    const newUid = crypto.randomBytes(6).toString('hex');
    const nowEpoch = Math.floor(Date.now() / 1000);

    run(
      `INSERT INTO accounts (uid, user_id, username, ownsmc, capes, email, recoverycode, secemail, secretkey, password, stats_id, time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newUid,
        targetUserId,
        src.username || 'Unknown',
        src.ownsmc || 'Unknown',
        src.capes || 'None',
        src.email || '',
        src.recoverycode || '',
        src.secemail || '',
        src.secretkey || 'Disabled',
        src.password || '',
        src.stats_id || null,
        nowEpoch
      ]
    );

    run(
      'INSERT INTO accountsbyuser (user_id, uid, time, claimed) VALUES (?, ?, ?, 0)',
      [targetUserId, newUid, nowEpoch]
    );

    if (src.extra) {
      run(
        `INSERT INTO extrainformation (uid, user_id, ogo, newgamertag, gtg, cards, subscriptions, addresses, devices, creationdate, ssid, capes, lunar)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newUid,
          targetUserId,
          src.extra.ogo || null,
          src.extra.newgamertag || null,
          src.extra.gtg || null,
          src.extra.cards || null,
          src.extra.subscriptions || null,
          src.extra.addresses || null,
          src.extra.devices || null,
          src.extra.creationdate || null,
          src.extra.ssid || null,
          src.extra.capes || null,
          src.extra.lunar || null
        ]
      );
    }

    res.json({ success: true, uid: newUid, message: 'Account saved to your account list' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
