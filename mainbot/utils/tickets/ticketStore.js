const { queryParams } = require('../../../db/database');

let _schemaReady = false;

async function ensureTicketSchema() {
  if (_schemaReady) return;

  await queryParams(`
    CREATE TABLE IF NOT EXISTS ticket_config (
      guild_id TEXT PRIMARY KEY,
      panel_channel_id TEXT,
      panel_message_id TEXT,
      transcript_channel_id TEXT,
      category_securing_id TEXT,
      category_license_id TEXT,
      category_autosecure_id TEXT,
      category_suggestions_id TEXT,
      ticket_counter INTEGER DEFAULT 0,
      updated_at INTEGER
    )
  `);

  await queryParams(`
    CREATE TABLE IF NOT EXISTS tickets (
      ticket_id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      channel_id TEXT UNIQUE NOT NULL,
      panel_message_id TEXT,
      creator_id TEXT NOT NULL,
      created_by_id TEXT NOT NULL,
      ticket_type TEXT NOT NULL,
      category_id TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      assigned_staff TEXT DEFAULT '[]',
      added_users TEXT DEFAULT '[]',
      removed_users TEXT DEFAULT '[]',
      events TEXT DEFAULT '[]',
      transcript_saved INTEGER DEFAULT 0,
      transcript_message_id TEXT,
      closed_by TEXT,
      closed_at INTEGER,
      created_at INTEGER NOT NULL
    )
  `);

  _schemaReady = true;
}

function safeJsonParse(str, fallback = []) {
  try {
    const parsed = JSON.parse(str);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function hydrateTicket(row) {
  if (!row) return null;
  return {
    ...row,
    assigned_staff: safeJsonParse(row.assigned_staff, []),
    added_users: safeJsonParse(row.added_users, []),
    removed_users: safeJsonParse(row.removed_users, []),
    events: safeJsonParse(row.events, []),
    transcript_saved: Boolean(row.transcript_saved)
  };
}

async function getTicketConfig(guildId) {
  await ensureTicketSchema();
  const rows = await queryParams('SELECT * FROM ticket_config WHERE guild_id = ? LIMIT 1', [guildId]);
  return rows?.[0] || null;
}

async function saveTicketConfig(guildId, fields) {
  await ensureTicketSchema();
  const existing = await getTicketConfig(guildId);
  const now = Date.now();
  if (!existing) {
    await queryParams(
      `INSERT INTO ticket_config (
        guild_id, panel_channel_id, panel_message_id, transcript_channel_id,
        category_securing_id, category_license_id, category_autosecure_id, category_suggestions_id,
        ticket_counter, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        guildId,
        fields.panel_channel_id || null,
        fields.panel_message_id || null,
        fields.transcript_channel_id || null,
        fields.category_securing_id || null,
        fields.category_license_id || null,
        fields.category_autosecure_id || null,
        fields.category_suggestions_id || null,
        fields.ticket_counter || 0,
        now
      ]
    );
  } else {
    const merged = { ...existing, ...fields, updated_at: now };
    await queryParams(
      `UPDATE ticket_config SET
        panel_channel_id = ?, panel_message_id = ?, transcript_channel_id = ?,
        category_securing_id = ?, category_license_id = ?, category_autosecure_id = ?, category_suggestions_id = ?,
        ticket_counter = ?, updated_at = ?
       WHERE guild_id = ?`,
      [
        merged.panel_channel_id,
        merged.panel_message_id,
        merged.transcript_channel_id,
        merged.category_securing_id,
        merged.category_license_id,
        merged.category_autosecure_id,
        merged.category_suggestions_id,
        merged.ticket_counter || 0,
        now,
        guildId
      ]
    );
  }
  return getTicketConfig(guildId);
}

async function nextTicketNumber(guildId) {
  await ensureTicketSchema();
  const cfg = await getTicketConfig(guildId);
  const next = (cfg?.ticket_counter || 0) + 1;
  await saveTicketConfig(guildId, { ticket_counter: next });
  return next;
}

async function createTicketRecord(data) {
  await ensureTicketSchema();
  await queryParams(
    `INSERT INTO tickets (
      ticket_id, guild_id, channel_id, panel_message_id, creator_id, created_by_id,
      ticket_type, category_id, status, assigned_staff, added_users, removed_users,
      events, transcript_saved, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.ticket_id,
      data.guild_id,
      data.channel_id,
      data.panel_message_id || null,
      data.creator_id,
      data.created_by_id,
      data.ticket_type,
      data.category_id || null,
      data.status || 'open',
      JSON.stringify(data.assigned_staff || []),
      JSON.stringify(data.added_users || []),
      JSON.stringify(data.removed_users || []),
      JSON.stringify(data.events || []),
      data.transcript_saved ? 1 : 0,
      data.created_at || Date.now()
    ]
  );
  return getTicketById(data.ticket_id);
}

async function getTicketById(ticketId) {
  await ensureTicketSchema();
  const rows = await queryParams('SELECT * FROM tickets WHERE ticket_id = ? LIMIT 1', [ticketId]);
  return hydrateTicket(rows?.[0] || null);
}

async function getTicketByChannel(channelId) {
  await ensureTicketSchema();
  const rows = await queryParams('SELECT * FROM tickets WHERE channel_id = ? LIMIT 1', [channelId]);
  return hydrateTicket(rows?.[0] || null);
}

async function getOpenTicketsByCreatorAndType(guildId, creatorId, ticketType) {
  await ensureTicketSchema();
  const rows = await queryParams(
    `SELECT * FROM tickets WHERE guild_id = ? AND creator_id = ? AND ticket_type = ? AND status = 'open'`,
    [guildId, creatorId, ticketType]
  );
  return (rows || []).map(hydrateTicket);
}

async function updateTicketRecord(ticketId, updates) {
  await ensureTicketSchema();
  const current = await getTicketById(ticketId);
  if (!current) return null;

  const merged = { ...current, ...updates };
  await queryParams(
    `UPDATE tickets SET
      panel_message_id = ?,
      status = ?,
      assigned_staff = ?,
      added_users = ?,
      removed_users = ?,
      events = ?,
      transcript_saved = ?,
      transcript_message_id = ?,
      closed_by = ?,
      closed_at = ?
     WHERE ticket_id = ?`,
    [
      merged.panel_message_id || null,
      merged.status,
      JSON.stringify(merged.assigned_staff || []),
      JSON.stringify(merged.added_users || []),
      JSON.stringify(merged.removed_users || []),
      JSON.stringify(merged.events || []),
      merged.transcript_saved ? 1 : 0,
      merged.transcript_message_id || null,
      merged.closed_by || null,
      merged.closed_at || null,
      ticketId
    ]
  );
  return getTicketById(ticketId);
}

async function appendTicketEvent(ticketId, action, actorId, targetId = null, note = '') {
  const current = await getTicketById(ticketId);
  if (!current) return null;
  const events = [...current.events, { action, actorId, targetId, note, ts: Date.now() }];
  return updateTicketRecord(ticketId, { events });
}

module.exports = {
  ensureTicketSchema,
  getTicketConfig,
  saveTicketConfig,
  nextTicketNumber,
  createTicketRecord,
  getTicketById,
  getTicketByChannel,
  getOpenTicketsByCreatorAndType,
  updateTicketRecord,
  appendTicketEvent
};
