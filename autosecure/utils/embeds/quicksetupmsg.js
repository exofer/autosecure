const {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");
const config = require("../../../config.json");
const { emojiText, btnEmoji } = require("../emojis");
const { NOVA_LOGO_URL, getNovaLogoAttachment } = require("../logoHelper");

const THUMBNAIL = NOVA_LOGO_URL;

const DIVIDER = "━━━━━━━━━━━━━━━━━━━━━━━━━━";

async function quicksetupmsg(ephemeral = false, showFooter = true) {
  const embed = new EmbedBuilder()
    .setColor(0xF59E0B)
    .setTitle(`${emojiText("arrow")} Nova Autosecure — First Time Setup`)
    .setThumbnail(THUMBNAIL)
    .setDescription(
      `${DIVIDER}\n` +
      "Welcome to **Nova Autosecure**.\n" +
      "Follow the steps below to get your system online quickly and correctly.\n" +
      `${DIVIDER}`
    )
    .addFields(
      {
        name: "<:nova_terminal:1577326680245014609> STEP 1 — Create Your Discord Bot",
        value:
          "• Go to the **[Discord Developer Portal](https://discord.com/developers/applications)**\n" +
          "• Create a **New Application**\n" +
          "• Open the **Bot** section\n" +
          "• Enable **ALL Privileged Gateway Intents**\n" +
          "• Click **Reset Token** and copy it\n\n" +
          "<:nova_warn:1577329664878448740> *Never share your bot token with anyone*",
        inline: false
      },
      {
        name: "<:nova_terminal:1577326680245014609> STEP 2 — Add Bot to AutoSecure",
        value:
          "• Use the `/bots` command\n" +
          "• Paste your bot token\n" +
          "• Manage everything from the control panel\n\n" +
          `<:nova_plus:1577318930673041448> Need more bots? **[Purchase extra slots](${config.botslotslink})**`,
        inline: false
      },
      {
        name: "<:nova_terminal:1577326680245014609> STEP 3 — Configure Server & Channels",
        value:
          "• Use `/set` to configure required channels\n" +
          "• **Server, Logs & Hits** channels are mandatory\n" +
          "• Missing setup will block features\n\n" +
          `${emojiText("help")} Use the buttons below for detailed examples`,
        inline: false
      },
      {
        name: "<:nova_device:1577326580777230346> FULL VIDEO GUIDE",
        value:
          "<:nova_device:1577326580777230346> **Create, Setup & Manage Bots (By Oldward)**\n" +
          "https://www.youtube.com/watch?v=r5kNwO-Ta8w",
        inline: false
      }
    )
    .setTimestamp();

  if (showFooter) {
    embed.setFooter({
      text: "Nova Autosecure • Use /guide for advanced setup"
    });
  }

  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("seecommands")
      .setLabel("Commands")
      .setStyle(ButtonStyle.Success)
      .setEmoji(btnEmoji("edit")),

    new ButtonBuilder()
      .setCustomId("seeverification")
      .setLabel("Verification")
      .setStyle(ButtonStyle.Primary)
      .setEmoji(btnEmoji("lock")),

    new ButtonBuilder()
      .setCustomId("seechannels")
      .setLabel("Channels")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("terminal")),

    new ButtonBuilder()
      .setCustomId("seeclaiming")
      .setLabel("Claiming")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(btnEmoji("trophy"))
  );

  return {
    content: null,
    embeds: [embed],
    components: [buttons],
    files: [getNovaLogoAttachment()],
    ephemeral
  };
}

module.exports = quicksetupmsg;
