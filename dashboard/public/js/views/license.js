// License & Billing Hub View Module
const LicenseView = {
  activeTab: 'autosecure', // 'autosecure' | 'api' | 'slots'
  selectedAutosecureId: 'quarterly',
  selectedApiPlanId: 'api_pro',
  selectedApiMonths: 1,
  selectedSlotDurationId: 'slot_30d',
  selectedSlotCount: 1,
  _plansData: null,

  setTab(tab) {
    this.activeTab = tab;
    this.paintPurchaseStage();
  },

  selectAutosecurePlan(id) {
    this.selectedAutosecureId = id;
    this.paintPurchaseStage();
  },

  selectApiPlan(id) {
    this.selectedApiPlanId = id;
    this.paintPurchaseStage();
  },

  selectApiMonths(months) {
    this.selectedApiMonths = Number(months) || 1;
    this.paintPurchaseStage();
  },

  selectSlotDuration(id) {
    this.selectedSlotDurationId = id;
    this.paintPurchaseStage();
  },

  selectSlotCount(count) {
    this.selectedSlotCount = Number(count) || 1;
    this.paintPurchaseStage();
  },

  async render() {
    const container = document.getElementById('view-content');
    container.innerHTML = App.waveDots('Loading license & billing credentials...', 'lg');

    try {
      const [res, plansRes] = await Promise.all([
        API.get('/api/license'),
        API.get('/api/license/plans').catch(() => ({ data: { plans: [] } }))
      ]);
      const lic = res.data;
      this._plansData = plansRes.data || {};

      container.innerHTML = `
        <!-- Universal Active Plan Banner -->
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

        <!-- 3-Tab Purchase Configurator -->
        <section class="sc-card sc-detail-section sc-purchase-hub" style="margin-bottom:20px;" aria-label="Purchase configurator">
          <div id="sc-purchase-stage"></div>
        </section>

        <!-- Universal Account Telemetry -->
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

        <!-- Universal Operations Row: Redeem Key & Trial / Recovery -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(360px, 1fr));gap:24px;">
          <!-- Redeem Key Card -->
          <div class="card" style="margin-bottom:0;">
            <div class="card-header">
              <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#purchase"/></svg> Redeem license key</span>
            </div>
            <div class="card-body">
              <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:14px;">
                Enter a purchased license voucher or extension key to activate or extend your subscription.
              </p>
              <form onsubmit="LicenseView.redeemKey(event)">
                <div class="form-group">
                  <label class="form-label" for="redeem-key-input">License key</label>
                  <input type="text" id="redeem-key-input" class="form-input" placeholder="Exo-xxxx-xxxx-xxxx" required />
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg> Redeem license
                </button>
              </form>
            </div>
          </div>

          <!-- Free Trial & Recovery Card -->
          <div class="card" style="margin-bottom:0;">
            <div class="card-header">
              <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#gift"/></svg> Free trial &amp; account recovery</span>
            </div>
            <div class="card-body">
              <div style="margin-bottom:20px;padding-bottom:16px;border-bottom:1px solid var(--border-color);">
                <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:6px;">Claim 12-hour free trial</h4>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">
                  New user? Experience the full feature set with 1 free bot slot for 12 hours.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="LicenseView.claimTrial()">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#stopwatch"/></svg> Activate 12H trial
                </button>
              </div>

              <div>
                <h4 style="font-size:0.9rem;font-weight:600;margin-bottom:6px;">Data recovery / transfer</h4>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:10px;">
                  Transfer all accounts and licenses from your previous Discord user ID to your current session.
                </p>
                <button class="btn btn-secondary btn-sm" onclick="LicenseView.openRecoveryModal()">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#arrow-swap-horizontal"/></svg> Transfer my data
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      this.paintPurchaseStage();
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger);">${err.message}</div>`;
    }
  },

  paintPurchaseStage() {
    const stage = document.getElementById('sc-purchase-stage');
    if (!stage || !this._plansData) return;

    const esc = (v) => AccountDetailView.escapeHtml(v);
    const plansData = this._plansData;
    const plans = plansData.plans || [];
    const apiPlans = plansData.apiPlans || [];
    const slotDurations = plansData.slotDurations || [];

    const tabsHtml = `
      <div class="sc-purchase-head">
        <div>
          <span class="sc-micro-label">BILLING TERMINAL</span>
          <h2 class="sc-panel-title" style="margin-top:4px;">Purchase &amp; upgrades</h2>
        </div>
        <div class="sc-purchase-head-actions">
          <div class="sc-tabs" role="tablist" aria-label="Purchase categories">
            <button type="button" class="sc-tab-btn ${this.activeTab === 'autosecure' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'autosecure'}" onclick="LicenseView.setTab('autosecure')">Autosecure</button>
            <button type="button" class="sc-tab-btn ${this.activeTab === 'api' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'api'}" onclick="LicenseView.setTab('api')">API</button>
            <button type="button" class="sc-tab-btn ${this.activeTab === 'slots' ? 'active' : ''}" role="tab" aria-selected="${this.activeTab === 'slots'}" onclick="LicenseView.setTab('slots')">Bot Slots</button>
          </div>
          ${plansData.discordServer ? `
            <a href="${esc(plansData.discordServer)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
              <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
              Join Discord
            </a>
          ` : ''}
        </div>
      </div>
    `;

    let bodyHtml = '';

    if (this.activeTab === 'autosecure') {
      const selected = plans.find((p) => p.id === this.selectedAutosecureId) || plans[0];
      bodyHtml = `
        <div class="sc-purchase-layout">
          <div class="sc-purchase-config">
            <div class="sc-config-block">
              <span class="sc-micro-label">01 // SELECT DURATION</span>
              <div class="sc-choice-grid" role="radiogroup" aria-label="Autosecure duration">
                ${plans.map((p) => {
                  const isSel = selected && p.id === selected.id;
                  return `
                    <button type="button" class="sc-choice-btn ${isSel ? 'is-selected' : ''}" role="radio" aria-checked="${isSel}" onclick="LicenseView.selectAutosecurePlan('${esc(p.id)}')">
                      <div class="sc-choice-top">
                        <span class="sc-choice-name">${esc(p.name)}</span>
                        <span class="badge-tag ${isSel ? 'primary' : ''}">${esc(p.badge)}</span>
                      </div>
                      <div class="sc-choice-price">$${Number(p.priceUsd)}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          ${selected ? `
            <aside class="sc-checkout-summary sc-hud-beam" aria-label="Order summary">
              <span class="sc-micro-label">AUTOSECURE LICENCE</span>
              <div class="sc-checkout-title">${esc(selected.name)}</div>
              <div class="sc-checkout-total">$${Number(selected.priceUsd)} <span>USD</span></div>
              <ul class="sc-plan-features">
                ${selected.features.map((f) => `
                  <li>
                    <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                    <span>${esc(f)}</span>
                  </li>
                `).join('')}
              </ul>
              <button type="button" class="btn btn-primary" style="width:100%;" onclick="LicenseView.createOrder('${esc(selected.id)}')">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                Purchase in Discord
              </button>
            </aside>
          ` : ''}
        </div>
      `;
    } else if (this.activeTab === 'api') {
      const selectedPlan = apiPlans.find((p) => p.id === this.selectedApiPlanId) || apiPlans[0];
      const monthOptions = [
        { months: 1, label: '1 Month', badge: 'Standard' },
        { months: 3, label: '3 Months', badge: '90 Days' },
        { months: 6, label: '6 Months', badge: '180 Days' },
        { months: 12, label: '12 Months', badge: '1 Year' }
      ];
      const totalUsd = selectedPlan ? selectedPlan.priceUsd * this.selectedApiMonths : 0;

      bodyHtml = `
        <div class="sc-purchase-layout">
          <div class="sc-purchase-config">
            <div class="sc-config-block">
              <span class="sc-micro-label">01 // SELECT API PLAN</span>
              <div class="sc-choice-grid sc-choice-grid--3" role="radiogroup" aria-label="API plan">
                ${apiPlans.map((p) => {
                  const isSel = selectedPlan && p.id === selectedPlan.id;
                  return `
                    <button type="button" class="sc-choice-btn ${isSel ? 'is-selected' : ''}" role="radio" aria-checked="${isSel}" onclick="LicenseView.selectApiPlan('${esc(p.id)}')">
                      <div class="sc-choice-top">
                        <span class="sc-choice-name">${esc(p.name)}</span>
                        <span class="badge-tag ${isSel ? 'primary' : ''}">${esc(p.badge)}</span>
                      </div>
                      <div class="sc-choice-price">$${Number(p.priceUsd)}<span class="sc-choice-unit">/mo</span></div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="sc-config-block">
              <span class="sc-micro-label">02 // SELECT DURATION</span>
              <div class="sc-choice-grid" role="radiogroup" aria-label="API duration">
                ${monthOptions.map((m) => {
                  const isSel = this.selectedApiMonths === m.months;
                  const subTotal = selectedPlan ? selectedPlan.priceUsd * m.months : 0;
                  return `
                    <button type="button" class="sc-choice-btn ${isSel ? 'is-selected' : ''}" role="radio" aria-checked="${isSel}" onclick="LicenseView.selectApiMonths(${m.months})">
                      <div class="sc-choice-top">
                        <span class="sc-choice-name">${esc(m.label)}</span>
                        <span class="badge-tag">${esc(m.badge)}</span>
                      </div>
                      <div class="sc-choice-price">$${subTotal}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          ${selectedPlan ? `
            <aside class="sc-checkout-summary sc-hud-beam" aria-label="API order summary">
              <span class="sc-micro-label">PUBLIC API V1</span>
              <div class="sc-checkout-title">${esc(selectedPlan.name)} · ${this.selectedApiMonths}mo</div>
              <div class="sc-checkout-total">$${totalUsd} <span>USD</span></div>
              <ul class="sc-plan-features">
                ${selectedPlan.features.map((f) => `
                  <li>
                    <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                    <span>${esc(f)}</span>
                  </li>
                `).join('')}
              </ul>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <button type="button" class="btn btn-primary" style="width:100%;" onclick="LicenseView.createOrder('${esc(selectedPlan.id)}', { durationMonths: ${this.selectedApiMonths} })">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                  Purchase in Discord
                </button>
                <button type="button" class="btn btn-secondary btn-sm" style="width:100%;" onclick="App.navigate('api-docs')">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#code-file"/></svg>
                  View API docs
                </button>
              </div>
            </aside>
          ` : ''}
        </div>
      `;
    } else {
      const selectedDur = slotDurations.find((d) => d.id === this.selectedSlotDurationId) || slotDurations[0];
      const slotCounts = [1, 2, 5, 10];
      const totalUsd = selectedDur ? selectedDur.pricePerSlotUsd * this.selectedSlotCount : 0;

      bodyHtml = `
        <div class="sc-purchase-layout">
          <div class="sc-purchase-config">
            <div class="sc-config-block">
              <span class="sc-micro-label">01 // SELECT DURATION</span>
              <div class="sc-choice-grid" role="radiogroup" aria-label="Bot slot duration">
                ${slotDurations.map((d) => {
                  const isSel = selectedDur && d.id === selectedDur.id;
                  return `
                    <button type="button" class="sc-choice-btn ${isSel ? 'is-selected' : ''}" role="radio" aria-checked="${isSel}" onclick="LicenseView.selectSlotDuration('${esc(d.id)}')">
                      <div class="sc-choice-top">
                        <span class="sc-choice-name">${esc(d.name)}</span>
                        <span class="badge-tag ${isSel ? 'primary' : ''}">${esc(d.badge)}</span>
                      </div>
                      <div class="sc-choice-price">$${Number(d.pricePerSlotUsd)}<span class="sc-choice-unit">/slot</span></div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <div class="sc-config-block">
              <span class="sc-micro-label">02 // SELECT SLOT COUNT</span>
              <div class="sc-choice-grid" role="radiogroup" aria-label="Bot slot quantity">
                ${slotCounts.map((qty) => {
                  const isSel = this.selectedSlotCount === qty;
                  const subTotal = selectedDur ? selectedDur.pricePerSlotUsd * qty : 0;
                  return `
                    <button type="button" class="sc-choice-btn ${isSel ? 'is-selected' : ''}" role="radio" aria-checked="${isSel}" onclick="LicenseView.selectSlotCount(${qty})">
                      <div class="sc-choice-top">
                        <span class="sc-choice-name">+${qty} Slot${qty > 1 ? 's' : ''}</span>
                        <span class="badge-tag">Concurrent</span>
                      </div>
                      <div class="sc-choice-price">$${subTotal}</div>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          ${selectedDur ? `
            <aside class="sc-checkout-summary sc-hud-beam" aria-label="Bot slots order summary">
              <span class="sc-micro-label">BOT FLEET EXPANSION</span>
              <div class="sc-checkout-title">+${this.selectedSlotCount} Bot Slot${this.selectedSlotCount > 1 ? 's' : ''} · ${esc(selectedDur.name)}</div>
              <div class="sc-checkout-total">$${totalUsd} <span>USD</span></div>
              <ul class="sc-plan-features">
                <li>
                  <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                  <span>Runs ${this.selectedSlotCount} additional concurrent bot${this.selectedSlotCount > 1 ? 's' : ''}</span>
                </li>
                <li>
                  <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                  <span>Active for ${esc(selectedDur.name.toLowerCase())}</span>
                </li>
                <li>
                  <svg class="sc-ic" width="13" height="13" data-icon-state="active" aria-hidden="true"><use href="/assets/icons/sprite.svg#check"/></svg>
                  <span>Instant provisioning on Discord approval</span>
                </li>
              </ul>
              <button type="button" class="btn btn-primary" style="width:100%;" onclick="LicenseView.createOrder('${esc(selectedDur.id)}', { slotCount: ${this.selectedSlotCount} })">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#discord"/></svg>
                Purchase in Discord
              </button>
            </aside>
          ` : ''}
        </div>
      `;
    }

    stage.innerHTML = `${tabsHtml}${bodyHtml}`;
  },

  async createOrder(planId, opts = {}) {
    try {
      const res = await API.post('/api/license/order', {
        planId,
        durationMonths: opts.durationMonths,
        slotCount: opts.slotCount
      });
      const o = res.data;
      Toasts.success(`Order ${o.order_ref} created ($${Number(o.amount_usd)}). Redirecting to Discord...`);
      if (o.discordServer) {
        window.open(o.discordServer, '_blank', 'noopener');
      }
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
