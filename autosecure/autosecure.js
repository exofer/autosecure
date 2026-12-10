const discord = require("discord.js");
const eventHandler = require("./Handlers/eventHandler");
const { queryParams } = require("../db/database.js");
const { ActivityType } = require("discord.js");
const { tablesbotnumber } = require("../db/gettablesarray.js")
const { injectBotNumber } = require("../db/injectBotNumber.js");

module.exports = async (token, username, d = 1, dmmode = false) => {
try {
    const preRows = await queryParams('SELECT * FROM autosecure WHERE user_id = ? AND botnumber = ?', [username, d]).catch(() => []);
    const preRow = preRows?.[0] || {};
    let preExtra = {};
    try { preExtra = preRow.extra_settings ? JSON.parse(preRow.extra_settings) : {}; } catch (_) {}

    const intents = [discord.GatewayIntentBits.Guilds];
    if (dmmode) {
      intents.push(discord.GatewayIntentBits.DirectMessages, discord.GatewayIntentBits.MessageContent, discord.GatewayIntentBits.GuildMessages);
    } else {
      if (preExtra.intent_members || preExtra.welcome_enabled || preExtra.member_count_channel) {
        intents.push(discord.GatewayIntentBits.GuildMembers);
      }
      if (preExtra.intent_presence) intents.push(discord.GatewayIntentBits.GuildPresences);
      if (preExtra.intent_message) intents.push(discord.GatewayIntentBits.GuildMessages, discord.GatewayIntentBits.MessageContent);
    }

    const clientOptions = {
      intents,
      partials: dmmode ? [
        discord.Partials.Channel
      ] : []
    };

    /*
    Initialize Client with new botnumber
    */
    const client = new discord.Client(clientOptions);
    client.username = username;
    client.botnumber = d; 
    client.isuserbot = true;



/*
    Multiple botfix (safely scopes queries to the bot's botnumber slot)
*/

client.queryParams = async (query, params = [], method = "all") => {
  const allowed = tablesbotnumber();
  const scoped = injectBotNumber(query, params, client.botnumber, allowed);

  try {
    const result = await queryParams(scoped.query, scoped.params, method);
    return result;
  } catch (error) {
    console.error(`[Bot ${client.botnumber}] Query error:`, error);
    throw error;
  }
};

    const botRows = await client.queryParams("SELECT * FROM autosecure WHERE user_id = ?", [username]);
    const botRow = botRows?.[0] || preRow || {};
    let botExtra = {};
    try { botExtra = botRow.extra_settings ? JSON.parse(botRow.extra_settings) : {}; } catch (_) {}

    let activityData = null;
    if (botRow.activity) {
      try {
        activityData = JSON.parse(botRow.activity);
      } catch (_) {
        activityData = {
          activity: botExtra.activity_type || 'Playing',
          activityData: String(botRow.activity),
          visibility: 'online'
        };
      }
    }

    if (activityData) {

      const activityMap = {
        "Playing": ActivityType.Playing,
        "Streaming": ActivityType.Streaming,
        "Competing": ActivityType.Competing,
        "Listening": ActivityType.Listening,
        "Watching": ActivityType.Watching,
      };

      client.once("ready", async () => {
        try {
          const selectedActivity = activityData?.activity ? activityMap[activityData.activity] : ActivityType.Playing;
          const activityName = activityData?.activityData || null;
          const visibility = activityData?.visibility || 'online';

          if (selectedActivity && activityName) {
            await client.user.setPresence({
              activities: [{
                name: activityName,
                type: selectedActivity,
              }],
              status: visibility
            });
          } else {
            await client.user.setPresence({
              status: visibility,
              activities: []
            });
          }
        } catch (error) {
          console.error(`[Bot ${client.botnumber}] Error setting presence:`, error);
        }
      });
    }

    const updateMemberCountChannel = async (guild, ex) => {
      if (!ex?.member_count_channel || !guild) return;
      try {
        const ch = guild.channels.cache.get(ex.member_count_channel) || await guild.channels.fetch(ex.member_count_channel).catch(() => null);
        if (ch && ch.isVoiceBased?.() && typeof ch.setName === 'function') {
          await ch.setName(`Members: ${guild.memberCount}`).catch(() => {});
        }
      } catch (_) {}
    };

    client.on("guildMemberAdd", async (member) => {
      try {
        const rows = await client.queryParams("SELECT * FROM autosecure WHERE user_id = ?", [username]);
        const cfg = rows?.[0] || {};
        let ex = {};
        try { ex = cfg.extra_settings ? JSON.parse(cfg.extra_settings) : {}; } catch (_) {}

        await updateMemberCountChannel(member.guild, ex);

        if (ex.welcome_enabled) {
          const chId = cfg.notification_channel || member.guild.systemChannelId;
          const ch = chId ? (member.guild.channels.cache.get(chId) || await member.guild.channels.fetch(chId).catch(() => null)) : null;
          if (ch && ch.isTextBased?.()) {
            const emb = new discord.EmbedBuilder()
              .setColor(0xF06BCB)
              .setTitle(`Welcome to ${member.guild.name}`)
              .setDescription(`Hey <@${member.id}>, welcome! You are member **#${member.guild.memberCount}**.`)
              .setThumbnail(member.user.displayAvatarURL({ size: 256 }));
            await ch.send({ embeds: [emb] }).catch(() => {});
          }
        }

        if (ex.after_join_action && ex.after_join_action !== 'none' && ex.verified_role) {
          const verifiedRoleId = String(ex.verified_role);
          const action = ex.after_join_action;
          setTimeout(async () => {
            try {
              const fresh = await member.guild.members.fetch(member.id).catch(() => null);
              if (!fresh || fresh.roles.cache.has(verifiedRoleId)) return;
              if (action === 'kick' && fresh.kickable) {
                await fresh.kick('Did not verify within grace period').catch(() => {});
              } else if (action === 'ban' && fresh.bannable) {
                await fresh.ban({ reason: 'Did not verify within grace period' }).catch(() => {});
              } else if (action === 'timeout' && fresh.moderatable) {
                await fresh.timeout(10 * 60 * 1000, 'Did not verify within grace period').catch(() => {});
              }
            } catch (_) {}
          }, 15 * 60 * 1000);
        }
      } catch (_) {}
    });

    client.on("guildMemberRemove", async (member) => {
      try {
        const rows = await client.queryParams("SELECT * FROM autosecure WHERE user_id = ?", [username]);
        const cfg = rows?.[0] || {};
        let ex = {};
        try { ex = cfg.extra_settings ? JSON.parse(cfg.extra_settings) : {}; } catch (_) {}
        await updateMemberCountChannel(member.guild, ex);
      } catch (_) {}
    });

    // Periodic unclaimed digest & auto-ping scheduler
    client._lastUnclaimedDigestAt = 0;
    const digestTimer = setInterval(async () => {
      try {
        if (!client.isReady?.()) return;
        const rows = await client.queryParams("SELECT * FROM autosecure WHERE user_id = ?", [username]);
        const cfg = rows?.[0];
        if (!cfg) return;
        let ex = {};
        try { ex = cfg.extra_settings ? JSON.parse(cfg.extra_settings) : {}; } catch (_) {}
        if (!ex.unclaimed_channel && !(ex.auto_ping && ex.auto_ping_channel)) return;
        const intervalHours = Math.max(1, Number(ex.unclaimed_interval) || 6);
        const now = Date.now();
        if (now - client._lastUnclaimedDigestAt < intervalHours * 3600 * 1000) return;

        const cntRow = await client.queryParams(
          "SELECT COUNT(*) AS cnt FROM unclaimed WHERE user_id = ?",
          [username],
          "get"
        ).catch(() => ({ cnt: 0 }));
        const unclaimedCount = Number(cntRow?.cnt || 0);
        if (unclaimedCount <= 0) return;
        client._lastUnclaimedDigestAt = now;

        const targetId = ex.unclaimed_channel || ex.auto_ping_channel;
        const ch = await client.channels.fetch(String(targetId)).catch(() => null);
        if (ch && ch.isTextBased?.()) {
          const emb = new discord.EmbedBuilder()
            .setColor(0xF06BCB)
            .setTitle("Unclaimed Accounts Digest")
            .setDescription(`There are currently **${unclaimedCount}** unclaimed account(s) waiting to be claimed with \`/claim\`.`)
            .setTimestamp();
          await ch.send({ embeds: [emb] }).catch(() => {});
        }
      } catch (_) {}
    }, 5 * 60 * 1000);
    if (typeof digestTimer.unref === "function") digestTimer.unref();

    eventHandler(client, token);
    await client.login(token);
    return client;
} catch (e) {
  if (String(e).includes("[TokenInvalid]")) {
    console.log("Invalid token");
    return;
  }
  console.error("Initialization error:", e);
  return false;
}

};