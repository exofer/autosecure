const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");
const { emojiText, btnEmoji } = require("../../autosecure/utils/emojis");
const { NOVA_LOGO_URL, getNovaLogoAttachment } = require("../../autosecure/utils/logoHelper");

function createhelppanel() {
  const embed = new EmbedBuilder()
    .setTitle(`${emojiText("help")} Nova Autosecure — Help Panel`)
    .setThumbnail(NOVA_LOGO_URL)
    .setDescription(
      [
        "Welcome to **Nova Autosecure**.",
        "",
        "Use the buttons below to get step-by-step help for setup, login methods,",
        "and common issues. If you still need help, please open a support ticket.",
      ].join("\n")
    )
    .setColor(0xF59E0B)
    .setFooter({ text: "Nova Autosecure • Support System" })
    .setTimestamp();

  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("starting_bot")
      .setLabel("Full Setup Guide")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("terminal")),

    new ButtonBuilder()
      .setCustomId("securing")
      .setLabel("Securing the Bot")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("shield")),

    new ButtonBuilder()
      .setCustomId("responses")
      .setLabel("Bot Responses")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("edit")),

    new ButtonBuilder()
      .setCustomId("login_msauth")
      .setLabel("Login (MSAUTH)")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("key"))
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("emails")
      .setLabel("Email Handling")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("mail")),

    new ButtonBuilder()
      .setCustomId("seeclaiming2")
      .setLabel("Claiming & Users")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("user")),

    new ButtonBuilder()
      .setCustomId("ssidhelp")
      .setLabel("Login (SSID)")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("globe")),

    new ButtonBuilder()
      .setCustomId("secret_key")
      .setLabel("Login (Secret Key)")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("lock"))
  );

  const row3 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("configbutton")
      .setLabel("Configuration Help")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("device")),

    new ButtonBuilder()
      .setCustomId("multiplayerhelp")
      .setLabel("Login Error: null")
      .setStyle(ButtonStyle.Danger)
      .setEmoji(btnEmoji("warn"))
  );

  return {
    embeds: [embed],
    components: [row1, row2, row3],
    files: [getNovaLogoAttachment()],
  };
}

module.exports = { createhelppanel };
