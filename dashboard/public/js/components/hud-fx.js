// Cyber-Void HUD Interactive FX — Spotlight, 3D Tilt, Magnetic CTAs, Scramble & Count-Up
const HudFx = {
  _boundPointer: false,
  _reducedMotion: false,
  _finePointer: false,
  _chars: '01ABCDEF#$/%+-*',

  init() {
    if (this._boundPointer) return;
    this._boundPointer = true;

    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this._reducedMotion = mqMotion.matches;
    mqMotion.addEventListener('change', (e) => {
      this._reducedMotion = e.matches;
    });

    this._finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (this._finePointer) {
      document.addEventListener('pointermove', (e) => this._onPointerMove(e), { passive: true });
      document.addEventListener('pointerleave', () => this._clearTilt(), { passive: true });
    }
  },

  isReduced() {
    return this._reducedMotion || document.documentElement.getAttribute('data-reduced-motion') === 'true';
  },

  _onPointerMove(e) {
    if (this.isReduced()) return;

    // 1. Card Spotlight Tracking (--mx / --my)
    const cards = document.querySelectorAll('.sc-card, .sc-kpi-card, .sc-account-card, .account-card, .sc-podium-card, .stat-card');
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const rect = card.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 140 &&
        e.clientX <= rect.right + 140 &&
        e.clientY >= rect.top - 140 &&
        e.clientY <= rect.bottom + 140
      ) {
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
        card.classList.add('is-spot-near');
      } else if (card.classList.contains('is-spot-near')) {
        card.classList.remove('is-spot-near');
      }
    }

    // 2. Subtle 3D Tilt on hovered account/podium card
    const hoveredCard = e.target.closest?.('.sc-account-card, .account-card, .sc-podium-card');
    if (this._lastTilted && this._lastTilted !== hoveredCard) {
      this._lastTilted.style.removeProperty('--tilt-x');
      this._lastTilted.style.removeProperty('--tilt-y');
      this._lastTilted = null;
    }
    if (hoveredCard) {
      const r = hoveredCard.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
      const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
      hoveredCard.style.setProperty('--tilt-x', `${(-ny * 3.2).toFixed(2)}deg`);
      hoveredCard.style.setProperty('--tilt-y', `${(nx * 3.2).toFixed(2)}deg`);
      this._lastTilted = hoveredCard;
    }

    // 3. Magnetic pull on primary buttons
    const hoveredBtn = e.target.closest?.('.btn-primary');
    if (this._lastMagBtn && this._lastMagBtn !== hoveredBtn) {
      this._lastMagBtn.style.removeProperty('--mag-x');
      this._lastMagBtn.style.removeProperty('--mag-y');
      this._lastMagBtn = null;
    }
    if (hoveredBtn && !hoveredBtn.disabled) {
      const r = hoveredBtn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
      hoveredBtn.style.setProperty('--mag-x', `${Math.max(-5, Math.min(5, dx)).toFixed(2)}px`);
      hoveredBtn.style.setProperty('--mag-y', `${Math.max(-4, Math.min(4, dy)).toFixed(2)}px`);
      this._lastMagBtn = hoveredBtn;
    }
  },

  _clearTilt() {
    if (this._lastTilted) {
      this._lastTilted.style.removeProperty('--tilt-x');
      this._lastTilted.style.removeProperty('--tilt-y');
      this._lastTilted = null;
    }
    if (this._lastMagBtn) {
      this._lastMagBtn.style.removeProperty('--mag-x');
      this._lastMagBtn.style.removeProperty('--mag-y');
      this._lastMagBtn = null;
    }
  },

  scramble(el, duration = 260) {
    if (!el || this.isReduced() || window.innerWidth <= 767) return;
    const finalText = (el.getAttribute('data-final-text') || el.textContent || '').trim();
    if (!finalText || finalText.length > 48) return;

    el.setAttribute('data-final-text', finalText);
    el.setAttribute('aria-label', finalText);

    if (el._scrambleRaf) cancelAnimationFrame(el._scrambleRaf);
    const start = performance.now();
    const chars = this._chars;

    const frame = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const locked = Math.floor(p * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i++) {
        const ch = finalText[i];
        if (ch === ' ' || i < locked) {
          out += ch;
        } else {
          out += chars[Math.floor(Math.random() * chars.length)];
        }
      }
      el.textContent = out;
      if (p < 1) {
        el._scrambleRaf = requestAnimationFrame(frame);
      } else {
        el.textContent = finalText;
        el._scrambleRaf = null;
      }
    };
    el._scrambleRaf = requestAnimationFrame(frame);
  },

  countUp(el, duration = 420) {
    if (!el || this.isReduced()) return;
    const raw = (el.textContent || '').trim();
    if (!raw || el.dataset.counted === raw) return;

    // Match plain integers, comma-separated numbers, or $currency
    const m = raw.match(/^(\$)?([\d,]+)(\.\d+)?([KMB+%]?)$/i);
    if (!m) return;

    const prefix = m[1] || '';
    const numStr = m[2].replace(/,/g, '');
    const decStr = m[3] || '';
    const suffix = m[4] || '';
    const target = parseFloat(numStr + decStr);
    if (!Number.isFinite(target) || target === 0) return;

    el.dataset.counted = raw;
    const decimals = decStr ? decStr.length - 1 : 0;
    const hasCommas = m[2].includes(',');
    const start = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4); // out-quart
      const val = target * eased;
      const formatted = hasCommas
        ? val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : val.toFixed(decimals);
      el.textContent = `${prefix}${formatted}${suffix}`;
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    };
    requestAnimationFrame(step);
  },

  hydrate(root = document) {
    this.init();
    const titles = root.querySelectorAll('.sc-page-title, [data-scramble]');
    for (let i = 0; i < titles.length; i++) {
      this.scramble(titles[i], 240);
    }
    const kpis = root.querySelectorAll('.sc-kpi-value, .stat-value, .sc-podium-metric');
    for (let i = 0; i < kpis.length; i++) {
      this.countUp(kpis[i], 420);
    }
  }
};
