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
  // Extract platform from path
  const pathParts = event.path.split('/');
  const platform = pathParts[pathParts.length - 1];
  
  const validPlatforms = ['linkedin', 'twitter'];
  
  if (!validPlatforms.includes(platform)) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid platform' })
    };
  }

  const userAgent = event.headers['user-agent'] || '';
  const parser = new UAParser(userAgent);
  const uaResult = parser.getResult();

  // Get client IP
  const ip = event.headers['x-forwarded-for']?.split(',')[0] || 
             event.headers['client-ip'] || 
             'unknown';

  // Insert visit record into Supabase
  try {
    if (supabase) {
      console.log('✅ Supabase connected, inserting visit for:', platform);
      const { data, error } = await supabase.from('visits').insert({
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
        language: event.headers['accept-language']?.split(',')[0] || 'Unknown'
      });
      
      if (error) {
        console.error('❌ Supabase insert error:', error);
      } else {
        console.log('✅ Visit recorded successfully');
      }
    } else {
      console.log('⚠️  Supabase not configured');
    }
  } catch (err) {
    console.error('❌ Database error:', err);
  }

  // Redirect to actual profile
  return {
    statusCode: 302,
    headers: {
      Location: CONFIG[platform].url
    }
  };
};

