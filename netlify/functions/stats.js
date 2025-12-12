const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client only if credentials are provided
let supabase = null;
if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
  );
}

exports.handler = async (event, context) => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        totalVisits: 0,
        byPlatform: [],
        byBrowser: [],
        byOS: [],
        byDeviceType: [],
        timeline: [],
        hourly: [],
        recentVisits: []
      })
    };
  }

  try {
    const stats = {};

    // Total visits
    const { count: totalVisits } = await supabase
      .from('visits')
      .select('*', { count: 'exact', head: true });
    stats.totalVisits = totalVisits || 0;

    // Get all visits for aggregation
    const { data: allVisits } = await supabase
      .from('visits')
      .select('*')
      .order('created_at', { ascending: false });

    const visits = allVisits || [];

    // Visits by platform
    const platformCounts = {};
    visits.forEach(v => {
      platformCounts[v.platform] = (platformCounts[v.platform] || 0) + 1;
    });
    stats.byPlatform = Object.entries(platformCounts).map(([platform, count]) => ({ platform, count }));

    // Visits by browser
    const browserCounts = {};
    visits.forEach(v => {
      browserCounts[v.browser] = (browserCounts[v.browser] || 0) + 1;
    });
    stats.byBrowser = Object.entries(browserCounts)
      .map(([browser, count]) => ({ browser, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Visits by OS
    const osCounts = {};
    visits.forEach(v => {
      osCounts[v.os] = (osCounts[v.os] || 0) + 1;
    });
    stats.byOS = Object.entries(osCounts)
      .map(([os, count]) => ({ os, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Visits by device type
    const deviceCounts = {};
    visits.forEach(v => {
      const deviceType = v.device_type || 'desktop';
      deviceCounts[deviceType] = (deviceCounts[deviceType] || 0) + 1;
    });
    stats.byDeviceType = Object.entries(deviceCounts)
      .map(([device_type, count]) => ({ device_type, count }))
      .sort((a, b) => b.count - a.count);

    // Timeline (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const timelineData = {};
    visits
      .filter(v => new Date(v.created_at) >= thirtyDaysAgo)
      .forEach(v => {
        const date = v.created_at.split('T')[0];
        const key = `${date}-${v.platform}`;
        if (!timelineData[key]) {
          timelineData[key] = { date, platform: v.platform, count: 0 };
        }
        timelineData[key].count++;
      });
    stats.timeline = Object.values(timelineData).sort((a, b) => a.date.localeCompare(b.date));

    // Hourly distribution
    const hourlyCounts = {};
    visits.forEach(v => {
      const hour = new Date(v.created_at).getHours().toString().padStart(2, '0');
      hourlyCounts[hour] = (hourlyCounts[hour] || 0) + 1;
    });
    stats.hourly = Object.entries(hourlyCounts)
      .map(([hour, count]) => ({ hour, count }))
      .sort((a, b) => a.hour.localeCompare(b.hour));

    // Recent visits
    stats.recentVisits = visits.slice(0, 20).map(v => ({
      id: v.id,
      platform: v.platform,
      timestamp: v.created_at,
      browser: v.browser,
      os: v.os,
      device_type: v.device_type,
      device_vendor: v.device_vendor
    }));

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify(stats)
    };
  } catch (err) {
    console.error('Stats error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to fetch stats' })
    };
  }
};

