// Interactive 3D Card Tilt, Specular Sheen & Background Parallax — secured.cat
(function () {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const TILT_SELECTOR = '.sc-kpi-cell, .account-card, .sc-method-card, .sc-podium-card, .sc-plan-card, .metric-stat-card, .stat-card, .sc-stat-box, .sc-guide-card';
  const GLOW_SELECTOR = '.sc-card, .card, .account-card, .sc-method-card, .sc-podium-card, .sc-plan-card';

  let activeCard = null;
  let rafId = 0;

  function resetCard(card) {
    if (!card) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--mx', '50%');
    card.style.setProperty('--my', '50%');
    card.classList.remove('is-tilting');
  }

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

    const tiltEl = e.target.closest(TILT_SELECTOR);
    if (activeCard && activeCard !== tiltEl) {
      resetCard(activeCard);
      activeCard = null;
    }

    if (tiltEl) {
      activeCard = tiltEl;
      const rect = tiltEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
      const maxDeg = 5.5;
      tiltEl.classList.add('is-tilting');
      tiltEl.style.setProperty('--rx', `${(-ny * maxDeg * 2).toFixed(2)}deg`);
      tiltEl.style.setProperty('--ry', `${(nx * maxDeg * 2).toFixed(2)}deg`);
      tiltEl.style.setProperty('--mx', `${((nx + 0.5) * 100).toFixed(1)}%`);
      tiltEl.style.setProperty('--my', `${((ny + 0.5) * 100).toFixed(1)}%`);
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => {
    if (activeCard) {
      resetCard(activeCard);
      activeCard = null;
    }
  });

  window.addEventListener('scroll', () => {
    const bg = document.getElementById('sc-bg-layer');
    if (bg) {
      bg.style.setProperty('--sy', `${Math.min(120, window.scrollY * 0.14).toFixed(1)}px`);
    }
  }, { passive: true });
})();
