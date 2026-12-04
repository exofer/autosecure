// Overview View Module — secured.cat
const OverviewView = {
  selectedPeriod: 'week',

  async render() {
    const container = document.getElementById('view-content');
    if (!container) return;

    const u = (typeof App !== 'undefined' && App.currentUser) ? App.currentUser : {};
    const displayName = u.username || 'User';

    let stats = { totalAccounts: 0, totalNetworth: 0, activeBots: 0, onlineBots: 0, recentAccounts: [] };
    try {
      const res = await API.get('/api/stats/overview');
      if (res.success && res.data) stats = res.data;
    } catch (_) {}

    const totalAccounts = Number(stats.totalAccounts) || 0;
    const networth = AccountDetailView.formatCoins(stats.totalNetworth || 0);
    const botsOnline = `${stats.onlineBots || 0} / ${stats.activeBots || 0}`;
    const lic = u.license;
    const licLabel = lic ? (lic.active ? 'Active Licence' : 'Expired Licence') : (u.discordId ? 'Linked Discord' : 'Dashboard Account');
    const licSub = lic && lic.expiry ? `Expires ${new Date(lic.expiry).toLocaleDateString()}` : (u.discordId ? `ID ${u.discordId}` : 'Link Discord to sync bot DB');
    const latestAcc = Array.isArray(stats.recentAccounts) && stats.recentAccounts[0] ? stats.recentAccounts[0] : null;

    container.innerHTML = `
      <div class="sc-page">
        <!-- Header -->
        <header class="sc-overview-header">
          <div class="sc-greeting-block">
            <h1 class="sc-page-title">Good morning, ${AccountDetailView.escapeHtml(displayName)}</h1>
            <p class="sc-page-subtitle">Your dashboard overview.</p>
          </div>

          <div class="sc-header-right">
            <div class="sc-header-divider" aria-hidden="true"></div>
            <div class="sc-licence-pill" aria-label="Licence status">
              <span class="sc-status-dot" aria-hidden="true"></span>
              <div class="sc-licence-copy">
                <span class="sc-licence-label">${AccountDetailView.escapeHtml(licLabel)}</span>
                <span class="sc-licence-sub">${AccountDetailView.escapeHtml(licSub)}</span>
              </div>
            </div>
          </div>
        </header>

        <!-- 5-Cell KPI Strip -->
        <section class="sc-card sc-kpi-strip" aria-label="Key metrics">
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value is-accent">${totalAccounts}</div>
            <div class="sc-kpi-label">ACCOUNTS SECURED</div>
          </div>
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value">${networth}</div>
            <div class="sc-kpi-label">SKYBLOCK NET WORTH</div>
          </div>
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value">${botsOnline}</div>
            <div class="sc-kpi-label">BOTS ONLINE</div>
          </div>
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value">0.0</div>
            <div class="sc-kpi-label">DAILY AVERAGE</div>
          </div>
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value">1</div>
            <div class="sc-kpi-label">DAYS ACTIVE</div>
          </div>
        </section>

        <!-- Main Two-Column Card (60% / 40%) -->
        <section class="sc-card sc-main-split" aria-label="Activity and reclaimed summary">
          <div class="sc-panel-cadence">
            <div class="sc-panel-head">
              <h2 class="sc-panel-title">Secure cadence</h2>
              <div class="sc-segmented" role="tablist" aria-label="Cadence timeframe">
                <button type="button" class="sc-seg-btn ${this.selectedPeriod === 'week' ? 'active' : ''}" role="tab" aria-selected="${this.selectedPeriod === 'week'}" onclick="OverviewView.setPeriod('week')">Week</button>
                <button type="button" class="sc-seg-btn ${this.selectedPeriod === 'month' ? 'active' : ''}" role="tab" aria-selected="${this.selectedPeriod === 'month'}" onclick="OverviewView.setPeriod('month')">Month</button>
                <button type="button" class="sc-seg-btn ${this.selectedPeriod === 'year' ? 'active' : ''}" role="tab" aria-selected="${this.selectedPeriod === 'year'}" onclick="OverviewView.setPeriod('year')">Year</button>
              </div>
            </div>

            <div class="sc-chart-box">
              <div class="sc-chart-grid" aria-hidden="true">
                <span></span><span></span><span></span><span></span>
              </div>
              <div class="sc-chart-empty">
                <p id="sc-cadence-empty-msg">${this.getPeriodEmptyText()}</p>
              </div>
            </div>
          </div>

          <div class="sc-panel-reclaimed">
            <div class="sc-panel-head">
              <h2 class="sc-panel-title">Reclaimed</h2>
              <span class="sc-micro-label">LATEST</span>
            </div>

            <div class="sc-empty-center">
              ${latestAcc ? `
                <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                  <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg>
                </div>
                <p class="sc-empty-title">${AccountDetailView.escapeHtml(latestAcc.username || latestAcc.uid)}</p>
                <p class="sc-empty-sub">${AccountDetailView.escapeHtml(latestAcc.ownsmc || 'Secured')}</p>
                <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('account', { uid: '${AccountDetailView.escapeHtml(latestAcc.uid)}' })">Open Account</button>
              ` : `
                <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                  <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg>
                </div>
                <p class="sc-empty-title">No secured accounts yet.</p>
              `}
            </div>
          </div>
        </section>

        <!-- Three-Column Summary Strip -->
        <section class="sc-card sc-summary-strip" aria-label="Highlights">
          <div class="sc-summary-cell">
            <span class="sc-micro-label">TOP ACCOUNT</span>
            <div class="sc-summary-value">&mdash;</div>
            <span class="sc-summary-caption">No data yet</span>
          </div>
          <div class="sc-summary-cell">
            <span class="sc-micro-label">BEST DAY</span>
            <div class="sc-summary-value">&mdash;</div>
            <span class="sc-summary-caption">No data yet</span>
          </div>
          <div class="sc-summary-cell">
            <span class="sc-micro-label">BEST MONTH</span>
            <div class="sc-summary-value">&mdash;</div>
            <span class="sc-summary-caption">No data yet</span>
          </div>
        </section>

        <!-- Wide Your Bots Empty State Card -->
        <section class="sc-card sc-bots-panel" aria-label="Your bots">
          <div class="sc-panel-head">
            <h2 class="sc-panel-title">Your bots</h2>
          </div>
          <div class="sc-empty-center sc-bots-empty">
            <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
              <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg>
            </div>
            <p class="sc-empty-title">No bots yet</p>
            <p class="sc-empty-sub">Bot slots will appear here when connected.</p>
          </div>
        </section>
      </div>
    `;
  },

  getPeriodEmptyText() {
    if (this.selectedPeriod === 'month') return 'No secure history in this month.';
    if (this.selectedPeriod === 'year') return 'No secure history in this year.';
    return 'No secure history in this period.';
  },

  setPeriod(period) {
    this.selectedPeriod = period;
    document.querySelectorAll('.sc-seg-btn').forEach((btn) => {
      const isMatch = btn.textContent.trim().toLowerCase() === period;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
    const msg = document.getElementById('sc-cadence-empty-msg');
    if (msg) msg.textContent = this.getPeriodEmptyText();
  }
};
