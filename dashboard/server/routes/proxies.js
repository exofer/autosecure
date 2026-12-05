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

// Test proxy
router.post('/test', async (req, res) => {
  try {
    const { proxy } = req.body;
    if (!proxy) return res.status(400).json({ success: false, error: 'Proxy required' });

    const parts = String(proxy).trim().split(':');
    const host = parts[0];
    const port = Number(parts[1]);
    if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
      return res.status(400).json({ success: false, error: 'Invalid proxy format (host:port or host:port:user:pass)' });
    }
    if (isPrivateOrLocalHost(host)) {
      return res.status(400).json({ success: false, error: 'Private or loopback proxy hosts are not allowed.' });
    }

    const startTime = Date.now();
    // Test connectivity
    let proxyAgent = null;
    try {
      if (parts.length === 4) {
        const [, , user, pass] = parts;
        const proxyUrl = `http://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${host}:${port}`;
        const { HttpsProxyAgent } = require('https-proxy-agent');
        proxyAgent = new HttpsProxyAgent(proxyUrl);
      } else if (parts.length === 2) {
        const { HttpsProxyAgent } = require('https-proxy-agent');
        proxyAgent = new HttpsProxyAgent(`http://${host}:${port}`);
      }
    } catch (e) {}

    const config = {
      timeout: 8000
    };
    if (proxyAgent) config.httpsAgent = proxyAgent;

    const testRes = await axios.get('https://api.ipify.org?format=json', config);
    const latency = Date.now() - startTime;

    res.json({
      success: true,
      ip: testRes.data?.ip,
      latencyMs: latency
    });
  } catch (error) {
    res.json({
      success: false,
      error: `Proxy connection test failed: ${error.message}`
    });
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
