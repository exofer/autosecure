const { query, getConfig, getDefaultDomain } = require('../db');

function getUserOwnedEmails(userId) {
  const uid = String(userId || '').trim();
  if (!uid) return [];
  const set = new Set();

  try {
    for (const r of query('SELECT email FROM registeredemails WHERE user_id = ?', [uid])) {
      if (r.email) set.add(String(r.email).trim().toLowerCase());
    }
  } catch (_) {}

  try {
    for (const r of query('SELECT email FROM email_notifier WHERE user_id = ?', [uid])) {
      if (r.email) set.add(String(r.email).trim().toLowerCase());
    }
  } catch (_) {}

  try {
    for (const r of query('SELECT email, secemail FROM accounts WHERE user_id = ?', [uid])) {
      if (r.email && String(r.email).includes('@')) set.add(String(r.email).trim().toLowerCase());
      if (r.secemail && String(r.secemail).includes('@')) set.add(String(r.secemail).trim().toLowerCase());
    }
  } catch (_) {}

  return Array.from(set);
}

function getConfiguredDomains() {
  const config = getConfig();
  const list = [];
  if (Array.isArray(config.domains)) list.push(...config.domains);
  if (Array.isArray(config.domain)) list.push(...config.domain);
  else if (typeof config.domain === 'string') list.push(config.domain);
  const def = getDefaultDomain();
  if (def) list.push(def);
  return [...new Set(list.map(d => String(d || '').trim().toLowerCase()).filter(Boolean))];
}

function isAllowedMailDomain(email) {
  const clean = String(email || '').trim().toLowerCase();
  const parts = clean.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const configured = getConfiguredDomains();
  if (!configured.length) return true;
  return configured.includes(parts[1]);
}

module.exports = {
  getUserOwnedEmails,
  getConfiguredDomains,
  isAllowedMailDomain
};
