const { EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require("discord.js");
const { emojiText, btnEmoji } = require("../../autosecure/utils/emojis");
const { SC_LOGO_URL, getLogoAttachment } = require("../../autosecure/utils/logoHelper");

async function purchasepanel() {
  const msg = {};
  msg.embeds = [
    new EmbedBuilder()
      .setColor(0xF06BCB)
      .setTitle(`${emojiText("card")} secured.cat — Storefront`)
      .setThumbnail(SC_LOGO_URL)
      .setDescription(
        [
          "Select a plan below to open a private checkout thread with instant automated delivery.",
          "",
        ].join("\n")
      )
      .addFields(
        {
          name: `${emojiText("shield")} AutoSecure Pro License`,
          value: [
            "**$11.99** — Full Phisher & Autosecure Suite",
            `${emojiText("check")} Dedicated bot hosting & instant deployment`,
            `${emojiText("check")} Automated securing, OTP bypass & inbox access`,
            `${emojiText("check")} Hypixel & Skyblock stat tracking + presets`,
          ].join("\n"),
          inline: false,
        },
        {
          name: `${emojiText("plus")} Extra Bot Slot [Addon]`,
          value: [
            "**$4.99/mo** — Scale Your Operation",
            `${emojiText("check")} Unlock an additional independent bot instance`,
            `${emojiText("check")} Separate token, custom domain & presets`,
            `${emojiText("check")} Instant activation linked to your license`,
          ].join("\n"),
          inline: false,
        }
      )
      .setFooter({ text: "secured.cat • Instant Automated Delivery" })
      .setTimestamp(),
  ];

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("purchaselicense")
      .setLabel("Purchase License")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("card")),
    new ButtonBuilder()
      .setCustomId("purchaseslot")
      .setLabel("Extra Bot Slot [Addon]")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("plus"))
  );
  msg.components = [row];
  msg.files = [getLogoAttachment()];
  return msg;
}

module.exports = purchasepanel;
