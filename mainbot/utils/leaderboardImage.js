const { createCanvas, loadImage } = require('canvas');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const shorten = require('../../autosecure/utils/utils/shorten');

const LOGO_PATH = path.join(__dirname, '../../dashboard/public/assets/secured-cat-logo.png');
let _cachedLogoImg = null;

const WIDTH = 1560;

const PALETTE = {
  bgMain: '#08070B',
  bgMid: '#100D14',
  cardBg: '#100D14',
  rowBg: 'rgba(247, 243, 248, 0.032)',
  rowTopBg: 'rgba(240, 107, 203, 0.095)',
  border: 'rgba(190, 145, 190, 0.16)',
  borderPink: 'rgba(240, 107, 203, 0.48)',
  rose: '#F06BCB',
  roseDark: '#D94BA8',
  roseLight: '#F4B6E1',
  emerald: '#34d399',
  emeraldBg: 'rgba(52, 211, 153, 0.12)',
  roseBg: 'rgba(240, 107, 203, 0.14)',
  gold: '#fbbf24',
  goldBg: 'rgba(251, 191, 36, 0.12)',
  silver: '#e4e4e7',
  bronze: '#f59e0b',
  textMain: '#F7F3F8',
  textMuted: '#A496AE',
  textDim: '#7B6D86'
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function truncateText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(out + '...').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '...';
}

async function fetchAvatarImage(url) {
  if (!url) return null;
  try {
    const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 3500 });
    return await loadImage(Buffer.from(res.data));
  } catch {
    return null;
  }
}

function drawCatShieldLogo(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 32;
  ctx.scale(s, s);

  roundRect(ctx, 0, 0, 32, 32, 9);
  ctx.fillStyle = 'rgba(240, 107, 203, 0.15)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = 'rgba(240, 107, 203, 0.55)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(9, 11.5);
  ctx.lineTo(12, 7.5);
  ctx.lineTo(14.5, 10.5);
  ctx.lineTo(17.5, 10.5);
  ctx.lineTo(20, 7.5);
  ctx.lineTo(23, 11.5);
  ctx.lineTo(23, 17.2);
  ctx.quadraticCurveTo(23, 22.8, 16, 25.5);
  ctx.quadraticCurveTo(9, 22.8, 9, 17.2);
  ctx.closePath();
  ctx.fillStyle = 'rgba(240, 107, 203, 0.16)';
  ctx.fill();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = PALETTE.rose;
  ctx.stroke();

  ctx.fillStyle = PALETTE.roseLight;
  ctx.beginPath();
  ctx.arc(13.5, 15.5, 1.2, 0, Math.PI * 2);
  ctx.arc(18.5, 15.5, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(14.5, 18.8);
  ctx.quadraticCurveTo(16, 20, 17.5, 18.8);
  ctx.strokeStyle = PALETTE.roseLight;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

async function drawBrandLogo(ctx, x, y, size) {
  if (!_cachedLogoImg && fs.existsSync(LOGO_PATH)) {
    try {
      _cachedLogoImg = await loadImage(LOGO_PATH);
    } catch {
      _cachedLogoImg = null;
    }
  }
  if (_cachedLogoImg) {
    ctx.save();
    roundRect(ctx, x, y, size, size, 10);
    ctx.clip();
    ctx.drawImage(_cachedLogoImg, x, y, size, size);
    ctx.restore();
    ctx.save();
    roundRect(ctx, x, y, size, size, 10);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(240, 107, 203, 0.45)';
    ctx.stroke();
    ctx.restore();
    return;
  }
  drawCatShieldLogo(ctx, x, y, size);
}

function drawBackdrop(ctx, height) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, PALETTE.bgMain);
  bgGrad.addColorStop(0.5, PALETTE.bgMid);
  bgGrad.addColorStop(1, PALETTE.bgMain);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WIDTH, height);

  // Subtle top rose radial accent
  const glow = ctx.createRadialGradient(WIDTH / 2, 0, 10, WIDTH / 2, 0, 620);
  glow.addColorStop(0, 'rgba(240, 107, 203, 0.11)');
  glow.addColorStop(1, 'rgba(8, 7, 11, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, height);

  // Subtle dot matrix
  ctx.fillStyle = 'rgba(247, 243, 248, 0.035)';
  for (let gx = 24; gx < WIDTH; gx += 32) {
    for (let gy = 24; gy < height; gy += 32) {
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }
  }
}

function drawPanel(ctx, x, y, w, h, title, subtitle, accentColor, pillBg, pillBorder, pillTextColor, rows, formatMetric) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = PALETTE.cardBg;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();
  ctx.restore();

  // Top hairline highlight
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 1);
  ctx.lineTo(x + w - 16, y + 1);
  ctx.strokeStyle = 'rgba(247, 243, 248, 0.09)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Panel Header
  ctx.fillStyle = accentColor;
  roundRect(ctx, x + 18, y + 20, 5, 24, 2.5);
  ctx.fill();

  ctx.font = '700 17px sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText(title, x + 32, y + 38);

  ctx.font = '600 11px monospace';
  ctx.fillStyle = PALETTE.textDim;
  const subW = ctx.measureText(subtitle).width;
  ctx.fillText(subtitle, x + w - 18 - subW, y + 36);

  // Divider
  ctx.fillStyle = 'rgba(190, 145, 190, 0.14)';
  ctx.fillRect(x + 18, y + 56, w - 36, 1);

  if (!rows.length) {
    ctx.font = '500 14px sans-serif';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('No eligible users yet.', x + 22, y + 96);
    return;
  }

  const startY = y + 70;
  const rowH = 56;
  const rowGap = 7;

  rows.slice(0, 10).forEach((entry, idx) => {
    const ry = startY + idx * (rowH + rowGap);
    const rx = x + 14;
    const rw = w - 28;
    const isTop1 = idx === 0;

    roundRect(ctx, rx, ry, rw, rowH, 11);
    ctx.fillStyle = isTop1 ? PALETTE.rowTopBg : PALETTE.rowBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = isTop1 ? PALETTE.borderPink : 'rgba(190, 145, 190, 0.08)';
    ctx.stroke();

    // Rank position
    const rankColor = idx === 0 ? PALETTE.gold : idx === 1 ? PALETTE.silver : idx === 2 ? PALETTE.bronze : PALETTE.textDim;
    ctx.font = '700 14px monospace';
    ctx.fillStyle = rankColor;
    ctx.fillText(`#${idx + 1}`, rx + 12, ry + 33);

    // Avatar Circle
    const avX = rx + 46;
    const avY = ry + 11;
    const avSize = 34;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (entry.avatarImg) {
      ctx.drawImage(entry.avatarImg, avX, avY, avSize, avSize);
    } else {
      ctx.fillStyle = 'rgba(240, 107, 203, 0.2)';
      ctx.fillRect(avX, avY, avSize, avSize);
      ctx.font = '700 14px sans-serif';
      ctx.fillStyle = PALETTE.roseLight;
      const initial = (entry.username?.[0] || 'U').toUpperCase();
      const iw = ctx.measureText(initial).width;
      ctx.fillText(initial, avX + (avSize - iw) / 2, avY + 22);
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = isTop1 ? accentColor : 'rgba(247, 243, 248, 0.14)';
    ctx.stroke();

    // Metric Pill
    const metricText = formatMetric(entry);
    ctx.font = '700 13px monospace';
    const pillPadX = 10;
    const pillW = Math.max(66, ctx.measureText(metricText).width + pillPadX * 2);
    const px = rx + rw - pillW - 10;
    const py = ry + 14;
    const ph = 28;

    roundRect(ctx, px, py, pillW, ph, 8);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = pillBorder;
    ctx.stroke();

    ctx.fillStyle = pillTextColor;
    const mw = ctx.measureText(metricText).width;
    ctx.fillText(metricText, px + (pillW - mw) / 2, py + 19);

    // Discord Username
    const nameX = avX + avSize + 12;
    const maxNameW = Math.max(60, px - nameX - 10);
    ctx.font = '600 14px sans-serif';
    ctx.fillStyle = PALETTE.textMain;
    ctx.fillText(truncateText(ctx, entry.username || `User ${String(entry.user_id).slice(-4)}`, maxNameW), nameX, ry + 33);
  });
}

async function resolveLeaderboardEntries(client, rows, checkHiddenFn, sharedUserCache) {
  const resolved = [];

  for (const row of rows || []) {
    if (resolved.length >= 10) break;
    const hidden = await checkHiddenFn(row.user_id);
    if (hidden) continue;

    let username = `User ${String(row.user_id).slice(-4)}`;
    let avatarImg = null;

    if (client?.users) {
      let cached = sharedUserCache.get(row.user_id);
      if (!cached) {
        try {
          const u = await client.users.fetch(row.user_id);
          const avUrl = u.displayAvatarURL({ extension: 'png', size: 128 });
          const img = await fetchAvatarImage(avUrl);
          cached = {
            username: u.username || u.globalName || username,
            avatarImg: img
          };
        } catch {
          cached = { username, avatarImg: null };
        }
        sharedUserCache.set(row.user_id, cached);
      }
      username = cached.username;
      avatarImg = cached.avatarImg;
    }

    resolved.push({
      ...row,
      username,
      avatarImg
    });
  }

  return resolved;
}

async function generateLeaderboardImage(client, { countRows = [], valueRows = [], networthRows = [], checkHiddenFn, generatedAt = new Date() }) {
  const sharedUserCache = new Map();
  const [resolvedCount, resolvedValue, resolvedNw] = await Promise.all([
    resolveLeaderboardEntries(client, countRows, checkHiddenFn, sharedUserCache),
    resolveLeaderboardEntries(client, valueRows, checkHiddenFn, sharedUserCache),
    resolveLeaderboardEntries(client, networthRows, checkHiddenFn, sharedUserCache)
  ]);

  const maxEntries = Math.max(resolvedCount.length, resolvedValue.length, resolvedNw.length, 1);
  const panelY = 92;
  const panelH = 70 + maxEntries * (56 + 7) + 12;
  const height = panelY + panelH + 44;

  const canvas = createCanvas(WIDTH, height);
  const ctx = canvas.getContext('2d');

  drawBackdrop(ctx, height);

  // Header
  await drawBrandLogo(ctx, 38, 24, 42);

  ctx.font = '800 26px sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText('secured.cat', 92, 46);

  ctx.font = '500 13px sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('Live Leaderboard  •  Accounts Secured, Total Value & SkyBlock Networth', 92, 66);

  // Live Badge top-right
  const badgeW = 148;
  const badgeX = WIDTH - 38 - badgeW;
  roundRect(ctx, badgeX, 28, badgeW, 32, 16);
  ctx.fillStyle = PALETTE.roseBg;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = PALETTE.borderPink;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(badgeX + 20, 44, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.emerald;
  ctx.fill();

  ctx.font = '700 12px monospace';
  ctx.fillStyle = PALETTE.roseLight;
  ctx.fillText('LIVE RANKINGS', badgeX + 32, 48);

  const padX = 38;
  const gap = 24;
  const panelW = Math.floor((WIDTH - padX * 2 - gap * 2) / 3);

  drawPanel(
    ctx,
    padX,
    panelY,
    panelW,
    panelH,
    'Total Accounts Secured',
    'TOP 10',
    PALETTE.rose,
    PALETTE.roseBg,
    'rgba(240, 107, 203, 0.35)',
    PALETTE.roseLight,
    resolvedCount,
    (e) => `${(Number(e.amount) || 0).toLocaleString()}`
  );

  drawPanel(
    ctx,
    padX + panelW + gap,
    panelY,
    panelW,
    panelH,
    'Total Value Secured',
    'TOP 10',
    PALETTE.gold,
    PALETTE.goldBg,
    'rgba(251, 191, 36, 0.35)',
    PALETTE.gold,
    resolvedValue,
    (e) => `$${Number(e.totalValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  );

  drawPanel(
    ctx,
    padX + (panelW + gap) * 2,
    panelY,
    panelW,
    panelH,
    'Total SB Networth Secured',
    'TOP 10',
    PALETTE.emerald,
    PALETTE.emeraldBg,
    'rgba(52, 211, 153, 0.35)',
    PALETTE.emerald,
    resolvedNw,
    (e) => `${shorten(Number(e.networth) || 0)}`
  );

  // Footer
  ctx.font = '500 12px monospace';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('secured.cat live leaderboard', 38, height - 16);

  const timeStr = generatedAt.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const rightFoot = `last updated ${timeStr}`;
  const rfw = ctx.measureText(rightFoot).width;
  ctx.fillText(rightFoot, WIDTH - 38 - rfw, height - 16);

  return canvas.toBuffer('image/png');
}

module.exports = {
  generateLeaderboardImage
};
