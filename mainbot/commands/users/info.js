const { EmbedBuilder } = require("discord.js");
const shorten = require("../../../autosecure/utils/utils/shorten");
const { queryParams } = require("../../../db/database");
const { emojiText } = require("../../../autosecure/utils/emojis");
const { SC_LOGO_URL, getLogoAttachment } = require("../../../autosecure/utils/logoHelper");

module.exports = {
    name: "info",
    description: "See secured.cat live statistics",
    callback: async (client, interaction) => {
        try {
            await interaction.deferReply({ ephemeral: true });

            const [accountsSecured, totalUsers, networthResult, securedAmountResult] = await Promise.all([
                queryParams("SELECT COUNT(*) as count FROM accounts", []),
                queryParams("SELECT COUNT(*) as count FROM usedLicenses", []),
                queryParams("SELECT COALESCE(SUM(networth), 0) as totalNetworth FROM leaderboard", []),
                queryParams("SELECT COALESCE(SUM(amount), 0) as securedAmount FROM leaderboard", [])
            ]);

            const totalAccounts = Number(accountsSecured[0]?.count || 0).toLocaleString();
            const userCount = Number(totalUsers[0]?.count || 0).toLocaleString();
            const totalNetworth = shorten(networthResult[0]?.totalNetworth || 0);
            const securedXAmount = shorten(securedAmountResult[0]?.securedAmount || 0);

            const start = new Date(Date.UTC(2026, 10, 28)); // 28 November 2026
            const today = new Date();
            const diffDays = Math.max(1, Math.floor(Math.abs(today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
            const startUnix = Math.floor(start.getTime() / 1000);
            const nowUnix = Math.floor(today.getTime() / 1000);

            const embed = new EmbedBuilder()
                .setTitle(`${emojiText("shield")} secured.cat — Live Statistics`)
                .setThumbnail(SC_LOGO_URL)
                .setColor(0xF06BCB)
                .setDescription(`Real-time platform metrics across **secured.cat** bots and web vault.`)
                .addFields(
                    {
                        name: `${emojiText("check")} Accounts Secured`,
                        value: `\`${securedXAmount}\` (${totalAccounts} vaulted)`,
                        inline: true
                    },
                    {
                        name: `${emojiText("user")} Total Users`,
                        value: `\`${userCount}\``,
                        inline: true
                    },
                    {
                        name: `${emojiText("wallet")} Total Networth`,
                        value: `\`${totalNetworth}\``,
                        inline: true
                    },
                    {
                        name: `${emojiText("clock")} Running Since`,
                        value: `<t:${startUnix}:D> (\`${diffDays}d\`)`,
                        inline: true
                    },
                    {
                        name: `${emojiText("globe")} Current Date`,
                        value: `<t:${nowUnix}:D>`,
                        inline: true
                    },
                    {
                        name: `${emojiText("terminal")} Ping`,
                        value: `\`${Math.max(0, Math.round(client.ws?.ping || 0))} ms\``,
                        inline: true
                    }
                )
                .setFooter({ text: "secured.cat • Automated Security Suite", iconURL: SC_LOGO_URL })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed], files: [getLogoAttachment()] });
        } catch (error) {
            console.error("Error in info command:", error);
            if (interaction.deferred || interaction.replied) {
                await interaction.editReply({ content: "Error occurred", ephemeral: true });
            } else {
                await interaction.reply({ content: "An error occurred, contact an admin.", ephemeral: true });
            }
        }
    }
};