const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { query, get, run, getConfig } = require('../db');

function generateKey(prefix = 'Exo-') {
  return `${prefix}${crypto.randomBytes(8).toString('hex')}`;
}

// Get license status
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const isUserOwner = req.user.isAdmin;

    const licenseInfo = get('SELECT * FROM usedLicenses WHERE user_id = ?', [userId]);
    const slotsRow = get('SELECT slots FROM slots WHERE user_id = ?', [userId]);
    const lbRow = get('SELECT networth, amount FROM leaderboard WHERE user_id = ?', [userId]);

    const botSlots = slotsRow?.slots || 1;
    const securedCount = lbRow?.amount || 0;
    const totalNetworth = lbRow?.networth || 0;

    let expiresAt = null;
    let isExpired = false;
    let daysRemaining = null;

    if (licenseInfo?.expiry) {
      try {
        const expEpoch = parseInt(licenseInfo.expiry, 10);
        const d = new Date(expEpoch);
        if (!isNaN(d.getTime()) && expEpoch < 8640000000000000) {
          expiresAt = d.toISOString();
          const diffMs = expEpoch - Date.now();
          isExpired = diffMs <= 0;
          daysRemaining = (diffMs / (1000 * 60 * 60 * 24)).toFixed(1);
        } else {
          expiresAt = 'Lifetime';
          daysRemaining = 'Lifetime';
        }
      } catch (e) {
        expiresAt = 'Lifetime';
        daysRemaining = 'Lifetime';
      }
    }

    res.json({
      success: true,
      data: {
        userId,
        isOwner: isUserOwner,
        hasLicense: !!licenseInfo || isUserOwner,
        licenseKey: licenseInfo?.license || (isUserOwner ? 'LIFETIME_OWNER_ACCESS' : null),
        isTrial: licenseInfo?.istrial === 1,
        expiresAt,
        isExpired,
        daysRemaining: isUserOwner ? 'Lifetime' : daysRemaining,
        botSlots,
        securedCount,
        totalNetworth
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Redeem license key
router.post('/redeem', (req, res) => {
  try {
    const userId = req.user.id;
    const { key } = req.body;

    if (!key || !key.trim()) {
      return res.status(400).json({ success: false, error: 'License key is required' });
    }

    const cleanKey = key.trim();

    // Check if key is available in licenses table
    const availableKey = get('SELECT * FROM licenses WHERE license = ?', [cleanKey]);

    if (!availableKey) {
      // Check if already used
      const alreadyUsed = get('SELECT * FROM usedLicenses WHERE license = ?', [cleanKey]);
      if (alreadyUsed) {
        return res.status(400).json({ success: false, error: 'This license key has already been redeemed!' });
      }
      return res.status(404).json({ success: false, error: 'Invalid license key.' });
    }

    // Calculate duration in milliseconds
    let durationDays = 30; // default 30 days
    if (availableKey.duration) {
      const dur = parseInt(availableKey.duration, 10);
      if (!isNaN(dur) && dur > 0) durationDays = dur;
    }

    const expiryTime = String(Date.now() + (durationDays * 24 * 60 * 60 * 1000));

    // Remove from unredeemed
    run('DELETE FROM licenses WHERE license = ?', [cleanKey]);

    // Check existing license
    const existing = get('SELECT * FROM usedLicenses WHERE user_id = ?', [userId]);
    if (existing) {
      // Extend expiry
      const currentExp = parseInt(existing.expiry, 10);
      const base = currentExp > Date.now() ? currentExp : Date.now();
      const newExp = String(base + (durationDays * 24 * 60 * 60 * 1000));
      run('UPDATE usedLicenses SET expiry = ?, license = ?, istrial = 0 WHERE user_id = ?', [newExp, cleanKey, userId]);
    } else {
      run(
        'INSERT INTO usedLicenses (license, user_id, expiry, istrial) VALUES (?, ?, ?, 0)',
        [cleanKey, userId, expiryTime]
      );
    }

    // Ensure slot exists
    const slotCheck = get('SELECT slots FROM slots WHERE user_id = ?', [userId]);
    if (!slotCheck) {
      run('INSERT INTO slots (user_id, slots) VALUES (?, 1)', [userId]);
    }

    res.json({
      success: true,
      message: `License successfully redeemed! Added ${durationDays} days.`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Claim free trial
router.post('/trial', (req, res) => {
  try {
    const userId = req.user.id;

    // Check if user already claimed trial
    const claimed = get('SELECT trial FROM trial WHERE user_id = ?', [userId]);
    if (claimed) {
      return res.status(400).json({ success: false, error: 'You have already claimed your free trial!' });
    }

    const trialKey = generateKey('ExoTrial-');
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    const expiry = String(Date.now() + twelveHoursMs);

    run('INSERT INTO trial (user_id, trial) VALUES (?, "1")', [userId]);

    const existingLicense = get('SELECT * FROM usedLicenses WHERE user_id = ?', [userId]);
    if (!existingLicense) {
      run(
        'INSERT INTO usedLicenses (license, user_id, expiry, istrial) VALUES (?, ?, ?, 1)',
        [trialKey, userId, expiry]
      );
    }

    // Give 1 slot
    const slotCheck = get('SELECT slots FROM slots WHERE user_id = ?', [userId]);
    if (!slotCheck) {
      run('INSERT INTO slots (user_id, slots) VALUES (?, 1)', [userId]);
    }

    res.json({
      success: true,
      message: '12-Hour Free Trial activated!',
      key: trialKey
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Recover / Transfer account data using the old account's license key (prevents impersonation)
router.post('/recover', (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { oldUserId, licenseKey, targetUserId } = req.body || {};

    const cleanKey = licenseKey ? String(licenseKey).trim() : '';
    const cleanOldId = oldUserId ? String(oldUserId).trim() : '';
    const toUser = (targetUserId && req.user.isAdmin) ? String(targetUserId).trim() : currentUserId;

    if (!cleanKey) {
      return res.status(400).json({ success: false, error: 'Old account license key is required to verify ownership' });
    }

    const licRow = get('SELECT user_id, license, expiry FROM usedLicenses WHERE license = ?', [cleanKey]);
    if (!licRow || !licRow.user_id) {
      return res.status(404).json({ success: false, error: 'License key not found or not linked to any account' });
    }

    const verifiedOldUser = String(licRow.user_id).trim();
    if (cleanOldId && cleanOldId !== verifiedOldUser) {
      return res.status(403).json({ success: false, error: 'License key does not match the specified old User ID' });
    }

    if (verifiedOldUser === toUser) {
      return res.status(400).json({ success: false, error: 'This license is already on your current account' });
    }

    const cfg = getConfig();
    if (Array.isArray(cfg.owners) && cfg.owners.includes(verifiedOldUser) && !req.user.isAdmin) {
      return res.status(403).json({ success: false, error: 'Cannot transfer an owner account' });
    }

    const newLicenseKey = generateKey(cfg.footer1 ? `${cfg.footer1}-` : 'secured-');

    // Transfer all data & rotate license key atomically from verifiedOldUser to toUser
    run('UPDATE accounts SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE accountsbyuser SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE usedLicenses SET user_id = ?, license = ? WHERE license = ?', [toUser, newLicenseKey, cleanKey]);
    run('UPDATE usedLicenses SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE slots SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE leaderboard SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE autosecure SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE profiles SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);
    run('UPDATE settings SET user_id = ? WHERE user_id = ?', [toUser, verifiedOldUser]);

    res.json({
      success: true,
      message: `Verified license and transferred all data from ${verifiedOldUser} to ${toUser}!`,
      data: {
        newLicenseKey,
        expiresAt: licRow.expiry ? Number(licRow.expiry) : null
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

const PURCHASE_PLANS = [
  {
    id: 'monthly',
    name: 'Monthly',
    durationDays: 30,
    priceUsd: 10,
    badge: '30 Days',
    features: ['30 days full autosecure access', 'Webmail & OTP extraction', '1 concurrent bot slot', 'Passcode account sharing']
  },
  {
    id: 'quarterly',
    name: 'Quarterly',
    durationDays: 90,
    priceUsd: 25,
    badge: 'Popular',
    features: ['90 days full autosecure access', 'Priority proxy & checker tools', '2 concurrent bot slots', 'Discord OAuth & embed designer']
  },
  {
    id: 'yearly',
    name: 'Yearly',
    durationDays: 365,
    priceUsd: 90,
    badge: 'Best Value',
    features: ['365 days full autosecure access', '3 concurrent bot slots', 'All securing & webmail modules', 'Priority support']
  },
  {
    id: 'lifetime',
    name: 'Lifetime',
    durationDays: 36500,
    priceUsd: 120,
    badge: 'Permanent',
    features: ['Lifetime access & updates', '5 concurrent bot slots', 'All securing & webmail modules', 'Priority support']
  }
];

const API_PLANS = [
  {
    id: 'api_starter',
    name: 'API Starter',
    durationDays: 30,
    priceUsd: 12,
    rateLimitPerMin: 60,
    badge: '60 / min',
    features: ['60 requests / minute', '500 requests / day', '10,000 requests / month', 'Full v1 verify, secure & tools']
  },
  {
    id: 'api_pro',
    name: 'API Pro',
    durationDays: 30,
    priceUsd: 30,
    rateLimitPerMin: 120,
    badge: '120 / min',
    features: ['120 requests / minute', '5,000 requests / day', '100,000 requests / month', 'Async bulk jobs & webmail API']
  },
  {
    id: 'api_enterprise',
    name: 'API Enterprise',
    durationDays: 30,
    priceUsd: 75,
    rateLimitPerMin: 300,
    badge: '300 / min',
    features: ['300 requests / minute', '50,000 requests / day', '1,000,000 requests / month', 'Dedicated queue priority']
  }
];

const BOT_SLOT_DURATIONS = [
  { id: 'slot_30d', name: '30 Days', durationDays: 30, pricePerSlotUsd: 5, badge: 'Monthly' },
  { id: 'slot_90d', name: '90 Days', durationDays: 90, pricePerSlotUsd: 12, badge: 'Save 20%' },
  { id: 'slot_365d', name: '365 Days', durationDays: 365, pricePerSlotUsd: 40, badge: 'Save 33%' },
  { id: 'slot_lifetime', name: 'Lifetime', durationDays: 36500, pricePerSlotUsd: 60, badge: 'Permanent' }
];

router.get('/plans', (req, res) => {
  const cfg = getConfig();
  const discordUrl = cfg.discordServer && cfg.discordServer !== 'https://discord.gg/' ? cfg.discordServer : (cfg.shoplink || cfg.discordServer || 'https://discord.gg/');
  res.json({
    success: true,
    data: {
      plans: PURCHASE_PLANS,
      apiPlans: API_PLANS,
      slotDurations: BOT_SLOT_DURATIONS,
      discordServer: discordUrl,
      shopLink: cfg.shoplink || null
    }
  });
});

router.get('/orders', (req, res) => {
  try {
    const rows = query(
      'SELECT id, order_ref, plan_id, plan_name, amount_usd, status, created_at FROM purchase_orders WHERE user_id = ? OR web_user_id = ? ORDER BY id DESC LIMIT 20',
      [req.user.id, req.user.webUserId]
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/order', (req, res) => {
  try {
    const { planId, durationMonths = 1, slotCount = 1 } = req.body || {};
    const autosecurePlan = PURCHASE_PLANS.find(p => p.id === planId);
    const apiPlan = API_PLANS.find(p => p.id === planId);
    const slotPlan = BOT_SLOT_DURATIONS.find(p => p.id === planId);

    if (!autosecurePlan && !apiPlan && !slotPlan) {
      return res.status(400).json({ success: false, error: 'Invalid plan selected' });
    }

    let orderPlanName = '';
    let amountUsd = 0;

    if (autosecurePlan) {
      orderPlanName = `Autosecure · ${autosecurePlan.name}`;
      amountUsd = autosecurePlan.priceUsd;
    } else if (apiPlan) {
      const allowedMonths = [1, 3, 6, 12];
      const months = allowedMonths.includes(Number(durationMonths)) ? Number(durationMonths) : 1;
      orderPlanName = `${apiPlan.name} (${months}mo)`;
      amountUsd = apiPlan.priceUsd * months;
    } else if (slotPlan) {
      const qty = Math.max(1, Math.min(25, parseInt(slotCount, 10) || 1));
      orderPlanName = `${qty} Bot Slot${qty > 1 ? 's' : ''} · ${slotPlan.name}`;
      amountUsd = slotPlan.pricePerSlotUsd * qty;
    }

    const orderRef = `SC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const now = Date.now();
    run(
      'INSERT INTO purchase_orders (order_ref, user_id, web_user_id, plan_id, plan_name, amount_usd, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [orderRef, req.user.id, req.user.webUserId || null, planId, orderPlanName, amountUsd, 'pending', now]
    );

    const cfg = getConfig();
    const redirectUrl = (cfg.discordServer && cfg.discordServer !== 'https://discord.gg/') ? cfg.discordServer : (cfg.shoplink || cfg.discordServer || 'https://discord.gg/');
    res.json({
      success: true,
      data: {
        order_ref: orderRef,
        plan_id: planId,
        plan_name: orderPlanName,
        amount_usd: amountUsd,
        status: 'pending',
        created_at: now,
        discordServer: redirectUrl
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
