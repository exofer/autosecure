const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { getDonutStats } = require("../../../autosecure/utils/donutapi/getDonutStats");
const { calculateAccountValue } = require("../../../autosecure/utils/accounts/valueCalculator");

function formatMoney(num) {
  const n = Number(num) || 0;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toLocaleString("en-US")}`;
}

module.exports = {
  name: "donutstats",
  description: "Look up live DonutSMP player stats via donutapi.xyz",
  enabled: true,
  userOnly: true,
  options: [
    {
      name: "username",
      description: "Minecraft username",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],
  callback: async (client, interaction) => {
    const username = interaction.options.getString("username", true).trim();
    await interaction.deferReply({ ephemeral: true });

    const res = await getDonutStats(username);
    if (!res.ok) {
      return interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xef4444)
            .setTitle("DonutSMP Lookup Failed")
            .setDescription(res.error || "Could not fetch DonutSMP stats."),
        ],
      });
    }

    const s = res.stats;
    const val = calculateAccountValue({
      username,
      donutDays: s.playtimeDays,
      donutCoinsMillions: s.moneyMillions,
    });

    const embed = new EmbedBuilder()
      .setColor(0xe84a9b)
      .setTitle(`${username} — DonutSMP Stats`)
      .setThumbnail(`https://visage.surgeplay.com/face/128/${encodeURIComponent(username)}.png`)
      .setDescription(
        `**Est. Value (with Donut):** \`$${val.totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\` *(Donut contribution: \`$${val.breakdown.donutTotalValue.toFixed(2)}\`)*`
      )
      .addFields(
        { name: "Balance", value: `${formatMoney(s.money)} (\`${s.moneyMillions}M\`)`, inline: true },
        { name: "Playtime", value: `${s.playtimeDays}d (${s.playtimeHours}h)`, inline: true },
        { name: "Shards", value: `${s.shards.toLocaleString("en-US")}`, inline: true },
        { name: "Kills / Deaths", value: `${s.kills.toLocaleString("en-US")} / ${s.deaths.toLocaleString("en-US")}`, inline: true },
        { name: "Mobs Killed", value: `${s.mobsKilled.toLocaleString("en-US")}`, inline: true },
        { name: "Blocks Broken / Placed", value: `${s.brokenBlocks.toLocaleString("en-US")} / ${s.placedBlocks.toLocaleString("en-US")}`, inline: true }
      )
      .setFooter({ text: "Powered by donutapi.xyz · secured.cat" })
      .setTimestamp();

    return interaction.editReply({ embeds: [embed] });
  },
};
