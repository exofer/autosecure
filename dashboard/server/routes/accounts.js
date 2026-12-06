const express = require('express');
const router = express.Router();
const { query, get, run, getConfig } = require('../db');
const { insertAccountRecord } = require('../services/secureService');
const { hashPasscode, generateShareToken, getFullAccountDetails } = require('../services/shareService');
const { calculateAccountValueFromRecord } = require('../../../autosecure/utils/accounts/valueCalculator');
const { getDonutStats } = require('../../../autosecure/utils/donutapi/getDonutStats');

function assertAccountAccess(uid, user) {
  const account = get('SELECT * FROM accounts WHERE uid = ?', [uid]);
  if (!account) return { status: 404, error: 'Account not found' };
  if (!user.isAdmin) {
    const owned = get('SELECT 1 FROM accountsbyuser WHERE uid = ? AND user_id = ?', [uid, user.id]);
    if (account.user_id !== user.id && !owned) {
      return { status: 403, error: 'Access denied to this account' };
    }
  }
  return { account };
}

router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    const {
      search = '',
      filter = 'all',
      sort = 'time_desc',
      page = 1,
      limit = 20,
      scope = 'user'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(5, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const conditions = [];
    const params = [];

    // Filter by strict ownership unless admin explicitly requests all accounts
    if (!isAdmin || scope !== 'all') {
      conditions.push('(a.user_id = ? OR u.user_id = ?)');
      params.push(userId, userId);
    }

    if (search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(a.username LIKE ? OR a.email LIKE ? OR a.uid LIKE ? OR a.recoverycode LIKE ?)');
      params.push(term, term, term, term);
    }

    if (filter === 'mc') {
      conditions.push("(a.ownsmc IS NOT NULL AND a.ownsmc != 'No MC' AND a.ownsmc NOT LIKE '%Failed%')");
    } else if (filter === 'capes') {
      conditions.push("(a.capes IS NOT NULL AND a.capes != 'None' AND a.capes != '' AND a.capes != '[]')");
    } else if (filter === 'nomc') {
      conditions.push("(a.ownsmc = 'No MC' OR a.ownsmc LIKE '%Failed%')");
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'ORDER BY a.id DESC';
    if (sort === 'time_asc') orderBy = 'ORDER BY a.id ASC';
    else if (sort === 'username_asc') orderBy = 'ORDER BY a.username ASC';
    else if (sort === 'username_desc') orderBy = 'ORDER BY a.username DESC';

    // Helper for parsing account stats & capes
    const enrichAccount = (a) => {
      let parsedStats = null;
      if (a.stats_id && a.stats_id !== 'null') {
        try {
          parsedStats = JSON.parse(a.stats_id);
        } catch (e) {}
      }

      const profile = parsedStats?.skyblock?.find(p => p.current === true) || parsedStats?.skyblock?.[0];
      const networth = Number(profile?.networth) || 0;
      const rank = (parsedStats?.rank && parsedStats.rank !== 'null') ? parsedStats.rank : 'None';
      const sbLevel = Number(profile?.levels) || 0;
      const bwLevel = Number(parsedStats?.bedwars?.level) || 0;
      const nwl = !isNaN(parsedStats?.nwl) ? Math.round(Number(parsedStats.nwl)) : 0;

      // Extract capes cleanly from extra_capes, capes, or stats
      const extractCapeNames = (val) => {
        if (!val || val === 'None' || val === 'null' || val === '[]') return [];
        if (Array.isArray(val)) return val.flatMap(extractCapeNames);
        if (typeof val === 'object') {
          const n = val.alias || val.name || val.id || '';
          return n && n !== '[object Object]' ? [String(n).trim()] : [];
        }
        const s = String(val).trim();
        if (!s || s === '[object Object]') return [];
        if (s.startsWith('[') || s.startsWith('{')) {
          try { return extractCapeNames(JSON.parse(s)); } catch (_) {}
        }
        return s.split(',').map(x => x.trim()).filter(x => x && x !== '[object Object]' && x !== 'None');
      };
      const capesList = [...new Set([
        ...extractCapeNames(a.extra_capes),
        ...extractCapeNames(a.capes),
        ...extractCapeNames(parsedStats?.capes)
      ])];

      // Lunar cosmetics & rank
      let lunarRank = 'None';
      if (a.extra_lunar) {
        try {
          const l = JSON.parse(a.extra_lunar);
          if (l && l.rank && l.rank !== 'None') lunarRank = l.rank;
        } catch (e) {}
      }

      const valueInfo = calculateAccountValueFromRecord(
        { ...a, capes: capesList, rank, networth },
        parsedStats
      );

      return {
        ...a,
        stats: parsedStats,
        networth,
        rank,
        sbLevel,
        bwLevel,
        nwl,
        capesList,
        lunarRank,
        estimatedValue: valueInfo.totalUsd,
        valueBreakdown: valueInfo.breakdown,
        valueItems: valueInfo.items
      };
    };

    // Advanced in-memory sort or SQL sort
    const isCustomSort = ['networth', 'rank', 'bedwars_level', 'skyblocklvl', 'capes', 'value'].includes(sort);

    let accounts = [];
    let total = 0;

    const baseSelectSql = `
      SELECT DISTINCT 
        a.id, a.uid, a.user_id, a.username, a.ownsmc, a.capes, 
        a.email, a.recoverycode, a.secemail, a.secretkey, a.password, 
        a.stats_id, a.time,
        e.capes as extra_capes, e.lunar as extra_lunar, e.msbalance,
        (SELECT COUNT(*) FROM quarantine q WHERE q.uuid = a.uid OR q.name = a.username) as is_quarantined
      FROM accounts a
      LEFT JOIN accountsbyuser u ON a.uid = u.uid
      LEFT JOIN extrainformation e ON a.uid = e.uid
      ${whereClause}
    `;

    if (isCustomSort) {
      // Fetch all matches for sorting
      const rawAccounts = query(baseSelectSql, params).map(enrichAccount);
      total = rawAccounts.length;

      if (sort === 'networth') {
        rawAccounts.sort((x, y) => y.networth - x.networth);
      } else if (sort === 'rank') {
        const rankOrder = ['owner', 'admin', 'mod', 'helper', 'youtube', 'mvp++', 'mvp+', 'mvp', 'vip+', 'vip', 'none'];
        rawAccounts.sort((x, y) => {
          const rx = rankOrder.indexOf(x.rank.toLowerCase());
          const ry = rankOrder.indexOf(y.rank.toLowerCase());
          return (rx === -1 ? 99 : rx) - (ry === -1 ? 99 : ry);
        });
      } else if (sort === 'bedwars_level') {
        rawAccounts.sort((x, y) => y.bwLevel - x.bwLevel);
      } else if (sort === 'skyblocklvl') {
        rawAccounts.sort((x, y) => y.sbLevel - x.sbLevel);
      } else if (sort === 'capes') {
        rawAccounts.sort((x, y) => y.capesList.length - x.capesList.length);
      } else if (sort === 'value') {
        rawAccounts.sort((x, y) => (y.estimatedValue || 0) - (x.estimatedValue || 0));
      }

      accounts = rawAccounts.slice(offset, offset + limitNum);
    } else {
      // Count total matches
      const countSql = `
        SELECT COUNT(DISTINCT a.uid) as total
        FROM accounts a
        LEFT JOIN accountsbyuser u ON a.uid = u.uid
        ${whereClause}
      `;
      const countRow = get(countSql, params);
      total = countRow?.total || 0;

      const pagedSql = `${baseSelectSql} ${orderBy} LIMIT ? OFFSET ?`;
      accounts = query(pagedSql, [...params, limitNum, offset]).map(enrichAccount);
    }

    // Compute overview metrics
    const metricsParams = (!isAdmin || scope !== 'all') ? [userId, userId] : [];
    const metricsWhere = (!isAdmin || scope !== 'all') ? 'WHERE (a.user_id = ? OR u.user_id = ?)' : '';
    const metricsRow = get(`
      SELECT 
        COUNT(DISTINCT a.uid) as totalCount,
        SUM(CASE WHEN a.ownsmc IS NOT NULL AND a.ownsmc != 'No MC' AND a.ownsmc NOT LIKE '%Failed%' THEN 1 ELSE 0 END) as mcCount,
        SUM(CASE WHEN (SELECT COUNT(*) FROM quarantine q WHERE q.uuid = a.uid OR q.name = a.username) > 0 THEN 1 ELSE 0 END) as quarantineCount
      FROM accounts a
      LEFT JOIN accountsbyuser u ON a.uid = u.uid
      ${metricsWhere}
    `, metricsParams);

    res.json({
      success: true,
      data: {
        accounts,
        metrics: {
          totalCount: metricsRow?.totalCount || 0,
          mcCount: metricsRow?.mcCount || 0,
          quarantineCount: metricsRow?.quarantineCount || 0
        },
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/:uid', (req, res) => {
  try {
    const { uid } = req.params;
    const access = assertAccountAccess(uid, req.user);
    if (access.error) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const details = getFullAccountDetails(uid);
    res.json({ success: true, data: details });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List share links for an account
router.get('/:uid/shares', (req, res) => {
  try {
    const { uid } = req.params;
    const access = assertAccountAccess(uid, req.user);
    if (access.error) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const shares = query(
      'SELECT id, share_token, uid, created_at, expires_at, views FROM account_shares WHERE uid = ? ORDER BY id DESC',
      [uid]
    );
    res.json({ success: true, data: shares });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create a passcode-protected shareable link for an account
router.post('/:uid/share', (req, res) => {
  try {
    const { uid } = req.params;
    const access = assertAccountAccess(uid, req.user);
    if (access.error) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const { passcode, expiresInHours } = req.body || {};
    const cleanPasscode = String(passcode || '').trim();
    if (cleanPasscode.length < 4 || cleanPasscode.length > 64) {
      return res.status(400).json({ success: false, error: 'Passcode must be between 4 and 64 characters' });
    }

    const shareToken = generateShareToken();
    const passcodeHash = hashPasscode(cleanPasscode);
    const createdAt = Date.now();
    const hours = Number(expiresInHours);
    const expiresAt = Number.isFinite(hours) && hours > 0 ? createdAt + Math.round(hours * 3600 * 1000) : null;

    const result = run(
      'INSERT INTO account_shares (share_token, uid, owner_user_id, passcode_hash, created_at, expires_at, views) VALUES (?, ?, ?, ?, ?, ?, 0)',
      [shareToken, uid, req.user.id, passcodeHash, createdAt, expiresAt]
    );

    res.json({
      success: true,
      data: {
        id: result.lastInsertRowid,
        share_token: shareToken,
        uid,
        url: `/share/${shareToken}`,
        created_at: createdAt,
        expires_at: expiresAt,
        views: 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Revoke a share link
router.delete('/:uid/share/:shareId', (req, res) => {
  try {
    const { uid, shareId } = req.params;
    const access = assertAccountAccess(uid, req.user);
    if (access.error) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const del = run('DELETE FROM account_shares WHERE id = ? AND uid = ?', [shareId, uid]);
    if (!del.changes) {
      return res.status(404).json({ success: false, error: 'Share link not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Manual account creation
router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { username, email, password, recoverycode, secemail, secretkey, ownsmc, capes } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required' });
    }

    const result = await insertAccountRecord({
      username: username || 'Player',
      email,
      password: password || '',
      recoverycode: recoverycode || 'N/A',
      secemail: secemail || 'None',
      secretkey: secretkey || 'Disabled',
      ownsmc: ownsmc || 'Purchased',
      capes: capes || 'None'
    }, userId);

    res.json({ success: true, message: 'Account successfully registered', uid: result.uid });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Transfer/Move account
router.post('/:uid/move', (req, res) => {
  try {
    const { uid } = req.params;
    const { targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ success: false, error: 'targetUserId is required' });
    }

    const account = get('SELECT * FROM accounts WHERE uid = ?', [uid]);
    if (!account) return res.status(404).json({ success: false, error: 'Account not found' });

    if (!req.user.isAdmin && account.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to move this account' });
    }

    run('UPDATE accounts SET user_id = ? WHERE uid = ?', [targetUserId, uid]);
    run('UPDATE accountsbyuser SET user_id = ? WHERE uid = ?', [targetUserId, uid]);

    res.json({ success: true, message: `Account transferred to user ${targetUserId}` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete single account
router.delete('/:uid', (req, res) => {
  try {
    const { uid } = req.params;
    const account = get('SELECT * FROM accounts WHERE uid = ?', [uid]);

    if (!account) return res.status(404).json({ success: false, error: 'Account not found' });

    if (!req.user.isAdmin && account.user_id !== req.user.id) {
      return res.status(403).json({ success: false, error: 'Unauthorized to delete this account' });
    }

    run('DELETE FROM accounts WHERE uid = ?', [uid]);
    run('DELETE FROM accountsbyuser WHERE uid = ?', [uid]);
    run('DELETE FROM extrainformation WHERE uid = ?', [uid]);
    run('DELETE FROM status WHERE uid = ?', [uid]);

    res.json({ success: true, message: 'Account deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete all accounts
router.delete('/', (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    const { scope = 'user' } = req.query;

    if (isAdmin && scope === 'all') {
      run('DELETE FROM accounts');
      run('DELETE FROM accountsbyuser');
      run('DELETE FROM extrainformation');
      run('DELETE FROM status');
      return res.json({ success: true, message: 'All accounts in database deleted' });
    }

    const userUids = query(
      `SELECT DISTINCT a.uid FROM accounts a
       LEFT JOIN accountsbyuser u ON a.uid = u.uid
       WHERE a.user_id = ? OR u.user_id = ?`,
      [userId, userId]
    ).map(r => r.uid);

    run('DELETE FROM accountsbyuser WHERE user_id = ?', [userId]);
    run('DELETE FROM accounts WHERE user_id = ?', [userId]);
    run('DELETE FROM extrainformation WHERE user_id = ?', [userId]);

    for (const uid of userUids) {
      run('DELETE FROM status WHERE uid = ? AND NOT EXISTS (SELECT 1 FROM accounts WHERE uid = ?)', [uid, uid]);
    }

    res.json({ success: true, message: `Deleted ${userUids.length} accounts` });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export accounts (Text / JSON / CSV)
router.get('/export/download', (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    const { format = 'txt', scope = 'user' } = req.query;

    let sql = `SELECT DISTINCT a.* FROM accounts a
               INNER JOIN accountsbyuser u ON a.uid = u.uid
               WHERE u.user_id = ? AND a.user_id = ?
               ORDER BY a.id DESC`;
    let params = [userId, userId];

    if (isAdmin && scope === 'all') {
      sql = 'SELECT * FROM accounts ORDER BY id DESC';
      params = [];
    }

    const rows = query(sql, params);

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="autosecure_accounts.json"');
      return res.send(JSON.stringify(rows, null, 2));
    }

    if (format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="autosecure_accounts.csv"');
      let csv = 'UID,Username,Email,Password,RecoveryCode,SecondaryEmail,SecretKey,OwnsMC,Capes,Time\n';
      for (const r of rows) {
        csv += `"${r.uid}","${r.username}","${r.email}","${r.password}","${r.recoverycode}","${r.secemail}","${r.secretkey}","${r.ownsmc}","${r.capes}","${r.time}"\n`;
      }
      return res.send(csv);
    }

    // Default formatted TXT: user:mc:capes:rec:email:sec:key:pass
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="autosecure_accounts.txt"');
    let text = '';
    for (const r of rows) {
      text += `${r.username || ''}:${r.ownsmc || ''}:${r.capes || ''}:${r.recoverycode || ''}:${r.email || ''}:${r.secemail || ''}:${r.secretkey || ''}:${r.password || ''}\n`;
    }
    res.send(text);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Export recovery codes list
router.get('/export/recovery-codes', (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.isAdmin;
    const { scope = 'user' } = req.query;

    let sql = `SELECT DISTINCT a.email, a.recoverycode FROM accounts a
               INNER JOIN accountsbyuser u ON a.uid = u.uid
               WHERE u.user_id = ? AND a.user_id = ?
                 AND a.recoverycode IS NOT NULL AND a.recoverycode != "N/A"`;
    let params = [userId, userId];

    if (isAdmin && scope === 'all') {
      sql = 'SELECT email, recoverycode FROM accounts WHERE recoverycode IS NOT NULL AND recoverycode != "N/A"';
      params = [];
    }

    const rows = query(sql, params);
    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="recovery_codes.txt"');
    const text = rows.map(r => `${r.email} -> ${r.recoverycode}`).join('\n');
    res.send(text);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Refresh & store DonutSMP stats for an account via donutapi.xyz
router.post('/:uid/refresh-donut', async (req, res) => {
  try {
    const { uid } = req.params;
    const access = assertAccountAccess(uid, req.user);
    if (access.error) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const ign = access.account.username;
    if (!ign || ign === 'No Minecraft!' || ign === 'Unknown') {
      return res.status(400).json({ success: false, error: 'Account has no valid Minecraft username' });
    }

    const envKey = process.env.DONUT_API_KEY && process.env.DONUT_API_KEY.trim();
    const cfgKey = typeof getConfig()?.donutApiKey === 'string' ? getConfig().donutApiKey.trim() : '';
    const dbRow = get('SELECT apikey FROM apikey WHERE id = 3');
    const key = envKey || cfgKey || (dbRow?.apikey ? String(dbRow.apikey).trim() : null);

    const donutRes = await getDonutStats(ign, key);
    if (!donutRes.ok) {
      return res.status(donutRes.needsKey ? 400 : 404).json({ success: false, error: donutRes.error, needsKey: Boolean(donutRes.needsKey) });
    }

    let parsedStats = {};
    if (access.account.stats_id && access.account.stats_id !== 'null') {
      try { parsedStats = JSON.parse(access.account.stats_id) || {}; } catch (_) {}
    }
    parsedStats.donut = donutRes.stats;
    run('UPDATE accounts SET stats_id = ? WHERE uid = ?', [JSON.stringify(parsedStats), uid]);

    res.json({ success: true, data: getFullAccountDetails(uid) });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
