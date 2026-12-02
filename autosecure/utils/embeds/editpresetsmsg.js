const { btnEmoji, emojiText } = require("../emojis");
const { queryParams } = require("../../../db/database")
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js")

module.exports = async function editpresetsmsg(botnumber, userid, page) {
    const itemsPerPage = 10

    const allPresets = await queryParams(
        `SELECT * FROM presets WHERE user_id = ? AND botnumber = ? ORDER BY time ASC`,
        [userid, botnumber]
    )

    const totalCount = allPresets.length
    const maxPage = Math.max(1, Math.ceil(totalCount / itemsPerPage))

    page = Math.max(1, parseInt(page) || 1)  
    page = Math.min(page, maxPage)           

    const startIndex = (page - 1) * itemsPerPage
    const presets = allPresets.slice(startIndex, startIndex + itemsPerPage)

    let embed = {
        title: `${emojiText("key")} Nova Autosecure — Presets`,
        color: 0xF59E0B,
        footer: { text: `Nova Autosecure • Page ${page}/${maxPage}` },
        description: presets.length
            ? presets.map((p, i) => `${startIndex + i + 1} | ${p.name}`).join("\n")
            : "Nothing found for this page"
    }

    const buttons1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`createpreset1|${userid}|${botnumber}`)
            .setLabel("Create")
            .setEmoji(btnEmoji("plus"))
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`editpreset1|${userid}|${botnumber}|${page}`)
            .setLabel("Edit")
            .setEmoji(btnEmoji("edit"))
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`deletepreset1|${userid}|${botnumber}|${page}`)
            .setLabel("Delete")
            .setEmoji(btnEmoji("cross"))
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
        .setCustomId(`presetex|${userid}|${botnumber}|${page}`)
        .setLabel("Show example")
        .setEmoji(btnEmoji("search"))
        .setStyle(ButtonStyle.Secondary)
    )

    const buttons2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`movepresets|${userid}|${botnumber}|1|fastbackward`)
            .setEmoji(btnEmoji("first"))
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === 1),
        new ButtonBuilder()
            .setCustomId(`movepresets|${userid}|${botnumber}|${page - 1}|backward`)
            .setEmoji(btnEmoji("prev"))
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === 1),
        new ButtonBuilder()
            .setCustomId(`currentpresets|${userid}|${botnumber}`)
            .setLabel(`${page}/${maxPage}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
        new ButtonBuilder()
            .setCustomId(`movepresets|${userid}|${botnumber}|${page + 1}|forward`)
            .setEmoji(btnEmoji("next"))
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === maxPage),
        new ButtonBuilder()
            .setCustomId(`movepresets|${userid}|${botnumber}|${maxPage}|fastforward`)
            .setEmoji(btnEmoji("last"))
            .setStyle(ButtonStyle.Primary)
            .setDisabled(page === maxPage)
    )

    return {
        content: '',
        embeds: [embed],
        components: [buttons2, buttons1],
        ephemeral: true
    }
}