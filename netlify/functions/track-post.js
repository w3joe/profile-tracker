const { createClient } = require('@supabase/supabase-js');
const UAParser = require('ua-parser-js');

// Initialize Supabase client only if credentials are provided
let supabase = null;
if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
  supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
  );
}

// Configuration
const CONFIG = {
  linkedin: {
    url: process.env.LINKEDIN_URL || 'https://linkedin.com/in/yourprofile'
  },
  twitter: {
    url: process.env.TWITTER_URL || 'https://twitter.com/yourhandle'
  }
};

exports.handler = async (event, context) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      }
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch (e) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid JSON' })
    };
  }

  const { platform, screenWidth, screenHeight, timezone } = body;
  const validPlatforms = ['linkedin', 'twitter'];
  
  if (!validPlatforms.includes(platform)) {
    return {
      statusCode: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: 'Invalid platform' })
    };
  }

  const userAgent = event.headers['user-agent'] || '';
  const parser = new UAParser(userAgent);
  const uaResult = parser.getResult();

  const ip = event.headers['x-forwarded-for']?.split(',')[0] || 
             event.headers['client-ip'] || 
             'unknown';

  // Insert visit record into Supabase
  try {
    if (supabase) {
      await supabase.from('visits').insert({
        platform,
        ip,
        user_agent: userAgent,
        browser: uaResult.browser.name || 'Unknown',
        browser_version: uaResult.browser.version || 'Unknown',
        os: uaResult.os.name || 'Unknown',
        os_version: uaResult.os.version || 'Unknown',
        device_type: uaResult.device.type || 'desktop',
        device_vendor: uaResult.device.vendor || 'Unknown',
        device_model: uaResult.device.model || 'Unknown',
        referrer: event.headers['referer'] || 'direct',
        language: event.headers['accept-language']?.split(',')[0] || 'Unknown',
        screen_width: screenWidth || null,
        screen_height: screenHeight || null,
        timezone: timezone || null
      });
    }
  } catch (err) {
    console.error('Database error:', err);
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({ 
      success: true, 
      redirect: CONFIG[platform].url 
    })
  };
};

