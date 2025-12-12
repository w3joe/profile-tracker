# Profile Tracker 📊

A smart, minimal landing page featuring LinkedIn and Twitter QR codes with automatic visit tracking and analytics.

## Features

- **QR Code Generation** - Dynamically generates QR codes for your LinkedIn and Twitter profiles
- **Automatic Visit Tracking** - Records every scan with detailed device information:
  - Timestamp
  - Browser & version
  - Operating system
  - Device type (mobile/desktop/tablet)
  - Screen resolution
  - Timezone
  - Referrer
- **Analytics Dashboard** - Beautiful charts showing:
  - Total scans over time
  - Peak hours distribution
  - Platform breakdown (LinkedIn vs Twitter)
  - Device type distribution
  - Browser usage
  - Recent scans table

## Quick Start (Netlify + Supabase)

```bash
# Install dependencies
npm install

# Set up your .env file with Supabase credentials
# (See Configuration section below)

# Start Netlify Dev with environment variables
npm run dev
```

The app will be available at `http://localhost:8888`

- **Landing Page**: `http://localhost:8888` - Shows your QR codes
- **Dashboard**: `http://localhost:8888/dashboard` - View analytics

### Alternative: Run with Node.js (Local SQLite)

```bash
npm start
```

Runs at `http://localhost:3000` with local SQLite database (no Supabase needed)

## Configuration

### 1. Set up Supabase (Required for Netlify deployment)

1. Create a free account at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to **SQL Editor** and run:

```sql
CREATE TABLE visits (
  id BIGSERIAL PRIMARY KEY,
  platform TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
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
  timezone TEXT
);

CREATE INDEX idx_visits_platform ON visits(platform);
CREATE INDEX idx_visits_created_at ON visits(created_at);

ALTER TABLE visits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous inserts" ON visits
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow anonymous reads" ON visits
  FOR SELECT TO anon USING (true);
```

4. Go to **Settings** → **API** and copy:
   - Project URL
   - anon/public key

### 2. Create `.env` file

Create a `.env` file in the project root:

```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
LINKEDIN_URL=https://linkedin.com/in/tanweejoe
TWITTER_URL=https://twitter.com/tanweejoe
```

## How It Works

1. QR codes link to tracking URLs (`/track/linkedin`, `/track/twitter`)
2. When scanned, the server logs the visit with device details
3. User is immediately redirected to the actual profile
4. All data is stored in a local SQLite database (`visits.db`)

## Tech Stack

- **Backend**: Node.js + Express
- **Database**: SQLite (better-sqlite3)
- **QR Codes**: qrcode library
- **User Agent Parsing**: ua-parser-js
- **Charts**: Chart.js
- **Styling**: Custom CSS with modern dark theme

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/track/:platform` | GET | Track visit & redirect to profile |
| `/api/track` | POST | Track with additional client data |
| `/api/stats` | GET | Get all statistics |
| `/api/qrcodes` | GET | Get QR code data URLs |
| `/api/config` | POST | Update profile URLs |

## License

MIT

