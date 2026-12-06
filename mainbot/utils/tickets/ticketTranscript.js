const { AttachmentBuilder, EmbedBuilder } = require('discord.js');
const { createTranscript } = require('discord-html-transcripts');
const { TICKET_TYPES, BRAND_ACCENT } = require('./ticketConstants');
const { emojiText } = require('../../../autosecure/utils/emojis');

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchAllChannelMessages(channel) {
  const all = [];
  let before;
  for (let i = 0; i < 15; i++) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch || batch.size === 0) break;
    all.push(...batch.values());
    before = batch.last()?.id;
    if (batch.size < 100) break;
  }
  return all.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
}

function buildFallbackHtml(channel, messages, metaText) {
  const rows = messages.map(m => {
    const time = new Date(m.createdTimestamp).toISOString();
    const author = `${m.author?.tag || m.author?.username || 'Unknown'} (${m.author?.id || '?'})`;
    const atts = m.attachments?.size
      ? `<div class="atts">${[...m.attachments.values()].map(a => `<a href="${escHtml(a.url)}">${escHtml(a.name || a.url)}</a>`).join(' | ')}</div>`
      : '';
    const embeds = m.embeds?.length
      ? `<div class="embeds">${m.embeds.map(e => `[Embed: ${escHtml(e.title || '')} ${escHtml(e.description || '')}]`).join('<br>')}</div>`
      : '';
    return `<div class="msg"><div class="meta"><b>${escHtml(author)}</b> <span>${escHtml(time)}</span></div><div class="body">${escHtml(m.content || '')}</div>${atts}${embeds}</div>`;
  }).join('\n');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Transcript - ${escHtml(channel.name)}</title>
<style>body{background:#09080c;color:#f3f4f6;font-family:system-ui,sans-serif;padding:24px;line-height:1.5}.card{background:#14121a;border:1px solid #2b2735;border-radius:10px;padding:16px;margin-bottom:18px}.msg{padding:10px 12px;border-bottom:1px solid #242030}.meta{font-size:12px;color:#9ca3af}.body{margin-top:4px;white-space:pre-wrap}.atts,.embeds{margin-top:6px;font-size:12px;color:#93c5fd}</style>
</head><body><div class="card"><h2>${escHtml(channel.name)}</h2><pre>${escHtml(metaText)}</pre></div>${rows}</body></html>`;
}

async function generateAndSaveTranscript({ client, channel, ticket, transcriptChannel, closedByUser }) {
  const typeInfo = TICKET_TYPES[ticket.ticket_type] || { label: ticket.ticket_type };
  let creatorUser = null;
  try {
    creatorUser = await client.users.fetch(ticket.creator_id);
  } catch {}

  const messages = await fetchAllChannelMessages(channel);
  const attachmentUrls = [];
  let embedCount = 0;
  for (const m of messages) {
    if (m.attachments?.size) {
      for (const a of m.attachments.values()) {
        attachmentUrls.push(a.url);
      }
    }
    if (m.embeds?.length) embedCount += m.embeds.length;
  }

  const closedAt = Date.now();
  const eventsSummary = (ticket.events || [])
    .slice(-15)
    .map(ev => `• <t:${Math.floor(ev.ts / 1000)}:t> **${ev.action}** by <@${ev.actorId}>${ev.targetId ? ` → <@${ev.targetId}>` : ''}${ev.note ? ` (${ev.note})` : ''}`)
    .join('\n') || 'None recorded';

  const metaPlain = [
    `Ticket Name: #${channel.name}`,
    `Ticket ID: ${ticket.ticket_id}`,
    `Category: ${typeInfo.label}`,
    `Creator: ${creatorUser ? `${creatorUser.username} / ${creatorUser.globalName || creatorUser.username} (${creatorUser.id})` : ticket.creator_id}`,
    `Assigned Staff: ${(ticket.assigned_staff || []).join(', ') || 'None'}`,
    `Added Users: ${(ticket.added_users || []).join(', ') || 'None'}`,
    `Removed Users: ${(ticket.removed_users || []).join(', ') || 'None'}`,
    `Created At: ${new Date(ticket.created_at).toISOString()}`,
    `Closed At: ${new Date(closedAt).toISOString()}`,
    `Closed By: ${closedByUser ? `${closedByUser.tag} (${closedByUser.id})` : 'System'}`,
    `Messages: ${messages.length} | Embeds: ${embedCount} | Attachments: ${attachmentUrls.length}`
  ].join('\n');

  let attachment;
  const fileName = `${ticket.ticket_id}-${channel.name}.html`;
  try {
    attachment = await createTranscript(channel, {
      limit: -1,
      returnType: 'attachment',
      fileName,
      saveImages: true,
      poweredBy: false,
      footerText: `Ticket ${ticket.ticket_id} | Closed by ${closedByUser?.tag || 'Staff'}`
    });
  } catch (err) {
    console.warn('[TICKET_TRANSCRIPT] createTranscript fallback triggered:', err.message);
    const html = buildFallbackHtml(channel, messages, metaPlain);
    attachment = new AttachmentBuilder(Buffer.from(html, 'utf8'), { name: fileName });
  }

  const creatorLabel = creatorUser
    ? `${creatorUser.username} (${creatorUser.globalName || creatorUser.username})\n\`${creatorUser.id}\``
    : `<@${ticket.creator_id}>\n\`${ticket.creator_id}\``;

  const summaryEmbed = new EmbedBuilder()
    .setColor(BRAND_ACCENT)
    .setAuthor({ name: 'secured.cat Support' })
    .setTitle(`${emojiText('download')} secured.cat Transcript — ${ticket.ticket_id}`)
    .setDescription(`**Channel:** \`#${channel.name}\`\n**Category:** ${typeInfo.label}`)
    .addFields(
      { name: 'Creator', value: creatorLabel, inline: true },
      { name: 'Closed By', value: closedByUser ? `<@${closedByUser.id}>\n\`${closedByUser.id}\`` : 'Unknown', inline: true },
      { name: 'Messages / Media', value: `${messages.length} msgs · ${embedCount} embeds · ${attachmentUrls.length} files`, inline: true },
      { name: 'Assigned Staff', value: ticket.assigned_staff?.length ? ticket.assigned_staff.map(id => `<@${id}>`).join(', ') : 'None', inline: true },
      { name: 'Added Users', value: ticket.added_users?.length ? ticket.added_users.map(id => `<@${id}>`).join(', ') : 'None', inline: true },
      { name: 'Removed Users', value: ticket.removed_users?.length ? ticket.removed_users.map(id => `<@${id}>`).join(', ') : 'None', inline: true },
      { name: 'Timestamps', value: `Created: <t:${Math.floor(ticket.created_at / 1000)}:F>\nClosed: <t:${Math.floor(closedAt / 1000)}:F>`, inline: false },
      { name: 'Ticket Events', value: eventsSummary.slice(0, 1020), inline: false }
    )
    .setFooter({ text: 'secured.cat Support Archive' })
    .setTimestamp();

  if (attachmentUrls.length > 0) {
    summaryEmbed.addFields({
      name: 'Attachment URLs',
      value: attachmentUrls.slice(0, 8).join('\n').slice(0, 1020),
      inline: false
    });
  }

  const sent = await transcriptChannel.send({
    embeds: [summaryEmbed],
    files: [attachment]
  });

  return {
    success: true,
    messageId: sent.id,
    closedAt
  };
}

module.exports = {
  generateAndSaveTranscript
};
