const express = require('express');
const initSqlJs = require('sql.js');
const UAParser = require('ua-parser-js');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

let db;
const DB_PATH = path.join(__dirname, 'visits.db');

// Initialize SQLite database
async function initDatabase() {
  const SQL = await initSqlJs();
  
  // Load existing database or create new one
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create tables
  db.run(`
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      platform TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      ip TEXT,
      user_agent TEXT,
      browser TEXT,
      browser_version TEXT,
      os TEXT,
      os_version TEXT,
      device_type TEXT,
      device_vendor TEXT,
      device_model TEXT,
      referrer TEXT,
      language TEXT,
      screen_width INTEGER,
      screen_height INTEGER,
      timezone TEXT,
      country TEXT
    )
  `);

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_visits_platform ON visits(platform)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_visits_timestamp ON visits(timestamp)`);
  
  saveDatabase();
}

// Save database to file
function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

app.use(express.json());
app.use(express.static('public'));

// Configuration - Update these with your actual profile URLs
const CONFIG = {
  linkedin: {
    url: 'https://linkedin.com/in/yourprofile',
    name: 'LinkedIn'
  },
  twitter: {
    url: 'https://twitter.com/yourhandle',
    name: 'Twitter/X'
  },
  // The base URL where this app is hosted (update for production)
  baseUrl: process.env.BASE_URL || `http://localhost:${PORT}`
};

// Generate QR code as data URL
async function generateQRCode(url) {
  try {
    return await QRCode.toDataURL(url, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'H'
    });
  } catch (err) {
    console.error('QR Code generation error:', err);
    return null;
  }
}

// Track visit endpoint
app.get('/track/:platform', async (req, res) => {
  const { platform } = req.params;
  const validPlatforms = ['linkedin', 'twitter'];
  
  if (!validPlatforms.includes(platform)) {
    return res.status(400).json({ error: 'Invalid platform' });
  }

  const userAgent = req.headers['user-agent'] || '';
  const parser = new UAParser(userAgent);
  const uaResult = parser.getResult();

  // Get client IP
  const ip = req.headers['x-forwarded-for']?.split(',')[0] || 
             req.socket?.remoteAddress || 
             'unknown';

  // Insert visit record
  db.run(`
    INSERT INTO visits (
      platform, ip, user_agent, browser, browser_version,
      os, os_version, device_type, device_vendor, device_model,
      referrer, language
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    platform,
    ip,
    userAgent,
    uaResult.browser.name || 'Unknown',
    uaResult.browser.version || 'Unknown',
    uaResult.os.name || 'Unknown',
    uaResult.os.version || 'Unknown',
    uaResult.device.type || 'desktop',
    uaResult.device.vendor || 'Unknown',
    uaResult.device.model || 'Unknown',
    req.headers['referer'] || 'direct',
    req.headers['accept-language']?.split(',')[0] || 'Unknown'
  ]);

  saveDatabase();

  // Redirect to actual profile
  res.redirect(CONFIG[platform].url);
});

// Enhanced track with additional client data
app.post('/api/track', (req, res) => {
  const { platform, screenWidth, screenHeight, timezone } = req.body;
  const validPlatforms = ['linkedin', 'twitter'];
  
  if (!validPlatforms.includes(platform)) {
    return res.status(400).json({ error: 'Invalid platform' });
  }

  const userAgent = req.headers['user-agent'] || '';
  const parser = new UAParser(userAgent);
  const uaResult = parser.getResult();

  const ip = req.headers['x-forwarded-for']?.split(',')[0] || 
             req.socket?.remoteAddress || 
             'unknown';

  db.run(`
    INSERT INTO visits (
      platform, ip, user_agent, browser, browser_version,
      os, os_version, device_type, device_vendor, device_model,
      referrer, language, screen_width, screen_height, timezone
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    platform,
    ip,
    userAgent,
    uaResult.browser.name || 'Unknown',
    uaResult.browser.version || 'Unknown',
    uaResult.os.name || 'Unknown',
    uaResult.os.version || 'Unknown',
    uaResult.device.type || 'desktop',
    uaResult.device.vendor || 'Unknown',
    uaResult.device.model || 'Unknown',
    req.headers['referer'] || 'direct',
    req.headers['accept-language']?.split(',')[0] || 'Unknown',
    screenWidth || null,
    screenHeight || null,
    timezone || null
  ]);

  saveDatabase();

  res.json({ success: true, redirect: CONFIG[platform].url });
});

// Get statistics
app.get('/api/stats', (req, res) => {
  const stats = {};

  // Total visits
  const totalResult = db.exec('SELECT COUNT(*) as count FROM visits');
  stats.totalVisits = totalResult[0]?.values[0]?.[0] || 0;

  // Visits by platform
  const platformResult = db.exec(`
    SELECT platform, COUNT(*) as count 
    FROM visits 
    GROUP BY platform
  `);
  stats.byPlatform = platformResult[0]?.values.map(row => ({
    platform: row[0],
    count: row[1]
  })) || [];

  // Visits by browser
  const browserResult = db.exec(`
    SELECT browser, COUNT(*) as count 
    FROM visits 
    GROUP BY browser 
    ORDER BY count DESC 
    LIMIT 10
  `);
  stats.byBrowser = browserResult[0]?.values.map(row => ({
    browser: row[0],
    count: row[1]
  })) || [];

  // Visits by OS
  const osResult = db.exec(`
    SELECT os, COUNT(*) as count 
    FROM visits 
    GROUP BY os 
    ORDER BY count DESC 
    LIMIT 10
  `);
  stats.byOS = osResult[0]?.values.map(row => ({
    os: row[0],
    count: row[1]
  })) || [];

  // Visits by device type
  const deviceResult = db.exec(`
    SELECT device_type, COUNT(*) as count 
    FROM visits 
    GROUP BY device_type 
    ORDER BY count DESC
  `);
  stats.byDeviceType = deviceResult[0]?.values.map(row => ({
    device_type: row[0],
    count: row[1]
  })) || [];

  // Visits over time (last 30 days)
  const timelineResult = db.exec(`
    SELECT DATE(timestamp) as date, platform, COUNT(*) as count 
    FROM visits 
    WHERE timestamp >= datetime('now', '-30 days')
    GROUP BY DATE(timestamp), platform
    ORDER BY date ASC
  `);
  stats.timeline = timelineResult[0]?.values.map(row => ({
    date: row[0],
    platform: row[1],
    count: row[2]
  })) || [];

  // Hourly distribution
  const hourlyResult = db.exec(`
    SELECT strftime('%H', timestamp) as hour, COUNT(*) as count 
    FROM visits 
    GROUP BY hour 
    ORDER BY hour
  `);
  stats.hourly = hourlyResult[0]?.values.map(row => ({
    hour: row[0],
    count: row[1]
  })) || [];

  // Recent visits
  const recentResult = db.exec(`
    SELECT id, platform, timestamp, browser, os, device_type, device_vendor
    FROM visits 
    ORDER BY timestamp DESC 
    LIMIT 20
  `);
  stats.recentVisits = recentResult[0]?.values.map(row => ({
    id: row[0],
    platform: row[1],
    timestamp: row[2],
    browser: row[3],
    os: row[4],
    device_type: row[5],
    device_vendor: row[6]
  })) || [];

  res.json(stats);
});

// Get QR codes
app.get('/api/qrcodes', async (req, res) => {
  const linkedinQR = await generateQRCode(`${CONFIG.baseUrl}/track/linkedin`);
  const twitterQR = await generateQRCode(`${CONFIG.baseUrl}/track/twitter`);

  res.json({
    linkedin: {
      qrCode: linkedinQR,
      trackingUrl: `${CONFIG.baseUrl}/track/linkedin`,
      profileUrl: CONFIG.linkedin.url
    },
    twitter: {
      qrCode: twitterQR,
      trackingUrl: `${CONFIG.baseUrl}/track/twitter`,
      profileUrl: CONFIG.twitter.url
    }
  });
});

// Update configuration
app.post('/api/config', (req, res) => {
  const { linkedinUrl, twitterUrl } = req.body;
  
  if (linkedinUrl) CONFIG.linkedin.url = linkedinUrl;
  if (twitterUrl) CONFIG.twitter.url = twitterUrl;
  
  res.json({ success: true, config: CONFIG });
});

// Serve main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Serve dashboard
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Initialize database and start server
initDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Profile Tracker running at http://localhost:${PORT}`);
    console.log(`📊 Dashboard available at http://localhost:${PORT}/dashboard`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
