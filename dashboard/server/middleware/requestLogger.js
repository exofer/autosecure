const crypto = require('crypto');
const { logRequest } = require('../utils/logger');

function classifyChannel(reqPath) {
  if (reqPath.startsWith('/api/v1')) return 'api-v1';
  if (reqPath.startsWith('/api/') || reqPath === '/health' || reqPath === '/api-docs') return 'dashboard';
  if (reqPath.startsWith('/assets/') || reqPath.startsWith('/css/') || reqPath.startsWith('/js/')) return 'static';
  return 'dashboard';
}

function requestLogger(req, res, next) {
  const requestId = `req_${crypto.randomBytes(6).toString('hex')}`;
  const startNs = process.hrtime.bigint();
  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  // Capture error messages from JSON responses if any
  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (body && typeof body === 'object' && body.success === false && body.error) {
      res.locals._errorMessage = String(body.error).slice(0, 300);
    }
    return origJson(body);
  };

  res.on('finish', () => {
    const durationMs = Number((process.hrtime.bigint() - startNs) / 1000000n);
    const reqPath = req.originalUrl ? req.originalUrl.split('?')[0] : req.path;
    const channel = classifyChannel(reqPath);
    const ip = (req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : null) || req.ip || req.socket?.remoteAddress || 'unknown';

    const meta = {};
    if (Object.keys(req.query || {}).length > 0) meta.query = req.query;
    if (req.method !== 'GET' && req.body && typeof req.body === 'object' && Object.keys(req.body).length > 0) {
      meta.bodyKeys = Object.keys(req.body).slice(0, 20);
    }

    logRequest({
      ts: Date.now(),
      requestId,
      channel,
      method: req.method,
      path: reqPath,
      statusCode: res.statusCode,
      durationMs,
      ip,
      userId: req.user?.id || null,
      apiKeyPrefix: req.apiKey?.key_prefix || null,
      apiKeyTier: req.apiKey?.tier || null,
      userAgent: req.headers['user-agent'] || null,
      error: res.locals._errorMessage || null,
      meta: Object.keys(meta).length ? meta : null
    });
  });

  next();
}

module.exports = { requestLogger };
