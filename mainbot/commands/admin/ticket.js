const { ApplicationCommandOptionType, PermissionFlagsBits } = require('discord.js');
const { isTicketStaff, setupTicketSystem } = require('../../utils/tickets/ticketService');
const { buildEphemeralNotice } = require('../../utils/tickets/ticketComponents');

module.exports = {
  name: 'ticket',
  description: 'Manage the Discord ticket system',
  default_member_permissions: String(PermissionFlagsBits.Administrator),
  options: [
    {
      name: 'setup',
      description: 'Automatically configure the #Tickets panel, 4 categories, permissions, and #ticket-transcripts',
      type: ApplicationCommandOptionType.Subcommand
    }
  ],
  async execute(client, interaction) {
    if (!interaction.guild) {
      return interaction.reply(buildEphemeralNotice('Server Only', 'This command must be run inside a Discord server.', 0xef4444));
    }

    const staff = await isTicketStaff(interaction.member, interaction.guild);
    if (!staff) {
      return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only configured admins or server owners can run `/ticket setup`.', 0xef4444));
    }

    const sub = interaction.options.getSubcommand();
    if (sub !== 'setup') return;

    await interaction.deferReply({ ephemeral: true });

    try {
      const result = await setupTicketSystem(interaction.guild, client);
      const catLines = result.categories
        .map(c => `• **${c.label}** — <#${c.channel.id}> (${c.reused ? 'reused' : 'created'})`)
        .join('\n');

      return interaction.editReply(
        buildEphemeralNotice(
          'Ticket System Configured',
          [
            `**Panel Channel:** <#${result.panelChannel.id}> (${result.panelReused ? 'reused' : 'created'}, panel ${result.panelAction})`,
            `**Transcripts Channel:** <#${result.transcriptChannel.id}> (${result.transcriptReused ? 'reused' : 'created'})`,
            '',
            '**Categories (strict admin/creator permissions applied):**',
            catLines
          ].join('\n'),
          0x22c55e
        )
      );
    } catch (err) {
      console.error('[TICKET_SETUP] Error:', err);
      return interaction.editReply(
        buildEphemeralNotice('Setup Failed', `Could not complete setup: \`${err.message}\``, 0xef4444)
      );
    }
  }
};
