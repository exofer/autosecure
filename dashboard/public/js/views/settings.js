// Settings View Module — secured.cat
const SettingsView = {
  activeTab: 'appearance',

  accents: [
    { id: 'rose', name: 'Rose', swatch: '#F06BCB', desc: 'Vivid pink' },
    { id: 'mauve', name: 'Mauve', swatch: '#C88CE0', desc: 'Soft lavender-pink' },
    { id: 'ember', name: 'Ember', swatch: '#F26B4F', desc: 'Orange-red' },
    { id: 'green', name: 'Green', swatch: '#6EE7A8', desc: 'Pale green' },
    { id: 'lime', name: 'Lime', swatch: '#B8F04B', desc: 'Yellow-green' }
  ],

  backgrounds: [
    { id: 'horizon', name: 'Horizon', icon: 'horizon-sun', animated: true },
    { id: 'calm', name: 'Calm', icon: 'moon-calm', animated: false },
    { id: 'iridescence', name: 'Iridescence', icon: 'sparkles', animated: true },
    { id: 'dot-grid', name: 'Dot Grid', icon: 'overview', animated: true },
    { id: 'grainient', name: 'Grainient', icon: 'layers-grid', animated: true },
    { id: 'overworld', name: 'Overworld', icon: 'horizon-sun', animated: true },
    { id: 'end', name: 'End', icon: 'sparkles', animated: true }
  ],

  getAccent() {
    return localStorage.getItem('sc_accent') || 'rose';
  },

  getBackground() {
    return localStorage.getItem('sc_background') || 'horizon';
  },

  applyTheme(accent = this.getAccent(), background = this.getBackground()) {
    document.body.setAttribute('data-accent', accent);
    document.body.setAttribute('data-bg', background);
  },

  setAccent(id) {
    localStorage.setItem('sc_accent', id);
    this.applyTheme(id, this.getBackground());
    this.render();
  },

  setBackground(id) {
    localStorage.setItem('sc_background', id);
    this.applyTheme(this.getAccent(), id);
    this.render();
  },

  resetDefaults() {
    localStorage.setItem('sc_accent', 'rose');
    localStorage.setItem('sc_background', 'horizon');
    this.applyTheme('rose', 'horizon');
    this.render();
    if (typeof Toasts !== 'undefined') {
      Toasts.success('Appearance reset to Rose and Horizon.');
    }
  },

  setTab(tab) {
    this.activeTab = tab;
    this.render();
  },

  render() {
    const container = document.getElementById('view-content');
    if (!container) return;

    const currentAccent = this.getAccent();
    const currentBg = this.getBackground();

    container.innerHTML = `
      <div class="sc-page">
        <header class="sc-settings-header">
          <h1 class="sc-page-title">Settings</h1>
          <p class="sc-page-subtitle">Manage your account preferences.</p>

          <div class="sc-tabs" role="tablist" aria-label="Settings sections">
            <button type="button" class="sc-tab-btn ${this.activeTab === 'account' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'account'}" onclick="SettingsView.setTab('account')">Account</button>
            <button type="button" class="sc-tab-btn ${this.activeTab === 'sessions' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'sessions'}" onclick="SettingsView.setTab('sessions')">Sessions</button>
            <button type="button" class="sc-tab-btn ${this.activeTab === 'appearance' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'appearance'}" onclick="SettingsView.setTab('appearance')">Appearance</button>
          </div>
        </header>

        ${this.activeTab === 'appearance' ? this.renderAppearance(currentAccent, currentBg) : ''}
        ${this.activeTab === 'account' ? this.renderAccountPlaceholder() : ''}
        ${this.activeTab === 'sessions' ? this.renderSessionsPlaceholder() : ''}
      </div>
    `;
  },

  renderAppearance(currentAccent, currentBg) {
    return `
      <div class="sc-settings-stack">
        <!-- Accent Color Card -->
        <section class="sc-card sc-settings-card" aria-labelledby="sc-appearance-heading">
          <div class="sc-settings-card-head">
            <h2 id="sc-appearance-heading" class="sc-micro-label">APPEARANCE</h2>
            <p class="sc-settings-desc">Choose an accent color for the interface. Your selection applies across the dashboard and is remembered on this device.</p>
          </div>

          <div class="sc-preset-grid sc-accent-grid" role="radiogroup" aria-label="Accent color presets">
            ${this.accents.map((a) => {
              const selected = a.id === currentAccent;
              return `
                <button
                  type="button"
                  class="sc-preset-btn ${selected ? 'is-selected' : ''}"
                  role="radio"
                  aria-checked="${selected}"
                  onclick="SettingsView.setAccent('${a.id}')"
                >
                  <span class="sc-swatch" style="background:${a.swatch};" aria-hidden="true"></span>
                  <span class="sc-preset-label">${a.name}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Background Card -->
        <section class="sc-card sc-settings-card" aria-labelledby="sc-background-heading">
          <div class="sc-settings-card-head">
            <h2 id="sc-background-heading" class="sc-micro-label">BACKGROUND</h2>
            <p class="sc-settings-desc">Calm is static; the other background choices are animated and follow your selected accent theme.</p>
          </div>

          <div class="sc-preset-grid sc-bg-grid" role="radiogroup" aria-label="Background presets">
            ${this.backgrounds.map((bg) => {
              const selected = bg.id === currentBg;
              return `
                <button
                  type="button"
                  class="sc-preset-btn sc-bg-preset-btn ${selected ? 'is-selected' : ''}"
                  role="radio"
                  aria-checked="${selected}"
                  onclick="SettingsView.setBackground('${bg.id}')"
                >
                  <span class="sc-bg-preview sc-bg-preview--${bg.id}" aria-hidden="true"></span>
                  <svg class="sc-ic" width="16" height="16" data-icon-state="${selected ? 'active' : 'default'}" aria-hidden="true"><use href="/assets/icons/sprite.svg#${bg.icon}"/></svg>
                  <span class="sc-preset-label">${bg.name}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="sc-settings-footer">
            <p class="sc-helper-note">Overworld and End use optional 2K image assets and fall back to Calm if those images are unavailable.</p>
            <button type="button" class="sc-reset-btn" onclick="SettingsView.resetDefaults()">Reset to Default</button>
          </div>
        </section>
      </div>
    `;
  },

  renderAccountPlaceholder() {
    return `
      <section class="sc-card sc-settings-card" aria-label="Account summary">
        <div class="sc-settings-card-head">
          <h2 class="sc-micro-label">ACCOUNT</h2>
          <p class="sc-settings-desc">Visual preview profile. Account changes are disabled in this preview.</p>
        </div>
        <div class="sc-info-rows">
          <div class="sc-info-row">
            <span class="sc-info-key">Display name</span>
            <span class="sc-info-val">Aria</span>
          </div>
          <div class="sc-info-row">
            <span class="sc-info-key">Workspace</span>
            <span class="sc-info-val">secured.cat</span>
          </div>
          <div class="sc-info-row">
            <span class="sc-info-key">Plan</span>
            <span class="sc-info-val">Pro preview</span>
          </div>
        </div>
      </section>
    `;
  },

  renderSessionsPlaceholder() {
    return `
      <section class="sc-card sc-settings-card" aria-label="Active sessions">
        <div class="sc-settings-card-head">
          <h2 class="sc-micro-label">SESSIONS</h2>
          <p class="sc-settings-desc">Current browser session preview.</p>
        </div>
        <div class="sc-info-rows">
          <div class="sc-info-row">
            <span class="sc-info-key">Current device</span>
            <span class="sc-info-val">This browser · Active now</span>
          </div>
        </div>
      </section>
    `;
  }
};
