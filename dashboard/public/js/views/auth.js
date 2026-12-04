// Authentication Gate View (Login, Register & Discord OAuth2) — secured.cat
const AuthView = {
  mode: 'login',
  oauthInfo: null,

  setMode(mode) {
    this.mode = mode;
    this.render();
  },

  getHashError() {
    const hash = window.location.hash || '';
    const idx = hash.indexOf('oauth_error=');
    if (idx === -1) return '';
    const code = decodeURIComponent(hash.slice(idx + 'oauth_error='.length).split('&')[0]);
    const map = {
      not_configured: 'Discord OAuth2 is not configured yet. Add discordClientSecret to config.json.',
      invalid_state: 'Discord sign-in state expired. Please try again.',
      token_exchange_failed: 'Discord OAuth2 token exchange failed. Check your discordClientSecret and redirect URI.',
      profile_fetch_failed: 'Could not read your Discord profile.',
      callback_failed: 'Discord sign-in failed. Please try again.'
    };
    return map[code] || `Discord sign-in error: ${code}`;
  },

  async loadProviders() {
    if (this.oauthInfo) return this.oauthInfo;
    try {
      const res = await fetch('/api/auth/providers');
      const json = await res.json();
      if (json.success) {
        this.oauthInfo = json.data;
      }
    } catch (_) {}
    return this.oauthInfo;
  },

  async startDiscordLogin() {
    const info = await this.loadProviders();
    if (info && info.discordOAuthEnabled) {
      window.location.href = '/api/auth/discord';
      return;
    }
    const redirectUri = info?.redirectUri || `${window.location.origin}/api/auth/discord/callback`;
    this.render(
      `Discord OAuth2 needs discordClientSecret in config.json (and Redirect URI ${redirectUri} in Discord Developer Portal).`
    );
  },

  render(errorMsg = '') {
    const container = document.getElementById('view-content');
    if (!container) return;

    const isLogin = this.mode === 'login';
    const effectiveError = errorMsg || this.getHashError();

    container.innerHTML = `
      <div class="sc-auth-gate">
        <section class="sc-card sc-auth-card" aria-label="Authentication">
          <div class="sc-auth-brand">
            <img src="/assets/secured-cat-logo.png" alt="secured.cat" width="42" height="42" style="border-radius:10px;object-fit:cover;display:block;">
            <div>
              <h1 class="sc-page-title" style="font-size:1.35rem;">secured.cat</h1>
              <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Sign in with Discord or your dashboard account.</p>
            </div>
          </div>

          <button type="button" class="btn btn-secondary sc-discord-oauth-btn" style="width:100%;" onclick="AuthView.startDiscordLogin()">
            <svg class="sc-ic" width="16" height="16" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
            Continue with Discord
          </button>

          <div class="sc-auth-divider"><span>or use password</span></div>

          <div class="sc-tabs" role="tablist" aria-label="Authentication mode" style="width:100%;">
            <button type="button" class="sc-tab-btn ${isLogin ? 'active' : ''}" style="flex:1;" role="tab" aria-selected="${isLogin}" onclick="AuthView.setMode('login')">Sign in</button>
            <button type="button" class="sc-tab-btn ${!isLogin ? 'active' : ''}" style="flex:1;" role="tab" aria-selected="${!isLogin}" onclick="AuthView.setMode('register')">Register</button>
          </div>

          ${effectiveError ? `<div class="sc-auth-error" role="alert">${AccountDetailView.escapeHtml(effectiveError)}</div>` : ''}

          ${isLogin ? `
            <form class="sc-auth-form" onsubmit="AuthView.submitLogin(); return false;">
              <div class="form-group">
                <label class="form-label" for="auth-login-id">Username or Email</label>
                <input type="text" id="auth-login-id" class="form-input" placeholder="Enter username or email" required autocomplete="username" autofocus />
              </div>
              <div class="form-group">
                <label class="form-label" for="auth-login-pass">Password</label>
                <input type="password" id="auth-login-pass" class="form-input" placeholder="Enter password" required autocomplete="current-password" />
              </div>
              <button type="submit" id="btn-auth-submit" class="btn btn-primary" style="width:100%;">
                <svg class="sc-ic" width="15" height="15" aria-hidden="true"><use href="/assets/icons/sprite.svg#key"/></svg>
                Sign in
              </button>
            </form>
          ` : `
            <form class="sc-auth-form" onsubmit="AuthView.submitRegister(); return false;">
              <div class="form-group">
                <label class="form-label" for="auth-reg-user">Username</label>
                <input type="text" id="auth-reg-user" class="form-input" placeholder="3–32 characters" minlength="3" maxlength="32" required autocomplete="username" autofocus />
              </div>
              <div class="form-group">
                <label class="form-label" for="auth-reg-email">Email (optional)</label>
                <input type="email" id="auth-reg-email" class="form-input" placeholder="you@example.com" autocomplete="email" />
              </div>
              <div class="form-group">
                <label class="form-label" for="auth-reg-pass">Password</label>
                <input type="password" id="auth-reg-pass" class="form-input" placeholder="At least 6 characters" minlength="6" maxlength="128" required autocomplete="new-password" />
              </div>
              <button type="submit" id="btn-auth-submit" class="btn btn-primary" style="width:100%;">
                <svg class="sc-ic" width="15" height="15" aria-hidden="true"><use href="/assets/icons/sprite.svg#user-add"/></svg>
                Create account
              </button>
            </form>
          `}
        </section>
      </div>
    `;

    this.loadProviders();
  },

  async submitLogin() {
    const identifier = document.getElementById('auth-login-id')?.value.trim() || '';
    const password = document.getElementById('auth-login-pass')?.value || '';
    const btn = document.getElementById('btn-auth-submit');

    App.buttonLoading(btn, 'Signing in...');
    try {
      const user = await API.login(identifier, password);
      await App.onAuthenticated(user);
    } catch (err) {
      this.render(err.message || 'Sign in failed');
    } finally {
      App.buttonReset(btn);
    }
  },

  async submitRegister() {
    const username = document.getElementById('auth-reg-user')?.value.trim() || '';
    const email = document.getElementById('auth-reg-email')?.value.trim() || '';
    const password = document.getElementById('auth-reg-pass')?.value || '';
    const btn = document.getElementById('btn-auth-submit');

    App.buttonLoading(btn, 'Creating account...');
    try {
      const user = await API.register(username, email, password);
      await App.onAuthenticated(user);
    } catch (err) {
      this.render(err.message || 'Registration failed');
    } finally {
      App.buttonReset(btn);
    }
  }
};
