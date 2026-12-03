const axios = require("axios");

const CUSTOM_EMOJIS = {
  shield: { name: "nova_shield", id: "1577318913836978287", fallback: "🛡️" },
  mail: { name: "nova_mail", id: "1577318916999356496", fallback: "📧" },
  key: { name: "nova_key", id: "1577318919436374078", fallback: "🔑" },
  download: { name: "nova_download", id: "1577318921986646136", fallback: "📥" },
  refresh: { name: "nova_refresh", id: "1577318925027512321", fallback: "🔄" },
  bell: { name: "nova_bell", id: "1577318927606751307", fallback: "🔔" },
  plus: { name: "nova_plus", id: "1577318930673041448", fallback: "➕" },
  minus: { name: "nova_minus", id: "1577318932719865857", fallback: "➖" },
  first: { name: "nova_first", id: "1577318935794028596", fallback: "⏪" },
  prev: { name: "nova_prev", id: "1577318937857884172", fallback: "◀️" },
  next: { name: "nova_next", id: "1577318940659556443", fallback: "➡️" },
  last: { name: "nova_last", id: "1577318943088185464", fallback: "⏩" },
  search: { name: "nova_search", id: "1577318945797574758", fallback: "🔍" },
  ticket: { name: "nova_ticket", id: "1577318948070760540", fallback: "🎫" },
  check: { name: "nova_check", id: "1577318951170609255", fallback: "✅" },
  cross: { name: "nova_cross", id: "1577318953460437179", fallback: "❌" },
  clock: { name: "nova_clock", id: "1577326571398897684", fallback: "⏳" },
  lock: { name: "nova_lock", id: "1577326574062010458", fallback: "🔒" },
  card: { name: "nova_card", id: "1577326576532455684", fallback: "💳" },
  device: { name: "nova_device", id: "1577326580777230346", fallback: "🖥️" },
  globe: { name: "nova_globe", id: "1577326596979949618", fallback: "🌐" },
  wallet: { name: "nova_wallet", id: "1577326602981744832", fallback: "💸" },
  sword: { name: "nova_sword", id: "1577326606173741211", fallback: "⚔️" },
  bed: { name: "nova_bed", id: "1577326617074597999", fallback: "🛏️" },
  island: { name: "nova_island", id: "1577326619872198676", fallback: "🏝️" },
  cloud: { name: "nova_cloud", id: "1577326622372008100", fallback: "☁️" },
  trophy: { name: "nova_trophy", id: "1577326630911746179", fallback: "🏆" },
  edit: { name: "nova_edit", id: "1577326674838556842", fallback: "📝" },
  help: { name: "nova_help", id: "1577326677447409676", fallback: "❓" },
  terminal: { name: "nova_terminal", id: "1577326680245014609", fallback: "⌨️" },
  warn: { name: "nova_warn", id: "1577329664878448740", fallback: "⚠️" },
  arrow: { name: "nova_arrow", id: "1577329667344572532", fallback: "➡️" },
  user: { name: "nova_user", id: "1577329670527914096", fallback: "👤" }
};

const MAINBOT_APP_ID = "1497847149738590268";
const botEmojiMap = new Map(); // appId -> { [key]: { id, name } }
const keyByName = Object.fromEntries(
  Object.entries(CUSTOM_EMOJIS).map(([k, v]) => [v.name, k])
);

async function syncBotEmojis(client) {
  const appId = client?.user?.id;
  const token = client?.token;
  if (!appId || !token) return;

  if (appId === MAINBOT_APP_ID) {
    botEmojiMap.set(appId, CUSTOM_EMOJIS);
    return;
  }

  try {
    const existingRes = await axios.get(
      `https://discord.com/api/v10/applications/${appId}/emojis`,
      { headers: { Authorization: `Bot ${token}` }, timeout: 15000 }
    );
    const existingItems = existingRes?.data?.items || [];
    const byName = new Map(existingItems.map((e) => [e.name, e]));
    const resolved = {};

    for (const [key, entry] of Object.entries(CUSTOM_EMOJIS)) {
      const found = byName.get(entry.name);
      if (found) {
        resolved[key] = { id: found.id, name: found.name, fallback: entry.fallback };
        continue;
      }

      try {
        const imgRes = await axios.get(
          `https://cdn.discordapp.com/emojis/${entry.id}.png?size=128&quality=lossless`,
          { responseType: "arraybuffer", timeout: 15000 }
        );
        const b64 = Buffer.from(imgRes.data).toString("base64");
        const created = await axios.post(
          `https://discord.com/api/v10/applications/${appId}/emojis`,
          { name: entry.name, image: `data:image/png;base64,${b64}` },
          { headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" }, timeout: 15000 }
        );
        if (created?.data?.id) {
          resolved[key] = { id: created.data.id, name: created.data.name, fallback: entry.fallback };
        }
        await new Promise((r) => setTimeout(r, 150));
      } catch (uploadErr) {
        console.warn(`[EMOJIS] Failed syncing ${entry.name} for bot ${appId}:`, uploadErr?.response?.data || uploadErr.message);
      }
    }

    botEmojiMap.set(appId, resolved);
    console.log(`[EMOJIS] Synced ${Object.keys(resolved).length}/${Object.keys(CUSTOM_EMOJIS).length} Nova emojis for bot ${appId}`);
  } catch (err) {
    console.error(`[EMOJIS] Could not sync emojis for bot ${appId}:`, err?.response?.data || err.message);
  }
}

function resolveEntry(key, client = null) {
  const base = CUSTOM_EMOJIS[key];
  if (!base) return null;

  const appId = client?.user?.id;
  if (appId && appId !== MAINBOT_APP_ID) {
    const appEmojis = botEmojiMap.get(appId);
    if (appEmojis && appEmojis[key]) {
      return appEmojis[key];
    }
    return { id: null, name: base.name, fallback: base.fallback };
  }
  return base;
}

function btnEmoji(key, client = null) {
  const entry = resolveEntry(key, client);
  if (!entry) return undefined;
  if (!entry.id) return entry.fallback;
  return { id: entry.id, name: entry.name };
}

function emojiText(key, client = null) {
  const entry = resolveEntry(key, client);
  if (!entry) return "";
  if (!entry.id) return entry.fallback || "";
  return `<:${entry.name}:${entry.id}>`;
}

function remapEmojiString(str, client) {
  if (typeof str !== "string" || !str.includes("nova_")) return str;
  const appId = client?.user?.id;
  if (!appId || appId === MAINBOT_APP_ID) return str;

  return str.replace(/<:(nova_[a-z0-9_]+):(\d+)>/g, (full, name) => {
    const key = keyByName[name];
    if (!key) return full;
    return emojiText(key, client);
  });
}

function remapBotEmojis(obj, client) {
  const appId = client?.user?.id;
  if (!obj || !appId || appId === MAINBOT_APP_ID) return obj;

  if (typeof obj === "string") return remapEmojiString(obj, client);
  if (Array.isArray(obj)) return obj.map((item) => remapBotEmojis(item, client));
  if (typeof obj === "object") {
    if (obj.id && obj.name && keyByName[obj.name]) {
      return btnEmoji(keyByName[obj.name], client);
    }
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = remapBotEmojis(v, client);
    }
    return out;
  }
  return obj;
}

module.exports = {
  CUSTOM_EMOJIS,
  btnEmoji,
  emojiText,
  syncBotEmojis,
  remapBotEmojis,
};
