// Global Ctrl+K / Cmd+K Command Palette
const CommandPalette = {
  _open: false,
  _query: '',
  _selectedIndex: 0,
  _accountResults: [],
  _searchTimer: null,

  _staticItems() {
    const items = [
      { id: 'overview', group: 'Navigate', label: 'Overview', sub: 'Dashboard metrics, chart & live feed', icon: 'overview', run: () => App.navigate('overview') },
      { id: 'accounts', group: 'Navigate', label: 'Accounts Vault', sub: 'Search, inspect, share & export accounts', icon: 'accounts', run: () => App.navigate('accounts') },
      { id: 'secure', group: 'Navigate', label: 'Securing Studio', sub: 'Secure via OTP, Recovery Code, Zyger & Bulk', icon: 'shield-check', run: () => App.navigate('secure') },
      { id: 'emails', group: 'Navigate', label: 'Webmail Center', sub: 'Live inbox & automatic OTP extraction', icon: 'mails', run: () => App.navigate('emails') },
      { id: 'tools', group: 'Navigate', label: 'Minecraft & Security Tools', sub: 'SSID checker, Hypixel stats, cosmetics & ban check', icon: 'tools', run: () => App.navigate('tools') },
      { id: 'bots', group: 'Navigate', label: 'Bot Fleet', sub: 'Manage Discord bot slots, tokens & prefixes', icon: 'bot-slot', run: () => App.navigate('bots') },
      { id: 'builder', group: 'Navigate', label: 'Discord UI Designer', sub: 'Customize embeds, buttons, modals & presets', icon: 'paintbrush', run: () => App.navigate('builder') },
      { id: 'proxies', group: 'Navigate', label: 'Proxy Manager', sub: 'Add & test HTTP/HTTPS proxies', icon: 'server', run: () => App.navigate('proxies') },
      { id: 'leaderboard', group: 'Navigate', label: 'Leaderboard', sub: 'Top securers & Skyblock networth rankings', icon: 'leaderboard', run: () => App.navigate('leaderboard') },
      { id: 'license', group: 'Navigate', label: 'Purchase & Licence', sub: 'Plans, API tiers, redeem key & trial', icon: 'purchase', run: () => App.navigate('license') },
      { id: 'api-docs', group: 'Navigate', label: 'Public API v1 Docs', sub: 'Endpoints, schemas, cURL / JS / Python snippets', icon: 'code-file', run: () => App.navigate('api-docs') },
      { id: 'guide', group: 'Navigate', label: 'User Guide', sub: 'Setup, MSAUTH, SSID, 2FA & claiming help', icon: 'book', run: () => App.navigate('guide') },
      { id: 'settings', group: 'Navigate', label: 'Settings', sub: 'Theme accent, Discord link, API keys & session', icon: 'settings', run: () => App.navigate('settings') },
      { id: 'act-apikeys', group: 'Quick Action', label: 'Manage API Keys', sub: 'Create or revoke sc_live_ keys', icon: 'key', run: () => App.navigate('settings', { tab: 'apikeys' }) }
    ];
    if (App.user?.isAdmin) {
      items.push({ id: 'admin', group: 'Navigate', label: 'Owner Control Center', sub: 'Keys, orders, users, audit & request logs', icon: 'crown', run: () => App.navigate('admin') });
    }
    return items;
  },

  init() {
    if (this._bound) return;
    this._bound = true;
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.toggle();
      } else if (this._open) {
        if (e.key === 'Escape') {
          e.preventDefault();
          this.close();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          this.moveSelection(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          this.moveSelection(-1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.executeSelected();
        }
      }
    });
  },

  toggle() {
    if (this._open) this.close();
    else this.open();
  },

  open() {
    if (!App.user) return;
    this._open = true;
    this._query = '';
    this._selectedIndex = 0;
    this._accountResults = [];
    this._ensureRoot();
    this.render();
    setTimeout(() => document.getElementById('sc-cmdk-input')?.focus(), 10);
  },

  close() {
    this._open = false;
    const root = document.getElementById('sc-cmdk-backdrop');
    if (root) root.style.display = 'none';
  },

  _ensureRoot() {
    if (document.getElementById('sc-cmdk-backdrop')) return;
    const el = document.createElement('div');
    el.id = 'sc-cmdk-backdrop';
    el.className = 'sc-cmdk-backdrop';
    el.onclick = (e) => { if (e.target === el) this.close(); };
    el.innerHTML = `
      <div class="sc-cmdk-modal" role="dialog" aria-modal="true" aria-label="Command palette">
        <div class="sc-cmdk-head">
          <svg class="sc-ic" width="17" height="17" aria-hidden="true"><use href="/assets/icons/sprite.svg#search"/></svg>
          <input id="sc-cmdk-input" type="text" class="sc-cmdk-input" placeholder="Jump to page, tool, or search accounts…" oninput="CommandPalette.onInput(this.value)" autocomplete="off">
          <kbd class="sc-cmdk-kbd">ESC</kbd>
        </div>
        <div id="sc-cmdk-list" class="sc-cmdk-list"></div>
      </div>
    `;
    document.body.appendChild(el);
  },

  _filtered() {
    const q = this._query.trim().toLowerCase();
    const statics = this._staticItems().filter(it => {
      if (!q) return true;
      return `${it.label} ${it.sub} ${it.group}`.toLowerCase().includes(q);
    });
    return [...this._accountResults, ...statics];
  },

  onInput(val) {
    this._query = val || '';
    this._selectedIndex = 0;
    this.renderList();

    clearTimeout(this._searchTimer);
    const q = this._query.trim();
    if (q.length < 2) {
      this._accountResults = [];
      this.renderList();
      return;
    }

    this._searchTimer = setTimeout(async () => {
      try {
        const res = await API.get(`/api/accounts?search=${encodeURIComponent(q)}&limit=5`);
        const rows = res.data?.accounts || [];
        this._accountResults = rows.map(a => ({
          id: `acc-${a.uid}`,
          group: 'Accounts',
          label: a.username || a.email || a.uid,
          sub: `${a.email || ''} · ${a.ownsmc || 'Account'}`,
          icon: 'user',
          run: () => App.navigate('account', { uid: a.uid })
        }));
      } catch (_) {
        this._accountResults = [];
      }
      if (this._open) this.renderList();
    }, 180);
  },

  moveSelection(delta) {
    const items = this._filtered();
    if (!items.length) return;
    this._selectedIndex = (this._selectedIndex + delta + items.length) % items.length;
    this.renderList();
  },

  executeSelected() {
    const items = this._filtered();
    const item = items[this._selectedIndex];
    if (item) {
      this.close();
      item.run();
    }
  },

  executeAt(idx) {
    const items = this._filtered();
    const item = items[idx];
    if (item) {
      this.close();
      item.run();
    }
  },

  render() {
    const root = document.getElementById('sc-cmdk-backdrop');
    const input = document.getElementById('sc-cmdk-input');
    if (root) root.style.display = 'flex';
    if (input) input.value = this._query;
    this.renderList();
  },

  _esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  },

  renderList() {
    const listEl = document.getElementById('sc-cmdk-list');
    if (!listEl) return;
    const items = this._filtered();
    if (!items.length) {
      listEl.innerHTML = `<div class="sc-cmdk-empty">No matching pages or accounts found.</div>`;
      return;
    }

    listEl.innerHTML = items.map((it, idx) => `
      <button type="button" class="sc-cmdk-item ${idx === this._selectedIndex ? 'is-selected' : ''}" onclick="CommandPalette.executeAt(${idx})">
        <span class="sc-cmdk-ic">
          <svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#${it.icon}"/></svg>
        </span>
        <span class="sc-cmdk-meta">
          <span class="sc-cmdk-title">${this._esc(it.label)}</span>
          <span class="sc-cmdk-sub">${this._esc(it.sub)}</span>
        </span>
        <span class="sc-cmdk-group">${this._esc(it.group)}</span>
      </button>
    `).join('');
  }
};

window.CommandPalette = CommandPalette;
