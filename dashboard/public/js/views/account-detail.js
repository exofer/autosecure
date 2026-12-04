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
                ${this.renderMetaItem('Original Email (OGO)', extra.ogo || 'N/A')}
                ${this.renderMetaItem('Xbox Gamertag', extra.newgamertag || extra.gtg || 'N/A')}
                ${this.renderMetaItem('Linked Cards', extra.cards || 'None')}
                ${this.renderMetaItem('Subscriptions', extra.subscriptions || 'None')}
                ${this.renderMetaItem('Addresses', extra.addresses || 'None')}
                ${this.renderMetaItem('Devices', extra.devices || 'None')}
                ${this.renderMetaItem('Creation Date', extra.creationdate || 'N/A')}
                ${this.renderMetaItem('SSID Token', extra.ssid ? `${extra.ssid.substring(0, 28)}...` : 'None')}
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

  renderMetaItem(label, value) {
    return `
      <div class="sc-meta-item">
        <span class="sc-micro-label">${label}</span>
        <div class="sc-meta-val">${this.escapeHtml(value)}</div>
      </div>
    `;
  },

  renderShareManagerCard() {
    return `
      <section class="sc-card sc-detail-section" aria-label="Shareable links">
        <div class="sc-panel-head">
          <div>
            <h2 class="sc-panel-title">Shareable Links</h2>
            <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Create passcode-protected links to share this account's statistics and details.</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="AccountDetailView.openShareModal()">
            <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg>
            New Share Link
          </button>
        </div>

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

  async createShareLink() {
    const passInput = document.getElementById('share-passcode-input');
    const expSelect = document.getElementById('share-expiry-select');
    const btn = document.getElementById('btn-create-share-link');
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
  }
};
