// Void Ambient Background Engine — Neural Void, Snowfall Void & Cyber Grid
const VoidBg = {
  canvas: null,
  ctx: null,
  fgCanvas: null,
  fgCtx: null,
  rafId: null,
  mode: null,
  accentRgb: '223, 111, 192',
  width: 0,
  height: 0,
  dpr: 1,
  nodes: [],
  packets: [],
  flakes: [],
  fgFlakes: [],
  gridDots: [],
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
      } else if (this.isCanvasMode(this.mode) && !this.isReduced()) {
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

  isReduced() {
    return this.reducedMotion || document.documentElement.getAttribute('data-reduced-motion') === 'true';
  },

  isCanvasMode(bg) {
    return bg === 'neural-void' || bg === 'snowfall-void' || bg === 'cyber-grid';
  },

  ensureFgCanvas() {
    if (this.fgCanvas && this.fgCanvas.isConnected) return this.fgCanvas;
    let fg = document.getElementById('sc-fg-snow-canvas');
    if (!fg) {
      fg = document.createElement('canvas');
      fg.id = 'sc-fg-snow-canvas';
      fg.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fg);
    }
    this.fgCanvas = fg;
    this.fgCtx = fg.getContext('2d', { alpha: true });
    this.resize();
    return fg;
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
    if (!raw || !raw.startsWith('#')) return '223, 111, 192';
    const hex = raw.slice(1);
    const full = hex.length === 3
      ? hex.split('').map((c) => c + c).join('')
      : hex;
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return '223, 111, 192';
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  },

  resize() {
    if (!this.canvas && !this.fgCanvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    if (this.canvas && this.ctx) {
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    if (this.fgCanvas && this.fgCtx) {
      this.fgCanvas.width = Math.floor(this.width * this.dpr);
      this.fgCanvas.height = Math.floor(this.height * this.dpr);
      this.fgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    if (this.mode === 'neural-void') this.seedNodes();
    if (this.mode === 'snowfall-void') this.seedFlakes();
    if (this.mode === 'cyber-grid') this.seedGrid();
    if (this.isReduced() && this.isCanvasMode(this.mode)) this.drawFrame(0);
  },

  seedNodes() {
    const area = this.width * this.height;
    const count = Math.max(28, Math.min(62, Math.round(area / 26000)));
    this.nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      vx: (Math.random() - 0.5) * 0.30,
      vy: (Math.random() - 0.5) * 0.30,
      r: 1.15 + Math.random() * 1.45,
      accent: i % 3 === 0,
      phase: Math.random() * Math.PI * 2
    }));
    this.packets = Array.from({ length: 8 }, () => ({
      from: Math.floor(Math.random() * count),
      to: Math.floor(Math.random() * count),
      t: Math.random(),
      speed: 0.008 + Math.random() * 0.012
    }));
  },

  seedFlakes() {
    const area = this.width * this.height;
    const count = Math.max(36, Math.min(72, Math.round(area / 22000)));
    this.flakes = Array.from({ length: count }, (_, i) => {
      const depth = 0.35 + Math.random() * 0.75;
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vy: 0.24 + depth * 0.50,
        swayAmp: 0.18 + Math.random() * 0.32,
        swayFreq: 0.0006 + Math.random() * 0.0009,
        phase: Math.random() * Math.PI * 2,
        r: 0.75 + depth * 1.25,
        alpha: 0.16 + depth * 0.34,
        accent: i % 4 === 0
      };
    });

    const fgCount = Math.max(12, Math.min(24, Math.round(area / 72000)));
    this.fgFlakes = Array.from({ length: fgCount }, (_, i) => {
      const depth = 0.75 + Math.random() * 0.65;
      return {
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vy: 0.45 + depth * 0.65,
        swayAmp: 0.28 + Math.random() * 0.42,
        swayFreq: 0.0007 + Math.random() * 0.0008,
        phase: Math.random() * Math.PI * 2,
        r: 1.3 + depth * 1.15,
        alpha: 0.10 + Math.random() * 0.14,
        accent: i % 3 === 0
      };
    });
  },

  seedGrid() {
    const spacing = this.width < 640 ? 44 : 38;
    const cols = Math.ceil(this.width / spacing) + 1;
    const rows = Math.ceil(this.height / spacing) + 1;
    this.gridDots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.gridDots.push({
          bx: c * spacing,
          by: r * spacing,
          x: c * spacing,
          y: r * spacing,
          vx: 0,
          vy: 0
        });
      }
    }
  },

  sync(bg, _accent) {
    this.init();
    this.mode = bg || 'snowfall-void';
    requestAnimationFrame(() => {
      this.accentRgb = this.readAccentRgb();
    });

    if (this.mode !== 'snowfall-void' && this.fgCanvas && this.fgCtx) {
      this.fgCtx.clearRect(0, 0, this.width, this.height);
      this.fgCanvas.style.display = 'none';
    }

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

    if (this.mode === 'snowfall-void') {
      const fg = this.ensureFgCanvas();
      if (fg) fg.style.display = 'block';
    }

    if (this.mode === 'neural-void') this.seedNodes();
    if (this.mode === 'snowfall-void') this.seedFlakes();
    if (this.mode === 'cyber-grid') this.seedGrid();

    this.stopLoop();
    if (this.isReduced()) {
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
    if (this.mode === 'neural-void') this.drawNeural(ts);
    else if (this.mode === 'snowfall-void') this.drawSnowfall(ts);
    else if (this.mode === 'cyber-grid') this.drawCyberGrid(ts);
  },

  drawNeural(ts) {
    const ctx = this.ctx;
    const maxDist = 148;
    const maxDistSq = maxDist * maxDist;
    const pointerDist = 180;
    const pointerDistSq = pointerDist * pointerDist;
    const nodes = this.nodes;

    if (!this.isReduced()) {
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (this.pointer.active) {
          const dx = n.x - this.pointer.x;
          const dy = n.y - this.pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq > 16 && dSq < 9000) {
            n.x += dx * 0.008;
            n.y += dy * 0.008;
          }
        }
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
        const alpha = ratio * ratio * (a.accent || b.accent ? 0.26 : 0.12);
        ctx.strokeStyle = (a.accent || b.accent)
          ? `rgba(${this.accentRgb}, ${alpha.toFixed(3)})`
          : `rgba(226, 222, 236, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (this.pointer.active && !this.isReduced()) {
        const pdx = a.x - this.pointer.x;
        const pdy = a.y - this.pointer.y;
        const pdSq = pdx * pdx + pdy * pdy;
        if (pdSq < pointerDistSq) {
          const ratio = 1 - Math.sqrt(pdSq) / pointerDist;
          ctx.strokeStyle = `rgba(${this.accentRgb}, ${(ratio * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(this.pointer.x, this.pointer.y);
          ctx.stroke();
        }
      }
    }

    // Traveling data-pulse packets across nearby nodes
    if (!this.isReduced() && nodes.length > 1) {
      for (let k = 0; k < this.packets.length; k++) {
        const p = this.packets[k];
        const na = nodes[p.from];
        const nb = nodes[p.to];
        if (!na || !nb) continue;
        const dSq = (na.x - nb.x) ** 2 + (na.y - nb.y) ** 2;
        if (dSq > maxDistSq || p.t >= 1) {
          p.from = Math.floor(Math.random() * nodes.length);
          p.to = (p.from + 1 + Math.floor(Math.random() * (nodes.length - 1))) % nodes.length;
          p.t = 0;
          continue;
        }
        p.t += p.speed;
        const px = na.x + (nb.x - na.x) * p.t;
        const py = na.y + (nb.y - na.y) * p.t;
        ctx.fillStyle = `rgba(${this.accentRgb}, 0.85)`;
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const pulse = this.isReduced() ? 1 : 0.78 + 0.22 * Math.sin(ts * 0.0016 + n.phase);
      if (n.accent) {
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(0.20 * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(0.78 * pulse).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(240, 236, 248, ${(0.40 * pulse).toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  drawSnowfall(ts) {
    const reduced = this.isReduced();
    const windBias = (this.pointer.active && !reduced)
      ? ((this.pointer.x / Math.max(1, this.width)) - 0.5) * 0.45
      : 0;

    const renderLayer = (ctx, list, windMul) => {
      if (!ctx) return;
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        if (!reduced) {
          f.y += f.vy;
          f.x += Math.sin(ts * f.swayFreq + f.phase) * f.swayAmp + windBias * windMul;
          if (f.y > this.height + 12) {
            f.y = -12;
            f.x = Math.random() * this.width;
          }
          if (f.x < -12) f.x = this.width + 12;
          if (f.x > this.width + 12) f.x = -12;
        }

        ctx.fillStyle = f.accent
          ? `rgba(${this.accentRgb}, ${(f.alpha * 0.90).toFixed(3)})`
          : `rgba(244, 240, 250, ${f.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    renderLayer(this.ctx, this.flakes, 1);
    if (this.fgCtx) {
      this.fgCtx.clearRect(0, 0, this.width, this.height);
      renderLayer(this.fgCtx, this.fgFlakes, 1.45);
    }
  },

  drawCyberGrid(ts) {
    const ctx = this.ctx;
    const dots = this.gridDots;
    const radius = 150;
    const radiusSq = radius * radius;
    const waveOffset = ts * 0.0012;

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];
      let glow = 0;

      if (!this.isReduced()) {
        if (this.pointer.active) {
          const dx = d.bx - this.pointer.x;
          const dy = d.by - this.pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < radiusSq) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / radius);
            glow = force;
            d.vx += (dx / Math.max(1, dist)) * force * 1.4;
            d.vy += (dy / Math.max(1, dist)) * force * 1.4;
          }
        }
        // Spring return to base position
        d.vx += (d.bx - d.x) * 0.08;
        d.vy += (d.by - d.y) * 0.08;
        d.vx *= 0.82;
        d.vy *= 0.82;
        d.x += d.vx;
        d.y += d.vy;
      }

      const scan = this.isReduced() ? 0 : Math.max(0, Math.sin(d.by * 0.014 - waveOffset)) * 0.14;
      if (glow > 0.05) {
        ctx.fillStyle = `rgba(${this.accentRgb}, ${(0.25 + glow * 0.65).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.3 + glow * 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const a = 0.10 + scan;
        ctx.fillStyle = scan > 0.08
          ? `rgba(${this.accentRgb}, ${(a * 1.35).toFixed(3)})`
          : `rgba(220, 215, 232, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
};
