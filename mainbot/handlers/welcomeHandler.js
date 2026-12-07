// welcomeHandler.js — secured.cat Components V2 Welcome & Leave Notifications
const {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");

const config = require("../../config.json");
const { emojiText, btnEmoji } = require("../../autosecure/utils/emojis");

const GUILD_ID = String(config.guildid || "");
const WELCOME_CHANNEL_ID = String(config.welcomechannel || "");
const MEMBER_ROLE_ID = String(config.memberrole || "");

const WEBSITE_URL = /^https?:\/\//i.test(String(config.website || ""))
  ? config.website
  : "https://secured.cat";
const PURCHASE_URL = /^https?:\/\//i.test(String(config.shoplink || ""))
  ? config.shoplink
  : "https://secured.cat/#pricing";

const RULES_CH = config.ruleschannel || "1457614848673316904";
const INFO_CH = config.infochannel || "1457614751067537502";

const BRAND_COLOR = 0xF06BCB;
const LEAVE_COLOR = 0xEF4444;
const invites = new Map();

function unix(ms) {
  return Math.floor(ms / 1000);
}

async function cacheGuildInvites(guild) {
  try {
    const guildInvites = await guild.invites.fetch();
    invites.set(guild.id, new Map(guildInvites.map((i) => [i.code, i.uses])));
  } catch (e) {
    console.error(`[InviteCache] ${e.message}`);
  }
}

async function detectInviteSource(guild) {
  const inviteSource = { text: "Vanity / Direct" };
  try {
    const newInvites = await guild.invites.fetch();
    const oldInvites = invites.get(guild.id) || new Map();

    const used = [...newInvites.values()].find((i) => {
      const prev = oldInvites.get(i.code) || 0;
      return (i.uses || 0) > prev;
    });

    invites.set(guild.id, new Map(newInvites.map((i) => [i.code, i.uses])));

    if (used) {
      inviteSource.text = used.inviter
        ? `${used.inviter.tag}`
        : `Invite \`${used.code}\``;
    } else if (guild.vanityURLCode) {
      inviteSource.text = `Vanity (\`${guild.vanityURLCode}\`)`;
    }
  } catch (e) {
    console.error(`[InviteDetect] ${e.message}`);
  }
  return inviteSource;
}

function buildWelcomeButtons() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setURL(WEBSITE_URL)
      .setLabel("Website")
      .setEmoji(btnEmoji("globe")),
    new ButtonBuilder()
      .setStyle(ButtonStyle.Link)
      .setURL(PURCHASE_URL)
      .setLabel("Purchase Access")
      .setEmoji(btnEmoji("wallet"))
  );
}

function buildWelcomeMessage(member, inviteSource) {
  const guild = member.guild;
  const avatar = member.user.displayAvatarURL({ extension: "png", size: 256 });
  const createdTs = unix(member.user.createdTimestamp);

  const container = new ContainerBuilder()
    .setAccentColor(BRAND_COLOR)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `## ${emojiText("shield")} Welcome to ${guild.name}\n` +
            `Hey <@${member.id}>, glad you're here — you're member **#${guild.memberCount.toLocaleString()}**.`
          )
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar))
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${emojiText("user")} **Account:** \`${member.user.username}\` (\`${member.id}\`)`,
          `${emojiText("arrow")} **Invited By:** ${inviteSource.text}`,
          `${emojiText("clock")} **Created:** <t:${createdTs}:R>`
        ].join("\n")
      )
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${emojiText("ticket")} **Quick Start**`,
          `• <#${RULES_CH}> — Server rules & guidelines`,
          `• <#${INFO_CH}> — Information & status`,
          `• \`/trial\` — Claim your free trial key`
        ].join("\n")
      )
    )
    .addActionRowComponents(buildWelcomeButtons());

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container],
    allowedMentions: { users: [member.id] }
  };
}

function buildLeaveMessage(member) {
  const guild = member.guild;
  const avatar = member.user.displayAvatarURL({ extension: "png", size: 256 });

  const container = new ContainerBuilder()
    .setAccentColor(LEAVE_COLOR)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `### ${emojiText("cross")} Member Left\n` +
            `<@${member.id}> (\`${member.user.username}\`) left **${guild.name}**.\n` +
            `Members remaining: **${guild.memberCount.toLocaleString()}**`
          )
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar))
    );

  return {
    flags: MessageFlags.IsComponentsV2,
    components: [container],
    allowedMentions: { parse: [] }
  };
}

function setupMemberHandler(client) {
  client.on("ready", async () => {
    const guild = client.guilds.cache.get(GUILD_ID);
    if (guild) await cacheGuildInvites(guild);
    console.log("[MemberHandler] Ready");
  });

  client.on("guildMemberAdd", async (member) => {
    if (member.guild.id !== GUILD_ID) return;

    const channel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
    if (!channel) return;

    const role = member.guild.roles.cache.get(MEMBER_ROLE_ID);
    if (role) await member.roles.add(role).catch(() => {});

    const inviteSource = await detectInviteSource(member.guild);
    await channel.send(buildWelcomeMessage(member, inviteSource));
  });

  client.on("guildMemberRemove", async (member) => {
    if (member.guild.id !== GUILD_ID) return;
    const channel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
    if (!channel) return;
    await channel.send(buildLeaveMessage(member));
  });
}

module.exports = { setupMemberHandler, buildWelcomeMessage, buildLeaveMessage };
