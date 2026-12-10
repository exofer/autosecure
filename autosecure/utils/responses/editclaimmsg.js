const { EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require("discord.js");
const { queryParams } = require("../../../db/database");
const { emojiText, btnEmoji } = require("../emojis");

module.exports = async function editclaimmsg(botnumber, ownerid, obj = {}) {
    const check = await queryParams(`SELECT * FROM autosecure WHERE user_id = ? AND botnumber = ?`, [ownerid, botnumber]);
    const settings = check[0];
    let ex = {};
    try { ex = settings?.extra_settings ? JSON.parse(settings.extra_settings) : {}; } catch (_) {}

    const users = await queryParams(`SELECT * FROM users WHERE user_id = ? AND botnumber = ?`, [ownerid, botnumber]);
    const userCount = users.filter(u => u.child !== null && u.child !== "").length;

    const embed = new EmbedBuilder()
        .setTitle(`${emojiText("user")} secured.cat — Claim Config`)
        .setColor(0xF06BCB)
        .addFields(
            { name: "Claiming", value: settings.claiming ? `${emojiText("check")} Yes` : `${emojiText("cross")} No`, inline: true },
            { name: "Ping", value: settings.ping, inline: true },
            { name: "Server ID", value: settings.server_id ? `${settings.server_id}` : "Not set", inline: true },
            { name: "Users channel", value: settings.users_channel ? `<#${settings.users_channel.split("|")[0]}>` : "Not set", inline: true },
            { name: "Notification Channel", value: settings.notification_channel ? `<#${settings.notification_channel.split("|")[0]}>` : "Not set", inline: true },
            { name: "Amount of Users", value: `${userCount}`, inline: true },
            { name: "Claim Mode", value: `\`${ex.claim_mode || "full"}\``, inline: true },
            { name: "Claim Limit", value: `\`${Number(ex.claim_limit) > 0 ? ex.claim_limit : "Unlimited"}\``, inline: true },
            { name: "Block Minecon", value: ex.block_minecon_capes ? `${emojiText("check")} Yes` : `${emojiText("cross")} No`, inline: true },
            { name: "Block High Value", value: ex.block_high_value ? `${emojiText("check")} Yes` : `${emojiText("cross")} No`, inline: true }
        )
        .setFooter({ text: "secured.cat • Bot Manager" })
        .setTimestamp();

    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`enableclaiming|${botnumber}|${ownerid}`)
            .setLabel("Claiming")
            .setStyle(ButtonStyle.Success)
            .setEmoji(btnEmoji("check")),
        new ButtonBuilder()
            .setCustomId(`changeping|${botnumber}|${ownerid}`)
            .setLabel(`Change Ping`)
            .setStyle(ButtonStyle.Success)
            .setEmoji(btnEmoji("bell")),
        new ButtonBuilder()
            .setCustomId(`manageusers|${botnumber}|${ownerid}`)
            .setLabel("Claim Users")
            .setStyle(ButtonStyle.Primary)
            .setEmoji(btnEmoji("user"))
    );

    const buttons2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`toggleextra|claim|claim_mode|${botnumber}|${ownerid}`)
            .setLabel(`Mode: ${ex.claim_mode === 'ssid' ? 'SSID' : 'Full'}`)
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`toggleextra|claim|block_minecon_capes|${botnumber}|${ownerid}`)
            .setLabel(`Block Minecon: ${ex.block_minecon_capes ? 'On' : 'Off'}`)
            .setStyle(ex.block_minecon_capes ? ButtonStyle.Danger : ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`toggleextra|claim|block_high_value|${botnumber}|${ownerid}`)
            .setLabel(`Block High Value: ${ex.block_high_value ? 'On' : 'Off'}`)
            .setStyle(ex.block_high_value ? ButtonStyle.Danger : ButtonStyle.Secondary)
    );

    return { embeds: [embed], components: [buttons, buttons2], ephemeral: true };
}
