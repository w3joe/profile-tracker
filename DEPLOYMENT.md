# 🚀 Deployment Guide

## ✅ What's Working Now

Your Profile Tracker is **fully functional** with:
- ✅ Beautiful landing page with LinkedIn & Twitter QR codes
- ✅ Visit tracking with Supabase database
- ✅ Analytics dashboard with charts
- ✅ Device detection (browser, OS, device type)
- ✅ Real-time statistics

**Current Status:** Running at `http://localhost:8888` with Netlify Dev + Supabase

---

## 📝 Local Development

### Start the App

```bash
npm run dev
```

This runs Netlify Dev with your Supabase credentials loaded from `.env`

**Access:**
- Landing Page: http://localhost:8888
- Dashboard: http://localhost:8888/dashboard

---

## 🌐 Deploy to Netlify (Production)

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Profile Tracker"
git branch -M main
git remote add origin https://github.com/yourusername/profile-tracker.git
git push -u origin main
```

### Step 2: Deploy on Netlify

1. Go to [netlify.com](https://netlify.com)
2. Click **"Add new site"** → **"Import an existing project"**
3. Connect your GitHub repository
4. Configure build settings:
   - **Build command:** `echo "No build needed"`
   - **Publish directory:** `public`
   - **Functions directory:** `netlify/functions`

### Step 3: Add Environment Variables

In Netlify dashboard, go to **Site settings** → **Environment variables** and add:

| Variable | Value |
|----------|-------|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Your Supabase anon key |
| `LINKEDIN_URL` | https://linkedin.com/in/tanweejoe |
| `TWITTER_URL` | https://twitter.com/tanweejoe |

### Step 4: Deploy!

Click **"Deploy site"** and wait ~1 minute.

Your site will be live at: `https://your-site-name.netlify.app`

---

## 📊 How to Use

### 1. Share Your QR Codes

- Visit your deployed site
- Download/screenshot the QR codes
- Print them on business cards, posters, etc.
- Or display them on your phone/tablet

### 2. Track Visits

When someone scans a QR code:
1. They're automatically redirected to your LinkedIn/Twitter
2. Their visit is logged in Supabase with:
   - Platform (LinkedIn/Twitter)
   - Timestamp
   - Browser & version
   - Operating system
   - Device type
   - IP address
   - Screen resolution
   - Timezone

### 3. View Analytics

Go to `/dashboard` to see:
- Total scans
- Scans by platform
- Timeline charts
- Peak hours
- Device breakdown
- Browser statistics
- Recent visits table

---

## 🔧 Troubleshooting

### QR Codes Not Loading

Check browser console for errors. Make sure:
- Netlify functions are deployed
- Environment variables are set

### Tracking Not Working

1. Check Supabase connection:
   - Verify `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set
   - Check Supabase dashboard for errors

2. Verify table exists:
   ```sql
   SELECT * FROM visits LIMIT 1;
   ```

3. Check Row Level Security policies are enabled

### Dashboard Shows No Data

- Make sure you've scanned the QR codes or visited `/track/linkedin` or `/track/twitter`
- Check Supabase table has data
- Refresh the dashboard

---

## 🎨 Customization

### Change Colors

Edit `public/index.html` and `public/dashboard.html`:

```css
:root {
  --bg-primary: #0a0a0b;      /* Main background */
  --accent-linkedin: #0077b5;  /* LinkedIn color */
  --accent-twitter: #1da1f2;   /* Twitter color */
}
```

### Update Profile URLs

Update `.env` file (local) or Netlify environment variables (production):

```bash
LINKEDIN_URL=https://linkedin.com/in/yourprofile
TWITTER_URL=https://twitter.com/yourhandle
```

### Add More Platforms

1. Update `netlify/functions/track.js` to add new platform
2. Update `netlify/functions/qrcodes.js` to generate new QR code
3. Add new card in `public/index.html`

---

## 📈 Next Steps

- [ ] Add custom domain in Netlify
- [ ] Set up email notifications for new scans
- [ ] Add export functionality for analytics
- [ ] Create weekly/monthly reports
- [ ] Add geographic location tracking
- [ ] Implement A/B testing for different QR designs

---

## 🆘 Support

If you encounter issues:

1. Check the terminal logs for errors
2. Verify Supabase connection
3. Check Netlify function logs
4. Review browser console for errors

**Everything is working perfectly now! 🎉**

