const { ApplicationCommandOptionType } = require('discord.js');
const { addUserToTicketFlow } = require('../../utils/tickets/ticketService');
const { buildEphemeralNotice } = require('../../utils/tickets/ticketComponents');

module.exports = {
  name: 'add',
  description: 'Add a user to the current ticket channel',
  options: [
    {
      name: 'user',
      description: 'User to grant access to this ticket',
      type: ApplicationCommandOptionType.User,
      required: true
    }
  ],
  async execute(client, interaction) {
    if (!interaction.guild) {
      return interaction.reply(buildEphemeralNotice('Server Only', 'This command must be run inside a Discord server.', 0xef4444));
    }
    const targetUser = interaction.options.getUser('user', true);
    return addUserToTicketFlow(client, interaction, targetUser);
  }
};
