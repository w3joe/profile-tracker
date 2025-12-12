const QRCode = require('qrcode');

// Configuration - Update these with your actual profile URLs
const CONFIG = {
  linkedin: {
    url: process.env.LINKEDIN_URL || 'https://linkedin.com/in/yourprofile',
    name: 'LinkedIn'
  },
  twitter: {
    url: process.env.TWITTER_URL || 'https://twitter.com/yourhandle',
    name: 'Twitter/X'
  },
  baseUrl: process.env.URL || 'http://localhost:8888'
};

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

exports.handler = async (event, context) => {
  const linkedinQR = await generateQRCode(`${CONFIG.baseUrl}/track/linkedin`);
  const twitterQR = await generateQRCode(`${CONFIG.baseUrl}/track/twitter`);

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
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
    })
  };
};

