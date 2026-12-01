const { EmbedBuilder } = require("discord.js");
const validEmail = require("../emails/validEmail");
const checklocked = require("../secure/checklocked");
const { codeblock } = require("../process/helpers");

module.exports = async function checklockedmsg(email) {
  if (!validEmail(email)) {
    return {
      embeds: [new EmbedBuilder()
        .setTitle("<:nova_cross:1577318953460437179> Invalid Email")
        .setDescription(`The email \`${email}\` is not valid.`)
        .setColor(0xff4757)
        .setThumbnail('https://cdn.pfps.gg/pfps/59339-erwan-meunier.gif')
        .addFields({
          name: '<:nova_help:1577326677447409676> What to do?',
          value: '• Make sure the email format is correct\n• Check for typos in the email address\n• Use a valid email format (e.g., user@example.com)',
          inline: false
        })
        .setFooter({ text: 'Account Checker • Autosecure' })
        .setTimestamp()],
      ephemeral: true,
    };
  }

  let islockedobj = await checklocked(email);

  if (islockedobj.locked === "error") {
    let errortext = codeblock(islockedobj.reason || "Unknown error");
    const errorEmbed = new EmbedBuilder()
      .setTitle("<:nova_warn:1577329664878448740> Account Check Error")
      .setDescription("An error occurred while checking the account status.")
      .setColor(0xffa502)
      .setThumbnail('https://cdn.pfps.gg/pfps/59339-erwan-meunier.gif')
      .addFields([
        {
          name: "<:nova_terminal:1577326680245014609> Error Details",
          value: errortext
        },
        {
          name: "<:nova_help:1577326677447409676> What to do?",
          value: "Please report this if the error above seems incorrect.",
          inline: false
        }
      ])
      .setFooter({ text: 'Account Checker • Autosecure' })
      .setTimestamp();
    return { embeds: [errorEmbed], ephemeral: true };
  }

  let reason = null;
  let permanent = "Unknown";

  if (islockedobj.reason) {
    if (islockedobj.reason.toLowerCase() === "override") {
      reason = "Phone locked (likely)";
      permanent = "Maybe";
    } else {
      reason = islockedobj.reason;
      permanent = "No";
    }
  }

  const embed = new EmbedBuilder()
    .setTitle(`<:nova_search:1577318945797574758> Account Status Check`)
    .setDescription(`**${email}** account information`)
    .setColor(islockedobj.locked ? 0xff4757 : 0x2ed573)
    .setThumbnail('https://cdn.pfps.gg/pfps/59339-erwan-meunier.gif')
    .addFields(
      { name: "<:nova_mail:1577318916999356496> Email", value: `\`${email}\``, inline: false },
      { name: "<:nova_lock:1577326574062010458> Locked", value: islockedobj.locked ? "<:nova_cross:1577318953460437179> **Yes**" : "<:nova_check:1577318951170609255> **No**", inline: true },
      { name: "<:nova_warn:1577329664878448740> Compromised", value: islockedobj.compromised ? "<:nova_cross:1577318953460437179> **Yes**" : "<:nova_check:1577318951170609255> **No**", inline: true },
      { name: "<:nova_cross:1577318953460437179> Blocked", value: islockedobj.blocked ? "<:nova_cross:1577318953460437179> **Yes**" : "<:nova_check:1577318951170609255> **No**", inline: true },
      { name: "<:nova_lock:1577326574062010458> 2FA Enabled", value: islockedobj.tsvEnabled ? "<:nova_check:1577318951170609255> **Yes**" : "<:nova_cross:1577318953460437179> **No**", inline: true },
      { name: "<:nova_check:1577318951170609255> Active", value: islockedobj.active ? "<:nova_check:1577318951170609255> **Yes**" : "<:nova_cross:1577318953460437179> **No**", inline: true },
      { name: "<:nova_mail:1577318916999356496> Email Verified", value: islockedobj.emailVerified ? "<:nova_check:1577318951170609255> **Yes**" : "<:nova_cross:1577318953460437179> **No**", inline: true },
      { name: "<:nova_edit:1577326674838556842> Reason", value: `\`${reason || "None"}\``, inline: true }
    )
    .setFooter({
      text: "Don't spam this command for the same email. It may show unlocked falsely in this case. • Autosecure"
    })
    .setTimestamp()


  if (islockedobj.locked) {
    embed.addFields({ name: "<:nova_lock:1577326574062010458> Unlockable (Excluding support)", value: `\`${permanent}\``, inline: true });
  }

  return { embeds: [embed], ephemeral: true };
};
