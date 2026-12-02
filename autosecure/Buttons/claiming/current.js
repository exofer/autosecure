const modalBuilder = require('../../utils/modalBuilder');
const { TextInputStyle } = require('discord.js');

module.exports = {
    name: "unclaimed_current",
    callback: async (client, interaction) => {
        if (interaction.user.id !== client.username) {
            return interaction.reply({ content: "Only the bot owner can view unclaimed hits.", ephemeral: true });
        }
        interaction.showModal(modalBuilder(`unclaimedmodal`, `Navigate to a different page.`, [
            {
                setCustomId: 'page',
                setMaxLength: 6,
                setMinLength: 1,
                setRequired: true,
                setLabel: "Page Number",
                setPlaceholder: "Enter the page number!",
                setStyle: TextInputStyle.Short
            }
        ]));
    }
};
