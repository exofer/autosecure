const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require('discord.js');
const { btnEmoji, emojiText } = require('../emojis');

async function failedembed(acc, uid) {
    let failed = false;
    let reason = "Unknown";

    if (acc.secEmail === "unauthed") {
        failed = true;
        reason = "unauthed";
    }

    if (acc.secEmail === "Locked!") {
        failed = true;
        reason = "locked (maybe phone)";
    }

    if (acc.secEmail === "Microsoft services are down!") {
        failed = true;
        reason = "down";
    }

    if (!failed) {
        return {
            failed: false,
            msg: null
        };
    }

    const invalidEmails = ["Microsoft services are down!", "Locked!", "unauthed"];
    const hasemail = acc.email && !invalidEmails.includes(acc.email) ? acc.email : "Unknown";

    const embed = new EmbedBuilder()
        .setTitle(`${emojiText("warn")} Nova Autosecure — Account Alert`)
        .setDescription("Something went wrong while securing this account. Use **Status** below to check progress.")
        .addFields(
            { name: "Email", value: `\`\`\`${hasemail}\`\`\`` },
            { name: "UID", value: `\`\`\`${uid}\`\`\`` },
            { name: "Error", value: `\`\`\`${reason}\`\`\`` }
        )
        .setColor(0xF59E0B)
        .setTimestamp();

    const components = [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`status|${uid}`)
                .setLabel('Status')
                .setEmoji(btnEmoji('clock'))
                .setStyle(ButtonStyle.Primary)
        )
    ];

    return {
        failed: true,
        failedmsg: {
            embeds: [embed],
            components,
            ephemeral: true
        }
    };
}

module.exports = { failedembed };
