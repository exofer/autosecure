const express = require('express');
const router = express.Router();
const os = require('os');
const { query, get } = require('../db');

router.get('/overview', async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;

    // Filter by strict ownership unless admin view requested
    const userPairParams = isAdmin ? [] : [userId, userId];

    // Total Accounts
    let totalAccounts = 0;
    try {
      const accRow = get(
        isAdmin 
          ? 'SELECT COUNT(*) as count FROM accounts'
          : 'SELECT COUNT(DISTINCT a.uid) as count FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ?',
        userPairParams
      );
      totalAccounts = accRow?.count || 0;
    } catch (e) {}

    // Accounts with Minecraft
    let ownsMcCount = 0;
    try {
      const mcRow = get(
        isAdmin
          ? "SELECT COUNT(*) as count FROM accounts WHERE ownsmc IS NOT NULL AND ownsmc != 'No MC' AND ownsmc NOT LIKE '%Failed%'"
          : "SELECT COUNT(DISTINCT a.uid) as count FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ? AND a.ownsmc IS NOT NULL AND a.ownsmc != 'No MC' AND a.ownsmc NOT LIKE '%Failed%'",
        userPairParams
      );
      ownsMcCount = mcRow?.count || 0;
    } catch (e) {}

    // Accounts with Capes
    let capesCount = 0;
    try {
      const capeRow = get(
        isAdmin
          ? "SELECT COUNT(*) as count FROM accounts WHERE capes IS NOT NULL AND capes != 'None' AND capes != '' AND capes != '[]'"
          : "SELECT COUNT(DISTINCT a.uid) as count FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ? AND a.capes IS NOT NULL AND a.capes != 'None' AND a.capes != '' AND a.capes != '[]'",
        userPairParams
      );
      capesCount = capeRow?.count || 0;
    } catch (e) {}

    // Total Networth
    let totalNetworth = 0;
    try {
      const nwRow = get(
        isAdmin
          ? 'SELECT SUM(networth) as total FROM leaderboard'
          : 'SELECT networth as total FROM leaderboard WHERE user_id = ?',
        isAdmin ? [] : [userId]
      );
      totalNetworth = nwRow?.total || 0;
    } catch (e) {}

    // Active Bots
    let activeBots = 0;
    try {
      const botRow = get(
        isAdmin
          ? 'SELECT COUNT(*) as count FROM autosecure'
          : 'SELECT COUNT(*) as count FROM autosecure WHERE user_id = ?',
        isAdmin ? [] : [userId]
      );
      activeBots = botRow?.count || 0;
    } catch (e) {}

    // Quarantined accounts
    let quarantineCount = 0;
    try {
      const qRow = get(
        isAdmin
          ? 'SELECT COUNT(*) as count FROM quarantine'
          : 'SELECT COUNT(*) as count FROM quarantine WHERE user_id = ?',
        isAdmin ? [] : [userId]
      );
      quarantineCount = qRow?.count || 0;
    } catch (e) {}

    // Recent 6 accounts
    let recentAccounts = [];
    try {
      recentAccounts = query(
        isAdmin
          ? 'SELECT uid, user_id, username, ownsmc, capes, email, time FROM accounts ORDER BY id DESC LIMIT 6'
          : 'SELECT DISTINCT a.uid, a.user_id, a.username, a.ownsmc, a.capes, a.email, a.time FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ? ORDER BY a.id DESC LIMIT 6',
        userPairParams
      );
    } catch (e) {}

    // Leaderboard top 8
    let leaderboard = [];
    try {
      leaderboard = query('SELECT user_id, networth, amount FROM leaderboard ORDER BY networth DESC, amount DESC LIMIT 8');
    } catch (e) {}

    // User's bots summary
    let bots = [];
    try {
      bots = query(
        isAdmin
          ? 'SELECT id, botnumber, lastsavedname, user_id FROM autosecure ORDER BY id DESC LIMIT 10'
          : 'SELECT id, botnumber, lastsavedname, user_id FROM autosecure WHERE user_id = ? ORDER BY id DESC LIMIT 10',
        isAdmin ? [] : [userId]
      );
    } catch (e) {}

    // Cadence & highlights from accounts.time (stored as epoch seconds)
    const period = ['week', 'month', 'year'].includes(req.query.period) ? req.query.period : 'week';
    const nowSec = Math.floor(Date.now() / 1000);
    const windowSec = period === 'year' ? 365 * 86400 : (period === 'month' ? 30 * 86400 : 7 * 86400);
    let cadence = [];
    let bestDay = null;
    let bestMonth = null;
    let topAccount = null;

    try {
      const timeRows = query(
        isAdmin
          ? 'SELECT uid, username, ownsmc, time FROM accounts WHERE time IS NOT NULL'
          : 'SELECT DISTINCT a.uid, a.username, a.ownsmc, a.time FROM accounts a INNER JOIN accountsbyuser u ON a.uid = u.uid WHERE u.user_id = ? AND a.user_id = ? AND a.time IS NOT NULL',
        userPairParams
      );

      const dayCounts = {};
      const monthCounts = {};
      const bucketCount = period === 'year' ? 12 : (period === 'month' ? 10 : 7);
      const bucketSec = Math.ceil(windowSec / bucketCount);
      const buckets = Array.from({ length: bucketCount }, (_, i) => ({
        label: period === 'year' ? `M${i + 1}` : (period === 'month' ? `P${i + 1}` : `D${i + 1}`),
        count: 0
      }));

      for (const r of timeRows) {
        let t = Number(r.time);
        if (!Number.isFinite(t) || t <= 0) continue;
        if (t > 1e12) t = Math.floor(t / 1000);
        const d = new Date(t * 1000);
        const dayKey = d.toISOString().slice(0, 10);
        const monthKey = d.toISOString().slice(0, 7);
        dayCounts[dayKey] = (dayCounts[dayKey] || 0) + 1;
        monthCounts[monthKey] = (monthCounts[monthKey] || 0) + 1;

        const age = nowSec - t;
        if (age >= 0 && age <= windowSec) {
          const idx = Math.min(bucketCount - 1, Math.max(0, bucketCount - 1 - Math.floor(age / bucketSec)));
          buckets[idx].count += 1;
        }
      }

      cadence = buckets;

      const bestDayEntry = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0];
      if (bestDayEntry) bestDay = { date: bestDayEntry[0], count: bestDayEntry[1] };

      const bestMonthEntry = Object.entries(monthCounts).sort((a, b) => b[1] - a[1])[0];
      if (bestMonthEntry) bestMonth = { month: bestMonthEntry[0], count: bestMonthEntry[1] };

      if (recentAccounts.length) {
        topAccount = recentAccounts[0];
      }
    } catch (e) {}

    // System info
    const uptimeSec = os.uptime();
    const systemInfo = {
      platform: os.platform(),
      release: os.release(),
      arch: os.arch(),
      totalMemMB: Math.round(os.totalmem() / (1024 * 1024)),
      freeMemMB: Math.round(os.freemem() / (1024 * 1024)),
      cpuCount: os.cpus().length,
      nodeVersion: process.version,
      uptimeHours: (uptimeSec / 3600).toFixed(1)
    };

    res.json({
      success: true,
      data: {
        totalAccounts,
        ownsMcCount,
        capesCount,
        totalNetworth,
        activeBots,
        onlineBots: activeBots,
        bots,
        cadence,
        topAccount,
        bestDay,
        bestMonth,
        recentAccounts,
        leaderboard,
        systemInfo,
        currentUser: {
          id: userId,
          isAdmin: req.user.isAdmin
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dedicated Leaderboard endpoint
router.get('/leaderboard', (req, res) => {
  try {
    const rows = query(
      'SELECT user_id, networth, amount FROM leaderboard ORDER BY networth DESC, amount DESC LIMIT 25'
    );
    res.json({
      success: true,
      data: rows.map((r, idx) => ({
        rank: idx + 1,
        user_id: r.user_id,
        networth: Number(r.networth) || 0,
        amount: Number(r.amount) || 0
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
