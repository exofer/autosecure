const getUnclaimedMessage = require("../../../autosecure/utils/embeds/unclaimedMessage");

module.exports = {
    name: "unclaimed_move",
    callback: async (client, interaction) => {
        if (interaction.user.id !== client.username) {
            return interaction.reply({ content: "Only the bot owner can view unclaimed hits.", ephemeral: true });
        }
        let [t, page] = interaction.customId.split("|")
        return interaction.update(await getUnclaimedMessage(client, page))
    }
}