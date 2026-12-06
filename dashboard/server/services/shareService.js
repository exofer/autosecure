const crypto = require('crypto');
const { get } = require('../db');
const { calculateAccountValueFromRecord } = require('../../../autosecure/utils/accounts/valueCalculator');

function hashPasscode(passcode) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(passcode), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscode(passcode, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(String(passcode), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function generateShareToken() {
  return crypto.randomBytes(12).toString('base64url');
}

function getFullAccountDetails(uid) {
  const account = get('SELECT * FROM accounts WHERE uid = ?', [uid]);
  if (!account) return null;

  const extra = get('SELECT * FROM extrainformation WHERE uid = ?', [uid]);
  const status = get('SELECT * FROM status WHERE uid = ?', [uid]);
  const quarantined = get('SELECT * FROM quarantine WHERE uuid = ? OR name = ?', [uid, account.username]);

  let parsedStats = null;
  if (account.stats_id && account.stats_id !== 'null') {
    try {
      parsedStats = JSON.parse(account.stats_id);
    } catch (_) {}
  }

  const extractCapeNames = (val) => {
    if (!val || val === 'None' || val === 'null' || val === '[]') return [];
    if (Array.isArray(val)) {
      return val.flatMap(extractCapeNames);
    }
    if (typeof val === 'object') {
      const name = val.alias || val.name || val.id || '';
      return name && name !== '[object Object]' ? [String(name).trim()] : [];
    }
    const str = String(val).trim();
    if (!str || str === '[object Object]') return [];
    if (str.startsWith('[') || str.startsWith('{')) {
      try { return extractCapeNames(JSON.parse(str)); } catch (_) {}
    }
    return str.split(',').map(s => s.trim()).filter(s => s && s !== '[object Object]' && s !== 'None');
  };

  const rawCapes = [
    ...extractCapeNames(extra?.capes),
    ...extractCapeNames(account.capes),
    ...extractCapeNames(parsedStats?.capes)
  ];
  const capesList = [...new Set(rawCapes)];

  const valueInfo = calculateAccountValueFromRecord({ ...account, capes: capesList }, parsedStats, extra);

  return {
    ...account,
    capes: capesList.length ? capesList.join(', ') : 'None',
    capesList,
    stats: parsedStats,
    extra: extra || null,
    status: status || null,
    quarantine: quarantined || null,
    estimatedValue: valueInfo.totalUsd,
    valueBreakdown: valueInfo.breakdown,
    valueItems: valueInfo.items
  };
}

module.exports = {
  hashPasscode,
  verifyPasscode,
  generateShareToken,
  getFullAccountDetails
};
