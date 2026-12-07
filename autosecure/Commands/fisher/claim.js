const { ApplicationCommandOptionType } = require("discord.js");
const { 
  handleAutosecureHit,
  handleBotOwnerClaim,
  handleFullAccount,
  handleSSIDOnly,
  handleSplitClaim
} = require("../../utils/bot/claimutils");

module.exports = {
  name: "claim",
  description: "Claim a hit using its Minecraft username",
  options: [
    {
      name: "username",
      description: "The Minecraft username (IGN) to claim",
      type: ApplicationCommandOptionType.String,
      required: true
    }
  ],
  callback: async (client, interaction) => {
    try {
      const name = interaction.options.getString("username");
      let settings = await client.queryParams(`SELECT * FROM autosecure WHERE user_id=?`, [client.username]);
      if (settings.length === 0) {
        console.log(`Server not configured for ${client.user.tag}`);
        return interaction.reply({ content: `This server isn't setup properly!`, ephemeral: true });
      }
      settings = settings[0];

      const isBotOwner = interaction.user.id === client.username;
      const hasAllRole = Boolean(interaction.member?.roles?.cache?.some(r => r.name.toLowerCase() === "all"));
      const hasClaimRole = Boolean(
        (settings.claim_role && interaction.member?.roles?.cache?.has(String(settings.claim_role))) ||
        interaction.member?.roles?.cache?.some(r => r.name.toLowerCase() === "claim")
      );
      let user = null;

      if (!isBotOwner && !hasAllRole) {
        user = await client.queryParams(`SELECT * FROM users WHERE user_id=? AND child=?`, [client.username, interaction.user.id]);

        if (user.length === 0) {
          if (!hasClaimRole) {
            console.log(`Unauthorized claim attempt by ${interaction.user.tag}`);
            return interaction.reply({ content: `You're not a user of this bot!`, ephemeral: true });
          }
          user = { claiming: 1, split: 0, rest: 0 };
        } else {
          user = user[0];
          if (user.claiming === -1 && !hasClaimRole) {
            console.log(`User ${interaction.user.tag} tried claiming without permission`);
            return interaction.reply({ content: `You don't have access to claim hits!`, ephemeral: true });
          }
        }
      }

      if (settings.claiming === 0) {
        console.log(`Claiming disabled attempt by ${interaction.user.tag}`);
        return interaction.reply({ content: `Claiming is currently disabled!`, ephemeral: true });
      }

      let channelId, guildId = null;
      if (settings.logs_channel) {
        [channelId, guildId] = settings.logs_channel.split("|");
      } else {
        console.log(`No logs channel for ${client.user.tag}`);
        return interaction.reply({
          content: `Add a logs channel first!\nYour admins can do that using the command **/set**`,
          ephemeral: true
        });
      }

      if (!name) {
        return interaction.reply({ content: `You need to provide a username to claim!`, ephemeral: true });
      }

      const hitData = await client.queryParams("SELECT * FROM unclaimed WHERE user_id = ? AND username = ?", [client.username, name]);
      if (!hitData || hitData.length === 0) {
        console.log(`Hit not found for ${name}`);
        return interaction.reply({ content: `Couldn't find your hit!`, ephemeral: true });
      }
      const hit = JSON.parse(hitData[0].data);

      try {
        if (hit.embeds) {
          await handleAutosecureHit(client, interaction, hit, guildId, channelId, name, isBotOwner);
          await client.queryParams("DELETE FROM unclaimed WHERE user_id = ? AND username = ?", [client.username, name]);
        } else {
          const { acc, uid, mcname } = hit;

          if (isBotOwner || hasAllRole) {
            await handleBotOwnerClaim(client, interaction, acc, uid, guildId, channelId, name);
          } else if (user?.split > 1) {
            await handleSplitClaim(client, interaction, acc, uid, guildId, channelId, name, user);
          } else if (user?.claiming === 1) {
            await handleFullAccount(client, interaction, acc, uid, guildId, channelId, name, user);
          } else {
            await handleSSIDOnly(client, interaction, acc, guildId, channelId, name, user);
          }

          await client.queryParams("DELETE FROM unclaimed WHERE user_id = ? AND username = ?", [client.username, mcname]);
          await client.queryParams("DELETE FROM unclaimed WHERE user_id = ? AND username = ?", [client.username, acc.oldName]);
        }
      } catch (error) {
        console.log('Claim processing error:', error);
        return interaction.reply({
          content: `Error processing claim`,
          ephemeral: true
        });
      }
    } catch (error) {
      console.log('MAIN CLAIM ERROR:', error);
      return interaction.reply({
        content: `An error occurred`,
        ephemeral: true
      });
    }
  }
};