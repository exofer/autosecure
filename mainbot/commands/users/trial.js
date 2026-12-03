const access = require("../../../db/access");
const { queryParams } = require("../../../db/database");
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const config = require("../../../config.json");
const generate = require("../../../autosecure/utils/generate");
const { guildid } = require("../../../config.json");
const { autosecurelogs } = require("../../../autosecure/utils/embeds/autosecurelogs");
const { NOVA_LOGO_URL, getNovaLogoAttachment } = require("../../../autosecure/utils/logoHelper");
const { emojiText, btnEmoji } = require("../../../autosecure/utils/emojis");
const quicksetupmsg = require("../../../autosecure/utils/embeds/quicksetupmsg");

const MIN_ACCOUNT_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

module.exports = {
  name: "trial",
  description: "Claim a temporary trial to Nova Autosecure",
  callback: async (client, interaction) => {
    try {
      await interaction.deferReply({ ephemeral: true });

      const trialHours = parseInt(config.trial, 10);
      if (!trialHours || trialHours <= 0) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xF59E0B)
              .setTitle(`${emojiText("warn")} Trials Unavailable`)
              .setDescription("Free trials are currently disabled. Use `/purchase` or open a ticket for access.")
          ]
        });
      }

      const blacklistCheck = await queryParams(
        "SELECT reason FROM autosecureblacklist WHERE user_id = ?",
        [interaction.user.id]
      );
      if (blacklistCheck.length > 0) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xFF4757)
              .setTitle(`${emojiText("lock")} Trial Blocked`)
              .setDescription(`You are blacklisted from using Nova Autosecure.\n**Reason:** ${blacklistCheck[0].reason || "No reason provided"}`)
          ]
        });
      }

      const accountAgeMs = Date.now() - interaction.user.createdTimestamp;
      if (accountAgeMs < MIN_ACCOUNT_AGE_MS) {
        const eligibleAt = Math.floor((interaction.user.createdTimestamp + MIN_ACCOUNT_AGE_MS) / 1000);
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xF59E0B)
              .setTitle(`${emojiText("clock")} Account Too New`)
              .setDescription(
                `Your Discord account must be at least **7 days old** to claim a trial.\n` +
                `You will be eligible <t:${eligibleAt}:R>.`
              )
          ]
        });
      }

      if (guildid) {
        let isMember = false;
        try {
          const guild = await client.guilds.fetch(guildid);
          await guild.members.fetch(interaction.user.id);
          isMember = true;
        } catch {
          isMember = false;
        }

        if (!isMember) {
          return interaction.editReply({
            embeds: [
              new EmbedBuilder()
                .setColor(0xF59E0B)
                .setTitle(`${emojiText("shield")} Server Membership Required`)
                .setDescription("You must be a member of the **Nova Autosecure** Discord server to claim a trial.")
            ],
            components: [
              new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                  .setLabel("Join Server")
                  .setCustomId("joinserver")
                  .setStyle(ButtonStyle.Primary)
                  .setEmoji(btnEmoji("arrow"))
              )
            ]
          });
        }
      }

      const hasAccess = await access(interaction.user.id);
      if (hasAccess) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xF59E0B)
              .setDescription(`${emojiText("check")} You already have active access to Nova Autosecure!`)
          ]
        });
      }

      const trialCheck = await queryParams(
        "SELECT trial FROM trial WHERE user_id = ?",
        [interaction.user.id]
      );
      if (trialCheck.length > 0 && trialCheck[0].trial === "true") {
        const embed = new EmbedBuilder()
          .setColor(0xF59E0B)
          .setTitle(`${emojiText("warn")} Trial Already Claimed`)
          .setDescription("You have already used your trial or previously had access.");

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel("Buy License")
            .setStyle(ButtonStyle.Link)
            .setURL(config.shoplink)
            .setEmoji(btnEmoji("card")),
          new ButtonBuilder()
            .setLabel("Join Server")
            .setCustomId("joinserver")
            .setStyle(ButtonStyle.Primary)
            .setEmoji(btnEmoji("arrow"))
        );

        return interaction.editReply({ embeds: [embed], components: [row] });
      }

      const durationMs = trialHours * 3600000;
      const expiry = Date.now() + durationMs;
      const key = `NOVA-TRIAL-${generate(14)}`;

      await queryParams(
        "INSERT INTO usedLicenses(license, user_id, expiry, one_day_warning_sent, seven_day_warning_sent, istrial) VALUES(?, ?, ?, 0, 0, 1)",
        [key, interaction.user.id, expiry.toString()]
      );

      await queryParams("INSERT INTO autosecure(user_id) VALUES(?)", [interaction.user.id]);
      await queryParams("INSERT INTO secureconfig(user_id) VALUES(?)", [interaction.user.id]);

      const existingtrial = await queryParams("SELECT * FROM trial WHERE user_id = ?", [interaction.user.id]);
      if (existingtrial.length > 0) {
        await queryParams("UPDATE trial SET trial = ? WHERE user_id = ?", ["true", interaction.user.id]);
      } else {
        await queryParams("INSERT INTO trial (user_id, trial) VALUES (?, ?)", [interaction.user.id, "true"]);
      }

      const slots = await queryParams("SELECT slots FROM slots WHERE user_id = ?", [interaction.user.id]);
      if (slots && slots.length > 0) {
        await queryParams("UPDATE slots SET slots = ? WHERE user_id = ?", [1, interaction.user.id]);
      } else {
        await queryParams("INSERT INTO slots(user_id, slots) VALUES(?, ?)", [interaction.user.id, 1]);
      }

      const expiryTimestamp = Math.floor(expiry / 1000);

      const embed = new EmbedBuilder()
        .setColor(0xF59E0B)
        .setTitle(`${emojiText("shield")} Trial Activated Successfully`)
        .setThumbnail(NOVA_LOGO_URL)
        .setDescription(
          "**Welcome to Nova Autosecure!**\n\n" +
          `Your **${trialHours}h** trial is now active.\n\n` +
          "━━━━━━━━━━━━━━\n" +
          `${emojiText("check")} **Status:** Active\n` +
          `${emojiText("clock")} **Expires:** <t:${expiryTimestamp}:R>\n` +
          `${emojiText("key")} **Trial Key:** \`${key}\`\n` +
          `${emojiText("user")} **User:** <@${interaction.user.id}>\n` +
          "━━━━━━━━━━━━━━"
        )
        .setFooter({ text: "Nova Autosecure • Trial Manager", iconURL: NOVA_LOGO_URL })
        .setTimestamp();

      await autosecurelogs(client, "trial", interaction.user.id, null, key, null, expiryTimestamp);

      let dmSent = false;
      try {
        await interaction.user.send({ embeds: [embed], files: [getNovaLogoAttachment()] });
        const setupMsg = await quicksetupmsg(false, true);
        await interaction.user.send(setupMsg);
        dmSent = true;
      } catch (dmError) {
        console.error("Could not DM user on /trial:", dmError.message);
      }

      if (!dmSent) {
        return interaction.editReply({
          content: `${emojiText("warn")} Could not DM you — showing your trial details here:`,
          embeds: [embed],
          files: [getNovaLogoAttachment()]
        });
      }

      return interaction.editReply({
        content: `${emojiText("check")} Granted a **${trialHours}h** trial! Check your DMs for your details and quick setup guide.`
      });
    } catch (error) {
      console.error("Error in trial command:", error);
      const errMsg = { content: "An error occurred while processing your trial request.", ephemeral: true };
      if (interaction.deferred || interaction.replied) {
        return interaction.editReply(errMsg);
      }
      return interaction.reply(errMsg);
    }
  }
};
