const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");
const { emojiText, btnEmoji } = require("../../autosecure/utils/emojis");

async function purchasepanel(client = null) {
  const check = emojiText("check", client);

  const container = new ContainerBuilder()
    .setAccentColor(0xF06BCB)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("# **BUY A LICENSE**")
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("-# Select a plan below to open a private checkout thread with instant automated delivery.")
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          "## **$10/mo** — Full Phisher & Autosecure",
          `${check} Dedicated bot hosting & instant deployment`,
          `${check} Automated securing, OTP bypass & inbox access`,
          `${check} Hypixel & Skyblock stat tracking + presets`,
          "",
          "## $5/mo — Extra Bot slot",
          `${check} Unlock an additional independent bot instance`,
          `${check} Separate token, custom domain & presets`,
          `${check} Instant activation linked to your license`,
          "",
          "## $12/mo — API access",
          `${check} Secure accounts, Request OTPs & 2FA Auth`,
          `${check} Integrate features into your own projects`,
          `${check} Beginner friendly setup`,
          "",
          "-# Payments accepted: LTC, SOL, BTC, ETH, GRAM & BNB"
        ].join("\n")
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("purchaselicense")
      .setLabel("Purchase License")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("card", client)),
    new ButtonBuilder()
      .setCustomId("purchaseslot")
      .setLabel("Purchase Bot slot")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("plus", client)),
    new ButtonBuilder()
      .setCustomId("purchaseapi")
      .setLabel("Purchase API access")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("key", client))
  );

  container.addActionRowComponents(row);

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container]
  };
}

module.exports = purchasepanel;
