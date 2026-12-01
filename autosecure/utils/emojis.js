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
  cross: { name: "nova_cross", id: "1577318953460437179", fallback: "❌" }
};

function btnEmoji(key) {
  const entry = CUSTOM_EMOJIS[key];
  if (!entry) return undefined;
  return { id: entry.id, name: entry.name };
}

function emojiText(key) {
  const entry = CUSTOM_EMOJIS[key];
  if (!entry) return "";
  return `<:${entry.name}:${entry.id}>`;
}

module.exports = {
  CUSTOM_EMOJIS,
  btnEmoji,
  emojiText
};
