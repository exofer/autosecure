// Leaderboard View Module — secured.cat
const LeaderboardView = {
  metric: 'total_value',
  period: 'all',

  metrics: [
    { id: 'total_value', label: 'Total Value ($)' },
    { id: 'secured', label: 'Total Accounts Secured' },
    { id: 'skyblock', label: 'Total SB Networth' },
    { id: 'mc', label: 'Most Minecrafts' }
  ],

  periods: [
    { id: 'all', label: 'All Time' },
    { id: 'month', label: 'Month' },
    { id: 'week', label: 'Week' },
    { id: 'today', label: 'Today' }
  ],

  formatPrimaryMetric(entry) {
    if (this.metric === 'total_value') return `$${Number(entry.totalValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (this.metric === 'secured') return `${entry.amount} secured`;
    if (this.metric === 'mc') return `${entry.mcCount} MC`;
    if (this.metric === 'skyblock') return OverviewView.formatCoins(entry.skyblockNetworth ?? entry.networth ?? 0);
    return OverviewView.formatCoins(entry.networth || 0);
  },

  formatSecondaryMetric(entry) {
    if (this.metric === 'total_value') return `${entry.amount} accounts · ${OverviewView.formatCoins(entry.skyblockNetworth ?? entry.networth ?? 0)} SB`;
    if (this.metric === 'valued' || this.metric === 'skyblock') return `${entry.amount} accounts · $${Number(entry.totalValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `$${Number(entry.totalValue || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} · ${OverviewView.formatCoins(entry.networth || 0)} SB`;
  },

  getRawMetricValue(entry) {
    if (this.metric === 'total_value') return entry.totalValue || 0;
    if (this.metric === 'secured') return entry.amount || 0;
    if (this.metric === 'mc') return entry.mcCount || 0;
    if (this.metric === 'skyblock') return entry.skyblockNetworth ?? entry.networth ?? 0;
    return entry.networth || 0;
  },

  setMetric(m) {
    this.metric = m;
    this.render();
  },

  setPeriod(p) {
    this.period = p;
    this.render();
  },

  async toggleVisibility(currentlyHidden) {
    try {
      const res = await API.post('/api/stats/leaderboard/visibility', { visible: currentlyHidden });
      Toasts.success(res.isHidden ? 'You are now hidden on the leaderboard.' : 'Your username and avatar are now visible.');
      this.render();
    } catch (err) {
      Toasts.error(err.message || 'Failed to update visibility');
    }
  },

  renderAvatar(entry, size = 44) {
    if (entry.isHidden || !entry.avatarUrl) {
      return `
        <div class="sc-lb-avatar is-hidden" style="width:${size}px;height:${size}px;" aria-hidden="true">
          <svg class="sc-ic" width="${Math.round(size * 0.48)}" height="${Math.round(size * 0.48)}" data-icon-state="active" aria-hidden="true">
            <use href="/assets/icons/sprite.svg#incognito"/>
          </svg>
        </div>
      `;
    }
    return `
      <img class="sc-lb-avatar" src="${AccountDetailView.escapeHtml(entry.avatarUrl)}" alt="${AccountDetailView.escapeHtml(entry.username)}" width="${size}" height="${size}" loading="lazy" />
    `;
  },

  async render() {
    const container = document.getElementById('view-content');
    if (!container) return;

    container.innerHTML = App.waveDots('Loading leaderboard...', 'lg');

    try {
      const res = await API.get('/api/stats/leaderboard', { metric: this.metric, period: this.period });
      const data = res.data || {};
      const entries = data.entries || [];
      const me = data.me || {};
      const topVal = entries.length ? Math.max(...entries.map(e => this.getRawMetricValue(e)), 1) : 1;

      const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean);
      const rest = entries.slice(3);

      container.innerHTML = `
        <div class="sc-page sc-lb-page">
          <!-- Header & Privacy Control -->
          <header class="sc-lb-header">
            <div>
              <h1 class="sc-page-title">Leaderboard</h1>
              <p class="sc-page-subtitle">Top operators ranked by networth, volume, and accounts.</p>
            </div>

            <div class="sc-lb-privacy">
              ${me.rank ? `<span class="badge-tag">Your Rank: #${me.rank}</span>` : ''}
              <button type="button" class="btn btn-secondary btn-sm" onclick="LeaderboardView.toggleVisibility(${Boolean(me.isHidden)})">
                <svg class="sc-ic" width="14" height="14" data-icon-state="${me.isHidden ? 'default' : 'active'}" aria-hidden="true">
                  <use href="/assets/icons/sprite.svg#${me.isHidden ? 'incognito' : 'user'}"/>
                </svg>
                ${me.isHidden ? 'Hidden (Show Me)' : 'Visible (Hide Me)'}
              </button>
            </div>
          </header>

          <!-- Metric & Time Period Controls -->
          <div class="sc-lb-controls">
            <div class="sc-segmented" role="tablist" aria-label="Leaderboard metric">
              ${this.metrics.map(m => `
                <button type="button" class="sc-seg-btn ${this.metric === m.id ? 'active' : ''}" role="tab" aria-selected="${this.metric === m.id}" onclick="LeaderboardView.setMetric('${m.id}')">${m.label}</button>
              `).join('')}
            </div>

            <div class="sc-segmented" role="tablist" aria-label="Time period">
              ${this.periods.map(p => `
                <button type="button" class="sc-seg-btn ${this.period === p.id ? 'active' : ''}" role="tab" aria-selected="${this.period === p.id}" onclick="LeaderboardView.setPeriod('${p.id}')">${p.label}</button>
              `).join('')}
            </div>
          </div>

          ${!entries.length ? `
            <section class="sc-card sc-bots-panel">
              <div class="sc-empty-center sc-bots-empty">
                <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                  <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#leaderboard"/></svg>
                </div>
                <p class="sc-empty-title">No rankings in this period</p>
                <p class="sc-empty-sub">Switch the time filter or secure accounts to appear here.</p>
              </div>
            </section>
          ` : `
            <!-- Top 3 Architectural Stairs Podium -->
            <section class="sc-lb-podium" aria-label="Top 3 leaders">
              ${podiumOrder.map(entry => {
                const isFirst = entry.rank === 1;
                const rankLabel = entry.rank === 1 ? '1ST' : (entry.rank === 2 ? '2ND' : '3RD');
                return `
                  <div class="sc-podium-slot is-slot-${entry.rank} ${isFirst ? 'is-first' : ''}">
                    ${isFirst ? `
                      <div class="sc-podium-spotlight" aria-hidden="true">
                        <span class="sc-spotlight-emitter"></span>
                        <span class="sc-spotlight-cone"></span>
                        <span class="sc-spotlight-core"></span>
                      </div>
                    ` : ''}
                    <article class="sc-card sc-podium-card is-rank-${entry.rank} ${isFirst ? 'is-first sc-hud-beam' : ''}">
                      <div class="sc-podium-top">
                        <span class="sc-podium-rank">#${entry.rank} // ${rankLabel}</span>
                        ${isFirst ? `
                          <span class="sc-podium-crown" aria-hidden="true">
                            <svg class="sc-ic" width="17" height="17" data-icon-state="active"><use href="/assets/icons/sprite.svg#crown"/></svg>
                          </span>
                        ` : ''}
                      </div>
                      <div class="sc-podium-identity">
                        <div class="sc-podium-avatar-wrap">
                          ${this.renderAvatar(entry, isFirst ? 64 : 48)}
                        </div>
                        <div class="sc-podium-name-row">
                          <span class="sc-podium-name">${AccountDetailView.escapeHtml(entry.username)}</span>
                          ${entry.isSelf ? `<span class="sc-self-pill">You</span>` : ''}
                        </div>
                      </div>
                      <div class="sc-podium-metric">${this.formatPrimaryMetric(entry)}</div>
                      <div class="sc-podium-sub">${this.formatSecondaryMetric(entry)}</div>
                    </article>
                    <div class="sc-podium-step" aria-hidden="true">
                      <span class="sc-step-num">0${entry.rank}</span>
                      <span class="sc-step-tag">${rankLabel}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </section>

            <!-- Remaining Rankings Ledger -->
            ${rest.length ? `
              <section class="sc-card sc-detail-section" aria-label="Full rankings">
                <div class="sc-panel-head">
                  <h2 class="sc-panel-title">Rankings</h2>
                  <span class="sc-micro-label">${entries.length} OPERATORS</span>
                </div>
                <div class="sc-lb-ledger">
                  ${rest.map(entry => {
                    const pct = Math.max(4, Math.round((this.getRawMetricValue(entry) / topVal) * 100));
                    return `
                      <div class="sc-lb-row ${entry.isSelf ? 'is-self' : ''}">
                        <div class="sc-lb-row-left">
                          <span class="sc-lb-pos">#${entry.rank}</span>
                          ${this.renderAvatar(entry, 36)}
                          <div class="sc-lb-user">
                            <span class="sc-lb-username">${AccountDetailView.escapeHtml(entry.username)}${entry.isSelf ? ' <span class="sc-self-pill">You</span>' : ''}</span>
                            <span class="sc-lb-meta">${this.formatSecondaryMetric(entry)}</span>
                          </div>
                        </div>
                        <div class="sc-lb-row-right">
                          <div class="sc-lb-bar-track" aria-hidden="true">
                            <div class="sc-lb-bar-fill" style="width:${pct}%;"></div>
                          </div>
                          <span class="sc-lb-val">${this.formatPrimaryMetric(entry)}</span>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </section>
            ` : ''}
          `}
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div class="sc-page"><section class="sc-card sc-detail-section"><p class="sc-empty-sub">${AccountDetailView.escapeHtml(err.message)}</p></section></div>`;
    }
  }
};
