const { isOwner, get } = require('./db');

const SESSION_COOKIE_NAME = 'sc_session';

function buildUserObject(row, elevated = false) {
  if (!row) return null;
  const discordId = row.discord_id ? String(row.discord_id).trim() : null;
  const admin = Boolean(elevated) || Boolean(row.is_admin) || (discordId ? isOwner(discordId) : false);
  const effectiveId = discordId || `web_${row.id}`;

  const blacklistCheck = discordId
    ? get(
        `SELECT reason FROM autosecureblacklist WHERE user_id = ?
         UNION
         SELECT 'Blacklisted' as reason FROM blacklisted WHERE user_id = ?`,
        [discordId, discordId]
      )
    : null;

  let license = null;
  let botAccountsCount = 0;
  if (discordId) {
    try {
      const licRow = get(
        'SELECT license, expiry, istrial FROM usedLicenses WHERE user_id = ? ORDER BY expiry DESC LIMIT 1',
        [discordId]
      );
      if (licRow) {
        const expMs = Number(licRow.expiry) > 1e12 ? Number(licRow.expiry) : Number(licRow.expiry) * 1000;
        license = {
          active: Number.isFinite(expMs) ? expMs > Date.now() : true,
          expiry: expMs || null,
          isTrial: Boolean(licRow.istrial)
        };
      }
      const accCountRow = get(
        'SELECT COUNT(DISTINCT uid) as cnt FROM accountsbyuser WHERE user_id = ?',
        [discordId]
      );
      botAccountsCount = accCountRow?.cnt || 0;
    } catch (_) {}
  }

  return {
    webUserId: row.id,
    username: row.username,
    email: row.email || null,
    id: effectiveId,
    discordId,
    discordUsername: row.discord_username || null,
    discordAvatar: row.discord_avatar || null,
    license,
    botAccountsCount,
    isOwner: admin,
    isAdmin: admin,
    masterElevated: Boolean(elevated),
    isBlacklisted: !!blacklistCheck,
    blacklistReason: blacklistCheck ? blacklistCheck.reason : null,
    createdAt: row.created_at
  };
}

function getSessionFromRequest(req) {
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : null;
  const token = bearer || req.cookies?.[SESSION_COOKIE_NAME] || null;
  if (!token) return null;

  const row = get(
    `SELECT s.id as session_id, s.session_token, s.expires_at, s.admin_elevated_until,
            u.id, u.username, u.email, u.discord_id, u.discord_username, u.discord_avatar, u.is_admin, u.created_at
     FROM dashboard_sessions s
     JOIN dashboard_users u ON u.id = s.user_id
     WHERE s.session_token = ?`,
    [token]
  );

  if (!row) return null;
  if (row.expires_at && Date.now() > row.expires_at) {
    return null;
  }

  const elevated = Boolean(row.admin_elevated_until && Date.now() < Number(row.admin_elevated_until));

  return {
    sessionId: row.session_id,
    sessionToken: row.session_token,
    user: buildUserObject(row, elevated)
  };
}

function authMiddleware(req, res, next) {
  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please log in.'
    });
  }

  if (session.user?.isBlacklisted) {
    return res.status(403).json({
      success: false,
      error: `Account blacklisted: ${session.user.blacklistReason || 'Access denied'}`
    });
  }

  req.sessionId = session.sessionId;
  req.sessionToken = session.sessionToken;
  req.user = session.user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Admin access required.'
    });
  }
  next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  buildUserObject,
  getSessionFromRequest,
  authMiddleware,
  requireAdmin
};
