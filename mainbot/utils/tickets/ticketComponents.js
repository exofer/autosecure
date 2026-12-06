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

function buildTicketPanelMessage() {
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId('ticket_v2|create')
    .setPlaceholder('Select a ticket category...')
    .addOptions(
      {
        label: TICKET_TYPES.securing.label,
        value: TICKET_TYPES.securing.key,
        description: TICKET_TYPES.securing.shortDesc,
        emoji: TICKET_TYPES.securing.emoji
      },
      {
        label: TICKET_TYPES.license.label,
        value: TICKET_TYPES.license.key,
        description: TICKET_TYPES.license.shortDesc,
        emoji: TICKET_TYPES.license.emoji
      },
      {
        label: TICKET_TYPES.autosecure.label,
        value: TICKET_TYPES.autosecure.key,
        description: TICKET_TYPES.autosecure.shortDesc,
        emoji: TICKET_TYPES.autosecure.emoji
      },
      {
        label: TICKET_TYPES.suggestions.label,
        value: TICKET_TYPES.suggestions.key,
        description: TICKET_TYPES.suggestions.shortDesc,
        emoji: TICKET_TYPES.suggestions.emoji
      }
    );

  const container = new ContainerBuilder()
    .setAccentColor(GREY_ACCENT)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('## Secured.cat - Tickets')
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Securing Issue** - Report errors that occur when trying to secure`,
          `**Autosecure Issue** - Report issues with the website or bots`,
          `**License Issue** - Transfer your license and resolve key or billing issues`,
          `**Suggestions** - Suggest features/improvements for the website or bots`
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
    `**Category:** ${typeInfo.emoji} ${typeInfo.label}`,
    `**Status:** ${isClosed ? '🔒 Closed' : '🟢 Open'}`,
    `**Creator:** <@${ticket.creator_id}> (\`${ticket.creator_id}\`)`,
    `**Created:** <t:${createdSec}:F> (<t:${createdSec}:R>)`
  ];

  if (ticket.created_by_id && ticket.created_by_id !== ticket.creator_id) {
    metaLines.push(`**Opened By Staff:** <@${ticket.created_by_id}>`);
  }
  if (Array.isArray(ticket.added_users) && ticket.added_users.length > 0) {
    metaLines.push(`**Added Users:** ${ticket.added_users.map(id => `<@${id}>`).join(', ')}`);
  }
  if (isClosed && ticket.closed_by) {
    const closedSec = Math.floor((ticket.closed_at || Date.now()) / 1000);
    metaLines.push(`**Closed By:** <@${ticket.closed_by}> (<t:${closedSec}:R>)`);
  }

  const actionButtons = isClosed
    ? [
        new ButtonBuilder()
          .setCustomId(`ticket_v2|reopen|${ticket.ticket_id}`)
          .setLabel('Reopen Ticket')
          .setStyle(ButtonStyle.Success)
          .setEmoji('🔓'),
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_prompt|${ticket.ticket_id}`)
          .setLabel('Delete Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🗑️')
      ]
    : [
        new ButtonBuilder()
          .setCustomId(`ticket_v2|close|${ticket.ticket_id}`)
          .setLabel('Close Ticket')
          .setStyle(ButtonStyle.Secondary)
          .setEmoji('🔒'),
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_prompt|${ticket.ticket_id}`)
          .setLabel('Delete Ticket')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🗑️')
      ];

  const container = new ContainerBuilder()
    .setAccentColor(isClosed ? CLOSED_ACCENT : GREY_ACCENT)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## ${typeInfo.emoji} ${typeInfo.label} — \`${ticket.ticket_id}\``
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
          ? `**Ticket Closed**\nThis ticket is currently closed. Staff can reopen it or permanently delete the channel after verifying the transcript.`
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
        `### Confirm Permanent Deletion\nAre you sure you want to permanently delete ticket \`${ticketId}\`?\nA complete HTML transcript will be verified and saved to **#ticket-transcripts** before deletion.`
      )
    )
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket_v2|delete_confirm|${ticketId}`)
          .setLabel('Confirm Delete')
          .setStyle(ButtonStyle.Danger)
          .setEmoji('🗑️'),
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
  const container = new ContainerBuilder()
    .setAccentColor(accentColor)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`### ${title}\n${body}`)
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
