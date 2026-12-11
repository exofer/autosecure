const {
  StringSelectMenuBuilder,
  ActionRowBuilder,
  EmbedBuilder
} = require("discord.js");

const config = require("../../../config.json");
const { queryParams } = require("../../../db/database");
const { autosecureMap } = require("../../../mainbot/handlers/botHandler");
const showbotmsg = require("../bot/showbotmsg");
const { initializationStatus } = require("../../../autosecure");
const { emojiText, btnEmoji } = require("../emojis");
const { SC_LOGO_URL, getLogoAttachment } = require("../logoHelper");

module.exports = async (client, username) => {
  try {
    /* ───────────── INITIALIZATION CHECK ───────────── */
    let initialized = initializationStatus.get("botsInitialized");
    if (!initialized) {
      const startTime = Date.now();
      const timeout = 30000;
      const checkInterval = 500;

      while (!initialized && Date.now() - startTime < timeout) {
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        initialized = initializationStatus.get("botsInitialized");
      }

      if (!initialized) {
        return {
          embeds: [
            new EmbedBuilder()
              .setColor(0xf1c40f)
              .setTitle("<:sc_clock:1578646672106323992> Initializing Bots")
              .setDescription(
                "We're still initializing your bots.\n\n" +
                "If this takes longer than expected, please contact support."
              )
              .setFooter({ text: "secured.cat • Bot Manager" })
              .setTimestamp()
          ],
          ephemeral: true
        };
      }
    }

    /* ───────────── FETCH BOTS ───────────── */
    const bots = await queryParams(
      `SELECT botnumber, token FROM autosecure WHERE user_id = ? ORDER BY botnumber ASC`,
      [username]
    );

    let slots = 1;
    const slotsResult = await queryParams(
      `SELECT slots FROM slots WHERE user_id = ?`,
      [username]
    );

    if (slotsResult.length > 0) {
      slots = slotsResult[0].slots;
    }

    const filteredBots = bots.filter(bot => bot.token && bot.token.trim() !== "");
    const currentUsedSlots = filteredBots.length;
    const openSlots = Math.max(0, slots - currentUsedSlots);

    /* ───────────── SINGLE BOT SHORTCUT ───────────── */
    if (slots === 1 && currentUsedSlots === 1) {
      const singleBot = filteredBots[0];
      return await showbotmsg(username, singleBot.botnumber, username, client);
    }

    /* ───────────── SELECT MENU ───────────── */
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId("managebots")
      .setPlaceholder("Select an action");

    const maxOptions = 25;
    const optionValues = new Set();

    const botsToShow = filteredBots.slice(0, maxOptions - openSlots);

    botsToShow.forEach(bot => {
      const key = `bot|${username}|${bot.botnumber}`;
      if (optionValues.has(key)) return;

      optionValues.add(key);
      const clientInstance = autosecureMap.get(`${username}|${bot.botnumber}`);
      const label = clientInstance
        ? `#${clientInstance.botnumber} • ${clientInstance.user.username}`
        : `Bot #${bot.botnumber} (Offline)`;

      selectMenu.addOptions({
        label,
        value: key,
        emoji: btnEmoji(clientInstance ? "check" : "cross")
      });
    });

    /* ───────────── CREATE BOT OPTION ───────────── */
    const emptyTokenBot = bots.find(bot => !bot.token || bot.token.trim() === "");
    const nextBotNumber = await getNextAvailableBotNumber(
      client,
      username,
      slots,
      emptyTokenBot ? [emptyTokenBot.botnumber] : []
    );

    if (openSlots > 0 && selectMenu.options.length < maxOptions) {
      const newBotKey = `newbot|${username}|${nextBotNumber}`;
      if (!optionValues.has(newBotKey)) {
        optionValues.add(newBotKey);
        selectMenu.addOptions({
          label: "Create a new bot",
          value: newBotKey,
          description: "Deploy a bot into an available slot",
          emoji: btnEmoji("plus")
        });
      }
    }

    /* ───────────── PURCHASE SLOT OPTION ───────────── */
    if (slots === 1 && currentUsedSlots === 1) {
      selectMenu.addOptions({
        label: "Purchase an extra bot slot",
        value: "purchaseslot",
        emoji: btnEmoji("wallet")
      });
    }

    /* ───────────── EMPTY STATE ───────────── */
    if (selectMenu.options.length === 0) {
      selectMenu.addOptions({
        label: "Create your first bot",
        value: `newbot|${username}|1`,
        description: "You don’t have any bots yet",
        emoji: btnEmoji("arrow")
      });
    }

    /* ───────────── MAIN EMBED (CLEAN BRANDED) ───────────── */
    const onlineCount = filteredBots.filter(b => autosecureMap.get(`${username}|${b.botnumber}`)).length;
    const botLines = botsToShow.map(b => {
      const cInst = autosecureMap.get(`${username}|${b.botnumber}`);
      const icon = cInst ? "<:sc_check:1578646668742754443>" : "<:sc_cross:1578646679815585864>";
      const name = cInst ? `\`${cInst.user.username}\`` : "`Offline`";
      const guilds = cInst ? ` · **${cInst.guilds?.cache?.size ?? 0}** servers` : "";
      return `${icon} **#${b.botnumber}** ${name}${guilds}`;
    });

    const embed = new EmbedBuilder()
      .setColor(0xF06BCB)
      .setTitle(`${emojiText("terminal")} secured.cat — Bot Fleet`)
      .setThumbnail(SC_LOGO_URL)
      .setDescription(
        (botLines.length ? botLines.join("\n") : "*No bots deployed yet — use the menu below to create one.*") +
        `\n\n${emojiText("arrow")} **Need more slots?** [Buy extra slots](${config.botslotslink})`
      )
      .addFields(
        { name: "Slots Used", value: `\`${currentUsedSlots} / ${slots}\``, inline: true },
        { name: "Online", value: `\`${onlineCount} / ${currentUsedSlots}\``, inline: true },
        { name: "Available", value: `\`${openSlots}\``, inline: true }
      )
      .setFooter({ text: "secured.cat • Select a bot below to manage" })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(selectMenu);

    return {
      embeds: [embed],
      components: [row],
      files: [getLogoAttachment()],
      ephemeral: true
    };

  } catch (error) {
    console.error("Error in bot management:", error);
    return {
      content: "An error occurred while processing your request.",
      ephemeral: true
    };
  }
};

/* ───────────── HELPER ───────────── */
async function getNextAvailableBotNumber(client, username, slots, availableBotNumbers) {
  if (availableBotNumbers.length > 0) {
    return availableBotNumbers[0];
  }

  const bots = await queryParams(
    `SELECT botnumber FROM autosecure WHERE user_id = ?`,
    [username]
  );

  const usedNumbers = bots.map(b => b.botnumber);
  const maxCheck = Math.max(slots, 100);

  for (let i = 1; i <= maxCheck; i++) {
    if (!usedNumbers.includes(i)) {
      return i;
    }
  }

  return usedNumbers.length > 0 ? Math.max(...usedNumbers) + 1 : 1;
}
