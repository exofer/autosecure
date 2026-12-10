// Bot Fleet & Control Deck View Module (Full Screenshot Feature Parity)
const BotsView = {
  defaultDomain: '',
  selectedBotId: null,
  activeSettingsTab: 'bot',
  botSettingsData: null,
  _openAccordions: new Set([
    'presence', 'intents', 'webhook', 'owner',
    'srv_conn', 'srv_channels',
    'security', 'profile', 'minecraft', 'aliases',
    'verify_flow', 'verify_channels',
    'roles_cfg', 'name_mod', 'claim_limits', 'blacklist',
    'modal_user', 'modal_email',
    'embed_panel', 'embed_media', 'embed_fields'
  ]),
  _templateId: 'bare_logs',
  _templateGame: 'bedwars',
  _blacklistTab: 'emails',
  _interactionsTab: 'buttons',
  _selectedEmbedType: 'main',
  _embedsCache: {},
  _buttonsCache: {},
  _modalsCache: {},
  _presetsCache: [],
  _subusersCache: [],
  _searchQuery: '',

  async render() {
    const container = document.getElementById('view-content');
    if (this.selectedBotId) {
      await this.renderBotSettings(this.selectedBotId);
      return;
    }

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg> Bot fleet</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('guide')">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#book"/></svg> Setup guide
            </button>
            <button class="btn btn-primary btn-sm" onclick="BotsView.openAddBotModal()">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg> Add bot
            </button>
          </div>
        </div>
        <div class="card-body">
          <div id="bots-stats-row" style="margin-bottom:20px;"></div>
          <div id="bots-table-container">
            ${App.waveDots('Loading bot fleet status...', 'lg')}
          </div>
        </div>
      </div>
    `;

    await this.loadBots();
  },

  async loadBots() {
    const tableContainer = document.getElementById('bots-table-container');
    const statsRow = document.getElementById('bots-stats-row');
    if (!tableContainer) return;

    try {
      const res = await API.get('/api/bots');
      const { bots, usedSlots, maxSlots, defaultDomain } = res.data;
      this.defaultDomain = defaultDomain || '';

      statsRow.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:14px 18px;background:rgba(14,10,22,0.72);border:1px solid var(--border-color);border-radius:12px;">
          <div>
            <span style="color:var(--text-dim);font-size:0.8rem;">Allocated bot slots:</span>
            <span style="font-weight:700;font-size:1.1rem;margin-left:8px;color:${usedSlots >= maxSlots ? 'var(--warning)' : '#34d399'};">
              ${usedSlots} / ${maxSlots} slots used
            </span>
          </div>
          <span class="badge-tag">Click any bot to open Control Deck</span>
        </div>
      `;

      if (!bots.length) {
        tableContainer.innerHTML = `
          <div style="text-align:center;padding:48px 20px;color:var(--text-dim);">
            <svg class="sc-ic" width="44" height="44" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg>
            <h4 style="color:var(--text-main);margin-top:10px;">No bots registered</h4>
            <p style="font-size:0.85rem;margin-top:6px;">Add a Discord bot token to launch your securing and verification bot.</p>
            <div style="margin-top:16px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.openAddBotModal()">Add bot</button>
            </div>
          </div>
        `;
        return;
      }

      tableContainer.innerHTML = `
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Bot</th>
                <th>Prefix</th>
                <th>Domain</th>
                <th>Server ID</th>
                <th>Activity</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${bots.map(b => `
                <tr style="cursor:pointer;" onclick="BotsView.openBotSettings(${b.id})">
                  <td>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span class="badge-tag primary">Bot #${b.botnumber || b.id}</span>
                      <span style="font-weight:600;color:var(--text-main);">${AccountDetailView.escapeHtml(b.lastsavedname || 'Unnamed Bot')}</span>
                    </div>
                  </td>
                  <td><code>${AccountDetailView.escapeHtml(b.prefix || 'cat')}</code></td>
                  <td>${AccountDetailView.escapeHtml(b.domain || this.defaultDomain || '—')}</td>
                  <td style="font-family:var(--font-mono);font-size:0.75rem;">${AccountDetailView.escapeHtml(b.server_id || 'Global')}</td>
                  <td><span style="font-size:0.8rem;color:var(--text-muted);">${AccountDetailView.escapeHtml(b.activity || 'Playing /verify')}</span></td>
                  <td style="text-align:right;" onclick="event.stopPropagation();">
                    <div class="btn-group" style="justify-content:flex-end;">
                      <button class="btn btn-primary btn-sm" onclick="BotsView.openBotSettings(${b.id})">Control deck</button>
                      <button class="btn btn-secondary btn-sm" onclick="BotsView.restartBot(${b.id})" title="Restart bot" aria-label="Restart bot">
                        <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#refresh"/></svg>
                      </button>
                      <button class="btn btn-danger btn-sm" onclick="BotsView.deleteBot(${b.id})" title="Delete bot" aria-label="Delete bot">
                        <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#trash"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } catch (err) {
      tableContainer.innerHTML = `<div style="color:var(--danger);padding:20px;">Failed to load bots: ${AccountDetailView.escapeHtml(err.message)}</div>`;
    }
  },

  async openBotSettings(botId, tab = 'bot') {
    this.selectedBotId = botId;
    this.activeSettingsTab = tab;
    await this.renderBotSettings(botId);
  },

  backToFleet() {
    this.selectedBotId = null;
    this.botSettingsData = null;
    this._searchQuery = '';
    this.render();
  },

  switchSettingsTab(tab) {
    this.activeSettingsTab = tab;
    this._searchQuery = '';
    this.paintBotSettings();
  },

  toggleAccordion(key) {
    if (this._openAccordions.has(key)) this._openAccordions.delete(key);
    else this._openAccordions.add(key);
    const card = document.querySelector(`[data-acc-key="${key}"]`);
    if (card) card.classList.toggle('is-open', this._openAccordions.has(key));
  },

  filterSettings(q) {
    this._searchQuery = (q || '').toLowerCase().trim();
    const stage = document.getElementById('bot-tab-stage');
    if (!stage) return;
    const rows = stage.querySelectorAll('.sc-setting-row');
    rows.forEach(r => {
      const txt = r.textContent.toLowerCase();
      r.style.display = !this._searchQuery || txt.includes(this._searchQuery) ? '' : 'none';
    });
    if (this._searchQuery) {
      stage.querySelectorAll('.sc-acc-card').forEach(c => c.classList.add('is-open'));
    }
  },

  async renderBotSettings(botId) {
    const container = document.getElementById('view-content');
    container.innerHTML = App.waveDots(`Loading Bot #${botId} control deck...`, 'lg');

    try {
      const [settingsRes, embedsRes, buttonsRes, modalsRes, presetsRes, subusersRes] = await Promise.all([
        API.get(`/api/bots/${botId}/settings`),
        API.get('/api/builder/embeds').catch(() => ({ embeds: [] })),
        API.get('/api/builder/buttons').catch(() => ({ buttons: [] })),
        API.get('/api/builder/modals').catch(() => ({ modals: [] })),
        API.get('/api/builder/presets').catch(() => ({ presets: [] })),
        API.get('/api/builder/subusers').catch(() => ({ subusers: [] }))
      ]);

      this.botSettingsData = settingsRes.data;

      const embMap = {};
      for (const row of (embedsRes.embeds || [])) {
        if (row?.type) embMap[row.type] = typeof row.embed === 'string' ? JSON.parse(row.embed) : (row.embed || {});
      }
      this._embedsCache = embMap;

      const btnMap = {};
      for (const row of (buttonsRes.buttons || [])) {
        if (row?.type) {
          try { btnMap[row.type] = typeof row.button === 'string' ? JSON.parse(row.button) : (row.button || {}); } catch (_) {}
        }
      }
      this._buttonsCache = btnMap;

      const modMap = {};
      for (const row of (modalsRes.modals || [])) {
        if (row?.type) {
          try { modMap[row.type] = typeof row.modal === 'string' ? JSON.parse(row.modal) : (row.modal || {}); } catch (_) {}
        }
      }
      this._modalsCache = modMap;

      this._presetsCache = Array.isArray(presetsRes.presets) ? presetsRes.presets : [];
      this._subusersCache = Array.isArray(subusersRes.subusers) ? subusersRes.subusers : [];

      this.paintBotSettings();
    } catch (err) {
      container.innerHTML = `<div class="card"><div class="card-body" style="color:var(--danger);">Failed to load bot settings: ${AccountDetailView.escapeHtml(err.message)}</div></div>`;
    }
  },

  _acc(key, title, summary, innerHtml) {
    const isOpen = this._openAccordions.has(key);
    return `
      <div class="sc-acc-card ${isOpen ? 'is-open' : ''}" data-acc-key="${key}">
        <button type="button" class="sc-acc-head" onclick="BotsView.toggleAccordion('${key}')">
          <div>
            <div class="sc-acc-title">${title}</div>
            <div class="sc-acc-sub">${summary}</div>
          </div>
          <span class="sc-acc-chevron" aria-hidden="true">
            <svg class="sc-ic" width="14" height="14"><use href="/assets/icons/sprite.svg#chevron-left"/></svg>
          </span>
        </button>
        <div class="sc-acc-body">${innerHtml}</div>
      </div>
    `;
  },

  _toggleRow(id, label, desc, checked) {
    return `
      <div class="sc-setting-row">
        <div class="sc-setting-info">
          <div class="sc-setting-label">${label}</div>
          <div class="sc-setting-desc">${desc}</div>
        </div>
        <label class="sc-switch" aria-label="${label}">
          <input type="checkbox" id="${id}" ${checked ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>
    `;
  },

  _inputRow(id, label, desc, value, placeholder = '', type = 'text', oninput = '') {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    return `
      <div class="sc-setting-row sc-setting-row--col">
        <div class="sc-setting-info">
          <div class="sc-setting-label">${label}</div>
          <div class="sc-setting-desc">${desc}</div>
        </div>
        <input type="${type}" id="${id}" class="form-input" value="${esc(value)}" placeholder="${esc(placeholder)}" ${oninput ? `oninput="${oninput}"` : ''} />
      </div>
    `;
  },

  _selectRow(id, label, desc, options, currentVal) {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    return `
      <div class="sc-setting-row sc-setting-row--col">
        <div class="sc-setting-info">
          <div class="sc-setting-label">${label}</div>
          <div class="sc-setting-desc">${desc}</div>
        </div>
        <select id="${id}" class="form-select">
          ${options.map(o => `<option value="${esc(o.value)}" ${String(currentVal) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
        </select>
      </div>
    `;
  },

  _pillRow(hiddenId, label, desc, options, currentVal) {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    return `
      <div class="sc-setting-row">
        <div class="sc-setting-info">
          <div class="sc-setting-label">${label}</div>
          <div class="sc-setting-desc">${desc}</div>
        </div>
        <input type="hidden" id="${hiddenId}" value="${esc(currentVal)}" />
        <div class="sc-pill-group">
          ${options.map(o => `
            <button type="button" class="sc-pill-opt ${String(currentVal) === String(o.value) ? 'is-selected' : ''}" onclick="BotsView._pickPill('${hiddenId}', '${esc(o.value)}', this)">${esc(o.label)}</button>
          `).join('')}
        </div>
      </div>
    `;
  },

  _pickPill(hiddenId, val, btnEl) {
    const input = document.getElementById(hiddenId);
    if (input) input.value = val;
    const group = btnEl?.parentElement;
    if (group) {
      group.querySelectorAll('.sc-pill-opt').forEach(b => b.classList.remove('is-selected'));
      btnEl.classList.add('is-selected');
    }
  },

  paintBotSettings() {
    const container = document.getElementById('view-content');
    if (!container || !this.botSettingsData) return;

    const { bot, blacklistedUsers = [], blacklistedEmails = [], availableDomains = [] } = this.botSettingsData;
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const botId = bot.id;
    const bName = esc(bot.lastsavedname || `Bot #${bot.botnumber || botId}`);

    const tabs = [
      { id: 'bot', label: 'Bot', icon: 'bot-slot' },
      { id: 'server', label: 'Server', icon: 'server' },
      { id: 'templates', label: 'Templates', icon: 'layers-grid' },
      { id: 'autosecure', label: 'AutoSecure', icon: 'shield-check' },
      { id: 'verification', label: 'Verification', icon: 'check' },
      { id: 'roles', label: 'Roles & Blacklist', icon: 'lock' },
      { id: 'modals', label: 'Modals', icon: 'code' },
      { id: 'users', label: 'Users', icon: 'accounts' },
      { id: 'interactions', label: 'Interactions', icon: 'sparkles' },
      { id: 'embeds', label: 'Embeds', icon: 'maximize' }
    ];

    container.innerHTML = `
      <div class="sc-bot-header">
        <button type="button" class="sc-bot-back" onclick="BotsView.backToFleet()">
          <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#chevron-left"/></svg>
          Back to bots
        </button>

        <div class="sc-bot-identity">
          <div class="sc-bot-avatar">
            <svg class="sc-ic" width="22" height="22" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg>
          </div>
          <div style="flex:1;min-width:200px;">
            <div class="sc-bot-title">${bName}</div>
            <div class="sc-bot-badges">
              <span class="sc-status-pill-inline">Bot #${bot.botnumber || botId} active</span>
              <span class="badge-tag">${esc(bot.domain || this.defaultDomain || 'Default domain')}</span>
              <span class="badge-tag">Prefix: ${esc(bot.prefix || 'cat')}</span>
            </div>
          </div>
          <div style="min-width:210px;">
            <input type="search" id="bot-settings-search" class="form-input" style="padding:7px 14px;font-size:0.8rem;" placeholder="Search settings…" value="${esc(this._searchQuery)}" oninput="BotsView.filterSettings(this.value)" />
          </div>
        </div>

        <!-- Action Toolbar Pill Rail -->
        <div class="sc-pill-rail">
          <button type="button" class="sc-rail-btn is-danger" onclick="BotsView.stopBot(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#x"/></svg> Stop
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.restartBot(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#refresh"/></svg> Restart
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.syncCommands(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#sparkles"/></svg> Sync commands
          </button>
          <button type="button" class="sc-rail-btn is-primary" onclick="BotsView.copyInviteLink()">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg> Invite to server
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.openChangeTokenModal(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg> Change token
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.exportConfig(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#download"/></svg> Export
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.openImportConfigModal(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg> Import
          </button>
          <button type="button" class="sc-rail-btn" onclick="App.navigate('guide')">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#book"/></svg> Setup guide
          </button>
          <button type="button" class="sc-rail-btn is-danger" onclick="BotsView.deleteBot(${botId}, true)">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#trash"/></svg> Delete
          </button>
        </div>

        <!-- 10 Sub-Tab Pill Strip -->
        <div class="sc-subtab-rail" role="tablist" aria-label="Bot control sections">
          ${tabs.map(t => `
            <button type="button" class="sc-subtab-btn ${this.activeSettingsTab === t.id ? 'active' : ''}" role="tab" aria-selected="${this.activeSettingsTab === t.id}" onclick="BotsView.switchSettingsTab('${t.id}')">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#${t.icon}"/></svg>
              <span>${t.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div id="bot-tab-stage">
        ${this.renderActiveTab(bot, blacklistedUsers, blacklistedEmails, availableDomains)}
      </div>
    `;
    if (this.activeSettingsTab === 'embeds') {
      this.updateEmbedPreview();
    }
  },

  renderActiveTab(bot, blacklistedUsers, blacklistedEmails, availableDomains) {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const botId = bot.id;
    const ex = bot.extra || {};

    switch (this.activeSettingsTab) {
      case 'bot':
        return `
          <div class="sc-acc-stack">
            ${this._acc('presence', 'Bot presence', `${esc(ex.activity_type || 'Playing')} ${esc(bot.activity || 'Status')}`, `
              ${this._selectRow('bot-ex-acttype', 'Activity type', 'Type of status shown on the Discord bot profile', [
                { value: 'Playing', label: 'Playing' },
                { value: 'Listening', label: 'Listening' },
                { value: 'Watching', label: 'Watching' },
                { value: 'Competing', label: 'Competing' }
              ], ex.activity_type || 'Playing')}
              ${this._inputRow('bot-cfg-activity', 'Activity text', 'Status text displayed next to the activity type', bot.activity || '', 'Status')}
              ${this._inputRow('bot-cfg-prefix', 'Command prefix', 'Legacy text prefix for commands', bot.prefix || 'cat', 'cat')}
            `)}

            ${this._acc('intents', 'Privileged intents', `${(ex.intent_members || ex.intent_presence || ex.intent_message) ? 'Enabled' : 'All off'}`, `
              ${this._toggleRow('bot-ex-int-members', 'Server Members Intent', 'Required for member list & name moderation. Enable in Discord Developer Portal -> Bot -> Privileged Gateway Intents.', ex.intent_members === true)}
              ${this._toggleRow('bot-ex-int-presence', 'Presence Intent', 'Required for online status tracking.', ex.intent_presence === true)}
              ${this._toggleRow('bot-ex-int-msg', 'Message Content Intent', 'Required for reading text message content.', ex.intent_message === true)}
            `)}

            ${this._acc('webhook', 'Webhook', bot.webhook ? 'Webhook configured' : 'Not sending anywhere', `
              ${this._inputRow('bot-cfg-webhook', 'Webhook URL', 'POST request dispatched after each completed secure', bot.webhook || '', 'https://your-webhook-url.com/endpoint')}
            `)}

            ${this._acc('owner', 'Ownership & token', ex.owner_id ? `Owner ${esc(ex.owner_id)}` : (bot.hasToken ? `Token ${esc(bot.token)}` : 'No token set'), `
              ${this._inputRow('bot-ex-ownerid', 'Owner Discord ID', 'Discord user ID that owns this bot', ex.owner_id || bot.user_id || '', 'Discord User ID')}
              ${this._inputRow('bot-cfg-token', 'Rotate bot token (optional)', 'Leave blank to keep active token. Changing restarts the bot.', '', 'MTAxOTk…', 'password')}
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'bot')">Save bot settings</button>
            </div>
          </div>
        `;

      case 'server':
        return `
          <div class="sc-acc-stack">
            ${this._acc('srv_conn', 'Server connection & invite', bot.server_id ? `Guild ${esc(bot.server_id)}` : 'No primary guild set', `
              ${this._inputRow('bot-cfg-server', 'Primary Server ID', 'Discord Guild ID where slash commands and auto-setup operate', bot.server_id || '', 'Guild ID')}
              ${this._inputRow('bot-cfg-oauth', 'OAuth invite / fallback link', 'Optional custom Discord OAuth2 invite URL', bot.oauth_link || '', 'https://discord.com/oauth2/...')}
              <div class="sc-setting-row">
                <div class="sc-setting-info">
                  <div class="sc-setting-label">Invite bot to server</div>
                  <div class="sc-setting-desc">${bot.clientId ? `Client ID ${esc(bot.clientId)} detected` : 'Uses OAuth link or derived bot Client ID'}</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.copyInviteLink()">Copy invite</button>
                  <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.sendVerifyEmbed(${botId})">Send verification embed</button>
                </div>
              </div>
            `)}

            ${this._acc('srv_channels', 'Welcome & member count', ex.welcome_enabled ? 'Welcome on' : 'Off', `
              ${this._toggleRow('bot-ex-welcome', 'Welcome messages (legacy)', 'Send welcome messages when members join the server', ex.welcome_enabled === true)}
              ${this._inputRow('bot-ex-memcount', 'Member count voice channel ID', 'Voice channel updated with total server member count', ex.member_count_channel || '', 'Voice Channel ID')}
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'server')">Save server settings</button>
            </div>
          </div>
        `;

      case 'templates':
        return this.renderTemplatesTab(bot);

      case 'autosecure':
        return `
          <div class="sc-acc-stack">
            ${this._toggleRow('bot-cfg-autosecure', 'AutoSecure', 'Automatically secure accounts after verification. When disabled, account info is fetched without modifications.', bot.auto_secure !== 0)}

            ${this._acc('security', 'Security', `${bot.addzyger ? '2FA on' : '2FA off'} · ${bot.signout ? 'signs out' : 'keeps sessions'}`, `
              ${this._toggleRow('bot-cfg-addzyger', 'Enable 2FA', 'Set up two-factor authentication (TOTP) on secured account', bot.addzyger === 1)}
              ${this._toggleRow('bot-cfg-signout', 'Sign out sessions', 'Sign out all existing Microsoft sessions', bot.signout === 1)}
              ${this._toggleRow('bot-cfg-exploit', 'Remove Windows exploit keys', 'Revoke Windows Hello / exploit keys', bot.exploit === 1)}
              ${this._toggleRow('bot-cfg-oauthapps', 'Remove OAuth apps', 'Revoke connected third-party OAuth applications', bot.oauthapps === 1)}
              ${this._toggleRow('bot-cfg-devices', 'Remove devices', 'Remove registered Microsoft devices', bot.removedevices === 1)}
              ${this._toggleRow('bot-ex-removecards', 'Remove payment cards', 'Remove saved payment cards on the Microsoft account', ex.remove_cards === true)}
              ${this._toggleRow('bot-ex-removeaddr', 'Remove saved addresses', 'Remove saved billing/shipping addresses', ex.remove_addresses === true)}
              ${this._toggleRow('bot-ex-cancelsubs', 'Cancel subscriptions', 'Cancel active Microsoft/Xbox subscriptions', ex.cancel_subs === true)}
              ${this._selectRow('bot-ex-secmode', 'Secure mode', 'Pipeline mode for securing runs', [
                { value: 'standard', label: 'Standard' },
                { value: 'fast', label: 'Fast' },
                { value: 'strict', label: 'Strict' }
              ], ex.secure_mode || 'standard')}
              ${this._pillRow('bot-ex-proxypool', 'Secure proxy pool', 'Residential exit pool used during securing', [
                { value: 'main', label: 'Main' },
                { value: 'lite', label: 'Lite' },
                { value: 'custom', label: 'Custom' }
              ], ex.proxy_pool || 'main')}
              ${this._toggleRow('bot-cfg-subscribemail', 'Outlook mail', 'Read inbox and sent subjects during a secure', bot.subscribemail === 1)}
              ${this._toggleRow('bot-cfg-quarantine', 'Auto-quarantine', 'Quarantine accounts automatically after securing', bot.autoquarantine === 1)}
              ${this._toggleRow('bot-ex-autoban', 'Auto-ban on repeated secure failures', 'Ban Discord users after repeated failed secure attempts', ex.auto_ban === true)}
              ${this._pillRow('bot-ex-infoswap', 'Info-swap mode', 'Method used to swap account recovery information', [
                { value: 'recovery', label: 'Recovery code' },
                { value: 'add_remove', label: 'Add & remove' }
              ], ex.info_swap_mode || 'recovery')}
              ${this._toggleRow('bot-ex-autoregemail', 'Auto-register security email', 'Automatically register generated security email aliases', ex.auto_register_email === true)}
            `)}

            ${this._acc('profile', 'Profile', `${bot.changename ? 'Name on' : 'Name off'} · ${bot.changelanguage ? 'language on' : 'language off'}`, `
              ${this._toggleRow('bot-cfg-changename', 'Change name', 'Update account display name', bot.changename === 1)}
              ${this._toggleRow('bot-cfg-changedob', 'Change date of birth', 'Update account date of birth', bot.changedob === 1)}
              ${this._toggleRow('bot-cfg-changepfp', 'Change profile picture', 'Update Microsoft avatar image', bot.changepfp === 1)}
              ${this._toggleRow('bot-cfg-changelanguage', 'Change language', 'Update account language preference', bot.changelanguage === 1)}
              ${this._toggleRow('bot-ex-leavefamily', 'Leave family', 'Leave Microsoft Family group if attached', ex.leave_family === true)}
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;padding-top:4px;">
                ${this._inputRow('bot-ex-fname', 'First name', 'Blank for random', ex.first_name || bot.name || '', 'Random')}
                ${this._inputRow('bot-ex-lname', 'Last name', 'Blank for random', ex.last_name || '', 'Random')}
                ${this._inputRow('bot-cfg-dob', 'DOB (YYYY-MM-DD)', 'Blank for random', bot.dob || '', '1999-05-14')}
                ${this._inputRow('bot-cfg-language', 'Region / Language', 'Blank keeps current', bot.language || '', 'US')}
              </div>
              ${this._inputRow('bot-cfg-pfp', 'Custom avatar URL', 'Direct image URL for profile picture', bot.pfp || '', 'https://example.com/image.png')}
            `)}

            ${this._acc('minecraft', 'Minecraft & Xbox', `${bot.change_ign ? 'IGN on' : 'IGN off'} · ${bot.changegamertag ? 'Gamertag on' : 'Gamertag off'}`, `
              ${this._toggleRow('bot-cfg-changeign', 'Change IGN', 'Change Minecraft username after securing', bot.change_ign === 1)}
              ${this._toggleRow('bot-ex-changeskin', 'Change skin', 'Copy another player Minecraft skin after securing', ex.change_skin === true)}
              ${this._inputRow('bot-ex-skinuser', 'Skin username', 'Minecraft username to copy skin from', ex.skin_username || '', 'Notch')}
              ${this._toggleRow('bot-cfg-secureifnomc', 'Secure without Minecraft', 'Secure accounts even when Minecraft is not owned', bot.secureifnomc === 1)}
              ${this._inputRow('bot-ex-nonmc', 'Non-MC types', 'Comma list (e.g. gamepass, purchased). Blank allows any when enabled.', ex.non_mc_types || '', 'gamepass')}
              ${this._toggleRow('bot-cfg-checkban', 'Hypixel ban check', 'Check Hypixel ban status after securing', bot.checkban === 1)}
              ${this._toggleRow('bot-cfg-gamertag', 'Change Xbox Gamertag', 'Update Xbox Gamertag', bot.changegamertag === 1)}
              ${this._toggleRow('bot-cfg-multiplayer', 'Disable Xbox multiplayer', 'Disable multiplayer permissions on Xbox', bot.multiplayer === 1)}
            `)}

            ${this._acc('aliases', 'Email aliases', `Domain: ${esc(bot.domain || this.defaultDomain || 'default')}`, `
              ${this._toggleRow('bot-cfg-changeprimary', 'Swap primary alias', 'Add and switch primary security email alias', bot.changeprimary !== 0)}
              ${this._pillRow('bot-ex-emailmode', 'Email mode', 'How the security email alias is generated', [
                { value: 'account_name', label: 'Account name' },
                { value: 'mc_username', label: 'MC username' },
                { value: 'custom_prefix', label: 'Custom prefix' }
              ], ex.email_mode || 'mc_username')}
              ${this._pillRow('bot-ex-swapcount', 'Swap count', 'Number of email aliases to create', [
                { value: '0', label: '0' },
                { value: '1', label: '1' },
                { value: '2', label: '2' }
              ], String(ex.swap_count ?? '1'))}
              ${this._inputRow('bot-ex-eprefix', 'Custom prefix', 'Prefix used when Email mode is Custom prefix', ex.email_prefix || '', 'cat')}
              ${this._selectRow('bot-cfg-domain', 'Security email domain', 'Domain used for generated security email aliases', (availableDomains.length ? availableDomains : [this.defaultDomain || '']).filter(Boolean).map(d => ({ value: d, label: d })), bot.domain || this.defaultDomain)}
              ${this._toggleRow('bot-ex-keepoutlook', 'Keep Outlook/Hotmail', 'Keep Outlook.com/Hotmail aliases instead of removing them', ex.keep_outlook === true)}
              ${this._inputRow('bot-cfg-aftersecure', 'Post-secure note / action', 'Optional action executed after secure', bot.aftersecure || '', 'Optional')}
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'autosecure')">Save AutoSecure settings</button>
            </div>
          </div>
        `;

      case 'verification':
        return `
          <div class="sc-acc-stack">
            ${this._acc('verify_flow', 'Verification mode & flow', ex.flow_mode === 'combined' ? 'Combined' : 'Sequential', `
              ${this._toggleRow('bot-cfg-claiming', 'Claims enabled', 'Allow authorized users to claim verified accounts', bot.claiming !== 0)}
              ${this._toggleRow('bot-ex-commverify', 'Commercial verify', 'Method picker (MS Auth, OTP, recovery, password+2FA) + bulk paste/JSON', ex.commercial_verify === true)}
              ${this._pillRow('bot-ex-flowmode', 'Flow mode', 'How verification steps are presented to users', [
                { value: 'sequential', label: 'Sequential' },
                { value: 'combined', label: 'Combined' }
              ], ex.flow_mode || 'sequential')}
              ${this._pillRow('bot-ex-userfilter', 'Allow usernames', 'Which usernames are accepted during verification', [
                { value: 'java', label: 'Java' },
                { value: 'all', label: 'All' }
              ], ex.username_filter || 'java')}
              ${this._pillRow('bot-ex-claimmode', 'Claim mode', 'What data claimers receive when claiming accounts', [
                { value: 'full', label: 'Full account' },
                { value: 'ssid', label: 'SSID only' }
              ], ex.claim_mode || 'full')}
              ${this._toggleRow('bot-cfg-validateuser', 'Validate username', 'Require valid Minecraft username during verification', bot.validateusername !== 0)}
              ${this._selectRow('bot-cfg-vtype', 'Verification type', 'Step format inside Discord modals', [
                { value: '0', label: '0 — Username + Email + OTP' },
                { value: '1', label: '1 — Email + OTP Only' }
              ], String(bot.verification_type ?? 0))}
              ${this._inputRow('bot-ex-unclaimedch', 'Unclaimed channel ID', 'Posts still-unclaimed usernames here. Blank is off.', ex.unclaimed_channel || '', 'Channel ID')}
              ${this._inputRow('bot-ex-unclaimedhrs', 'Unclaimed interval (hours)', 'Hours before reposting unclaimed usernames', ex.unclaimed_interval || '24', '24', 'number')}
              ${this._inputRow('bot-ex-claimlbch', 'Claim leaderboard channels', 'Comma-separated channel IDs for top-10 updates after each claim', ex.claim_leaderboard_channels || '', '123,456')}
              ${this._toggleRow('bot-ex-autoping', 'Auto ping on verify', 'Ping the member in the channel below after successful verify', ex.auto_ping === true)}
              ${this._inputRow('bot-ex-autopingch', 'Auto ping channel ID', 'Target channel for auto-ping', ex.auto_ping_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-verifymsg', 'Verification embed message', 'Optional override body for the verification message', bot.verifymsg || '', 'Click Verify below to link your Minecraft account')}
            `)}

            ${this._acc('verify_channels', 'Channels (Verification, Logging & Claims)', 'Channel IDs for live bot routing', `
              ${this._inputRow('bot-cfg-notifch', 'Verify / Notification channel ID', 'Where the verification embed is sent', bot.notification_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-logsch', 'Logs - Full channel ID', 'Full verification logs with emails visible', bot.logs_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-hitsch', 'Hits channel ID', 'Successful verification results', bot.hits_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-usersch', 'Claims / Users channel ID', 'Where pending claims are posted', bot.users_channel || '', 'Channel ID')}
              ${this._inputRow('bot-ex-claimattch', 'Claim attempts channel ID', 'Failed or attempted claims log', ex.claim_attempts_channel || '', 'Channel ID')}
              ${this._inputRow('bot-ex-claimalertch', 'Claim alerts channel ID', 'Claim notification alerts', ex.claim_alerts_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-hvch', 'High-value channel ID', 'Accounts above threshold are posted here', bot.high_value_channel || '', 'Channel ID')}
              <div class="sc-setting-row">
                <div class="sc-setting-info">
                  <div class="sc-setting-label">Send verification embed</div>
                  <div class="sc-setting-desc">Dispatch the verification embed to the configured Verify channel.</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.sendVerifyEmbed(${botId})">Send</button>
              </div>
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'verification')">Save verification settings</button>
            </div>
          </div>
        `;

      case 'roles':
        return `
          <div class="sc-acc-stack">
            ${this._acc('roles_cfg', 'Verification & claim roles', bot.claim_role ? `Claim role ${esc(bot.claim_role)}` : 'Default role slots', `
              ${this._inputRow('bot-ex-adminrole', 'Admin role ID', 'Role with admin verification permissions', ex.admin_role || '', 'Role ID')}
              ${this._inputRow('bot-ex-verrole', 'Verified user role ID', 'Role granted after successful verification', ex.verified_role || '', 'Role ID')}
              ${this._inputRow('bot-cfg-claimrole', 'Claim role ID', 'Role required to claim secured accounts', bot.claim_role || '', 'Role ID')}
              ${this._selectRow('bot-ex-failact', 'Action on verification failure', 'Action taken when verification fails', [
                { value: 'none', label: 'None' },
                { value: 'dm', label: 'Send DM notice' },
                { value: 'kick', label: 'Kick member' }
              ], ex.fail_action || 'none')}
              ${this._selectRow('bot-ex-afterjoin', 'After they join', 'Wait, then kick, ban, or timeout members who have not verified', [
                { value: 'none', label: 'None' },
                { value: 'kick', label: 'Kick unverified' },
                { value: 'timeout', label: 'Timeout 1 day' },
                { value: 'ban', label: 'Ban unverified' }
              ], ex.after_join_action || 'none')}
            `)}

            ${this._acc('name_mod', 'Name moderation', ex.name_mod_action && ex.name_mod_action !== 'none' ? 'Active' : 'Off', `
              ${this._selectRow('bot-ex-namemod', 'Forbidden name action', 'Action when username contains forbidden keywords', [
                { value: 'none', label: 'None' },
                { value: 'block', label: 'Block verification' },
                { value: 'kick', label: 'Kick user' }
              ], ex.name_mod_action || 'none')}
              ${this._inputRow('bot-ex-namekw', 'Forbidden keywords', 'Comma-separated keywords forbidden in usernames', ex.name_mod_keywords || '', 'word1, word2')}
            `)}

            ${this._acc('claim_limits', 'Claim restrictions & auto-claim', ex.auto_claim ? 'Auto-claim on' : 'Manual claims', `
              ${this._inputRow('bot-ex-claimlimit', 'Claim limit', 'Max accounts a user can claim (0 = unlimited)', ex.claim_limit ?? '0', '0', 'number')}
              ${this._toggleRow('bot-ex-blockminecon', 'Block Minecon capes', 'Exclude accounts with Minecon capes from claiming', ex.block_minecon_capes === true)}
              ${this._toggleRow('bot-ex-blockhv', 'Block high value', 'Exclude accounts above threshold from normal claiming', ex.block_high_value === true)}
              ${this._inputRow('bot-cfg-hvthresh', 'High-value threshold ($USD)', 'Threshold for high-value routing / blocking', bot.high_value_threshold ?? 0, '50', 'number')}
              ${this._inputRow('bot-cfg-ping', 'Claim ping', 'Mention string sent when a new account is claimable', bot.ping || '', '@everyone')}
              ${this._toggleRow('bot-ex-autoclaim', 'Enable Auto-Claim', 'Automatically claim accounts for the bot owner after a delay', ex.auto_claim === true)}
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.saveSettings(${botId}, 'roles')">Save roles &amp; restrictions</button>
              </div>
            `)}

            ${this._acc('blacklist', 'Blacklist', `${blacklistedEmails.length} emails · ${blacklistedUsers.length} users`, `
              <div class="sc-pill-group" style="margin-bottom:8px;">
                <button type="button" class="sc-pill-opt ${this._blacklistTab === 'emails' ? 'is-selected' : ''}" onclick="BotsView._blacklistTab='emails';BotsView.paintBotSettings()">Emails (${blacklistedEmails.length})</button>
                <button type="button" class="sc-pill-opt ${this._blacklistTab === 'users' ? 'is-selected' : ''}" onclick="BotsView._blacklistTab='users';BotsView.paintBotSettings()">Users (${blacklistedUsers.length})</button>
              </div>
              ${this._blacklistTab === 'emails' ? `
                ${this._toggleRow('bot-cfg-bl-emails', 'Enable email blacklisting', 'Block verification attempts from blacklisted email addresses', bot.blacklistemails === 1)}
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input type="email" id="bot-bl-email-input" class="form-input" style="flex:1;min-width:200px;" placeholder="email@example.com" />
                  <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.addBlacklistEmail(${botId})">Add</button>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${blacklistedEmails.length ? blacklistedEmails.map(e => `
                    <span class="badge-tag danger" style="display:inline-flex;align-items:center;gap:6px;">
                      ${esc(e.email)}
                      <button type="button" style="background:none;border:none;color:inherit;cursor:pointer;" onclick="BotsView.removeBlacklistEmail(${botId}, '${esc(e.email)}')">&times;</button>
                    </span>
                  `).join('') : '<span style="font-size:0.78rem;color:var(--text-dim);">No blacklisted emails</span>'}
                </div>
              ` : `
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input type="text" id="bot-bl-user-input" class="form-input" style="flex:1;min-width:200px;" placeholder="Discord User ID" />
                  <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.addBlacklistUser(${botId})">Add</button>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${blacklistedUsers.length ? blacklistedUsers.map(u => `
                    <span class="badge-tag danger" style="display:inline-flex;align-items:center;gap:6px;">
                      ${esc(u.user_id)}
                      <button type="button" style="background:none;border:none;color:inherit;cursor:pointer;" onclick="BotsView.removeBlacklistUser(${botId}, '${esc(u.user_id)}')">&times;</button>
                    </span>
                  `).join('') : '<span style="font-size:0.78rem;color:var(--text-dim);">No blacklisted users</span>'}
                </div>
              `}
            `)}
          </div>
        `;

      case 'modals':
        return this.renderModalsTab();

      case 'users':
        return this.renderUsersTab();

      case 'interactions':
        return this.renderInteractionsTab(bot);

      case 'embeds':
        return this.renderEmbedsTab(bot);

      default:
        return '';
    }
  },

  renderTemplatesTab(bot) {
    const gameChannelMap = {
      bedwars: '🎮・bedwars',
      skyblock: '🏝️・skyblock',
      donutsmp: '🍩・donutsmp'
    };
    const gameCh = gameChannelMap[this._templateGame] || '🎮・bedwars';

    const templates = [
      {
        id: 'bare_logs',
        name: 'Bare Logs',
        desc: 'Private logs, hits, and claims only. No verify message. Use when the community lives on another server.',
        roles: ['Admin', 'Staff', 'Claimer · hidden'],
        channels: ['📋・logs', '🔒・logs-censored', '🎯・hits', '🏷️・claims', '📝・claim-attempts', '🔔・claim-alerts']
      },
      {
        id: 'bare_server',
        name: 'Bare Server',
        desc: 'Chat, voice, media, rules, giveaways, and a verify embed. No log channels. History stays off for @everyone except verify.',
        roles: ['Admin', 'Staff', 'Verified'],
        channels: ['✅・verify', '📜・rules', '📣・announcements', '💬・general', gameCh, '🎉・party-up', '🎁・giveaways']
      },
      {
        id: 'logs_server',
        name: 'Logs + Server',
        desc: 'Community plus private logs. @everyone only sees verify. The Claimer role is the only way into claims.',
        roles: ['Admin', 'Staff', 'Verified', 'Claimer · hidden'],
        channels: ['✅・verify', '📜・rules', '📣・announcements', '💬・general', gameCh, '📋・logs', '🔒・logs-censored', '🎯・hits', '🏷️・claims', '📝・claim-attempts', '🔔・claim-alerts']
      },
      {
        id: 'verify_desk',
        name: 'Verify Desk',
        desc: 'Verify embed plus private logs, hits, and claims. No community chat.',
        roles: ['Admin', 'Staff', 'Verified', 'Claimer · hidden'],
        channels: ['✅・verify', '📋・logs', '🔒・logs-censored', '🎯・hits', '🏷️・claims', '📝・claim-attempts', '🔔・claim-alerts']
      }
    ];
    const activeTpl = templates.find(t => t.id === this._templateId) || templates[0];
    const games = [
      { id: 'bedwars', label: 'Bedwars' },
      { id: 'skyblock', label: 'Skyblock' },
      { id: 'donutsmp', label: 'DonutSMP' }
    ];
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');

    return `
      <div class="sc-acc-stack">
        <div class="sc-choice-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));">
          ${templates.map(t => `
            <button type="button" class="sc-choice-btn ${this._templateId === t.id ? 'is-selected' : ''}" onclick="BotsView._templateId='${t.id}';BotsView.paintBotSettings()">
              <div class="sc-choice-name">${t.name}</div>
              <div style="font-size:0.74rem;color:var(--text-muted);line-height:1.45;">${t.desc}</div>
            </button>
          `).join('')}
        </div>

        ${this._templateId === 'bare_server' || this._templateId === 'logs_server' ? `
          <div class="sc-pill-group">
            ${games.map(g => `
              <button type="button" class="sc-pill-opt ${this._templateGame === g.id ? 'is-selected' : ''}" onclick="BotsView._templateGame='${g.id}';BotsView.paintBotSettings()">${g.label}</button>
            `).join('')}
          </div>
        ` : ''}

        <div class="sc-card sc-detail-section">
          <span class="sc-micro-label">${activeTpl.name.toUpperCase()} · ${this._templateGame.toUpperCase()}</span>
          <p class="sc-helper-note" style="margin-top:6px;">Claimer is not shown as a separate role in the member list. It is what opens the claims channel.</p>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:12px;">
            <div>
              <div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;">Roles</div>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:4px;font-size:0.82rem;">
                ${activeTpl.roles.map(r => `<li>&bull; ${r}</li>`).join('')}
              </ul>
            </div>
            <div>
              <div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;">Channels</div>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:4px;font-size:0.82rem;font-family:var(--font-mono);">
                ${activeTpl.channels.map(c => `<li>${c}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>

        <div class="sc-card sc-detail-section">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">
            <div>
              <label class="form-label" for="tpl-server-id">Target Server ID</label>
              <input type="text" id="tpl-server-id" class="form-input" value="${esc(bot.server_id || '')}" placeholder="Guild ID" />
            </div>
            <div>
              <label class="form-label" for="tpl-keep-channels">Keep channels (comma-separated, optional)</label>
              <input type="text" id="tpl-keep-channels" class="form-input" placeholder="e.g. 2fa, general" />
            </div>
            <div>
              <label class="form-label" for="tpl-keep-roles">Keep roles (comma-separated, optional)</label>
              <input type="text" id="tpl-keep-roles" class="form-input" placeholder="e.g. Booster, VIP" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px;">
            <button type="button" class="btn btn-primary" onclick="BotsView.applyTemplate(${bot.id})">Apply template to server</button>
          </div>
        </div>

        ${this._acc('dm_presets', 'DM & Embed Presets', `${this._presetsCache.length} saved`, `
          <form onsubmit="BotsView.createPreset(); return false;" style="display:flex;flex-direction:column;gap:10px;">
            <div style="display:grid;grid-template-columns:1fr 90px;gap:10px;">
              <input type="text" id="bot-preset-name" class="form-input" placeholder="Preset name (e.g. Warning)" required />
              <input type="color" id="bot-preset-color" value="#df6fc0" style="width:100%;height:42px;border:1px solid var(--border-color);border-radius:6px;background:var(--bg-input);cursor:pointer;" />
            </div>
            <input type="text" id="bot-preset-title" class="form-input" placeholder="Embed title" required />
            <textarea id="bot-preset-desc" class="form-textarea" rows="3" placeholder="Embed description"></textarea>
            <div style="display:flex;justify-content:flex-end;">
              <button type="submit" class="btn btn-primary btn-sm">Create preset</button>
            </div>
          </form>
          ${this._presetsCache.length ? `
            <div class="sc-info-rows" style="margin-top:10px;">
              ${this._presetsCache.map(pr => `
                <div class="sc-info-row">
                  <div>
                    <div class="sc-info-val">${esc(pr.name || pr.id)}</div>
                    <div style="font-size:0.74rem;color:var(--text-dim);">${esc(pr.embed?.title || '')}</div>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" onclick="BotsView.deletePreset('${esc(pr.id || pr.name)}')">Delete</button>
                </div>
              `).join('')}
            </div>
          ` : '<p class="sc-helper-note">No presets saved yet.</p>'}
        `)}
      </div>
    `;
  },

  async applyTemplate(botId) {
    const serverId = document.getElementById('tpl-server-id')?.value.trim() || '';
    const keepChannels = document.getElementById('tpl-keep-channels')?.value.trim() || '';
    const keepRoles = document.getElementById('tpl-keep-roles')?.value.trim() || '';
    if (!serverId) return Toasts.warning('Enter a Target Server ID first');
    try {
      const res = await API.post(`/api/bots/${botId}/apply-template`, {
        templateId: this._templateId,
        gamePreset: this._templateGame,
        serverId,
        keepChannels,
        keepRoles
      });
      Toasts.success(res.message || 'Template queued for server!');
    } catch (err) {
      Toasts.error(err.message || 'Failed to apply template');
    }
  },

  async createPreset() {
    const name = document.getElementById('bot-preset-name')?.value.trim() || '';
    const color = (document.getElementById('bot-preset-color')?.value || '#df6fc0').replace(/^#/, '');
    const title = document.getElementById('bot-preset-title')?.value.trim() || '';
    const description = document.getElementById('bot-preset-desc')?.value.trim() || '';
    if (!name || !title) return Toasts.warning('Preset name and title are required');
    try {
      await API.post('/api/builder/presets', { name, embed: { color, title, description } });
      Toasts.success(`Preset "${name}" saved`);
      const res = await API.get('/api/builder/presets').catch(() => ({ presets: [] }));
      this._presetsCache = Array.isArray(res.presets) ? res.presets : [];
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to save preset');
    }
  },

  async deletePreset(id) {
    try {
      await API.delete(`/api/builder/presets/${encodeURIComponent(id)}`);
      Toasts.success('Preset deleted');
      this._presetsCache = this._presetsCache.filter(p => (p.id || p.name) !== id);
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to delete preset');
    }
  },

  renderModalsTab() {
    const modalDefs = [
      { key: 'modal_user', type: 'main', title: 'Main verification modal', defTitle: 'Minecraft Verification', defLabel: 'Minecraft Username', defPlaceholder: 'Enter your IGN...' },
      { key: 'modal_email', type: 'sec', title: 'Security email modal', defTitle: 'Enter Microsoft Email', defLabel: 'Email', defPlaceholder: 'Enter your email...' },
      { key: 'modal_code', type: 'otp', title: 'OTP code modal', defTitle: 'Enter Verification Code', defLabel: 'Verification Code', defPlaceholder: 'Enter the 6-7 digit code...' },
      { key: 'modal_phone', type: 'authenticator', title: 'Authenticator modal', defTitle: '2FA Verification', defLabel: 'Authenticator Code', defPlaceholder: 'Enter code...' }
    ];

    return `
      <div class="sc-acc-stack">
        ${modalDefs.map(m => {
          const cur = this._modalsCache[m.type] || {};
          return this._acc(m.key, m.title, cur.title || m.defTitle, `
            ${this._inputRow(`modal-title-${m.type}`, 'Modal title', 'Discord popup header', cur.title || m.defTitle, m.defTitle)}
            ${this._inputRow(`modal-label-${m.type}`, 'Field label', 'Input label inside modal', cur.label || m.defLabel, m.defLabel)}
            ${this._inputRow(`modal-ph-${m.type}`, 'Field placeholder', 'Placeholder text shown before typing', cur.placeholder || m.defPlaceholder, m.defPlaceholder)}
            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.resetModal('${m.type}')">Reset default</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.saveModal('${m.type}')">Save ${m.title.toLowerCase()}</button>
            </div>
          `);
        }).join('')}
      </div>
    `;
  },

  async saveModal(type) {
    const title = document.getElementById(`modal-title-${type}`)?.value || '';
    const label = document.getElementById(`modal-label-${type}`)?.value || '';
    const placeholder = document.getElementById(`modal-ph-${type}`)?.value || '';
    try {
      await API.post('/api/builder/modals', { type, modal: { title, label, placeholder } });
      this._modalsCache[type] = { title, label, placeholder };
      Toasts.success(`Saved ${type} modal`);
    } catch (err) {
      Toasts.error(err.message || 'Failed to save modal');
    }
  },

  async resetModal(type) {
    try {
      await API.delete(`/api/builder/modals?type=${encodeURIComponent(type)}`);
      delete this._modalsCache[type];
      Toasts.success(`Reset ${type} modal to default`);
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to reset modal');
    }
  },

  renderUsersTab() {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    return `
      <div class="sc-acc-stack">
        ${this._acc('presence', 'Bot sub-users & claimers', `${this._subusersCache.length} added`, `
          <form onsubmit="BotsView.addSubuser(); return false;" style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="bot-subuser-id" class="form-input" style="flex:1;min-width:200px;" placeholder="Discord User ID to grant access" required />
            <button type="submit" class="btn btn-primary btn-sm">Add user</button>
          </form>
          ${this._subusersCache.length ? `
            <div class="sc-info-rows" style="margin-top:8px;">
              ${this._subusersCache.map(u => `
                <div class="sc-info-row" style="cursor:pointer;" onclick="BotsView.openSubuserModal('${esc(u.child)}')">
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${u.avatarUrl ? `<img src="${esc(u.avatarUrl)}" width="28" height="28" style="border-radius:50%;" alt="" />` : ''}
                    <div>
                      <div class="sc-info-val">${esc(u.displayName || u.username || u.child)}</div>
                      <div style="font-size:0.72rem;font-family:var(--font-mono);color:var(--text-dim);">${esc(u.child)} · Split: ${Number(u.split || 0)}%</div>
                    </div>
                  </div>
                  <div style="display:flex;gap:8px;" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.openSubuserModal('${esc(u.child)}')">Permissions</button>
                    <button type="button" class="btn btn-danger btn-sm" onclick="BotsView.removeSubuser('${esc(u.child)}')">Remove</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<p style="font-size:0.82rem;color:var(--text-dim);padding:12px 0;">No sub-users added yet.</p>'}
        `)}
      </div>
    `;
  },

  openSubuserModal(child) {
    const u = this._subusersCache.find(x => x.child === child);
    if (!u) return;
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const perms = [
      { key: 'claiming', label: 'Can claim accounts', val: u.claiming !== 0 },
      { key: 'admin', label: 'Admin access', val: u.admin === 1 },
      { key: 'bots', label: 'Manage bots', val: u.bots === 1 },
      { key: 'embeds', label: 'Edit embeds & modals', val: u.embeds === 1 },
      { key: 'stats', label: 'View stats', val: u.stats === 1 }
    ];
    Modal.open({
      title: `Sub-User · ${esc(u.displayName || u.username || child)}`,
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${perms.map(p => `
            <div class="sc-setting-row">
              <span class="sc-setting-label">${p.label}</span>
              <label class="sc-switch">
                <input type="checkbox" id="sub-perm-${p.key}" ${p.val ? 'checked' : ''} />
                <span class="sc-switch-track"></span>
              </label>
            </div>
          `).join('')}
          <div class="form-group" style="margin-top:6px;">
            <label class="form-label" for="sub-perm-split">Claim split (%)</label>
            <input type="number" id="sub-perm-split" class="form-input" min="0" max="100" value="${Number(u.split || 0)}" />
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="BotsView.saveSubuserModal('${esc(child)}')">Save permissions</button>
      `
    });
  },

  async saveSubuserModal(child) {
    const payload = {
      child,
      claiming: document.getElementById('sub-perm-claiming')?.checked ? 1 : 0,
      admin: document.getElementById('sub-perm-admin')?.checked ? 1 : 0,
      bots: document.getElementById('sub-perm-bots')?.checked ? 1 : 0,
      embeds: document.getElementById('sub-perm-embeds')?.checked ? 1 : 0,
      stats: document.getElementById('sub-perm-stats')?.checked ? 1 : 0,
      split: parseInt(document.getElementById('sub-perm-split')?.value || '0', 10) || 0
    };
    try {
      await API.post('/api/builder/subusers', payload);
      Modal.close();
      Toasts.success('Sub-user permissions saved');
      const res = await API.get('/api/builder/subusers');
      this._subusersCache = Array.isArray(res.subusers) ? res.subusers : [];
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to update sub-user');
    }
  },

  async addSubuser() {
    const child = document.getElementById('bot-subuser-id')?.value.trim() || '';
    if (!child) return;
    try {
      await API.post('/api/builder/subusers', { child });
      Toasts.success('Sub-user added');
      const res = await API.get('/api/builder/subusers');
      this._subusersCache = Array.isArray(res.subusers) ? res.subusers : [];
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to add user');
    }
  },

  async removeSubuser(child) {
    try {
      await API.delete(`/api/builder/subusers/${encodeURIComponent(child)}`);
      Toasts.success('Sub-user removed');
      this._subusersCache = this._subusersCache.filter(u => u.child !== child);
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to remove user');
    }
  },

  renderInteractionsTab(bot) {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const ex = bot.extra || {};
    const cmdConfig = ex.slash_commands || {};
    const defaultCommands = [
      { key: 'auth', desc: 'Authentication commands (TOTP code generation)' },
      { key: 'claim', desc: 'Claim accounts' },
      { key: 'config', desc: 'Configure secure settings for this bot' },
      { key: 'mail', desc: 'Email inbox and notifications' },
      { key: 'presets', desc: 'Manage DM presets' },
      { key: 'requestotp', desc: 'Request OTP for an email' },
      { key: 'secure', desc: 'Secure a Microsoft account' },
      { key: 'send', desc: 'Send a verification embed' },
      { key: 'stats', desc: 'Look up Hypixel stats for a Minecraft username' },
      { key: 'status', desc: 'Check account status by UID' },
      { key: 'verify', desc: 'Start the verification process' }
    ];

    const buttonDefs = [
      { type: 'main', name: 'Main Verify', defLabel: 'Verify Account', defEmoji: '✅', defStyle: 3 },
      { type: 'sec', name: 'Security Email', defLabel: 'Enter Email', defEmoji: '📧', defStyle: 1 },
      { type: 'authenticator', name: 'Authenticator', defLabel: 'Use Auth App', defEmoji: '🔑', defStyle: 2 },
      { type: 'claimticket', name: 'Claim Ticket', defLabel: 'Claim Account', defEmoji: '🎯', defStyle: 3 },
      { type: 'tfa', name: '2FA', defLabel: '2FA', defEmoji: '🔑', defStyle: 2 },
      { type: 'extra_info', name: 'Extra Info', defLabel: 'Extra Info', defEmoji: 'ℹ️', defStyle: 1 },
      { type: 'mc_info', name: 'MC Info', defLabel: 'MC Info', defEmoji: '🎮', defStyle: 1 },
      { type: 'copy', name: 'Copy', defLabel: 'Copy', defEmoji: '✅', defStyle: 3 },
      { type: 'mail', name: 'Mail', defLabel: 'Mail', defEmoji: '📧', defStyle: 1 },
      { type: 'logs', name: 'Logs', defLabel: 'Logs', defEmoji: '📄', defStyle: 2 }
    ];

    return `
      <div class="sc-acc-stack">
        <div class="sc-pill-group">
          <button type="button" class="sc-pill-opt ${this._interactionsTab === 'commands' ? 'is-selected' : ''}" onclick="BotsView._interactionsTab='commands';BotsView.paintBotSettings()">Commands</button>
          <button type="button" class="sc-pill-opt ${this._interactionsTab === 'buttons' ? 'is-selected' : ''}" onclick="BotsView._interactionsTab='buttons';BotsView.paintBotSettings()">Buttons</button>
        </div>

        ${this._interactionsTab === 'commands' ? `
          <div class="sc-acc-stack">
            ${defaultCommands.map(c => {
              const cur = cmdConfig[c.key] || { enabled: true, name: c.key, description: c.desc };
              return `
                <div class="sc-card sc-detail-section">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
                    <div>
                      <span class="badge-tag primary">/${c.key}</span>
                      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;">${esc(c.desc)}</div>
                    </div>
                    <label class="sc-switch">
                      <input type="checkbox" id="cmd-en-${c.key}" ${cur.enabled !== false ? 'checked' : ''} />
                      <span class="sc-switch-track"></span>
                    </label>
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:10px;">
                    <div>
                      <label class="form-label" for="cmd-name-${c.key}">Custom slash name</label>
                      <input type="text" id="cmd-name-${c.key}" class="form-input" value="${esc(cur.name || c.key)}" />
                    </div>
                    <div>
                      <label class="form-label" for="cmd-desc-${c.key}">Custom description</label>
                      <input type="text" id="cmd-desc-${c.key}" class="form-input" value="${esc(cur.description || c.desc)}" />
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSlashCommands(${bot.id})">Save slash commands</button>
            </div>
          </div>
        ` : `
          ${buttonDefs.map(b => {
            const cur = this._buttonsCache[b.type] || {};
            const styleVal = cur.style ?? b.defStyle;
            return `
              <div class="sc-card sc-detail-section">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                  <span class="badge-tag primary">${b.name}</span>
                  <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--text-dim);">ID: ${b.type}</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;">
                  <div>
                    <label class="form-label" for="btn-lbl-${b.type}">Label</label>
                    <input type="text" id="btn-lbl-${b.type}" class="form-input" value="${esc(cur.label || b.defLabel)}" />
                  </div>
                  <div>
                    <label class="form-label" for="btn-emj-${b.type}">Emoji</label>
                    <input type="text" id="btn-emj-${b.type}" class="form-input" value="${esc(cur.emoji || b.defEmoji)}" />
                  </div>
                  <div>
                    <label class="form-label" for="btn-sty-${b.type}">Style</label>
                    <select id="btn-sty-${b.type}" class="form-select">
                      <option value="1" ${Number(styleVal) === 1 ? 'selected' : ''}>Primary (Blurple)</option>
                      <option value="2" ${Number(styleVal) === 2 ? 'selected' : ''}>Secondary (Grey)</option>
                      <option value="3" ${Number(styleVal) === 3 ? 'selected' : ''}>Success (Green)</option>
                      <option value="4" ${Number(styleVal) === 4 ? 'selected' : ''}>Danger (Red)</option>
                    </select>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-primary btn-sm" style="flex:1;" onclick="BotsView.saveButton('${b.type}')">Save</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.resetButton('${b.type}')">Reset</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        `}
      </div>
    `;
  },

  async saveSlashCommands(botId) {
    const keys = ['auth', 'claim', 'config', 'mail', 'presets', 'requestotp', 'secure', 'send', 'stats', 'status', 'verify'];
    const slash_commands = {};
    for (const k of keys) {
      slash_commands[k] = {
        enabled: Boolean(document.getElementById(`cmd-en-${k}`)?.checked),
        name: document.getElementById(`cmd-name-${k}`)?.value.trim() || k,
        description: document.getElementById(`cmd-desc-${k}`)?.value.trim() || ''
      };
    }
    try {
      await API.put(`/api/bots/${botId}/settings`, { extra: { slash_commands } });
      Toasts.success('Slash command configuration saved & synced');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message || 'Failed to save commands');
    }
  },

  async saveButton(type) {
    const label = document.getElementById(`btn-lbl-${type}`)?.value || '';
    const emoji = document.getElementById(`btn-emj-${type}`)?.value || '';
    const style = parseInt(document.getElementById(`btn-sty-${type}`)?.value || '1', 10);
    try {
      await API.post('/api/builder/buttons', { type, button: { label, emoji, style } });
      this._buttonsCache[type] = { label, emoji, style };
      Toasts.success(`Saved ${type} button`);
    } catch (err) {
      Toasts.error(err.message || 'Failed to save button');
    }
  },

  async resetButton(type) {
    try {
      await API.delete(`/api/builder/buttons?type=${encodeURIComponent(type)}`);
      delete this._buttonsCache[type];
      Toasts.success(`Reset ${type} button to default`);
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to reset button');
    }
  },

  renderEmbedsTab(bot) {
    const groups = [
      { title: 'Success', items: [{ id: 'main', label: 'Secure Success' }, { id: 'verified', label: 'Verification Success' }, { id: 'claims', label: 'Claims Embed' }] },
      { title: 'Verification', items: [{ id: 'verify', label: 'Verification' }, { id: 'otp', label: 'Verification OTP' }, { id: 'auth', label: 'Auth App' }, { id: 'last4', label: 'Phone Last 4' }, { id: 'checking', label: 'Checking Email' }] },
      { title: 'Status', items: [{ id: 'processing', label: 'Processing' }, { id: 'welcome', label: 'Welcome' }] },
      { title: 'Errors', items: [{ id: 'error', label: 'General Error' }, { id: 'invalid_otp', label: 'Invalid OTP' }, { id: 'invalid_user', label: 'Invalid Username' }, { id: 'invalid_email', label: 'Invalid Email' }, { id: 'no_mc', label: 'No Minecraft' }, { id: 'account_locked', label: 'Account Locked' }] }
    ];
    const placeholders = ['%USERNAME%', '%EMAIL%', '%SECURITY_EMAIL%', '%SECRET_KEY%', '%PASSWORD%', '%RECOVERY_CODE%', '%METHOD%', '%CAPES%', '%HYPIXEL_RANK%', '%HYPIXEL_LEVEL%', '%HYPIXEL_NETWORTH%', '%VALUE%', '%BOT_NAME%', '%TIME_TAKEN%'];
    const cur = this._embedsCache[this._selectedEmbedType] || {};
    const fields = Array.isArray(cur.fields) ? cur.fields : [];
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    let colorHex = '#df6fc0';
    if (typeof cur.color === 'number' && !Number.isNaN(cur.color)) {
      colorHex = `#${cur.color.toString(16).padStart(6, '0')}`;
    } else if (typeof cur.color === 'string' && cur.color.trim()) {
      colorHex = `#${cur.color.replace(/^#/, '').padStart(6, '0').slice(0, 6)}`;
    }

    return `
      <div class="sc-embed-studio">
        <aside class="sc-embed-nav" aria-label="Embed templates">
          ${groups.map(g => `
            <div class="sc-embed-nav-group">${g.title}</div>
            ${g.items.map(it => `
              <button type="button" class="sc-embed-nav-item ${this._selectedEmbedType === it.id ? 'active' : ''}" onclick="BotsView._selectedEmbedType='${it.id}';BotsView.paintBotSettings()">${it.label}</button>
            `).join('')}
          `).join('')}
        </aside>

        <div class="sc-acc-stack">
          ${this._acc('embed_panel', 'Panel content', `Editing ${this._selectedEmbedType}`, `
            <div class="sc-setting-row">
              <div class="sc-setting-info">
                <div class="sc-setting-label">Embed color</div>
                <div class="sc-setting-desc">Accent stripe on the Discord embed</div>
              </div>
              <input type="color" id="emb-color" value="${esc(colorHex)}" oninput="BotsView.updateEmbedPreview()" style="width:44px;height:34px;border:none;background:none;cursor:pointer;" />
            </div>
            ${this._inputRow('emb-title', 'Title', 'Supports placeholders like %TIME_TAKEN%', cur.title || 'Secured · %TIME_TAKEN%s', 'Embed title', 'text', 'BotsView.updateEmbedPreview()')}
            <div class="sc-setting-row sc-setting-row--col">
              <div class="sc-setting-info">
                <div class="sc-setting-label">Description</div>
                <div class="sc-setting-desc">Supports Discord markdown and placeholders</div>
              </div>
              <textarea id="emb-desc" class="form-textarea" rows="4" oninput="BotsView.updateEmbedPreview()">${esc(cur.description || '')}</textarea>
            </div>
            ${this._inputRow('emb-author', 'Author name', 'Optional header line above title', cur.author?.name || '', 'Author name', 'text', 'BotsView.updateEmbedPreview()')}
            ${this._inputRow('emb-thumb', 'Thumbnail URL', 'Small top-right image URL', cur.thumbnail?.url || '', 'https://...', 'text', 'BotsView.updateEmbedPreview()')}
            ${this._inputRow('emb-footer', 'Footer text', 'Shown at the bottom of the embed', cur.footer?.text || '%BOT_NAME%', '%BOT_NAME%', 'text', 'BotsView.updateEmbedPreview()')}
          `)}

          ${this._acc('embed_fields', 'Fields', `${fields.length} field(s)`, `
            <div id="emb-fields-list" style="display:flex;flex-direction:column;gap:8px;">
              ${fields.map((f, idx) => `
                <div class="sc-setting-row sc-setting-row--col" data-field-idx="${idx}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span class="badge-tag">Field ${idx + 1}</span>
                    <div style="display:flex;align-items:center;gap:10px;">
                      <label style="font-size:0.75rem;display:flex;align-items:center;gap:4px;">
                        <input type="checkbox" class="emb-f-inline" ${f.inline ? 'checked' : ''} onchange="BotsView.updateEmbedPreview()" /> Inline
                      </label>
                      <button type="button" class="btn btn-danger btn-sm" onclick="BotsView.removeEmbedField(${idx})">&times;</button>
                    </div>
                  </div>
                  <input type="text" class="form-input emb-f-name" value="${esc(f.name || '')}" placeholder="Field title" oninput="BotsView.updateEmbedPreview()" />
                  <textarea class="form-textarea emb-f-val" rows="2" placeholder="Field value" oninput="BotsView.updateEmbedPreview()">${esc(f.value || '')}</textarea>
                </div>
              `).join('')}
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="BotsView.addEmbedField()">+ Add field</button>
            <div style="margin-top:8px;">
              <div style="font-size:0.75rem;color:var(--text-dim);margin-bottom:6px;">Available placeholders (click to copy):</div>
              <div class="sc-placeholder-chips">
                ${placeholders.map(ph => `<button type="button" class="sc-ph-chip" onclick="API.copyText('${ph}', 'Placeholder')">${ph}</button>`).join('')}
              </div>
            </div>
          `)}

          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" onclick="BotsView.sendVerifyEmbed(${bot.id})">Send verify embed</button>
            <button type="button" class="btn btn-secondary" onclick="BotsView.resetEmbed()">Reset default</button>
            <button type="button" class="btn btn-primary" onclick="BotsView.saveEmbed()">Save template</button>
          </div>
        </div>

        <aside class="sc-discord-preview" aria-label="Live Discord preview">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <span class="sc-micro-label">LIVE PREVIEW</span>
          </div>
          <div class="sc-discord-embed" id="sc-live-embed-box" style="border-left-color:${esc(colorHex)};">
            <div id="sc-prev-author" style="font-size:0.74rem;font-weight:600;color:#b5bac1;${cur.author?.name ? '' : 'display:none;'}">${esc(cur.author?.name || '')}</div>
            <div id="sc-prev-title" style="font-weight:700;color:#ffffff;">${esc(cur.title || 'Secured · 12.4s')}</div>
            <div id="sc-prev-desc" style="color:#dbdee1;white-space:pre-wrap;">${esc(cur.description || 'Account secured for %USERNAME%')}</div>
            <div id="sc-prev-fields" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:4px;"></div>
            <div id="sc-prev-footer" style="font-size:0.72rem;color:#949ba4;margin-top:4px;">${esc(cur.footer?.text || 'secured.cat')}</div>
          </div>
        </aside>
      </div>
    `;
  },

  _collectEmbedFields() {
    const rows = document.querySelectorAll('#emb-fields-list [data-field-idx]');
    const list = [];
    rows.forEach(r => {
      list.push({
        name: r.querySelector('.emb-f-name')?.value || '',
        value: r.querySelector('.emb-f-val')?.value || '',
        inline: Boolean(r.querySelector('.emb-f-inline')?.checked)
      });
    });
    return list;
  },

  addEmbedField() {
    const type = this._selectedEmbedType;
    const cur = this._embedsCache[type] || {};
    cur.fields = [...this._collectEmbedFields(), { name: 'New Field', value: '%USERNAME%', inline: true }];
    this._embedsCache[type] = cur;
    this.paintBotSettings();
  },

  removeEmbedField(idx) {
    const type = this._selectedEmbedType;
    const cur = this._embedsCache[type] || {};
    const fields = this._collectEmbedFields();
    fields.splice(idx, 1);
    cur.fields = fields;
    this._embedsCache[type] = cur;
    this.paintBotSettings();
  },

  updateEmbedPreview() {
    const color = document.getElementById('emb-color')?.value || '#df6fc0';
    const title = document.getElementById('emb-title')?.value || '';
    const desc = document.getElementById('emb-desc')?.value || '';
    const author = document.getElementById('emb-author')?.value || '';
    const footer = document.getElementById('emb-footer')?.value || '';
    const box = document.getElementById('sc-live-embed-box');
    if (box) box.style.borderLeftColor = color;
    const aEl = document.getElementById('sc-prev-author');
    if (aEl) { aEl.textContent = author; aEl.style.display = author ? 'block' : 'none'; }
    const tEl = document.getElementById('sc-prev-title');
    if (tEl) tEl.textContent = title || 'Untitled';
    const dEl = document.getElementById('sc-prev-desc');
    if (dEl) dEl.textContent = desc || '';
    const fEl = document.getElementById('sc-prev-footer');
    if (fEl) fEl.textContent = footer || '';

    const fieldsBox = document.getElementById('sc-prev-fields');
    if (fieldsBox) {
      const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
      fieldsBox.innerHTML = this._collectEmbedFields().map(f => `
        <div style="grid-column:${f.inline ? 'span 1' : '1 / -1'};">
          <div style="font-size:0.72rem;font-weight:700;color:#fff;">${esc(f.name)}</div>
          <div style="font-size:0.72rem;color:#dbdee1;">${esc(f.value)}</div>
        </div>
      `).join('');
    }
  },

  async saveEmbed() {
    const type = this._selectedEmbedType;
    const rawHex = document.getElementById('emb-color')?.value || '#df6fc0';
    const color = rawHex.startsWith('#') ? rawHex : `#${rawHex}`;
    const title = document.getElementById('emb-title')?.value || '';
    const description = document.getElementById('emb-desc')?.value || '';
    const authorName = document.getElementById('emb-author')?.value || '';
    const thumbUrl = document.getElementById('emb-thumb')?.value || '';
    const footerText = document.getElementById('emb-footer')?.value || '';
    const fields = this._collectEmbedFields();
    const existing = this._embedsCache[type] || {};
    const botnumber = this.botSettingsData?.bot?.botnumber || 1;
    const payload = {
      ...existing,
      color,
      title,
      description,
      fields,
      author: authorName ? { ...(existing.author || {}), name: authorName } : undefined,
      thumbnail: thumbUrl ? { url: thumbUrl } : undefined,
      footer: { ...(existing.footer || {}), text: footerText }
    };

    try {
      await API.post('/api/builder/embeds', { type, embed: payload, botnumber });
      this._embedsCache[type] = payload;
      Toasts.success(`Saved ${type} embed template`);
    } catch (err) {
      Toasts.error(err.message || 'Failed to save embed');
    }
  },

  async resetEmbed() {
    const type = this._selectedEmbedType;
    try {
      await API.delete(`/api/builder/embeds?type=${encodeURIComponent(type)}`);
      delete this._embedsCache[type];
      Toasts.success(`Reset ${type} embed to default`);
      this.paintBotSettings();
    } catch (err) {
      Toasts.error(err.message || 'Failed to reset embed');
    }
  },

  copyInviteLink() {
    const bot = this.botSettingsData?.bot;
    if (bot?.oauth_link) {
      API.copyText(bot.oauth_link, 'Invite URL');
      return;
    }
    if (bot?.clientId) {
      const url = `https://discord.com/oauth2/authorize?client_id=${bot.clientId}&permissions=8&scope=bot%20applications.commands`;
      API.copyText(url, 'Discord Invite URL');
      return;
    }
    Toasts.info('Set an OAuth invite link in the Server tab.');
  },

  async stopBot(botId) {
    try {
      const res = await API.post(`/api/bots/${botId}/stop`, {});
      Toasts.success(res.message || 'Stop signal queued');
    } catch (err) { Toasts.error(err.message); }
  },

  async syncCommands(botId) {
    try {
      const res = await API.post(`/api/bots/${botId}/sync-commands`, {});
      Toasts.success(res.message || 'Command sync queued');
    } catch (err) { Toasts.error(err.message); }
  },

  async sendVerifyEmbed(botId) {
    try {
      const channelId = document.getElementById('bot-cfg-notifch')?.value?.trim() || this.botSettingsData?.bot?.notification_channel || '';
      const res = await API.post(`/api/bots/${botId}/send-verify`, { channelId });
      Toasts.success(res.message || 'Verification embed queued');
    } catch (err) { Toasts.error(err.message); }
  },

  openImportConfigModal(botId) {
    Modal.open({
      title: `Import Configuration · Bot #${botId}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="modal-import-json">Paste exported JSON configuration</label>
          <textarea id="modal-import-json" class="form-textarea" rows="8" placeholder='{"prefix":"cat","auto_secure":1}'></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="BotsView.submitImportConfig(${botId})">Import &amp; Sync</button>
      `
    });
  },

  async submitImportConfig(botId) {
    const raw = document.getElementById('modal-import-json')?.value?.trim() || '';
    if (!raw) return Toasts.warning('Paste configuration JSON first');
    try {
      const parsed = JSON.parse(raw);
      const res = await API.post(`/api/bots/${botId}/import-config`, { config: parsed });
      Modal.close();
      Toasts.success(res.message || 'Configuration imported');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message || 'Invalid JSON');
    }
  },

  openChangeTokenModal(botId) {
    Modal.open({
      title: `Update Token · Bot #${botId}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="modal-new-bot-token">New Discord Bot Token</label>
          <input type="password" id="modal-new-bot-token" class="form-input" placeholder="Paste new bot token" autocomplete="off" required />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="BotsView.submitNewToken(${botId})">Update &amp; Restart</button>
      `
    });
  },

  async submitNewToken(botId) {
    const token = document.getElementById('modal-new-bot-token')?.value.trim() || '';
    if (!token) return Toasts.warning('Token is required');
    try {
      const res = await API.put(`/api/bots/${botId}/settings`, { token });
      Modal.close();
      Toasts.success(res.message || 'Token updated');
      this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async saveSettings(botId, section) {
    const val = (id) => document.getElementById(id)?.value?.trim();
    const chk = (id) => Boolean(document.getElementById(id)?.checked);
    const payload = {};

    if (section === 'bot') {
      payload.activity = val('bot-cfg-activity') || '';
      payload.prefix = val('bot-cfg-prefix') || 'cat';
      payload.webhook = val('bot-cfg-webhook') || '';
      const tok = val('bot-cfg-token');
      if (tok) payload.token = tok;
      payload.extra = {
        activity_type: val('bot-ex-acttype') || 'Playing',
        intent_members: chk('bot-ex-int-members'),
        intent_presence: chk('bot-ex-int-presence'),
        intent_message: chk('bot-ex-int-msg'),
        owner_id: val('bot-ex-ownerid') || ''
      };
    } else if (section === 'server') {
      payload.server_id = val('bot-cfg-server') || '';
      payload.oauth_link = val('bot-cfg-oauth') || '';
      payload.extra = {
        welcome_enabled: chk('bot-ex-welcome'),
        member_count_channel: val('bot-ex-memcount') || ''
      };
    } else if (section === 'autosecure') {
      payload.auto_secure = chk('bot-cfg-autosecure');
      payload.addzyger = chk('bot-cfg-addzyger');
      payload.signout = chk('bot-cfg-signout');
      payload.exploit = chk('bot-cfg-exploit');
      payload.oauthapps = chk('bot-cfg-oauthapps');
      payload.removedevices = chk('bot-cfg-devices');
      payload.autoquarantine = chk('bot-cfg-quarantine');
      payload.subscribemail = chk('bot-cfg-subscribemail');
      payload.changename = chk('bot-cfg-changename');
      payload.changedob = chk('bot-cfg-changedob');
      payload.changepfp = chk('bot-cfg-changepfp');
      payload.changelanguage = chk('bot-cfg-changelanguage');
      payload.name = val('bot-ex-fname') || '';
      payload.dob = val('bot-cfg-dob') || '';
      payload.language = val('bot-cfg-language') || '';
      payload.pfp = val('bot-cfg-pfp') || '';
      payload.change_ign = chk('bot-cfg-changeign');
      payload.secureifnomc = chk('bot-cfg-secureifnomc');
      payload.checkban = chk('bot-cfg-checkban');
      payload.changegamertag = chk('bot-cfg-gamertag');
      payload.multiplayer = chk('bot-cfg-multiplayer');
      payload.changeprimary = chk('bot-cfg-changeprimary');
      payload.domain = val('bot-cfg-domain') || '';
      payload.aftersecure = val('bot-cfg-aftersecure') || '';
      payload.extra = {
        remove_cards: chk('bot-ex-removecards'),
        remove_addresses: chk('bot-ex-removeaddr'),
        cancel_subs: chk('bot-ex-cancelsubs'),
        secure_mode: val('bot-ex-secmode') || 'standard',
        proxy_pool: val('bot-ex-proxypool') || 'main',
        auto_ban: chk('bot-ex-autoban'),
        info_swap_mode: val('bot-ex-infoswap') || 'recovery',
        auto_register_email: chk('bot-ex-autoregemail'),
        leave_family: chk('bot-ex-leavefamily'),
        first_name: val('bot-ex-fname') || '',
        last_name: val('bot-ex-lname') || '',
        change_skin: chk('bot-ex-changeskin'),
        skin_username: val('bot-ex-skinuser') || '',
        non_mc_types: val('bot-ex-nonmc') || '',
        email_mode: val('bot-ex-emailmode') || 'mc_username',
        swap_count: parseInt(val('bot-ex-swapcount') || '1', 10),
        email_prefix: val('bot-ex-eprefix') || '',
        keep_outlook: chk('bot-ex-keepoutlook')
      };
    } else if (section === 'verification') {
      payload.claiming = chk('bot-cfg-claiming');
      payload.validateusername = chk('bot-cfg-validateuser');
      payload.verification_type = parseInt(val('bot-cfg-vtype') || '0', 10);
      payload.verifymsg = val('bot-cfg-verifymsg') || '';
      payload.notification_channel = val('bot-cfg-notifch') || '';
      payload.logs_channel = val('bot-cfg-logsch') || '';
      payload.hits_channel = val('bot-cfg-hitsch') || '';
      payload.users_channel = val('bot-cfg-usersch') || '';
      payload.high_value_channel = val('bot-cfg-hvch') || '';
      payload.extra = {
        commercial_verify: chk('bot-ex-commverify'),
        flow_mode: val('bot-ex-flowmode') || 'sequential',
        username_filter: val('bot-ex-userfilter') || 'java',
        claim_mode: val('bot-ex-claimmode') || 'full',
        unclaimed_channel: val('bot-ex-unclaimedch') || '',
        unclaimed_interval: parseInt(val('bot-ex-unclaimedhrs') || '24', 10) || 24,
        claim_leaderboard_channels: val('bot-ex-claimlbch') || '',
        auto_ping: chk('bot-ex-autoping'),
        auto_ping_channel: val('bot-ex-autopingch') || '',
        claim_attempts_channel: val('bot-ex-claimattch') || '',
        claim_alerts_channel: val('bot-ex-claimalertch') || ''
      };
    } else if (section === 'roles') {
      payload.claim_role = val('bot-cfg-claimrole') || '';
      payload.ping = val('bot-cfg-ping') || '';
      payload.high_value_threshold = parseInt(val('bot-cfg-hvthresh') || '0', 10) || 0;
      payload.extra = {
        admin_role: val('bot-ex-adminrole') || '',
        verified_role: val('bot-ex-verrole') || '',
        fail_action: val('bot-ex-failact') || 'none',
        after_join_action: val('bot-ex-afterjoin') || 'none',
        name_mod_action: val('bot-ex-namemod') || 'none',
        name_mod_keywords: val('bot-ex-namekw') || '',
        claim_limit: parseInt(val('bot-ex-claimlimit') || '0', 10) || 0,
        block_minecon_capes: chk('bot-ex-blockminecon'),
        block_high_value: chk('bot-ex-blockhv'),
        auto_claim: chk('bot-ex-autoclaim')
      };
    }

    try {
      const res = await API.put(`/api/bots/${botId}/settings`, payload);
      Toasts.success(res.message || 'Settings saved and synced to live bot!');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async addBlacklistUser(botId) {
    const userId = document.getElementById('bot-bl-user-input')?.value.trim() || '';
    if (!userId) return Toasts.warning('Enter a Discord user ID');
    try {
      await API.post(`/api/bots/${botId}/blacklist/users`, { userId });
      Toasts.success(`Blacklisted user ${userId}`);
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async removeBlacklistUser(botId, targetId) {
    try {
      await API.delete(`/api/bots/${botId}/blacklist/users/${encodeURIComponent(targetId)}`);
      Toasts.success('User removed from blacklist');
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async addBlacklistEmail(botId) {
    const email = document.getElementById('bot-bl-email-input')?.value.trim() || '';
    if (!email) return Toasts.warning('Enter an email address');
    try {
      await API.post(`/api/bots/${botId}/blacklist/emails`, { email });
      Toasts.success(`Blacklisted email ${email}`);
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async removeBlacklistEmail(botId, email) {
    try {
      await API.delete(`/api/bots/${botId}/blacklist/emails?email=${encodeURIComponent(email)}`);
      Toasts.success('Email removed from blacklist');
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  openAddBotModal() {
    Modal.open({
      title: 'Register New Bot Instance',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label" for="bot-add-token">Discord Bot Token</label>
          <input type="password" id="bot-add-token" class="form-input" style="font-family:var(--font-mono);" placeholder="MTAxOTk…" autocomplete="off" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="bot-add-prefix">Command Prefix</label>
          <input type="text" id="bot-add-prefix" class="form-input" value="cat" />
        </div>
        <div class="form-group">
          <label class="form-label" for="bot-add-server">Primary Server ID (Optional)</label>
          <input type="text" id="bot-add-server" class="form-input" style="font-family:var(--font-mono);" placeholder="Guild ID" />
        </div>
        <div class="form-group">
          <label class="form-label" for="bot-add-activity">Presence Activity Status</label>
          <input type="text" id="bot-add-activity" class="form-input" value="Playing /verify" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" id="bot-add-submit-btn" class="btn btn-primary" onclick="BotsView.submitAddBot()">Register Bot</button>
      `
    });
  },

  async submitAddBot() {
    const token = document.getElementById('bot-add-token')?.value.trim() || '';
    const prefix = document.getElementById('bot-add-prefix')?.value.trim() || 'cat';
    const domain = this.defaultDomain || '';
    const server_id = document.getElementById('bot-add-server')?.value.trim() || '';
    const activity = document.getElementById('bot-add-activity')?.value.trim() || '';

    if (!token) return Toasts.warning('Bot token is required');

    const btn = document.getElementById('bot-add-submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Registering…';
    }
    try {
      const res = await API.post('/api/bots', { token, prefix, domain, server_id, activity });
      Modal.close();
      Toasts.success(res.message || 'Bot added successfully');
      this.loadBots();
    } catch (err) {
      Toasts.error(err.message);
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Register Bot';
      }
    }
  },

  async restartBot(botId) {
    try {
      const res = await API.post(`/api/bots/${botId}/restart`, {});
      Toasts.success(res.message || 'Restart signal queued for bot');
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async exportConfig(botId) {
    try {
      const res = await API.get(`/api/bots/${botId}/config`);
      const jsonStr = JSON.stringify(res.config, null, 2);
      Modal.open({
        title: `Bot Configuration #${botId}`,
        bodyHtml: `
          <pre style="background:var(--bg-input);padding:14px;border-radius:var(--radius-md);font-family:var(--font-mono);font-size:0.75rem;color:#34d399;max-height:400px;overflow:auto;">${AccountDetailView.escapeHtml(jsonStr)}</pre>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" onclick="API.copyText(\`${jsonStr.replace(/`/g, '\\`')}\`, 'Config JSON')">Copy JSON</button>
          <button type="button" class="btn btn-primary" onclick="Modal.close()">Done</button>
        `
      });
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async deleteBot(botId, fromSettings = false) {
    if (!confirm('Are you sure you want to unregister and delete this bot?')) return;
    try {
      await API.delete(`/api/bots/${botId}`);
      Toasts.success('Bot deleted');
      if (fromSettings) {
        this.backToFleet();
      } else {
        this.loadBots();
      }
    } catch (err) {
      Toasts.error(err.message);
    }
  }
};

window.BotsView = BotsView;
