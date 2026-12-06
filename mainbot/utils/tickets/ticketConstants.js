const config = require('../../../config.json');

const TICKET_TYPES = {
  securing: {
    key: 'securing',
    label: 'Securing Issue',
    categoryName: 'Tickets [Securing Issue]',
    emoji: '🛡️',
    emojiKey: 'shield',
    shortDesc: 'Report errors that occur when trying to secure',
    instructions: [
      '• Describe what securing method you used (`OTP`, `Recovery Code`, `MS Auth`, or `Zyger`).',
      '• Include any error messages, screenshots, or timestamps.',
      '• Never share sensitive personal information outside this private ticket.'
    ].join('\n')
  },
  license: {
    key: 'license',
    label: 'License Issue',
    categoryName: 'Tickets [License Issue]',
    emoji: '🔑',
    emojiKey: 'key',
    shortDesc: 'Transfer your license and resolve key or billing issues',
    instructions: [
      '• Provide your current license key (or order/transaction reference).',
      '• If transferring a license, include the target Discord user ID.',
      '• Use `/recover` if you are recovering access with your latest key.'
    ].join('\n')
  },
  autosecure: {
    key: 'autosecure',
    label: 'Autosecure Issue',
    categoryName: 'Tickets [Autosecure Issue]',
    emoji: '🤖',
    emojiKey: 'terminal',
    shortDesc: 'Report issues with the website or bots',
    instructions: [
      '• Specify whether the issue affects the web dashboard or a Discord bot.',
      '• Share the exact steps to reproduce and any error code shown.',
      '• Staff will investigate and update you shortly.'
    ].join('\n')
  },
  suggestions: {
    key: 'suggestions',
    label: 'Suggestions',
    categoryName: 'Tickets [Suggestions]',
    emoji: '💡',
    emojiKey: 'edit',
    shortDesc: 'Suggest features/improvements for the website or bots',
    instructions: [
      '• Clearly explain the feature or improvement you would like to see.',
      '• Describe how it helps your workflow on the website or Discord bot.',
      '• Thank you for helping improve secured.cat!'
    ].join('\n')
  }
};

const PANEL_CHANNEL_NAME = 'tickets';
const TRANSCRIPT_CHANNEL_NAME = 'ticket-transcripts';
const BRAND_ACCENT = 0xe84a9b;
const GREY_ACCENT = BRAND_ACCENT;
const CLOSED_ACCENT = 0xf59e0b;

function getConfiguredAdminRoleIds(guild) {
  const candidates = [];
  if (Array.isArray(config.adminRoles)) candidates.push(...config.adminRoles);
  if (Array.isArray(config.adminroles)) candidates.push(...config.adminroles);
  if (config.ownerrole) candidates.push(config.ownerrole);
  if (config.roleid) candidates.push(config.roleid);

  const unique = [...new Set(candidates.map(id => String(id || '').trim()).filter(Boolean))];
  if (!guild) return unique;
  return unique.filter(roleId => guild.roles.cache.has(roleId));
}

function getConfiguredOwnerIds() {
  return Array.isArray(config.owners)
    ? [...new Set(config.owners.map(id => String(id || '').trim()).filter(Boolean))]
    : [];
}

module.exports = {
  TICKET_TYPES,
  PANEL_CHANNEL_NAME,
  TRANSCRIPT_CHANNEL_NAME,
  BRAND_ACCENT,
  GREY_ACCENT,
  CLOSED_ACCENT,
  getConfiguredAdminRoleIds,
  getConfiguredOwnerIds
};
