const { queryParams } = require("../../db/database");
const { setTimeout } = require("timers/promises");
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  MessageFlags,
} = require("discord.js");
const { generateLeaderboardImage } = require("./leaderboardImage");
const { calculateAccountValueFromRecord } = require("../../autosecure/utils/accounts/valueCalculator");
const { emojiText } = require("../../autosecure/utils/emojis");

const EMBED_COLOR = 0xF06BCB;
let isRefreshing = false;

async function checkhidden(userid) {
  const entry = await queryParams(
    "SELECT showleaderboard FROM settings WHERE user_id = ?",
    [userid]
  );
  if (!entry.length) return false;
  return entry[0].showleaderboard === 0 || entry[0].showleaderboard === "0";
}

async function updatemessageid(id, channelId) {
  const value = `${id}|${channelId}`;
  const existing = await queryParams("SELECT * FROM controlbot WHERE id = ?", [1]);

  if (existing.length) {
    await queryParams("UPDATE controlbot SET leaderboardid = ? WHERE id = ?", [value, 1]);
  } else {
    await queryParams("INSERT INTO controlbot (id, leaderboardid) VALUES (?, ?)", [1, value]);
  }
}

async function getTotalValueRows() {
  const rows = await queryParams(
    "SELECT user_id, username, ownsmc, capes, stats_id FROM accounts WHERE user_id IS NOT NULL"
  );
  const byUser = new Map();

  for (const row of rows || []) {
    if (!row.user_id) continue;
    let parsedStats = null;
    if (row.stats_id && row.stats_id !== "null") {
      try {
        parsedStats = JSON.parse(row.stats_id);
      } catch (_) {}
    }
    const val = calculateAccountValueFromRecord(row, parsedStats);
    byUser.set(row.user_id, (byUser.get(row.user_id) || 0) + Number(val.totalUsd || 0));
  }

  return Array.from(byUser.entries())
    .map(([user_id, totalValue]) => ({
      user_id,
      totalValue: Math.round(totalValue * 100) / 100,
    }))
    .filter((r) => r.totalValue > 0)
    .sort((a, b) => b.totalValue - a.totalValue);
}

async function generateLeaderboardEmbeds(client) {
  const generatedAt = new Date();
  const [countLeaderboard, networthLeaderboard, valueLeaderboard] = await Promise.all([
    queryParams("SELECT user_id, amount FROM leaderboard WHERE amount > 0 ORDER BY amount DESC"),
    queryParams("SELECT user_id, networth FROM leaderboard WHERE networth > 0 ORDER BY networth DESC"),
    getTotalValueRows(),
  ]);

  const pngBuffer = await generateLeaderboardImage(client, {
    countRows: countLeaderboard,
    valueRows: valueLeaderboard,
    networthRows: networthLeaderboard,
    checkHiddenFn: checkhidden,
    generatedAt,
  });

  const attachment = new AttachmentBuilder(pngBuffer, {
    name: "secured-cat-leaderboard.png",
  });

  const unixTs = Math.floor(generatedAt.getTime() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(EMBED_COLOR)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent("# Live Leaderboard")
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder()
          .setURL("attachment://secured-cat-leaderboard.png")
          .setDescription("secured.cat Live Leaderboard")
      )
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`Last refresh: <t:${unixTs}:R>`)
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("hideleaderboard")
      .setLabel("Hide me")
      .setStyle(ButtonStyle.Secondary)
  );
  container.addActionRowComponents(row);

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container],
    files: [attachment],
    allowedMentions: { parse: [] },
  };
}

async function getMessageId() {
  try {
    const data = await queryParams("SELECT leaderboardid FROM controlbot WHERE id = 1");
    return data[0]?.leaderboardid ?? null;
  } catch (error) {
    console.error(`Error getting message ID from DB: ${error.message}`);
    return null;
  }
}

async function editExistingMessage(client, rawId, content) {
  try {
    const [messageId, channelId] = rawId.split("|");
    const channel = await client.channels.fetch(channelId);
    const message = await channel.messages.fetch(messageId);
    await message.edit(content);
    return true;
  } catch (error) {
    if (error.code === 10008) return false;
    throw error;
  }
}

async function updateLeaderboardMessage(client, retryCount = 0) {
  if (retryCount === 0 && isRefreshing) return;
  isRefreshing = true;

  const MAX_RETRIES = 3;
  try {
    const rawId = await getMessageId();
    if (!rawId) return;

    const content = await generateLeaderboardEmbeds(client);
    await editExistingMessage(client, rawId, content);
  } catch (error) {
    console.error(`Leaderboard update failed (attempt ${retryCount + 1}/${MAX_RETRIES}): ${error.message}`);
    if (retryCount < MAX_RETRIES) {
      await setTimeout(15000);
      return updateLeaderboardMessage(client, retryCount + 1);
    }
    console.error("Leaderboard update permanently failed after max retries");
  } finally {
    if (retryCount === 0) isRefreshing = false;
  }
}

async function startLeaderboardUpdater(client) {
  await updateLeaderboardMessage(client).catch(() => {});

  const interval = setInterval(
    () => updateLeaderboardMessage(client),
    5 * 60 * 1000
  );

  return () => clearInterval(interval);
}

module.exports = {
  startLeaderboardUpdater,
  updateLeaderboardMessage,
  getMessageId,
  generateLeaderboardEmbeds,
  updatemessageid,
};
