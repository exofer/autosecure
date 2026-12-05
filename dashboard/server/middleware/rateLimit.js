// Sliding-window in-memory rate limiter for sensitive endpoints (auth, master unlock, share unlock)
const buckets = new Map();

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 10, keyPrefix = 'rl' } = {}) {
  return (req, res, next) => {
    const ip = (req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : null)
      || req.ip
      || req.socket?.remoteAddress
      || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    const cutoff = now - windowMs;

    let timestamps = buckets.get(key) || [];
    timestamps = timestamps.filter(ts => ts > cutoff);

    if (timestamps.length >= max) {
      const retrySec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        success: false,
        error: `Too many attempts. Please try again in ${retrySec}s.`
      });
    }

    timestamps.push(now);
    buckets.set(key, timestamps);

    // Opportunistic cleanup so memory stays bounded
    if (buckets.size > 5000) {
      for (const [k, arr] of buckets.entries()) {
        if (!arr.length || arr[arr.length - 1] <= cutoff) buckets.delete(k);
      }
    }

    next();
  };
}

module.exports = { createRateLimiter };
