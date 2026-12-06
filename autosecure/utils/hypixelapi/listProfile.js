const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require('discord.js');
const getStats = require('./getStats');
const { getSkinAttachment } = require('../imageHandler');
const { btnEmoji } = require('../emojis');
const { calculateAccountValue } = require('../accounts/valueCalculator');

function short(num) {
    if (!num) return '0';
    num = parseFloat(num);
    if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + 'B';
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
    if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
    return num.toString();
}

module.exports = async (name, settings = { sensored: false, list: 'skyblock', ping: '' }) => {
    console.log(`[LIST_PROFILE] Processing profile for ${settings.sensored ? 'HIDDEN' : name}`);
    const stats = await getStats(name, Boolean(settings.forceRefresh));
    const skinAttachment = await getSkinAttachment(name, settings.sensored);

    // Function to hide username
    const hideText = (text) => {
        if (!settings.sensored || !text) return text;
        if (text.length <= 2) return '*'.repeat(text.length);
        return text[0] + '*'.repeat(text.length - 2) + text[text.length - 1];
    };

    const displayName = hideText(name);
    const sensored = settings.sensored ? '1' : '0';
    const isLookup = Boolean(settings.lookup);
    const estValue = calculateAccountValue({
        username: name,
        rank: stats?.rank || 'None',
        gifted: stats?.giftedranks ?? stats?.gifted ?? 0,
        skyblockNetworth: stats?.skyblock || 0,
    }).totalUsd;

    let embed = isLookup
        ? {
            title: `${displayName} — Hypixel Stats`,
            description: `**Rank:** \`${stats?.rank || 'None'}\` · **Network Level:** \`${Math.round(Number(stats?.nwl) || 0)}\` · **Gifted:** \`${stats?.giftedranks || 0}\` · **Est. Value:** \`$${estValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\``,
            color: 0xe84a9b,
        }
        : {
            title: `${displayName} | Secured`,
            description: `\`\`\`Account has been secured, /claim ${displayName} to get it!\`\`\``,
            author: {
                name: `${settings.userId ? hideText(settings.userId) : 'Unknown'} | ${settings.discordId || 'Unknown ID'}`
            },
            color: 0xF06BCB
        };

    // Only add thumbnail if skinAttachment is valid
    if (skinAttachment && skinAttachment.name) {
        embed.thumbnail = { url: 'attachment://' + skinAttachment.name };
    }

    const buildMsg = (embedObj, components) => {
        const finalComponents = Array.isArray(components) ? [...components] : [];
        if (finalComponents.length > 0 && finalComponents[0]?.components?.length < 5) {
            finalComponents[0].addComponents(
                new ButtonBuilder()
                    .setCustomId(`refreshstats|${name}|${sensored}|${settings.list || 'skyblock'}`)
                    .setLabel('Refresh')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji(btnEmoji('refresh'))
            );
        }
        const msg = { embeds: [embedObj], components: finalComponents, flags: MessageFlags.Ephemeral };
        if (skinAttachment) msg.files = [skinAttachment];
        if (settings.ping) msg.content = settings.ping;
        return msg;
    };

    if (settings.list === 'skyblock') {
        let profile = {};
        const components = [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`skyblock|${name}|${sensored}`).setLabel('Skyblock').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646703555477597", name: "sc_island" }).setDisabled(true),
                new ButtonBuilder().setCustomId(`bedwars|${name}|${sensored}`).setLabel('Bedwars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646658512855092", name: "sc_bed" }),
                new ButtonBuilder().setCustomId(`skywars|${name}|${sensored}`).setLabel('Skywars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646676074401823", name: "sc_cloud" }),
                new ButtonBuilder().setCustomId(`duels|${name}|${sensored}`).setLabel('Duels').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646742801318000", name: "sc_sword" }),
            ),
        ];

        const profilesMenu = new StringSelectMenuBuilder().setCustomId('profiles|' + sensored).setPlaceholder('Profile');
        if (Array.isArray(stats?.skyblock) && stats.skyblock.length !== 0) {
            const sortedProfiles = [...stats.skyblock].sort((a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0));
            for (const p of sortedProfiles) {
                profilesMenu.addOptions({
                    label: p.current ? `${p.name} (Selected)` : p.name,
                    value: `skyblock|${name}|${p.name}|${sensored}`,
                });
            }
            components.push(new ActionRowBuilder().addComponents(profilesMenu));

            if (!settings.profile) {
                profile = stats?.skyblock?.find(prof => prof.current === true);
            } else {
                profile = stats.skyblock.find(prof => prof.name === settings.profile);
            }
        }
        if (!profile) profile = stats?.skyblock?.[0] || {};

        const slayers = [
            profile?.slayers?.zombie || 0,
            profile?.slayers?.wolf || 0,
            profile?.slayers?.spider || 0,
            profile?.slayers?.enderman || 0,
            profile?.slayers?.blaze || 0,
            profile?.slayers?.vampire || 0
        ].join(' | ');

        embed.fields = [
            { name: 'Skill Average', value: `${Math.round((profile?.skills?.avg || 0) * 10) / 10}`, inline: true },
            { name: 'Catacombs', value: `Lv ${profile?.catacombs?.level || 0}`, inline: true },
            { name: 'SkyBlock Level', value: `${profile?.levels || 0}`, inline: true },
            { name: 'Slayers (Z/S/W/E/B/V)', value: slayers, inline: true },
            { name: 'Networth', value: `Total: **${short(profile?.networth || 0)}**\nLiquid: ${short(profile?.liquid || 0)}\nUnsoulbound: ${short(profile?.unsoulboundNetworth || 0)}`, inline: true },
            { name: 'Mining', value: `HOTM: ${profile?.mining?.hotm || 0}\nMithril: ${short(profile?.mining?.mithrilPowder || 0)}\nGemstone: ${short(profile?.mining?.gemstonePowder || 0)}`, inline: true },
        ];

        return buildMsg(embed, components);

    } else if (settings.list === 'bedwars') {
        const bedwars = stats?.bedwars || {};
        embed.fields = [
            { name: 'Level', value: `${bedwars.level || 0}`, inline: true },
            { name: 'Coins', value: `${short(bedwars.coins || 0)}`, inline: true },
            { name: 'Kills', value: `${bedwars.kills || 0}`, inline: true },
            { name: 'Final Kills', value: `${bedwars.finalKills || 0}`, inline: true },
            { name: 'Deaths', value: `${bedwars.finalDeaths || 0}`, inline: true },
            { name: 'FKDR', value: `${bedwars.fkdr || 0}`, inline: true },
            { name: 'Wins', value: `${bedwars.wins || 0}`, inline: true },
            { name: 'Losses', value: `${bedwars.losses || 0}`, inline: true },
            { name: 'Win Rate', value: `${bedwars.wlr || 0}`, inline: true },
            { name: 'Beds Broken', value: `${bedwars.bedsBroken || 0}`, inline: true },
            { name: 'Beds Lost', value: `${bedwars.bedsLost || 0}`, inline: true },
            { name: 'BBLR', value: `${bedwars.bblr || 0}`, inline: true },
        ];

        const components = [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`skyblock|${name}|${sensored}`).setLabel('Skyblock').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646703555477597", name: "sc_island" }),
                new ButtonBuilder().setCustomId(`bedwars|${name}|${sensored}`).setLabel('Bedwars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646658512855092", name: "sc_bed" }).setDisabled(true),
                new ButtonBuilder().setCustomId(`skywars|${name}|${sensored}`).setLabel('Skywars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646676074401823", name: "sc_cloud" }),
                new ButtonBuilder().setCustomId(`duels|${name}|${sensored}`).setLabel('Duels').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646742801318000", name: "sc_sword" }),
            ),
        ];

        return buildMsg(embed, components);

    } else if (settings.list === 'skywars') {
        const skywars = stats?.skywars || {};
        embed.fields = [
            { name: 'Levels', value: `${skywars.levels || 0}`, inline: true },
            { name: 'Coins', value: `${short(skywars.coins || 0)}`, inline: true },
            { name: 'Assists', value: `${skywars.assists || 0}`, inline: true },
            { name: 'Kills', value: `${skywars.kills || 0}`, inline: true },
            { name: 'Deaths', value: `${skywars.deaths || 0}`, inline: true },
            { name: 'KDR', value: `${skywars.kdr || 0}`, inline: true },
            { name: 'Wins', value: `${skywars.wins || 0}`, inline: true },
            { name: 'Losses', value: `${skywars.losses || 0}`, inline: true },
            { name: 'Win Rate', value: `${skywars.wlr || 0}`, inline: true },
        ];

        const components = [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`skyblock|${name}|${sensored}`).setLabel('Skyblock').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646703555477597", name: "sc_island" }),
                new ButtonBuilder().setCustomId(`bedwars|${name}|${sensored}`).setLabel('Bedwars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646658512855092", name: "sc_bed" }),
                new ButtonBuilder().setCustomId(`skywars|${name}|${sensored}`).setLabel('Skywars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646676074401823", name: "sc_cloud" }).setDisabled(true),
                new ButtonBuilder().setCustomId(`duels|${name}|${sensored}`).setLabel('Duels').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646742801318000", name: "sc_sword" }),
            ),
        ];

        return buildMsg(embed, components);

    } else if (settings.list === 'duels') {
        const duels = stats?.duels || {};
        embed.fields = [
            { name: 'Title', value: `${duels.title || 'None'}`, inline: true },
            { name: 'Games Played', value: `${duels.totalGamesPlayed || 0}`, inline: true },
            { name: 'Coins', value: `${short(duels.coins || 0)}`, inline: true },
            { name: 'Kills', value: `${duels.kills || 0}`, inline: true },
            { name: 'Deaths', value: `${duels.deaths || 0}`, inline: true },
            { name: 'KLR', value: `${duels.KLRatio || 0}`, inline: true },
            { name: 'Wins', value: `${duels.wins || 0}`, inline: true },
            { name: 'Losses', value: `${duels.losses || 0}`, inline: true },
            { name: 'Win Rate', value: `${duels.WLRatio || 0}`, inline: true },
        ];

        const components = [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId(`skyblock|${name}|${sensored}`).setLabel('Skyblock').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646703555477597", name: "sc_island" }),
                new ButtonBuilder().setCustomId(`bedwars|${name}|${sensored}`).setLabel('Bedwars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646658512855092", name: "sc_bed" }),
                new ButtonBuilder().setCustomId(`skywars|${name}|${sensored}`).setLabel('Skywars').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646676074401823", name: "sc_cloud" }),
                new ButtonBuilder().setCustomId(`duels|${name}|${sensored}`).setLabel('Duels').setStyle(ButtonStyle.Primary).setEmoji({ id: "1578646742801318000", name: "sc_sword" }).setDisabled(true),
            ),
        ];

        return buildMsg(embed, components);
    }

    // Fallback — default to skyblock view
    return buildMsg(embed, []);
};