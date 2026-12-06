const { ChannelType, PermissionsBitField } = require('discord.js');
const isOwner = require('../../../db/isOwner');
const config = require('../../../config.json');
const {
  TICKET_TYPES,
  PANEL_CHANNEL_NAME,
  TRANSCRIPT_CHANNEL_NAME,
  getConfiguredAdminRoleIds,
  getConfiguredOwnerIds
} = require('./ticketConstants');
const {
  getTicketConfig,
  saveTicketConfig,
  nextTicketNumber,
  createTicketRecord,
  getTicketById,
  getTicketByChannel,
  getOpenTicketsByCreatorAndType,
  updateTicketRecord,
  appendTicketEvent
} = require('./ticketStore');
const {
  buildTicketPanelMessage,
  buildTicketChannelMessage,
  buildDeleteConfirmMessage,
  buildEphemeralNotice
} = require('./ticketComponents');
const { generateAndSaveTranscript } = require('./ticketTranscript');
const { emojiText } = require('../../../autosecure/utils/emojis');

const STAFF_CHANNEL_ALLOW = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.ReadMessageHistory,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks,
  PermissionsBitField.Flags.ManageMessages
];

const BOT_CHANNEL_ALLOW = [
  PermissionsBitField.Flags.ViewChannel,
  PermissionsBitField.Flags.SendMessages,
  PermissionsBitField.Flags.ReadMessageHistory,
  PermissionsBitField.Flags.AttachFiles,
  PermissionsBitField.Flags.EmbedLinks,
  PermissionsBitField.Flags.ManageChannels,
  PermissionsBitField.Flags.ManageMessages,
  PermissionsBitField.Flags.ManageRoles
];

async function isTicketStaff(member, guild) {
  if (!member) return false;
  if (await isOwner(member.id)) return true;
  if (member.permissions?.has(PermissionsBitField.Flags.Administrator)) return true;
  const adminRoles = getConfiguredAdminRoleIds(guild);
  return adminRoles.some(roleId => member.roles?.cache?.has(roleId));
}

function buildStrictBaseOverwrites(guild, botId) {
  const adminRoleIds = getConfiguredAdminRoleIds(guild);
  const ownerIds = getConfiguredOwnerIds().filter(id => guild.members.cache.has(id));

  const overwrites = [
    {
      id: guild.id,
      deny: [PermissionsBitField.Flags.ViewChannel]
    },
    {
      id: botId,
      allow: BOT_CHANNEL_ALLOW
    },
    ...adminRoleIds.map(roleId => ({
      id: roleId,
      allow: STAFF_CHANNEL_ALLOW
    })),
    ...ownerIds.map(ownerId => ({
      id: ownerId,
      allow: STAFF_CHANNEL_ALLOW
    }))
  ];

  return overwrites;
}

function buildTicketChannelOverwrites(guild, botId, creatorId, addedUserIds = [], isClosed = false) {
  const overwrites = buildStrictBaseOverwrites(guild, botId);

  const memberAllow = [
    PermissionsBitField.Flags.ViewChannel,
    PermissionsBitField.Flags.ReadMessageHistory,
    PermissionsBitField.Flags.AttachFiles
  ];
  const memberDeny = [];
  if (isClosed) {
    memberDeny.push(PermissionsBitField.Flags.SendMessages);
  } else {
    memberAllow.push(PermissionsBitField.Flags.SendMessages);
  }

  const participantIds = [...new Set([creatorId, ...addedUserIds].filter(Boolean))];
  for (const uid of participantIds) {
    overwrites.push({
      id: uid,
      allow: memberAllow,
      ...(memberDeny.length ? { deny: memberDeny } : {})
    });
  }

  return overwrites;
}

async function ensureCategory(guild, botId, existingId, categoryName) {
  const overwrites = buildStrictBaseOverwrites(guild, botId);
  let cat = existingId ? guild.channels.cache.get(existingId) : null;
  if (!cat) {
    cat = guild.channels.cache.find(
      c => c.type === ChannelType.GuildCategory && c.name.toLowerCase() === categoryName.toLowerCase()
    );
  }

  if (cat) {
    await cat.permissionOverwrites.set(overwrites).catch(() => {});
    return { channel: cat, reused: true };
  }

  const created = await guild.channels.create({
    name: categoryName,
    type: ChannelType.GuildCategory,
    permissionOverwrites: overwrites
  });
  return { channel: created, reused: false };
}

async function ensureTranscriptChannel(guild, botId, existingId) {
  const overwrites = buildStrictBaseOverwrites(guild, botId);
  const fallbackId = existingId || config.transcripts || null;
  let ch = fallbackId ? guild.channels.cache.get(fallbackId) : null;
  if (!ch) {
    ch = guild.channels.cache.find(
      c => c.type === ChannelType.GuildText && c.name.toLowerCase() === TRANSCRIPT_CHANNEL_NAME
    );
  }

  if (ch) {
    await ch.permissionOverwrites.set(overwrites).catch(() => {});
    return { channel: ch, reused: true };
  }

  const created = await guild.channels.create({
    name: TRANSCRIPT_CHANNEL_NAME,
    type: ChannelType.GuildText,
    topic: 'Permanent archive for secured.cat ticket transcripts and logs.',
    permissionOverwrites: overwrites
  });
  return { channel: created, reused: false };
}

async function ensurePanelChannel(guild, botId, existingId) {
  let ch = existingId ? guild.channels.cache.get(existingId) : null;
  if (!ch) {
    ch = guild.channels.cache.find(
      c => c.type === ChannelType.GuildText && !c.parentId && c.name.toLowerCase() === PANEL_CHANNEL_NAME
    );
  }
  if (!ch) {
    ch = guild.channels.cache.find(
      c => c.type === ChannelType.GuildText && c.name.toLowerCase() === PANEL_CHANNEL_NAME
    );
  }

  const panelOverwrites = [
    {
      id: guild.id,
      allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.ReadMessageHistory],
      deny: [PermissionsBitField.Flags.SendMessages]
    },
    {
      id: botId,
      allow: BOT_CHANNEL_ALLOW
    }
  ];

  if (ch) {
    if (ch.parentId) await ch.setParent(null).catch(() => {});
    if (ch.position !== 0) await ch.setPosition(0).catch(() => {});
    await ch.permissionOverwrites.set(panelOverwrites).catch(() => {});
    return { channel: ch, reused: true };
  }

  const created = await guild.channels.create({
    name: 'Tickets',
    type: ChannelType.GuildText,
    parent: null,
    position: 0,
    topic: 'Open a support ticket with the Secured.cat team.',
    permissionOverwrites: panelOverwrites
  });
  await created.setPosition(0).catch(() => {});
  return { channel: created, reused: false };
}

async function setupTicketSystem(guild, client) {
  await guild.channels.fetch().catch(() => {});
  await guild.roles.fetch().catch(() => {});

  const botId = client.user.id;
  const existingCfg = await getTicketConfig(guild.id);

  const panelRes = await ensurePanelChannel(guild, botId, existingCfg?.panel_channel_id);
  const transcriptRes = await ensureTranscriptChannel(guild, botId, existingCfg?.transcript_channel_id);

  const secCat = await ensureCategory(guild, botId, existingCfg?.category_securing_id, TICKET_TYPES.securing.categoryName);
  const licCat = await ensureCategory(guild, botId, existingCfg?.category_license_id, TICKET_TYPES.license.categoryName);
  const autoCat = await ensureCategory(guild, botId, existingCfg?.category_autosecure_id, TICKET_TYPES.autosecure.categoryName);
  const sugCat = await ensureCategory(guild, botId, existingCfg?.category_suggestions_id, TICKET_TYPES.suggestions.categoryName);

  const panelPayload = buildTicketPanelMessage();
  let panelMsg = null;
  if (existingCfg?.panel_message_id) {
    panelMsg = await panelRes.channel.messages.fetch(existingCfg.panel_message_id).catch(() => null);
  }
  if (!panelMsg) {
    const recent = await panelRes.channel.messages.fetch({ limit: 15 }).catch(() => null);
    if (recent) {
      panelMsg = recent.find(m => m.author.id === botId && m.components?.length > 0) || null;
    }
  }

  let panelAction = 'created';
  if (panelMsg) {
    await panelMsg.edit(panelPayload).catch(async () => {
      panelMsg = await panelRes.channel.send(panelPayload);
    });
    panelAction = 'updated';
  } else {
    panelMsg = await panelRes.channel.send(panelPayload);
  }

  const updatedCfg = await saveTicketConfig(guild.id, {
    panel_channel_id: panelRes.channel.id,
    panel_message_id: panelMsg.id,
    transcript_channel_id: transcriptRes.channel.id,
    category_securing_id: secCat.channel.id,
    category_license_id: licCat.channel.id,
    category_autosecure_id: autoCat.channel.id,
    category_suggestions_id: sugCat.channel.id
  });

  return {
    config: updatedCfg,
    panelChannel: panelRes.channel,
    panelReused: panelRes.reused,
    panelAction,
    transcriptChannel: transcriptRes.channel,
    transcriptReused: transcriptRes.reused,
    categories: [
      { label: TICKET_TYPES.securing.categoryName, channel: secCat.channel, reused: secCat.reused },
      { label: TICKET_TYPES.license.categoryName, channel: licCat.channel, reused: licCat.reused },
      { label: TICKET_TYPES.autosecure.categoryName, channel: autoCat.channel, reused: autoCat.reused },
      { label: TICKET_TYPES.suggestions.categoryName, channel: sugCat.channel, reused: sugCat.reused }
    ]
  };
}

function getCategoryIdField(ticketType) {
  switch (ticketType) {
    case 'securing': return 'category_securing_id';
    case 'license': return 'category_license_id';
    case 'autosecure': return 'category_autosecure_id';
    case 'suggestions': return 'category_suggestions_id';
    default: return 'category_securing_id';
  }
}

async function createTicketFlow({ guild, client, creatorUser, ticketType, createdByUser, manual = false }) {
  const typeInfo = TICKET_TYPES[ticketType];
  if (!typeInfo) {
    return { error: 'Invalid ticket category selected.' };
  }

  await guild.channels.fetch().catch(() => {});

  // Prevent duplicate open ticket of the same type for this creator
  const existingOpen = await getOpenTicketsByCreatorAndType(guild.id, creatorUser.id, ticketType);
  for (const old of existingOpen) {
    const ch = guild.channels.cache.get(old.channel_id) || await guild.channels.fetch(old.channel_id).catch(() => null);
    if (ch) {
      return {
        error: `You already have an open **${typeInfo.label}** ticket: <#${ch.id}>`,
        existingChannel: ch
      };
    } else {
      await updateTicketRecord(old.ticket_id, { status: 'deleted' });
    }
  }

  let cfg = await getTicketConfig(guild.id);
  const fieldName = getCategoryIdField(ticketType);
  const ensuredCat = await ensureCategory(guild, client.user.id, cfg?.[fieldName], typeInfo.categoryName);
  if (!cfg || cfg[fieldName] !== ensuredCat.channel.id) {
    cfg = await saveTicketConfig(guild.id, { [fieldName]: ensuredCat.channel.id });
  }

  const num = await nextTicketNumber(guild.id);
  const padded = String(num).padStart(4, '0');
  const ticketId = `TKT-${padded}`;
  const channelName = `${ticketType}-${padded}`;

  const overwrites = buildTicketChannelOverwrites(guild, client.user.id, creatorUser.id, [], false);
  const ticketChannel = await guild.channels.create({
    name: channelName,
    type: ChannelType.GuildText,
    parent: ensuredCat.channel.id,
    topic: `${ticketId} | ${typeInfo.label} | Creator: ${creatorUser.tag} (${creatorUser.id})`,
    permissionOverwrites: overwrites
  });

  const now = Date.now();
  const initialEvent = {
    action: manual ? 'manual_create' : 'created',
    actorId: createdByUser.id,
    targetId: creatorUser.id,
    note: manual ? `Manually opened by ${createdByUser.tag}` : `Selected ${typeInfo.label}`,
    ts: now
  };

  let ticket = await createTicketRecord({
    ticket_id: ticketId,
    guild_id: guild.id,
    channel_id: ticketChannel.id,
    creator_id: creatorUser.id,
    created_by_id: createdByUser.id,
    ticket_type: ticketType,
    category_id: ensuredCat.channel.id,
    status: 'open',
    assigned_staff: manual && createdByUser.id !== creatorUser.id ? [createdByUser.id] : [],
    added_users: [],
    removed_users: [],
    events: [initialEvent],
    created_at: now
  });

  const panelMsg = await ticketChannel.send(buildTicketChannelMessage(ticket));
  await panelMsg.pin().catch(() => {});
  ticket = await updateTicketRecord(ticketId, { panel_message_id: panelMsg.id });

  // Send a concise mention ping and remove nothing permanent from panel
  await ticketChannel.send({
    content: `<@${creatorUser.id}> Your **${typeInfo.label}** ticket (\`${ticketId}\`) has been opened.`
  }).catch(() => {});

  return { ticket, channel: ticketChannel };
}

async function refreshTicketPanelMessage(channel, ticket) {
  if (!ticket?.panel_message_id) return;
  const msg = await channel.messages.fetch(ticket.panel_message_id).catch(() => null);
  if (msg) {
    await msg.edit(buildTicketChannelMessage(ticket)).catch(() => {});
  }
}

async function closeTicketFlow(client, interaction, ticketId) {
  const ticket = await getTicketById(ticketId) || await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.reply(buildEphemeralNotice('Ticket Not Found', 'This channel is not registered in the ticket database.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff && interaction.user.id !== ticket.creator_id) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only the ticket creator or staff can close this ticket.', 0xef4444));
  }

  if (ticket.status === 'closed') {
    return interaction.reply(buildEphemeralNotice('Already Closed', `Ticket \`${ticket.ticket_id}\` is already closed.`));
  }

  await interaction.deferReply({ ephemeral: true });

  const channel = interaction.channel;
  const cfg = await getTicketConfig(interaction.guildId);
  const transcriptRes = await ensureTranscriptChannel(interaction.guild, client.user.id, cfg?.transcript_channel_id);
  if (!cfg || cfg.transcript_channel_id !== transcriptRes.channel.id) {
    await saveTicketConfig(interaction.guildId, { transcript_channel_id: transcriptRes.channel.id });
  }

  // Lock SendMessages for creator and added users while keeping staff access
  const closedOverwrites = buildTicketChannelOverwrites(
    interaction.guild,
    client.user.id,
    ticket.creator_id,
    ticket.added_users,
    true
  );
  await channel.permissionOverwrites.set(closedOverwrites);

  const updatedEvents = [
    ...ticket.events,
    { action: 'closed', actorId: interaction.user.id, targetId: null, note: 'Ticket closed & transcript saved', ts: Date.now() }
  ];
  const assignedStaff = staff && !ticket.assigned_staff.includes(interaction.user.id)
    ? [...ticket.assigned_staff, interaction.user.id]
    : ticket.assigned_staff;

  const preTranscriptTicket = await updateTicketRecord(ticket.ticket_id, {
    status: 'closed',
    closed_by: interaction.user.id,
    closed_at: Date.now(),
    assigned_staff: assignedStaff,
    events: updatedEvents
  });

  const tr = await generateAndSaveTranscript({
    client,
    channel,
    ticket: preTranscriptTicket,
    transcriptChannel: transcriptRes.channel,
    closedByUser: interaction.user
  });

  const finalTicket = await updateTicketRecord(ticket.ticket_id, {
    transcript_saved: true,
    transcript_message_id: tr.messageId
  });

  await refreshTicketPanelMessage(channel, finalTicket);

  await channel.send({
    content: `${emojiText('lock')} Ticket \`${ticket.ticket_id}\` was closed by <@${interaction.user.id}>. Transcript archived in <#${transcriptRes.channel.id}>.`
  }).catch(() => {});

  return interaction.editReply(
    buildEphemeralNotice('Ticket Closed', `Ticket \`${ticket.ticket_id}\` is now closed and its HTML transcript was saved to <#${transcriptRes.channel.id}>.`, 0x22c55e)
  );
}

async function reopenTicketFlow(client, interaction, ticketId) {
  const ticket = await getTicketById(ticketId) || await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.reply(buildEphemeralNotice('Ticket Not Found', 'This channel is not registered in the ticket database.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff && interaction.user.id !== ticket.creator_id) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only staff or the ticket creator can reopen this ticket.', 0xef4444));
  }

  if (ticket.status === 'open') {
    return interaction.reply(buildEphemeralNotice('Already Open', `Ticket \`${ticket.ticket_id}\` is already open.`));
  }

  await interaction.deferReply({ ephemeral: true });

  const openOverwrites = buildTicketChannelOverwrites(
    interaction.guild,
    client.user.id,
    ticket.creator_id,
    ticket.added_users,
    false
  );
  await interaction.channel.permissionOverwrites.set(openOverwrites);

  const reopened = await appendTicketEvent(ticket.ticket_id, 'reopened', interaction.user.id, null, 'Ticket reopened');
  const updated = await updateTicketRecord(ticket.ticket_id, {
    status: 'open',
    closed_by: null,
    closed_at: null,
    events: reopened.events
  });

  await refreshTicketPanelMessage(interaction.channel, updated);

  await interaction.channel.send({
    content: `${emojiText('refresh')} Ticket \`${ticket.ticket_id}\` was reopened by <@${interaction.user.id}>.`
  }).catch(() => {});

  return interaction.editReply(
    buildEphemeralNotice('Ticket Reopened', `Ticket \`${ticket.ticket_id}\` has been reopened and permissions restored.`, 0x22c55e)
  );
}

async function deleteTicketPromptFlow(client, interaction, ticketId) {
  const ticket = await getTicketById(ticketId) || await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.reply(buildEphemeralNotice('Ticket Not Found', 'This channel is not registered in the ticket database.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only configured staff/admins can permanently delete tickets.', 0xef4444));
  }

  return interaction.reply(buildDeleteConfirmMessage(ticket.ticket_id));
}

async function deleteTicketConfirmFlow(client, interaction, ticketId) {
  const ticket = await getTicketById(ticketId) || await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.update(buildEphemeralNotice('Ticket Not Found', 'This ticket no longer exists.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only configured staff/admins can permanently delete tickets.', 0xef4444));
  }

  await interaction.deferUpdate();

  const channel = interaction.channel;
  const cfg = await getTicketConfig(interaction.guildId);
  const transcriptRes = await ensureTranscriptChannel(interaction.guild, client.user.id, cfg?.transcript_channel_id);

  // Never permanently delete without a saved transcript first
  let latestTicket = await appendTicketEvent(ticket.ticket_id, 'deleted', interaction.user.id, null, 'Permanent deletion initiated');
  if (!latestTicket.transcript_saved) {
    const tr = await generateAndSaveTranscript({
      client,
      channel,
      ticket: latestTicket,
      transcriptChannel: transcriptRes.channel,
      closedByUser: interaction.user
    });
    if (!tr?.success) {
      return interaction.editReply(buildEphemeralNotice('Deletion Aborted', 'Failed to generate and save transcript. Channel was not deleted.', 0xef4444));
    }
    latestTicket = await updateTicketRecord(ticket.ticket_id, {
      transcript_saved: true,
      transcript_message_id: tr.messageId,
      closed_by: interaction.user.id,
      closed_at: tr.closedAt
    });
  }

  await updateTicketRecord(ticket.ticket_id, { status: 'deleted' });

  await interaction.editReply(
    buildEphemeralNotice('Deleting Ticket', `Transcript verified in <#${transcriptRes.channel.id}>. Deleting channel now...`, 0xef4444)
  ).catch(() => {});

  setTimeout(() => {
    channel.delete(`Ticket ${ticket.ticket_id} deleted by ${interaction.user.tag}`).catch(() => {});
  }, 1500);
}

async function addUserToTicketFlow(client, interaction, targetUser) {
  const ticket = await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.reply(buildEphemeralNotice('Not a Ticket Channel', 'This command can only be used inside an active ticket channel.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff && interaction.user.id !== ticket.creator_id) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only staff or the ticket creator can add users to this ticket.', 0xef4444));
  }

  if (targetUser.id === ticket.creator_id || ticket.added_users.includes(targetUser.id)) {
    return interaction.reply(buildEphemeralNotice('Already Added', `<@${targetUser.id}> already has access to this ticket.`));
  }

  const isClosed = ticket.status === 'closed';
  await interaction.channel.permissionOverwrites.edit(targetUser.id, {
    ViewChannel: true,
    ReadMessageHistory: true,
    AttachFiles: true,
    SendMessages: !isClosed
  });

  const nextAdded = [...ticket.added_users, targetUser.id];
  const nextRemoved = ticket.removed_users.filter(id => id !== targetUser.id);
  const withEvent = await appendTicketEvent(ticket.ticket_id, 'user_added', interaction.user.id, targetUser.id, `Added ${targetUser.tag}`);
  const updated = await updateTicketRecord(ticket.ticket_id, {
    added_users: nextAdded,
    removed_users: nextRemoved,
    events: withEvent.events
  });

  await refreshTicketPanelMessage(interaction.channel, updated);

  await interaction.channel.send({
    content: `${emojiText('plus')} <@${targetUser.id}> was added to the ticket by <@${interaction.user.id}>.`
  }).catch(() => {});

  return interaction.reply(
    buildEphemeralNotice('User Added', `Granted <@${targetUser.id}> access to \`${ticket.ticket_id}\`.`, 0x22c55e)
  );
}

async function removeUserFromTicketFlow(client, interaction, targetUser) {
  const ticket = await getTicketByChannel(interaction.channelId);
  if (!ticket) {
    return interaction.reply(buildEphemeralNotice('Not a Ticket Channel', 'This command can only be used inside an active ticket channel.', 0xef4444));
  }

  const staff = await isTicketStaff(interaction.member, interaction.guild);
  if (!staff) {
    return interaction.reply(buildEphemeralNotice('Permission Denied', 'Only staff can remove users from tickets.', 0xef4444));
  }

  if (targetUser.id === ticket.creator_id) {
    return interaction.reply(buildEphemeralNotice('Cannot Remove Creator', 'The ticket creator cannot be removed from their own ticket.', 0xef4444));
  }

  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (targetMember && await isTicketStaff(targetMember, interaction.guild)) {
    return interaction.reply(buildEphemeralNotice('Cannot Remove Admin/Staff', 'Configured admin/staff members cannot be removed with `/remove`.', 0xef4444));
  }

  await interaction.channel.permissionOverwrites.delete(targetUser.id).catch(async () => {
    await interaction.channel.permissionOverwrites.edit(targetUser.id, {
      ViewChannel: false,
      SendMessages: false
    });
  });

  const nextAdded = ticket.added_users.filter(id => id !== targetUser.id);
  const nextRemoved = [...new Set([...ticket.removed_users, targetUser.id])];
  const withEvent = await appendTicketEvent(ticket.ticket_id, 'user_removed', interaction.user.id, targetUser.id, `Removed ${targetUser.tag}`);
  const updated = await updateTicketRecord(ticket.ticket_id, {
    added_users: nextAdded,
    removed_users: nextRemoved,
    events: withEvent.events
  });

  await refreshTicketPanelMessage(interaction.channel, updated);

  await interaction.channel.send({
    content: `${emojiText('minus')} <@${targetUser.id}> was removed from the ticket by <@${interaction.user.id}>.`
  }).catch(() => {});

  return interaction.reply(
    buildEphemeralNotice('User Removed', `Removed <@${targetUser.id}> from \`${ticket.ticket_id}\`.`, 0x22c55e)
  );
}

module.exports = {
  isTicketStaff,
  setupTicketSystem,
  createTicketFlow,
  closeTicketFlow,
  reopenTicketFlow,
  deleteTicketPromptFlow,
  deleteTicketConfirmFlow,
  addUserToTicketFlow,
  removeUserFromTicketFlow
};
