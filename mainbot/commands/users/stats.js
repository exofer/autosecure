
const { ApplicationCommandOptionType, EmbedBuilder } = require("discord.js");
const listProfile = require("../../../autosecure/utils/hypixelapi/listProfile");
const getUUID = require("../../../autosecure/utils/hypixelapi/getUUID");

module.exports = {
    name: "stats",
    description: "Look up Hypixel SkyBlock, Bedwars, Skywars, and Duels stats for a player",
    options: [
        {
            name: "username",
            description: "Minecraft username",
            type: ApplicationCommandOptionType.String,
            required: true
        },
        {
            name: "mode",
            description: "Initial stats tab to display",
            type: ApplicationCommandOptionType.String,
            required: false,
            choices: [
                { name: "SkyBlock", value: "skyblock" },
                { name: "Bedwars", value: "bedwars" },
                { name: "Skywars", value: "skywars" },
                { name: "Duels", value: "duels" }
            ]
        }
    ],
    userOnly: true,
    callback: async (client, interaction) => {
        const username = interaction.options.getString("username").trim();
        const mode = interaction.options.getString("mode") || "skyblock";
        await interaction.deferReply({ ephemeral: true });

        const uuid = await getUUID(username);
        if (!uuid) {
            return interaction.editReply({
                embeds: [
                    new EmbedBuilder()
                        .setColor(0xef4444)
                        .setTitle("Player Not Found")
                        .setDescription(`Could not find a Minecraft account named \`${username}\`.`)
                ]
            });
        }

        return interaction.editReply(await listProfile(username, { sensored: false, list: mode, ping: "", lookup: true }));
    }
};
