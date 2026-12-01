const listProfile = require("../../../autosecure/utils/hypixelapi/listProfile");

module.exports = {
    name: "refreshstats",
    callback: async (client, interaction) => {
        const [, username, sensoredFlag, listMode] = interaction.customId.split("|");
        const sensored = sensoredFlag !== "0";
        await interaction.deferUpdate();
        const refreshed = await listProfile(username, {
            sensored,
            list: listMode || "skyblock",
            ping: "",
            forceRefresh: true,
        });
        return interaction.editReply(refreshed);
    },
};
