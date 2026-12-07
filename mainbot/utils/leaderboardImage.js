const { createCanvas, loadImage } = require('canvas');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const shorten = require('../../autosecure/utils/utils/shorten');

const LOGO_PATH = path.join(__dirname, '../../dashboard/public/assets/secured-cat-logo.png');
let _cachedLogoImg = null;

const WIDTH = 1360;
const HEIGHT = 880;

const PALETTE = {
  bgMain: '#09090b',
  bgMid: '#0d0d11',
  cardBg: 'rgba(16, 16, 21, 0.86)',
  rowBg: 'rgba(255, 255, 255, 0.032)',
  rowTopBg: 'rgba(240, 107, 203, 0.085)',
  border: 'rgba(255, 255, 255, 0.09)',
  borderPink: 'rgba(240, 107, 203, 0.42)',
  rose: '#F06BCB',
  roseDark: '#D94BA8',
  roseLight: '#F4B6E1',
  emerald: '#34d399',
  emeraldBg: 'rgba(52, 211, 153, 0.12)',
  roseBg: 'rgba(240, 107, 203, 0.14)',
  textMain: '#f4f4f5',
  textMuted: '#a1a1aa',
  textDim: '#8b8b96',
  gold: '#fbbf24',
  silver: '#e4e4e7',
  bronze: '#f59e0b'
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

function drawBackdrop(ctx) {
  const bgGrad = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bgGrad.addColorStop(0, PALETTE.bgMain);
  bgGrad.addColorStop(0.5, PALETTE.bgMid);
  bgGrad.addColorStop(1, PALETTE.bgMain);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle 28px dot matrix matching landing.html & dashboard
  ctx.fillStyle = 'rgba(255, 255, 255, 0.065)';
  for (let gx = 14; gx < WIDTH; gx += 28) {
    for (let gy = 14; gy < HEIGHT; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Top-right Rose Pink orb
  const orb1 = ctx.createRadialGradient(WIDTH * 0.82, HEIGHT * 0.08, 10, WIDTH * 0.82, HEIGHT * 0.08, 460);
  orb1.addColorStop(0, 'rgba(240, 107, 203, 0.18)');
  orb1.addColorStop(0.5, 'rgba(244, 182, 225, 0.05)');
  orb1.addColorStop(1, 'transparent');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Bottom-left Rose/Violet orb
  const orb2 = ctx.createRadialGradient(WIDTH * 0.18, HEIGHT * 0.92, 10, WIDTH * 0.18, HEIGHT * 0.92, 420);
  orb2.addColorStop(0, 'rgba(240, 107, 203, 0.11)');
  orb2.addColorStop(1, 'transparent');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawPanel(ctx, x, y, w, h, title, subtitle, accentColor, rows, formatMetric) {
  // Frosted carbon card
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = PALETTE.cardBg;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = PALETTE.border;
  ctx.stroke();

  // Top hairline highlight
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 1);
  ctx.lineTo(x + w - 18, y + 1);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Panel Header
  ctx.fillStyle = accentColor;
  roundRect(ctx, x + 22, y + 22, 6, 26, 3);
  ctx.fill();

  ctx.font = '700 20px sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText(title, x + 38, y + 41);

  ctx.font = '600 12px monospace';
  ctx.fillStyle = PALETTE.textDim;
  const subW = ctx.measureText(subtitle).width;
  ctx.fillText(subtitle, x + w - 24 - subW, y + 39);

  // Divider
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fillRect(x + 22, y + 60, w - 44, 1);

  if (!rows.length) {
    ctx.font = '500 15px sans-serif';
    ctx.fillStyle = PALETTE.textMuted;
    ctx.fillText('No leaderboard data recorded yet.', x + 28, y + 110);
    return;
  }

  const startY = y + 74;
  const rowH = 58;
  const rowGap = 7;

  rows.slice(0, 10).forEach((entry, idx) => {
    const ry = startY + idx * (rowH + rowGap);
    const rx = x + 18;
    const rw = w - 36;
    const isTop1 = idx === 0;

    roundRect(ctx, rx, ry, rw, rowH, 12);
    ctx.fillStyle = isTop1 ? PALETTE.rowTopBg : PALETTE.rowBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = isTop1 ? PALETTE.borderPink : 'rgba(255, 255, 255, 0.055)';
    ctx.stroke();

    // Rank Badge
    const rankColor = idx === 0 ? PALETTE.gold : idx === 1 ? PALETTE.silver : idx === 2 ? PALETTE.bronze : PALETTE.textDim;
    ctx.font = '700 16px monospace';
    ctx.fillStyle = rankColor;
    const rankLabel = `#${idx + 1}`;
    ctx.fillText(rankLabel, rx + 14, ry + 35);

    // Avatar Circle
    const avX = rx + 56;
    const avY = ry + 11;
    const avSize = 36;
    ctx.save();
    ctx.beginPath();
    ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (!entry.hidden && entry.avatarImg) {
      ctx.drawImage(entry.avatarImg, avX, avY, avSize, avSize);
    } else {
      ctx.fillStyle = entry.hidden ? 'rgba(255, 255, 255, 0.08)' : 'rgba(240, 107, 203, 0.2)';
      ctx.fillRect(avX, avY, avSize, avSize);
      ctx.font = '700 15px sans-serif';
      ctx.fillStyle = entry.hidden ? PALETTE.textDim : PALETTE.roseLight;
      const initial = entry.hidden ? '?' : (entry.displayName?.[0] || 'U').toUpperCase();
      const iw = ctx.measureText(initial).width;
      ctx.fillText(initial, avX + (avSize - iw) / 2, avY + 23);
    }
    ctx.restore();

    // Avatar ring
    ctx.beginPath();
    ctx.arc(avX + avSize / 2, avY + avSize / 2, avSize / 2, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = isTop1 ? PALETTE.rose : 'rgba(255, 255, 255, 0.14)';
    ctx.stroke();

    // Name & Subtitle
    const nameX = avX + avSize + 14;
    const metricText = formatMetric(entry);
    ctx.font = '700 14px monospace';
    const pillPadX = 12;
    const pillW = Math.max(76, ctx.measureText(metricText).width + pillPadX * 2);
    const maxNameW = rw - (nameX - rx) - pillW - 26;

    ctx.font = entry.hidden ? '500 15px sans-serif' : '600 15px sans-serif';
    ctx.fillStyle = entry.hidden ? PALETTE.textDim : PALETTE.textMain;
    const displayLabel = entry.hidden ? 'Hidden User' : truncateText(ctx, entry.displayName, maxNameW);
    ctx.fillText(displayLabel, nameX, ry + 27);

    ctx.font = '500 11px monospace';
    ctx.fillStyle = PALETTE.textDim;
    ctx.fillText(entry.hidden ? 'Privacy enabled' : `@${truncateText(ctx, entry.username || 'user', maxNameW)}`, nameX, ry + 44);

    // Metric Pill
    const px = rx + rw - pillW - 12;
    const py = ry + 14;
    const ph = 30;
    roundRect(ctx, px, py, pillW, ph, 8);
    ctx.fillStyle = accentColor === PALETTE.emerald ? PALETTE.emeraldBg : PALETTE.roseBg;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = accentColor === PALETTE.emerald ? 'rgba(52, 211, 153, 0.35)' : 'rgba(240, 107, 203, 0.35)';
    ctx.stroke();

    ctx.font = '700 14px monospace';
    ctx.fillStyle = accentColor === PALETTE.emerald ? PALETTE.emerald : PALETTE.roseLight;
    const mw = ctx.measureText(metricText).width;
    ctx.fillText(metricText, px + (pillW - mw) / 2, py + 20);
  });
}

async function resolveLeaderboardEntries(client, rows, checkHiddenFn) {
  const userCache = new Map();
  const resolved = [];

  for (const row of rows || []) {
    const hidden = await checkHiddenFn(row.user_id);
    let displayName = `User ${String(row.user_id).slice(-4)}`;
    let username = String(row.user_id);
    let avatarImg = null;

    if (!hidden && client?.users) {
      let cached = userCache.get(row.user_id);
      if (!cached) {
        try {
          const u = await client.users.fetch(row.user_id);
          const avUrl = u.displayAvatarURL({ extension: 'png', size: 128 });
          const img = await fetchAvatarImage(avUrl);
          cached = {
            displayName: u.globalName || u.username || displayName,
            username: u.username || username,
            avatarImg: img
          };
        } catch {
          cached = { displayName, username, avatarImg: null };
        }
        userCache.set(row.user_id, cached);
      }
      displayName = cached.displayName;
      username = cached.username;
      avatarImg = cached.avatarImg;
    }

    resolved.push({
      ...row,
      hidden,
      displayName,
      username,
      avatarImg
    });
  }
  return resolved;
}

async function drawBrandLogo(ctx, x, y, size) {
  if (!_cachedLogoImg && fs.existsSync(LOGO_PATH)) {
    try {
      _cachedLogoImg = await loadImage(LOGO_PATH);
    } catch {}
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

async function generateLeaderboardImage(client, { countRows = [], networthRows = [], checkHiddenFn }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawBackdrop(ctx);

  // Header
  await drawBrandLogo(ctx, 38, 28, 42);

  ctx.font = '800 28px sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText('secured.cat', 94, 51);

  ctx.font = '500 13px sans-serif';
  ctx.fillStyle = PALETTE.textMuted;
  ctx.fillText('Live Operations Leaderboard  •  Accounts Secured & SkyBlock Networth', 94, 71);

  // Live Badge top-right
  const badgeW = 148;
  const badgeX = WIDTH - 38 - badgeW;
  roundRect(ctx, badgeX, 32, badgeW, 34, 17);
  ctx.fillStyle = PALETTE.roseBg;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = PALETTE.borderPink;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(badgeX + 20, 49, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.emerald;
  ctx.fill();

  ctx.font = '700 12px monospace';
  ctx.fillStyle = PALETTE.roseLight;
  ctx.fillText('LIVE RANKINGS', badgeX + 32, 53);

  const [resolvedCount, resolvedNw] = await Promise.all([
    resolveLeaderboardEntries(client, countRows, checkHiddenFn),
    resolveLeaderboardEntries(client, networthRows, checkHiddenFn)
  ]);

  const panelW = 630;
  const panelH = 736;
  const panelY = 98;

  drawPanel(
    ctx,
    38,
    panelY,
    panelW,
    panelH,
    'Accounts Secured',
    'TOP 10 SECURERS',
    PALETTE.rose,
    resolvedCount,
    (e) => `${(Number(e.amount) || 0).toLocaleString()} hits`
  );

  drawPanel(
    ctx,
    38 + panelW + 24,
    panelY,
    panelW,
    panelH,
    'SkyBlock Networth',
    'TOP 10 COINS',
    PALETTE.emerald,
    resolvedNw,
    (e) => `${shorten(Number(e.networth) || 0)}`
  );

  // Footer
  ctx.font = '500 12px monospace';
  ctx.fillStyle = PALETTE.textDim;
  const timeStr = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  ctx.fillText(`secured.cat  •  Synced ${timeStr}`, 40, HEIGHT - 18);

  const rightFoot = 'Click "Hide me from leaderboard" below to toggle privacy';
  const rfw = ctx.measureText(rightFoot).width;
  ctx.fillText(rightFoot, WIDTH - 40 - rfw, HEIGHT - 18);

  return canvas.toBuffer('image/png');
}

module.exports = {
  generateLeaderboardImage
};
