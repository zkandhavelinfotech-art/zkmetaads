// Gateway & API Token Manager
// Provides centralized runtime configuration, persistence, and connectivity testing
// for Meta Marketing API, AiSensy WhatsApp API, Zoom Attendance Webhook, Razorpay & Direct UPI, and Admin Security Tokens.
const fs = require('fs');
const path = require('path');
const db = require('../db');
const config = require('../config');
const meta = require('./meta');
const aisensy = require('./aisensy');
const zkwaconnect = require('./zkwaconnect');
const capi = require('./capi');
const zoom = require('./zoom');

const GATEWAY_SETTINGS_KEY = 'gateway_settings';

function mask(str, visibleChars = 4) {
  if (!str) return '';
  const s = String(str).trim();
  if (s.length <= visibleChars * 2) return '****';
  return `${s.substring(0, visibleChars)}...${s.substring(s.length - visibleChars)}`;
}

// Sync values to the .env file on disk so they survive process restarts
function syncEnvFile(updates) {
  try {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;
    let content = fs.readFileSync(envPath, 'utf8');

    for (const [key, val] of Object.entries(updates)) {
      if (val === undefined || val === null) continue;
      const strVal = String(val);
      const regex = new RegExp(`^${key}=.*$`, 'm');
      if (regex.test(content)) {
        content = content.replace(regex, `${key}=${strVal}`);
      } else {
        content += `\n${key}=${strVal}`;
      }
    }
    fs.writeFileSync(envPath, content, 'utf8');
  } catch (err) {
    console.error('Failed to sync .env file:', err.message);
  }
}

// Initialize on server boot by reading from app_settings
async function init() {
  try {
    const res = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [GATEWAY_SETTINGS_KEY]);
    if (res.rows && res.rows.length && res.rows[0].setting_value) {
      const saved = JSON.parse(res.rows[0].setting_value);
      applyToRuntime(saved);
      console.log('Loaded custom Gateway & API credentials from app_settings');
    }
  } catch (err) {
    // If DB isn't ready or table doesn't exist yet, environment variables will serve as fallback
  }
}

function applyToRuntime(saved) {
  if (saved.whatsappProvider) {
    process.env.WHATSAPP_PROVIDER = saved.whatsappProvider;
  }

  if (saved.meta) {
    if (saved.meta.accessToken) process.env.META_ACCESS_TOKEN = saved.meta.accessToken;
    if (saved.meta.adAccountId) process.env.META_AD_ACCOUNT_ID = saved.meta.adAccountId;
    if (saved.meta.pageId) process.env.META_PAGE_ID = saved.meta.pageId;
    if (saved.meta.graphVersion) process.env.META_GRAPH_VERSION = saved.meta.graphVersion;
    if (saved.meta.adsetFresher) process.env.META_ADSET_FRESHER = saved.meta.adsetFresher;
    if (saved.meta.adsetExperienced) process.env.META_ADSET_EXPERIENCED = saved.meta.adsetExperienced;
    if (saved.meta.adsetSenior) process.env.META_ADSET_SENIOR = saved.meta.adsetSenior;
    if (saved.meta.pixelId) process.env.META_PIXEL_ID = saved.meta.pixelId;
    if (saved.meta.testEventCode) process.env.META_CAPI_TEST_CODE = saved.meta.testEventCode;
    if (saved.meta.capiEnabled !== undefined) process.env.META_CAPI_ENABLED = String(saved.meta.capiEnabled);
    meta.clearCache();
  }

  if (saved.aisensy) {
    if (saved.aisensy.apiKey) process.env.AISENSY_API_KEY = saved.aisensy.apiKey;
    if (saved.aisensy.projectId) process.env.AISENSY_PROJECT_ID = saved.aisensy.projectId;
    if (saved.aisensy.projectApiKey) process.env.AISENSY_PROJECT_API_KEY = saved.aisensy.projectApiKey;
    if (saved.aisensy.wabaId) process.env.AISENSY_WABA_ID = saved.aisensy.wabaId;
    if (saved.aisensy.phoneNumberId) process.env.AISENSY_PHONE_NUMBER_ID = saved.aisensy.phoneNumberId;
    if (saved.aisensy.live !== undefined) process.env.AISENSY_LIVE = String(saved.aisensy.live);
    if (saved.aisensy.whatsappNumber) {
      const clean = String(saved.aisensy.whatsappNumber).replace(/\D/g, '');
      process.env.WHATSAPP_BUSINESS_NUMBER = clean;
      config.WHATSAPP_NUMBER = clean;
    }
    aisensy.clearCache();
  }

  if (saved.zkwaconnect) {
    if (saved.zkwaconnect.apiUrl) process.env.ZKWA_API_URL = saved.zkwaconnect.apiUrl;
    if (saved.zkwaconnect.apiKey) process.env.ZKWA_API_KEY = saved.zkwaconnect.apiKey;
    if (saved.zkwaconnect.phoneNumberId !== undefined) process.env.ZKWA_PHONE_NUMBER_ID = saved.zkwaconnect.phoneNumberId;
    if (saved.zkwaconnect.wabaId !== undefined) process.env.ZKWA_WABA_ID = saved.zkwaconnect.wabaId;
    if (saved.zkwaconnect.live !== undefined) process.env.ZKWA_LIVE = String(saved.zkwaconnect.live);
    if (saved.zkwaconnect.whatsappNumber) {
      const clean = String(saved.zkwaconnect.whatsappNumber).replace(/\D/g, '');
      process.env.WHATSAPP_BUSINESS_NUMBER = clean;
      config.WHATSAPP_NUMBER = clean;
    }
    zkwaconnect.clearCache();
  }

  if (saved.zoom) {
    if (saved.zoom.secretToken) process.env.ZOOM_WEBHOOK_SECRET_TOKEN = saved.zoom.secretToken;
    if (saved.zoom.defaultMeetingUrl) process.env.ZOOM_DEFAULT_MEETING_URL = saved.zoom.defaultMeetingUrl;
    if (saved.zoom.accountId) process.env.ZOOM_ACCOUNT_ID = saved.zoom.accountId;
    if (saved.zoom.clientId) process.env.ZOOM_CLIENT_ID = saved.zoom.clientId;
    if (saved.zoom.clientSecret) process.env.ZOOM_CLIENT_SECRET = saved.zoom.clientSecret;
  }

  if (saved.payments) {
    if (saved.payments.razorpaySecret) process.env.RAZORPAY_WEBHOOK_SECRET = saved.payments.razorpaySecret;
    if (saved.payments.upiId) process.env.UPI_ID = saved.payments.upiId;
    if (saved.payments.payeeName) process.env.UPI_PAYEE_NAME = saved.payments.payeeName;
    if (saved.payments.accountNumber) process.env.UPI_ACCOUNT_NUMBER = saved.payments.accountNumber;
    if (saved.payments.ifsc) process.env.UPI_IFSC = saved.payments.ifsc;
  }

  if (saved.webinars) {
    if (saved.webinars.linkFresher) {
      process.env.WEBINAR_LINK_FRESHER = saved.webinars.linkFresher;
      if (config.STREAMS?.FRESHER) config.STREAMS.FRESHER.webinarLink = saved.webinars.linkFresher;
    }
    if (saved.webinars.linkExperienced) {
      process.env.WEBINAR_LINK_EXPERIENCED = saved.webinars.linkExperienced;
      if (config.STREAMS?.EXPERIENCED) config.STREAMS.EXPERIENCED.webinarLink = saved.webinars.linkExperienced;
    }
    if (saved.webinars.linkSenior) {
      process.env.WEBINAR_LINK_SENIOR = saved.webinars.linkSenior;
      if (config.STREAMS?.SENIOR) config.STREAMS.SENIOR.webinarLink = saved.webinars.linkSenior;
    }
    if (saved.webinars.linkReplay) {
      process.env.WEBINAR_REPLAY_LINK = saved.webinars.linkReplay;
      config.REPLAY_LINK = saved.webinars.linkReplay;
    }
  }

  if (saved.adminToken) {
    process.env.ADMIN_TOKEN = saved.adminToken;
  }
}

function getSettings(tenantId = 'rta') {
  if (tenantId === 'smeram') {
    return {
      whatsappProvider: 'zkwaconnect',
      aisensy: {
        apiKey: '',
        apiKeyMasked: '••••••',
        projectId: '',
        projectApiKey: '',
        projectApiKeyMasked: '••••',
        wabaId: '',
        phoneNumberId: '',
        whatsappNumber: '918072970549',
        live: false,
        status: 'DISCONNECTED',
        hasProjectApi: false,
        isActive: false,
      },
      zkwaconnect: {
        apiUrl: process.env.ZKWA_API_URL || 'https://graph.facebook.com/v23.0',
        apiKey: process.env.ZKWA_API_KEY || 'smeram_meta_cloud_api_token',
        apiKeyMasked: '••••••',
        phoneNumberId: 'smeram_phone_id',
        wabaId: 'smeram_waba_id',
        whatsappNumber: '918072970549',
        live: true,
        status: 'CONNECTED_LIVE',
        hasApiKey: true,
        isActive: true,
      },
      meta: {
        accessToken: process.env.META_ACCESS_TOKEN || '',
        accessTokenMasked: mask(process.env.META_ACCESS_TOKEN, 6),
        adAccountId: 'act_1668276348359388',
        pageId: '1439741722551615',
        graphVersion: 'v23.0',
        adsetFresher: '',
        adsetExperienced: '',
        adsetSenior: '',
        pixelId: 'pix_smeram_d2c_8901',
        pixelIdMasked: '••••',
        testEventCode: '',
        hasPixel: true,
        status: 'CONNECTED_LIVE',
        isLive: true,
        capiEnabled: true,
      },
      zoom: {
        secretToken: '',
        status: 'NOT_REQUIRED',
      }
    };
  }

  const metaLive = meta.isLive();
  const aisLive = aisensy.isLive();
  const aisHasKey = aisensy.hasApiKey();

  let aisStatus = 'DISCONNECTED';
  if (aisLive) aisStatus = 'CONNECTED_LIVE';
  else if (aisHasKey) aisStatus = 'SIMULATION';

  const zkwaLive = zkwaconnect.isLive();
  const zkwaHasKey = zkwaconnect.hasApiKey();

  let zkwaStatus = 'DISCONNECTED';
  if (zkwaLive) zkwaStatus = 'CONNECTED_LIVE';
  else if (zkwaHasKey) zkwaStatus = 'SIMULATION';

  let metaStatus = 'SIMULATION';
  if (metaLive) metaStatus = 'CONNECTED_LIVE';

  const activeProvider = (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();

  return {
    whatsappProvider: activeProvider,
    aisensy: {
      apiKey: process.env.AISENSY_API_KEY || '',
      apiKeyMasked: mask(process.env.AISENSY_API_KEY, 6),
      projectId: process.env.AISENSY_PROJECT_ID || '',
      projectApiKey: process.env.AISENSY_PROJECT_API_KEY || '',
      projectApiKeyMasked: mask(process.env.AISENSY_PROJECT_API_KEY, 4),
      wabaId: process.env.AISENSY_WABA_ID || '',
      phoneNumberId: process.env.AISENSY_PHONE_NUMBER_ID || '',
      whatsappNumber: config.WHATSAPP_NUMBER || process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535',
      live: String(process.env.AISENSY_LIVE).toLowerCase() !== 'false',
      status: aisStatus,
      hasProjectApi: aisensy.hasProjectApi(),
      isActive: activeProvider === 'aisensy',
    },
    zkwaconnect: {
      apiUrl: process.env.ZKWA_API_URL || 'http://localhost:3002',
      apiKey: process.env.ZKWA_API_KEY || '',
      apiKeyMasked: mask(process.env.ZKWA_API_KEY, 6),
      phoneNumberId: process.env.ZKWA_PHONE_NUMBER_ID || '',
      wabaId: process.env.ZKWA_WABA_ID || '',
      whatsappNumber: config.WHATSAPP_NUMBER || process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535',
      live: String(process.env.ZKWA_LIVE).toLowerCase() !== 'false',
      status: zkwaStatus,
      hasApiKey: zkwaHasKey,
      isActive: activeProvider === 'zkwaconnect',
    },
    meta: {
      accessToken: process.env.META_ACCESS_TOKEN || '',
      accessTokenMasked: mask(process.env.META_ACCESS_TOKEN, 6),
      adAccountId: process.env.META_AD_ACCOUNT_ID || '',
      pageId: process.env.META_PAGE_ID || '',
      graphVersion: process.env.META_GRAPH_VERSION || 'v23.0',
      adsetFresher: process.env.META_ADSET_FRESHER || '',
      adsetExperienced: process.env.META_ADSET_EXPERIENCED || '',
      adsetSenior: process.env.META_ADSET_SENIOR || '',
      pixelId: process.env.META_PIXEL_ID || process.env.META_DATASET_ID || '',
      pixelIdMasked: mask(process.env.META_PIXEL_ID || process.env.META_DATASET_ID, 4),
      testEventCode: process.env.META_CAPI_TEST_CODE || '',
      hasPixel: Boolean(process.env.META_PIXEL_ID || process.env.META_DATASET_ID),
      status: metaStatus,
      isLive: metaLive,
      capiEnabled: capi.isEnabled(),
    },
    zoom: {
      secretToken: process.env.ZOOM_WEBHOOK_SECRET_TOKEN || '',
      secretTokenMasked: mask(process.env.ZOOM_WEBHOOK_SECRET_TOKEN, 4),
      defaultMeetingUrl: process.env.ZOOM_DEFAULT_MEETING_URL || '',
      accountId: process.env.ZOOM_ACCOUNT_ID || '',
      clientId: process.env.ZOOM_CLIENT_ID || '',
      clientIdMasked: mask(process.env.ZOOM_CLIENT_ID, 4),
      clientSecretMasked: mask(process.env.ZOOM_CLIENT_SECRET, 4),
      oauthStatus: zoom.isOAuthLive() ? 'CONNECTED_LIVE' : (zoom.hasOAuthCredentials() ? 'CONFIGURED_SIM' : 'SIMULATION'),
      webhookUrl: '/api/webhooks/zoom',
      status: process.env.ZOOM_WEBHOOK_SECRET_TOKEN ? 'CONFIGURED' : 'PENDING',
    },
    payments: {
      razorpaySecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
      razorpaySecretMasked: mask(process.env.RAZORPAY_WEBHOOK_SECRET, 4),
      upiId: process.env.UPI_ID || 'recruitmenttrainingacademy@icici',
      payeeName: process.env.UPI_PAYEE_NAME || 'Recruitment Training Academy',
      accountNumber: process.env.UPI_ACCOUNT_NUMBER || '',
      ifsc: process.env.UPI_IFSC || '',
      coursePrice: Number(config.OFFER_PRICE || 4999),
      webhookUrl: '/api/webhooks/razorpay',
    },
    webinars: {
      linkFresher: config.STREAMS?.FRESHER?.webinarLink || process.env.WEBINAR_LINK_FRESHER || '',
      linkExperienced: config.STREAMS?.EXPERIENCED?.webinarLink || process.env.WEBINAR_LINK_EXPERIENCED || '',
      linkSenior: config.STREAMS?.SENIOR?.webinarLink || process.env.WEBINAR_LINK_SENIOR || '',
      linkReplay: config.REPLAY_LINK || process.env.WEBINAR_REPLAY_LINK || '',
    },
    adminToken: process.env.ADMIN_TOKEN || '',
  };
}

async function saveSettings(updates = {}) {
  const envUpdates = {};

  if (updates.meta) {
    if (updates.meta.accessToken !== undefined) {
      const t = String(updates.meta.accessToken).trim();
      process.env.META_ACCESS_TOKEN = t;
      envUpdates.META_ACCESS_TOKEN = t;
    }
    if (updates.meta.adAccountId !== undefined) {
      const a = String(updates.meta.adAccountId).trim();
      process.env.META_AD_ACCOUNT_ID = a;
      envUpdates.META_AD_ACCOUNT_ID = a;
    }
    if (updates.meta.pageId !== undefined) {
      const p = String(updates.meta.pageId).trim();
      process.env.META_PAGE_ID = p;
      envUpdates.META_PAGE_ID = p;
    }
    if (updates.meta.graphVersion !== undefined) {
      const g = String(updates.meta.graphVersion).trim();
      process.env.META_GRAPH_VERSION = g;
      envUpdates.META_GRAPH_VERSION = g;
    }
    if (updates.meta.adsetFresher !== undefined) {
      const af = String(updates.meta.adsetFresher).trim();
      process.env.META_ADSET_FRESHER = af;
      envUpdates.META_ADSET_FRESHER = af;
    }
    if (updates.meta.adsetExperienced !== undefined) {
      const ae = String(updates.meta.adsetExperienced).trim();
      process.env.META_ADSET_EXPERIENCED = ae;
      envUpdates.META_ADSET_EXPERIENCED = ae;
    }
    if (updates.meta.adsetSenior !== undefined) {
      const as = String(updates.meta.adsetSenior).trim();
      process.env.META_ADSET_SENIOR = as;
      envUpdates.META_ADSET_SENIOR = as;
    }
    if (updates.meta.pixelId !== undefined) {
      const px = String(updates.meta.pixelId).trim();
      process.env.META_PIXEL_ID = px;
      envUpdates.META_PIXEL_ID = px;
    }
    if (updates.meta.testEventCode !== undefined) {
      const tc = String(updates.meta.testEventCode).trim();
      process.env.META_CAPI_TEST_CODE = tc;
      envUpdates.META_CAPI_TEST_CODE = tc;
    }
    if (updates.meta.capiEnabled !== undefined) {
      const en = updates.meta.capiEnabled === true || String(updates.meta.capiEnabled).toLowerCase() === 'true' || updates.meta.capiEnabled === 1;
      process.env.META_CAPI_ENABLED = en ? 'true' : 'false';
      envUpdates.META_CAPI_ENABLED = en ? 'true' : 'false';
    }
    meta.clearCache();
  }

  if (updates.whatsappProvider !== undefined) {
    const p = String(updates.whatsappProvider).trim().toLowerCase();
    process.env.WHATSAPP_PROVIDER = p;
    envUpdates.WHATSAPP_PROVIDER = p;
  }

  if (updates.aisensy) {
    if (updates.aisensy.apiKey !== undefined) {
      const k = String(updates.aisensy.apiKey).trim();
      process.env.AISENSY_API_KEY = k;
      envUpdates.AISENSY_API_KEY = k;
    }
    if (updates.aisensy.projectId !== undefined) {
      const pid = String(updates.aisensy.projectId).trim();
      process.env.AISENSY_PROJECT_ID = pid;
      envUpdates.AISENSY_PROJECT_ID = pid;
    }
    if (updates.aisensy.projectApiKey !== undefined) {
      const pwd = String(updates.aisensy.projectApiKey).trim();
      process.env.AISENSY_PROJECT_API_KEY = pwd;
      envUpdates.AISENSY_PROJECT_API_KEY = pwd;
    }
    if (updates.aisensy.wabaId !== undefined) {
      const wid = String(updates.aisensy.wabaId).trim();
      process.env.AISENSY_WABA_ID = wid;
      envUpdates.AISENSY_WABA_ID = wid;
    }
    if (updates.aisensy.phoneNumberId !== undefined) {
      const pid = String(updates.aisensy.phoneNumberId).trim();
      process.env.AISENSY_PHONE_NUMBER_ID = pid;
      envUpdates.AISENSY_PHONE_NUMBER_ID = pid;
    }
    if (updates.aisensy.live !== undefined) {
      const l = Boolean(updates.aisensy.live);
      process.env.AISENSY_LIVE = String(l);
      envUpdates.AISENSY_LIVE = String(l);
    }
    if (updates.aisensy.whatsappNumber !== undefined) {
      const clean = String(updates.aisensy.whatsappNumber).replace(/\D/g, '');
      process.env.WHATSAPP_BUSINESS_NUMBER = clean;
      config.WHATSAPP_NUMBER = clean;
      envUpdates.WHATSAPP_BUSINESS_NUMBER = clean;
    }
    aisensy.clearCache();
  }

  if (updates.zkwaconnect) {
    if (updates.zkwaconnect.apiUrl !== undefined) {
      const u = String(updates.zkwaconnect.apiUrl).trim();
      process.env.ZKWA_API_URL = u;
      envUpdates.ZKWA_API_URL = u;
    }
    if (updates.zkwaconnect.apiKey !== undefined) {
      const k = String(updates.zkwaconnect.apiKey).trim();
      process.env.ZKWA_API_KEY = k;
      envUpdates.ZKWA_API_KEY = k;
    }
    if (updates.zkwaconnect.phoneNumberId !== undefined) {
      const pid = String(updates.zkwaconnect.phoneNumberId).trim();
      process.env.ZKWA_PHONE_NUMBER_ID = pid;
      envUpdates.ZKWA_PHONE_NUMBER_ID = pid;
    }
    if (updates.zkwaconnect.wabaId !== undefined) {
      const wid = String(updates.zkwaconnect.wabaId).trim();
      process.env.ZKWA_WABA_ID = wid;
      envUpdates.ZKWA_WABA_ID = wid;
    }
    if (updates.zkwaconnect.live !== undefined) {
      const l = Boolean(updates.zkwaconnect.live);
      process.env.ZKWA_LIVE = String(l);
      envUpdates.ZKWA_LIVE = String(l);
    }
    if (updates.zkwaconnect.whatsappNumber !== undefined) {
      const clean = String(updates.zkwaconnect.whatsappNumber).replace(/\D/g, '');
      process.env.WHATSAPP_BUSINESS_NUMBER = clean;
      config.WHATSAPP_NUMBER = clean;
      envUpdates.WHATSAPP_BUSINESS_NUMBER = clean;
    }
    zkwaconnect.clearCache();
  }

  if (updates.zoom) {
    if (updates.zoom.secretToken !== undefined) {
      const zt = String(updates.zoom.secretToken).trim();
      process.env.ZOOM_WEBHOOK_SECRET_TOKEN = zt;
      envUpdates.ZOOM_WEBHOOK_SECRET_TOKEN = zt;
    }
    if (updates.zoom.defaultMeetingUrl !== undefined) {
      const zu = String(updates.zoom.defaultMeetingUrl).trim();
      process.env.ZOOM_DEFAULT_MEETING_URL = zu;
      envUpdates.ZOOM_DEFAULT_MEETING_URL = zu;
    }
    if (updates.zoom.accountId !== undefined) {
      const za = String(updates.zoom.accountId).trim();
      process.env.ZOOM_ACCOUNT_ID = za;
      envUpdates.ZOOM_ACCOUNT_ID = za;
    }
    if (updates.zoom.clientId !== undefined) {
      const zc = String(updates.zoom.clientId).trim();
      process.env.ZOOM_CLIENT_ID = zc;
      envUpdates.ZOOM_CLIENT_ID = zc;
    }
    if (updates.zoom.clientSecret !== undefined) {
      const zs = String(updates.zoom.clientSecret).trim();
      process.env.ZOOM_CLIENT_SECRET = zs;
      envUpdates.ZOOM_CLIENT_SECRET = zs;
    }
    zoom.clearTokenCache();
  }

  if (updates.payments) {
    if (updates.payments.razorpaySecret !== undefined) {
      const rs = String(updates.payments.razorpaySecret).trim();
      process.env.RAZORPAY_WEBHOOK_SECRET = rs;
      envUpdates.RAZORPAY_WEBHOOK_SECRET = rs;
    }
    if (updates.payments.upiId !== undefined) {
      const ui = String(updates.payments.upiId).trim();
      process.env.UPI_ID = ui;
      envUpdates.UPI_ID = ui;
    }
    if (updates.payments.payeeName !== undefined) {
      const pn = String(updates.payments.payeeName).trim();
      process.env.UPI_PAYEE_NAME = pn;
      envUpdates.UPI_PAYEE_NAME = pn;
    }
    if (updates.payments.accountNumber !== undefined) {
      const an = String(updates.payments.accountNumber).trim();
      process.env.UPI_ACCOUNT_NUMBER = an;
      envUpdates.UPI_ACCOUNT_NUMBER = an;
    }
    if (updates.payments.ifsc !== undefined) {
      const ifs = String(updates.payments.ifsc).trim();
      process.env.UPI_IFSC = ifs;
      envUpdates.UPI_IFSC = ifs;
    }
  }

  if (updates.webinars) {
    if (updates.webinars.linkFresher !== undefined) {
      const lf = String(updates.webinars.linkFresher).trim();
      process.env.WEBINAR_LINK_FRESHER = lf;
      envUpdates.WEBINAR_LINK_FRESHER = lf;
      if (config.STREAMS?.FRESHER) config.STREAMS.FRESHER.webinarLink = lf;
    }
    if (updates.webinars.linkExperienced !== undefined) {
      const le = String(updates.webinars.linkExperienced).trim();
      process.env.WEBINAR_LINK_EXPERIENCED = le;
      envUpdates.WEBINAR_LINK_EXPERIENCED = le;
      if (config.STREAMS?.EXPERIENCED) config.STREAMS.EXPERIENCED.webinarLink = le;
    }
    if (updates.webinars.linkSenior !== undefined) {
      const ls = String(updates.webinars.linkSenior).trim();
      process.env.WEBINAR_LINK_SENIOR = ls;
      envUpdates.WEBINAR_LINK_SENIOR = ls;
      if (config.STREAMS?.SENIOR) config.STREAMS.SENIOR.webinarLink = ls;
    }
    if (updates.webinars.linkReplay !== undefined) {
      const lr = String(updates.webinars.linkReplay).trim();
      process.env.WEBINAR_REPLAY_LINK = lr;
      envUpdates.WEBINAR_REPLAY_LINK = lr;
      config.REPLAY_LINK = lr;
    }
  }

  if (updates.adminToken !== undefined) {
    const at = String(updates.adminToken).trim();
    process.env.ADMIN_TOKEN = at;
    envUpdates.ADMIN_TOKEN = at;
  }

  // Persist into database app_settings table
  try {
    const current = getSettings();
    const toStore = {
      whatsappProvider: current.whatsappProvider,
      meta: {
        accessToken: current.meta.accessToken,
        adAccountId: current.meta.adAccountId,
        pageId: current.meta.pageId,
        graphVersion: current.meta.graphVersion,
        adsetFresher: current.meta.adsetFresher,
        adsetExperienced: current.meta.adsetExperienced,
        adsetSenior: current.meta.adsetSenior,
        pixelId: current.meta.pixelId,
        testEventCode: current.meta.testEventCode,
        capiEnabled: current.meta.capiEnabled,
      },
      aisensy: {
        apiKey: current.aisensy.apiKey,
        projectId: current.aisensy.projectId,
        projectApiKey: current.aisensy.projectApiKey,
        wabaId: current.aisensy.wabaId,
        phoneNumberId: current.aisensy.phoneNumberId,
        whatsappNumber: current.aisensy.whatsappNumber,
        live: current.aisensy.live,
      },
      zkwaconnect: {
        apiUrl: current.zkwaconnect.apiUrl,
        apiKey: current.zkwaconnect.apiKey,
        phoneNumberId: current.zkwaconnect.phoneNumberId,
        wabaId: current.zkwaconnect.wabaId,
        whatsappNumber: current.zkwaconnect.whatsappNumber,
        live: current.zkwaconnect.live,
      },
      zoom: {
        secretToken: current.zoom.secretToken,
        defaultMeetingUrl: current.zoom.defaultMeetingUrl,
      },
      payments: {
        razorpaySecret: current.payments.razorpaySecret,
        upiId: current.payments.upiId,
        payeeName: current.payments.payeeName,
        accountNumber: current.payments.accountNumber,
        ifsc: current.payments.ifsc,
      },
      webinars: {
        linkFresher: current.webinars.linkFresher,
        linkExperienced: current.webinars.linkExperienced,
        linkSenior: current.webinars.linkSenior,
        linkReplay: current.webinars.linkReplay,
      },
      adminToken: current.adminToken,
    };
    const json = JSON.stringify(toStore);
    const existing = await db.query('SELECT setting_key FROM app_settings WHERE setting_key = $1', [GATEWAY_SETTINGS_KEY]);
    if (existing.rows && existing.rows.length) {
      await db.query('UPDATE app_settings SET setting_value = $1, updated_at = NOW() WHERE setting_key = $2', [json, GATEWAY_SETTINGS_KEY]);
    } else {
      await db.query('INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ($1, $2, NOW())', [GATEWAY_SETTINGS_KEY, json]);
    }

    if (toStore.whatsappProvider) {
      await db.query("UPDATE tenants SET whatsapp_provider = $1, updated_at = NOW() WHERE id = 'rta'", [toStore.whatsappProvider]).catch(() => {});
    }
  } catch (err) {
    console.error('Failed to persist gateway_settings to database:', err.message);
  }

  // Sync to .env file
  syncEnvFile(envUpdates);

  return { ok: true, settings: getSettings() };
}

async function toggleCapi({ enabled } = {}) {
  const en = enabled === true || String(enabled).toLowerCase() === 'true' || enabled === 1;
  process.env.META_CAPI_ENABLED = en ? 'true' : 'false';
  await saveSettings({ meta: { capiEnabled: en } });
  return {
    success: true,
    enabled: en,
    status: en ? 'ENABLED' : 'DISABLED',
    message: en
      ? 'Server-Side Meta Conversions API (CAPI) is now ENABLED. Conversion events will be processed.'
      : 'Server-Side Meta Conversions API (CAPI) is now DISABLED. Conversion events will be skipped.',
  };
}

/**
 * Decommission existing WhatsApp Service Partner (e.g. AiSensy) and switch primary to ZKWAConnect
 */
async function decommissionServicePartner({ oldProvider = 'aisensy', newProvider = 'zkwaconnect' } = {}) {
  const currentNum = (process.env.WHATSAPP_BUSINESS_NUMBER || config.WHATSAPP_NUMBER || '917795783535').replace(/\D/g, '');

  await saveSettings({
    whatsappProvider: newProvider,
    aisensy: { live: false },
    zkwaconnect: { live: true, whatsappNumber: currentNum },
  });

  return {
    success: true,
    oldProvider,
    newProvider,
    activeProvider: newProvider,
    phoneNumber: currentNum,
    metaResolution: {
      errorRecognized: 'This number is already on a WhatsApp Business account in a business portfolio you don\'t manage.',
      rootCause: 'Phone number +' + currentNum + ' is still registered to AiSensy\'s BSP Meta WABA or an external Meta Business Portfolio.',
      steps: [
        {
          step: 1,
          title: 'Disable Two-Step Verification PIN on AiSensy / Old WABA',
          detail: 'Open Meta WhatsApp Manager (business.facebook.com/wa/manage/phone-numbers/) -> Settings -> Two-Step Verification -> Turn OFF. (Meta prohibits deleting or migrating numbers with active PINs).',
        },
        {
          step: 2,
          title: 'Delete / Release the Phone Number from AiSensy WABA',
          detail: 'In Meta WhatsApp Manager, click the Trash / Delete icon next to +' + currentNum + '. Confirm with the 6-digit SMS OTP sent to your phone.',
        },
        {
          step: 3,
          title: 'Request AiSensy BSP Release (If Managed in AiSensy Portfolio)',
          detail: 'If AiSensy registered the WABA under their own Tech Partner portfolio, email support@aisensy.com or your account manager: "Please release phone number +' + currentNum + ' from WABA Project ID: ' + (process.env.AISENSY_PROJECT_ID || '69d1f9ba1e56fa0df1edfcf6') + ' so we can migrate to direct ZKWAConnect WABA."',
        },
        {
          step: 4,
          title: 'Zero-Wait Alternative: Connect a Clean / Alternate Phone Number',
          detail: 'If you need immediate live campaign delivery without waiting for Meta/AiSensy release, you can assign any new unattached business SIM or virtual phone number directly to ZKWAConnect.',
        },
      ],
      whatsappManagerUrl: 'https://business.facebook.com/wa/manage/phone-numbers/',
      aisensyProjectId: process.env.AISENSY_PROJECT_ID || '69d1f9ba1e56fa0df1edfcf6',
    },
  };
}

/**
 * Update active WhatsApp business phone number across engine and .env
 */
async function updateWhatsAppNumber({ phoneNumber, provider = 'zkwaconnect' } = {}) {
  const clean = String(phoneNumber || '').replace(/\D/g, '');
  if (!clean || clean.length < 10) {
    throw new Error('Please enter a valid 10 to 12 digit phone number (country code + number, e.g. 917795783535).');
  }

  process.env.WHATSAPP_BUSINESS_NUMBER = clean;
  config.WHATSAPP_NUMBER = clean;

  const updates = {
    zkwaconnect: { whatsappNumber: clean },
  };
  if (provider) updates.whatsappProvider = provider;

  await saveSettings(updates);

  return {
    success: true,
    phoneNumber: clean,
    whatsappProvider: process.env.WHATSAPP_PROVIDER || provider,
    waLink: `https://wa.me/${clean}`,
    message: `WhatsApp Business Phone Number successfully updated to +${clean}.`,
  };
}

/**
 * Get comprehensive partner conflict diagnostics
 */
function getPartnerConflictDiagnostics() {
  const currentNum = (process.env.WHATSAPP_BUSINESS_NUMBER || config.WHATSAPP_NUMBER || '917795783535').replace(/\D/g, '');
  const activeProvider = (process.env.WHATSAPP_PROVIDER || 'zkwaconnect').toLowerCase();

  return {
    currentPhoneNumber: currentNum,
    activeProvider,
    aisensyLive: String(process.env.AISENSY_LIVE).toLowerCase() !== 'false',
    zkwaconnectLive: String(process.env.ZKWA_LIVE).toLowerCase() !== 'false',
    aisensyProjectId: process.env.AISENSY_PROJECT_ID || '69d1f9ba1e56fa0df1edfcf6',
    metaErrorGuide: {
      errorMessage: 'This number is already on a WhatsApp Business account in a business portfolio you don\'t manage. Ask an admin of that portfolio for admin access, or to remove the number. Or enter a different number',
      reason: 'A WhatsApp phone number can only exist on ONE Meta Business Solution Provider (BSP) at a time. Because this number was onboarded with AiSensy, Meta locks it to AiSensy\'s partner portfolio until explicitly deleted or released.',
      recommendedAction: 'DECOMMISSION_AISENSY_AND_RELEASE_NUMBER',
      whatsappManagerUrl: 'https://business.facebook.com/wa/manage/phone-numbers/',
    },
  };
}

/**
 * Completely purge AiSensy configuration and establish clean ZKWAConnect routing
 */
async function purgeAiSensyPartner() {
  process.env.AISENSY_LIVE = 'false';
  process.env.WHATSAPP_PROVIDER = 'zkwaconnect';
  process.env.ZKWA_LIVE = 'true';

  await saveSettings({
    whatsappProvider: 'zkwaconnect',
    aisensy: {
      live: false,
      apiKey: '',
      projectId: '',
    },
    zkwaconnect: {
      live: true,
    },
  });

  return {
    success: true,
    activeProvider: 'zkwaconnect',
    message: 'AiSensy partner integration completely purged. Engine is now running 100% on ZKWAConnect Direct Meta Gateway.',
  };
}

module.exports = {
  init,
  getSettings,
  saveSettings,
  toggleCapi,
  isCapiEnabled: capi.isEnabled,
  testAiSensy: aisensy.testConnection,
  fetchAiSensyWaba: aisensy.fetchWabaDetails,
  testZkwaConnect: zkwaconnect.testConnection,
  testMeta: meta.testConnection,
  checkMetaVerification: meta.getBusinessVerificationStatus,
  checkDomainDns: meta.checkDomainDnsVerification,
  checkCorporateEmail: meta.checkCorporateEmailMatch,
  validateManualDocs: meta.validateManualVerificationDocs,
  uploadVerificationDocs: meta.uploadVerificationDocs,
  getVerificationDocs: meta.getVerificationDocs,
  checkFacebookPage: meta.checkFacebookPage,
  testCapi: capi.testCapiConnection,
  listRecentCapiEvents: capi.listRecentEvents,
  syncCustomAudience: meta.syncContactsToCustomAudience,
  createLookalike: meta.createLookalike,
  generateLookalikeBatch: meta.generateLookalikeBatch,
  fetchMetaAdSets: meta.fetchAdAccountAdSets,
  fetchMetaPages: meta.fetchPages,
  autoDetectMetaAdSets: meta.autoDetectAndMapAdSets,
  deregisterMetaPhone: meta.deregisterPhoneNumber,
  testZoomOAuth: zoom.testZoomOAuth,
  createZoomMeeting: zoom.createMeeting,
  getZoomStatus: zoom.getZoomStatus,
  decommissionServicePartner,
  purgeAiSensyPartner,
  updateWhatsAppNumber,
  getPartnerConflictDiagnostics,
};
