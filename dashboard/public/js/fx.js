// Interactive Specular Glow & Background Parallax — secured.cat
(function () {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const GLOW_SELECTOR = '.sc-card, .card, .sc-kpi-cell, .account-card, .sc-method-card, .sc-podium-card, .sc-plan-card, .metric-stat-card, .stat-card, .sc-stat-box, .sc-guide-card';
  let rafId = 0;

  document.addEventListener('pointermove', (e) => {
    const px = (e.clientX / window.innerWidth - 0.5) * 2;
    const py = (e.clientY / window.innerHeight - 0.5) * 2;

    if (!rafId) {
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const bg = document.getElementById('sc-bg-layer');
        if (bg) {
          bg.style.setProperty('--px', (px * 18).toFixed(1) + 'px');
          bg.style.setProperty('--py', (py * 14).toFixed(1) + 'px');
        }
      });
    }

    const glowEl = e.target.closest(GLOW_SELECTOR);
    if (glowEl) {
      const rect = glowEl.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      glowEl.style.setProperty('--mx', `${x.toFixed(1)}%`);
      glowEl.style.setProperty('--my', `${y.toFixed(1)}%`);
    }
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const bg = document.getElementById('sc-bg-layer');
    if (bg) {
      bg.style.setProperty('--sy', `${Math.min(120, window.scrollY * 0.14).toFixed(1)}px`);
    }
  }, { passive: true });
})();
