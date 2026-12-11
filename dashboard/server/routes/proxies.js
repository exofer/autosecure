const express = require('express');
const router = express.Router();
const axios = require('axios');
const { query, get, run } = require('../db');

// List proxies
router.get('/', (req, res) => {
  try {
    const userId = req.user.id;
    const proxies = query('SELECT * FROM proxies WHERE user_id = ? ORDER BY rowid DESC', [userId]);
    res.json({ success: true, proxies });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add proxy
router.post('/', (req, res) => {
  try {
    const userId = req.user.id;
    const { proxy } = req.body;

    if (!proxy || !proxy.trim()) {
      return res.status(400).json({ success: false, error: 'Proxy address required' });
    }

    const cleanProxy = proxy.trim();
    run('INSERT INTO proxies (user_id, proxy) VALUES (?, ?)', [userId, cleanProxy]);
    res.json({ success: true, message: 'Proxy added successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

function isPrivateOrLocalHost(host) {
  const h = String(host || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h || h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^169\.254\./.test(h) || /^0\./.test(h)) return true;
  if (/^192\.168\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  if (/^fc00:|^fe80:|^fd/i.test(h)) return true;
  return false;
}

async function testSingleProxy(proxyStr, timeoutMs = 6000) {
  const parts = String(proxyStr || '').trim().split(':');
  const host = parts[0];
  const port = Number(parts[1]);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    return { alive: false, error: 'Invalid proxy format' };
  }
  if (isPrivateOrLocalHost(host)) {
    return { alive: false, error: 'Private or loopback host not allowed' };
  }
  const startTime = Date.now();
  try {
    const { HttpsProxyAgent } = require('https-proxy-agent');
    const proxyUrl = parts.length === 4
      ? `http://${encodeURIComponent(parts[2])}:${encodeURIComponent(parts[3])}@${host}:${port}`
      : `http://${host}:${port}`;
    const testRes = await axios.get('https://api.ipify.org?format=json', {
      timeout: timeoutMs,
      httpsAgent: new HttpsProxyAgent(proxyUrl)
    });
    return { alive: true, ip: testRes.data?.ip, latencyMs: Date.now() - startTime };
  } catch (error) {
    return { alive: false, error: error.message, latencyMs: Date.now() - startTime };
  }
}

// Check all proxies for current user
router.post('/check-all', async (req, res) => {
  try {
    const proxies = query('SELECT rowid, proxy FROM proxies WHERE user_id = ? ORDER BY rowid DESC', [req.user.id]);
    const results = await Promise.all(
      proxies.map(async (p) => {
        const status = await testSingleProxy(p.proxy, 5000);
        return { id: p.rowid, proxy: p.proxy, ...status };
      })
    );
    const aliveCount = results.filter(r => r.alive).length;
    res.json({ success: true, results, aliveCount, deadCount: results.length - aliveCount });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Test proxy
router.post('/test', async (req, res) => {
  try {
    const { proxy } = req.body;
    if (!proxy) return res.status(400).json({ success: false, error: 'Proxy required' });
    const result = await testSingleProxy(proxy, 8000);
    if (!result.alive) {
      return res.status(400).json({ success: false, error: result.error || 'Proxy unreachable' });
    }
    res.json({ success: true, ip: result.ip, latencyMs: result.latencyMs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete proxy
router.delete('/:id', (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    run('DELETE FROM proxies WHERE rowid = ? AND user_id = ?', [id, userId]);
    res.json({ success: true, message: 'Proxy removed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
