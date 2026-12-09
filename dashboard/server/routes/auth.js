const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const { get, query, run, getConfig } = require('../db');
const { SESSION_COOKIE_NAME, buildUserObject, getSessionFromRequest, authMiddleware } = require('../auth');
const { hashPasscode, verifyPasscode } = require('../services/shareService');
const { createRateLimiter } = require('../middleware/rateLimit');

const authRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 12, keyPrefix: 'auth' });
const masterRateLimit = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 6, keyPrefix: 'master' });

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
router.post('/register', authRateLimit, (req, res) => {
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
router.post('/login', authRateLimit, (req, res) => {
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

// Change account password
router.post('/change-password', authRateLimit, authMiddleware, (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    const newPass = String(newPassword || '');

    if (newPass.length < 6 || newPass.length > 128) {
      return res.status(400).json({ success: false, error: 'New password must be 6–128 characters.' });
    }

    const userRow = get('SELECT * FROM dashboard_users WHERE id = ?', [req.user.id]);
    if (!userRow) {
      return res.status(404).json({ success: false, error: 'Account not found.' });
    }

    if (userRow.password_hash) {
      const curPass = String(currentPassword || '');
      if (!curPass || !verifyPasscode(curPass, userRow.password_hash)) {
        return res.status(401).json({ success: false, error: 'Current password is incorrect.' });
      }
    }

    const nextHash = hashPasscode(newPass);
    run('UPDATE dashboard_users SET password_hash = ? WHERE id = ?', [nextHash, userRow.id]);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Elevate current session to Admin using master password from config.json
router.post('/admin-unlock', masterRateLimit, authMiddleware, (req, res) => {
  try {
    const cfg = getConfig();
    const configured = cfg.adminMasterPassword || cfg.masterPassword || process.env.ADMIN_MASTER_PASSWORD || '';
    if (!configured || !String(configured).trim()) {
      return res.status(400).json({
        success: false,
        error: 'adminMasterPassword is not set in config.json.'
      });
    }

    const submitted = String(req.body?.password || '');
    if (!submitted) {
      return res.status(400).json({ success: false, error: 'Master password is required.' });
    }

    const a = crypto.createHash('sha256').update(submitted).digest();
    const b = crypto.createHash('sha256').update(String(configured)).digest();
    if (!crypto.timingSafeEqual(a, b)) {
      return res.status(403).json({ success: false, error: 'Incorrect master password.' });
    }

    const elevatedUntil = Date.now() + 12 * 60 * 60 * 1000;
    run('UPDATE dashboard_sessions SET admin_elevated_until = ? WHERE id = ?', [elevatedUntil, req.sessionId]);

    try {
      run(
        'INSERT INTO admin_audit_logs (admin_id, admin_username, action, target, details, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [String(req.user.id), String(req.user.username || ''), 'MASTER_PASSWORD_UNLOCK', `session:${req.sessionId}`, 'Elevated session via config.json master password', String(req.ip || ''), Date.now()]
      );
    } catch (_) {}

    const row = get('SELECT * FROM dashboard_users WHERE id = ?', [req.user.webUserId]);
    res.json({
      success: true,
      user: buildUserObject(row, true)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/admin-lock', authMiddleware, (req, res) => {
  try {
    run('UPDATE dashboard_sessions SET admin_elevated_until = 0 WHERE id = ?', [req.sessionId]);
    const row = get('SELECT * FROM dashboard_users WHERE id = ?', [req.user.webUserId]);
    res.json({ success: true, user: buildUserObject(row, false) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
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

function getDiscordOAuthConfig(req) {
  const cfg = getConfig();
  let clientId = cfg.discordClientId || process.env.DISCORD_CLIENT_ID || '';
  if (!clientId && Array.isArray(cfg.tokens) && cfg.tokens[0]) {
    try {
      const part = String(cfg.tokens[0]).split('.')[0];
      const decoded = Buffer.from(part, 'base64').toString('utf8');
      if (/^\d{17,20}$/.test(decoded)) clientId = decoded;
    } catch (_) {}
  }
  const clientSecret = cfg.discordClientSecret || process.env.DISCORD_CLIENT_SECRET || '';
  const redirectUri = cfg.discordRedirectUri || `${req.protocol}://${req.get('host')}/api/auth/discord/callback`;
  return { clientId, clientSecret, redirectUri };
}

function makeUniqueUsername(base) {
  const cleaned = String(base || 'discord_user').replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 24) || 'discord_user';
  let candidate = cleaned.length >= 3 ? cleaned : `${cleaned}_cat`;
  let suffix = 1;
  while (get('SELECT id FROM dashboard_users WHERE LOWER(username) = LOWER(?)', [candidate])) {
    candidate = `${cleaned.slice(0, 24)}_${suffix++}`;
  }
  return candidate;
}

// Public OAuth provider capabilities
router.get('/providers', (req, res) => {
  const { clientId, clientSecret, redirectUri } = getDiscordOAuthConfig(req);
  res.json({
    success: true,
    data: {
      discordOAuthEnabled: Boolean(clientId && clientSecret),
      discordClientId: clientId || null,
      redirectUri
    }
  });
});

// Discord OAuth2 start — supports both logging in and linking an existing account
router.get('/discord', (req, res) => {
  const { clientId, clientSecret, redirectUri } = getDiscordOAuthConfig(req);
  if (!clientId || !clientSecret) {
    return res.redirect('/#auth?oauth_error=not_configured');
  }

  const state = crypto.randomBytes(16).toString('base64url');
  res.cookie('sc_oauth_state', state, {
    maxAge: 10 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax'
  });

  const url = new URL('https://discord.com/api/oauth2/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'identify');
  url.searchParams.set('state', state);
  res.redirect(url.toString());
});

// Discord OAuth2 callback — logs in / auto-registers by Discord ID, or links if already signed in
router.get('/discord/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    const expectedState = req.cookies?.sc_oauth_state;
    res.clearCookie('sc_oauth_state');

    if (!code || !state || !expectedState || state !== expectedState) {
      return res.redirect('/#auth?oauth_error=invalid_state');
    }

    const { clientId, clientSecret, redirectUri } = getDiscordOAuthConfig(req);
    if (!clientId || !clientSecret) {
      return res.redirect('/#auth?oauth_error=not_configured');
    }

    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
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
    if (!tokenJson.access_token) {
      return res.redirect('/#auth?oauth_error=token_exchange_failed');
    }

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` }
    });
    const dUser = await userRes.json();
    if (!dUser?.id) {
      return res.redirect('/#auth?oauth_error=profile_fetch_failed');
    }

    const dTag = dUser.global_name || dUser.username || null;
    const existingSession = getSessionFromRequest(req);

    // Case 1: User is already signed in -> link Discord account to their web user
    if (existingSession) {
      const conflict = get(
        'SELECT id FROM dashboard_users WHERE discord_id = ? AND id != ?',
        [dUser.id, existingSession.user.webUserId]
      );
      if (conflict) {
        return res.redirect('/#settings?oauth_error=already_linked');
      }
      run(
        'UPDATE dashboard_users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?',
        [dUser.id, dTag, dUser.avatar || null, existingSession.user.webUserId]
      );
      return res.redirect('/#settings');
    }

    // Case 2: Not signed in -> log in or auto-register using Discord ID from bot database
    let userRow = get('SELECT * FROM dashboard_users WHERE discord_id = ?', [dUser.id]);
    const now = Date.now();

    if (userRow) {
      run(
        'UPDATE dashboard_users SET discord_username = ?, discord_avatar = ?, last_login_at = ? WHERE id = ?',
        [dTag, dUser.avatar || null, now, userRow.id]
      );
    } else {
      const username = makeUniqueUsername(dUser.username || dTag);
      const randomPassHash = hashPasscode(crypto.randomBytes(24).toString('hex'));
      const result = run(
        'INSERT INTO dashboard_users (username, email, password_hash, discord_id, discord_username, discord_avatar, is_admin, created_at, last_login_at) VALUES (?, NULL, ?, ?, ?, ?, 0, ?, ?)',
        [username, randomPassHash, dUser.id, dTag, dUser.avatar || null, now, now]
      );
      userRow = get('SELECT * FROM dashboard_users WHERE id = ?', [result.lastInsertRowid]);
    }

    createSession(res, userRow.id, req);
    res.redirect('/#overview');
  } catch (_) {
    res.redirect('/#auth?oauth_error=callback_failed');
  }
});

module.exports = router;
