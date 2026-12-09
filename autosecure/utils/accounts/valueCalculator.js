/**
 * Unified Account Value Calculator (USD)
 * Used by both the Discord bot and the Web Dashboard.
 */

const STARTING_PRICE = 4.75;
const THREE_LETTER_BONUS = 60;

const RANK_PRICES = {
  VIP: 1,
  'VIP+': 1.5,
  MVP: 2.5,
  'MVP+': 6,
  'MVP++': 6,
  YOUTUBE: 600,
};

const GIFTED_CONFIG = {
  perRankFirst100: 0.4,
  bonusAt100: 90,
  perRankAfter100: 0.2,
};

const SKYBLOCK_MULTIPLIERS = {
  networth: 1,
  skills: 0,
  catacombs: 0,
};

const DONUT_SMP_CONFIG = {
  perDay: 0.5,
  perMillionCoins: 0.04,
  plusBonus: 5,
};

const CAPE_PRICES = {
  'Minecon 2016': 1000,
  'Minecon 2015': 800,
  'Minecon 2013': 800,
  'Minecon 2012': 2000,
  'Minecon 2011': 2000,
  Cobalt: 100000,
  Crafter: 150,
  "Founder's": 10,
  'Minecraft Experience': 15,
  Mojang: 50000,
  'Mojang Classic': 60000,
  'Mojang Studios': 50000,
  'Mojira Moderator': 30000,
  'Moonlight Trail': 30,
  'Realms Mapmaker': 800,
  Scrolls: 100000,
  Translator: 30000,
};

function normalizeRank(rawRank) {
  if (!rawRank || typeof rawRank !== 'string') return 'None';
  const cleaned = rawRank.trim().toUpperCase().replace(/[\[\]]/g, '');
  if (cleaned === 'NONE' || cleaned === 'DEFAULT' || cleaned === '') return 'None';
  if (cleaned === 'VIP_PLUS') return 'VIP+';
  if (cleaned === 'MVP_PLUS') return 'MVP+';
  if (cleaned === 'SUPERSTAR' || cleaned === 'MVP_PLUS_PLUS') return 'MVP++';
  if (cleaned === 'YOUTUBER') return 'YOUTUBE';
  return RANK_PRICES[cleaned] !== undefined ? cleaned : rawRank.trim();
}

function normalizeCapeName(rawCape) {
  if (!rawCape) return null;
  const s = String(rawCape).trim();
  if (!s || s.toLowerCase() === 'none') return null;

  const low = s.toLowerCase().replace(/[’`]/g, "'");
  if (low.includes('minecon') && low.includes('2016')) return 'Minecon 2016';
  if (low.includes('minecon') && low.includes('2015')) return 'Minecon 2015';
  if (low.includes('minecon') && low.includes('2013')) return 'Minecon 2013';
  if (low.includes('minecon') && low.includes('2012')) return 'Minecon 2012';
  if (low.includes('minecon') && low.includes('2011')) return 'Minecon 2011';
  if (low.includes('cobalt')) return 'Cobalt';
  if (low.includes('crafter')) return 'Crafter';
  if (low.includes("founder's") || low.includes('founders') || low === 'founder') return "Founder's";
  if (low.includes('minecraft experience') || low === 'experience') return 'Minecraft Experience';
  if (low.includes('mojang classic')) return 'Mojang Classic';
  if (low.includes('mojang studios')) return 'Mojang Studios';
  if (low === 'mojang' || low.includes('mojang cape')) return 'Mojang';
  if (low.includes('mojira')) return 'Mojira Moderator';
  if (low.includes('moonlight')) return 'Moonlight Trail';
  if (low.includes('realms') || low.includes('mapmaker')) return 'Realms Mapmaker';
  if (low.includes('scrolls')) return 'Scrolls';
  if (low.includes('translator')) return 'Translator';

  // Exact key match fallback
  for (const key of Object.keys(CAPE_PRICES)) {
    if (key.toLowerCase() === low) return key;
  }
  return null;
}

function parseCapesInput(capes) {
  if (!capes) return [];
  if (Array.isArray(capes)) {
    return capes.flatMap((c) => {
      if (typeof c === 'string') return [c];
      if (c && typeof c === 'object') return [c.alias || c.name || c.id || ''];
      return [];
    }).filter(Boolean);
  }
  if (typeof capes === 'string') {
    const trimmed = capes.trim();
    if (!trimmed || trimmed === 'None' || trimmed === '[]') return [];
    if (trimmed.startsWith('[')) {
      try {
        return parseCapesInput(JSON.parse(trimmed));
      } catch (_) {}
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

function extractSkyblockNetworthCoins(input) {
  if (typeof input === 'number' && !Number.isNaN(input)) return Math.max(0, input);
  if (!input || typeof input !== 'object') return 0;

  // statsMsg shape: stats.skyblock = { networth: { unsoulbound, total } }
  if (input.networth && typeof input.networth === 'object') {
    return Number(input.networth.unsoulbound ?? input.networth.total ?? 0) || 0;
  }
  // Array shape: stats.skyblock = [{ current: true, networth: 123456 }]
  if (Array.isArray(input)) {
    const current = input.find((p) => p && p.current === true) || input[0];
    if (!current) return 0;
    if (typeof current.networth === 'object') {
      return Number(current.networth.unsoulbound ?? current.networth.total ?? 0) || 0;
    }
    return Number(current.networth) || 0;
  }
  return Number(input.networth) || 0;
}

function isValidMinecraftAccount(ownsmc, username) {
  if (ownsmc !== undefined && ownsmc !== null && ownsmc !== '') {
    const o = String(ownsmc).trim().toLowerCase();
    if (
      o === 'false' ||
      o === '0' ||
      o === 'no' ||
      o === 'no mc' ||
      o === 'no minecraft' ||
      o === 'no minecraft!' ||
      o === 'none' ||
      o === 'unknown' ||
      o === 'n/a' ||
      o.includes('failed')
    ) {
      return false;
    }
  }

  const u = String(username || '').trim().toLowerCase();
  if (
    u === 'no minecraft!' ||
    u === 'no minecraft' ||
    u === 'no mc' ||
    u === 'unknown' ||
    u === 'none' ||
    u === 'n/a' ||
    u === 'null' ||
    u === 'undefined'
  ) {
    return false;
  }

  return true;
}

/**
 * Calculate account USD value from account/stats attributes.
 * @param {Object} params
 * @returns {{ totalUsd: number, breakdown: Object, items: Array<{label: string, amount: number}> }}
 */
function calculateAccountValue(params = {}) {
  const {
    username = '',
    ownsmc,
    hasMinecraft,
    rank = 'None',
    gifted = 0,
    skyblockNetworth = 0,
    skyblockSkills = 0,
    skyblockCatacombs = 0,
    capes = [],
    donutDays = 0,
    donutCoinsMillions = 0,
    donutPlus = false,
  } = params;

  const cleanUser = String(username || '').trim();
  const validMc =
    hasMinecraft !== false &&
    isValidMinecraftAccount(ownsmc, cleanUser) &&
    !(hasMinecraft === undefined && ownsmc !== undefined && !ownsmc) &&
    !(ownsmc !== undefined && !cleanUser);

  if (!validMc || (ownsmc !== undefined && !cleanUser)) {
    return {
      totalUsd: 0,
      breakdown: {
        startingPrice: 0,
        threeLetterBonus: 0,
        rank: 'None',
        rankValue: 0,
        giftedCount: 0,
        giftedValue: 0,
        skyblockNetworthCoins: 0,
        skyblockNetworthValue: 0,
        skyblockSkillsValue: 0,
        skyblockCatacombsValue: 0,
        donutDays: 0,
        donutCoinsMillions: 0,
        donutPlus: false,
        donutTotalValue: 0,
        matchedCapes: [],
        capesValue: 0,
        noMinecraft: true,
      },
      items: [{ label: 'No Minecraft Account', amount: 0 }],
    };
  }

  const items = [];
  const baseValue = STARTING_PRICE;
  items.push({ label: 'Starting Price', amount: baseValue });

  const isThreeLetter = cleanUser.length === 3 && /^[a-zA-Z0-9_]{3}$/.test(cleanUser);
  const threeLetterValue = isThreeLetter ? THREE_LETTER_BONUS : 0;
  if (threeLetterValue > 0) {
    items.push({ label: `3-Letter IGN (${cleanUser})`, amount: threeLetterValue });
  }

  const normalizedRank = normalizeRank(rank);
  const rankValue = RANK_PRICES[normalizedRank] || 0;
  if (rankValue > 0) {
    items.push({ label: `Hypixel Rank (${normalizedRank})`, amount: rankValue });
  }

  const giftedCount = Math.max(0, Math.floor(Number(gifted) || 0));
  let giftedValue = 0;
  if (giftedCount > 0) {
    const first100 = Math.min(giftedCount, 100);
    giftedValue += first100 * GIFTED_CONFIG.perRankFirst100;
    if (giftedCount >= 100) {
      giftedValue += GIFTED_CONFIG.bonusAt100;
    }
    if (giftedCount > 100) {
      giftedValue += (giftedCount - 100) * GIFTED_CONFIG.perRankAfter100;
    }
    giftedValue = Math.round(giftedValue * 100) / 100;
    items.push({ label: `Ranks Gifted (${giftedCount})`, amount: giftedValue });
  }

  const nwCoins = extractSkyblockNetworthCoins(skyblockNetworth);
  const rawNetworthUsd = nwCoins > 10_000_000_000
    ? (nwCoins * 0.0225) / 1_000_000
    : (nwCoins * 0.0275) / 1_000_000;
  const skyblockNetworthValue = Math.round(rawNetworthUsd * SKYBLOCK_MULTIPLIERS.networth * 100) / 100;
  if (skyblockNetworthValue > 0) {
    items.push({ label: 'SkyBlock Networth (×1)', amount: skyblockNetworthValue });
  }

  // Explicitly configured multipliers (×0)
  const skyblockSkillsValue = (Number(skyblockSkills) || 0) * SKYBLOCK_MULTIPLIERS.skills;
  const skyblockCatacombsValue = (Number(skyblockCatacombs) || 0) * SKYBLOCK_MULTIPLIERS.catacombs;

  const days = Math.max(0, Number(donutDays) || 0);
  const donutCoinsM = Math.max(0, Number(donutCoinsMillions) || 0);
  const hasDonutPlus = Boolean(donutPlus);

  const donutDaysValue = Math.round(days * DONUT_SMP_CONFIG.perDay * 100) / 100;
  const donutCoinsValue = Math.round(donutCoinsM * DONUT_SMP_CONFIG.perMillionCoins * 100) / 100;
  const donutPlusValue = hasDonutPlus ? DONUT_SMP_CONFIG.plusBonus : 0;
  const donutTotalValue = Math.round((donutDaysValue + donutCoinsValue + donutPlusValue) * 100) / 100;
  if (donutDaysValue > 0) items.push({ label: `Donut SMP Playtime (${days}d)`, amount: donutDaysValue });
  if (donutCoinsValue > 0) items.push({ label: `Donut SMP Coins (${donutCoinsM}M)`, amount: donutCoinsValue });
  if (donutPlusValue > 0) items.push({ label: 'Donut SMP+ Bonus', amount: donutPlusValue });

  const parsedCapes = parseCapesInput(capes);
  const matchedCapes = [];
  const seenCanonicalCapes = new Set();
  let capesValue = 0;

  for (const rawCape of parsedCapes) {
    const canonical = normalizeCapeName(rawCape);
    if (canonical && !seenCanonicalCapes.has(canonical)) {
      seenCanonicalCapes.add(canonical);
      const price = CAPE_PRICES[canonical] || 0;
      if (price > 0) {
        capesValue += price;
        matchedCapes.push({ name: canonical, price });
        items.push({ label: `Cape: ${canonical}`, amount: price });
      }
    }
  }

  const totalUsd = Math.round(
    (
      baseValue +
      threeLetterValue +
      rankValue +
      giftedValue +
      skyblockNetworthValue +
      skyblockSkillsValue +
      skyblockCatacombsValue +
      donutTotalValue +
      capesValue
    ) * 100
  ) / 100;

  return {
    totalUsd,
    breakdown: {
      startingPrice: baseValue,
      threeLetterBonus: threeLetterValue,
      rank: normalizedRank,
      rankValue,
      giftedCount,
      giftedValue,
      skyblockNetworthCoins: nwCoins,
      skyblockNetworthValue,
      skyblockSkillsValue,
      skyblockCatacombsValue,
      donutDays: days,
      donutCoinsMillions: donutCoinsM,
      donutPlus: hasDonutPlus,
      donutTotalValue,
      matchedCapes,
      capesValue,
    },
    items,
  };
}

/**
 * Convenience helper for DB account rows / stats JSON.
 */
function calculateAccountValueFromRecord(account = {}, stats = null, extra = null) {
  const parsedStats = stats || (typeof account.stats_id === 'string' && account.stats_id !== 'null'
    ? (() => { try { return JSON.parse(account.stats_id); } catch (_) { return null; } })()
    : null);

  const capes = [];
  if (extra?.capes) capes.push(...parseCapesInput(extra.capes));
  if (account.extra_capes) capes.push(...parseCapesInput(account.extra_capes));
  if (account.capes) capes.push(...parseCapesInput(account.capes));

  const rank = parsedStats?.rank || account.rank || 'None';
  const gifted = parsedStats?.giftedranks ?? parsedStats?.gifted ?? account.gifted ?? 0;

  const donut = parsedStats?.donut || null;

  const resolvedUsername = account.username || account.newName || parsedStats?.name || '';
  const hasMinecraft = Boolean(resolvedUsername) && isValidMinecraftAccount(account.ownsmc, resolvedUsername);

  return calculateAccountValue({
    username: resolvedUsername,
    ownsmc: account.ownsmc,
    hasMinecraft,
    rank,
    gifted,
    skyblockNetworth: parsedStats?.skyblock || account.networth || 0,
    capes,
    donutDays: account.donutDays ?? donut?.playtimeDays ?? 0,
    donutCoinsMillions: account.donutCoinsMillions ?? donut?.moneyMillions ?? 0,
    donutPlus: Boolean(account.donutPlus ?? donut?.plus),
  });
}

module.exports = {
  STARTING_PRICE,
  THREE_LETTER_BONUS,
  RANK_PRICES,
  GIFTED_CONFIG,
  SKYBLOCK_MULTIPLIERS,
  DONUT_SMP_CONFIG,
  CAPE_PRICES,
  normalizeRank,
  normalizeCapeName,
  parseCapesInput,
  calculateAccountValue,
  calculateAccountValueFromRecord,
};
