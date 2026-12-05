const express = require('express');
const router = express.Router();
const { query, get } = require('../db');
const { getUserOwnedEmails } = require('../utils/emailScope');

function extractQuickCode(text) {
  if (!text) return null;
  const m = String(text).match(/(?:code|otp|verification code|security code)[\s:]*([0-9]{4,8})|\b([0-9]{6,7})\b/i);
  return m ? (m[1] || m[2]) : null;
}

// Initial activity feed snapshot for Overview
router.get('/feed', (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;

    const accs = isAdmin
      ? query('SELECT uid, username, ownsmc, capes, time FROM accounts ORDER BY id DESC LIMIT 8')
      : query(
          `SELECT DISTINCT a.uid, a.username, a.ownsmc, a.capes, a.time
           FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid
           WHERE u.user_id = ? AND a.user_id = ?
           ORDER BY a.id DESC LIMIT 8`,
          [userId, userId]
        );

    let emails = [];
    if (isAdmin) {
      emails = query('SELECT id, sender, receiver, subject, description, time FROM emails ORDER BY id DESC LIMIT 6');
    } else {
      const owned = getUserOwnedEmails(userId);
      if (owned.length) {
        emails = query(
          `SELECT id, sender, receiver, subject, description, time FROM emails WHERE LOWER(receiver) IN (${owned.map(() => '?').join(',')}) ORDER BY id DESC LIMIT 6`,
          owned
        );
      }
    }

    const items = [
      ...accs.map(a => ({
        type: 'account',
        id: a.uid,
        title: a.username || 'Account Secured',
        subtitle: `${a.ownsmc || 'Microsoft'}${a.capes && a.capes !== 'None' ? ` · ${a.capes}` : ''}`,
        ts: Number(a.time) > 1e12 ? Number(a.time) : Number(a.time) * 1000
      })),
      ...emails.map(e => {
        const code = extractQuickCode(e.description || e.subject);
        return {
          type: 'email',
          id: e.id,
          title: e.subject || 'New Email',
          subtitle: `${e.receiver || ''}${code ? ` · Code: ${code}` : ''}`,
          code,
          ts: Number(e.time) > 1e12 ? Number(e.time) : Number(e.time) * 1000
        };
      })
    ]
      .sort((a, b) => (b.ts || 0) - (a.ts || 0))
      .slice(0, 12);

    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Server-Sent Events stream for real-time dashboard notifications
router.get('/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const userId = req.user.id;
  const isAdmin = req.user.isAdmin;

  let lastAccId = get('SELECT COALESCE(MAX(id), 0) as m FROM accounts')?.m || 0;
  let lastEmailId = get('SELECT COALESCE(MAX(id), 0) as m FROM emails')?.m || 0;

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('connected', { ts: Date.now() });

  const pollTimer = setInterval(() => {
    try {
      const newAccs = isAdmin
        ? query('SELECT id, uid, username, ownsmc, capes, time FROM accounts WHERE id > ? ORDER BY id ASC LIMIT 10', [lastAccId])
        : query(
            `SELECT DISTINCT a.id, a.uid, a.username, a.ownsmc, a.capes, a.time
             FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid
             WHERE a.id > ? AND u.user_id = ? AND a.user_id = ?
             ORDER BY a.id ASC LIMIT 10`,
            [lastAccId, userId, userId]
          );

      for (const a of newAccs) {
        if (a.id > lastAccId) lastAccId = a.id;
        sendEvent('account_secured', {
          uid: a.uid,
          username: a.username || 'Account Secured',
          ownsmc: a.ownsmc || 'Microsoft',
          capes: a.capes || 'None',
          ts: Date.now()
        });
      }

      let newEmails = [];
      if (isAdmin) {
        newEmails = query('SELECT id, sender, receiver, subject, description, time FROM emails WHERE id > ? ORDER BY id ASC LIMIT 10', [lastEmailId]);
      } else {
        const owned = getUserOwnedEmails(userId);
        if (owned.length) {
          newEmails = query(
            `SELECT id, sender, receiver, subject, description, time FROM emails WHERE id > ? AND LOWER(receiver) IN (${owned.map(() => '?').join(',')}) ORDER BY id ASC LIMIT 10`,
            [lastEmailId, ...owned]
          );
        }
      }

      for (const e of newEmails) {
        if (e.id > lastEmailId) lastEmailId = e.id;
        sendEvent('email_received', {
          id: e.id,
          sender: e.sender,
          receiver: e.receiver,
          subject: e.subject,
          code: extractQuickCode(e.description || e.subject),
          ts: Date.now()
        });
      }
    } catch (_) {}
  }, 2500);

  const keepaliveTimer = setInterval(() => {
    res.write(': keepalive\n\n');
  }, 20000);

  req.on('close', () => {
    clearInterval(pollTimer);
    clearInterval(keepaliveTimer);
  });
});

module.exports = router;
