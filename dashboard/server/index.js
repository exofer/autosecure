const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const { authMiddleware } = require('./auth');
const { get, isOwner, getConfig } = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

// Middleware
app.set('trust proxy', true);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use(cookieParser());

// Health check
app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'nova-dashboard', uptime: Math.round(process.uptime()) });
});

// Serve static assets from public/
const publicDir = path.join(__dirname, '../public');
app.use(express.static(publicDir));

app.get('/landing', (req, res) => {
  res.sendFile(path.join(publicDir, 'landing.html'));
});

// Auth switch / session status endpoint
app.post('/api/auth/session', (req, res) => {
  try {
    const { userId, licenseKey } = req.body;
    let targetUserId = userId;

    if (licenseKey && !targetUserId) {
      // Look up user from license
      const row = get('SELECT user_id FROM usedLicenses WHERE license = ?', [licenseKey.trim()]);
      if (row) {
        targetUserId = row.user_id;
      } else {
        return res.status(404).json({ success: false, error: 'License key not found or not yet redeemed' });
      }
    }

    if (!targetUserId) {
      const config = getConfig();
      targetUserId = config.owners && config.owners[0] ? config.owners[0] : '1456875723494002908';
    }

    targetUserId = String(targetUserId).trim();
    const admin = isOwner(targetUserId);

    // Set cookie
    res.cookie('user_id', targetUserId, {
      maxAge: 30 * 24 * 60 * 60 * 1000,
      httpOnly: false,
      sameSite: 'lax'
    });

    res.json({
      success: true,
      user: {
        id: targetUserId,
        isAdmin: admin,
        isOwner: admin
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Current user info
app.get('/api/auth/me', authMiddleware, (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
});

// Public passcode-protected share endpoints (accessible without dashboard login)
app.use('/api/share', require('./routes/share'));

// Apply auth middleware to all other /api routes
app.use('/api', authMiddleware);

// Mount API routes
app.use('/api/stats', require('./routes/stats'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/secure', require('./routes/secure'));
app.use('/api/emails', require('./routes/emails'));
app.use('/api/tools', require('./routes/tools'));
app.use('/api/bots', require('./routes/bots'));
app.use('/api/builder', require('./routes/builder'));
app.use('/api/proxies', require('./routes/proxies'));
app.use('/api/license', require('./routes/license'));
app.use('/api/admin', require('./routes/admin'));

// Fallback to SPA index.html
app.use((req, res) => {
  res.sendFile(path.join(publicDir, 'index.html'));
});

// Start Server
if (require.main === module) {
  const server = app.listen(PORT, HOST, () => {
    const cfg = getConfig();
    const publicIp = cfg?.vpsip || HOST;
    console.log(`\n======================================================`);
    console.log(`🚀 Nova Autosecure Dashboard Running!`);
    console.log(`📡 Local:   http://localhost:${PORT}`);
    console.log(`📡 Network: http://${publicIp}:${PORT}`);
    console.log(`⚡ Environment: Node.js ${process.version}`);
    console.log(`======================================================\n`);
  });

  process.on('SIGINT', () => {
    server.close(() => process.exit(0));
  });
}

module.exports = app;
