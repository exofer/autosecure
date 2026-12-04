// Authentication Gate View (Login & Register) — secured.cat
const AuthView = {
  mode: 'login',

  setMode(mode) {
    this.mode = mode;
    this.render();
  },

  render(errorMsg = '') {
    const container = document.getElementById('view-content');
    if (!container) return;

    const isLogin = this.mode === 'login';

    container.innerHTML = `
      <div class="sc-auth-gate">
        <section class="sc-card sc-auth-card" aria-label="Authentication">
          <div class="sc-auth-brand">
            <img src="/assets/secured-cat-logo.svg" alt="secured.cat" width="42" height="42">
            <div>
              <h1 class="sc-page-title" style="font-size:1.35rem;">secured.cat</h1>
              <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Sign in or create an account to continue.</p>
            </div>
          </div>

          <div class="sc-tabs" role="tablist" aria-label="Authentication mode" style="width:100%;">
            <button type="button" class="sc-tab-btn ${isLogin ? 'active' : ''}" style="flex:1;" role="tab" aria-selected="${isLogin}" onclick="AuthView.setMode('login')">Sign in</button>
            <button type="button" class="sc-tab-btn ${!isLogin ? 'active' : ''}" style="flex:1;" role="tab" aria-selected="${!isLogin}" onclick="AuthView.setMode('register')">Register</button>
          </div>

          ${errorMsg ? `<div class="sc-auth-error" role="alert">${AccountDetailView.escapeHtml(errorMsg)}</div>` : ''}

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
