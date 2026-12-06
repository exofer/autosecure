const { ApplicationCommandOptionType, PermissionFlagsBits } = require('discord.js');
const { isTicketStaff, createTicketFlow } = require('../../utils/tickets/ticketService');
const { buildEphemeralNotice } = require('../../utils/tickets/ticketComponents');
const { TICKET_TYPES } = require('../../utils/tickets/ticketConstants');

module.exports = {
  name: 'createticket',
  description: 'Manually create a support ticket for a specified user',
  default_member_permissions: String(PermissionFlagsBits.ManageChannels),
  options: [
    {
      name: 'user',
      description: 'The user who owns this ticket',
      type: ApplicationCommandOptionType.User,
      required: true
    },
    {
      name: 'type',
      description: 'Ticket category',
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: TICKET_TYPES.securing.label, value: 'securing' },
        { name: TICKET_TYPES.license.label, value: 'license' },
        { name: TICKET_TYPES.autosecure.label, value: 'autosecure' },
        { name: TICKET_TYPES.suggestions.label, value: 'suggestions' }
      ]
    }
  ],
  async execute(client, interaction) {
    if (!interaction.guild) {
      return interaction.reply(buildEphemeralNotice('Server Only', 'This command must be run inside a Discord server.', 0xef4444));
    }

    const staff = await isTicketStaff(interaction.member, interaction.guild);
    if (!staff) {
      return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only authorized staff members can manually create tickets.', 0xef4444));
    }

    const targetUser = interaction.options.getUser('user', true);
    const ticketType = interaction.options.getString('type', true);

    await interaction.deferReply({ ephemeral: true });

    try {
      const result = await createTicketFlow({
        guild: interaction.guild,
        client,
        creatorUser: targetUser,
        ticketType,
        createdByUser: interaction.user,
        manual: true
      });

      if (result.error) {
        return interaction.editReply(buildEphemeralNotice('Cannot Create Ticket', result.error, 0xf59e0b));
      }

      return interaction.editReply(
        buildEphemeralNotice(
          'Ticket Created',
          `Manually opened **${TICKET_TYPES[ticketType].label}** ticket \`${result.ticket.ticket_id}\` for <@${targetUser.id}> in <#${result.channel.id}>.`,
          0x22c55e
        )
      );
    } catch (err) {
      console.error('[CREATETICKET] Error:', err);
      return interaction.editReply(
        buildEphemeralNotice('Creation Failed', `Failed to create ticket: \`${err.message}\``, 0xef4444)
      );
    }
  }
};
