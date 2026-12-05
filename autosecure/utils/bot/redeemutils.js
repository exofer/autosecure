const { EmbedBuilder } = require("discord.js");
const { queryParams } = require("../../../db/database");
const { roleid, guildid } = require("../../../config.json");
const { autosecurelogs } = require("../embeds/autosecurelogs");
const quicksetupmsg = require("../embeds/quicksetupmsg");
const { SC_LOGO_URL, getLogoAttachment } = require("../logoHelper");

const THUMBNAIL = SC_LOGO_URL;

const BIG_DIVIDER = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━";
const SMALL_DIVIDER = "──────────────────────────────";

async function redeemLicense(client, interaction, license, licenseData) {
  let expiry = null;
  let isExtension = false;

  /* ───────── LICENSE TIME LOGIC (UNCHANGED) ───────── */
  if (licenseData.duration) {
    const daysNum = parseFloat(licenseData.duration);
    if (!isNaN(daysNum) && daysNum > 0) {
      const durationMs = daysNum * 86400000;

      const existingUser = await queryParams(
        "SELECT * FROM usedLicenses WHERE user_id=?",
        [interaction.user.id]
      );

      const existingTrial = await queryParams(
        "SELECT * FROM trial WHERE user_id = ?",
        [interaction.user.id]
      );

      if (existingTrial.length > 0) {
        await queryParams(
          "UPDATE trial SET trial = ? WHERE user_id = ?",
          ["true", interaction.user.id]
        );
      } else {
        await queryParams(
          "INSERT INTO trial (user_id, trial) VALUES (?, ?)",
          [interaction.user.id, "true"]
        );
      }

      if (existingUser.length > 0) {
        isExtension = true;
        const currentExpiry = existingUser[0].expiry
          ? parseInt(existingUser[0].expiry)
          : Date.now();
        expiry = (currentExpiry + durationMs).toString();
        await queryParams(
          "DELETE FROM usedLicenses WHERE user_id=?",
          [interaction.user.id]
        );
      } else {
        expiry = (Date.now() + durationMs).toString();
      }

      await queryParams(
        "INSERT INTO usedLicenses(license, user_id, expiry, one_day_warning_sent, seven_day_warning_sent) VALUES(?, ?, ?, 0, 0)",
        [license, interaction.user.id, expiry]
      );
    }
  }

  /* ───────── ACCESS SETUP (UNCHANGED) ───────── */
  const existingAccess = await queryParams(
    "SELECT * FROM autosecure WHERE user_id=?",
    [interaction.user.id]
  );

  if (existingAccess.length === 0) {
    await queryParams(
      "INSERT INTO autosecure(user_id) VALUES(?)",
      [interaction.user.id]
    );
    await queryParams(
      "INSERT INTO secureconfig(user_id) VALUES(?)",
      [interaction.user.id]
    );
  }

  await queryParams("DELETE FROM licenses WHERE license=?", [license]);

  /* ───────── ROLE ASSIGNMENT ───────── */
  try {
    const guild = await client.guilds.fetch(guildid);
    const member = await guild.members.fetch(interaction.user.id);
    await member.roles.add(roleid);
  } catch {}

  /* ───────── EMBED BUILDING ───────── */
  const expiryTimestamp = expiry
    ? `<t:${Math.floor(parseInt(expiry) / 1000)}:R>`
    : "`Never`";

  const dmEmbed = new EmbedBuilder()
    .setColor(0xF06BCB)
    .setThumbnail(THUMBNAIL)
    .setFooter({ text: "secured.cat • License Manager" })
    .setTimestamp();

  let newSetup = null;

  if (isExtension) {
    dmEmbed
      .setTitle("<:sc_refresh:1578646733364265040> secured.cat — SUBSCRIPTION EXTENDED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "<:sc_check:1578646668742754443> **SUBSCRIPTION STATUS**\n" +
        `${SMALL_DIVIDER}\n` +
        "**State:** Active (Extended)\n" +
        `**New Expiry:** ${expiryTimestamp}\n\n` +

        "<:sc_arrow:1578646655723638844> **ACCOUNT NOTES**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Your access time has been increased\n" +
        "• No setup changes were made\n" +
        "• All existing bots remain active\n\n" +

        "<:sc_arrow:1578646655723638844> **NEXT STEPS**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Use `/license` to view details\n" +
        "• Use `/bots` to manage your bots\n" +
        `${BIG_DIVIDER}`
      );
  } else {
    newSetup = await quicksetupmsg();

    const hasslots = await queryParams(
      "SELECT * FROM slots WHERE user_id = ?",
      [interaction.user.id]
    );
    if (!hasslots || hasslots.length === 0) {
      await queryParams(
        "INSERT INTO slots(user_id, slots) VALUES(?, ?)",
        [interaction.user.id, 1]
      );
    }

    dmEmbed
      .setTitle("<:sc_check:1578646668742754443> AUTOSECURE — SUBSCRIPTION ACTIVATED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "<:sc_arrow:1578646655723638844> **WELCOME TO FUTURE AUTOSECURE**\n" +
        `${SMALL_DIVIDER}\n` +
        "**Status:** Active\n" +
        `**Expiry:** ${expiryTimestamp}\n` +
        `**User:** <@${interaction.user.id}>\n\n` +

        "<:sc_terminal:1578646746433724436> **WHAT YOU CAN DO NOW**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Create & manage secure bots\n" +
        "• Enable phishing & autosecure systems\n" +
        "• Claim & secure accounts\n" +
        "• Customize embeds, buttons & modals\n\n" +

        "<:sc_warn:1578646764091609148> **IMPORTANT**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Some changes may take **up to 30 seconds**\n" +
        "• Do not spam buttons during processing\n" +
        `${BIG_DIVIDER}`
      );
  }

  try {
    await interaction.user.send({ embeds: [dmEmbed], files: [getLogoAttachment()] });
    if (newSetup) await interaction.user.send(newSetup);
  } catch {
    const fallback = new EmbedBuilder()
      .setColor(0xF06BCB)
      .setThumbnail(THUMBNAIL)
      .setTitle("<:sc_check:1578646668742754443> ACCESS GRANTED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "Your subscription is active.\n\n" +
        "<:sc_warn:1578646764091609148> **We could not DM you.**\n" +
        "Please use `/license` to view details.\n" +
        `${BIG_DIVIDER}`
      )
      .setFooter({ text: "secured.cat • License Manager" });

    return interaction.editReply({ embeds: [fallback], files: [getLogoAttachment()] });
  }

  await autosecurelogs(
    null,
    "redeem",
    interaction.user.id,
    null,
    null,
    null,
    isExtension ? "Subscription extended" : "Subscription activated"
  );

  const replyEmbed = new EmbedBuilder()
    .setColor(0xF06BCB)
    .setThumbnail(THUMBNAIL)
    .setTitle("<:sc_shield:1578646739983007764> LICENSE STATUS UPDATED")
    .setDescription(
      `${BIG_DIVIDER}\n` +
      (isExtension
        ? `<:sc_refresh:1578646733364265040> **Your subscription has been extended**\n\nNew expiry: ${expiryTimestamp}`
        : `<:sc_check:1578646668742754443> **You now own secured.cat**\n\nExpiry: ${expiryTimestamp}`) +
      `\n${BIG_DIVIDER}`
    )
    .setFooter({ text: "secured.cat • License Manager" });

  await interaction.editReply({ embeds: [replyEmbed], files: [getLogoAttachment()] });
}

async function redeemSlotKey(client, interaction, slotkey) {
  const userId = interaction.user.id;

  await queryParams("DELETE FROM unusedslots WHERE unusedslots = ?", [slotkey]);

  const existing = await queryParams(
    "SELECT * FROM slots WHERE user_id = ?",
    [userId]
  );

  if (existing.length > 0) {
    await queryParams(
      "UPDATE slots SET slots = slots + 1 WHERE user_id = ?",
      [userId]
    );
  } else {
    await queryParams(
      "INSERT INTO slots(user_id, slots) VALUES(?, ?)",
      [userId, 1]
    );
  }

  const updated = await queryParams(
    "SELECT slots FROM slots WHERE user_id = ?",
    [userId]
  );

  const currentSlots = updated[0]?.slots || 0;

  const dmEmbed = new EmbedBuilder()
    .setColor(0xF06BCB)
    .setThumbnail(THUMBNAIL)
    .setTitle("<:sc_plus:1578646726464503868> BOT SLOT UNLOCKED")
    .setDescription(
      `${BIG_DIVIDER}\n` +
      "<:sc_check:1578646668742754443> **Slot successfully redeemed**\n\n" +
      `<:sc_terminal:1578646746433724436> **Total Bot Slots:** ${currentSlots}\n\n` +
      "Use `/bots` to deploy or manage bots.\n" +
      `${BIG_DIVIDER}`
    )
    .setFooter({ text: "secured.cat • License Manager" })
    .setTimestamp();

  try {
    await interaction.user.send({ embeds: [dmEmbed], files: [getLogoAttachment()] });
  } catch {
    return interaction.editReply({ embeds: [dmEmbed], files: [getLogoAttachment()] });
  }

  await interaction.editReply({ embeds: [dmEmbed] });
  await autosecurelogs(client, "redeemslot", slotkey, userId, currentSlots);
}

module.exports = {
  redeemSlotKey,
  redeemLicense
};
