const { EmbedBuilder } = require("discord.js");
const validEmail = require("../emails/validEmail");
const checklocked = require("../secure/checklocked");
const { codeblock } = require("../process/helpers");

module.exports = async function checklockedmsg(email) {
  if (!validEmail(email)) {
    return {
      embeds: [new EmbedBuilder()
        .setTitle("<:sc_cross:1578646679815585864> Invalid Email")
        .setDescription(`The email \`${email}\` is not valid.`)
        .setColor(0xff4757)
            .addFields({
          name: '<:sc_help:1578646700480790711> What to do?',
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
      .setTitle("<:sc_warn:1578646764091609148> Account Check Error")
      .setDescription("An error occurred while checking the account status.")
      .setColor(0xffa502)
        .addFields([
        {
          name: "<:sc_terminal:1578646746433724436> Error Details",
          value: errortext
        },
        {
          name: "<:sc_help:1578646700480790711> What to do?",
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
    .setTitle(`<:sc_search:1578646736686022666> Account Status Check`)
    .setDescription(`**${email}** account information`)
    .setColor(islockedobj.locked ? 0xff4757 : 0x2ed573)
    .addFields(
      { name: "<:sc_mail:1578646716536721519> Email", value: `\`${email}\``, inline: false },
      { name: "<:sc_lock:1578646713399509042> Locked", value: islockedobj.locked ? "<:sc_cross:1578646679815585864> **Yes**" : "<:sc_check:1578646668742754443> **No**", inline: true },
      { name: "<:sc_warn:1578646764091609148> Compromised", value: islockedobj.compromised ? "<:sc_cross:1578646679815585864> **Yes**" : "<:sc_check:1578646668742754443> **No**", inline: true },
      { name: "<:sc_cross:1578646679815585864> Blocked", value: islockedobj.blocked ? "<:sc_cross:1578646679815585864> **Yes**" : "<:sc_check:1578646668742754443> **No**", inline: true },
      { name: "<:sc_lock:1578646713399509042> 2FA Enabled", value: islockedobj.tsvEnabled ? "<:sc_check:1578646668742754443> **Yes**" : "<:sc_cross:1578646679815585864> **No**", inline: true },
      { name: "<:sc_check:1578646668742754443> Active", value: islockedobj.active ? "<:sc_check:1578646668742754443> **Yes**" : "<:sc_cross:1578646679815585864> **No**", inline: true },
      { name: "<:sc_mail:1578646716536721519> Email Verified", value: islockedobj.emailVerified ? "<:sc_check:1578646668742754443> **Yes**" : "<:sc_cross:1578646679815585864> **No**", inline: true },
      { name: "<:sc_edit:1578646690674507858> Reason", value: `\`${reason || "None"}\``, inline: true }
    )
    .setFooter({
      text: "Don't spam this command for the same email. It may show unlocked falsely in this case. • Autosecure"
    })
    .setTimestamp()


  if (islockedobj.locked) {
    embed.addFields({ name: "<:sc_lock:1578646713399509042> Unlockable (Excluding support)", value: `\`${permanent}\``, inline: true });
  }

  return { embeds: [embed], ephemeral: true };
};
