const { EmbedBuilder, AttachmentBuilder } = require("discord.js");
const config = require("../../../config.json");
const { queryParams } = require("../../../db/database");
const { saveFullConfig } = require("../bot/configutils");
const { codeblock } = require("../process/helpers");
const { emojiText } = require("../emojis");

let neededclient;

async function resolveLogChannelId() {
    try {
        const rows = await queryParams(`SELECT value FROM botsettings WHERE key = ?`, ["main_log_channel"]);
        if (rows && rows.length > 0 && rows[0].value) {
            return rows[0].value.trim();
        }
    } catch {}
    return (config.log || "").trim();
}

async function autosecurelogs(client, reason, user, seconduser, botid, blacklistreason, generatetext, botamount) {
    if (!client) {
        client = neededclient;
    }

    if (!client) return;

    const timeout = 30000;
    const start = Date.now();
    while (!client.readyAt) {
        if (Date.now() - start > timeout) {
            console.log(`Client is not ready after 30s`);
            return;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    const logChannelId = await resolveLogChannelId();
    if (!logChannelId) return;

    const logChannel =
        client.channels.cache.get(logChannelId) ||
        await client.channels.fetch(logChannelId).catch(() => null);

    if (!logChannel) {
        console.error(`Log channel with ID ${logChannelId} not found.`);
        return;
    }

    let embed;
    const color = 0xF59E0B;

    if (reason === "config") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("download")} Config Backup Generated`)
            .setDescription(`Generated config backup for expired user: <@${user}> (\`${user}\`)`)
            .setColor(color)
            .setFooter({ text: "Nova Autosecure • System Logs" })
            .setTimestamp();

        try {
            const fullCfg = await saveFullConfig(user);
            const buffer = Buffer.from(JSON.stringify(fullCfg, null, 2));
            const attachment = new AttachmentBuilder(buffer, { name: `full_config_${user}.json` });

            const message = await logChannel.send({
                embeds: [embed],
                files: [attachment]
            });

            try {
                await message.pin();
            } catch (pinError) {
                console.error(`Failed to pin config backup message for user ${user}:`, pinError);
            }
        } catch (error) {
            console.error(`Failed to generate or send config backup for user ${user}:`, error);
            const errorEmbed = new EmbedBuilder()
                .setTitle(`${emojiText("warn")} Config Backup Failed`)
                .setDescription(`Failed to generate backup for <@${user}>`)
                .setColor(0xFF0000)
                .setFooter({ text: "Nova Autosecure • System Logs" })
                .setTimestamp();
            await logChannel.send({ embeds: [errorEmbed] });
        }
        return;
    }

    if (reason === "transfer") {
        if (botid === "failed") {
            embed = new EmbedBuilder()
                .setTitle(`${emojiText("warn")} License Transfer Failed`)
                .setDescription(`<@${user}> (\`${user}\`) → <@${seconduser}> (\`${seconduser}\`)`);
        } else {
            embed = new EmbedBuilder()
                .setTitle(`${emojiText("refresh")} License Transferred`)
                .setDescription(`<@${user}> (\`${user}\`) → <@${seconduser}> (\`${seconduser}\`)`)
                .addFields(
                    { name: "Old Key", value: codeblock(botid), inline: true },
                    { name: "New Key", value: codeblock(blacklistreason), inline: true }
                );
        }
    } else if (reason === "start") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("check")} Bot Started`)
            .setDescription(`<@${user}> (\`${user}\`) started a bot instance.`)
            .addFields({ name: "Bot ID", value: `\`${botid}\``, inline: true });
    } else if (reason === "stop") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("cross")} Bot Stopped`)
            .setDescription(`<@${user}> (\`${user}\`) stopped a bot instance.`)
            .addFields({ name: "Bot ID", value: `\`${botid}\``, inline: true });
    } else if (reason === "bot_restart") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("refresh")} Bot Restarted`)
            .setDescription(`<@${user}> (\`${user}\`) restarted **${botamount || 1}** offline bot(s).`);
    } else if (reason === "guide") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("help")} Guide Opened`)
            .setDescription(`<@${user}> (\`${user}\`) opened the setup guide.`);
    } else if (reason === "blacklist") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("lock")} User Blacklisted`)
            .setDescription(`<@${user}> (\`${user}\`) was blacklisted by <@${seconduser}> (\`${seconduser}\`).`)
            .addFields({ name: "Reason", value: `${blacklistreason || "No reason provided"}` });
    } else if (reason === "remove") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("cross")} Access Removed`)
            .setDescription(`<@${user}> (\`${user}\`) had access removed by <@${seconduser}> (\`${seconduser}\`).`)
            .addFields({ name: "Reason", value: `${blacklistreason || "No reason provided"}` });
    } else if (reason === "generatelicenses") {
        const [amount, duration] = String(generatetext || "1|30").split("|");
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("key")} License Keys Generated`)
            .setDescription(`<@${user}> (\`${user}\`) generated new Nova Autosecure licenses.`)
            .addFields(
                { name: "Amount", value: `\`${amount}\``, inline: true },
                { name: "Duration", value: `\`${duration}d\``, inline: true }
            );
    } else if (reason === "extendlicenses") {
        const [extAmount, extDuration] = String(generatetext || "0|0").split("|");
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("clock")} All Licenses Extended`)
            .setDescription(`<@${user}> (\`${user}\`) extended all active licenses.`)
            .addFields(
                { name: "Licenses Affected", value: `\`${extAmount}\``, inline: true },
                { name: "Duration Added", value: `\`${extDuration}d\``, inline: true }
            );
    } else if (reason === "unblacklist") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("check")} Blacklist Removed`)
            .setDescription(`<@${user}> (\`${user}\`) was unblacklisted by <@${seconduser}> (\`${seconduser}\`).`);
    } else if (reason === "deletelicense") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("cross")} License Key Deleted`)
            .setDescription(`<@${user}> (\`${user}\`) deleted key \`${generatetext}\`.`);
    } else if (reason === "deletealllicenses") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("warn")} All License Keys Deleted`)
            .setDescription(`<@${user}> (\`${user}\`) deleted all unused license keys.`);
    } else if (reason === "trial") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("shield")} New Trial Activated`)
            .setDescription(`<@${user}> (\`${user}\`) claimed a trial.`)
            .addFields(
                { name: "Expires", value: `<t:${generatetext}:R>`, inline: true },
                ...(botid ? [{ name: "Trial Key", value: `\`${botid}\``, inline: true }] : [])
            );
    } else if (reason === "expired") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("clock")} License Expired`)
            .setDescription(`<@${user}> (\`${user}\`)'s ${botid ? "trial" : "subscription"} expired and was cleaned up.`);
    } else if (reason === "issue") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("warn")} Recovery Issue`)
            .setDescription(`<@${user}> (\`${user}\`) encountered a recovery issue:\n${codeblock(generatetext || "Unknown")}`);
    } else if (reason === "redeem") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("check")} License Claimed`)
            .setDescription(`<@${user}> (\`${user}\`) — ${generatetext || "Subscription updated"}`);
    } else if (reason === "redeemslot") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("plus")} Extra Bot Slot Claimed`)
            .addFields(
                { name: "Key", value: codeblock(user), inline: true },
                { name: "User", value: `<@${seconduser}> (\`${seconduser}\`)`, inline: true },
                { name: "Updated Slots", value: codeblock(botid), inline: true }
            );
    } else if (reason === "purchase") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("card")} Storefront Invoice Created`)
            .setDescription(`<@${user}> (\`${user}\`) opened a checkout invoice.`)
            .addFields(
                { name: "Product", value: `\`${seconduser || "license"}\``, inline: true },
                { name: "Amount", value: `\`${generatetext || "N/A"}\``, inline: true },
                { name: "Invoice", value: `\`${botid || "N/A"}\``, inline: true }
            );
    } else if (reason === "promo") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("trophy")} Promo Code Applied`)
            .setDescription(`<@${user}> (\`${user}\`) applied promo code \`${seconduser}\` (**${generatetext}% off**) to invoice \`${botid}\`.`);
    } else if (reason === "initialize") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("terminal")} Bots Initialized`)
            .setDescription(`Initialized **${botamount}** user bot(s).`)
            .addFields({ name: "Startup Time", value: `\`${generatetext}s\``, inline: true });
    } else if (reason === "startbots") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("terminal")} Controller Bot Started`)
            .setDescription(`<@${user}> (\`${user}\`) is online as the main Nova Autosecure controller.`);
    } else if (reason === "secure") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("shield")} New Account Secured`)
            .setDescription(`<@${user}> (\`${user}\`) secured an account.`)
            .addFields({ name: "UID", value: `\`${generatetext}\``, inline: true });
    } else if (reason === "refreshkey") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("refresh")} Refreshing Hypixel Key`);
    } else if (reason === "newkey") {
        const converted = `<t:${Math.floor(seconduser / 1000)}:R>`;
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("key")} New Hypixel API Key`)
            .addFields(
                { name: "Key", value: codeblock(user) },
                { name: "Expiration", value: converted }
            );
    } else if (reason === "indian" || reason === "security_flag") {
        embed = new EmbedBuilder()
            .setTitle(`${emojiText("warn")} Moderation Flag`)
            .setDescription(`<@${user}> (\`${user}\`)`)
            .addFields(
                { name: "Flagged Message", value: codeblock(seconduser) },
                { name: "Action Taken", value: codeblock(botid) }
            );
    } else {
        console.log(`not found within logs: ${reason}`);
        return;
    }

    embed
        .setColor(color)
        .setFooter({ text: "Nova Autosecure • System Logs" })
        .setTimestamp();

    try {
        await logChannel.send({ embeds: [embed] });
    } catch (error) {
        console.error('Failed to send autosecure log:', error);
    }
}

async function initializelogs(discordClient) {
    neededclient = discordClient;
    console.log(`Initiailized LOGS`);
}

module.exports = {
    autosecurelogs,
    initializelogs,
    resolveLogChannelId
};
