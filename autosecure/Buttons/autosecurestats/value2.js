const { EmbedBuilder } = require('discord.js');
const getStats = require('../../utils/hypixelapi/getStats');
const { getDonutStats } = require('../../utils/donutapi/getDonutStats');
const { calculateAccountValue } = require('../../utils/accounts/valueCalculator');

module.exports = {
  name: 'value2',
  usestatsbutton: true,
  callback: async (client, interaction) => {
    try {
      await interaction.deferReply({ ephemeral: true });
      const parts = interaction.customId.split('|');
      const mcname = parts[1];
      const isCensored = parts[2] === '1' || interaction.channel?.name?.toLowerCase().includes('censor');
      if (!mcname || mcname === 'Unknown' || mcname === 'No Minecraft!') {
        return interaction.editReply({
          embeds: [new EmbedBuilder().setTitle('Account Value').setDescription('No valid Minecraft username.').setColor(0xF06BCB)]
        });
      }

      const [hypixelStats, donutRes] = await Promise.all([
        getStats(mcname).catch(() => null),
        getDonutStats(mcname).catch(() => ({ ok: false }))
      ]);

      const donut = donutRes?.ok ? donutRes.stats : null;
      const val = calculateAccountValue({
        username: mcname,
        rank: hypixelStats?.rank || 'None',
        gifted: hypixelStats?.giftedranks ?? hypixelStats?.gifted ?? 0,
        skyblockNetworth: hypixelStats?.skyblock || 0,
        donutDays: donut?.playtimeDays || 0,
        donutCoinsMillions: donut?.moneyMillions || 0
      });

      const breakdownText = val.items
        .map(item => `• **${item.label}:** \`$${item.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\``)
        .join('\n');

      const embed = new EmbedBuilder()
        .setTitle(isCensored ? '💎 Account Value' : `💎 Account Value — ${mcname}`)
        .setColor(0xF06BCB)
        .setDescription(`**Estimated Total:** \`$${val.totalUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`\n\n${breakdownText}`)
        .setFooter({ text: 'secured.cat • Valuation' });

      if (!isCensored) {
        embed.setThumbnail(`https://vzge.me/bust/256/${encodeURIComponent(mcname)}.png?y=-40`);
      }

      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error('Error in value2 button:', err);
      return interaction.editReply({ content: 'Failed to calculate account value.' }).catch(() => {});
    }
  }
};
