const { ApplicationCommandOptionType } = require("discord.js");
const getUnclaimedMessage = require("../../utils/embeds/unclaimedMessage");
const { sendclaimownerembed } = require("../../../mainbot/utils/usernotifications");

module.exports = {
  name: "unclaimed",
  description: "Owner-only unclaimed hits and accounts panel",
  owneronly: true,
  options: [
    {
      name: "action",
      description: "Choose an owner action",
      type: ApplicationCommandOptionType.String,
      required: true,
      choices: [
        { name: "List all unclaimed hits", value: "list" },
        { name: "Accounts panel", value: "showaccs" }
      ]
    }
  ],
  callback: async (client, interaction) => {
    if (interaction.user.id !== client.username) {
      return interaction.reply({
        content: "Only the bot owner can view unclaimed hits or the accounts panel.",
        ephemeral: true
      });
    }

    const action = interaction.options.getString("action");
    if (action === "list") {
      const msg = await getUnclaimedMessage(client);
      return interaction.reply(msg);
    }

    const msg = await sendclaimownerembed(client, "0");
    return interaction.reply(msg);
  }
};
