const crypto = require('crypto');
const { get, run, isOwner } = require('../db');

const API_TIERS = {
  starter: {
    id: 'starter',
    name: 'Public API',
    priceUsd: 12,
    rateLimitPerMin: 100,
    dailyQuota: 10000,
    monthlyQuota: 250000
  },
  pro: {
    id: 'pro',
    name: 'Public API',
    priceUsd: 12,
    rateLimitPerMin: 100,
    dailyQuota: 10000,
    monthlyQuota: 250000
  },
  enterprise: {
    id: 'enterprise',
    name: 'Public API',
    priceUsd: 12,
    rateLimitPerMin: 100,
    dailyQuota: 10000,
    monthlyQuota: 250000
  }
};

// In-memory sliding-window per-minute rate limiter keyed by api_key.id
const minuteWindows = new Map();

function hashApiKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey)).digest('hex');
}

function generateApiKey() {
  const token = crypto.randomBytes(24).toString('base64url');
  const fullKey = `sc_live_${token}`;
  const prefix = fullKey.slice(0, 16);
  const hash = hashApiKey(fullKey);
  return { fullKey, prefix, hash };
}

function checkSlidingWindow(keyId, limitPerMin) {
  const now = Date.now();
  const windowStart = now - 60000;
  let stamps = minuteWindows.get(keyId) || [];
  stamps = stamps.filter(t => t > windowStart);

  if (stamps.length >= limitPerMin) {
    const oldest = stamps[0];
    const retryAfter = Math.max(1, Math.ceil((oldest + 60000 - now) / 1000));
    minuteWindows.set(keyId, stamps);
    return { allowed: false, remaining: 0, retryAfter };
  }

  stamps.push(now);
  minuteWindows.set(keyId, stamps);
  return { allowed: true, remaining: Math.max(0, limitPerMin - stamps.length), retryAfter: 0 };
}

function apiKeyAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const rawKey = bearer || req.headers['x-api-key'] || null;

  if (!rawKey) {
    return res.status(401).json({
      success: false,
      error: 'Missing API key. Pass Authorization: Bearer sc_live_... header.'
    });
  }

  const keyHash = hashApiKey(rawKey);
  const keyRow = get('SELECT * FROM api_keys WHERE key_hash = ? AND is_active = 1', [keyHash]);
  if (!keyRow) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or revoked API key.'
    });
  }

  // Reset daily/monthly counters if rolled over
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  let reqToday = keyRow.last_reset_day === today ? (keyRow.requests_today || 0) : 0;
  let reqMonth = keyRow.last_reset_month === month ? (keyRow.requests_month || 0) : 0;

  if (reqToday >= keyRow.daily_quota) {
    return res.status(429).json({
      success: false,
      error: 'Daily API quota exceeded. Upgrade your API tier or wait until UTC midnight.'
    });
  }
  if (reqMonth >= keyRow.monthly_quota) {
    return res.status(429).json({
      success: false,
      error: 'Monthly API quota exceeded. Upgrade your API tier to continue.'
    });
  }

  const rate = checkSlidingWindow(keyRow.id, keyRow.rate_limit_per_min);
  res.setHeader('X-RateLimit-Limit', String(keyRow.rate_limit_per_min));
  res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
  res.setHeader('X-Quota-Daily-Remaining', String(Math.max(0, keyRow.daily_quota - reqToday - 1)));
  res.setHeader('X-Quota-Monthly-Remaining', String(Math.max(0, keyRow.monthly_quota - reqMonth - 1)));

  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfter));
    return res.status(429).json({
      success: false,
      error: `Rate limit exceeded (${keyRow.rate_limit_per_min}/min). Retry in ${rate.retryAfter}s.`
    });
  }

  // Increment usage
  reqToday += 1;
  reqMonth += 1;
  run(
    'UPDATE api_keys SET requests_today = ?, requests_month = ?, last_reset_day = ?, last_reset_month = ?, last_used_at = ? WHERE id = ?',
    [reqToday, reqMonth, today, month, Date.now(), keyRow.id]
  );

  res.on('finish', () => {
    try {
      run(
        'INSERT INTO api_usage_logs (api_key_id, endpoint, method, status_code, created_at) VALUES (?, ?, ?, ?, ?)',
        [keyRow.id, req.originalUrl.split('?')[0], req.method, res.statusCode, Date.now()]
      );
    } catch (_) {}
  });

  req.apiKey = {
    ...keyRow,
    requests_today: reqToday,
    requests_month: reqMonth
  };
  req.user = {
    id: keyRow.user_id,
    webUserId: keyRow.web_user_id,
    isAdmin: isOwner(keyRow.user_id),
    isOwner: isOwner(keyRow.user_id)
  };

  next();
}

module.exports = {
  API_TIERS,
  hashApiKey,
  generateApiKey,
  apiKeyAuth
};
