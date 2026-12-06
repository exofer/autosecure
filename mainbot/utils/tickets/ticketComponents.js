const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require('discord.js');
const { TICKET_TYPES, GREY_ACCENT, CLOSED_ACCENT } = require('./ticketConstants');
const { emojiText, btnEmoji } = require('../../../autosecure/utils/emojis');

function buildTicketPanelMessage() {
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('ticket_v2|create')
    .setPlaceholder('Select a ticket category...')
    .addOptions(
      {
        label: TICKET_TYPES.securing.label,
        value: TICKET_TYPES.securing.key,
        description: TICKET_TYPES.securing.shortDesc,
        emoji: btnEmoji(TICKET_TYPES.securing.emojiKey)
      },
      {
        label: TICKET_TYPES.license.label,
        value: TICKET_TYPES.license.key,
        description: TICKET_TYPES.license.shortDesc,
        emoji: btnEmoji(TICKET_TYPES.license.emojiKey)
      },
      {
        label: TICKET_TYPES.autosecure.label,
        value: TICKET_TYPES.autosecure.key,
        description: TICKET_TYPES.autosecure.shortDesc,
        emoji: btnEmoji(TICKET_TYPES.autosecure.emojiKey)
      },
      {
        label: TICKET_TYPES.suggestions.label,
        value: TICKET_TYPES.suggestions.key,
        description: TICKET_TYPES.suggestions.shortDesc,
        emoji: btnEmoji(TICKET_TYPES.suggestions.emojiKey)
      }
    );

  const container = new ContainerBuilder()
    .setAccentColor(GREY_ACCENT)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${emojiText('ticket')} Secured.cat - Tickets\n-# Select a category below to open a private support channel.`
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${emojiText('shield')} **Securing Issue** - Report errors that occur when trying to secure`,
          `${emojiText('terminal')} **Autosecure Issue** - Report issues with the website or bots`,
          `${emojiText('key')} **License Issue** - Transfer your license and resolve key or billing issues`,
          `${emojiText('edit')} **Suggestions** - Suggest features/improvements for the website or bots`
        ].join('\n')
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(selectMenu)
    );

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container]
  };
}

function buildTicketChannelMessage(ticket) {
  const typeInfo = TICKET_TYPES[ticket.ticket_type] || TICKET_TYPES.securing;
  const isClosed = ticket.status === 'closed';
  const createdSec = Math.floor((ticket.created_at || Date.now()) / 1000);

  const metaLines = [
    `**Ticket ID:** \`${ticket.ticket_id}\``,
    `**Category:** ${emojiText(typeInfo.emojiKey || 'ticket')} ${typeInfo.label}`,
    `**Status:** ${isClosed ? `${emojiText('lock')} Closed` : `${emojiText('check')} Open`}`,
    `${emojiText('user')} **Creator:** <@${ticket.creator_id}> (\`${ticket.creator_id}\`)`,
    `${emojiText('clock')} **Created:** <t:${createdSec}:F> (<t:${createdSec}:R>)`
  ];

  if (ticket.created_by_id && ticket.created_by_id !== ticket.creator_id) {
    metaLines.push(`${emojiText('shield')} **Opened By Staff:** <@${ticket.created_by_id}>`);
  }
  if (Array.isArray(ticket.added_users) && ticket.added_users.length > 0) {
    metaLines.push(`${emojiText('plus')} **Added Users:** ${ticket.added_users.map(id => `<@${id}>`).join(', ')}`);
  }
  if (isClosed && ticket.closed_by) {
    const closedSec = Math.floor((ticket.closed_at || Date.now()) / 1000);
    metaLines.push(`${emojiText('lock')} **Closed By:** <@${ticket.closed_by}> (<t:${closedSec}:R>)`);
  }

  const actionButtons = isClosed
    ? [
        new ButtonBuilder()
          .setCustomId(`ticket_v2|reopen|${ticket.ticket_id}`)
          .setLabel('Reopen Ticket')
          .setStyle(ButtonStyle.Success)
          .setEmoji(btnEmoji('refresh')),
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_prompt|${ticket.ticket_id}`)
          .setLabel('Delete Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(btnEmoji('cross'))
      ]
    : [
        new ButtonBuilder()
          .setCustomId(`ticket_v2|close|${ticket.ticket_id}`)
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji(btnEmoji('lock')),
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_prompt|${ticket.ticket_id}`)
          .setLabel('Delete Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(btnEmoji('cross'))
      ];

  const container = new ContainerBuilder()
    .setAccentColor(isClosed ? CLOSED_ACCENT : GREY_ACCENT)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${emojiText(typeInfo.emojiKey || 'ticket')} ${typeInfo.label} — \`${ticket.ticket_id}\`\n-# secured.cat Support Desk`
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(metaLines.join('\n'))
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        isClosed
          ? `${emojiText('lock')} **Ticket Closed**\nThis ticket is currently closed. Staff can reopen it or permanently delete the channel after verifying the transcript.`
          : `**${typeInfo.shortDesc}**\n\n**Instructions**\n${typeInfo.instructions}`
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(...actionButtons)
    );

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container]
  };
}

function buildDeleteConfirmMessage(ticketId) {
  const container = new ContainerBuilder()
    .setAccentColor(0xef4444)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `### ${emojiText('warn')} Confirm Permanent Deletion\nAre you sure you want to permanently delete ticket \`${ticketId}\`?\nA complete HTML transcript will be verified and saved to **#ticket-transcripts** before deletion.`
      )
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_confirm|${ticketId}`)
          .setLabel('Confirm Delete')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(btnEmoji('cross')),
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_cancel|${ticketId}`)
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary)
      )
    );

  return {
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    components: [container]
  };
}

function buildEphemeralNotice(title, body, accentColor = GREY_ACCENT) {
  const iconKey = accentColor === 0x22c55e ? 'check' : (accentColor === 0xef4444 ? 'cross' : (accentColor === 0xf59e0b ? 'warn' : 'ticket'));
  const container = new ContainerBuilder()
    .setAccentColor(accentColor)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`### ${emojiText(iconKey)} ${title}\n${body}`)
    );

  return {
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    components: [container]
  };
}

module.exports = {
  buildTicketPanelMessage,
  buildTicketChannelMessage,
  buildDeleteConfirmMessage,
  buildEphemeralNotice
};
