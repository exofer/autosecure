const { queryParams } = require("../../../db/database");
const { EmbedBuilder, StringSelectMenuBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = async function autosecureMsg(botnumber, ownerid) {
    let settings = await queryParams(`SELECT * FROM autosecure WHERE user_id=? AND botnumber=?`, [ownerid, botnumber]);
    
    if (settings.length === 0) {
        return {
            content: '',
            embeds: [new EmbedBuilder()
                .setTitle('<:sc_cross:1578646679815585864> Error')
                .setDescription('Unexpected error occurred!')
                .setColor(0xff0000)
            ],
            ephemeral: true
        };
    }

    settings = settings[0];
    let ex = {};
    try { ex = settings.extra_settings ? JSON.parse(settings.extra_settings) : {}; } catch (_) {}

    const checkIcon = "<:sc_check:1578646668742754443>";
    const crossIcon = "<:sc_cross:1578646679815585864>";

    // Main embed with all the settings
    const embed = new EmbedBuilder()
        .setTitle(`<:sc_shield:1578646739983007764> secured.cat — Securing Settings`)
        .setDescription("Toggle automated securing modules and domain settings using the menu below.")
        .setColor(0xF06BCB)
        .addFields(
            { name: "Autosecure", value: `${settings.auto_secure ? checkIcon : crossIcon}`, inline: true },
            { name: "Change IGN", value: `${settings.change_ign ? checkIcon : crossIcon}`, inline: true },
            { name: "Disable Multiplayer", value: `${settings.multiplayer ? checkIcon : crossIcon}`, inline: true },
            { name: "Secure non-mc", value: `${settings.secureifnomc ? checkIcon : crossIcon}`, inline: true },
            { name: "Bancheck", value: `${settings.checkban ? checkIcon : crossIcon}`, inline: true },
            { name: "Autoquarantine", value: `${settings.autoquarantine ? checkIcon : crossIcon}`, inline: true },
            { name: "Remove oAuths", value: `${settings.oauthapps ? checkIcon : crossIcon}`, inline: true },
            { name: "Remove Exploit", value: `${settings.exploit ? checkIcon : crossIcon}`, inline: true },
            { name: "Remove Devices", value: `${settings.removedevices ? checkIcon : crossIcon}`, inline: true },
            { name: "Add Zyger 2FA", value: `${settings.addzyger ? checkIcon : crossIcon}`, inline: true },
            { name: "Signout", value: `${settings.signout ? checkIcon : crossIcon}`, inline: true },
            { name: "Change Gamertag", value: `${settings.changegamertag ? checkIcon : crossIcon}`, inline: true },
            { name: "Auto-Notifier", value: `${settings.subscribemail ? checkIcon : crossIcon}`, inline: true },
            { name: "Change Primary", value: `${settings.changeprimary ? checkIcon : crossIcon}`, inline: true },
            { name: "<:sc_globe:1578646697205170337> Domain", value: `\`${settings.domain || "Not set"}\``, inline: true },
            { name: "Leave Family", value: `${ex.leave_family ? checkIcon : crossIcon}`, inline: true },
            { name: "Remove Cards", value: `${ex.remove_cards ? checkIcon : crossIcon}`, inline: true },
            { name: "Cancel Subs", value: `${ex.cancel_subs ? checkIcon : crossIcon}`, inline: true },
            { name: "Email Mode", value: `\`${ex.email_mode || "mc_username"}\``, inline: true },
            { name: "Swap Count", value: `\`${ex.swap_count ?? 1}\``, inline: true },
            { name: "Keep Outlook", value: `${ex.keep_outlook ? checkIcon : crossIcon}`, inline: true },
            { name: "Proxy Pool", value: `\`${ex.proxy_pool === "custom" ? "custom" : "main"}\``, inline: true },
            { name: "Change Skin", value: `${ex.change_skin ? checkIcon : crossIcon}`, inline: true }
        )
        .setFooter({ text: "secured.cat • Securing Settings" })
        .setTimestamp();

    // Feature selection menu
    const featureMenu = new StringSelectMenuBuilder()
        .setCustomId(`changeautosecure|${botnumber}|${ownerid}`)
        .setPlaceholder('Toggle features')
        .setMaxValues(25)
        .setMinValues(1)
        .addOptions([
            {
                label: `${settings.auto_secure ? 'Stop' : 'Start'} Autosecure`,
                description: 'Automatically secure accounts for the phisher',
                value: `settings|auto_secure|${settings.auto_secure ? '0' : '1'}`,
            },
            {
                label: `${settings.change_ign ? 'Stop' : 'Start'} Name Changer`,
                description: 'Adds an underscore to mc username',
                value: `settings|change_ign|${settings.change_ign ? '0' : '1'}`,
            },
            {
                label: `${settings.multiplayer ? 'Stop' : 'Start'} Multiplayer Remover`,
                description: 'Disables XBOX Multiplayer in privacy settings',
                value: `settings|multiplayer|${settings.multiplayer ? '0' : '1'}`,
            },
            {
                label: `${settings.secureifnomc ? 'Stop' : 'Start'} Securing fake accounts`,
                description: `Secure account if it doesn't own Minecraft`,
                value: `settings|secureifnomc|${settings.secureifnomc ? '0' : '1'}`,
            },
            {
                label: `${settings.checkban ? 'Stop' : 'Start'} Banchecker`,
                description: 'Check if account is banned on Hypixel during secure',
                value: `settings|checkban|${settings.checkban ? '0' : '1'}`,
            },
            {
                label: `${settings.autoquarantine ? 'Stop' : 'Start'} Auto-Quarantine`,
                description: 'Automatically add user to Hypixel Quarantine (needs proxies).',
                value: `settings|autoquarantine|${settings.autoquarantine ? '0' : '1'}`,
            },
            {
                label: `${settings.oauthapps ? 'Stop' : 'Start'} OAuth Remover`,
                description: `Remove the victim's oAuths applications`,
                value: `settings|oauthapps|${settings.oauthapps ? '0' : '1'}`,
            },
            {
                label: `${settings.exploit ? 'Stop' : 'Start'} Remove Exploit`,
                description: 'Removes Zyger Exploit',
                value: `settings|exploit|${settings.exploit ? '0' : '1'}`,
            },
            {
                label: `${settings.removedevices ? 'Stop' : 'Start'} Device Remover`,
                description: 'Remove all devices on Microsoft.',
                value: `settings|removedevices|${settings.removedevices ? '0' : '1'}`,
            },
            {
                label: `${settings.addzyger ? 'Stop' : 'Start'} 2FA Adder`,
                description: 'Adds Zyger App and Enables 2FA',
                value: `settings|addzyger|${settings.addzyger ? '0' : '1'}`,
            },
            {
                label: `${settings.signout ? 'Stop' : 'Start'} Signout Sessions`,
                description: 'Sign out all active sessions on the account',
                value: `settings|signout|${settings.signout ? '0' : '1'}`,
            },
            {
                label: `${settings.changegamertag ? 'Stop' : 'Start'} Gamertag changer`,
                description: 'Change XBOX Gamertag to prevent locks.',
                value: `settings|changegamertag|${settings.changegamertag ? '0' : '1'}`,
            },
            {
                label: `${settings.subscribemail ? 'Stop' : 'Start'} Auto-notifier for security email`,
                description: 'DMs you all emails of secured accounts',
                value: `settings|subscribemail|${settings.subscribemail ? '0' : '1'}`,
            },
            {
                label: `${settings.changeprimary ? 'Stop' : 'Start'} Primary changer`,
                description: 'Changes primary alias (first email) on Microsoft account.',
                value: `settings|changeprimary|${settings.changeprimary ? '0' : '1'}`,
            },
            {
                label: `${settings.changename ? 'Stop' : 'Start'} Changing Microsoft Name`,
                description: 'Change Microsoft account display name',
                value: `settings|changename|${settings.changename ? '0' : '1'}`,
            },
            {
                label: `${settings.changedob ? 'Stop' : 'Start'} Changing Microsoft DOB and Region.`,
                description: 'Customize date of birth and region for secured microsoft account.',
                value: `settings|changedob|${settings.changedob ? '0' : '1'}`,
            },
            {
                label: `${settings.changepfp ? 'Stop' : 'Start'} Changing Microsoft PFP`,
                description: 'Change Microsoft account profile picture',
                value: `settings|changepfp|${settings.changepfp ? '0' : '1'}`,
            },
            {
                label: `${settings.changelanguage ? 'Stop' : 'Start'} Changing Microsoft Language`,
                description: 'Change Microsoft account profile language',
                value: `settings|changelanguage|${settings.changelanguage ? '0' : '1'}`,
            },
            {
                label: `${ex.leave_family ? 'Stop' : 'Start'} Leave Family`,
                description: 'Leave Microsoft Family group if attached',
                value: `extra|leave_family|${ex.leave_family ? '0' : '1'}`,
            },
            {
                label: `${ex.remove_cards ? 'Stop' : 'Start'} Remove Payment Cards`,
                description: 'Remove saved payment cards on Microsoft account',
                value: `extra|remove_cards|${ex.remove_cards ? '0' : '1'}`,
            },
            {
                label: `${ex.cancel_subs ? 'Stop' : 'Start'} Cancel Subscriptions`,
                description: 'Cancel active Microsoft/Xbox subscriptions',
                value: `extra|cancel_subs|${ex.cancel_subs ? '0' : '1'}`,
            },
            {
                label: `${ex.keep_outlook ? 'Stop' : 'Start'} Keep Outlook/Hotmail`,
                description: 'Keep Outlook/Hotmail aliases instead of removing them',
                value: `extra|keep_outlook|${ex.keep_outlook ? '0' : '1'}`,
            },
            {
                label: `${ex.change_skin ? 'Stop' : 'Start'} Change Skin`,
                description: 'Copy configured Minecraft skin after securing',
                value: `extra|change_skin|${ex.change_skin ? '0' : '1'}`,
            },
            {
                label: `Cycle Email Mode (${ex.email_mode || 'mc_username'})`,
                description: 'Switch between mc_username, account_name, custom_prefix',
                value: `extra|email_mode|cycle`,
            },
            {
                label: `Cycle Swap Count (${ex.swap_count ?? 1})`,
                description: 'Switch alias swap count between 0, 1, and 2',
                value: `extra|swap_count|cycle`,
            }

        ]);

    // Second embed with additional settings
    function formatDobIso(dobStr) {
        if (!dobStr) return "Generated";
        const [day, month, year, region] = dobStr.split("|");
        if (!day || !month || !year) return "Generated";
        const months = [
            "January", "February", "March", "April", "May", "June",
            "July", "August", "September", "October", "November", "December"
        ];
        const monthName = months[parseInt(month, 10) - 1] || "Unknown";
        return `${parseInt(day, 10)} ${monthName}, ${year} [${region}]`;
    }

    
const embed2 = new EmbedBuilder()
    .setTitle(" \n ")
    .setColor(0xF06BCB)
    .addFields(
        { name: "Change Name", value: settings.changename ? "<:sc_check:1578646668742754443>" : "<:sc_cross:1578646679815585864>", inline: true },
        { name: "Change DOB/Region", value: settings.changedob ? "<:sc_check:1578646668742754443>" : "<:sc_cross:1578646679815585864>", inline: true },
        { name: "Change PFP", value: settings.changepfp ? "<:sc_check:1578646668742754443>" : "<:sc_cross:1578646679815585864>", inline: true },
        { name: "Custom Name", value: settings.name ? settings.name.replace("|", " ") : "Generated", inline: true },
        { name: "Custom DOB/Region", value: settings.dob ? formatDobIso(settings.dob) : "Generated", inline: true },
        { name: "Custom PFP", value: settings.pfp && settings.pfp !== "https://static.wikia.nocookie.net/leagueoflegends/images/e/e2/Warding_Totem_item.png/revision/latest/smart/width/250/height/250?cb=20201109132946" ? "Custom" : "Default", inline: true },
        { name: "Change Language", value: settings.changelanguage ? "<:sc_check:1578646668742754443>" : "<:sc_cross:1578646679815585864>", inline: true },
        { name: "Custom Language", value: settings.language ? `${settings.language}` : "Default: en-US", inline: true }
    );

    // Create action rows
    const featureRow = new ActionRowBuilder().addComponents(featureMenu);
    const buttonRow1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`changenameautosecure|${botnumber}|${ownerid}`)
            .setLabel("Change Name")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`changedobautosecure|${botnumber}|${ownerid}`)
            .setLabel("Change DOB")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`changepfpautosecure|${botnumber}|${ownerid}`)
            .setLabel("Change PFP")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
        .setCustomId(`changelanguage|${botnumber}|${ownerid}`)
        .setLabel(`Change Language`)
        .setStyle(ButtonStyle.Secondary)
    );

    const buttonRow2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`showpfpautosecure|${botnumber}|${ownerid}`)
            .setLabel("Show PFP")
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`changedomainautosecure|${botnumber}|${ownerid}`)
            .setLabel(`Change Domain`)
            .setStyle(ButtonStyle.Primary)
    );

    // Fixed post to server button
    const postButton = new ButtonBuilder()
        .setCustomId(`postserver|${botnumber}|${ownerid}`)
        .setStyle(ButtonStyle.Primary);

    if (settings.postserver) {
        postButton.setLabel(`Post to: ${settings.postserver}`);
    } else {
        postButton.setLabel("Post to server");
    }

    buttonRow2.addComponents(postButton);

    return {
        embeds: [embed, embed2],
        ephemeral: true,
        components: [featureRow, buttonRow1, buttonRow2]
    };
};