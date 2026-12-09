// Void Ambient Background Engine — Neural Void & Snowfall Void
const VoidBg = {
  canvas: null,
  ctx: null,
  rafId: null,
  mode: null,
  accentRgb: '240, 107, 203',
  width: 0,
  height: 0,
  dpr: 1,
  nodes: [],
  flakes: [],
  pointer: { x: -9999, y: -9999, active: false },
  reducedMotion: false,
  initialized: false,

  init() {
    if (this.initialized) return;
    this.initialized = true;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = mq.matches;
    mq.addEventListener('change', (e) => {
      this.reducedMotion = e.matches;
      this.sync(document.body.getAttribute('data-bg'), document.body.getAttribute('data-accent'));
    });

    window.addEventListener('resize', () => this.resize(), { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopLoop();
      } else if (this.isCanvasMode(this.mode) && !this.reducedMotion) {
        this.startLoop();
      }
    });

    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => {
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        this.pointer.active = true;
      }, { passive: true });
      window.addEventListener('pointerleave', () => {
        this.pointer.active = false;
      }, { passive: true });
    }
  },

  isCanvasMode(bg) {
    return bg === 'neural-void' || bg === 'snowfall-void';
  },

  ensureCanvas() {
    if (this.canvas && this.canvas.isConnected) return this.canvas;
    const layer = document.getElementById('sc-bg-layer');
    if (!layer) return null;

    let canvas = document.getElementById('sc-void-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'sc-void-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      layer.prepend(canvas);
    }
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: true });
    this.resize();
    return canvas;
  },

  readAccentRgb() {
    const raw = getComputedStyle(document.body).getPropertyValue('--primary').trim();
    if (!raw || !raw.startsWith('#')) return '240, 107, 203';
    const hex = raw.slice(1);
    const full = hex.length === 3
      ? hex.split('').map((c) => c + c).join('')
      : hex;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return '240, 107, 203';
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  },

  resize() {
    if (!this.canvas || !this.ctx) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.mode === 'neural-void') this.seedNodes();
    if (this.mode === 'snowfall-void') this.seedFlakes();
    if (this.reducedMotion && this.isCanvasMode(this.mode)) this.drawFrame(0);
  },

  seedNodes() {
    const area = this.width * this.height;
    const count = Math.max(26, Math.min(58, Math.round(area / 28000)));
    this.nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.28,
      vy: (Math.random() - 0.5) * 0.28,
      r: 1.1 + Math.random() * 1.4,
      accent: i % 4 === 0,
      phase: Math.random() * Math.PI * 2
    }));
  },

  seedFlakes() {
    const area = this.width * this.height;
    const count = Math.max(36, Math.min(84, Math.round(area / 20000)));
    this.flakes = Array.from({ length: count }, (_, i) => {
      const depth = 0.35 + Math.random() * 0.85; // 0.35 far .. 1.2 near
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vy: 0.22 + depth * 0.52,
        swayAmp: 0.18 + Math.random() * 0.35,
        swayFreq: 0.0006 + Math.random() * 0.0009,
        phase: Math.random() * Math.PI * 2,
        r: 0.75 + depth * 1.35,
        alpha: 0.14 + depth * 0.34,
        accent: i % 5 === 0
      };
    });
  },

  sync(bg, _accent) {
    this.init();
    this.mode = bg || 'neural-void';
    // Defer 1 tick so CSS custom properties for data-accent are applied
    requestAnimationFrame(() => {
      this.accentRgb = this.readAccentRgb();
    });

    if (!this.isCanvasMode(this.mode)) {
      this.stopLoop();
      if (this.canvas && this.ctx) {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.canvas.style.display = 'none';
      }
      return;
    }

    const canvas = this.ensureCanvas();
    if (!canvas) return;
    canvas.style.display = 'block';

    if (this.mode === 'neural-void') this.seedNodes();
    if (this.mode === 'snowfall-void') this.seedFlakes();

    this.stopLoop();
    if (this.reducedMotion) {
      this.drawFrame(0);
    } else if (!document.hidden) {
      this.startLoop();
    }
  },

  startLoop() {
    if (this.rafId !== null) return;
    const tick = (ts) => {
      this.drawFrame(ts);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  },

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  },

  drawFrame(ts) {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
    if (this.mode === 'neural-void') {
      this.drawNeural(ts);
    } else if (this.mode === 'snowfall-void') {
      this.drawSnowfall(ts);
    }
  },

  drawNeural(ts) {
    const ctx = this.ctx;
    const maxDist = 140;
    const maxDistSq = maxDist * maxDist;
    const pointerDist = 165;
    const pointerDistSq = pointerDist * pointerDist;
    const nodes = this.nodes;

    if (!this.reducedMotion) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = this.width + 20;
        if (n.x > this.width + 20) n.x = -20;
        if (n.y < -20) n.y = this.height + 20;
        if (n.y > this.height + 20) n.y = -20;
      }
    }

    ctx.lineWidth = 0.85;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxDistSq) continue;
        const ratio = 1 - Math.sqrt(dSq) / maxDist;
        const alpha = ratio * ratio * (a.accent || b.accent ? 0.22 : 0.11);
        ctx.strokeStyle = (a.accent || b.accent)
          ? `rgba(${this.accentRgb}, ${alpha.toFixed(3)})`
          : `rgba(226, 222, 236, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (this.pointer.active && !this.reducedMotion) {
        const pdx = a.x - this.pointer.x;
        const pdy = a.y - this.pointer.y;
        const pdSq = pdx * pdx + pdy * pdy;
        if (pdSq < pointerDistSq) {
          const ratio = 1 - Math.sqrt(pdSq) / pointerDist;
          ctx.strokeStyle = `rgba(${this.accentRgb}, ${(ratio * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(this.pointer.x, this.pointer.y);
          ctx.stroke();
        }
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const pulse = this.reducedMotion ? 1 : 0.78 + 0.22 * Math.sin(ts * 0.0014 + n.phase);
      if (n.accent) {
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(0.18 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(0.72 * pulse).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(240, 236, 248, ${(0.38 * pulse).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawSnowfall(ts) {
    const ctx = this.ctx;
    const flakes = this.flakes;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      if (!this.reducedMotion) {
        f.y += f.vy;
        f.x += Math.sin(ts * f.swayFreq + f.phase) * f.swayAmp;
        if (f.y > this.height + 12) {
          f.y = -12;
          f.x = Math.random() * this.width;
        }
        if (f.x < -12) f.x = this.width + 12;
        if (f.x > this.width + 12) f.x = -12;
      }

      if (f.accent) {
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(f.alpha * 0.85).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(244, 240, 250, ${f.alpha.toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
