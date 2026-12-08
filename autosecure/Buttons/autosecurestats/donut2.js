const { EmbedBuilder } = require('discord.js');
const { getDonutStats } = require('../../utils/donutapi/getDonutStats');

module.exports = {
  name: 'donut2',
  usestatsbutton: true,
  callback: async (client, interaction) => {
    try {
      await interaction.deferReply({ ephemeral: true });
      const parts = interaction.customId.split('|');
      const mcname = parts[1];
      const isCensored = parts[2] === '1' || interaction.channel?.name?.toLowerCase().includes('censor');
      if (!mcname || mcname === 'Unknown' || mcname === 'No Minecraft!') {
        return interaction.editReply({
          embeds: [new EmbedBuilder().setTitle('DonutSMP Stats').setDescription('No valid Minecraft username.').setColor(0xF06BCB)]
        });
      }

      const res = await getDonutStats(mcname);
      if (!res.ok) {
        const errTitle = isCensored ? 'DonutSMP Stats' : `DonutSMP Stats — ${mcname}`;
        const errDesc = isCensored
          ? (res.error || 'No DonutSMP stats found.').replace(mcname, 'Player')
          : (res.error || 'No DonutSMP stats found.');
        return interaction.editReply({
          embeds: [new EmbedBuilder().setTitle(errTitle).setDescription(errDesc).setColor(0xEF4444)]
        });
      }

      const s = res.stats;
      const embed = new EmbedBuilder()
        .setTitle(isCensored ? '🍩 DonutSMP Stats' : `🍩 DonutSMP Stats — ${mcname}`)
        .setColor(0xF06BCB)
        .addFields(
          { name: 'Balance', value: `\`${s.moneyMillions}M\` ($${s.money.toLocaleString()})`, inline: true },
          { name: 'Playtime', value: `\`${s.playtimeDays}d\` (${s.playtimeHours}h)`, inline: true },
          { name: 'Shards', value: `\`${s.shards.toLocaleString()}\``, inline: true },
          { name: 'Kills / Deaths', value: `\`${s.kills} / ${s.deaths}\``, inline: true },
          { name: 'Mobs Killed', value: `\`${s.mobsKilled.toLocaleString()}\``, inline: true },
          { name: 'Broken / Placed', value: `\`${s.brokenBlocks.toLocaleString()} / ${s.placedBlocks.toLocaleString()}\``, inline: true }
        )
        .setFooter({ text: 'secured.cat • donutapi.xyz' });

      if (!isCensored) {
        embed.setThumbnail(`https://vzge.me/bust/256/${encodeURIComponent(mcname)}.png?y=-40`);
      }

      return interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error('Error in donut2 button:', err);
      return interaction.editReply({ content: 'Failed to fetch DonutSMP stats.' }).catch(() => {});
    }
  }
};
