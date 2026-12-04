const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { get, query, run, getConfig } = require('../db');
const { SESSION_COOKIE_NAME, buildUserObject, authMiddleware } = require('../auth');
const { hashPasscode, verifyPasscode } = require('../services/shareService');

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function createSession(res, userId, req) {
  const sessionToken = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;
  const ua = String(req.headers['user-agent'] || '').slice(0, 200);

  run(
    'INSERT INTO dashboard_sessions (session_token, user_id, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, ?)',
    [sessionToken, userId, ua, now, expiresAt]
  );

  res.cookie(SESSION_COOKIE_NAME, sessionToken, {
    maxAge: SESSION_TTL_MS,
    httpOnly: true,
    sameSite: 'lax'
  });

  return sessionToken;
}

// Register a new dashboard user
router.post('/register', (req, res) => {
  try {
    const { username, email, password } = req.body || {};
    const cleanUser = String(username || '').trim();
    const cleanEmail = email ? String(email).trim().toLowerCase() : null;
    const cleanPass = String(password || '');

    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(cleanUser)) {
      return res.status(400).json({
        success: false,
        error: 'Username must be 3–32 characters (letters, numbers, _, ., -).'
      });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ success: false, error: 'Invalid email address.' });
    }
    if (cleanPass.length < 6 || cleanPass.length > 128) {
      return res.status(400).json({ success: false, error: 'Password must be 6–128 characters.' });
    }

    const existingUser = get('SELECT id FROM dashboard_users WHERE LOWER(username) = LOWER(?)', [cleanUser]);
    if (existingUser) {
      return res.status(409).json({ success: false, error: 'Username is already taken.' });
    }
    if (cleanEmail) {
      const existingEmail = get('SELECT id FROM dashboard_users WHERE LOWER(email) = LOWER(?)', [cleanEmail]);
      if (existingEmail) {
        return res.status(409).json({ success: false, error: 'Email is already registered.' });
      }
    }

    const now = Date.now();
    const passwordHash = hashPasscode(cleanPass);
    const result = run(
      'INSERT INTO dashboard_users (username, email, password_hash, is_admin, created_at, last_login_at) VALUES (?, ?, ?, 0, ?, ?)',
      [cleanUser, cleanEmail, passwordHash, now, now]
    );

    const row = get('SELECT * FROM dashboard_users WHERE id = ?', [result.lastInsertRowid]);
    createSession(res, row.id, req);

    res.json({
      success: true,
      user: buildUserObject(row)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Login with username or email + password
router.post('/login', (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    const idClean = String(identifier || '').trim();
    const pass = String(password || '');

    if (!idClean || !pass) {
      return res.status(400).json({ success: false, error: 'Username/email and password are required.' });
    }

    const userRow = get(
      'SELECT * FROM dashboard_users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)',
      [idClean, idClean]
    );

    if (!userRow || !verifyPasscode(pass, userRow.password_hash)) {
      return res.status(401).json({ success: false, error: 'Invalid username/email or password.' });
    }

    run('UPDATE dashboard_users SET last_login_at = ? WHERE id = ?', [Date.now(), userRow.id]);
    createSession(res, userRow.id, req);

    res.json({
      success: true,
      user: buildUserObject(userRow)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Logout
router.post('/logout', (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (token) {
    run('DELETE FROM dashboard_sessions WHERE session_token = ?', [token]);
  }
  res.clearCookie(SESSION_COOKIE_NAME);
  res.json({ success: true });
});

// Current authenticated user
router.get('/me', authMiddleware, (req, res) => {
  res.json({ success: true, user: req.user });
});

// Link a Discord account ID (with optional Discord username)
router.post('/link-discord', authMiddleware, (req, res) => {
  try {
    const { discordId, discordUsername } = req.body || {};
    const cleanId = String(discordId || '').trim();
    const cleanTag = discordUsername ? String(discordUsername).trim().slice(0, 64) : null;

    if (!/^\d{17,20}$/.test(cleanId)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid Discord User ID (17–20 digits).'
      });
    }

    const conflict = get(
      'SELECT id FROM dashboard_users WHERE discord_id = ? AND id != ?',
      [cleanId, req.user.webUserId]
    );
    if (conflict) {
      return res.status(409).json({
        success: false,
        error: 'This Discord account is already linked to another user.'
      });
    }

    run(
      'UPDATE dashboard_users SET discord_id = ?, discord_username = ? WHERE id = ?',
      [cleanId, cleanTag, req.user.webUserId]
    );

    const updated = get('SELECT * FROM dashboard_users WHERE id = ?', [req.user.webUserId]);
    res.json({
      success: true,
      user: buildUserObject(updated)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Unlink Discord account
router.post('/unlink-discord', authMiddleware, (req, res) => {
  try {
    run(
      'UPDATE dashboard_users SET discord_id = NULL, discord_username = NULL, discord_avatar = NULL WHERE id = ?',
      [req.user.webUserId]
    );
    const updated = get('SELECT * FROM dashboard_users WHERE id = ?', [req.user.webUserId]);
    res.json({
      success: true,
      user: buildUserObject(updated)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Generate a 6-character Discord link verification code
router.post('/link-code', authMiddleware, (req, res) => {
  try {
    const code = 'SC-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const now = Date.now();
    const expiresAt = now + 15 * 60 * 1000;

    run('DELETE FROM discord_link_codes WHERE user_id = ?', [req.user.webUserId]);
    run(
      'INSERT INTO discord_link_codes (code, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
      [code, req.user.webUserId, now, expiresAt]
    );

    res.json({
      success: true,
      data: { code, expiresAt }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// List active sessions for the current user
router.get('/sessions', authMiddleware, (req, res) => {
  try {
    const rows = query(
      'SELECT id, user_agent, created_at, expires_at FROM dashboard_sessions WHERE user_id = ? ORDER BY id DESC',
      [req.user.webUserId]
    );
    res.json({
      success: true,
      data: rows.map(r => ({
        ...r,
        isCurrent: r.id === req.sessionId
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Revoke a session
router.delete('/sessions/:sessionId', authMiddleware, (req, res) => {
  try {
    const del = run(
      'DELETE FROM dashboard_sessions WHERE id = ? AND user_id = ?',
      [req.params.sessionId, req.user.webUserId]
    );
    if (!del.changes) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Optional Discord OAuth2 start (if discordClientId & discordClientSecret are configured in config.json)
router.get('/discord', authMiddleware, (req, res) => {
  const cfg = getConfig();
  if (!cfg.discordClientId || !cfg.discordClientSecret) {
    return res.redirect('/#settings');
  }
  const redirectUri = cfg.discordRedirectUri || `${req.protocol}://${req.get('host')}/api/auth/discord/callback`;
  const url = new URL('https://discord.com/api/oauth2/authorize');
  url.searchParams.set('client_id', cfg.discordClientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'identify');
  res.redirect(url.toString());
});

router.get('/discord/callback', authMiddleware, async (req, res) => {
  try {
    const { code } = req.query;
    const cfg = getConfig();
    if (!code || !cfg.discordClientId || !cfg.discordClientSecret) {
      return res.redirect('/#settings');
    }
    const redirectUri = cfg.discordRedirectUri || `${req.protocol}://${req.get('host')}/api/auth/discord/callback`;
    const body = new URLSearchParams({
      client_id: cfg.discordClientId,
      client_secret: cfg.discordClientSecret,
      grant_type: 'authorization_code',
      code: String(code),
      redirect_uri: redirectUri
    });

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const tokenJson = await tokenRes.json();
    if (!tokenJson.access_token) return res.redirect('/#settings');

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const dUser = await userRes.json();
    if (!dUser?.id) return res.redirect('/#settings');

    run(
      'UPDATE dashboard_users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?',
      [dUser.id, dUser.username || null, dUser.avatar || null, req.user.webUserId]
    );
    res.redirect('/#settings');
  } catch (_) {
    res.redirect('/#settings');
  }
});

module.exports = router;
