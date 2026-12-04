const { ApplicationCommandOptionType, EmbedBuilder } = require('discord.js');
const { queryParams } = require('../../../db/database');

module.exports = {
  name: 'link',
  description: 'Link your Discord account to your secured.cat web dashboard using a link code',
  enabled: true,
  options: [
    {
      name: 'code',
      description: 'The link code generated on the secured.cat dashboard (e.g. SC-A1B2C3)',
      type: ApplicationCommandOptionType.String,
      required: true
    }
  ],
  userOnly: true,
  callback: async (client, interaction) => {
    await interaction.deferReply({ ephemeral: true });

    try {
      const rawCode = interaction.options.getString('code') || '';
      const code = rawCode.trim().toUpperCase();

      if (!code) {
        return interaction.editReply({ content: 'Please provide a valid link code.' });
      }

      const rows = await queryParams(
        'SELECT id, code, user_id, expires_at FROM discord_link_codes WHERE UPPER(code) = ?',
        [code]
      );
      const linkRow = rows && rows[0];

      if (!linkRow) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xF06BCB)
              .setTitle('Invalid Link Code')
              .setDescription('That code was not found or has already been used. Generate a fresh code in **Settings -> Account** on secured.cat.')
          ]
        });
      }

      if (linkRow.expires_at && Date.now() > Number(linkRow.expires_at)) {
        await queryParams('DELETE FROM discord_link_codes WHERE id = ?', [linkRow.id]);
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xF06BCB)
              .setTitle('Link Code Expired')
              .setDescription('That code has expired. Generate a new code in **Settings -> Account** on secured.cat.')
          ]
        });
      }

      const discordId = interaction.user.id;
      const discordUsername = interaction.user.username;
      const discordAvatar = interaction.user.avatar || null;

      const conflict = await queryParams(
        'SELECT id, username FROM dashboard_users WHERE discord_id = ? AND id != ?',
        [discordId, linkRow.user_id]
      );

      if (conflict && conflict.length > 0) {
        return interaction.editReply({
          embeds: [
            new EmbedBuilder()
              .setColor(0xEF4444)
              .setTitle('Already Linked')
              .setDescription(`Your Discord account is already linked to dashboard user **${conflict[0].username}**. Unlink it first if you want to switch.`)
          ]
        });
      }

      await queryParams(
        'UPDATE dashboard_users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?',
        [discordId, discordUsername, discordAvatar, linkRow.user_id]
      );
      await queryParams('DELETE FROM discord_link_codes WHERE id = ?', [linkRow.id]);

      const linkedUsers = await queryParams('SELECT username FROM dashboard_users WHERE id = ?', [linkRow.user_id]);
      const webUsername = linkedUsers?.[0]?.username || 'your dashboard account';

      await interaction.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xF06BCB)
            .setTitle('Discord Linked Successfully')
            .setDescription(`Your Discord account (**${discordUsername}**) is now linked to **${webUsername}** on **secured.cat**.\n\nRefresh your dashboard to sync your secured accounts, licences, and bots.`)
        ]
      });
    } catch (error) {
      console.error('Error in /link command:', error);
      await interaction.editReply({
        content: 'Failed to link Discord account. Please try again.'
      });
    }
  }
};
