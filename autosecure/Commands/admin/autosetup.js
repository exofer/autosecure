const {
  ChannelType,
  PermissionsBitField,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ApplicationCommandOptionType
} = require("discord.js");
const config = require("../../../config.json");
const getEmbed = require("../../utils/responses/getEmbed");
const getButton = require("../../utils/responses/getButton");
const { toComponentsV2Message } = require("../../utils/responses/componentsV2Helper");
const { emojiText } = require("../../utils/emojis");

const BOT_PERMS = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.ReadMessageHistory,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks,
  PermissionsBitField.Flags.ManageChannels,
  PermissionsBitField.Flags.ManageMessages,
  PermissionsBitField.Flags.ManageRoles
];

const FULL_ACCESS_PERMS = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.ReadMessageHistory,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks
];

const VIEW_ONLY_ALLOW = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.ReadMessageHistory
];

async function ensureRole(guild, name, color = null) {
  let role = guild.roles.cache.find((r) => r.name.toLowerCase() === name.toLowerCase());
  if (role) return { role, reused: true };
  role = await guild.roles.create({
    name,
    ...(color ? { color } : {}),
    reason: "secured.cat /autosetup"
  });
  return { role, reused: false };
}

async function ensureChannel(guild, { name, type, parent = null, overwrites = [], position = null, topic = null }) {
  let ch = guild.channels.cache.find(
    (c) => c.type === type && c.name.toLowerCase() === name.toLowerCase() && (parent ? c.parentId === parent.id : true)
  );
  if (!ch && parent) {
    ch = guild.channels.cache.find(
      (c) => c.type === type && c.name.toLowerCase() === name.toLowerCase()
    );
  }

  if (ch) {
    if (parent && ch.parentId !== parent.id) await ch.setParent(parent.id, { lockPermissions: false }).catch(() => {});
    if (!parent && ch.parentId) await ch.setParent(null).catch(() => {});
    if (position !== null && ch.position !== position) await ch.setPosition(position).catch(() => {});
    if (overwrites.length) await ch.permissionOverwrites.set(overwrites).catch(() => {});
    return { channel: ch, reused: true };
  }

  const created = await guild.channels.create({
    name,
    type,
    parent: parent ? parent.id : null,
    ...(position !== null ? { position } : {}),
    ...(topic ? { topic } : {}),
    permissionOverwrites: overwrites
  });
  if (position !== null) await created.setPosition(position).catch(() => {});
  return { channel: created, reused: false };
}

module.exports = {
  name: "autosetup",
  description: "Automatically create verify, hits, logs, claim (censored), high-value channels and ALL/Claim roles",
  sendembeds: true,
  options: [
    {
      name: "claim_role",
      description: "Optional existing role to use as the Claim role",
      type: ApplicationCommandOptionType.Role,
      required: false
    }
  ],
  callback: async (client, interaction) => {
    if (!interaction.inGuild()) {
      return interaction.reply({ content: "This command can only be used inside a Discord server.", ephemeral: true });
    }

    const isBotOwner = interaction.user.id === client.username;
    const isServerAdmin = interaction.member?.permissions?.has(PermissionsBitField.Flags.Administrator);
    if (!isBotOwner && !isServerAdmin) {
      return interaction.reply({
        content: "Only the bot owner or a server Administrator can run `/autosetup`.",
        ephemeral: true
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const guild = interaction.guild;
      const botId = client.user.id;
      const userId = client.username;

      await guild.channels.fetch().catch(() => {});
      await guild.roles.fetch().catch(() => {});

      // 1. Ensure Roles: ALL, Claim (from option -> saved DB claim_role -> name "Claim"), and Member role
      const allRoleRes = await ensureRole(guild, "ALL", 0xF06BCB);
      const optClaimRole = interaction.options?.getRole("claim_role") || null;
      const botRow = await client.queryParams(`SELECT claim_role FROM autosecure WHERE user_id=? LIMIT 1`, [userId]);
      const savedClaimRole = botRow?.[0]?.claim_role ? guild.roles.cache.get(String(botRow[0].claim_role)) : null;

      let claimRoleRes;
      if (optClaimRole) {
        claimRoleRes = { role: optClaimRole, reused: true };
      } else if (savedClaimRole) {
        claimRoleRes = { role: savedClaimRole, reused: true };
      } else {
        claimRoleRes = await ensureRole(guild, "Claim", 0x34D399);
      }
      const memberRole =
        (config.memberrole && guild.roles.cache.get(String(config.memberrole))) ||
        guild.roles.cache.find((r) => r.name.toLowerCase() === "member") ||
        null;

      // Auto-assign ALL role to runner
      if (interaction.member) {
        await interaction.member.roles.add(allRoleRes.role).catch(() => {});
      }

      // 2. Public #verify channel at the very top of server (no category)
      const verifyOverwrites = [
        {
          id: guild.id,
          allow: VIEW_ONLY_ALLOW,
          deny: [PermissionsBitField.Flags.SendMessages]
        },
        { id: botId, allow: BOT_PERMS },
        { id: allRoleRes.role.id, allow: FULL_ACCESS_PERMS },
        { id: claimRoleRes.role.id, allow: VIEW_ONLY_ALLOW, deny: [PermissionsBitField.Flags.SendMessages] }
      ];
      if (memberRole && memberRole.id !== guild.id) {
        verifyOverwrites.push({
          id: memberRole.id,
          allow: VIEW_ONLY_ALLOW,
          deny: [PermissionsBitField.Flags.SendMessages]
        });
      }

      const verifyRes = await ensureChannel(guild, {
        name: "verify",
        type: ChannelType.GuildText,
        parent: null,
        position: 0,
        overwrites: verifyOverwrites,
        topic: "Verify your Minecraft account to unlock server access."
      });

      // 3. Private Autosecure category
      const basePrivateOverwrites = [
        { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
        { id: botId, allow: BOT_PERMS },
        { id: allRoleRes.role.id, allow: FULL_ACCESS_PERMS }
      ];

      const catRes = await ensureChannel(guild, {
        name: "Autosecure",
        type: ChannelType.GuildCategory,
        overwrites: basePrivateOverwrites
      });

      // 4. Private channels: #hits, #logs, #high-value, #claim (censored logs)
      const hitsRes = await ensureChannel(guild, {
        name: "hits",
        type: ChannelType.GuildText,
        parent: catRes.channel,
        overwrites: basePrivateOverwrites
      });

      const logsRes = await ensureChannel(guild, {
        name: "logs",
        type: ChannelType.GuildText,
        parent: catRes.channel,
        overwrites: basePrivateOverwrites
      });

      const hvRes = await ensureChannel(guild, {
        name: "high-value",
        type: ChannelType.GuildText,
        parent: catRes.channel,
        overwrites: basePrivateOverwrites
      });

      const claimOverwrites = [
        ...basePrivateOverwrites,
        {
          id: claimRoleRes.role.id,
          allow: VIEW_ONLY_ALLOW,
          deny: [PermissionsBitField.Flags.SendMessages]
        }
      ];
      if (memberRole && memberRole.id !== guild.id) {
        claimOverwrites.push({
          id: memberRole.id,
          allow: VIEW_ONLY_ALLOW,
          deny: [PermissionsBitField.Flags.SendMessages]
        });
      }

      const claimRes = await ensureChannel(guild, {
        name: "claim",
        type: ChannelType.GuildText,
        parent: catRes.channel,
        overwrites: claimOverwrites,
        topic: "Censored verification feed. Use /claim <username> if you have Claim access."
      });

      // 5. Persist channel IDs, claim_role & server_id into autosecure table
      await client.queryParams(
        `UPDATE autosecure SET server_id=?, logs_channel=?, hits_channel=?, users_channel=?, high_value_channel=?, claim_role=? WHERE user_id=?`,
        [
          guild.id,
          `${logsRes.channel.id}|${guild.id}`,
          `${hitsRes.channel.id}|${guild.id}`,
          `${claimRes.channel.id}|${guild.id}`,
          `${hvRes.channel.id}|${guild.id}`,
          claimRoleRes.role.id,
          userId
        ]
      );

      // 6. Send or update the email+username verification embed in #verify
      const mainEmbed = (await getEmbed(client, "main")) || new EmbedBuilder()
        .setColor(0xF06BCB)
        .setTitle("Account Verification")
        .setDescription("Click **Verify** below to link your Minecraft account.");
      const rawLinkBtn = await getButton(client, "link account");
      let linkBtn;
      if (rawLinkBtn?.data) {
        const cleanBtnData = JSON.parse(JSON.stringify(rawLinkBtn.data));
        delete cleanBtnData.id;
        cleanBtnData.custom_id = cleanBtnData.custom_id || "link account";
        linkBtn = ButtonBuilder.from(cleanBtnData);
      } else if (rawLinkBtn) {
        linkBtn = rawLinkBtn;
      } else {
        linkBtn = new ButtonBuilder()
          .setCustomId("link account")
          .setLabel("Verify")
          .setStyle(ButtonStyle.Primary);
      }
      const actionRow = new ActionRowBuilder().addComponents(linkBtn);
      const verifyPayload = toComponentsV2Message(mainEmbed, [actionRow]);

      const recentMsgs = await verifyRes.channel.messages.fetch({ limit: 15 }).catch(() => null);
      const existingVerifyMsg = recentMsgs
        ? recentMsgs.find((m) => m.author.id === botId && m.components?.length > 0)
        : null;

      let embedAction = "sent";
      if (existingVerifyMsg) {
        await existingVerifyMsg.edit(verifyPayload).catch(async () => {
          await verifyRes.channel.send(verifyPayload);
        });
        embedAction = "updated";
      } else {
        await verifyRes.channel.send(verifyPayload);
      }

      const summary = new EmbedBuilder()
        .setColor(0xF06BCB)
        .setTitle(`${emojiText("check", client)} Autosecure Server Auto-Setup Complete`)
        .setDescription(
          [
            `**Roles:**`,
            `• <@&${allRoleRes.role.id}> (${allRoleRes.reused ? "reused" : "created"}, assigned to you) — Full access to all private channels`,
            `• <@&${claimRoleRes.role.id}> (${claimRoleRes.reused ? "reused" : "created"}) — View-only on <#${claimRes.channel.id}> + \`/claim\` access`,
            memberRole ? `• <@&${memberRole.id}> — View-only on <#${verifyRes.channel.id}> & <#${claimRes.channel.id}>` : `• \`Member\` role not found (create one or set \`memberrole\` in config if needed)`,
            ``,
            `**Channels:**`,
            `• <#${verifyRes.channel.id}> (${verifyRes.reused ? "reused" : "created"}) — Verification embed **${embedAction}**`,
            `• <#${hitsRes.channel.id}> (${hitsRes.reused ? "reused" : "created"}) — Hits`,
            `• <#${logsRes.channel.id}> (${logsRes.reused ? "reused" : "created"}) — Phisher Logs`,
            `• <#${claimRes.channel.id}> (${claimRes.reused ? "reused" : "created"}) — Censored Logs`,
            `• <#${hvRes.channel.id}> (${hvRes.reused ? "reused" : "created"}) — High-Value Accounts`
          ].join("\n")
        )
        .setFooter({ text: "secured.cat • /autosetup" })
        .setTimestamp();

      return interaction.editReply({ embeds: [summary] });
    } catch (err) {
      console.error("[AUTOSETUP] Error:", err);
      return interaction.editReply({
        content: `${emojiText("cross", client)} Auto-setup failed: \`${err.message}\``
      });
    }
  }
};
