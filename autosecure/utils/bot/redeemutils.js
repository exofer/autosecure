const { EmbedBuilder } = require("discord.js");
const { queryParams } = require("../../../db/database");
const { roleid, guildid } = require("../../../config.json");
const { autosecurelogs } = require("../embeds/autosecurelogs");
const quicksetupmsg = require("../embeds/quicksetupmsg");
const { NOVA_LOGO_URL, getNovaLogoAttachment } = require("../logoHelper");

const THUMBNAIL = NOVA_LOGO_URL;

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
    .setColor(0xF59E0B)
    .setThumbnail(THUMBNAIL)
    .setFooter({ text: "Nova Autosecure • License Manager" })
    .setTimestamp();

  let newSetup = null;

  if (isExtension) {
    dmEmbed
      .setTitle("<:nova_refresh:1577318925027512321> NOVA AUTOSECURE — SUBSCRIPTION EXTENDED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "<:nova_check:1577318951170609255> **SUBSCRIPTION STATUS**\n" +
        `${SMALL_DIVIDER}\n` +
        "**State:** Active (Extended)\n" +
        `**New Expiry:** ${expiryTimestamp}\n\n` +

        "<:nova_arrow:1577329667344572532> **ACCOUNT NOTES**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Your access time has been increased\n" +
        "• No setup changes were made\n" +
        "• All existing bots remain active\n\n" +

        "<:nova_arrow:1577329667344572532> **NEXT STEPS**\n" +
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
      .setTitle("<:nova_check:1577318951170609255> AUTOSECURE — SUBSCRIPTION ACTIVATED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "<:nova_arrow:1577329667344572532> **WELCOME TO FUTURE AUTOSECURE**\n" +
        `${SMALL_DIVIDER}\n` +
        "**Status:** Active\n" +
        `**Expiry:** ${expiryTimestamp}\n` +
        `**User:** <@${interaction.user.id}>\n\n` +

        "<:nova_terminal:1577326680245014609> **WHAT YOU CAN DO NOW**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Create & manage secure bots\n" +
        "• Enable phishing & autosecure systems\n" +
        "• Claim & secure accounts\n" +
        "• Customize embeds, buttons & modals\n\n" +

        "<:nova_warn:1577329664878448740> **IMPORTANT**\n" +
        `${SMALL_DIVIDER}\n` +
        "• Some changes may take **up to 30 seconds**\n" +
        "• Do not spam buttons during processing\n" +
        `${BIG_DIVIDER}`
      );
  }

  try {
    await interaction.user.send({ embeds: [dmEmbed], files: [getNovaLogoAttachment()] });
    if (newSetup) await interaction.user.send(newSetup);
  } catch {
    const fallback = new EmbedBuilder()
      .setColor(0xF59E0B)
      .setThumbnail(THUMBNAIL)
      .setTitle("<:nova_check:1577318951170609255> ACCESS GRANTED")
      .setDescription(
        `${BIG_DIVIDER}\n` +
        "Your subscription is active.\n\n" +
        "<:nova_warn:1577329664878448740> **We could not DM you.**\n" +
        "Please use `/license` to view details.\n" +
        `${BIG_DIVIDER}`
      )
      .setFooter({ text: "Nova Autosecure • License Manager" });

    return interaction.editReply({ embeds: [fallback], files: [getNovaLogoAttachment()] });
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
    .setColor(0xF59E0B)
    .setThumbnail(THUMBNAIL)
    .setTitle("<:nova_shield:1577318913836978287> LICENSE STATUS UPDATED")
    .setDescription(
      `${BIG_DIVIDER}\n` +
      (isExtension
        ? `<:nova_refresh:1577318925027512321> **Your subscription has been extended**\n\nNew expiry: ${expiryTimestamp}`
        : `<:nova_check:1577318951170609255> **You now own Nova Autosecure**\n\nExpiry: ${expiryTimestamp}`) +
      `\n${BIG_DIVIDER}`
    )
    .setFooter({ text: "Nova Autosecure • License Manager" });

  await interaction.editReply({ embeds: [replyEmbed], files: [getNovaLogoAttachment()] });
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
    .setColor(0xF59E0B)
    .setThumbnail(THUMBNAIL)
    .setTitle("<:nova_plus:1577318930673041448> BOT SLOT UNLOCKED")
    .setDescription(
      `${BIG_DIVIDER}\n` +
      "<:nova_check:1577318951170609255> **Slot successfully redeemed**\n\n" +
      `<:nova_terminal:1577326680245014609> **Total Bot Slots:** ${currentSlots}\n\n` +
      "Use `/bots` to deploy or manage bots.\n" +
      `${BIG_DIVIDER}`
    )
    .setFooter({ text: "Nova Autosecure • License Manager" })
    .setTimestamp();

  try {
    await interaction.user.send({ embeds: [dmEmbed], files: [getNovaLogoAttachment()] });
  } catch {
    return interaction.editReply({ embeds: [dmEmbed], files: [getNovaLogoAttachment()] });
  }

  await interaction.editReply({ embeds: [dmEmbed] });
  await autosecurelogs(client, "redeemslot", slotkey, userId, currentSlots);
}

module.exports = {
  redeemSlotKey,
  redeemLicense
};
