// License & Billing Hub View Module
const LicenseView = {
  async render() {
    const container = document.getElementById('view-content');
    container.innerHTML = App.waveDots('Loading license & billing credentials...', 'lg');

    try {
      const [res, plansRes] = await Promise.all([
        API.get('/api/license'),
        API.get('/api/license/plans').catch(() => ({ data: { plans: [] } }))
      ]);
      const lic = res.data;
      const plansData = plansRes.data || {};
      const plans = plansData.plans || [];
      const apiPlans = plansData.apiPlans || [];

      container.innerHTML = `
        <!-- Active Plan Banner -->
        <div class="sc-card sc-detail-section" style="margin-bottom:20px;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:20px;">
            <div>
              <span class="badge-tag ${lic.isExpired ? 'danger' : 'success'}" style="margin-bottom:10px;">
                ${lic.isOwner ? '<svg class="sc-ic" width="13" height="13" aria-hidden="true"><use href="/assets/icons/sprite.svg#crown"/></svg> MASTER OWNER' : (lic.isTrial ? 'FREE TRIAL' : (lic.hasLicense && !lic.isExpired ? 'ACTIVE SUBSCRIPTION' : 'NO ACTIVE LICENCE'))}
              </span>
              <h1 class="sc-page-title" style="font-size:1.5rem;">
                ${lic.isOwner ? 'Master Lifetime Access' : (lic.isTrial ? 'secured.cat 12H Trial' : (lic.hasLicense ? 'secured.cat Subscription' : 'Choose a Plan'))}
              </h1>
              <div style="font-family:var(--font-mono);font-size:0.85rem;color:var(--text-muted);margin-top:6px;">
                Key: <code>${lic.licenseKey || 'No Active License Key'}</code>
              </div>
            </div>

            <div style="text-align:right;">
              <div style="font-size:0.8rem;color:var(--text-dim);">Subscription Expiration</div>
              <div style="font-size:1.4rem;font-weight:700;color:${lic.isExpired ? '#f87171' : 'var(--primary)'};">
                ${lic.isOwner ? 'Never (Lifetime)' : (lic.expiresAt ? new Date(lic.expiresAt).toLocaleDateString() : 'N/A')}
              </div>
              <div style="font-size:0.75rem;color:var(--text-dim);margin-top:2px;">
                ${lic.isOwner ? 'Permanent' : (lic.daysRemaining ? `${lic.daysRemaining} days remaining` : '')}
              </div>
            </div>
          </div>
        </div>

        <!-- Purchase Plans Grid -->
        <section class="sc-card sc-detail-section" style="margin-bottom:20px;" aria-label="Purchase plans">
          <div class="sc-panel-head">
            <div>
              <h2 class="sc-panel-title">Purchase Licence</h2>
              <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Select a plan to open a ticket in our Discord server and complete your purchase.</p>
            </div>
            ${plansData.discordServer ? `
              <a href="${AccountDetailView.escapeHtml(plansData.discordServer)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                Join Discord Server
              </a>
            ` : ''}
          </div>
          <div class="sc-plans-grid">
            ${plans.map(p => `
              <div class="sc-plan-card ${p.id === 'quarterly' ? 'is-featured' : ''}">
                <div class="sc-plan-head">
                  <span class="sc-micro-label">${AccountDetailView.escapeHtml(p.badge)}</span>
                  <div class="sc-plan-name">${AccountDetailView.escapeHtml(p.name)}</div>
                  <div class="sc-plan-price">$${Number(p.priceUsd)}</div>
                </div>
                <ul class="sc-plan-features">
                  ${p.features.map(f => `
                    <li>
                      <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                      <span>${AccountDetailView.escapeHtml(f)}</span>
                    </li>
                  `).join('')}
                </ul>
                <button type="button" class="btn ${p.id === 'quarterly' ? 'btn-primary' : 'btn-secondary'} btn-sm" style="width:100%;" onclick="LicenseView.createOrder('${AccountDetailView.escapeHtml(p.id)}')">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                  Purchase in Discord
                </button>
              </div>
            `).join('')}
          </div>
        </section>

        ${apiPlans.length ? `
          <!-- Public API Plans Grid -->
          <section class="sc-card sc-detail-section" style="margin-bottom:20px;" aria-label="Public API plans">
            <div class="sc-panel-head">
              <div>
                <h2 class="sc-panel-title">Public API v1 Plans</h2>
                <p class="sc-page-subtitle" style="font-size:0.82rem;margin-top:2px;">Paid Bearer API access for custom Discord verification embeds, automated securing, webmail, and account tools.</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="App.navigate('api-docs')">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#code-file"/></svg>
                View API Docs
              </button>
            </div>
            <div class="sc-plans-grid" style="grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));">
              ${apiPlans.map(p => `
                <div class="sc-plan-card ${p.id === 'api_pro' ? 'is-featured' : ''}">
                  <div class="sc-plan-head">
                    <span class="sc-micro-label">${AccountDetailView.escapeHtml(p.badge)}</span>
                    <div class="sc-plan-name">${AccountDetailView.escapeHtml(p.name)}</div>
                    <div class="sc-plan-price">$${Number(p.priceUsd)}<span style="font-size:0.82rem;font-weight:500;color:var(--text-muted);">/mo</span></div>
                  </div>
                  <ul class="sc-plan-features">
                    ${p.features.map(f => `
                      <li>
                        <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                        <span>${AccountDetailView.escapeHtml(f)}</span>
                      </li>
                    `).join('')}
                  </ul>
                  <button type="button" class="btn ${p.id === 'api_pro' ? 'btn-primary' : 'btn-secondary'} btn-sm" style="width:100%;" onclick="LicenseView.createOrder('${AccountDetailView.escapeHtml(p.id)}')">
                    <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                    Purchase in Discord
                  </button>
                </div>
              `).join('')}
            </div>
          </section>
        ` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(220px, 1fr));gap:18px;margin-bottom:24px;">
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-label">Bot Slots</span>
              <div class="stat-icon primary"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg></div>
            </div>
            <div class="stat-value">${lic.botSlots}</div>
            <div class="stat-sub">Concurrent bot instances</div>
          </div>
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-label">Secured Accounts</span>
              <div class="stat-icon success"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#shield-check"/></svg></div>
            </div>
            <div class="stat-value">${lic.securedCount}</div>
            <div class="stat-sub">Accounts captured</div>
          </div>
          <div class="stat-card">
            <div class="stat-header">
              <span class="stat-label">Networth Valuation</span>
              <div class="stat-icon info"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#coins"/></svg></div>
            </div>
            <div class="stat-value">${OverviewView.formatCoins(lic.totalNetworth)}</div>
            <div class="stat-sub">Skyblock coin balance</div>
          </div>
        </div>

        <!-- Operations Row: Redeem Key & Trial -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(360px, 1fr));gap:24px;">
          <!-- Redeem Key Card -->
          <div class="card" style="margin-bottom:0;">
            <div class="card-header">
              <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#purchase"/></svg> Redeem License Key</span>
            </div>
            <div class="card-body">
              <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:14px;">
                Enter a purchased license voucher or extension key to activate or extend your subscription.
              </p>
              <form onsubmit="LicenseView.redeemKey(event)">
                <div class="form-group">
                  <label class="form-label">License Key</label>
                  <input type="text" id="redeem-key-input" class="form-input" placeholder="Exo-xxxx-xxxx-xxxx" required />
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg> Redeem License
                </button>
              </form>
            </div>
          </div>

          <!-- Free Trial & Recovery Card -->
          <div class="card" style="margin-bottom:0;">
            <div class="card-header">
              <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#gift"/></svg> Free Trial & Account Recovery</span>
            </div>
            <div class="card-body">
              <div style="margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--border-color);">
                <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:6px;">Claim 12-Hour Free Trial</h4>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">
                  New user? Experience the full feature set with 1 free bot slot for 12 hours.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="LicenseView.claimTrial()">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#stopwatch"/></svg> Activate 12H Trial
                </button>
              </div>

              <div>
                <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:6px;">Data Recovery / Transfer</h4>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">
                  Transfer all accounts and licenses from your previous Discord user ID to your current session.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="LicenseView.openRecoveryModal()">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#arrow-swap-horizontal"/></svg> Transfer My Data
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger);">${err.message}</div>`;
    }
  },

  async createOrder(planId) {
    try {
      const res = await API.post('/api/license/order', { planId });
      const o = res.data;
      Toasts.success(`Order ${o.order_ref} created ($${Number(o.amount_usd)}). Redirecting to Discord...`);
      if (o.discordServer) {
        window.open(o.discordServer, '_blank', 'noopener');
      }
      this.render();
    } catch (err) {
      Toasts.error(err.message || 'Failed to create order');
    }
  },

  async redeemKey(e) {
    e.preventDefault();
    const key = document.getElementById('redeem-key-input').value.trim();
    if (!key) return;

    try {
      const res = await API.post('/api/license/redeem', { key });
      Toasts.success(res.message || 'Key redeemed successfully!');
      this.render();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async claimTrial() {
    try {
      const res = await API.post('/api/license/trial');
      Toasts.success(res.message || 'Trial activated!');
      this.render();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  openRecoveryModal() {
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label" for="rec-license-key">Old Account License Key *</label>
        <input type="text" id="rec-license-key" class="form-input" placeholder="Enter your old account's license key" required />
      </div>
      <div class="form-group">
        <label class="form-label" for="rec-old-user-id">Old Discord User ID (optional verification)</label>
        <input type="text" id="rec-old-user-id" class="form-input" placeholder="Previous Discord ID (must match license owner)" />
      </div>
      <p style="font-size:0.75rem;color:var(--text-dim);">
        Your old license key is verified against the database before transferring accounts, bot slots, and licenses to prevent impersonation.
      </p>
    `;

    Modal.open({
      title: 'Transfer Data Using Old License',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="LicenseView.submitRecovery()">Verify &amp; Transfer</button>
      `
    });
  },

  async submitRecovery() {
    const licenseKey = document.getElementById('rec-license-key')?.value.trim() || '';
    const oldUserId = document.getElementById('rec-old-user-id')?.value.trim() || '';
    if (!licenseKey) return Toasts.warning('Old account license key is required');

    try {
      const res = await API.post('/api/license/recover', { licenseKey, oldUserId });
      Modal.close();
      Toasts.success(res.message || 'Data transferred successfully!');
      if (res.data?.newLicenseKey) {
        const expText = res.data.expiresAt ? new Date(Number(res.data.expiresAt)).toLocaleString() : 'N/A';
        Modal.open({
          title: 'Key Recovered — Save Your New License Key',
          bodyHtml: `
            <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:12px;">
              Your old key has been rotated and all accounts, bot slots, and settings were transferred. Save this new key — you will need it for any future recovery.
            </p>
            <div style="display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:10px;background:var(--bg-input);border:1px solid var(--border-color);margin-bottom:10px;">
              <code id="recovered-new-key" style="flex:1;font-family:var(--font-mono);color:var(--primary-blush);font-size:0.9rem;">${AccountDetailView.escapeHtml(res.data.newLicenseKey)}</code>
              <button type="button" class="btn btn-secondary btn-sm" onclick="API.copyText(document.getElementById('recovered-new-key').textContent, 'New License Key')">Copy</button>
            </div>
            <div style="font-size:0.78rem;color:var(--text-dim);">Expires: <b>${expText}</b></div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary" onclick="Modal.close()">Done</button>`
        });
      }
      this.render();
    } catch (err) {
      Toasts.error(err.message);
    }
  }
};

window.LicenseView = LicenseView;
