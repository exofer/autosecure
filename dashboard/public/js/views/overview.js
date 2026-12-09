// Overview View Module — secured.cat
const OverviewView = {
  selectedPeriod: 'week',
  quickTab: 'otp',
  lastData: null,
  _feedItems: [],
  _liveBound: false,

  formatCoins(num) {
    const n = Number(num) || 0;
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
    return String(Math.round(n));
  },

  _greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  },

  _smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0].x},${pts[0].y}`;
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  },

  _renderSvgAreaChart(cadence) {
    const w = 580;
    const h = 178;
    const padX = 20;
    const padTop = 18;
    const padBot = 28;
    const plotH = h - padTop - padBot;
    const series = cadence.map(b => {
      const secured = Number(b.secured ?? b.count) || 0;
      const total = Math.max(secured, Number(b.total ?? b.attempts ?? secured) || 0);
      return { label: b.label, secured, total };
    });
    const maxVal = Math.max(...series.map(s => s.total), 1);
    const stepX = series.length > 1 ? (w - padX * 2) / (series.length - 1) : 0;

    const ptsSecured = series.map((s, i) => ({
      x: Number((series.length > 1 ? padX + i * stepX : w / 2).toFixed(1)),
      y: Number((padTop + plotH - (s.secured / maxVal) * plotH).toFixed(1)),
      ...s
    }));
    const ptsTotal = series.map((s, i) => ({
      x: Number((series.length > 1 ? padX + i * stepX : w / 2).toFixed(1)),
      y: Number((padTop + plotH - (s.total / maxVal) * plotH).toFixed(1)),
      ...s
    }));

    const lineSec = this._smoothPath(ptsSecured);
    const lineTot = this._smoothPath(ptsTotal);
    const baseLineY = padTop + plotH;
    const areaSec = ptsSecured.length ? `${lineSec} L${ptsSecured[ptsSecured.length - 1].x},${baseLineY} L${ptsSecured[0].x},${baseLineY} Z` : '';
    const gridLines = [0.25, 0.5, 0.75, 1].map(f => Number((padTop + plotH * (1 - f)).toFixed(1)));

    return `
      <div style="position:relative;">
        <svg viewBox="0 0 ${w} ${h}" class="sc-svg-chart" role="img" aria-label="Securing cadence chart" onmouseleave="const t=document.getElementById('sc-chart-tip');const c=document.getElementById('sc-chart-cross');if(t)t.style.opacity='0';if(c)c.style.opacity='0';">
          <defs>
            <linearGradient id="scAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.0"/>
            </linearGradient>
          </defs>
          ${gridLines.map(gy => `<line x1="${padX}" y1="${gy}" x2="${w - padX}" y2="${gy}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4"/>`).join('')}
          <line id="sc-chart-cross" x1="0" y1="${padTop}" x2="0" y2="${baseLineY}" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="2 3" style="opacity:0;transition:opacity 120ms ease;pointer-events:none;"/>
          <path d="${lineTot}" fill="none" stroke="rgba(245, 158, 11, 0.65)" stroke-width="1.6" stroke-dasharray="4 3" stroke-linecap="round"/>
          <path d="${areaSec}" fill="url(#scAreaGrad)"/>
          <path d="${lineSec}" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round"/>
          ${ptsSecured.map((p, idx) => `
            <g class="sc-chart-pt" style="cursor:crosshair;"
               onmouseenter="const c=document.getElementById('sc-chart-cross');const t=document.getElementById('sc-chart-tip');if(c){c.setAttribute('x1','${p.x}');c.setAttribute('x2','${p.x}');c.style.opacity='1';}if(t){t.innerHTML='<strong>${AccountDetailView.escapeHtml(p.label)}</strong> · Secured: <b>${p.secured}</b> · Total: <b>${p.total}</b>';t.style.opacity='1';}">
              <rect x="${p.x - Math.max(14, stepX / 2)}" y="${padTop}" width="${Math.max(28, stepX)}" height="${plotH + 20}" fill="transparent"/>
              <circle cx="${p.x}" cy="${p.y}" r="3.5" fill="var(--bg-card)" stroke="var(--primary)" stroke-width="2"/>
              ${idx % Math.max(1, Math.floor(ptsSecured.length / 7)) === 0 || idx === ptsSecured.length - 1 ? `<text x="${p.x}" y="${h - 6}" text-anchor="middle" fill="var(--text-dim)" font-size="10" font-family="var(--font-mono)">${AccountDetailView.escapeHtml(p.label)}</text>` : ''}
            </g>
          `).join('')}
        </svg>
        <div id="sc-chart-tip" style="position:absolute;top:6px;right:10px;padding:4px 10px;border-radius:8px;background:rgba(26,23,34,0.92);border:1px solid rgba(255,255,255,0.1);font-size:0.75rem;color:var(--text-main);pointer-events:none;opacity:0;transition:opacity 120ms ease;font-variant-numeric:tabular-nums;"></div>
      </div>
    `;
  },

  async render() {
    const container = document.getElementById('view-content');
    if (!container) return;

    if (!this._liveBound) {
      this._liveBound = true;
      window.addEventListener('sc:live-event', (e) => {
        const d = e.detail;
        if (!d) return;
        const item = d.type === 'account_secured'
          ? { type: 'account', id: d.data.uid, title: d.data.username, subtitle: d.data.ownsmc || 'Secured', ts: d.data.ts }
          : { type: 'email', id: d.data.id, title: d.data.subject || 'New Email', subtitle: `${d.data.receiver}${d.data.code ? ` · Code: ${d.data.code}` : ''}`, code: d.data.code, ts: d.data.ts };
        this._feedItems = [item, ...this._feedItems].slice(0, 12);
        this._paintFeed();
      });
    }

    const u = (typeof App !== 'undefined' && App.currentUser) ? App.currentUser : {};
    const displayName = u.username || 'User';

    let stats = {
      totalAccounts: 0,
      totalNetworth: 0,
      activeBots: 0,
      onlineBots: 0,
      recentAccounts: [],
      bots: [],
      cadence: [],
      topAccount: null,
      bestDay: null,
      bestMonth: null
    };

    try {
      const [statsRes, feedRes] = await Promise.all([
        API.get('/api/stats/overview', { period: this.selectedPeriod }),
        API.get('/api/events/feed').catch(() => ({ data: [] }))
      ]);
      if (statsRes.success && statsRes.data) stats = { ...stats, ...statsRes.data };
      if (Array.isArray(feedRes.data)) this._feedItems = feedRes.data;
    } catch (_) {}

    this.lastData = stats;

    const totalAccounts = Number(stats.totalAccounts) || 0;
    const networth = this.formatCoins(stats.totalNetworth || 0);
    const botsOnline = `${stats.onlineBots || 0} / ${stats.activeBots || 0}`;
    const lic = u.license;
    const licLabel = lic ? (lic.active ? 'Active Licence' : 'Expired Licence') : (u.discordId ? 'Linked Discord' : 'Dashboard Account');
    const licSub = lic && lic.expiry ? `Expires ${new Date(lic.expiry).toLocaleDateString()}` : (u.discordId ? `ID ${u.discordId}` : 'Link Discord to sync bot DB');
    const latestAcc = Array.isArray(stats.recentAccounts) && stats.recentAccounts[0] ? stats.recentAccounts[0] : null;
    const hasCadenceData = Array.isArray(stats.cadence) && stats.cadence.some(b => b.count > 0);
    const dailyAvg = totalAccounts > 0 ? (totalAccounts / 30).toFixed(1) : '0.0';

    container.innerHTML = `
      <div class="sc-page">
        <!-- Header -->
        <header class="sc-overview-header">
          <div class="sc-greeting-block">
            <h1 class="sc-page-title">${this._greeting()}, ${AccountDetailView.escapeHtml(displayName)}</h1>
            <p class="sc-page-subtitle">Your live secured.cat operations overview.</p>
          </div>

          <div class="sc-header-right">
            <button type="button" class="btn btn-secondary btn-sm" onclick="CommandPalette.open()">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#search"/></svg>
              Quick Jump (⌘K)
            </button>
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
        <section class="sc-card sc-kpi-strip sc-hud-beam" aria-label="Key metrics">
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
            <div class="sc-kpi-value">${dailyAvg}</div>
            <div class="sc-kpi-label">DAILY AVERAGE</div>
          </div>
          <div class="sc-kpi-cell">
            <div class="sc-kpi-value">${stats.bestDay ? stats.bestDay.count : 0}</div>
            <div class="sc-kpi-label">PEAK DAY</div>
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
              ${hasCadenceData ? this._renderSvgAreaChart(stats.cadence) : `
                <div class="sc-chart-empty">
                  <p id="sc-cadence-empty-msg">${this.getPeriodEmptyText()}</p>
                </div>
              `}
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
                <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('account', { uid: '${AccountDetailView.escapeHtml(latestAcc.uid)}' })">Open account</button>
              ` : `
                <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                  <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg>
                </div>
                <p class="sc-empty-title">No secured accounts yet</p>
                <p class="sc-empty-sub">Secured Minecraft accounts will appear here once processed.</p>
                <button type="button" class="btn btn-primary btn-sm" onclick="App.navigate('secure')">Secure account</button>
              `}
            </div>
          </div>
        </section>

        <!-- Live Activity Feed + Quick Secure Widget -->
        <section class="sc-overview-ops-grid" aria-label="Live feed and quick secure">
          <div class="sc-card sc-detail-section">
            <div class="sc-panel-head">
              <div style="display:flex;align-items:center;gap:8px;">
                <span class="sc-status-dot" aria-hidden="true"></span>
                <h2 class="sc-panel-title">Live activity feed</h2>
              </div>
              <span class="sc-micro-label">REAL-TIME SSE</span>
            </div>
            <div id="sc-live-feed-list" class="sc-info-rows"></div>
          </div>

          <div class="sc-card sc-detail-section">
            <div class="sc-panel-head">
              <h2 class="sc-panel-title">Quick Secure</h2>
              <div class="sc-segmented">
                <button type="button" class="sc-seg-btn ${this.quickTab === 'otp' ? 'active' : ''}" onclick="OverviewView.setQuickTab('otp')">OTP</button>
                <button type="button" class="sc-seg-btn ${this.quickTab === 'rec' ? 'active' : ''}" onclick="OverviewView.setQuickTab('rec')">Rec Code</button>
                <button type="button" class="sc-seg-btn ${this.quickTab === 'zyger' ? 'active' : ''}" onclick="OverviewView.setQuickTab('zyger')">Zyger</button>
              </div>
            </div>
            <form id="ov-quick-secure-form" onsubmit="OverviewView.submitQuickSecure(event)" style="display:flex;flex-direction:column;gap:10px;">
              <input id="ov-qs-email" type="email" class="form-input" placeholder="Microsoft email" required>
              ${this.quickTab === 'otp' ? `
                <input id="ov-qs-code" type="text" class="form-input" placeholder="6-digit OTP code" required>
              ` : (this.quickTab === 'rec' ? `
                <input id="ov-qs-code" type="text" class="form-input" placeholder="25-character recovery code" required>
              ` : `
                <input id="ov-qs-pass" type="password" class="form-input" placeholder="Password" required>
                <input id="ov-qs-code" type="text" class="form-input" placeholder="2FA Secret Key" required>
              `)}
              <div style="display:flex;gap:8px;justify-content:space-between;align-items:center;flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('secure')">Full Studio →</button>
                <button type="submit" id="ov-qs-submit" class="btn btn-primary btn-sm">Secure Now</button>
              </div>
            </form>
          </div>
        </section>

        <!-- Three-Column Summary Strip -->
        <section class="sc-card sc-summary-strip" aria-label="Highlights">
          <div class="sc-summary-cell">
            <span class="sc-micro-label">TOP ACCOUNT</span>
            <div class="sc-summary-value">${stats.topAccount ? AccountDetailView.escapeHtml(stats.topAccount.username || stats.topAccount.uid) : '&mdash;'}</div>
            <span class="sc-summary-caption">${stats.topAccount ? AccountDetailView.escapeHtml(stats.topAccount.ownsmc || 'Latest secured') : 'No data yet'}</span>
          </div>
          <div class="sc-summary-cell">
            <span class="sc-micro-label">BEST DAY</span>
            <div class="sc-summary-value">${stats.bestDay ? `${stats.bestDay.count} secured` : '&mdash;'}</div>
            <span class="sc-summary-caption">${stats.bestDay ? stats.bestDay.date : 'No data yet'}</span>
          </div>
          <div class="sc-summary-cell">
            <span class="sc-micro-label">BEST MONTH</span>
            <div class="sc-summary-value">${stats.bestMonth ? `${stats.bestMonth.count} secured` : '&mdash;'}</div>
            <span class="sc-summary-caption">${stats.bestMonth ? stats.bestMonth.month : 'No data yet'}</span>
          </div>
        </section>

        <!-- Wide Your Bots Card -->
        <section class="sc-card sc-bots-panel" aria-label="Your bots">
          <div class="sc-panel-head">
            <h2 class="sc-panel-title">Your bots</h2>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('bots')">Manage Bots</button>
          </div>
          ${Array.isArray(stats.bots) && stats.bots.length ? `
            <div class="sc-info-rows" style="margin-top:12px;">
              ${stats.bots.map(b => `
                <div class="sc-info-row">
                  <span class="sc-info-val">${AccountDetailView.escapeHtml(b.lastsavedname || `Bot #${b.botnumber || b.id}`)}</span>
                  <span class="badge-tag success">Slot #${b.botnumber || b.id}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="sc-empty-center sc-bots-empty">
              <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg>
              </div>
              <p class="sc-empty-title">No bots yet</p>
              <p class="sc-empty-sub">Bot slots will appear here when connected.</p>
              <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('bots')">Add bot</button>
            </div>
          `}
        </section>
      </div>
    `;

    this._paintFeed();
  },

  _paintFeed() {
    const el = document.getElementById('sc-live-feed-list');
    if (!el) return;
    if (!this._feedItems.length) {
      el.innerHTML = '<p class="sc-empty-sub" style="margin:6px 0;">Waiting for live secured accounts or incoming OTP emails…</p>';
      return;
    }
    el.innerHTML = this._feedItems.slice(0, 6).map(item => `
      <div class="sc-info-row" style="cursor:pointer;" onclick="${item.type === 'account' ? `App.navigate('account', { uid: '${AccountDetailView.escapeHtml(item.id)}' })` : `App.navigate('emails')`}">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <span class="badge-tag ${item.type === 'account' ? 'success' : 'info'}">${item.type === 'account' ? 'SECURED' : 'MAIL'}</span>
          <div style="min-width:0;">
            <div class="sc-info-val" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px;">${AccountDetailView.escapeHtml(item.title)}</div>
            <div class="sc-share-meta">${AccountDetailView.escapeHtml(item.subtitle)}</div>
          </div>
        </div>
        <span class="sc-share-meta" style="font-variant-numeric:tabular-nums;">${item.ts ? new Date(item.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</span>
      </div>
    `).join('');
  },

  setQuickTab(tab) {
    this.quickTab = tab;
    this.render();
  },

  async submitQuickSecure(e) {
    e.preventDefault();
    const btn = document.getElementById('ov-qs-submit');
    const email = document.getElementById('ov-qs-email')?.value?.trim();
    const code = document.getElementById('ov-qs-code')?.value?.trim();
    const password = document.getElementById('ov-qs-pass')?.value?.trim();
    if (!email || !code) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Securing…'; }
    try {
      let res;
      if (this.quickTab === 'otp') res = await API.post('/api/secure/otp', { email, otp: code });
      else if (this.quickTab === 'rec') res = await API.post('/api/secure/rec', { email, recoveryCode: code });
      else res = await API.post('/api/secure/zyger', { email, password, secretKey: code });
      Toasts.success(res.partial ? (res.warning || 'Account recovered (partial)') : 'Account secured!');
      if (res.uid) App.navigate('account', { uid: res.uid });
    } catch (err) {
      Toasts.error(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Secure Now'; }
    }
  },

  getPeriodEmptyText() {
    if (this.selectedPeriod === 'month') return 'No secure history in this month.';
    if (this.selectedPeriod === 'year') return 'No secure history in this year.';
    return 'No secure history in this period.';
  },

  setPeriod(period) {
    this.selectedPeriod = period;
    this.render();
  }
};

window.OverviewView = OverviewView;
