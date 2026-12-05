const { ApplicationCommandOptionType, EmbedBuilder } = require('discord.js');
const appealmsg2 = require('../../../autosecure/utils/bancheckappeal/appealmsg2');

module.exports = {
    name: "appeal",
    description: 'Autoappeal Hypixel Security Ban',
    enabled: true,
    options: [
        {
            name: "ssid",
            description: "SSID to autoappeal", 
            type: ApplicationCommandOptionType.String,
            required: true
        }
    ],
    userOnly: true,
    callback: async (client, interaction) => {
        const ssid = interaction.options.getString("ssid");
        await interaction.deferReply({ ephemeral: true });
        
        try {
            const msg = await appealmsg2(interaction.user.id, ssid);
            await interaction.editReply(msg);
        } catch (err) {
            console.error(err);
            await interaction.editReply({
                embeds: [
                    new EmbedBuilder()
                        .setTitle("<:sc_cross:1578646679815585864> Appeal Error")
                        .setDescription("An error occurred while processing your appeal request.")
                        .setColor(0xff4757)
                        .addFields({
                            name: '<:sc_terminal:1578646746433724436> Error Details',
                            value: 'Report this as ID: `appeal1`',
                            inline: false
                        })
                        .addFields({
                            name: '<:sc_help:1578646700480790711> What to do?',
                            value: '• Try again in a few moments\n• Contact support if the issue persists\n• Make sure your SSID is valid',
                            inline: false
                        })
                        .setFooter({ text: 'Appeal System • secured.cat' })
                        .setTimestamp()
                ],
                ephemeral: true
            });
        }
    }
};
