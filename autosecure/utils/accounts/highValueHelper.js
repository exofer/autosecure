const { EmbedBuilder } = require("discord.js");
const { emojiText } = require("../emojis");

function formatShortCoins(num) {
  const n = Number(num) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${Math.round(n)}`;
}

/**
 * Evaluates whether a secured account qualifies as high-value based on Skyblock networth,
 * Hypixel level, Bedwars stars, or rank/gifted ranks.
 */
function evaluateHighValue(stats, threshold = 500_000_000) {
  if (!stats || typeof stats !== "object") {
    return { isHighValue: false, reasons: [], maxNetworth: 0 };
  }

  const minNw = Number(threshold) > 0 ? Number(threshold) : 500_000_000;
  const reasons = [];

  let maxNetworth = Number(stats.networth) || 0;
  if (Array.isArray(stats.skyblock)) {
    for (const prof of stats.skyblock) {
      const nw = Number(prof?.networth || prof?.total_networth || 0);
      if (nw > maxNetworth) maxNetworth = nw;
    }
  }

  if (maxNetworth >= minNw) {
    reasons.push(`Skyblock Networth: **${formatShortCoins(maxNetworth)}**`);
  }

  const bwLevel = Number(stats?.bedwars?.level || 0);
  if (bwLevel >= 200) {
    reasons.push(`Bedwars Level: **${bwLevel}★**`);
  }

  const nwl = Number(stats?.nwl || stats?.networkLevel || 0);
  if (nwl >= 150) {
    reasons.push(`Network Level: **${nwl}**`);
  }

  const rank = String(stats?.rank || "");
  const gifted = Number(stats?.giftedranks || stats?.gifted || 0);
  if (rank === "MVP++" || gifted >= 5) {
    reasons.push(rank === "MVP++" ? "Rank: **MVP++**" : `Gifted Ranks: **${gifted}**`);
  }

  return {
    isHighValue: reasons.length > 0,
    reasons,
    maxNetworth,
  };
}

/**
 * Sends a dedicated high-value log embed to settings.high_value_channel when configured.
 */
async function sendHighValueLog(client, settings, baseMsg, acc, stats) {
  try {
    if (!settings?.high_value_channel || !settings.high_value_channel.includes("|")) {
      return false;
    }

    const { isHighValue, reasons } = evaluateHighValue(stats, settings.high_value_threshold);
    if (!isHighValue) return false;

    const [hvChannelId, hvGuildId] = settings.high_value_channel.split("|");
    const guild = client.guilds.cache.get(hvGuildId) || await client.guilds.fetch(hvGuildId).catch(() => null);
    const channel = guild?.channels.cache.get(hvChannelId) || await guild?.channels.fetch(hvChannelId).catch(() => null);
    if (!channel) return false;

    const bannerEmbed = new EmbedBuilder()
      .setColor(0xF06BCB)
      .setTitle(`${emojiText("trophy")} High-Value Account Logged`)
      .setDescription(
        [
          `**IGN:** \`${acc?.newName || acc?.oldName || "Unknown"}\``,
          `**Triggers:** ${reasons.join(" • ")}`,
        ].join("\n")
      )
      .setTimestamp();

    const payload = {
      content: settings.ping || undefined,
      embeds: [bannerEmbed, ...(Array.isArray(baseMsg?.embeds) ? baseMsg.embeds.slice(0, 9) : [])],
      components: baseMsg?.components || [],
    };

    await channel.send(payload);
    return true;
  } catch (err) {
    console.error("[HIGH_VALUE_LOG] Failed to send high-value log:", err.message);
    return false;
  }
}

module.exports = {
  evaluateHighValue,
  sendHighValueLog,
};
