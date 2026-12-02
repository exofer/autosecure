const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { emojiText, btnEmoji } = require("../../../autosecure/utils/emojis");

module.exports = {
  name: "modal",
  editmodals: true,
  callback: async (client, interaction) => {
    const type = interaction.customId.split("|")[1];
    const botnumber = interaction.customId.split("|")[2];
    const ownerid = interaction.customId.split("|")[3];

    await interaction.reply({
      embeds: [{
        title: `${emojiText("terminal")} Nova Autosecure — Editing Modal: ${type}`,
        description: "Changes are saved automatically.",
        color: 0xF59E0B
      }],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`editTitle|${type}|${botnumber}|${ownerid}`)
            .setLabel("Edit Title")
            .setStyle(ButtonStyle.Secondary)
            .setEmoji(btnEmoji("edit")),
          new ButtonBuilder()
            .setCustomId(`editLabel|${type}|${botnumber}|${ownerid}`)
            .setLabel("Edit Label")
            .setStyle(ButtonStyle.Secondary)
            .setEmoji(btnEmoji("terminal")),
          new ButtonBuilder()
            .setCustomId(`editPlaceholder|${type}|${botnumber}|${ownerid}`)
            .setLabel("Edit Placeholder")
            .setStyle(ButtonStyle.Secondary)
            .setEmoji(btnEmoji("card")),
          new ButtonBuilder()
            .setCustomId(`editStyle|${type}|${botnumber}|${ownerid}`)
            .setLabel("Edit Style")
            .setStyle(ButtonStyle.Secondary)
            .setEmoji(btnEmoji("device"))
        ),
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`exampleModal|${type}|${botnumber}|${ownerid}`)
            .setLabel("Example")
            .setStyle(ButtonStyle.Primary)
            .setEmoji(btnEmoji("search"))
        )
      ],
      ephemeral: true,
    });
  },
};
