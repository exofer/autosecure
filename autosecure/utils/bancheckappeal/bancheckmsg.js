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
          .setTitle('<:sc_cross:1578646679815585864> Invalid Input')
          .setDescription('Please provide a valid SSID (minimum 8 characters).')
          .setFooter({ text: 'Ban Checker • Autosecure' })
          .setTimestamp()
      ],
      components: []
    };
  }

  const result = await bancheck(ssid);
  const username = result.username || 'Unknown Account';

  const embed = new EmbedBuilder()
    .setTitle(`<:sc_search:1578646736686022666> Ban Status Check`)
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
         .setTitle('<:sc_cross:1578646679815585864> Invalid SSID')
         .setDescription('The provided SSID is invalid or has expired.')
         .addFields({
           name: '<:sc_help:1578646700480790711> What to do?',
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
         .setTitle('<:sc_warn:1578646764091609148> Check Failed')
         .setDescription(`Unable to check ban status: \`${result.banReason || "Unknown error"}\``)
         .addFields({
           name: '<:sc_refresh:1578646733364265040> Try Again',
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
         .setTitle('<:sc_cross:1578646679815585864> Account Banned')
         .setDescription(`**${username}** is currently banned on Hypixel`)
         .addFields(
           {
             name: '<:sc_user:1578646756575543397> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:sc_terminal:1578646746433724436> Status',
             value: '<:sc_cross:1578646679815585864> **Banned**',
             inline: true
           },
           {
             name: '<:sc_edit:1578646690674507858> Reason',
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
        name: '<:sc_clock:1578646672106323992> Unban Time',
        value: result.unbanTime === 'never' ? '<:sc_lock:1578646713399509042> **Permanent**' : `<t:${Math.floor(result.unbanTime)}:R>`,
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
        .setEmoji({ id: "1578646690674507858", name: "sc_edit" });

      components = [new ActionRowBuilder().addComponents(appealButton)];
    }
  } else if (result.ban === false) {
    embed.setColor(0x2ed573)
         .setTitle('<:sc_check:1578646668742754443> Account Clean')
         .setDescription(`**${username}** is not banned on Hypixel`)
         .addFields(
           {
             name: '<:sc_user:1578646756575543397> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:sc_terminal:1578646746433724436> Status',
             value: '<:sc_check:1578646668742754443> **Unbanned**',
             inline: true
           },
           {
             name: '<:sc_sword:1578646742801318000> Access',
             value: 'This account can be used on Hypixel',
             inline: true
           }
         );
  } else {
    embed.setColor(0x747d8c)
         .setTitle('<:sc_help:1578646700480790711> Status Unknown')
         .setDescription(`Unable to determine the ban status for **${username}**`)
         .addFields(
           {
             name: '<:sc_user:1578646756575543397> Username',
             value: `\`${username}\``,
             inline: true
           },
           {
             name: '<:sc_terminal:1578646746433724436> Status',
             value: '<:sc_warn:1578646764091609148> **Unknown**',
             inline: true
           },
           {
             name: '<:sc_help:1578646700480790711> Suggestion',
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
