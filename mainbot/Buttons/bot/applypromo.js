const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require("discord.js");

module.exports = {
  name: "applypromo",
  callback: async (client, interaction) => {
    const invoiceId = interaction.customId.split("|")[1];
    const modal = new ModalBuilder()
      .setCustomId(`promocode|${invoiceId}`)
      .setTitle("Apply Promo Code");

    const input = new TextInputBuilder()
      .setCustomId("code")
      .setLabel("Promo Code")
      .setPlaceholder("Enter promo code (e.g. NOVA20)")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(input));
    return interaction.showModal(modal);
  },
};
