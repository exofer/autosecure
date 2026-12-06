// Dedicated Account Detail & Passcode-Protected Share View — secured.cat
const AccountDetailView = {
  currentUid: null,
  currentAccount: null,
  shares: [],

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
    const capes = this.escapeHtml(acc.capes && acc.capes !== 'None' ? acc.capes : 'No Capes');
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

        <!-- Account Hero Header -->
        <section class="sc-card sc-account-hero">
          <div class="sc-hero-avatar">
            <img src="https://mc-heads.net/body/${encodeURIComponent(acc.username || 'Steve')}/right"
                 onerror="this.src='https://mc-heads.net/body/MHF_Steve/right'"
                 alt="${username} skin" />
          </div>
          <div class="sc-hero-meta">
            <div class="sc-hero-title-row">
              <h1 class="sc-page-title">${username}</h1>
              <span class="account-uid-tag">#${uid}</span>
            </div>
            <div class="sc-hero-badges">
              <span class="badge-tag ${ownsMc ? 'success' : 'danger'}">${this.escapeHtml(acc.ownsmc || 'Unknown')}</span>
              <span class="badge-tag warning">${capes}</span>
              ${rank !== 'None' ? `<span class="badge-tag">${rank}</span>` : ''}
              ${acc.quarantine ? `<span class="badge-tag danger"><svg class="sc-ic" width="12" height="12" aria-hidden="true"><use href="/assets/icons/sprite.svg#lock"/></svg> Quarantined</span>` : ''}
            </div>
            <p class="sc-hero-sub">Added ${this.formatDate(acc.time, true)}</p>
          </div>
        </section>

        <!-- Statistics Section -->
        <section class="sc-card sc-detail-section" aria-label="Account statistics">
          <div class="sc-panel-head">
            <h2 class="sc-panel-title">Statistics</h2>
            <span class="sc-micro-label">HYPIXEL &amp; SKYBLOCK</span>
          </div>
          ${stats ? `
            <div class="sc-stats-grid">
              <div class="sc-stat-box">
                <span class="sc-micro-label">BEDWARS</span>
                <div class="sc-stat-num">${stats.bedwars?.level || 0}&#9733;</div>
                <span class="sc-stat-sub">FKDR: ${stats.bedwars?.fkdr || 0} · Wins: ${stats.bedwars?.wins || 0}</span>
              </div>
              <div class="sc-stat-box">
                <span class="sc-micro-label">SKYWARS</span>
                <div class="sc-stat-num">${stats.skywars?.levels || 0}&#9733;</div>
                <span class="sc-stat-sub">Kills: ${stats.skywars?.kills || 0} · Wins: ${stats.skywars?.wins || 0}</span>
              </div>
              <div class="sc-stat-box">
                <span class="sc-micro-label">DUELS</span>
                <div class="sc-stat-num">${stats.duels?.wins || 0}</div>
                <span class="sc-stat-sub">WLR: ${stats.duels?.WLRatio || 0}</span>
              </div>
              <div class="sc-stat-box">
                <span class="sc-micro-label">SKYBLOCK NETWORTH</span>
                <div class="sc-stat-num is-accent">${this.formatCoins(skyblock?.networth || 0)}</div>
                <span class="sc-stat-sub">${this.escapeHtml(skyblock?.cute_name || 'No Profile')} · Lv ${skyblock?.levels || 0}</span>
              </div>
              <div class="sc-stat-box">
                <span class="sc-micro-label">NETWORK LEVEL</span>
                <div class="sc-stat-num">${nwl}</div>
                <span class="sc-stat-sub">Rank: ${rank}</span>
              </div>
            </div>
          ` : `
            <p class="sc-empty-sub">No Hypixel statistics stored for this account.</p>
          `}
        </section>

        <!-- Account Valuation ($USD) -->
        <section class="sc-card sc-detail-section" aria-label="Account valuation">
          <div class="sc-panel-head">
            <h2 class="sc-panel-title">Account Valuation</h2>
            <span class="sc-micro-label" id="detail-val-total" style="color:var(--accent);font-size:0.95rem;font-weight:700;">
              $${Number(acc.estimatedValue ?? 4.75).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div id="detail-val-items" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            ${(acc.valueItems && acc.valueItems.length ? acc.valueItems : [{ label: 'Starting Price', amount: 4.75 }]).map((item) => `
              <span class="badge-tag info" style="font-family:var(--font-mono);font-size:0.78rem;">
                ${this.escapeHtml(item.label)}: $${Number(item.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            `).join('')}
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;align-items:end;padding-top:10px;border-top:1px solid var(--border-subtle,rgba(255,255,255,0.08));">
            <div>
              <label class="form-label" style="font-size:0.75rem;">Donut SMP Days ($0.50/d)</label>
              <input type="number" min="0" step="0.5" id="detail-donut-days" class="form-input" value="0" oninput="AccountDetailView.recalculateDetailValue()" />
            </div>
            <div>
              <label class="form-label" style="font-size:0.75rem;">Donut SMP Coins M ($0.04/M)</label>
              <input type="number" min="0" step="1" id="detail-donut-coins" class="form-input" value="0" oninput="AccountDetailView.recalculateDetailValue()" />
            </div>
            <div>
              <label class="form-checkbox-label" style="padding:8px 0;">
                <input type="checkbox" id="detail-donut-plus" onchange="AccountDetailView.recalculateDetailValue()" />
                <span>Donut SMP+ (+$5.00)</span>
              </label>
            </div>
          </div>
        </section>

        <!-- Two-Column Details: Account Details + Extra Details -->
        <div class="sc-detail-columns">
          <section class="sc-card sc-detail-section" aria-label="Account details">
            <div class="sc-panel-head">
              <h2 class="sc-panel-title">Account Details</h2>
              <span class="sc-micro-label">CREDENTIALS</span>
            </div>
            <div class="sc-cred-list">
              ${this.renderCopyRow('Email Address', acc.email || 'None', 'Email')}
              ${this.renderCopyRow('Password', acc.password || 'None', 'Password')}
              ${this.renderCopyRow('25-Digit Recovery Code', acc.recoverycode || 'None', 'Recovery Code', true)}
              ${this.renderCopyRow('Secondary / Rescue Email', acc.secemail || 'None', 'Secondary Email')}
              ${this.renderCopyRow('Secret Key (2FA TOTP)', acc.secretkey || 'Disabled', 'Secret Key')}
            </div>
          </section>

          <section class="sc-card sc-detail-section" aria-label="Extra information">
            <div class="sc-panel-head">
              <h2 class="sc-panel-title">Details &amp; Metadata</h2>
              <span class="sc-micro-label">PROFILE</span>
            </div>
            ${extra ? `
              <div class="sc-meta-grid">
                ${this.renderMetaItem('Original Account (OGO)', this.formatOgoHtml(extra.ogo), true)}
                ${this.renderMetaItem('Xbox Gamertag', this.formatGamertagHtml(extra.newgamertag, extra.gtg), true)}
                ${this.renderMetaItem('Payment Methods / Cards', this.formatCardsHtml(extra.cards), true)}
                ${this.renderMetaItem('Subscriptions', this.formatArrayFieldHtml(extra.subscriptions), true)}
                ${this.renderMetaItem('Addresses', this.formatArrayFieldHtml(extra.addresses), true)}
                ${this.renderMetaItem('Devices', this.formatArrayFieldHtml(extra.devices, 'devices'), true)}
                ${this.renderMetaItem('Creation Date', extra.creationdate || 'N/A')}
                ${this.renderMetaItem('SSID Token', this.formatSsidHtml(extra.ssid), true)}
              </div>
            ` : `
              <p class="sc-empty-sub">No extra metadata captured for this account.</p>
            `}
          </section>
        </div>

        ${!isSharedView ? this.renderShareManagerCard() : ''}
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
      const container = document.getElementById('view-content');
      if (container) {
        container.innerHTML = this.buildAccountPageHtml(payload.data, { isSharedView: true });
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
