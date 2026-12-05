const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '../../logs');
const MAX_LOG_BYTES = 5 * 1024 * 1024; // 5 MB rotation threshold
const SENSITIVE_KEYS = new Set([
  'password', 'passcode', 'token', 'apikey', 'api_key', 'secret',
  'secretkey', 'recoverycode', 'otp', 'cookie', 'authorization', 'ssid'
]);

try {
  fs.mkdirSync(LOG_DIR, { recursive: true });
} catch (_) {}

function redactObject(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 3) return obj;
  if (Array.isArray(obj)) return obj.slice(0, 20).map(item => redactObject(item, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object') {
      out[k] = redactObject(v, depth + 1);
    } else if (typeof v === 'string' && v.length > 240) {
      out[k] = v.slice(0, 240) + '…';
    } else {
      out[k] = v;
    }
  }
  return out;
}

function rotateIfNeeded(filePath) {
  try {
    if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (stat.size >= MAX_LOG_BYTES) {
        const rotated = `${filePath}.${Date.now()}.bak`;
        fs.renameSync(filePath, rotated);
      }
    }
  } catch (_) {}
}

function appendJsonLine(filename, entry) {
  const filePath = path.join(LOG_DIR, filename);
  rotateIfNeeded(filePath);
  const line = JSON.stringify(entry) + '\n';
  fs.appendFile(filePath, line, () => {});
}

let dbModule = null;
function getDb() {
  if (!dbModule) {
    try {
      dbModule = require('../db');
    } catch (_) {
      return null;
    }
  }
  return dbModule;
}

let insertCount = 0;
function persistLogToDb(entry) {
  const db = getDb();
  if (!db || typeof db.run !== 'function') return;
  try {
    db.run(
      `INSERT INTO request_logs (request_id, channel, method, path, status_code, duration_ms, ip, user_id, api_key_prefix, api_key_tier, user_agent, error_message, meta_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.requestId,
        entry.channel,
        entry.method,
        entry.path,
        entry.statusCode,
        entry.durationMs,
        entry.ip || null,
        entry.userId || null,
        entry.apiKeyPrefix || null,
        entry.apiKeyTier || null,
        entry.userAgent || null,
        entry.error || null,
        entry.meta ? JSON.stringify(entry.meta) : null,
        entry.ts
      ]
    );
    insertCount++;
    if (insertCount % 250 === 0) {
      db.run('DELETE FROM request_logs WHERE id NOT IN (SELECT id FROM request_logs ORDER BY id DESC LIMIT 5000)');
    }
  } catch (_) {}
}

function logRequest(entry) {
  const record = {
    ts: entry.ts || Date.now(),
    iso: new Date(entry.ts || Date.now()).toISOString(),
    requestId: entry.requestId,
    channel: entry.channel,
    method: entry.method,
    path: entry.path,
    statusCode: entry.statusCode,
    durationMs: entry.durationMs,
    ip: entry.ip,
    userId: entry.userId || null,
    apiKeyPrefix: entry.apiKeyPrefix || null,
    apiKeyTier: entry.apiKeyTier || null,
    userAgent: entry.userAgent ? String(entry.userAgent).slice(0, 160) : null,
    error: entry.error || null,
    meta: entry.meta ? redactObject(entry.meta) : null
  };

  if (record.channel === 'api-v1') {
    appendJsonLine('api-v1.log', record);
  } else if (record.channel === 'dashboard') {
    appendJsonLine('dashboard.log', record);
  }

  if (record.statusCode >= 500 || record.error) {
    appendJsonLine('errors.log', record);
  }

  if (record.channel !== 'static' || record.statusCode >= 400) {
    persistLogToDb(record);
  }

  if (record.channel !== 'static') {
    const tag = record.channel === 'api-v1' ? '[API-V1]' : '[DASH]';
    const actor = record.apiKeyPrefix
      ? `key=${record.apiKeyPrefix}(${record.apiKeyTier || 'tier'})`
      : (record.userId ? `uid=${record.userId}` : 'anon');
    const errPart = record.error ? ` err="${record.error}"` : '';
    console.log(`${tag} ${record.method} ${record.path} -> ${record.statusCode} (${record.durationMs}ms) [${actor}] ip=${record.ip}${errPart}`);
  }
}

function logError(context, err, extra = {}) {
  const record = {
    ts: Date.now(),
    iso: new Date().toISOString(),
    channel: extra.channel || 'system',
    context,
    message: err?.message || String(err),
    stack: err?.stack ? String(err.stack).split('\n').slice(0, 8).join('\n') : null,
    ...redactObject(extra)
  };
  appendJsonLine('errors.log', record);
  console.error(`[ERROR:${context}]`, record.message);
}

module.exports = {
  LOG_DIR,
  logRequest,
  logError,
  redactObject
};
