// Bot Fleet & Settings Control Center View Module (synced with Discord /bots)
const BotsView = {
  defaultDomain: '',
  selectedBotId: null,
  activeSettingsTab: 'general',
  botSettingsData: null,

  async render() {
    const container = document.getElementById('view-content');
    if (this.selectedBotId) {
      await this.renderBotSettings(this.selectedBotId);
      return;
    }

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg> Bot Fleet Manager</span>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary btn-sm" onclick="BotsView.openAddBotModal()">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg> Add New Bot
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
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:14px 18px;background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:var(--radius-md);">
          <div>
            <span style="color:var(--text-dim);font-size:0.8rem;">Allocated Bot Slots:</span>
            <span style="font-weight:700;font-size:1.1rem;margin-left:8px;color:${usedSlots >= maxSlots ? '#fbbf24' : '#34d399'};">
              ${usedSlots} / ${maxSlots} Slots Used
            </span>
          </div>
          <span class="badge-tag info">Click any bot row to open full settings</span>
        </div>
      `;

      if (!bots.length) {
        tableContainer.innerHTML = `
          <div style="text-align:center;padding:40px;color:var(--text-dim);">
            <svg class="sc-ic" width="48" height="48" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg>
            <h4>No bots currently registered</h4>
            <p style="font-size:0.85rem;margin-top:6px;">Add a Discord bot token to dispatch phishing or securing commands.</p>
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
                <th>Status / Activity</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${bots.map(b => `
                <tr style="cursor:pointer;" onclick="BotsView.openBotSettings(${b.id})">
                  <td>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                      <span class="badge-tag primary" style="font-size:0.8rem;">Bot #${b.botnumber || b.id}</span>
                      <span style="font-weight:600;color:var(--text-main);">${AccountDetailView.escapeHtml(b.lastsavedname || 'Unnamed Bot')}</span>
                    </div>
                  </td>
                  <td><code>${AccountDetailView.escapeHtml(b.prefix || 'cat')}</code></td>
                  <td>${AccountDetailView.escapeHtml(b.domain || this.defaultDomain || '—')}</td>
                  <td style="font-family:var(--font-mono);font-size:0.75rem;">${AccountDetailView.escapeHtml(b.server_id || 'Global')}</td>
                  <td>
                    <span style="font-size:0.8rem;color:var(--text-muted);">${AccountDetailView.escapeHtml(b.activity || 'Playing /help')}</span>
                  </td>
                  <td style="text-align:right;" onclick="event.stopPropagation();">
                    <div class="btn-group" style="justify-content:flex-end;">
                      <button class="btn btn-primary btn-sm" onclick="BotsView.openBotSettings(${b.id})" title="Open Bot Settings">
                        Settings
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="BotsView.restartBot(${b.id})" title="Restart Bot" aria-label="Restart Bot">
                        <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#refresh"/></svg>
                      </button>
                      <button class="btn btn-danger btn-sm" onclick="BotsView.deleteBot(${b.id})" title="Delete Bot" aria-label="Delete Bot">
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

  async openBotSettings(botId, tab = 'general') {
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

  async renderBotSettings(botId) {
    const container = document.getElementById('view-content');
    container.innerHTML = App.waveDots('Loading bot settings...', 'lg');
    try {
      const res = await API.get(`/api/bots/${botId}/settings`);
      this.botSettingsData = res.data;
      this.paintBotSettings();
    } catch (err) {
      container.innerHTML = `
        <div class="card"><div class="card-body">
          <button class="btn btn-secondary btn-sm" onclick="BotsView.backToFleet()">← Back to Bot Fleet</button>
          <div style="color:var(--danger);margin-top:16px;">${AccountDetailView.escapeHtml(err.message)}</div>
        </div></div>
      `;
    }
  },

  paintBotSettings() {
    const container = document.getElementById('view-content');
    const data = this.botSettingsData;
    if (!container || !data) return;
    const b = data.bot;
    const domains = data.availableDomains || [];
    const tab = this.activeSettingsTab;
    const esc = (v) => AccountDetailView.escapeHtml(v ?? '');

    const moduleToggles = [
      ['auto_secure', 'Auto Secure', 'Automatically run securing pipeline on hit'],
      ['changeprimary', 'Change Primary Alias', 'Swap Microsoft primary email alias'],
      ['change_ign', 'Change MC IGN', 'Automatically rename Minecraft username'],
      ['multiplayer', 'Enable Multiplayer', 'Ensure Xbox multiplayer privacy is allowed'],
      ['oauthapps', 'Remove OAuth Apps', 'Revoke third-party Microsoft OAuth apps'],
      ['removedevices', 'Remove Devices', 'Remove trusted Microsoft devices'],
      ['changegamertag', 'Change Gamertag', 'Randomize or update Xbox gamertag'],
      ['signout', 'Sign Out All', 'Invalidate all active Microsoft sessions'],
      ['autoquarantine', 'Auto Quarantine', 'Automatically quarantine secured MC accounts'],
      ['checkban', 'Check Hypixel Ban', 'Check Hypixel ban status during secure'],
      ['claiming', 'Allow Claiming', 'Allow sub-users to claim secured hits'],
      ['changedob', 'Change DOB', 'Update Microsoft account date of birth'],
      ['changename', 'Change MS Name', 'Update Microsoft account display name'],
      ['changepfp', 'Change MS PFP', 'Update Microsoft account profile picture'],
      ['changelanguage', 'Change Language', 'Set Microsoft account language'],
      ['secureifnomc', 'Secure Non-MC', 'Continue securing accounts without Minecraft'],
      ['addzyger', 'Add 2FA (Zyger)', 'Enroll TOTP authenticator secret key'],
      ['subscribemail', 'Subscribe Mail', 'Forward incoming emails to webmail center'],
      ['validateusername', 'Validate Username', 'Verify Minecraft IGN before phishing'],
      ['exploit', 'Exploit Removal', 'Clear Microsoft recovery exploits'],
      ['blacklistemails', 'Blacklist Emails', 'Auto-blacklist secured account emails']
    ];

    container.innerHTML = `
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:12px;">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="BotsView.backToFleet()">← Bot Fleet</button>
            <span class="card-title">Bot #${b.botnumber || b.id} — ${esc(b.lastsavedname || 'Control Center')}</span>
            <span class="badge-tag info">Synced with /bots</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="BotsView.restartBot(${b.id})">Restart Bot</button>
            <button class="btn btn-secondary btn-sm" onclick="BotsView.exportConfig(${b.id})">Export Config</button>
            <button class="btn btn-danger btn-sm" onclick="BotsView.deleteBot(${b.id}, true)">Delete Bot</button>
          </div>
        </div>

        <div class="tabs-header" style="margin-top:14px;flex-wrap:wrap;">
          <button class="tab-btn ${tab === 'general' ? 'active' : ''}" onclick="BotsView.switchSettingsTab('general')">Bot Identity</button>
          <button class="tab-btn ${tab === 'autosecure' ? 'active' : ''}" onclick="BotsView.switchSettingsTab('autosecure')">Autosecure &amp; Modules</button>
          <button class="tab-btn ${tab === 'phisher' ? 'active' : ''}" onclick="BotsView.switchSettingsTab('phisher')">Phisher &amp; Channels</button>
          <button class="tab-btn ${tab === 'blacklists' ? 'active' : ''}" onclick="BotsView.switchSettingsTab('blacklists')">Blacklists &amp; Claim</button>
        </div>

        <div class="card-body">
          <!-- TAB 1: BOT IDENTITY -->
          <div style="display:${tab === 'general' ? 'block' : 'none'};max-width:780px;">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;">
              <div class="form-group">
                <label class="form-label">Command Prefix</label>
                <input type="text" id="bot-set-prefix" class="form-input" value="${esc(b.prefix || 'cat')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Status / Activity</label>
                <input type="text" id="bot-set-activity" class="form-input" value="${esc(b.activity || '')}" placeholder="Playing /verify" />
              </div>
              <div class="form-group">
                <label class="form-label">Primary Server ID</label>
                <input type="text" id="bot-set-server" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.server_id || '')}" placeholder="Guild ID" />
              </div>
              <div class="form-group">
                <label class="form-label">Post-Secure Server ID</label>
                <input type="text" id="bot-set-postserver" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.postserver || '')}" placeholder="Optional Guild ID" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Replace Bot Token <span style="color:var(--text-dim);font-weight:400;">(Current: ${esc(b.token || 'None')} — leave blank to keep)</span></label>
              <input type="password" id="bot-set-token" class="form-input" style="font-family:var(--font-mono);" placeholder="Paste new Discord bot token only if replacing..." autocomplete="off" />
            </div>
            <button class="btn btn-primary" onclick="BotsView.saveGeneralSettings(${b.id})">Save &amp; Sync Bot Identity</button>
          </div>

          <!-- TAB 2: AUTOSECURE & MODULES -->
          <div style="display:${tab === 'autosecure' ? 'block' : 'none'};">
            <h4 style="margin-bottom:12px;">Securing Modules (Ported from /bots → Autosecure)</h4>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;margin-bottom:22px;">
              ${moduleToggles.map(([col, label, desc]) => `
                <label class="form-checkbox-label" style="padding:10px 12px;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-subtle);align-items:flex-start;">
                  <input type="checkbox" class="bot-mod-toggle" data-col="${col}" ${b[col] ? 'checked' : ''} style="margin-top:3px;" />
                  <span>
                    <strong style="display:block;font-size:0.84rem;">${label}</strong>
                    <span style="font-size:0.74rem;color:var(--text-dim);">${desc}</span>
                  </span>
                </label>
              `).join('')}
            </div>

            <h4 style="margin-bottom:12px;">Profile &amp; Post-Secure Configuration</h4>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-bottom:16px;">
              <div class="form-group">
                <label class="form-label">Email Domain</label>
                <select id="bot-set-domain" class="form-select">
                  ${[...new Set([b.domain, ...domains].filter(Boolean))].map(d => `<option value="${esc(d)}" ${b.domain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">After Secure Action</label>
                <input type="text" id="bot-set-aftersecure" class="form-input" value="${esc(b.aftersecure || 'nothing')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Hit Ping</label>
                <input type="text" id="bot-set-ping" class="form-input" value="${esc(b.ping || '@everyone')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Language</label>
                <input type="text" id="bot-set-language" class="form-input" value="${esc(b.language || '')}" placeholder="en-US" />
              </div>
              <div class="form-group">
                <label class="form-label">Custom Name</label>
                <input type="text" id="bot-set-name" class="form-input" value="${esc(b.name || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Custom DOB</label>
                <input type="text" id="bot-set-dob" class="form-input" value="${esc(b.dob || '')}" placeholder="YYYY-MM-DD" />
              </div>
              <div class="form-group">
                <label class="form-label">Custom PFP URL</label>
                <input type="text" id="bot-set-pfp" class="form-input" value="${esc(b.pfp || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Webhook URL</label>
                <input type="text" id="bot-set-webhook" class="form-input" value="${esc(b.webhook || '')}" />
              </div>
            </div>
            <button class="btn btn-primary" onclick="BotsView.saveAutosecureSettings(${b.id})">Save &amp; Sync Autosecure Modules</button>
          </div>

          <!-- TAB 3: PHISHER & CHANNELS -->
          <div style="display:${tab === 'phisher' ? 'block' : 'none'};max-width:820px;">
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;">
              <div class="form-group">
                <label class="form-label">Verification Mode</label>
                <select id="bot-set-vertype" class="form-select">
                  <option value="0" ${Number(b.verification_type) === 0 ? 'selected' : ''}>0 — Standard (Email / OTP)</option>
                  <option value="1" ${Number(b.verification_type) === 1 ? 'selected' : ''}>1 — OAuth Link</option>
                  <option value="2" ${Number(b.verification_type) === 2 ? 'selected' : ''}>2 — Split Verification</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">OAuth Link</label>
                <input type="text" id="bot-set-oauth" class="form-input" value="${esc(b.oauth_link || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Logs Channel ID</label>
                <input type="text" id="bot-set-logs-ch" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.logs_channel || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Notification Channel ID</label>
                <input type="text" id="bot-set-notif-ch" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.notification_channel || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Hits Channel ID</label>
                <input type="text" id="bot-set-hits-ch" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.hits_channel || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">Users Channel ID</label>
                <input type="text" id="bot-set-users-ch" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.users_channel || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">High Value Channel ID</label>
                <input type="text" id="bot-set-hv-ch" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.high_value_channel || '')}" />
              </div>
              <div class="form-group">
                <label class="form-label">High Value Threshold (Coins)</label>
                <input type="number" id="bot-set-hv-thresh" class="form-input" value="${Number(b.high_value_threshold ?? 500000000)}" />
              </div>
              <div class="form-group">
                <label class="form-label">Claim Role ID</label>
                <input type="text" id="bot-set-claim-role" class="form-input" style="font-family:var(--font-mono);" value="${esc(b.claim_role || '')}" placeholder="Discord Role ID for /claim" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Verify Message</label>
              <textarea id="bot-set-verifymsg" class="form-textarea" style="height:80px;">${esc(b.verifymsg || '')}</textarea>
            </div>
            <button class="btn btn-primary" onclick="BotsView.savePhisherSettings(${b.id})">Save &amp; Sync Phisher Config</button>
          </div>

          <!-- TAB 4: BLACKLISTS, CLAIM & DESIGNER LINKS -->
          <div style="display:${tab === 'blacklists' ? 'block' : 'none'};">
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;">
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('builder',{tab:'embeds'})">Edit Embeds</button>
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('builder',{tab:'buttons'})">Edit Buttons</button>
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('builder',{tab:'modals'})">Edit Modals</button>
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('builder',{tab:'presets'})">Edit Presets</button>
              <button class="btn btn-secondary btn-sm" onclick="App.navigate('builder',{tab:'subusers'})">Manage Claim / Sub-Users (${data.claimUsers.length})</button>
            </div>

            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;">
              <div style="padding:16px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-subtle);">
                <h4 style="margin-bottom:10px;">Blacklisted Users (${data.blacklistedUsers.length})</h4>
                <div style="display:flex;gap:8px;margin-bottom:12px;">
                  <input type="text" id="bl-user-input" class="form-input" placeholder="Discord User ID" style="font-family:var(--font-mono);" />
                  <button class="btn btn-primary btn-sm" onclick="BotsView.addBlacklistedUser(${b.id})">Add</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
                  ${data.blacklistedUsers.length ? data.blacklistedUsers.map(u => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:8px;background:var(--bg-subtle);">
                      <code style="font-size:0.8rem;">${esc(u.user_id)}</code>
                      <button class="btn btn-danger btn-sm" onclick="BotsView.removeBlacklistedUser(${b.id}, '${esc(u.user_id)}')">Remove</button>
                    </div>
                  `).join('') : '<span style="font-size:0.8rem;color:var(--text-dim);">No blacklisted users.</span>'}
                </div>
              </div>

              <div style="padding:16px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-subtle);">
                <h4 style="margin-bottom:10px;">Blacklisted Emails (${data.blacklistedEmails.length})</h4>
                <div style="display:flex;gap:8px;margin-bottom:12px;">
                  <input type="email" id="bl-email-input" class="form-input" placeholder="email@example.com" />
                  <button class="btn btn-primary btn-sm" onclick="BotsView.addBlacklistedEmail(${b.id})">Add</button>
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;">
                  ${data.blacklistedEmails.length ? data.blacklistedEmails.map(e => `
                    <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-radius:8px;background:var(--bg-subtle);">
                      <code style="font-size:0.8rem;">${esc(e.email)}</code>
                      <button class="btn btn-danger btn-sm" onclick="BotsView.removeBlacklistedEmail(${b.id}, '${esc(e.email)}')">Remove</button>
                    </div>
                  `).join('') : '<span style="font-size:0.8rem;color:var(--text-dim);">No blacklisted emails.</span>'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  async saveGeneralSettings(botId) {
    try {
      const payload = {
        prefix: document.getElementById('bot-set-prefix')?.value.trim() || 'cat',
        activity: document.getElementById('bot-set-activity')?.value.trim() || '',
        server_id: document.getElementById('bot-set-server')?.value.trim() || '',
        postserver: document.getElementById('bot-set-postserver')?.value.trim() || ''
      };
      const newToken = document.getElementById('bot-set-token')?.value.trim();
      if (newToken) payload.token = newToken;

      const res = await API.put(`/api/bots/${botId}/settings`, payload);
      Toasts.success(res.message || 'Bot identity saved & synced');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async saveAutosecureSettings(botId) {
    try {
      const payload = {
        domain: document.getElementById('bot-set-domain')?.value || '',
        aftersecure: document.getElementById('bot-set-aftersecure')?.value.trim() || 'nothing',
        ping: document.getElementById('bot-set-ping')?.value.trim() || '@everyone',
        language: document.getElementById('bot-set-language')?.value.trim() || '',
        name: document.getElementById('bot-set-name')?.value.trim() || '',
        dob: document.getElementById('bot-set-dob')?.value.trim() || '',
        pfp: document.getElementById('bot-set-pfp')?.value.trim() || '',
        webhook: document.getElementById('bot-set-webhook')?.value.trim() || ''
      };
      document.querySelectorAll('.bot-mod-toggle').forEach(cb => {
        payload[cb.getAttribute('data-col')] = cb.checked ? 1 : 0;
      });
      const res = await API.put(`/api/bots/${botId}/settings`, payload);
      Toasts.success(res.message || 'Autosecure modules saved & synced');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async savePhisherSettings(botId) {
    try {
      const payload = {
        verification_type: Number(document.getElementById('bot-set-vertype')?.value || 0),
        oauth_link: document.getElementById('bot-set-oauth')?.value.trim() || '',
        logs_channel: document.getElementById('bot-set-logs-ch')?.value.trim() || '',
        notification_channel: document.getElementById('bot-set-notif-ch')?.value.trim() || '',
        hits_channel: document.getElementById('bot-set-hits-ch')?.value.trim() || '',
        users_channel: document.getElementById('bot-set-users-ch')?.value.trim() || '',
        high_value_channel: document.getElementById('bot-set-hv-ch')?.value.trim() || '',
        high_value_threshold: Number(document.getElementById('bot-set-hv-thresh')?.value || 500000000),
        claim_role: document.getElementById('bot-set-claim-role')?.value.trim() || '',
        verifymsg: document.getElementById('bot-set-verifymsg')?.value || ''
      };
      const res = await API.put(`/api/bots/${botId}/settings`, payload);
      Toasts.success(res.message || 'Phisher & channels saved & synced');
      await this.renderBotSettings(botId);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async addBlacklistedUser(botId) {
    const userId = document.getElementById('bl-user-input')?.value.trim();
    if (!userId) return Toasts.warning('Enter a Discord User ID');
    try {
      await API.post(`/api/bots/${botId}/blacklist/users`, { userId });
      Toasts.success('User blacklisted');
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async removeBlacklistedUser(botId, userId) {
    try {
      await API.delete(`/api/bots/${botId}/blacklist/users/${encodeURIComponent(userId)}`);
      Toasts.success('User removed from blacklist');
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async addBlacklistedEmail(botId) {
    const email = document.getElementById('bl-email-input')?.value.trim();
    if (!email) return Toasts.warning('Enter an email address');
    try {
      await API.post(`/api/bots/${botId}/blacklist/emails`, { email });
      Toasts.success('Email blacklisted');
      await this.renderBotSettings(botId);
    } catch (err) { Toasts.error(err.message); }
  },

  async removeBlacklistedEmail(botId, email) {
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
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-group">
            <label class="form-label" for="bot-add-prefix">Command Prefix</label>
            <input type="text" id="bot-add-prefix" class="form-input" value="cat" />
          </div>
          <div class="form-group">
            <label class="form-label" for="bot-add-domain">Domain</label>
            <input type="text" id="bot-add-domain" class="form-input" value="${this.defaultDomain || ''}" placeholder="${this.defaultDomain || 'example.com'}" />
          </div>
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
    const domain = document.getElementById('bot-add-domain')?.value.trim() || this.defaultDomain || '';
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
          <pre style="background:var(--bg-input);padding:14px;border-radius:var(--radius-md);font-family:var(--font-mono);font-size:0.75rem;color:#34d399;max-height:400px;overflow:auto;">${jsonStr}</pre>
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
