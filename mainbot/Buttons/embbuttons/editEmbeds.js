const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const getbotnumber = require("../../../db/getbotnumber");
const { emojiText, btnEmoji } = require("../../../autosecure/utils/emojis");

module.exports = {
    name: "editembeds",
    editembeds: true,
    callback: async (client, interaction) => {
        let botnumber = await getbotnumber(interaction, client, 1, "editembeds");
        const embedSelector = new StringSelectMenuBuilder()
            .setCustomId(`embeds|${botnumber}`)
            .setPlaceholder('Select the type of embed to edit!')
            .addOptions([
                {
                    label: 'Phisher Embeds',
                    description: 'Edit phisher related embeds',
                    value: 'phisher',
                    emoji: btnEmoji('globe'),
                },
                {
                    label: 'Phisher Error',
                    description: 'Edit phisher error embeds',
                    value: 'error',
                    emoji: btnEmoji('warn'),
                },
                {
                    label: 'Autosecure Embeds',
                    description: 'Edit autosecure embeds',
                    value: 'autosecure',
                    emoji: btnEmoji('shield'),
                }
            ]);

        const row = new ActionRowBuilder()
            .addComponents(embedSelector);

        return interaction.reply({
            embeds: [{
                title: `${emojiText("edit")} Nova Autosecure — Select Embed Category`,
                color: 0xF59E0B
            }],
            components: [row],
            ephemeral: true
        });
    }
}