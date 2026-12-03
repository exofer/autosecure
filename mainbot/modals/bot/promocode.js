const { queryParams } = require("../../../db/database");
const { invoicesMap } = require("../../utils/purchase/combined");
const { autosecurelogs } = require("../../../autosecure/utils/embeds/autosecurelogs");

module.exports = {
  name: "promocode",
  callback: async (client, interaction) => {
    const invoiceId = interaction.customId.split("|")[1];
    const code = (interaction.fields.getTextInputValue("code") || "").trim().toUpperCase();
    const invoice = invoicesMap.get(invoiceId);

    if (!invoice) {
      return interaction.reply({ content: "Invoice not found or already expired.", ephemeral: true });
    }
    if (invoice.promoApplied) {
      return interaction.reply({ content: `Promo code \`${invoice.promoApplied}\` is already applied to this invoice.`, ephemeral: true });
    }

    const rows = await queryParams(`SELECT * FROM promocodes WHERE code=?`, [code]);
    if (!rows || rows.length === 0) {
      return interaction.reply({ content: `Invalid promo code \`${code}\`.`, ephemeral: true });
    }

    const promo = rows[0];
    if (promo.expires_at && Number(promo.expires_at) < Date.now()) {
      return interaction.reply({ content: `Promo code \`${code}\` has expired.`, ephemeral: true });
    }
    if (promo.uses_left === 0) {
      return interaction.reply({ content: `Promo code \`${code}\` has no remaining uses.`, ephemeral: true });
    }

    const discountMultiplier = (100 - Number(promo.discount_percent)) / 100;
    invoice.price = Number((invoice.price * discountMultiplier).toFixed(8));
    invoice.promoApplied = code;

    if (promo.uses_left > 0) {
      await queryParams(`UPDATE promocodes SET uses_left = uses_left - 1 WHERE code=?`, [code]);
    }

    autosecurelogs(client, "promo", interaction.user.id, code, invoiceId, null, promo.discount_percent).catch(() => {});

    return interaction.reply({
      content: `Applied \`${code}\` (**${promo.discount_percent}% off**)! Updated payment amount: **${invoice.price.toFixed(8)} LTC**.`,
      ephemeral: false,
    });
  },
};
