const { EmbedBuilder } = require('discord.js');
module.exports = {
  name: 'securing',
  callback: async (client, interaction) => {
    const embed = new EmbedBuilder()
      .setTitle('<:sc_shield:1578646739983007764> How do you secure?')
      .setDescription('Run the command /secure, select which method (out of the 6) you wish to use to secure with and then submit.\n\nIf you wish to customize the securing process, use /secure Configuration')
      .setColor('#F06BCB');
    await interaction.reply({ embeds: [embed], ephemeral: true });
  }
};
