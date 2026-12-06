const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const { calculateAccountValue, calculateAccountValueFromRecord } = require("../../../autosecure/utils/accounts/valueCalculator");

module.exports = {
  name: "value",
  description: "Calculate estimated USD value for a Minecraft account",
  enabled: true,
  userOnly: true,
  options: [
    {
      name: "username",
      description: "Minecraft username (3-letter bonus applies automatically; checks your secured accounts too)",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
    {
      name: "rank",
      description: "Hypixel rank",
      type: ApplicationCommandOptionType.String,
      required: false,
      choices: [
        { name: "None", value: "None" },
        { name: "VIP", value: "VIP" },
        { name: "VIP+", value: "VIP+" },
        { name: "MVP", value: "MVP" },
        { name: "MVP+", value: "MVP+" },
        { name: "MVP++", value: "MVP++" },
        { name: "YOUTUBE", value: "YOUTUBE" },
      ],
    },
    {
      name: "gifted",
      description: "Number of ranks gifted on Hypixel",
      type: ApplicationCommandOptionType.Integer,
      required: false,
    },
    {
      name: "skyblock_networth_m",
      description: "SkyBlock networth in millions of coins (e.g. 1500 for 1.5B)",
      type: ApplicationCommandOptionType.Number,
      required: false,
    },
    {
      name: "capes",
      description: "Comma-separated cape names (e.g. Minecon 2016, Cobalt, Founder's)",
      type: ApplicationCommandOptionType.String,
      required: false,
    },
    {
      name: "donut_days",
      description: "Donut SMP playtime in days",
      type: ApplicationCommandOptionType.Number,
      required: false,
    },
    {
      name: "donut_coins_m",
      description: "Donut SMP coins in millions",
      type: ApplicationCommandOptionType.Number,
      required: false,
    },
    {
      name: "donut_plus",
      description: "Whether the account has Donut SMP+",
      type: ApplicationCommandOptionType.Boolean,
      required: false,
    },
  ],
  callback: async (client, interaction) => {
    await interaction.deferReply({ ephemeral: true });

    try {
      const username = interaction.options.getString("username") || "";
      const rankOpt = interaction.options.getString("rank");
      const giftedOpt = interaction.options.getInteger("gifted");
      const sbNwMillionsOpt = interaction.options.getNumber("skyblock_networth_m");
      const capesOpt = interaction.options.getString("capes");
      const donutDays = interaction.options.getNumber("donut_days") ?? 0;
      const donutCoinsMillions = interaction.options.getNumber("donut_coins_m") ?? 0;
      const donutPlus = interaction.options.getBoolean("donut_plus") ?? false;

      let result;
      let matchedDb = false;

      // If username provided and no manual Hypixel overrides, check user's secured accounts first
      if (
        username &&
        rankOpt === null &&
        giftedOpt === null &&
        sbNwMillionsOpt === null &&
        capesOpt === null &&
        typeof client.queryParams === "function"
      ) {
        const rows = await client.queryParams(
          `SELECT a.* FROM accounts a LEFT JOIN accountsbyuser u ON a.uid = u.uid WHERE LOWER(a.username) = LOWER(?) AND (a.user_id = ? OR u.user_id = ?) LIMIT 1`,
          [username, interaction.user.id, interaction.user.id]
        );
        if (rows && rows.length > 0) {
          matchedDb = true;
          const row = rows[0];
          const extraRows = await client.queryParams(`SELECT * FROM extrainformation WHERE uid = ? LIMIT 1`, [row.uid]);
          result = calculateAccountValueFromRecord(
            { ...row, donutDays, donutCoinsMillions, donutPlus },
            null,
            extraRows?.[0] || null
          );
        }
      }

      if (!result) {
        result = calculateAccountValue({
          username,
          rank: rankOpt || "None",
          gifted: giftedOpt ?? 0,
          skyblockNetworth: sbNwMillionsOpt ? sbNwMillionsOpt * 1_000_000 : 0,
          capes: capesOpt || [],
          donutDays,
          donutCoinsMillions,
          donutPlus,
        });
      }

      const lines = result.items.map(
        (item) => `• **${item.label}**: \`$${item.amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\``
      );

      const embed = new EmbedBuilder()
        .setColor(0x10b981)
        .setTitle(`Account Value${username ? ` — ${username}` : ""}`)
        .setDescription(
          `**Estimated Value:** \`$${result.totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`` +
            (matchedDb ? "\n*(Loaded from your secured account record)*" : "")
        )
        .addFields({
          name: "Breakdown",
          value: lines.join("\n") || "Starting Price: `$4.75`",
        });

      if (username) {
        embed.setThumbnail(`https://visage.surgeplay.com/face/128/${encodeURIComponent(username)}.png`);
      }

      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      return interaction.editReply({ content: `Failed to calculate value: ${err.message}` });
    }
  },
};
