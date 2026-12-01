const { EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require('discord.js');
const { bancheck } = require('./bancheck');
const { queryParams } = require('../../../db/database');
const generate = require('../generate');

module.exports = async function bancheckmsg(ssid) {
  if (!ssid || ssid.length < 8) {
    return {
      embeds: [
        new EmbedBuilder()
          .setColor(0xff4757)
          .setTitle('<:nova_cross:1577318953460437179> Invalid Input')
          .setDescription('Please provide a valid SSID (minimum 8 characters).')
          .setThumbnail('https://cdn.pfps.gg/pfps/59339-erwan-meunier.gif')
          .setFooter({ text: 'Ban Checker • Autosecure' })
          .setTimestamp()
      ],
      components: []
    };
  }

  const result = await bancheck(ssid);
  const username = result.username || 'Unknown Account';

  const embed = new EmbedBuilder()
    .setTitle(`<:nova_search:1577318945797574758> Ban Status Check`)
    .setColor(0x2f3542)
    .setFooter({ text: `Checked for ${username} • Autosecure` })
    .setTimestamp();

  // Only set thumbnail if username is a valid MC name (no spaces, not fallback)
  if (username && username !== 'Unknown Account' && !/\s/.test(username)) {
    embed.setThumbnail(`https://visage.surgeplay.com/bust/${encodeURIComponent(username)}.png?y=-40`);
  }

  let components = [];

  if (result.banReason === 'invalid_token') {
    embed.setColor(0xff4757)
         .setTitle('<:nova_cross:1577318953460437179> Invalid SSID')
         .setDescription('The provided SSID is invalid or has expired.')
         .addFields({
           name: '<:nova_help:1577326677447409676> What to do?',
           value: '• Make sure the SSID is correct\n• Check if the SSID is still valid\n• Try generating a new SSID',
           inline: false
         });
    return {
      embeds: [embed],
      components
    };
  }

  if (typeof result.ban === 'string' && result.ban.startsWith("Couldn't check ban:")) {
    embed.setColor(0xffa502)
         .setTitle('<:nova_warn:1577329664878448740> Check Failed')
         .setDescription(`Unable to check ban status: \`${result.banReason || "Unknown error"}\``)
         .addFields({
           name: '<:nova_refresh:1577318925027512321> Try Again',
           value: 'The server might be temporarily unavailable. Please try again in a few moments.',
           inline: false
         });
    return {
      embeds: [embed],
      components
    };
  }

  if (result.ban === true) {
    embed.setColor(0xff4757)
         .setTitle('<:nova_cross:1577318953460437179> Account Banned')
         .setDescription(`**${username}** is currently banned on Hypixel`)
         .addFields(
           {
             name: '<:nova_user:1577329670527914096> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:nova_terminal:1577326680245014609> Status',
             value: '<:nova_cross:1577318953460437179> **Banned**',
             inline: true
           },
           {
             name: '<:nova_edit:1577326674838556842> Reason',
             value: `\`${result.banReason || "Unknown"}\``,
             inline: true
           }
         );

    if (result.banId) {
      embed.addFields({
        name: '🆔 Ban ID',
        value: `\`${result.banId.toUpperCase()}\``,
        inline: true
      });
    }

    if (result.unbanTime) {
      embed.addFields({
        name: '<:nova_clock:1577326571398897684> Unban Time',
        value: result.unbanTime === 'never' ? '<:nova_lock:1577326574062010458> **Permanent**' : `<t:${Math.floor(result.unbanTime)}:R>`,
        inline: true
      });
    }

    embed.addFields({
      name: 'ℹ️ Additional Info',
      value: 'This account cannot be used on Hypixel until the ban is lifted.',
      inline: false
    });

    // Add appeal button for permanent bans
    if (result.unbanTime === 'never') {
      const id = generate(32);
      await queryParams(
        `INSERT INTO actions (id,action) VALUES (?,?)`,
        [id, `appeal|${ssid}`]
      );

      const appealButton = new ButtonBuilder()
        .setCustomId(`appeal|${id}`)
        .setLabel('Appeal Ban')
        .setStyle(ButtonStyle.Danger)
        .setEmoji({ id: "1577326674838556842", name: "nova_edit" });

      components = [new ActionRowBuilder().addComponents(appealButton)];
    }
  } else if (result.ban === false) {
    embed.setColor(0x2ed573)
         .setTitle('<:nova_check:1577318951170609255> Account Clean')
         .setDescription(`**${username}** is not banned on Hypixel`)
         .addFields(
           {
             name: '<:nova_user:1577329670527914096> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:nova_terminal:1577326680245014609> Status',
             value: '<:nova_check:1577318951170609255> **Unbanned**',
             inline: true
           },
           {
             name: '<:nova_sword:1577326606173741211> Access',
             value: 'This account can be used on Hypixel',
             inline: true
           }
         );
  } else {
    embed.setColor(0x747d8c)
         .setTitle('<:nova_help:1577326677447409676> Status Unknown')
         .setDescription(`Unable to determine the ban status for **${username}**`)
         .addFields(
           {
             name: '<:nova_user:1577329670527914096> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:nova_terminal:1577326680245014609> Status',
             value: '<:nova_warn:1577329664878448740> **Unknown**',
             inline: true
           },
           {
             name: '<:nova_help:1577326677447409676> Suggestion',
             value: 'Try checking again later or verify the SSID is correct',
             inline: false
           }
         );
  }

  return {
    embeds: [embed],
    components
  };
};
