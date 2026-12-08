// Dedicated Account Detail & Passcode-Protected Share View — secured.cat
const AccountDetailView = {
  currentUid: null,
  currentAccount: null,
  shares: [],
  activeTab: 'general',
  activeStatTab: 'bedwars',
  _totpTimer: null,
  _passwordVisible: false,

  switchInspectorTab(tab) {
    this.activeTab = tab;
    const container = document.getElementById('view-content');
    if (container && this.currentAccount) {
      container.innerHTML = this.buildAccountPageHtml(this.currentAccount, { isSharedView: Boolean(this._isSharedView) });
      this._startTotpTicker();
    }
  },

  switchStatTab(tab) {
    this.activeStatTab = tab;
    const container = document.getElementById('view-content');
    if (container && this.currentAccount) {
      container.innerHTML = this.buildAccountPageHtml(this.currentAccount, { isSharedView: Boolean(this._isSharedView) });
      this._startTotpTicker();
    }
  },

  togglePasswordReveal() {
    this._passwordVisible = !this._passwordVisible;
    const el = document.getElementById('inspector-pass-val');
    if (el && this.currentAccount) {
      el.textContent = this._passwordVisible ? (this.currentAccount.password || 'None') : '••••••••••••';
    }
  },

  async _computeTotp(secretRaw) {
    try {
      const clean = String(secretRaw || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
      if (!clean || clean === 'DISABLED') return null;
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      let bits = '';
      for (const c of clean) {
        const idx = alphabet.indexOf(c);
        if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
      }
      const bytes = [];
      for (let i = 0; i + 8 <= bits.length; i += 8) {
        bytes.push(parseInt(bits.slice(i, i + 8), 2));
      }
      if (!bytes.length || !window.crypto?.subtle) return null;
      const counter = Math.floor(Date.now() / 1000 / 30);
      const buf = new ArrayBuffer(8);
      const view = new DataView(buf);
      view.setUint32(4, counter);
      const key = await crypto.subtle.importKey('raw', new Uint8Array(bytes), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
      const offset = sig[sig.length - 1] & 0xf;
      const bin = ((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3];
      return String(bin % 1000000).padStart(6, '0');
    } catch (_) {
      return null;
    }
  },

  _startTotpTicker() {
    if (this._totpTimer) clearInterval(this._totpTimer);
    if (!this.currentAccount?.secretkey || this.currentAccount.secretkey === 'Disabled') {
      return;
    }
    const update = async () => {
      const ring = document.getElementById('totp-ring-progress');
      const secEl = document.getElementById('totp-sec-text');
      const codeEl = document.getElementById('totp-live-code');
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = 30 - (nowSec % 30);
      if (secEl) secEl.textContent = `${rem}s`;
      if (ring) {
        const circ = 2 * Math.PI * 14;
        ring.style.strokeDasharray = `${circ}`;
        ring.style.strokeDashoffset = `${circ * (1 - rem / 30)}`;
      }
      if (codeEl && this.currentAccount?.secretkey && this.currentAccount.secretkey !== 'Disabled') {
        const code = await this._computeTotp(this.currentAccount.secretkey);
        if (code) codeEl.textContent = code;
      }
    };
    update();
    this._totpTimer = setInterval(update, 1000);
  },

  _getCapeImageUrl(name) {
    const low = String(name || '').toLowerCase().replace(/[’`]/g, "'");
    const fileMap = [
      ['minecon 2016', 'MINECON_2016_Cape.png'],
      ['minecon 2015', 'MINECON_2015_Cape.png'],
      ['minecon 2013', 'MINECON_2013_Cape.png'],
      ['minecon 2012', 'MINECON_2012_Cape.png'],
      ['minecon 2011', 'MINECON_2011_Cape.png'],
      ['minecon 2019', 'MINECON_2019_Cape.png'],
      ['mojang classic', 'Mojang_Classic_Cape.png'],
      ['mojang studios', 'Mojang_Studios_Cape.png'],
      ['mojang', 'Mojang_Cape.png'],
      ['mojira', 'Moderator_Cape.png'],
      ['migrator', 'Migrator_Cape.png'],
      ['vanilla', 'Vanilla_Cape.png'],
      ['pan', 'The_Pan_Cape.png'],
      ["founder's", "Founder's_Cape.png"],
      ['founders', "Founder's_Cape.png"],
      ['common', 'Common_Cape_BE.png'],
      ['cherry', 'Cherry_Blossom_Cape_JE.png'],
      ['purple heart', 'Purple_Heart_Cape_JE.png'],
      ["follower's", "Follower's_Cape_JE.png"],
      ['followers', "Follower's_Cape_JE.png"],
      ['mcc', 'MCC_15th_Year_Cape_JE.png'],
      ['15th anniversary', '15th_Anniversary_Cape_JE.png'],
      ['creeper', '15th_Anniversary_Cape_JE.png'],
      ['copper', 'Copper_Cape.png'],
      ['cobalt', 'Cobalt_Cape_render.png'],
      ['crafter', 'Crafter_Cape_JE.png'],
      ['experience', 'Minecraft_Experience_Cape_JE.png'],
      ['moonlight', 'Moonlight_Trail_Cape_JE.png'],
      ['realms', 'Realms_MapMaker_Cape.png'],
      ['mapmaker', 'Realms_MapMaker_Cape.png'],
      ['scrolls', 'Scrolls_Champion_Cape.png'],
      ['translator', 'Translator_Cape.png'],
      ['home', 'Home_Cape_JE.png'],
      ['menace', 'Menace_Cape_JE.png'],
      ['oxeye', 'OxeyeCape.png'],
      ['progress pride', 'Progress_Pride_Cape_rv3.png'],
      ['pride', 'Progress_Pride_Cape_rv3.png']
    ];
    for (const [key, filename] of fileMap) {
      if (low.includes(key)) {
        return `https://minecraft.wiki/wiki/Special:FilePath/${encodeURIComponent(filename)}`;
      }
    }
    return null;
  },

  _renderCapeSvg(name) {
    const url = this._getCapeImageUrl(name);
    if (url) {
      return `
        <img src="${url}" alt="${this.escapeHtml(name)}" width="26" height="40" loading="lazy"
             style="width:26px;height:40px;object-fit:contain;image-rendering:pixelated;border-radius:3px;flex-shrink:0;"
             onerror="this.style.display='none'" />
      `;
    }
    return `<svg class="sc-ic" width="20" height="20" style="flex-shrink:0;color:var(--primary-blush);" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg>`;
  },

  async refreshSsidToken() {
    const ssid = this.currentAccount?.extra?.ssid;
    if (!ssid) return Toasts.warning('No SSID stored on this account');
    try {
      const res = await API.post('/api/tools/ssid/check', { ssid });
      if (res.valid) Toasts.success(`SSID valid for ${res.profile?.name || 'account'}`);
      else Toasts.error(res.error || 'SSID expired or invalid');
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatCoins(num) {
    const n = Number(num) || 0;
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
    return String(Math.round(n));
  },

  formatDate(ts, isSeconds = false) {
    if (!ts) return 'N/A';
    const ms = isSeconds ? Number(ts) * 1000 : Number(ts);
    if (!Number.isFinite(ms) || ms <= 0) return 'N/A';
    return new Date(ms).toLocaleString();
  },

  parseDeepJson(raw) {
    let val = raw;
    for (let i = 0; i < 3; i++) {
      if (typeof val !== 'string') break;
      const trimmed = val.trim();
      if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
      if ((trimmed.startsWith('{') || trimmed.startsWith('[') || trimmed.startsWith('"'))) {
        try {
          val = JSON.parse(trimmed);
          continue;
        } catch (_) {
          break;
        }
      }
      break;
    }
    return val;
  },

  formatOgoHtml(raw) {
    const parsed = this.parseDeepJson(raw);
    if (!parsed) return '<span class="sc-muted-text">N/A</span>';
    if (typeof parsed === 'object' && !Array.isArray(parsed)) {
      const fullName = [parsed.firstname, parsed.lastname].filter(Boolean).join(' ');
      const parts = [];
      if (parsed.email) parts.push(`<div><strong>Email:</strong> ${this.escapeHtml(parsed.email)}</div>`);
      if (fullName) parts.push(`<div><strong>Name:</strong> ${this.escapeHtml(fullName)}</div>`);
      if (parsed.birthday) parts.push(`<div><strong>DOB:</strong> ${this.escapeHtml(parsed.birthday)}</div>`);
      if (parsed.country) parts.push(`<div><strong>Country:</strong> ${this.escapeHtml(parsed.country)}</div>`);
      return parts.length ? `<div class="sc-meta-list">${parts.join('')}</div>` : '<span class="sc-muted-text">N/A</span>';
    }
    return this.escapeHtml(String(parsed));
  },

  formatGamertagHtml(newGt, oldGt) {
    const parsed = this.parseDeepJson(newGt);
    if (parsed && typeof parsed === 'object') {
      if (parsed.gamertag) return this.escapeHtml(parsed.gamertag);
      if (parsed.success === false && parsed.reason) {
        return `<span class="sc-muted-text">${this.escapeHtml(parsed.reason)}</span>`;
      }
    }
    if (typeof parsed === 'string' && parsed.trim()) return this.escapeHtml(parsed);
    if (oldGt && String(oldGt).trim()) return this.escapeHtml(oldGt);
    return '<span class="sc-muted-text">N/A</span>';
  },

  formatCardsHtml(raw) {
    const parsed = this.parseDeepJson(raw);
    if (!parsed || (Array.isArray(parsed) && parsed.length === 0)) {
      return '<span class="sc-muted-text">None</span>';
    }
    if (Array.isArray(parsed)) {
      const items = parsed.map(c => {
        const name = c?.paymentMethod?.display?.name || c?.details?.defaultDisplayName || c?.paymentMethod?.paymentMethodType || 'Payment Method';
        const last4 = c?.details?.lastFourDigits ? ` •••• ${c.details.lastFourDigits}` : '';
        const status = c?.status ? ` (${c.status})` : '';
        return `<div>${this.escapeHtml(name + last4 + status)}</div>`;
      });
      return `<div class="sc-meta-list">${items.join('')}</div>`;
    }
    return this.escapeHtml(String(parsed));
  },

  formatArrayFieldHtml(raw, key = null) {
    let parsed = this.parseDeepJson(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && key && Array.isArray(parsed[key])) {
      parsed = parsed[key];
    }
    if (!parsed || (Array.isArray(parsed) && parsed.length === 0)) {
      return '<span class="sc-muted-text">None</span>';
    }
    if (Array.isArray(parsed)) {
      const items = parsed.map(item => {
        if (typeof item === 'string') return `<div>${this.escapeHtml(item)}</div>`;
        if (item && typeof item === 'object') {
          const label = item.name || item.title || item.displayName || item.deviceName || item.city || item.country || item.id || 'Item';
          return `<div>${this.escapeHtml(String(label))}</div>`;
        }
        return `<div>${this.escapeHtml(String(item))}</div>`;
      });
      return `<div class="sc-meta-list">${items.join('')}</div>`;
    }
    return this.escapeHtml(String(parsed));
  },

  formatSsidHtml(raw) {
    if (!raw || raw === 'None' || raw === "Couldn't Get!") {
      return '<span class="sc-muted-text">Unavailable</span>';
    }
    const s = String(raw);
    return `<code class="sc-cred-val">${this.escapeHtml(s.length > 32 ? s.slice(0, 32) + '...' : s)}</code>`;
  },

  async render(uid) {
    const container = document.getElementById('view-content');
    if (!container) return;

    this.currentUid = uid;
    container.innerHTML = App.waveDots('Loading account profile...', 'lg');

    try {
      const [accRes, sharesRes] = await Promise.all([
        API.get(`/api/accounts/${encodeURIComponent(uid)}`),
        API.get(`/api/accounts/${encodeURIComponent(uid)}/shares`).catch(() => ({ data: [] }))
      ]);

      const acc = accRes.data;
      this.currentAccount = acc;
      this.shares = sharesRes.data || [];

      container.innerHTML = this.buildAccountPageHtml(acc, { isSharedView: false });
      this._startTotpTicker();
    } catch (err) {
      container.innerHTML = `
        <div class="sc-page">
          <div class="sc-detail-topbar">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('accounts')">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-left"/></svg>
              Back to Accounts
            </button>
          </div>
          <section class="sc-card sc-bots-panel">
            <div class="sc-empty-center">
              <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
                <svg class="sc-ic" width="20" height="20" aria-hidden="true"><use href="/assets/icons/sprite.svg#alert-circle"/></svg>
              </div>
              <p class="sc-empty-title">Unable to load account</p>
              <p class="sc-empty-sub">${this.escapeHtml(err.message || 'Account not found or access denied.')}</p>
            </div>
          </section>
        </div>
      `;
    }
  },

  buildAccountPageHtml(acc, { isSharedView = false } = {}) {
    const username = this.escapeHtml(acc.username || 'Unknown');
    const uid = this.escapeHtml(acc.uid || '');
    const ownsMc = acc.ownsmc && !String(acc.ownsmc).includes('Failed') && acc.ownsmc !== 'No MC';
    const rawCapesList = Array.isArray(acc.capesList) && acc.capesList.length
      ? acc.capesList
      : (acc.capes && acc.capes !== 'None' && acc.capes !== '[object Object]'
          ? String(acc.capes).split(',').map(s => s.trim()).filter(s => s && s !== '[object Object]' && s !== 'None')
          : []);
    const capes = this.escapeHtml(rawCapesList.length ? rawCapesList.join(', ') : 'No Capes');
    const stats = acc.stats || null;
    const extra = acc.extra || null;
    const skyblock = stats?.skyblock?.find(p => p.current) || stats?.skyblock?.[0] || null;
    const nwl = stats?.nwl && !isNaN(stats.nwl) ? Math.round(Number(stats.nwl)) : 0;
    const rank = stats?.rank && stats.rank !== 'null' ? this.escapeHtml(stats.rank) : 'None';

    return `
      <div class="sc-page sc-account-page">
        <!-- Top Navigation & Actions -->
        <div class="sc-detail-topbar">
          ${isSharedView ? `
            <div class="sc-shared-badge">
              <svg class="sc-ic" width="15" height="15" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg>
              <span>Shared Account Snapshot · secured.cat</span>
            </div>
          ` : `
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('accounts')">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-left"/></svg>
              Back to Accounts
            </button>
          `}

          <div class="sc-detail-actions">
            <button type="button" class="btn btn-secondary btn-sm" onclick="AccountDetailView.copyCombo()">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg>
              Copy Combo
            </button>
            ${isSharedView && typeof App !== 'undefined' && App.currentUser ? `
              <button type="button" class="btn btn-primary btn-sm" id="btn-save-shared-account" onclick="AccountDetailView.saveSharedAccount()">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg>
                Save to My Accounts
              </button>
            ` : ''}
            ${!isSharedView ? `
              <button type="button" class="btn btn-primary btn-sm" onclick="AccountDetailView.openShareModal()">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg>
                Share Account
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="AccountsView.openMoveModal('${uid}')">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#arrow-swap-horizontal"/></svg>
                Transfer
              </button>
              <button type="button" class="btn btn-danger btn-sm" onclick="AccountDetailView.deleteCurrent('${uid}')">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#trash"/></svg>
                Delete
              </button>
            ` : ''}
          </div>
        </div>

        <!-- 2-Column Executive Inspector -->
        <div class="sc-inspector-layout">
          <!-- Left Sidebar Column (320px) -->
          <aside class="sc-inspector-sidebar">
            <!-- Character Identity Card -->
            <section class="sc-card sc-detail-section" style="text-align:center;">
              <div class="sc-hero-avatar" style="margin:0 auto 12px;">
                <img src="https://mc-heads.net/body/${encodeURIComponent(acc.username || 'Steve')}/right"
                     width="110" height="220"
                     onerror="this.src='https://mc-heads.net/body/MHF_Steve/right'"
                     alt="${username} skin" />
              </div>
              <h1 class="sc-page-title" style="font-size:1.35rem;">${username}</h1>
              <div style="display:flex;align-items:center;justify-content:center;gap:6px;margin:6px 0 10px;">
                <code class="account-uid-tag" style="font-family:var(--font-mono);">#${uid}</code>
                <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px;" onclick="API.copyText('${uid}', 'UID')" aria-label="Copy UID">
                  <svg class="sc-ic" width="12" height="12" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg>
                </button>
              </div>
              <div class="sc-hero-badges" style="justify-content:center;">
                <span class="badge-tag ${ownsMc ? 'success' : 'danger'}">${this.escapeHtml(acc.ownsmc || 'Unknown')}</span>
                ${rank !== 'None' ? `<span class="badge-tag warning">${rank}</span>` : ''}
                ${acc.quarantine ? `<span class="badge-tag danger">Quarantined</span>` : ''}
              </div>
              <p class="sc-hero-sub" style="margin-top:8px;">Added ${this.formatDate(acc.time, true)}</p>
            </section>

            <!-- Interactive Valuation Card -->
            <section class="sc-card sc-detail-section" aria-label="Account valuation">
              <div class="sc-panel-head">
                <h2 class="sc-panel-title">Account Value</h2>
                <span class="sc-val-num" id="detail-val-total" style="color:var(--primary-blush);font-size:1.15rem;font-weight:800;font-family:var(--font-mono);">
                  $${Number(acc.estimatedValue ?? 4.75).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div id="detail-val-items" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                ${(acc.valueItems && acc.valueItems.length ? acc.valueItems : [{ label: 'Starting Price', amount: 4.75 }]).map((item) => `
                  <span class="badge-tag info" style="font-family:var(--font-mono);font-size:0.72rem;">
                    ${this.escapeHtml(item.label)}: $${Number(item.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                `).join('')}
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--border-subtle);">
                <div>
                  <label class="form-label" style="font-size:0.72rem;">Donut SMP Days ($0.50/d)</label>
                  <input type="number" min="0" step="0.5" id="detail-donut-days" class="form-input" value="${Number(stats?.donut?.playtimeDays ?? acc.valueBreakdown?.donutDays ?? 0)}" oninput="AccountDetailView.recalculateDetailValue()" />
                </div>
                <div>
                  <label class="form-label" style="font-size:0.72rem;">Donut SMP Coins M ($0.04/M)</label>
                  <input type="number" min="0" step="1" id="detail-donut-coins" class="form-input" value="${Number(stats?.donut?.moneyMillions ?? acc.valueBreakdown?.donutCoinsMillions ?? 0)}" oninput="AccountDetailView.recalculateDetailValue()" />
                </div>
                <label class="form-checkbox-label" style="padding:4px 0;">
                  <input type="checkbox" id="detail-donut-plus" onchange="AccountDetailView.recalculateDetailValue()" />
                  <span>Donut SMP+ (+$5.00)</span>
                </label>
              </div>
            </section>

            <!-- Visual Capes Grid -->
            <section class="sc-card sc-detail-section" aria-label="Account capes">
              <div class="sc-panel-head">
                <h2 class="sc-panel-title">Capes (${rawCapesList.length})</h2>
                <span class="sc-micro-label">COSMETICS</span>
              </div>
              ${rawCapesList.length ? `
                <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
                  ${rawCapesList.map(c => `
                    <div style="display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:8px;background:var(--bg-subtle);border:1px solid var(--border-color);">
                      ${this._renderCapeSvg(c)}
                      <span style="font-size:0.74rem;font-weight:600;line-height:1.2;word-break:break-word;">${this.escapeHtml(c)}</span>
                    </div>
                  `).join('')}
                </div>
              ` : `<p class="sc-empty-sub">No capes detected.</p>`}
            </section>
          </aside>

          <!-- Right Main Panel (Tabbed Workspace) -->
          <div class="sc-inspector-main">
            <section class="sc-card sc-detail-section">
              <div class="sc-tabs" role="tablist" style="margin-bottom:16px;flex-wrap:wrap;">
                ${[
                  ['general', 'General'],
                  ['ogi', 'OGI Info'],
                  ['minecraft', 'Minecraft'],
                  ['billing', 'Billing & Apps']
                ].map(([tid, tlabel]) => `
                  <button type="button" class="sc-tab-btn ${this.activeTab === tid ? 'active' : ''}" onclick="AccountDetailView.switchInspectorTab('${tid}')">${tlabel}</button>
                `).join('')}
              </div>

              ${this.activeTab === 'general' ? `
                <div class="sc-cred-list">
                  ${this.renderCopyRow('Email Address', acc.email || 'None', 'Email')}
                  <div class="sc-cred-row">
                    <div class="sc-cred-info">
                      <span class="sc-micro-label">Password</span>
                      <code id="inspector-pass-val" class="sc-cred-val">${this._passwordVisible ? this.escapeHtml(acc.password || 'None') : '••••••••••••'}</code>
                    </div>
                    <div style="display:flex;gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="AccountDetailView.togglePasswordReveal()">Show/Hide</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="API.copyText('${this.escapeHtml(acc.password || '')}', 'Password')" aria-label="Copy Password">
                        <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg>
                      </button>
                    </div>
                  </div>
                  ${this.renderCopyRow('25-Digit Recovery Code', acc.recoverycode || 'None', 'Recovery Code', true)}
                  ${this.renderCopyRow('Secondary / Rescue Email', acc.secemail || 'None', 'Secondary Email')}
                  <div class="sc-cred-row">
                    <div class="sc-cred-info">
                      <span class="sc-micro-label">2FA TOTP Code &amp; Secret</span>
                      ${acc.secretkey && acc.secretkey !== 'Disabled' ? `
                        <div style="display:flex;align-items:center;gap:10px;margin-top:2px;">
                          <code id="totp-live-code" class="sc-cred-val is-accent" style="font-size:1.05rem;font-weight:700;">••••••</code>
                          <code class="sc-cred-val" style="font-size:0.75rem;color:var(--text-dim);">${this.escapeHtml(acc.secretkey)}</code>
                        </div>
                      ` : `
                        <code class="sc-cred-val" style="color:var(--text-dim);">Disabled</code>
                      `}
                    </div>
                    ${acc.secretkey && acc.secretkey !== 'Disabled' ? `
                      <div style="display:flex;align-items:center;gap:8px;">
                        <div style="position:relative;display:inline-flex;align-items:center;justify-content:center;" title="TOTP Refresh Timer">
                          <svg class="sc-totp-ring" viewBox="0 0 36 36">
                            <circle cx="18" cy="18" r="14" fill="none" stroke="var(--border-color)" stroke-width="3"/>
                            <circle id="totp-ring-progress" cx="18" cy="18" r="14" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round" transform="rotate(-90 18 18)"/>
                          </svg>
                          <span id="totp-sec-text" class="sc-timer" style="position:absolute;font-size:0.62rem;font-family:var(--font-mono);color:var(--text-main);">30s</span>
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="API.copyText(document.getElementById('totp-live-code')?.textContent || '${this.escapeHtml(acc.secretkey)}', '2FA Code')" aria-label="Copy 2FA">
                          <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg>
                        </button>
                      </div>
                    ` : ''}
                  </div>
                </div>
              ` : ''}

              ${this.activeTab === 'ogi' ? (extra ? `
                <div class="sc-meta-grid">
                  ${this.renderMetaItem('Original Account (OGO)', this.formatOgoHtml(extra.ogo), true)}
                  ${this.renderMetaItem('Xbox / MS Gamertag', this.formatGamertagHtml(extra.newgamertag, extra.gtg), true)}
                  ${this.renderMetaItem('Creation Date', extra.creationdate || 'N/A')}
                  ${this.renderMetaItem('Addresses', this.formatArrayFieldHtml(extra.addresses), true)}
                  ${this.renderMetaItem('Devices', this.formatArrayFieldHtml(extra.devices, 'devices'), true)}
                </div>
              ` : `<p class="sc-empty-sub">No OGI metadata captured for this account.</p>`) : ''}

              ${this.activeTab === 'minecraft' ? `
                <div class="sc-meta-grid">
                  ${this.renderMetaItem('Username', acc.username || 'N/A')}
                  ${this.renderMetaItem('Account UID / UUID', acc.uid || 'N/A')}
                  ${this.renderMetaItem('Ownership', acc.ownsmc || 'Unknown')}
                  ${this.renderMetaItem('Created At', extra?.creationdate || this.formatDate(acc.time, true))}
                  ${this.renderMetaItem('Session ID (SSID)', this.formatSsidHtml(extra?.ssid), true)}
                </div>
                <div style="margin-top:14px;">
                  <button type="button" class="btn btn-primary" style="width:100%;" onclick="AccountDetailView.refreshSsidToken()">
                    <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#refresh"/></svg>
                    Verify / Refresh SSID Session
                  </button>
                </div>
              ` : ''}

              ${this.activeTab === 'billing' ? (extra ? `
                <div class="sc-meta-grid">
                  ${this.renderMetaItem('Payment Methods / Cards', this.formatCardsHtml(extra.cards), true)}
                  ${this.renderMetaItem('Subscriptions', this.formatArrayFieldHtml(extra.subscriptions), true)}
                  ${this.renderMetaItem('Lunar Cosmetics', extra.lunar ? this.escapeHtml(String(extra.lunar).slice(0, 120)) : 'None')}
                </div>
              ` : `<p class="sc-empty-sub">No billing or app metadata captured.</p>`) : ''}
            </section>

            <!-- Server Statistics Card -->
            <section class="sc-card sc-detail-section" aria-label="Account statistics">
              <div class="sc-panel-head">
                <h2 class="sc-panel-title">Server Statistics</h2>
                <div class="sc-tabs" style="margin:0;flex-wrap:wrap;">
                  ${[
                    ['bedwars', 'BedWars'],
                    ['skywars', 'SkyWars'],
                    ['skyblock', 'SkyBlock'],
                    ['general', 'General'],
                    ['donut', 'DonutSMP']
                  ].map(([sid, slabel]) => `
                    <button type="button" class="sc-tab-btn ${this.activeStatTab === sid ? 'active' : ''}" style="padding:4px 10px;font-size:0.74rem;" onclick="AccountDetailView.switchStatTab('${sid}')">${slabel}</button>
                  `).join('')}
                </div>
              </div>
              ${this.activeStatTab === 'donut' ? `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:10px 0 12px;">
                  <span style="font-size:0.78rem;color:var(--text-muted);">Live data from <code>donutapi.xyz</code></span>
                  ${!isSharedView ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-refresh-donut" onclick="AccountDetailView.refreshDonutStats()">Fetch / Refresh DonutSMP</button>` : ''}
                </div>
                ${stats?.donut ? `
                  <div class="sc-stats-grid">
                    <div class="sc-stat-box"><span class="sc-micro-label">BALANCE</span><div class="sc-stat-num is-accent">${this.formatCoins(stats.donut.money)}</div><span class="sc-stat-sub">${stats.donut.moneyMillions}M coins</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">PLAYTIME</span><div class="sc-stat-num">${stats.donut.playtimeDays}d</div><span class="sc-stat-sub">${stats.donut.playtimeHours}h total</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">SHARDS</span><div class="sc-stat-num">${Number(stats.donut.shards || 0).toLocaleString()}</div><span class="sc-stat-sub">Mobs: ${Number(stats.donut.mobsKilled || 0).toLocaleString()}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">KILLS / DEATHS</span><div class="sc-stat-num">${stats.donut.kills || 0} / ${stats.donut.deaths || 0}</div><span class="sc-stat-sub">Broken: ${Number(stats.donut.brokenBlocks || 0).toLocaleString()}</span></div>
                  </div>
                ` : `<p class="sc-empty-sub">No DonutSMP stats fetched yet. Click <b>Fetch / Refresh DonutSMP</b> above.</p>`}
              ` : stats ? `
                <div class="sc-stats-grid" style="margin-top:12px;">
                  ${this.activeStatTab === 'bedwars' ? `
                    <div class="sc-stat-box"><span class="sc-micro-label">BEDWARS STAR</span><div class="sc-stat-num">${stats.bedwars?.level || 0}&#9733;</div><span class="sc-stat-sub">FKDR: ${stats.bedwars?.fkdr || 0}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">WINS</span><div class="sc-stat-num">${stats.bedwars?.wins || 0}</div><span class="sc-stat-sub">Losses: ${stats.bedwars?.losses || 0}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">FINAL KILLS</span><div class="sc-stat-num">${stats.bedwars?.finalKills || 0}</div><span class="sc-stat-sub">WLR: ${stats.bedwars?.wlr || 0}</span></div>
                  ` : ''}
                  ${this.activeStatTab === 'skywars' ? `
                    <div class="sc-stat-box"><span class="sc-micro-label">SKYWARS LEVEL</span><div class="sc-stat-num">${stats.skywars?.levels || 0}&#9733;</div><span class="sc-stat-sub">Kills: ${stats.skywars?.kills || 0}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">WINS</span><div class="sc-stat-num">${stats.skywars?.wins || 0}</div><span class="sc-stat-sub">KDR: ${stats.skywars?.kdr || 0}</span></div>
                  ` : ''}
                  ${this.activeStatTab === 'skyblock' ? `
                    <div class="sc-stat-box"><span class="sc-micro-label">SKYBLOCK NETWORTH</span><div class="sc-stat-num is-accent">${this.formatCoins(skyblock?.networth || 0)}</div><span class="sc-stat-sub">${this.escapeHtml(skyblock?.cute_name || 'Profile')}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">SB LEVEL</span><div class="sc-stat-num">${skyblock?.levels || 0}</div><span class="sc-stat-sub">Skill Avg: ${skyblock?.skills?.average || 0}</span></div>
                  ` : ''}
                  ${this.activeStatTab === 'general' ? `
                    <div class="sc-stat-box"><span class="sc-micro-label">NETWORK LEVEL</span><div class="sc-stat-num">${nwl}</div><span class="sc-stat-sub">Rank: ${rank}</span></div>
                    <div class="sc-stat-box"><span class="sc-micro-label">DUELS WINS</span><div class="sc-stat-num">${stats.duels?.wins || 0}</div><span class="sc-stat-sub">WLR: ${stats.duels?.WLRatio || 0}</span></div>
                  ` : ''}
                </div>
              ` : `<p class="sc-empty-sub">No Hypixel statistics stored for this account.</p>`}
            </section>

            ${!isSharedView ? this.renderShareManagerCard() : ''}
          </div>
        </div>
      </div>
    `;
  },

  renderCopyRow(label, value, copyLabel, highlight = false) {
    const safeVal = this.escapeHtml(value);
    return `
      <div class="sc-cred-row">
        <div class="sc-cred-info">
          <span class="sc-micro-label">${label}</span>
          <code class="sc-cred-val ${highlight ? 'is-accent' : ''}">${safeVal}</code>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="API.copyText('${this.escapeHtml(value)}', '${copyLabel}')" aria-label="Copy ${label}">
          <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg>
        </button>
      </div>
    `;
  },

  renderMetaItem(label, value, isHtml = false) {
    return `
      <div class="sc-meta-item">
        <span class="sc-micro-label">${label}</span>
        <div class="sc-meta-val">${isHtml ? value : this.escapeHtml(value)}</div>
      </div>
    `;
  },

  renderShareManagerCard() {
    return `
      <section class="sc-card sc-detail-section" aria-label="Shareable links">
        <div class="sc-panel-head">
          <div>
            <h2 class="sc-panel-title">Shareable Links</h2>
            <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Create a passcode-protected link to share this account's statistics and details.</p>
          </div>
        </div>

        <form class="sc-inline-share-form" onsubmit="AccountDetailView.createShareLink(true); return false;">
          <input type="password" id="inline-share-passcode" class="form-input" placeholder="Set passcode (4–64 chars)" minlength="4" maxlength="64" required />
          <select id="inline-share-expiry" class="form-input sc-share-expiry-select">
            <option value="0">Never expires</option>
            <option value="24">24 hours</option>
            <option value="168">7 days</option>
            <option value="720">30 days</option>
          </select>
          <button type="submit" id="btn-inline-create-share" class="btn btn-primary btn-sm">
            <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg>
            Create Share Link
          </button>
        </form>

        <div id="sc-shares-list">
          ${this.renderSharesListHtml()}
        </div>
      </section>
    `;
  },

  renderSharesListHtml() {
    if (!this.shares.length) {
      return `<p class="sc-empty-sub">No active share links for this account yet.</p>`;
    }
    return `
      <div class="sc-shares-table">
        ${this.shares.map(s => {
          const shareUrl = `${window.location.origin}/share/${s.share_token}`;
          return `
            <div class="sc-share-row">
              <div class="sc-share-row-info">
                <code class="sc-share-url">${this.escapeHtml(shareUrl)}</code>
                <span class="sc-share-meta">
                  Created ${this.formatDate(s.created_at)} · Views: ${s.views || 0}${s.expires_at ? ` · Expires ${this.formatDate(s.expires_at)}` : ' · No expiry'}
                </span>
              </div>
              <div class="sc-share-row-actions">
                <button type="button" class="btn btn-secondary btn-sm" onclick="API.copyText('${this.escapeHtml(shareUrl)}', 'Share Link')">
                  <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#copy"/></svg> Copy
                </button>
                <button type="button" class="btn btn-danger btn-sm" onclick="AccountDetailView.revokeShare(${s.id})" aria-label="Revoke share link">
                  <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#trash"/></svg>
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  openShareModal() {
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label" for="share-passcode-input">Passcode (required to unlock)</label>
        <input type="password" id="share-passcode-input" class="form-input" placeholder="Enter 4–64 character passcode" minlength="4" maxlength="64" autocomplete="new-password" />
      </div>
      <div class="form-group" style="margin-bottom:0;">
        <label class="form-label" for="share-expiry-select">Expiration</label>
        <select id="share-expiry-select" class="form-input">
          <option value="0">Never expires</option>
          <option value="24">24 hours</option>
          <option value="168">7 days</option>
          <option value="720">30 days</option>
        </select>
      </div>
      <div id="share-created-result" style="display:none;margin-top:14px;padding:12px;border-radius:10px;border:1px solid var(--primary-border);background:var(--primary-soft);">
        <div class="sc-micro-label" style="margin-bottom:6px;">SHARE LINK READY</div>
        <div style="display:flex;gap:8px;align-items:center;">
          <input type="text" id="share-created-url" class="form-input" readonly style="font-family:var(--font-mono);font-size:0.8rem;" />
          <button type="button" class="btn btn-primary btn-sm" onclick="API.copyText(document.getElementById('share-created-url').value, 'Share Link')">Copy</button>
        </div>
      </div>
    `;

    Modal.open({
      title: `Share Account: ${this.escapeHtml(this.currentAccount?.username || this.currentUid)}`,
      bodyHtml,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Close</button>
        <button type="button" class="btn btn-primary" id="btn-create-share-link" onclick="AccountDetailView.createShareLink()">Create Share Link</button>
      `
    });
  },

  async createShareLink(fromInline = false) {
    const passInput = document.getElementById(fromInline ? 'inline-share-passcode' : 'share-passcode-input');
    const expSelect = document.getElementById(fromInline ? 'inline-share-expiry' : 'share-expiry-select');
    const btn = document.getElementById(fromInline ? 'btn-inline-create-share' : 'btn-create-share-link');
    const passcode = passInput ? passInput.value.trim() : '';

    if (passcode.length < 4 || passcode.length > 64) {
      Toasts.error('Passcode must be between 4 and 64 characters.');
      return;
    }

    App.buttonLoading(btn, 'Creating...');
    try {
      const expiresInHours = Number(expSelect?.value || 0);
      const res = await API.post(`/api/accounts/${encodeURIComponent(this.currentUid)}/share`, {
        passcode,
        expiresInHours: expiresInHours > 0 ? expiresInHours : null
      });

      const fullUrl = `${window.location.origin}${res.data.url}`;
      const resultBox = document.getElementById('share-created-result');
      const resultUrl = document.getElementById('share-created-url');
      if (resultBox && resultUrl) {
        resultUrl.value = fullUrl;
        resultBox.style.display = 'block';
      }

      if (fromInline && passInput) {
        passInput.value = '';
      }

      this.shares.unshift(res.data);
      const listEl = document.getElementById('sc-shares-list');
      if (listEl) listEl.innerHTML = this.renderSharesListHtml();

      Toasts.success('Passcode-protected share link created!');
    } catch (err) {
      Toasts.error(err.message || 'Failed to create share link');
    } finally {
      App.buttonReset(btn);
    }
  },

  async revokeShare(shareId) {
    try {
      await API.delete(`/api/accounts/${encodeURIComponent(this.currentUid)}/share/${shareId}`);
      this.shares = this.shares.filter(s => s.id !== shareId);
      const listEl = document.getElementById('sc-shares-list');
      if (listEl) listEl.innerHTML = this.renderSharesListHtml();
      Toasts.success('Share link revoked.');
    } catch (err) {
      Toasts.error(err.message || 'Failed to revoke share link');
    }
  },

  copyCombo() {
    const acc = this.currentAccount;
    if (!acc) return;
    const str = `${acc.username || ''}:${acc.ownsmc || ''}:${acc.capes || 'None'}:${acc.recoverycode || ''}:${acc.email || ''}:${acc.secemail || ''}:${acc.secretkey || ''}:${acc.password || ''}`;
    API.copyText(str, 'Credentials');
  },

  async deleteCurrent(uid) {
    if (!confirm('Are you sure you want to delete this account?')) return;
    try {
      await API.delete(`/api/accounts/${encodeURIComponent(uid)}`);
      Toasts.success('Account deleted.');
      App.navigate('accounts');
    } catch (err) {
      Toasts.error(err.message || 'Failed to delete account');
    }
  },

  // Public Passcode-Protected Share Page (/share/<token>)
  async renderSharedPage(token) {
    const container = document.getElementById('view-content');
    if (!container) return;
    container.innerHTML = App.waveDots('Checking shared link...', 'lg');

    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}`);
      const payload = await res.json();
      if (!res.ok || !payload.success) {
        throw new Error(payload.error || 'Invalid or expired share link');
      }

      const meta = payload.data;
      container.innerHTML = `
        <div class="sc-page sc-share-gate">
          <section class="sc-card sc-share-lock-card">
            <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
              <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#lock"/></svg>
            </div>
            <h1 class="sc-page-title">Shared Account Protected</h1>
            <p class="sc-page-subtitle">Enter the passcode to view <strong>${this.escapeHtml(meta.username)}</strong> (${this.escapeHtml(meta.ownsmc)}).</p>

            <form class="sc-share-unlock-form" onsubmit="AccountDetailView.unlockShared('${this.escapeHtml(token)}'); return false;">
              <input type="password" id="unlock-passcode-input" class="form-input" placeholder="Enter passcode..." required autofocus />
              <button type="submit" id="btn-unlock-share" class="btn btn-primary">
                <svg class="sc-ic" width="15" height="15" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg>
                Unlock Account
              </button>
            </form>
            <p id="unlock-error-msg" class="sc-unlock-error" style="display:none;"></p>
          </section>
        </div>
      `;
    } catch (err) {
      container.innerHTML = `
        <div class="sc-page sc-share-gate">
          <section class="sc-card sc-share-lock-card">
            <div class="sc-icon-tile" data-icon-state="active" aria-hidden="true">
              <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#alert-circle"/></svg>
            </div>
            <h1 class="sc-page-title">Share Link Unavailable</h1>
            <p class="sc-page-subtitle">${this.escapeHtml(err.message)}</p>
          </section>
        </div>
      `;
    }
  },

  async unlockShared(token) {
    const input = document.getElementById('unlock-passcode-input');
    const errEl = document.getElementById('unlock-error-msg');
    const btn = document.getElementById('btn-unlock-share');
    const passcode = input ? input.value : '';

    if (errEl) errEl.style.display = 'none';
    App.buttonLoading(btn, 'Unlocking...');

    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode })
      });
      const payload = await res.json();
      if (!res.ok || !payload.success) {
        throw new Error(payload.error || 'Incorrect passcode');
      }

      this.currentAccount = payload.data;
      this._isSharedView = true;
      this._sharedToken = token;
      this._sharedPasscode = passcode;
      const container = document.getElementById('view-content');
      if (container) {
        container.innerHTML = this.buildAccountPageHtml(payload.data, { isSharedView: true });
        this._startTotpTicker();
      }
    } catch (err) {
      if (errEl) {
        errEl.textContent = err.message;
        errEl.style.display = 'block';
      }
    } finally {
      App.buttonReset(btn);
    }
  },

  async saveSharedAccount() {
    const btn = document.getElementById('btn-save-shared-account');
    if (!this._sharedToken || !this._sharedPasscode) return;
    App.buttonLoading(btn, 'Saving...');
    try {
      const res = await API.post(`/api/share/${encodeURIComponent(this._sharedToken)}/save`, {
        passcode: this._sharedPasscode
      });
      Toasts.success(res.message || 'Saved to your account list');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Saved';
      }
    } catch (err) {
      Toasts.error(err.message || 'Failed to save account');
      App.buttonReset(btn);
    }
  },

  async refreshDonutStats() {
    if (!this.currentUid) return;
    const btn = document.getElementById('btn-refresh-donut');
    App.buttonLoading(btn, 'Fetching...');
    try {
      const res = await API.post(`/api/accounts/${encodeURIComponent(this.currentUid)}/refresh-donut`, {});
      if (res.success && res.data) {
        this.currentAccount = res.data;
        this.activeStatTab = 'donut';
        const container = document.getElementById('view-content');
        if (container) {
          container.innerHTML = this.buildAccountPageHtml(res.data, { isSharedView: false });
          this._startTotpTicker();
        }
        Toasts.success('DonutSMP stats updated');
      }
    } catch (err) {
      Toasts.error(err.message || 'Failed to fetch DonutSMP stats');
    } finally {
      App.buttonReset(btn);
    }
  },

  async recalculateDetailValue() {
    const acc = this.currentAccount;
    if (!acc) return;
    const donutDays = Number(document.getElementById('detail-donut-days')?.value || 0);
    const donutCoinsMillions = Number(document.getElementById('detail-donut-coins')?.value || 0);
    const donutPlus = Boolean(document.getElementById('detail-donut-plus')?.checked);

    const b = acc.valueBreakdown || {};
    try {
      const res = await API.post('/api/tools/value', {
        username: acc.username || '',
        rank: b.rank || acc.stats?.rank || 'None',
        gifted: b.giftedCount ?? acc.stats?.giftedranks ?? acc.stats?.gifted ?? 0,
        skyblockNetworth: b.skyblockNetworthCoins ?? 0,
        capes: (b.matchedCapes || []).map((c) => c.name),
        donutDays,
        donutCoinsMillions,
        donutPlus
      });
      if (res.success && res.data) {
        const totalEl = document.getElementById('detail-val-total');
        const itemsEl = document.getElementById('detail-val-items');
        if (totalEl) {
          totalEl.textContent = `$${Number(res.data.totalUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
        if (itemsEl) {
          itemsEl.innerHTML = res.data.items.map((item) => `
            <span class="badge-tag info" style="font-family:var(--font-mono);font-size:0.78rem;">
              ${this.escapeHtml(item.label)}: $${Number(item.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          `).join('');
        }
      }
    } catch (_) {}
  }
};
