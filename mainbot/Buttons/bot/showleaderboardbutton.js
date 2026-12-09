const { EmbedBuilder } = require('discord.js');
const { queryParams } = require('../../../db/database');
const { updateLeaderboardMessage } = require('../../utils/leaderboardupdater');
const { emojiText } = require('../../../autosecure/utils/emojis');

module.exports = {
  name: 'hideleaderboard',
  callback: async (client, interaction) => {
    const user_id = interaction.user.id;
    await interaction.deferReply({ ephemeral: true });

    const row = await queryParams(
      `SELECT showleaderboard FROM settings WHERE user_id = ?`,
      [user_id]
    );

    let current = row?.[0]?.showleaderboard;
    if (current === undefined) {
      await queryParams(
        `INSERT INTO settings (user_id, showleaderboard) VALUES (?, 1)`,
        [user_id]
      );
      current = 1;
    }

    current = Number(current);
    const newValue = current === 1 ? 0 : 1;

    await queryParams(
      `UPDATE settings SET showleaderboard = ? WHERE user_id = ?`,
      [newValue, user_id]
    );

    const statusMsg = newValue === 1
      ? 'You are now **visible** on the live leaderboard again.'
      : 'You are now **hidden** from all leaderboard categories.';

    const embed = new EmbedBuilder()
      .setColor(0xF06BCB)
      .setTitle(`${emojiText('check', client)} Leaderboard visibility updated`)
      .setDescription(statusMsg);

    await interaction.editReply({ embeds: [embed] });
    updateLeaderboardMessage(client).catch(() => {});
  }
};
