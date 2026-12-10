// Bot Fleet & Control Deck View Module (Screenshot-Matched Redesign)
const BotsView = {
  defaultDomain: '',
  selectedBotId: null,
  activeSettingsTab: 'bot',
  botSettingsData: null,
  _openAccordions: new Set(['presence', 'webhook', 'owner', 'security', 'profile', 'minecraft', 'aliases', 'verify_flow', 'verify_channels', 'claims_cfg', 'roles_cfg', 'blacklist', 'modal_user', 'modal_email', 'embed_panel', 'embed_fields']),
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
    this.render();
  },

  switchSettingsTab(tab) {
    this.activeSettingsTab = tab;
    this.paintBotSettings();
  },

  toggleAccordion(key) {
    if (this._openAccordions.has(key)) this._openAccordions.delete(key);
    else this._openAccordions.add(key);
    const card = document.querySelector(`[data-acc-key="${key}"]`);
    if (card) card.classList.toggle('is-open', this._openAccordions.has(key));
  },

  async renderBotSettings(botId) {
    const container = document.getElementById('view-content');
    container.innerHTML = App.waveDots(`Loading Bot #${botId} control deck...`, 'lg');

    try {
      const [settingsRes, embedsRes, buttonsRes, modalsRes, presetsRes, subusersRes] = await Promise.all([
        API.get(`/api/bots/${botId}/settings`),
        API.get('/api/builder/embeds').catch(() => ({ data: {} })),
        API.get('/api/builder/buttons').catch(() => ({ data: {} })),
        API.get('/api/builder/modals').catch(() => ({ data: {} })),
        API.get('/api/builder/presets').catch(() => ({ data: [] })),
        API.get('/api/builder/subusers').catch(() => ({ data: [] }))
      ]);

      this.botSettingsData = settingsRes.data;
      this._embedsCache = embedsRes.data || {};
      this._buttonsCache = buttonsRes.data || {};
      this._modalsCache = modalsRes.data || {};
      this._presetsCache = Array.isArray(presetsRes.data) ? presetsRes.data : [];
      this._subusersCache = Array.isArray(subusersRes.data) ? subusersRes.data : [];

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

  _inputRow(id, label, desc, value, placeholder = '', type = 'text') {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    return `
      <div class="sc-setting-row sc-setting-row--col">
        <div class="sc-setting-info">
          <div class="sc-setting-label">${label}</div>
          <div class="sc-setting-desc">${desc}</div>
        </div>
        <input type="${type}" id="${id}" class="form-input" value="${esc(value)}" placeholder="${esc(placeholder)}" />
      </div>
    `;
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
          <div>
            <div class="sc-bot-title">${bName}</div>
            <div class="sc-bot-badges">
              <span class="sc-status-pill-inline">Bot #${bot.botnumber || botId} active</span>
              <span class="badge-tag">${esc(bot.domain || this.defaultDomain || 'Default domain')}</span>
              <span class="badge-tag">Prefix: ${esc(bot.prefix || 'cat')}</span>
            </div>
          </div>
        </div>

        <!-- Action Toolbar Pill Rail -->
        <div class="sc-pill-rail">
          <button type="button" class="sc-rail-btn" onclick="BotsView.restartBot(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#refresh"/></svg> Restart
          </button>
          <button type="button" class="sc-rail-btn is-primary" onclick="BotsView.copyInviteLink()">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg> Invite to server
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.openChangeTokenModal(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg> Change token
          </button>
          <button type="button" class="sc-rail-btn" onclick="BotsView.exportConfig(${botId})">
            <svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#download"/></svg> Export config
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
  },

  renderActiveTab(bot, blacklistedUsers, blacklistedEmails, availableDomains) {
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const botId = bot.id;

    switch (this.activeSettingsTab) {
      case 'bot':
        return `
          <div class="sc-acc-stack">
            ${this._acc('presence', 'Bot presence & identity', esc(bot.activity || 'Playing /verify'), `
              ${this._inputRow('bot-cfg-activity', 'Activity status', 'Displayed in the bot Discord profile (e.g. Playing /verify, Watching secured.cat)', bot.activity || '', 'Playing /verify')}
              ${this._inputRow('bot-cfg-prefix', 'Command prefix', 'Legacy text prefix for commands', bot.prefix || 'cat', 'cat')}
            `)}
            ${this._acc('webhook', 'Webhook', bot.webhook ? 'Webhook configured' : 'Not sending anywhere', `
              ${this._inputRow('bot-cfg-webhook', 'Webhook URL', 'POST request dispatched after each completed secure', bot.webhook || '', 'https://your-webhook-url.com/endpoint')}
            `)}
            ${this._acc('owner', 'Ownership & token', bot.hasToken ? `Token ${esc(bot.token)}` : 'No token set', `
              ${this._inputRow('bot-cfg-token', 'Rotate bot token (optional)', 'Leave blank to keep the active token. Changing restarts the bot.', '', 'MTAxOTk…', 'password')}
            `)}
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'bot')">Save bot settings</button>
            </div>
          </div>
        `;

      case 'server':
        return `
          <div class="sc-acc-stack">
            ${this._acc('presence', 'Primary server & OAuth', bot.server_id ? `Guild ${esc(bot.server_id)}` : 'Global scope', `
              ${this._inputRow('bot-cfg-server', 'Primary Server ID', 'Discord Guild ID where slash commands and auto-setup operate', bot.server_id || '', 'Guild ID')}
              ${this._inputRow('bot-cfg-oauth', 'OAuth invite / fallback link', 'Custom Discord invite or OAuth2 link', bot.oauth_link || '', 'https://discord.com/oauth2/...')}
              <div class="sc-setting-row">
                <div class="sc-setting-info">
                  <div class="sc-setting-label">Invite bot to server</div>
                  <div class="sc-setting-desc">Copy or open the Discord OAuth2 invite link for this bot.</div>
                </div>
                <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.copyInviteLink()">Copy invite URL</button>
              </div>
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
              ${this._toggleRow('bot-cfg-quarantine', 'Auto-quarantine', 'Quarantine accounts automatically after securing', bot.autoquarantine === 1)}
              ${this._toggleRow('bot-cfg-subscribemail', 'Subscribe mail', 'Read inbox and register notifications during secure', bot.subscribemail === 1)}
            `)}

            ${this._acc('profile', 'Profile', `${bot.changename ? 'Name on' : 'Name off'} · ${bot.changelanguage ? 'language on' : 'language off'}`, `
              ${this._toggleRow('bot-cfg-changename', 'Change name', 'Randomize or update account display name', bot.changename === 1)}
              ${this._toggleRow('bot-cfg-changedob', 'Change date of birth', 'Update account date of birth', bot.changedob === 1)}
              ${this._toggleRow('bot-cfg-changepfp', 'Change profile picture', 'Update Microsoft avatar image', bot.changepfp === 1)}
              ${this._toggleRow('bot-cfg-changelanguage', 'Change language', 'Update account language preference', bot.changelanguage === 1)}
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;padding-top:4px;">
                ${this._inputRow('bot-cfg-name', 'Custom name', 'Blank uses random', bot.name || '', 'Random')}
                ${this._inputRow('bot-cfg-dob', 'Custom DOB', 'YYYY-MM-DD or blank for random', bot.dob || '', '1999-05-14')}
                ${this._inputRow('bot-cfg-language', 'Language / Region', 'e.g. en-US', bot.language || '', 'en-US')}
                ${this._inputRow('bot-cfg-pfp', 'Custom avatar URL', 'Direct image URL', bot.pfp || '', 'https://example.com/avatar.png')}
              </div>
            `)}

            ${this._acc('minecraft', 'Minecraft & Xbox', `${bot.change_ign ? 'IGN change on' : 'IGN unchanged'} · ${bot.changegamertag ? 'Gamertag on' : 'Gamertag off'}`, `
              ${this._toggleRow('bot-cfg-changeign', 'Change IGN', 'Change Minecraft username after securing', bot.change_ign === 1)}
              ${this._toggleRow('bot-cfg-secureifnomc', 'Secure without Minecraft', 'Secure accounts even if Minecraft is not owned', bot.secureifnomc === 1)}
              ${this._toggleRow('bot-cfg-checkban', 'Hypixel ban check', 'Check Hypixel ban status after securing', bot.checkban === 1)}
              ${this._toggleRow('bot-cfg-gamertag', 'Change Xbox Gamertag', 'Randomize or update Xbox Gamertag', bot.changegamertag === 1)}
              ${this._toggleRow('bot-cfg-multiplayer', 'Disable Xbox multiplayer', 'Disable multiplayer permissions on Xbox', bot.multiplayer === 1)}
            `)}

            ${this._acc('aliases', 'Email & Aliases', `Domain: ${esc(bot.domain || this.defaultDomain || 'default')}`, `
              ${this._toggleRow('bot-cfg-changeprimary', 'Swap primary alias', 'Add and switch primary security email alias', bot.changeprimary !== 0)}
              <div class="sc-setting-row sc-setting-row--col">
                <div class="sc-setting-info">
                  <div class="sc-setting-label">Security email domain</div>
                  <div class="sc-setting-desc">Domain used when generating security email aliases</div>
                </div>
                <select id="bot-cfg-domain" class="form-select">
                  ${(availableDomains.length ? availableDomains : [this.defaultDomain || '']).filter(Boolean).map(d => `
                    <option value="${esc(d)}" ${(bot.domain || this.defaultDomain) === d ? 'selected' : ''}>${esc(d)}</option>
                  `).join('')}
                </select>
              </div>
              ${this._inputRow('bot-cfg-aftersecure', 'Post-secure action', 'Optional script or note executed after secure', bot.aftersecure || '', 'Optional')}
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'autosecure')">Save AutoSecure settings</button>
            </div>
          </div>
        `;

      case 'verification':
        return `
          <div class="sc-acc-stack">
            ${this._acc('verify_flow', 'Verification flow', 'Mode & claiming access', `
              ${this._toggleRow('bot-cfg-claiming', 'Claims enabled', 'Allow authorized users to claim verified accounts', bot.claiming !== 0)}
              ${this._toggleRow('bot-cfg-validateuser', 'Validate username', 'Require valid Minecraft username during verification', bot.validateusername !== 0)}
              <div class="sc-setting-row sc-setting-row--col">
                <div class="sc-setting-info">
                  <div class="sc-setting-label">Verification mode</div>
                  <div class="sc-setting-desc">Choose between sequential Username -> Email -> OTP or Email-only</div>
                </div>
                <select id="bot-cfg-vtype" class="form-select">
                  <option value="0" ${Number(bot.verification_type) === 0 ? 'selected' : ''}>0 — Username + Email + OTP</option>
                  <option value="1" ${Number(bot.verification_type) === 1 ? 'selected' : ''}>1 — Email + OTP Only</option>
                </select>
              </div>
              ${this._inputRow('bot-cfg-verifymsg', 'Verification embed message', 'Optional override body for the verification message', bot.verifymsg || '', 'Click Verify below to link your Minecraft account')}
            `)}

            ${this._acc('verify_channels', 'Channels (Verification, Logging & Claims)', 'Channel IDs for live bot routing', `
              ${this._inputRow('bot-cfg-notifch', 'Verify / Notification channel ID', 'Where verification embeds and hit images are routed', bot.notification_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-logsch', 'Logs channel ID', 'Full verification logs', bot.logs_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-hitsch', 'Hits channel ID', 'Successful secured account hits', bot.hits_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-usersch', 'Users / Claims channel ID', 'Claimable verified accounts', bot.users_channel || '', 'Channel ID')}
              ${this._inputRow('bot-cfg-hvch', 'High-value channel ID', 'Accounts above threshold are posted here', bot.high_value_channel || '', 'Channel ID')}
            `)}

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn btn-primary" onclick="BotsView.saveSettings(${botId}, 'verification')">Save verification settings</button>
            </div>
          </div>
        `;

      case 'roles':
        return `
          <div class="sc-acc-stack">
            ${this._acc('roles_cfg', 'Verification & claim roles', bot.claim_role ? `Claim role ${esc(bot.claim_role)}` : 'Default permissions', `
              ${this._inputRow('bot-cfg-claimrole', 'Claim role ID', 'Discord Role ID required to claim secured accounts', bot.claim_role || '', 'Role ID')}
              ${this._inputRow('bot-cfg-ping', 'Claim ping', 'Mention string sent when a claimable hit arrives (e.g. @everyone or <@&roleId>)', bot.ping || '', '@everyone')}
              ${this._inputRow('bot-cfg-hvthresh', 'High-value threshold ($USD)', 'Accounts valued at or above this amount route to the high-value channel', bot.high_value_threshold ?? 0, '50', 'number')}
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.saveSettings(${botId}, 'roles')">Save role settings</button>
              </div>
            `)}

            ${this._acc('blacklist', 'Blacklist', `${blacklistedEmails.length} emails · ${blacklistedUsers.length} users`, `
              <div class="sc-toggle-row" style="margin-bottom:8px;">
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
        return this.renderInteractionsTab();

      case 'embeds':
        return this.renderEmbedsTab();

      default:
        return '';
    }
  },

  renderTemplatesTab(bot) {
    const templates = [
      {
        id: 'bare_logs',
        name: 'Bare Logs',
        desc: 'Private logs, hits, and claims only. No verify message. Use when community lives on another server.',
        roles: ['Admin', 'Staff', 'Claimer (hidden)'],
        channels: ['logs', 'logs-censored', 'hits', 'claims', 'claim-attempts', 'high-value']
      },
      {
        id: 'bare_server',
        name: 'Bare Server',
        desc: 'Community chat, voice, rules, giveaways, and a verify embed. No private log channels.',
        roles: ['Admin', 'Staff', 'Verified'],
        channels: ['verify', 'rules', 'announcements', 'general', 'party-up', 'giveaways']
      },
      {
        id: 'logs_server',
        name: 'Logs + Server',
        desc: 'Full community channels plus private logs. @everyone only sees verify until verified.',
        roles: ['Admin', 'Staff', 'Verified', 'Claimer (hidden)'],
        channels: ['verify', 'rules', 'general', 'logs', 'logs-censored', 'hits', 'claims']
      },
      {
        id: 'verify_desk',
        name: 'Verify Desk',
        desc: 'Verify embed plus private logs, hits, and claims. No community chat.',
        roles: ['Admin', 'Staff', 'Claimer (hidden)'],
        channels: ['verify', 'logs', 'logs-censored', 'hits', 'claims']
      }
    ];
    const activeTpl = templates.find(t => t.id === this._templateId) || templates[0];
    const games = [
      { id: 'bedwars', label: 'Bedwars' },
      { id: 'skyblock', label: 'Skyblock' },
      { id: 'donutsmp', label: 'DonutSMP' }
    ];

    return `
      <div class="sc-acc-stack">
        <div class="sc-choice-grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));">
          ${templates.map(t => `
            <button type="button" class="sc-choice-btn ${this._templateId === t.id ? 'is-selected' : ''}" onclick="BotsView._templateId='${t.id}';BotsView.paintBotSettings()">
              <div class="sc-choice-name">${t.name}</div>
              <div style="font-size:0.75rem;color:var(--text-muted);line-height:1.45;">${t.desc}</div>
            </button>
          `).join('')}
        </div>

        <div class="sc-pill-group">
          ${games.map(g => `
            <button type="button" class="sc-pill-opt ${this._templateGame === g.id ? 'is-selected' : ''}" onclick="BotsView._templateGame='${g.id}';BotsView.paintBotSettings()">${g.label}</button>
          `).join('')}
        </div>

        <div class="sc-card sc-detail-section">
          <span class="sc-micro-label">TEMPLATE PREVIEW // ${activeTpl.name.toUpperCase()} · ${this._templateGame.toUpperCase()}</span>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:12px;">
            <div>
              <div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;">Roles to provision</div>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:4px;font-size:0.82rem;">
                ${activeTpl.roles.map(r => `<li>&bull; ${r}</li>`).join('')}
              </ul>
            </div>
            <div>
              <div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;">Channels to wire</div>
              <ul style="list-style:none;display:flex;flex-direction:column;gap:4px;font-size:0.82rem;font-family:var(--font-mono);">
                ${activeTpl.channels.map(c => `<li># ${c}</li>`).join('')}
              </ul>
            </div>
          </div>
          <p class="sc-helper-note" style="margin-top:12px;">
            Run <code>/autosetup</code> inside your Discord server (ID: <code>${AccountDetailView.escapeHtml(bot.server_id || 'not set')}</code>) to create these channels and roles automatically.
          </p>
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
                    <div class="sc-info-val">${AccountDetailView.escapeHtml(pr.name || pr.id)}</div>
                    <div style="font-size:0.74rem;color:var(--text-dim);">${AccountDetailView.escapeHtml(pr.embed?.title || '')}</div>
                  </div>
                  <button type="button" class="btn btn-danger btn-sm" onclick="BotsView.deletePreset('${AccountDetailView.escapeHtml(pr.id || pr.name)}')">Delete</button>
                </div>
              `).join('')}
            </div>
          ` : '<p class="sc-helper-note">No presets saved yet.</p>'}
        `)}
      </div>
    `;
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
      const res = await API.get('/api/builder/presets').catch(() => ({ data: [] }));
      this._presetsCache = Array.isArray(res.data) ? res.data : [];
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
      this._subusersCache = Array.isArray(res.data) ? res.data : [];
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
      this._subusersCache = Array.isArray(res.data) ? res.data : [];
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

  renderInteractionsTab() {
    const buttonDefs = [
      { type: 'tfa', name: '2FA', defLabel: '2FA', defEmoji: '🔑', defStyle: 2 },
      { type: 'extra_info', name: 'Extra Info', defLabel: 'Extra Info', defEmoji: 'ℹ️', defStyle: 1 },
      { type: 'mc_info', name: 'MC Info', defLabel: 'MC Info', defEmoji: '🎮', defStyle: 1 },
      { type: 'copy', name: 'Copy', defLabel: 'Copy', defEmoji: '✅', defStyle: 3 },
      { type: 'mail', name: 'Mail', defLabel: 'Mail', defEmoji: '📧', defStyle: 1 },
      { type: 'logs', name: 'Logs', defLabel: 'Logs', defEmoji: '📄', defStyle: 2 }
    ];
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');

    return `
      <div class="sc-acc-stack">
        ${buttonDefs.map(b => {
          const cur = this._buttonsCache[b.type] || {};
          const styleVal = cur.style ?? b.defStyle;
          return `
            <div class="sc-card sc-detail-section">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                <span class="badge-tag primary">${b.name}</span>
                <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--text-dim);">ID: ${b.type}</span>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;align-items:end;">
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
                <button type="button" class="btn btn-primary btn-sm" onclick="BotsView.saveButton('${b.type}')">Save button</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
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

  renderEmbedsTab() {
    const groups = [
      { title: 'Success', items: [{ id: 'main', label: 'Secure Success' }, { id: 'verified', label: 'Verification Success' }, { id: 'claims', label: 'Claims Embed' }] },
      { title: 'Verification', items: [{ id: 'verify', label: 'Verification' }, { id: 'otp', label: 'Verification OTP' }, { id: 'auth', label: 'Auth App' }, { id: 'last4', label: 'Phone Last 4' }] },
      { title: 'Status', items: [{ id: 'processing', label: 'Processing' }, { id: 'welcome', label: 'Welcome' }] },
      { title: 'Errors', items: [{ id: 'error', label: 'General Error' }, { id: 'invalid_otp', label: 'Invalid OTP' }, { id: 'no_mc', label: 'No Minecraft' }] }
    ];
    const placeholders = ['%USERNAME%', '%EMAIL%', '%SECURITY_EMAIL%', '%SECRET_KEY%', '%PASSWORD%', '%RECOVERY_CODE%', '%METHOD%', '%CAPES%', '%HYPIXEL_RANK%', '%HYPIXEL_LEVEL%', '%HYPIXEL_NETWORTH%', '%VALUE%', '%BOT_NAME%', '%TIME_TAKEN%'];
    const cur = this._embedsCache[this._selectedEmbedType] || {};
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');
    const colorHex = cur.color ? `#${String(cur.color).replace(/^#/, '')}` : '#df6fc0';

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
            ${this._inputRow('emb-title', 'Title', 'Supports placeholders like %TIME_TAKEN%', cur.title || 'Secured · %TIME_TAKEN%s', 'Embed title')}
            <div class="sc-setting-row sc-setting-row--col">
              <div class="sc-setting-info">
                <div class="sc-setting-label">Description</div>
                <div class="sc-setting-desc">Supports Discord markdown and placeholders</div>
              </div>
              <textarea id="emb-desc" class="form-textarea" rows="4" oninput="BotsView.updateEmbedPreview()">${esc(cur.description || '')}</textarea>
            </div>
            ${this._inputRow('emb-footer', 'Footer text', 'Shown at the bottom of the embed', cur.footer?.text || '%BOT_NAME%', '%BOT_NAME%')}
          `)}

          ${this._acc('embed_fields', 'Available placeholders', 'Click any chip to copy', `
            <div class="sc-placeholder-chips">
              ${placeholders.map(ph => `
                <button type="button" class="sc-ph-chip" onclick="API.copyText('${ph}', 'Placeholder')">${ph}</button>
              `).join('')}
            </div>
          `)}

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn btn-secondary" onclick="BotsView.resetEmbed()">Reset default</button>
            <button type="button" class="btn btn-primary" onclick="BotsView.saveEmbed()">Save template</button>
          </div>
        </div>

        <aside class="sc-discord-preview" aria-label="Live Discord preview">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
            <span class="sc-micro-label">LIVE PREVIEW</span>
          </div>
          <div class="sc-discord-embed" id="sc-live-embed-box" style="border-left-color:${esc(colorHex)};">
            <div id="sc-prev-title" style="font-weight:700;color:#ffffff;">${esc(cur.title || 'Secured · 12.4s')}</div>
            <div id="sc-prev-desc" style="color:#dbdee1;white-space:pre-wrap;">${esc(cur.description || 'Account secured for %USERNAME%')}</div>
            <div id="sc-prev-footer" style="font-size:0.72rem;color:#949ba4;margin-top:4px;">${esc(cur.footer?.text || 'secured.cat')}</div>
          </div>
        </aside>
      </div>
    `;
  },

  updateEmbedPreview() {
    const color = document.getElementById('emb-color')?.value || '#df6fc0';
    const title = document.getElementById('emb-title')?.value || '';
    const desc = document.getElementById('emb-desc')?.value || '';
    const footer = document.getElementById('emb-footer')?.value || '';
    const box = document.getElementById('sc-live-embed-box');
    if (box) box.style.borderLeftColor = color;
    const tEl = document.getElementById('sc-prev-title');
    if (tEl) tEl.textContent = title || 'Untitled';
    const dEl = document.getElementById('sc-prev-desc');
    if (dEl) dEl.textContent = desc || '';
    const fEl = document.getElementById('sc-prev-footer');
    if (fEl) fEl.textContent = footer || '';
  },

  async saveEmbed() {
    const type = this._selectedEmbedType;
    const color = (document.getElementById('emb-color')?.value || '#df6fc0').replace(/^#/, '');
    const title = document.getElementById('emb-title')?.value || '';
    const description = document.getElementById('emb-desc')?.value || '';
    const footerText = document.getElementById('emb-footer')?.value || '';
    const existing = this._embedsCache[type] || {};
    const payload = { ...existing, color, title, description, footer: { ...(existing.footer || {}), text: footerText } };

    try {
      await API.post('/api/builder/embeds', { type, embed: payload });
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
    Toasts.info('Set an OAuth invite link in the Server tab or copy your bot Client ID from Discord Developer Portal.');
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
    } else if (section === 'server') {
      payload.server_id = val('bot-cfg-server') || '';
      payload.oauth_link = val('bot-cfg-oauth') || '';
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
      payload.name = val('bot-cfg-name') || '';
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
    } else if (section === 'roles') {
      payload.claim_role = val('bot-cfg-claimrole') || '';
      payload.ping = val('bot-cfg-ping') || '';
      payload.high_value_threshold = parseInt(val('bot-cfg-hvthresh') || '0', 10) || 0;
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
