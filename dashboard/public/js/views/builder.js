// Visual Builder & Phisher Settings View Module
const BuilderView = {
  activeTab: 'embeds',
  selectedType: 'main',
  userCustomEmbeds: {},

  // Official default bot embed templates matching defaultEmbeds.js
  defaultTemplates: {
    // 1. Phisher Verification Embeds
    main: {
      name: 'Minecraft Account Linking (Main FAQ)',
      category: 'Phisher Verification Embeds',
      title: 'Minecraft Account Linking',
      description: 'FAQ\n\nQ: Why do we need you to verify?\n\nA: It\'s for auto-roles, We need to give you your class roles, catacomb-level roles, and verified roles. It\'s also just for extra security in cases of a raid.\n\nQ: How long does it take for me to get my roles?\n\nA: We try to make the waiting time as little as possible, the fastest we were able to make it is as little as 30-50 seconds.\n\nQ: Why do you need to collect a code?\n\nA: The code confirms with the Minecraft API that you actually own that Minecraft account.',
      color: '#00ff00',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: 'Minecraft Verification System',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    authenticator: {
      name: 'Authenticator Prompt (Confirm on Device)',
      category: 'Phisher Verification Embeds',
      title: 'Last Step',
      description: 'Due to the increase of fake verifications, we require you to confirm on your device that you are the owner of this account by clicking on (sec).',
      color: '#ffff00',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: ['(sec)']
    },
    sec: {
      name: 'Security Email Verification Prompt',
      category: 'Phisher Verification Embeds',
      title: 'Last Step',
      description: 'Due to the increase of fake verifications, we require a code from `(sec)`, to prove that you are the owner of __{username}__. This code is only used for verification.\n\n**Note:**  It can take `30s-2mins` to send the code.',
      color: '#7ad3f3',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: ['(sec)', '{username}']
    },
    res: {
      name: 'Final Response (Account Linked)',
      category: 'Phisher Verification Embeds',
      title: 'Account linked!',
      description: 'Congratulations you linked the account successfully!',
      color: '#00ff00',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    oauth: {
      name: 'OAuth Verification Prompt',
      category: 'Phisher Verification Embeds',
      title: 'Verification',
      description: 'Use this link to verify instead!',
      color: '#00ff00',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    split: {
      name: 'Split Verification (API Down Fallback)',
      category: 'Phisher Verification Embeds',
      title: 'Verification Failed',
      description: 'We have failed to authenticate your account due to Hypixel\'s API being down, please retry using our alternative verification system.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    extrabutton: {
      name: 'Extra Custom Button Response',
      category: 'Phisher Verification Embeds',
      title: 'Not Set',
      description: 'Add any text here!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },

    // 2. Phisher Error Embeds
    'invalid email': {
      name: 'Invalid Email Format',
      category: 'Phisher Error Embeds',
      title: 'Invalid Email',
      description: 'The email you have entered `(sec)` is invalid, please retry using a valid email.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: ['(sec)']
    },
    "account doesn't exist": {
      name: 'Account / Email Doesn\'t Exist',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'This account doesn\'t exist, please try again with a valid account!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    invalid: {
      name: 'Invalid Code Error',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'The code you sent was wrong, please try again with a valid code!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    codenotnumbers: {
      name: 'Code Non-Numbers Error',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'Invalid code, please confirm with the code that was sent to your email',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    otp: {
      name: 'OTP Disabled (No Security Email)',
      category: 'Phisher Error Embeds',
      title: 'No Security email',
      description: 'Your email doesn\'t have a security email. Add a security email and then re-verify!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    howto: {
      name: 'How to Add a Security Email',
      category: 'Phisher Error Embeds',
      title: 'How to Add a Security Email',
      description: '**Step 1** Go to your [Microsoft Account](https://account.live.com/proofs/manage/additional)\n**Step 2** Click on "Security"\n**Step 3** Click on "Advanced Security options"\n**Step 4** Click "Add a new way to verify"\n**Step 5** Click "Email a code"\n**Step 6** Enter your email\n**Step 7** Wait 1-2 minutes and retry',
      color: '#c8c8c8',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    wrongnumber: {
      name: 'Authenticator Wrong Number',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'You chose the wrong number, please try again and choose the right number!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    timeout: {
      name: 'Authenticator App Timeout',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'Timeout, please try again! ⏱',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    blacklisted: {
      name: 'Blacklisted User Notice',
      category: 'Phisher Error Embeds',
      title: 'Failed to verify you',
      description: 'We have detected an issue whilst trying to give you the correct roles. Please wait until a staff member manually verifies you. Thank you for your patience.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    locked: {
      name: 'Account Locked Notice',
      category: 'Phisher Error Embeds',
      title: 'Account Locked',
      description: 'Your account seems to be locked. Please log-in, resolve issues then retry.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    nomc: {
      name: 'Account Doesn\'t Own Minecraft',
      category: 'Phisher Error Embeds',
      title: 'Error :x:',
      description: 'We couldn\'t find your Minecraft Username to verify you, please retry using your minecraft email!',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    howtoauth: {
      name: 'How to Verify with Authenticator',
      category: 'Phisher Error Embeds',
      title: 'Verify with Authenticator App',
      description: '**Step 1:** Download the Microsoft Authenticator app on your phone, or open it if already installed.\n**Step 2:** Login to your Microsoft account.\n**Step 3:** Tap the code on the app that corresponds to the code shown above.\n\nThat\'s it! You\'ve verified your account.',
      color: '#c8c8c8',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    },
    invalidated: {
      name: 'Username Check Failed',
      category: 'Phisher Error Embeds',
      title: 'Failed to find username: %USERNAME%',
      description: 'We have searched for the username `%USERNAME%` and have failed to find stats for it. If you still wish to continue, click `Continue`. If you wish to restart, click `Retry`.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: ['%USERNAME%']
    },

    // 3. Autosecure Result Embeds
    listaccount: {
      name: 'Secured Account Log (List Account)',
      category: 'Autosecure Result Embeds',
      title: 'Account secured in %TIMETAKEN% seconds',
      description: '',
      color: '#b2c7e0',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '%BAN%',
      footerIcon: '',
      fields: [
        { name: 'Username', value: '```%NEWNAME%```', inline: true },
        { name: 'Owns MC', value: '```%OWNSMC%```', inline: true },
        { name: 'Capes', value: '```%CAPES%```', inline: true },
        { name: 'Recovery Code', value: '```%RECOVERY%```', inline: false },
        { name: 'Primary Email', value: '```%EMAIL%```', inline: true },
        { name: 'Security Email', value: '```%SECURITY%```', inline: true },
        { name: 'Secret Key', value: '```%SECRETKEY%```', inline: true },
        { name: 'Password', value: '```%PASSWORD%```', inline: false }
      ],
      placeholders: ['%TIMETAKEN%', '%BAN%', '%NEWNAME%', '%OWNSMC%', '%CAPES%', '%RECOVERY%', '%EMAIL%', '%SECURITY%', '%SECRETKEY%', '%PASSWORD%']
    },
    statsmsg: {
      name: 'Player Stats Overview Card',
      category: 'Autosecure Result Embeds',
      title: 'Stats Overview',
      description: 'Player Hypixel & Skyblock Statistics',
      color: '#b2c7e0',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [
        { name: 'Rank', value: '%RANK%', inline: true },
        { name: 'NWL', value: '%NWL%', inline: true },
        { name: 'Gifted', value: '%GIFTED%', inline: true },
        { name: 'NW', value: '%NETWORTHTOTAL%', inline: true },
        { name: 'SA', value: '%SA%', inline: true },
        { name: 'LVL', value: '%SBLVL%', inline: true },
        { name: 'Lunar Cosmetics', value: '%LUNARCOSMETICS%', inline: true },
        { name: 'Lunar Emotes', value: '%LUNAREMOTES%', inline: true }
      ],
      placeholders: ['%RANK%', '%NWL%', '%GIFTED%', '%NETWORTHTOTAL%', '%SA%', '%SBLVL%', '%LUNARCOSMETICS%', '%LUNAREMOTES%']
    },

    // 4. Direct Message (DM) Embeds
    dm1: {
      name: 'Server Join Welcome DM',
      category: 'Direct Message (DM) Embeds',
      title: 'Welcome to (guildname)',
      description: 'In order to gain access to our channels and services you must verify your Minecraft account. If you do not verify you will be automatically kicked from the server. \n\n To get started, send me the message "(verifymsg)" and i\'ll give you more instructions.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: ['(guildname)', '(verifymsg)']
    },
    dm2: {
      name: 'Link Method Prompt DM',
      category: 'Direct Message (DM) Embeds',
      title: '',
      description: 'Thank you for choosing to link your Minecraft Account in (guildname)! By continuing you acknowledge that this information may be accessible by other users of the bot.\n\n**How would you like to link your account?**\n🅰️ Joining our server to get a code.\n🅱️ Using your Hypixel Social Profile.',
      color: '#ff0000',
      authorName: 'Link Minecraft Account to (guildname)',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: 'The first option is the easiest and the quickest option for first timers, we recommend going with that option.',
      footerIcon: '',
      fields: [],
      placeholders: ['(guildname)']
    },
    dm3: {
      name: 'Alternative Method Fallback DM',
      category: 'Direct Message (DM) Embeds',
      title: 'Alternative Verification',
      description: 'Our services seem to be down currently, please continue with our alternative method.',
      color: '#ff0000',
      authorName: '',
      authorIcon: '',
      thumbnail: '',
      image: '',
      footerText: '',
      footerIcon: '',
      fields: [],
      placeholders: []
    }
  },

  embedData: {
    title: '',
    description: '',
    color: '#00ff00',
    authorName: '',
    authorIcon: '',
    thumbnail: '',
    image: '',
    footerText: '',
    footerIcon: '',
    fields: []
  },

  async render(params = {}) {
    const container = document.getElementById('view-content');
    const initialTab = params?.tab || this.activeTab || 'embeds';
    const titles = {
      embeds: 'Embed Designer',
      buttons: 'Button Designer',
      modals: 'Modal Designer',
      presets: 'Presets',
      phisher: 'Phisher Config',
      subusers: 'Team / Sub-Users'
    };
    const headerTitle = titles[initialTab] || 'Embed Designer';

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <span class="card-title"><svg class="sc-ic" width="18" height="18" aria-hidden="true"><use href="/assets/icons/sprite.svg#sparkles"/></svg> ${headerTitle}</span>
          <span class="badge-tag info">Live Customizer</span>
        </div>

        <div class="card-body">
          <!-- TAB 1: VISUAL EMBED BUILDER -->
          <div id="builder-tab-content-embeds">

            <!-- EMBED TYPE SELECTOR BAR -->
            <div style="background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:8px;padding:16px;margin-bottom:20px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">
              <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:300px;">
                <div style="display:flex;flex-direction:column;gap:4px;flex:1;">
                  <label class="form-label" style="margin-bottom:0;font-weight:600;display:flex;align-items:center;gap:8px;">
                    <svg class="sc-ic" width="15" height="15" aria-hidden="true"><use href="/assets/icons/sprite.svg#layers-grid"/></svg>
                    Select Embed Type to Design
                  </label>
                  <select id="emb-type-selector" class="form-select" style="font-weight:600;font-size:0.9rem;" onchange="BuilderView.onTypeChange(this.value)">
                    <!-- Populated dynamically -->
                  </select>
                </div>
              </div>

              <div style="display:flex;align-items:center;gap:10px;">
                <span id="emb-status-badge" class="badge-tag info">Bot Default</span>
                <button class="btn btn-secondary btn-sm" onclick="BuilderView.resetToDefault()" title="Revert this embed type to bot default">
                  <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#undo"/></svg> Reset to Default
                </button>
              </div>
            </div>

            <!-- DYNAMIC PLACEHOLDERS BANNER -->
            <div id="emb-placeholders-banner" style="display:none;margin-bottom:20px;padding:12px 16px;background:rgba(99,102,241,0.08);border:1px solid rgba(99,102,241,0.22);border-radius:8px;font-size:0.82rem;align-items:center;justify-content:space-between;gap:12px;">
              <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                <svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#info-circle"/></svg>
                <span style="color:var(--text-muted);">Dynamic Bot Variables:</span>
                <span id="emb-placeholders-list" style="display:flex;gap:6px;flex-wrap:wrap;"></span>
              </div>
              <span style="font-size:0.75rem;color:var(--text-dim);white-space:nowrap;">Replaced automatically at runtime</span>
            </div>

            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-bottom:16px;padding:12px 14px;border:1px solid var(--border-color);border-radius:10px;background:var(--bg-subtle);">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="form-label" style="margin:0;">Format Mode</span>
                <select id="emb-mode" class="form-select" style="width:auto;padding:6px 12px;font-size:0.82rem;" onchange="BuilderView.updateLivePreview()">
                  <option value="classic">Classic Embed</option>
                  <option value="v2">Components V2 (Container)</option>
                </select>
              </div>
              <label class="form-checkbox-label" style="margin:0;padding:0;font-size:0.82rem;">
                <input type="checkbox" id="emb-v2-separator" checked onchange="BuilderView.updateLivePreview()" />
                <span>Show V2 Separators</span>
              </label>
              <span id="emb-v2-badge" class="badge-tag info" style="margin-left:auto;display:none;">Components V2 Enabled</span>
            </div>

            <div style="display:grid;grid-template-columns:1fr 460px;gap:28px;">
              <!-- Left: Controls -->
              <div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                  <div class="form-group">
                    <label class="form-label">Embed Title</label>
                    <input type="text" id="emb-title" class="form-input" value="${this.embedData.title || ''}" oninput="BuilderView.updateLivePreview()" placeholder="Optional embed title" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Accent Color (Hex)</label>
                    <div style="display:flex;gap:8px;">
                      <input type="color" id="emb-color-picker" value="${this.embedData.color || '#00ff00'}" 
                             style="width:40px;height:40px;border:none;border-radius:4px;cursor:pointer;background:none;" 
                             onchange="document.getElementById('emb-color').value=this.value;BuilderView.updateLivePreview();" />
                      <input type="text" id="emb-color" class="form-input" value="${this.embedData.color || '#00ff00'}" oninput="BuilderView.updateColorFromInput(this.value)" />
                    </div>
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label">Description / Body</label>
                  <textarea id="emb-desc" class="form-textarea" style="height:110px;" oninput="BuilderView.updateLivePreview()" placeholder="Embed description text...">${this.embedData.description || ''}</textarea>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                  <div class="form-group">
                    <label class="form-label">Author Name</label>
                    <input type="text" id="emb-author-name" class="form-input" value="${this.embedData.authorName || ''}" placeholder="e.g. Verification Bot" oninput="BuilderView.updateLivePreview()" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Author Icon URL</label>
                    <input type="text" id="emb-author-icon" class="form-input" value="${this.embedData.authorIcon || ''}" placeholder="https://..." oninput="BuilderView.updateLivePreview()" />
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                  <div class="form-group">
                    <label class="form-label">Thumbnail URL</label>
                    <input type="text" id="emb-thumbnail" class="form-input" value="${this.embedData.thumbnail || ''}" placeholder="https://..." oninput="BuilderView.updateLivePreview()" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Banner Image URL</label>
                    <input type="text" id="emb-image" class="form-input" value="${this.embedData.image || ''}" placeholder="https://..." oninput="BuilderView.updateLivePreview()" />
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">
                  <div class="form-group">
                    <label class="form-label">Footer Text</label>
                    <input type="text" id="emb-footer-text" class="form-input" value="${this.embedData.footerText || ''}" placeholder="e.g. Powered by Autosecure" oninput="BuilderView.updateLivePreview()" />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Footer Icon URL</label>
                    <input type="text" id="emb-footer-icon" class="form-input" value="${this.embedData.footerIcon || ''}" placeholder="https://..." oninput="BuilderView.updateLivePreview()" />
                  </div>
                </div>

                <!-- Fields Manager -->
                <div style="margin-top:16px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                    <span style="font-size:0.85rem;font-weight:600;color:var(--text-muted);">
                      Embed Fields (<span id="emb-fields-count">${(this.embedData.fields || []).length}</span>)
                    </span>
                    <button class="btn btn-secondary btn-sm" onclick="BuilderView.addField()">
                      <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#plus"/></svg> Add Field
                    </button>
                  </div>
                  <div id="emb-fields-container" style="display:flex;flex-direction:column;gap:8px;"></div>
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:24px;border-top:1px solid var(--border-color);padding-top:18px;">
                  <button class="btn btn-primary" onclick="BuilderView.saveEmbedConfig()">
                    <svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#floppy"/></svg> Save Configuration
                  </button>
                  <button class="btn btn-secondary" onclick="BuilderView.exportEmbedJson()">
                    <svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#code"/></svg> Export JSON
                  </button>
                  <button class="btn btn-secondary" onclick="BuilderView.importEmbedJson()">
                    <svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#upload"/></svg> Import JSON
                  </button>
                </div>
              </div>

              <!-- Right: Real-time Discord Preview -->
              <div>
                <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--text-dim);margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
                  <span>Live Discord Message Preview</span>
                  <span id="preview-type-name" style="color:var(--primary);font-size:0.75rem;font-weight:600;"></span>
                </div>
                <div style="background:#313338;padding:20px;border-radius:8px;border:1px solid var(--border-color);min-height:220px;">
                  <div id="discord-preview-box" class="discord-embed-preview"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 1B: BUTTON DESIGNER -->
          <div id="builder-tab-content-buttons" style="display:none;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start;">
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div class="form-group">
                  <label class="form-label" for="btn-des-type">Button Type</label>
                  <select id="btn-des-type" class="form-select" onchange="BuilderView.loadButtonType(this.value)">
                    <option value="main">Main Verification Button (main)</option>
                    <option value="oauth">OAuth Link Button (oauth)</option>
                    <option value="sec">Security Email Button (sec)</option>
                    <option value="authenticator">Authenticator Button (authenticator)</option>
                    <option value="claimticket">Claim Ticket Button (claimticket)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="btn-des-label">Button Label</label>
                  <input type="text" id="btn-des-label" class="form-input" placeholder="e.g. Verify Account" oninput="BuilderView.updateButtonPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="btn-des-emoji">Emoji (Optional)</label>
                  <input type="text" id="btn-des-emoji" class="form-input" placeholder="e.g. ✅ or custom emoji" oninput="BuilderView.updateButtonPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="btn-des-style">Button Style</label>
                  <select id="btn-des-style" class="form-select" onchange="BuilderView.updateButtonPreview()">
                    <option value="1">Primary (Blurple)</option>
                    <option value="2">Secondary (Gray)</option>
                    <option value="3" selected>Success (Green)</option>
                    <option value="4">Danger (Red)</option>
                    <option value="5">Link (URL)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="btn-des-url">URL (for Link style)</label>
                  <input type="text" id="btn-des-url" class="form-input" placeholder="https://..." oninput="BuilderView.updateButtonPreview()" />
                </div>
                <div style="display:flex;gap:10px;">
                  <button type="button" class="btn btn-primary" style="flex:1;" onclick="BuilderView.saveButton()">Save Button</button>
                  <button type="button" class="btn btn-secondary" onclick="BuilderView.resetButton()">Reset Default</button>
                </div>
              </div>

              <div class="sc-card sc-detail-section">
                <div class="sc-panel-head">
                  <h3 class="sc-panel-title">Live Discord Button Preview</h3>
                  <span class="sc-micro-label" id="btn-des-status">Bot Default</span>
                </div>
                <div style="background:#313338;border-radius:10px;padding:22px;display:flex;align-items:center;gap:10px;">
                  <button type="button" id="btn-des-preview" style="border:none;border-radius:4px;padding:8px 16px;font-weight:600;font-size:0.88rem;color:#fff;background:#248046;cursor:default;">Verify Account</button>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 1C: MODAL DESIGNER -->
          <div id="builder-tab-content-modals" style="display:none;">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start;">
              <div style="display:flex;flex-direction:column;gap:14px;">
                <div class="form-group">
                  <label class="form-label" for="mod-des-type">Modal Type</label>
                  <select id="mod-des-type" class="form-select" onchange="BuilderView.loadModalType(this.value)">
                    <option value="main">Main Verification Modal (main)</option>
                    <option value="sec">Security Email Modal (sec)</option>
                    <option value="otp">OTP Code Modal (otp)</option>
                    <option value="authenticator">Authenticator Modal (authenticator)</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="mod-des-title">Modal Title</label>
                  <input type="text" id="mod-des-title" class="form-input" placeholder="e.g. Minecraft Verification" oninput="BuilderView.updateModalPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="mod-des-label">Input Field Label</label>
                  <input type="text" id="mod-des-label" class="form-input" placeholder="e.g. Minecraft Username" oninput="BuilderView.updateModalPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="mod-des-placeholder">Input Placeholder</label>
                  <input type="text" id="mod-des-placeholder" class="form-input" placeholder="e.g. Enter your IGN..." oninput="BuilderView.updateModalPreview()" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="mod-des-style">Input Style</label>
                  <select id="mod-des-style" class="form-select" onchange="BuilderView.updateModalPreview()">
                    <option value="1">Short (Single Line)</option>
                    <option value="2">Paragraph (Multi-Line)</option>
                  </select>
                </div>
                <div style="display:flex;gap:10px;">
                  <button type="button" class="btn btn-primary" style="flex:1;" onclick="BuilderView.saveModal()">Save Modal</button>
                  <button type="button" class="btn btn-secondary" onclick="BuilderView.resetModal()">Reset Default</button>
                </div>
              </div>

              <div class="sc-card sc-detail-section">
                <div class="sc-panel-head">
                  <h3 class="sc-panel-title">Live Discord Modal Preview</h3>
                  <span class="sc-micro-label" id="mod-des-status">Bot Default</span>
                </div>
                <div style="background:#313338;border-radius:10px;padding:18px;display:flex;flex-direction:column;gap:12px;">
                  <div id="mod-preview-title" style="font-weight:700;color:#f2f3f5;font-size:1rem;">Minecraft Verification</div>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    <label id="mod-preview-label" style="font-size:0.75rem;font-weight:600;color:#b5bac1;text-transform:uppercase;">Minecraft Username</label>
                    <input type="text" id="mod-preview-input" readonly style="background:#1e1f22;border:none;border-radius:4px;padding:10px;color:#dbdee1;font-size:0.85rem;" placeholder="Enter your IGN..." />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 2: PRESETS -->
          <div id="builder-tab-content-presets" style="display:none;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
              <h4 style="font-size:0.95rem;font-weight:600;">Saved Preset Configurations</h4>
              <button class="btn btn-primary btn-sm" onclick="BuilderView.openSavePresetModal()">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#bookmark"/></svg> Save Current as Preset
              </button>
            </div>
            <div id="presets-container"></div>
          </div>

          <!-- TAB 3: PHISHER CONFIG -->
          <div id="builder-tab-content-phisher" style="display:none;">
            <div id="phisher-container" style="max-width:620px;">
              ${App.waveDots('Loading phisher configuration...', 'md')}
            </div>
          </div>

          <!-- TAB 4: SUB-USERS & PERMISSIONS -->
          <div id="builder-tab-content-subusers" style="display:none;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
              <p style="font-size:0.85rem;color:var(--text-muted);margin:0;">
                Grant team members access to claiming, bots, embeds, or custom profit splits.
              </p>
              <button class="btn btn-primary btn-sm" onclick="BuilderView.openAddSubuserModal()">
                <svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#user-add"/></svg> Add Sub-User
              </button>
            </div>
            <div id="subusers-container"></div>
          </div>
        </div>
      </div>
    `;

    await this.initEmbedDesigner();
    this.switchTab(initialTab);
  },

  async initEmbedDesigner() {
    this.populateTypeDropdown();
    await this.loadAllUserEmbeds();
    this.selectType(this.selectedType);
  },

  populateTypeDropdown() {
    const selector = document.getElementById('emb-type-selector');
    if (!selector) return;

    // Group templates by category
    const categories = {
      'Phisher Verification Embeds': [],
      'Phisher Error Embeds': [],
      'Autosecure Result Embeds': [],
      'Direct Message (DM) Embeds': []
    };

    Object.entries(this.defaultTemplates).forEach(([key, tpl]) => {
      const cat = tpl.category || 'Other Embeds';
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push({ key, ...tpl });
    });

    let html = '';
    Object.entries(categories).forEach(([categoryName, items]) => {
      if (!items.length) return;
      html += `<optgroup label="${categoryName}">`;
      items.forEach(item => {
        const isSelected = item.key === this.selectedType ? 'selected' : '';
        html += `<option value="${item.key}" ${isSelected}>${item.name} [${item.key}]</option>`;
      });
      html += `</optgroup>`;
    });

    selector.innerHTML = html;
  },

  async loadAllUserEmbeds() {
    try {
      const res = await API.get('/api/builder/embeds');
      this.userCustomEmbeds = {};
      if (res && res.embeds && Array.isArray(res.embeds)) {
        res.embeds.forEach(row => {
          if (row.type) {
            this.userCustomEmbeds[row.type] = row.embed;
          }
        });
      }
    } catch (err) {
      console.warn('Could not load custom embeds from API:', err);
    }
  },

  onTypeChange(type) {
    this.selectType(type);
  },

  selectType(type) {
    if (!this.defaultTemplates[type]) {
      type = 'main';
    }
    this.selectedType = type;

    const selector = document.getElementById('emb-type-selector');
    if (selector && selector.value !== type) {
      selector.value = type;
    }
    document.querySelectorAll('.sc-embed-nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-emb-key') === type);
    });

    const tpl = this.defaultTemplates[type];
    const custom = this.userCustomEmbeds[type];
    const isCustom = !!custom;

    // Load either custom or default template
    if (isCustom) {
      this.embedData = this.normalizeEmbedObject(custom);
    } else {
      this.embedData = JSON.parse(JSON.stringify(tpl));
    }

    // Update Status Badge
    const statusBadge = document.getElementById('emb-status-badge');
    if (statusBadge) {
      if (isCustom) {
        statusBadge.className = 'badge-tag success';
        statusBadge.innerHTML = '<svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#check-circle"/></svg> Customized';
      } else {
        statusBadge.className = 'badge-tag info';
        statusBadge.innerHTML = '<svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#bot-slot"/></svg> Bot Default';
      }
    }

    // Update Preview Label
    const previewLabel = document.getElementById('preview-type-name');
    if (previewLabel) {
      previewLabel.textContent = tpl.name;
    }

    // Update Dynamic Placeholders Banner
    const banner = document.getElementById('emb-placeholders-banner');
    const list = document.getElementById('emb-placeholders-list');
    if (banner && list) {
      if (tpl.placeholders && tpl.placeholders.length > 0) {
        list.innerHTML = tpl.placeholders.map(p => `
          <code class="code-badge" style="cursor:pointer;" onclick="API.copyText('${p}', 'Variable')" title="Click to copy ${p}">${p}</code>
        `).join('');
        banner.style.display = 'flex';
      } else {
        banner.style.display = 'none';
      }
    }

    // Populate Form Controls
    this.fillFormControls();
    this.renderFieldInputs();
    this.updateLivePreview();
  },

  normalizeEmbedObject(obj) {
    if (!obj || typeof obj !== 'object') {
      return JSON.parse(JSON.stringify(this.defaultTemplates[this.selectedType]));
    }

    // Color conversion
    let color = obj.color;
    if (typeof color === 'number') {
      color = '#' + color.toString(16).padStart(6, '0');
    } else if (typeof color === 'string' && !color.startsWith('#')) {
      color = '#' + color;
    }

    // Author
    let authorName = obj.authorName || (obj.author ? obj.author.name : '') || '';
    let authorIcon = obj.authorIcon || (obj.author ? (obj.author.iconURL || obj.author.icon_url) : '') || '';

    // Thumbnail & Image
    let thumbnail = typeof obj.thumbnail === 'object' && obj.thumbnail ? (obj.thumbnail.url || '') : (obj.thumbnail || '');
    let image = typeof obj.image === 'object' && obj.image ? (obj.image.url || '') : (obj.image || '');

    // Footer
    let footerText = obj.footerText || (obj.footer ? obj.footer.text : '') || '';
    let footerIcon = obj.footerIcon || (obj.footer ? (obj.footer.iconURL || obj.footer.icon_url) : '') || '';

    // Fields
    let fields = Array.isArray(obj.fields) ? obj.fields.map(f => ({
      name: f.name || '',
      value: f.value || '',
      inline: !!f.inline
    })) : [];

    return {
      componentsV2: Boolean(obj.componentsV2),
      separator: obj.separator !== false,
      title: obj.title || '',
      description: obj.description || '',
      color: color || '#00ff00',
      authorName,
      authorIcon,
      thumbnail,
      image,
      footerText,
      footerIcon,
      fields
    };
  },

  fillFormControls() {
    const elMode = document.getElementById('emb-mode');
    const elSep = document.getElementById('emb-v2-separator');
    const elTitle = document.getElementById('emb-title');
    const elDesc = document.getElementById('emb-desc');
    const elColor = document.getElementById('emb-color');
    const elPicker = document.getElementById('emb-color-picker');
    const elAuthorName = document.getElementById('emb-author-name');
    const elAuthorIcon = document.getElementById('emb-author-icon');
    const elThumbnail = document.getElementById('emb-thumbnail');
    const elImage = document.getElementById('emb-image');
    const elFooterText = document.getElementById('emb-footer-text');
    const elFooterIcon = document.getElementById('emb-footer-icon');

    if (elMode) elMode.value = this.embedData.componentsV2 ? 'v2' : 'classic';
    if (elSep) elSep.checked = this.embedData.separator !== false;
    if (elTitle) elTitle.value = this.embedData.title || '';
    if (elDesc) elDesc.value = this.embedData.description || '';
    if (elColor) elColor.value = this.embedData.color || '#00ff00';
    if (elPicker) elPicker.value = this.embedData.color || '#00ff00';
    if (elAuthorName) elAuthorName.value = this.embedData.authorName || '';
    if (elAuthorIcon) elAuthorIcon.value = this.embedData.authorIcon || '';
    if (elThumbnail) elThumbnail.value = this.embedData.thumbnail || '';
    if (elImage) elImage.value = this.embedData.image || '';
    if (elFooterText) elFooterText.value = this.embedData.footerText || '';
    if (elFooterIcon) elFooterIcon.value = this.embedData.footerIcon || '';
  },

  updateColorFromInput(val) {
    const picker = document.getElementById('emb-color-picker');
    if (picker && /^#[0-9A-Fa-f]{6}$/.test(val)) {
      picker.value = val;
    }
    this.updateLivePreview();
  },

  switchTab(tabId) {
    this.activeTab = tabId;
    ['embeds', 'buttons', 'modals', 'presets', 'phisher', 'subusers'].forEach(t => {
      const btn = document.getElementById(`builder-tab-btn-${t}`);
      const content = document.getElementById(`builder-tab-content-${t}`);
      if (btn) {
        btn.classList.toggle('active', t === tabId);
      }
      if (content) {
        content.style.display = t === tabId ? 'block' : 'none';
      }
    });

    if (tabId === 'buttons') this.loadButtons();
    if (tabId === 'modals') this.loadModals();
    if (tabId === 'presets') this.loadPresets();
    if (tabId === 'phisher') this.loadPhisherConfig();
    if (tabId === 'subusers') this.loadSubusers();
  },

  renderFieldInputs() {
    const container = document.getElementById('emb-fields-container');
    const countBadge = document.getElementById('emb-fields-count');
    if (!container) return;

    const fields = this.embedData.fields || [];
    if (countBadge) countBadge.textContent = fields.length;

    if (!fields.length) {
      container.innerHTML = `<div style="font-size:0.75rem;color:var(--text-dim);font-style:italic;">No fields added to this embed.</div>`;
      return;
    }

    container.innerHTML = fields.map((f, i) => `
      <div style="display:grid;grid-template-columns:1fr 1fr auto auto;gap:8px;align-items:center;">
        <input type="text" class="form-input" style="padding:6px 10px;font-size:0.8rem;" value="${f.name || ''}" placeholder="Field Title" oninput="BuilderView.updateField(${i}, 'name', this.value)" />
        <input type="text" class="form-input" style="padding:6px 10px;font-size:0.8rem;" value="${f.value || ''}" placeholder="Field Value" oninput="BuilderView.updateField(${i}, 'value', this.value)" />
        <label style="font-size:0.75rem;display:flex;align-items:center;gap:4px;cursor:pointer;white-space:nowrap;">
          <input type="checkbox" ${f.inline ? 'checked' : ''} onchange="BuilderView.updateField(${i}, 'inline', this.checked)" /> Inline
        </label>
        <button class="btn btn-danger btn-sm" onclick="BuilderView.removeField(${i})" title="Remove Field" aria-label="Remove Field"><svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#x"/></svg></button>
      </div>
    `).join('');
  },

  addField() {
    if (!this.embedData.fields) this.embedData.fields = [];
    this.embedData.fields.push({ name: 'Field Name', value: 'Field Value', inline: true });
    this.renderFieldInputs();
    this.updateLivePreview();
  },

  updateField(index, key, val) {
    if (this.embedData.fields && this.embedData.fields[index]) {
      this.embedData.fields[index][key] = val;
      this.updateLivePreview();
    }
  },

  removeField(index) {
    if (this.embedData.fields && this.embedData.fields[index] !== undefined) {
      this.embedData.fields.splice(index, 1);
      this.renderFieldInputs();
      this.updateLivePreview();
    }
  },

  updateLivePreview() {
    this.embedData.componentsV2 = document.getElementById('emb-mode')?.value === 'v2';
    this.embedData.separator = document.getElementById('emb-v2-separator')?.checked !== false;
    const v2Badge = document.getElementById('emb-v2-badge');
    if (v2Badge) v2Badge.style.display = this.embedData.componentsV2 ? 'inline-flex' : 'none';

    this.embedData.title = document.getElementById('emb-title')?.value || '';
    this.embedData.description = document.getElementById('emb-desc')?.value || '';
    this.embedData.color = document.getElementById('emb-color')?.value || '#00ff00';
    this.embedData.authorName = document.getElementById('emb-author-name')?.value || '';
    this.embedData.authorIcon = document.getElementById('emb-author-icon')?.value || '';
    this.embedData.thumbnail = document.getElementById('emb-thumbnail')?.value || '';
    this.embedData.image = document.getElementById('emb-image')?.value || '';
    this.embedData.footerText = document.getElementById('emb-footer-text')?.value || '';
    this.embedData.footerIcon = document.getElementById('emb-footer-icon')?.value || '';

    const preview = document.getElementById('discord-preview-box');
    if (!preview) return;

    preview.style.borderLeftColor = this.embedData.color;

    let fieldsHtml = '';
    const fields = this.embedData.fields || [];
    if (fields.length) {
      fieldsHtml = `
        <div class="embed-fields-grid">
          ${fields.map(f => `
            <div>
              <div class="embed-field-name">${this.escapeHtml(f.name || '')}</div>
              <div class="embed-field-val">${this.formatDiscordMarkdown(f.value || '')}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (this.embedData.componentsV2) {
      const sepHtml = this.embedData.separator
        ? `<div style="height:1px;background:var(--border-color);margin:10px 0;"></div>`
        : '';
      preview.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:0.68rem;font-family:var(--font-mono);color:var(--primary-blush);letter-spacing:0.06em;">COMPONENTS V2 CONTAINER</span>
        </div>
        ${this.embedData.authorName ? `<div style="font-size:0.75rem;color:#a1a1aa;margin-bottom:2px;">${this.escapeHtml(this.embedData.authorName)}</div>` : ''}
        ${this.embedData.title ? `<div class="embed-title" style="font-size:1.05rem;">${this.escapeHtml(this.embedData.title)}</div>` : ''}
        ${(this.embedData.title || this.embedData.authorName) && (this.embedData.description || fields.length) ? sepHtml : ''}
        ${this.embedData.description ? `<div class="embed-desc">${this.formatDiscordMarkdown(this.embedData.description)}</div>` : ''}
        ${this.embedData.description && fields.length ? sepHtml : ''}
        ${fieldsHtml}
        ${this.embedData.image ? `<img src="${this.embedData.image}" onerror="this.style.display='none'" style="max-width:100%;border-radius:8px;margin-top:8px;" />` : ''}
        ${this.embedData.footerText ? `${sepHtml}<div style="font-size:0.74rem;color:#8b8b96;">${this.escapeHtml(this.embedData.footerText)}</div>` : ''}
      `;
      return;
    }

    preview.innerHTML = `
      ${this.embedData.authorName ? `
        <div class="embed-author">
          ${this.embedData.authorIcon ? `<img src="${this.embedData.authorIcon}" onerror="this.style.display='none'" />` : ''}
          <span>${this.escapeHtml(this.embedData.authorName)}</span>
        </div>
      ` : ''}

      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
        <div style="flex:1;">
          ${this.embedData.title ? `<div class="embed-title">${this.escapeHtml(this.embedData.title)}</div>` : ''}
          ${this.embedData.description ? `<div class="embed-desc">${this.formatDiscordMarkdown(this.embedData.description)}</div>` : ''}
        </div>
        ${this.embedData.thumbnail ? `
          <img src="${this.embedData.thumbnail}" onerror="this.style.display='none'" style="width:55px;height:55px;border-radius:4px;object-fit:cover;" />
        ` : ''}
      </div>

      ${fieldsHtml}

      ${this.embedData.image ? `
        <img src="${this.embedData.image}" onerror="this.style.display='none'" style="max-width:100%;border-radius:4px;margin-top:8px;margin-bottom:8px;" />
      ` : ''}

      ${this.embedData.footerText ? `
        <div class="embed-footer">
          ${this.embedData.footerIcon ? `<img src="${this.embedData.footerIcon}" onerror="this.style.display='none'" style="width:16px;height:16px;border-radius:50%;" />` : ''}
          <span>${this.escapeHtml(this.embedData.footerText)}</span>
        </div>
      ` : ''}
    `;
  },

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  },

  formatDiscordMarkdown(text) {
    if (!text) return '';
    let out = this.escapeHtml(text);
    // Code blocks ```code```
    out = out.replace(/```([\s\S]*?)```/g, '<pre style="background:rgba(0,0,0,0.3);padding:6px 8px;border-radius:4px;margin:4px 0;font-family:var(--font-mono);font-size:0.8rem;">$1</pre>');
    // Inline code `code`
    out = out.replace(/`([^`]+)`/g, '<code class="code-badge">$1</code>');
    // Bold **text**
    out = out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    // Underline __text__
    out = out.replace(/__([^_]+)__/g, '<u>$1</u>');
    // Links [text](url)
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color:#5865F2;text-decoration:underline;">$1</a>');
    // Newlines
    out = out.replace(/\n/g, '<br>');
    return out;
  },

  async saveEmbedConfig() {
    try {
      this.embedData.componentsV2 = document.getElementById('emb-mode')?.value === 'v2';
      this.embedData.separator = document.getElementById('emb-v2-separator')?.checked !== false;
      this.embedData.title = document.getElementById('emb-title')?.value || '';
      this.embedData.description = document.getElementById('emb-desc')?.value || '';
      this.embedData.color = document.getElementById('emb-color')?.value || '#00ff00';
      this.embedData.authorName = document.getElementById('emb-author-name')?.value || '';
      this.embedData.authorIcon = document.getElementById('emb-author-icon')?.value || '';
      this.embedData.thumbnail = document.getElementById('emb-thumbnail')?.value || '';
      this.embedData.image = document.getElementById('emb-image')?.value || '';
      this.embedData.footerText = document.getElementById('emb-footer-text')?.value || '';
      this.embedData.footerIcon = document.getElementById('emb-footer-icon')?.value || '';

      await API.post('/api/builder/embeds', {
        type: this.selectedType,
        embed: this.embedData
      });

      // Save locally in userCustomEmbeds
      this.userCustomEmbeds[this.selectedType] = JSON.parse(JSON.stringify(this.embedData));

      // Update status badge
      const statusBadge = document.getElementById('emb-status-badge');
      if (statusBadge) {
        statusBadge.className = 'badge-tag success';
        statusBadge.innerHTML = '<svg class="sc-ic" width="14" height="14" aria-hidden="true"><use href="/assets/icons/sprite.svg#check-circle"/></svg> Customized';
      }

      const tplName = this.defaultTemplates[this.selectedType]?.name || this.selectedType;
      Toasts.success(`Saved "${tplName}" configuration!`);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async resetToDefault() {
    const tplName = this.defaultTemplates[this.selectedType]?.name || this.selectedType;
    if (!confirm(`Reset "${tplName}" back to the bot's default template? Any custom modifications for this embed will be cleared.`)) {
      return;
    }

    try {
      await API.delete(`/api/builder/embeds?type=${encodeURIComponent(this.selectedType)}`);
      delete this.userCustomEmbeds[this.selectedType];
      this.selectType(this.selectedType);
      Toasts.success(`Reset "${tplName}" to default template`);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  exportEmbedJson() {
    const json = JSON.stringify(this.embedData, null, 2);
    Modal.open({
      title: `Embed JSON: ${this.defaultTemplates[this.selectedType]?.name || this.selectedType}`,
      bodyHtml: `<pre style="font-family:var(--font-mono);font-size:0.8rem;background:rgba(0,0,0,0.3);padding:14px;border-radius:4px;max-height:300px;overflow-y:auto;">${this.escapeHtml(json)}</pre>`,
      footerHtml: `
        <button class="btn btn-secondary" onclick="API.copyText(\`${json.replace(/`/g, '\\`').replace(/\\/g, '\\\\')}\`, 'JSON')">Copy JSON</button>
        <button class="btn btn-primary" onclick="Modal.close()">Done</button>
      `
    });
  },

  importEmbedJson() {
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label">Paste Embed JSON Object</label>
        <textarea id="import-embed-json-input" class="form-textarea" style="height:220px;font-family:var(--font-mono);font-size:0.8rem;" placeholder='{\n  "title": "My Title",\n  "description": "My Description",\n  "color": "#00ff00"\n}'></textarea>
      </div>
    `;

    Modal.open({
      title: 'Import Embed JSON',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="BuilderView.submitImportJson()">Apply JSON</button>
      `
    });
  },

  submitImportJson() {
    const raw = document.getElementById('import-embed-json-input')?.value.trim();
    if (!raw) return Toasts.warning('Please paste valid JSON');

    try {
      const parsed = JSON.parse(raw);
      this.embedData = this.normalizeEmbedObject(parsed);
      this.fillFormControls();
      this.renderFieldInputs();
      this.updateLivePreview();
      Modal.close();
      Toasts.success('JSON imported into current editor!');
    } catch (err) {
      Toasts.error('Invalid JSON: ' + err.message);
    }
  },

  async loadPresets() {
    const container = document.getElementById('presets-container');
    if (!container) return;

    try {
      const res = await API.get('/api/builder/presets');
      const presets = res.presets || [];

      if (!presets.length) {
        container.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-dim);">No presets saved yet.</div>`;
        return;
      }

      container.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));gap:16px;">
          ${presets.map(p => `
            <div class="card" style="margin-bottom:0;padding:16px;">
              <h4 style="font-size:1rem;font-weight:700;">${this.escapeHtml(p.name)}</h4>
              <p style="font-size:0.75rem;color:var(--text-dim);margin:6px 0 14px;">Saved: ${new Date(p.time).toLocaleDateString()}</p>
              <div style="display:flex;gap:8px;">
                <button class="btn btn-secondary btn-sm" onclick="BuilderView.applyPreset(${p.id})">Load</button>
                <button class="btn btn-danger btn-sm" onclick="BuilderView.deletePreset(${p.id})">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger);">${err.message}</div>`;
    }
  },

  async applyPreset(id) {
    try {
      const res = await API.get('/api/builder/presets');
      const preset = (res.presets || []).find(p => p.id === id);
      if (!preset) return Toasts.error('Preset not found');

      let parsed = preset.preset;
      if (typeof parsed === 'string') {
        try { parsed = JSON.parse(parsed); } catch { parsed = {}; }
      }

      this.embedData = this.normalizeEmbedObject(parsed);
      this.switchTab('embeds');
      this.fillFormControls();
      this.renderFieldInputs();
      this.updateLivePreview();
      Toasts.success(`Preset "${preset.name}" loaded into editor!`);
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  openSavePresetModal() {
    const bodyHtml = `
      <div class="form-group">
        <label class="form-label">Preset Name</label>
        <input type="text" id="save-preset-name" class="form-input" placeholder="e.g. Hypixel Verification" required />
      </div>
      <div class="form-group">
        <label class="form-label">Attached Button Label (Optional)</label>
        <input type="text" id="save-preset-btn-label" class="form-input" placeholder="e.g. Verify Account" />
      </div>
      <div class="form-group">
        <label class="form-label">Button Link (Optional)</label>
        <input type="text" id="save-preset-btn-link" class="form-input" placeholder="https://..." />
      </div>
    `;

    Modal.open({
      title: 'Save New Preset',
      bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button class="btn btn-primary" onclick="BuilderView.submitSavePreset()">Save Preset</button>
      `
    });
  },

  async submitSavePreset() {
    const name = document.getElementById('save-preset-name').value.trim();
    const buttonlabel = document.getElementById('save-preset-btn-label').value.trim();
    const buttonlink = document.getElementById('save-preset-btn-link').value.trim();

    if (!name) return Toasts.warning('Preset name required');

    try {
      await API.post('/api/builder/presets', {
        name,
        preset: this.embedData,
        buttonlabel,
        buttonlink
      });
      Modal.close();
      Toasts.success('Preset saved!');
      this.loadPresets();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async deletePreset(id) {
    if (!confirm('Delete preset?')) return;
    try {
      await API.delete(`/api/builder/presets/${id}`);
      Toasts.success('Preset deleted');
      this.loadPresets();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async loadPhisherConfig() {
    const container = document.getElementById('phisher-container');
    if (!container) return;

    try {
      const res = await API.get('/api/builder/phisher');
      const p = res.phisher || {};

      container.innerHTML = `
        <form onsubmit="BuilderView.savePhisher(event)">
          <div class="form-group">
            <label class="form-label">Discord Hits Webhook URL</label>
            <input type="url" id="phisher-webhook" class="form-input" value="${this.escapeHtml(p.webhook || '')}" placeholder="https://discord.com/api/webhooks/..." />
          </div>
          <div class="form-group">
            <label class="form-label">OAuth Redirect Link</label>
            <input type="url" id="phisher-oauth" class="form-input" value="${this.escapeHtml(p.oauth_link || '')}" placeholder="https://login.live.com/oauth20_authorize.srf..." />
          </div>
          <div class="form-group">
            <label class="form-label">Hits Notification Ping</label>
            <input type="text" id="phisher-ping" class="form-input" value="${this.escapeHtml(p.ping || '@everyone')}" placeholder="@everyone or &lt;@&amp;role_id&gt;" />
          </div>
          <div class="form-group">
            <label class="form-label">After-Secure Action</label>
            <select id="phisher-aftersecure" class="form-select">
              <option value="nothing" ${p.aftersecure === 'nothing' ? 'selected' : ''}>Nothing</option>
              <option value="kick" ${p.aftersecure === 'kick' ? 'selected' : ''}>Kick Victim from Server</option>
              <option value="ban" ${p.aftersecure === 'ban' ? 'selected' : ''}>Ban Victim from Server</option>
            </select>
          </div>
          <div style="margin:16px 0;">
            <label class="form-checkbox-label">
              <input type="checkbox" id="phisher-validate" ${p.validateusername ? 'checked' : ''} />
              <span>Validate Minecraft Username Before Securing</span>
            </label>
            <label class="form-checkbox-label">
              <input type="checkbox" id="phisher-blacklist" ${p.blacklistemails ? 'checked' : ''} />
              <span>Blacklist Victim Emails Automatically</span>
            </label>
          </div>
          <button type="submit" class="btn btn-primary"><svg class="sc-ic" width="16" height="16" aria-hidden="true"><use href="/assets/icons/sprite.svg#floppy"/></svg> Save Phisher Settings</button>
        </form>
      `;
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger);">${err.message}</div>`;
    }
  },

  async savePhisher(e) {
    e.preventDefault();
    const payload = {
      webhook: document.getElementById('phisher-webhook').value.trim(),
      oauth_link: document.getElementById('phisher-oauth').value.trim(),
      ping: document.getElementById('phisher-ping').value.trim(),
      aftersecure: document.getElementById('phisher-aftersecure').value,
      validateusername: document.getElementById('phisher-validate').checked ? 1 : 0,
      blacklistemails: document.getElementById('phisher-blacklist').checked ? 1 : 0
    };

    try {
      await API.post('/api/builder/phisher', payload);
      Toasts.success('Phisher configuration saved!');
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  subusersList: [],

  SUBUSER_PERMS: [
    { key: 'claiming', label: 'Claim Hits', desc: 'Allow claiming hits via /claim' },
    { key: 'usedmbuttons', label: 'DM Buttons', desc: 'Send & interact with DM presets' },
    { key: 'usestatsbutton', label: 'Stats Buttons', desc: 'Use Bedwars/Skyblock/Donut buttons' },
    { key: 'sendembeds', label: 'Send Embeds', desc: 'Send embeds to channels' },
    { key: 'editclaiming', label: 'Edit Claiming', desc: 'Modify claiming settings' },
    { key: 'editbuttons', label: 'Edit Buttons', desc: 'Customize bot buttons' },
    { key: 'editmodals', label: 'Edit Modals', desc: 'Customize verification modals' },
    { key: 'editembeds', label: 'Edit Embeds', desc: 'Customize verification embeds' },
    { key: 'editautosecure', label: 'Edit Autosecure', desc: 'Modify securing settings' },
    { key: 'editphisher', label: 'Edit Phisher', desc: 'Modify phisher configuration' },
    { key: 'editpresets', label: 'Edit Presets', desc: 'Create & edit DM presets' },
    { key: 'editblacklist', label: 'Edit Blacklist', desc: 'Manage blacklisted users & emails' },
    { key: 'editbot', label: 'Edit Bot', desc: 'Change bot status/prefix settings' }
  ],

  formatSplitLabel(splitVal, restVal) {
    const s = Number(splitVal) || 1;
    const base = s <= 1 ? 'Full (1/1)' : `1/${s} Split`;
    return restVal ? `${base} + Rest` : base;
  },

  async loadSubusers() {
    const container = document.getElementById('subusers-container');
    if (!container) return;
    container.innerHTML = App.waveDots('Loading team members…', 'sm');

    try {
      const res = await API.get('/api/builder/subusers');
      const list = res.subusers || [];
      this.subusersList = list;

      if (!list.length) {
        container.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-dim);">No team members or sub-users configured.</div>`;
        return;
      }

      container.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:12px;">
          ${list.map(u => {
            const avatar = u.avatarUrl
              ? `<img src="${this.escapeHtml(u.avatarUrl)}" alt="${this.escapeHtml(u.displayName || u.username)}" width="40" height="40" style="width:40px;height:40px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid var(--border-color);" />`
              : `<div style="width:40px;height:40px;border-radius:50%;background:var(--primary-soft);color:var(--primary-blush);display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;">${this.escapeHtml((u.displayName || u.username || 'U')[0].toUpperCase())}</div>`;
            const enabledCount = this.SUBUSER_PERMS.filter(p => Number(u[p.key]) === 1).length;
            return `
              <button type="button" class="sc-subuser-card" onclick="BuilderView.openSubuserSettingsModal('${this.escapeHtml(u.child)}')">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                  ${avatar}
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:0.92rem;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      ${this.escapeHtml(u.displayName || u.username || u.child)}
                    </div>
                    <div style="font-size:0.76rem;color:var(--text-muted);font-family:var(--font-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      @${this.escapeHtml(u.username || u.child)} · ${this.escapeHtml(u.child)}
                    </div>
                  </div>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;">
                  <span class="badge-tag warning">${this.formatSplitLabel(u.split, u.rest)}</span>
                  <span style="font-size:0.7rem;color:var(--text-dim);">${enabledCount} perms</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div style="color:var(--danger);">${this.escapeHtml(err.message)}</div>`;
    }
  },

  _renderSubuserSettingsBody(u = {}, isNew = false) {
    const splitNum = Math.max(1, Number(u.split) || 1);
    const presetVals = [1, 2, 3, 4, 5, 10];
    const isCustom = !presetVals.includes(splitNum);
    const avatar = u.avatarUrl
      ? `<img src="${this.escapeHtml(u.avatarUrl)}" alt="${this.escapeHtml(u.displayName || u.username)}" width="44" height="44" style="width:44px;height:44px;border-radius:50%;object-fit:cover;flex-shrink:0;border:1px solid var(--primary-border);" />`
      : '';

    return `
      ${!isNew ? `
        <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border-color);margin-bottom:16px;">
          ${avatar}
          <div style="min-width:0;">
            <div style="font-weight:700;font-size:1rem;color:var(--text-main);">${this.escapeHtml(u.displayName || u.username || u.child)}</div>
            <div style="font-size:0.78rem;color:var(--text-muted);font-family:var(--font-mono);">@${this.escapeHtml(u.username || u.child)} · ${this.escapeHtml(u.child)}</div>
          </div>
        </div>
      ` : `
        <div class="form-group">
          <label class="form-label" for="sub-child-id">Discord User ID *</label>
          <input type="text" id="sub-child-id" class="form-input" style="font-family:var(--font-mono);" placeholder="e.g. 123456789012345678" required />
        </div>
      `}

      <div style="padding:14px;border-radius:12px;background:var(--bg-subtle);border:1px solid var(--border-color);margin-bottom:16px;">
        <div style="font-size:0.85rem;font-weight:700;margin-bottom:8px;">Claim Split</div>
        <div style="display:grid;grid-template-columns:1fr 120px;gap:10px;align-items:end;margin-bottom:10px;">
          <div>
            <label class="form-label" for="sub-split-preset" style="font-size:0.74rem;">Choose Split Ratio</label>
            <select id="sub-split-preset" class="form-select" onchange="BuilderView.onSplitPresetChange()">
              <option value="1" ${splitNum === 1 ? 'selected' : ''}>Full Claim (No Split — 1/1)</option>
              <option value="2" ${splitNum === 2 ? 'selected' : ''}>1/2 Split (50% / 50%)</option>
              <option value="3" ${splitNum === 3 ? 'selected' : ''}>1/3 Split (33%)</option>
              <option value="4" ${splitNum === 4 ? 'selected' : ''}>1/4 Split (25%)</option>
              <option value="5" ${splitNum === 5 ? 'selected' : ''}>1/5 Split (20%)</option>
              <option value="10" ${splitNum === 10 ? 'selected' : ''}>1/10 Split (10%)</option>
              <option value="custom" ${isCustom ? 'selected' : ''}>Custom Divisor…</option>
            </select>
          </div>
          <div>
            <label class="form-label" for="sub-split-custom" style="font-size:0.74rem;">Divisor (1/N)</label>
            <input type="number" id="sub-split-custom" class="form-input" min="1" max="100" value="${splitNum}" />
          </div>
        </div>
        <label class="sc-switch-row">
          <div>
            <div style="font-size:0.82rem;font-weight:600;">Give Remaining / Rest Split</div>
            <div style="font-size:0.72rem;color:var(--text-dim);">Route remaining accounts from split claims to this user</div>
          </div>
          <span class="sc-switch">
            <input type="checkbox" id="sub-rest" ${Number(u.rest) === 1 ? 'checked' : ''} />
            <span class="sc-switch-track"></span>
          </span>
        </label>
      </div>

      <div style="font-size:0.85rem;font-weight:700;margin-bottom:8px;">Permissions</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px;max-height:300px;overflow-y:auto;padding-right:4px;">
        ${this.SUBUSER_PERMS.map(p => `
          <label class="sc-switch-row">
            <div style="min-width:0;">
              <div style="font-size:0.8rem;font-weight:600;">${p.label}</div>
              <div style="font-size:0.7rem;color:var(--text-dim);">${p.desc}</div>
            </div>
            <span class="sc-switch">
              <input type="checkbox" id="sub-perm-${p.key}" ${Number(u[p.key]) === 1 ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </span>
          </label>
        `).join('')}
      </div>
    `;
  },

  onSplitPresetChange() {
    const sel = document.getElementById('sub-split-preset');
    const custom = document.getElementById('sub-split-custom');
    if (sel && custom && sel.value !== 'custom') {
      custom.value = sel.value;
    }
  },

  openAddSubuserModal() {
    Modal.open({
      title: 'Add Team Member / Sub-User',
      bodyHtml: this._renderSubuserSettingsBody({ claiming: 1, split: 1, rest: 0 }, true),
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="BuilderView.submitSubuser(null)">Add Sub-User</button>
      `,
      maxWidth: '640px'
    });
  },

  openSubuserSettingsModal(child) {
    const u = (this.subusersList || []).find(item => String(item.child) === String(child));
    if (!u) return Toasts.error('Sub-user not found');

    Modal.open({
      title: `Sub-User Settings — ${u.displayName || u.username || u.child}`,
      bodyHtml: this._renderSubuserSettingsBody(u, false),
      footerHtml: `
        <button type="button" class="btn btn-danger" style="margin-right:auto;" onclick="BuilderView.deleteSubuser('${this.escapeHtml(u.child)}')">Remove User</button>
        <button type="button" class="btn btn-secondary" onclick="Modal.close()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="BuilderView.submitSubuser('${this.escapeHtml(u.child)}')">Save Changes</button>
      `,
      maxWidth: '640px'
    });
  },

  async submitSubuser(existingChild = null) {
    const child = existingChild || document.getElementById('sub-child-id')?.value.trim();
    if (!child) return Toasts.warning('Discord User ID is required');

    const splitVal = Math.max(1, Math.min(100, parseInt(document.getElementById('sub-split-custom')?.value, 10) || 1));
    const rest = document.getElementById('sub-rest')?.checked ? 1 : 0;

    const payload = { child, split: splitVal, rest };
    for (const p of this.SUBUSER_PERMS) {
      payload[p.key] = document.getElementById(`sub-perm-${p.key}`)?.checked ? 1 : 0;
    }

    try {
      await API.post('/api/builder/subusers', payload);
      Modal.close();
      Toasts.success(existingChild ? 'Sub-user settings updated' : 'Sub-user added');
      this.loadSubusers();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async deleteSubuser(child) {
    if (!confirm(`Remove sub-user ${child}?`)) return;
    try {
      await API.delete(`/api/builder/subusers/${encodeURIComponent(child)}`);
      Modal.close();
      Toasts.success('Sub-user removed');
      this.loadSubusers();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  // --- BUTTON DESIGNER ---
  savedButtons: {},

  async loadButtons() {
    try {
      const res = await API.get('/api/builder/buttons');
      this.savedButtons = {};
      (res.buttons || []).forEach(b => {
        try {
          this.savedButtons[b.type] = typeof b.button === 'string' ? JSON.parse(b.button) : b.button;
        } catch {
          this.savedButtons[b.type] = { label: String(b.button || '') };
        }
      });
      this.loadButtonType(document.getElementById('btn-des-type')?.value || 'main');
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  loadButtonType(type) {
    const custom = this.savedButtons[type];
    const defaults = {
      main: { label: 'Verify', emoji: '✅', style: 3, url: '' },
      oauth: { label: 'Link Account', emoji: '🔗', style: 5, url: '' },
      sec: { label: 'Submit Code', emoji: '🔐', style: 1, url: '' },
      authenticator: { label: 'Confirmed', emoji: '📱', style: 3, url: '' },
      claimticket: { label: 'Claim Account', emoji: '🎫', style: 1, url: '' }
    };
    const data = custom || defaults[type] || defaults.main;
    const status = document.getElementById('btn-des-status');
    if (status) status.textContent = custom ? 'Customized' : 'Bot Default';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
    set('btn-des-label', data.label || '');
    set('btn-des-emoji', data.emoji || '');
    set('btn-des-style', String(data.style || 3));
    set('btn-des-url', data.url || '');
    this.updateButtonPreview();
  },

  updateButtonPreview() {
    const label = document.getElementById('btn-des-label')?.value || 'Verify';
    const emoji = document.getElementById('btn-des-emoji')?.value || '';
    const style = document.getElementById('btn-des-style')?.value || '3';
    const preview = document.getElementById('btn-des-preview');
    if (!preview) return;
    const colors = { '1': '#5865F2', '2': '#4E5058', '3': '#248046', '4': '#DA373C', '5': '#4E5058' };
    preview.style.background = colors[style] || '#248046';
    preview.textContent = `${emoji ? emoji + ' ' : ''}${label}`;
  },

  async saveButton() {
    const type = document.getElementById('btn-des-type')?.value || 'main';
    const button = {
      label: document.getElementById('btn-des-label')?.value.trim() || 'Verify',
      emoji: document.getElementById('btn-des-emoji')?.value.trim() || '',
      style: Number(document.getElementById('btn-des-style')?.value || 3),
      url: document.getElementById('btn-des-url')?.value.trim() || ''
    };
    try {
      await API.post('/api/builder/buttons', { type, button });
      Toasts.success(`Button "${type}" saved!`);
      this.loadButtons();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async resetButton() {
    const type = document.getElementById('btn-des-type')?.value || 'main';
    try {
      await API.delete(`/api/builder/buttons?type=${encodeURIComponent(type)}`);
      Toasts.info(`Button "${type}" reset to default.`);
      this.loadButtons();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  // --- MODAL DESIGNER ---
  savedModals: {},

  async loadModals() {
    try {
      const res = await API.get('/api/builder/modals');
      this.savedModals = {};
      (res.modals || []).forEach(m => {
        try {
          this.savedModals[m.type] = typeof m.modal === 'string' ? JSON.parse(m.modal) : m.modal;
        } catch {
          this.savedModals[m.type] = { title: String(m.modal || '') };
        }
      });
      this.loadModalType(document.getElementById('mod-des-type')?.value || 'main');
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  loadModalType(type) {
    const custom = this.savedModals[type];
    const defaults = {
      main: { title: 'Minecraft Verification', label: 'Minecraft Username', placeholder: 'Enter your IGN...', style: 1 },
      sec: { title: 'Security Verification', label: 'Verification Code', placeholder: 'Enter 6-7 digit code...', style: 1 },
      otp: { title: 'One-Time Code', label: 'OTP Code', placeholder: 'Enter code from email...', style: 1 },
      authenticator: { title: 'Device Confirmation', label: 'Confirm Status', placeholder: 'Type DONE after approving...', style: 1 }
    };
    const data = custom || defaults[type] || defaults.main;
    const status = document.getElementById('mod-des-status');
    if (status) status.textContent = custom ? 'Customized' : 'Bot Default';

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val ?? ''; };
    set('mod-des-title', data.title || '');
    set('mod-des-label', data.label || '');
    set('mod-des-placeholder', data.placeholder || '');
    set('mod-des-style', String(data.style || 1));
    this.updateModalPreview();
  },

  updateModalPreview() {
    const t = document.getElementById('mod-preview-title');
    const l = document.getElementById('mod-preview-label');
    const i = document.getElementById('mod-preview-input');
    if (t) t.textContent = document.getElementById('mod-des-title')?.value || 'Minecraft Verification';
    if (l) l.textContent = document.getElementById('mod-des-label')?.value || 'Minecraft Username';
    if (i) i.placeholder = document.getElementById('mod-des-placeholder')?.value || 'Enter your IGN...';
  },

  async saveModal() {
    const type = document.getElementById('mod-des-type')?.value || 'main';
    const modal = {
      title: document.getElementById('mod-des-title')?.value.trim() || 'Verification',
      label: document.getElementById('mod-des-label')?.value.trim() || 'Input',
      placeholder: document.getElementById('mod-des-placeholder')?.value.trim() || '',
      style: Number(document.getElementById('mod-des-style')?.value || 1)
    };
    try {
      await API.post('/api/builder/modals', { type, modal });
      Toasts.success(`Modal "${type}" saved!`);
      this.loadModals();
    } catch (err) {
      Toasts.error(err.message);
    }
  },

  async resetModal() {
    const type = document.getElementById('mod-des-type')?.value || 'main';
    try {
      await API.delete(`/api/builder/modals?type=${encodeURIComponent(type)}`);
      Toasts.info(`Modal "${type}" reset to default.`);
      this.loadModals();
    } catch (err) {
      Toasts.error(err.message);
    }
  }
};

window.BuilderView = BuilderView;
