// Meta Conversions API (CAPI) Server-Side Tracking Engine (v0.7.0)
// Sends real-time server-side conversion events (Lead, CompleteRegistration, Purchase)
// directly to Meta Graph API for algorithmic bidding, target CPA reduction, and lookalike audience targeting.
const crypto = require('crypto');
const axios = require('axios');
const db = require('../db');
const config = require('../config');

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v23.0';
const getGraph = () => `https://graph.facebook.com/${GRAPH_VERSION}`;
const getToken = () => (process.env.META_ACCESS_TOKEN || '').trim();
const getPixelId = () => (process.env.META_PIXEL_ID || process.env.META_DATASET_ID || '').trim();
const getTestCode = () => (process.env.META_CAPI_TEST_CODE || '').trim();

const isLive = () => Boolean(getToken() && getPixelId() && String(process.env.META_LIVE).toLowerCase() !== 'false');

// Server-Side Meta Conversions API (CAPI) Enable/Disable Switch
// Only processes events when explicitly ENABLED
const isEnabled = () => {
  const envVal = process.env.META_CAPI_ENABLED;
  if (envVal !== undefined && envVal !== null && envVal !== '') {
    return String(envVal).toLowerCase() === 'true' || String(envVal) === '1';
  }
  return false; // Default: disabled until explicitly enabled
};

const setEnabled = (val) => {
  const en = Boolean(val === true || String(val).toLowerCase() === 'true' || val === 1);
  process.env.META_CAPI_ENABLED = en ? 'true' : 'false';
  return en;
};

// SHA-256 Hashing according to Meta specification:
// Normalize: lowercase, trim whitespace, remove non-alphanumeric (for phone: only digits)
function hashSha256(value) {
  if (!value) return null;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return null;
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

// Normalizes phone to E.164 digits without leading zeros or '+' for Meta CAPI
function normalizePhoneForCapi(phone) {
  if (!phone) return null;
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 10) digits = (config.DEFAULT_COUNTRY_CODE || '91') + digits;
  return digits.length >= 10 ? hashSha256(digits) : null;
}

// Normalizes email for Meta CAPI
function normalizeEmailForCapi(email) {
  if (!email || !String(email).includes('@')) return null;
  return hashSha256(String(email).trim().toLowerCase());
}

// Normalizes first name for Meta CAPI
function normalizeFirstNameForCapi(fullName) {
  if (!fullName) return null;
  const first = String(fullName).trim().split(/\s+/)[0];
  return first ? hashSha256(first.toLowerCase()) : null;
}

// Ensure the capi_events table exists in the database
let tableInitialized = false;
async function ensureCapiTable() {
  if (tableInitialized) return;
  try {
    if (db.client === 'postgres') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS capi_events (
          id BIGSERIAL PRIMARY KEY,
          tenant_id VARCHAR(50) DEFAULT 'rta',
          event_id VARCHAR(100) NOT NULL UNIQUE,
          event_name VARCHAR(100) NOT NULL,
          lead_id BIGINT,
          phone_hashed VARCHAR(64),
          email_hashed VARCHAR(64),
          status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
          event_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          custom_data JSONB,
          response_payload JSONB,
          error_message TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        )
      `);
      await db.query(`CREATE INDEX IF NOT EXISTS idx_capi_lead_id ON capi_events(lead_id)`);
      await db.query(`CREATE INDEX IF NOT EXISTS idx_capi_name ON capi_events(event_name)`);
    } else {
      await db.query(`
        CREATE TABLE IF NOT EXISTS capi_events (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          tenant_id VARCHAR(50) DEFAULT 'rta',
          event_id VARCHAR(100) NOT NULL UNIQUE,
          event_name VARCHAR(100) NOT NULL,
          lead_id BIGINT,
          phone_hashed VARCHAR(64),
          email_hashed VARCHAR(64),
          status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
          event_time DATETIME DEFAULT CURRENT_TIMESTAMP,
          custom_data JSON,
          response_payload JSON,
          error_message TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_capi_lead (lead_id),
          INDEX idx_capi_name (event_name)
        )
      `);
    }
    tableInitialized = true;
  } catch (err) {
    // Non-fatal if table exists or migration already ran
    tableInitialized = true;
  }
}

// Core Meta Conversions API Dispatcher
async function sendEvent({
  eventName,
  lead = {},
  customData = {},
  eventSourceUrl,
  actionSource = 'chat',
  eventId,
  tenantId = 'rta',
  req,
}) {
  if (!isEnabled()) {
    console.log(`[Meta CAPI DISABLED] Event '${eventName}' skipped: Server-Side CAPI is currently turned OFF. Enable CAPI toggle to dispatch live conversion tracking.`);
    return {
      success: true,
      mode: 'DISABLED',
      enabled: false,
      skipped: true,
      eventName,
      message: 'Server-Side Meta Conversions API is currently DISABLED. Enable it in settings to process conversion events.',
    };
  }

  await ensureCapiTable();

  const generatedEventId = eventId || `capi_${eventName.toLowerCase()}_${lead.id || 'lead'}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const nowUnix = Math.floor(Date.now() / 1000);

  const phoneHash = normalizePhoneForCapi(lead.phone_number || lead.phone);
  const emailHash = normalizeEmailForCapi(lead.email);
  const fnHash = normalizeFirstNameForCapi(lead.full_name || lead.name);

  const userData = {
    ph: phoneHash ? [phoneHash] : undefined,
    em: emailHash ? [emailHash] : undefined,
    fn: fnHash ? [fnHash] : undefined,
    country: [hashSha256('in')],
  };

  // Optional client IP and user-agent if triggered from an incoming HTTP request
  if (req) {
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress;
    const ua = req.headers['user-agent'];
    if (ip && ip !== '::1' && ip !== '127.0.0.1') userData.client_ip_address = ip;
    if (ua) userData.client_user_agent = ua;
  }

  const payloadData = [
    {
      event_name: eventName,
      event_time: nowUnix,
      event_id: generatedEventId,
      event_source_url: eventSourceUrl || 'https://recruitmenttrainingacademy.com',
      action_source: actionSource,
      user_data: userData,
      custom_data: {
        currency: 'INR',
        ...customData,
      },
    },
  ];

  const requestBody = {
    data: payloadData,
  };

  const testCode = getTestCode();
  if (testCode) {
    requestBody.test_event_code = testCode;
  }

  // Record initial record in database
  const insertSql = `
    INSERT INTO capi_events (tenant_id, event_id, event_name, lead_id, phone_hashed, email_hashed, status, custom_data, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
  `;
  try {
    await db.query(insertSql, [
      tenantId,
      generatedEventId,
      eventName,
      lead.id || null,
      phoneHash,
      emailHash,
      'PENDING',
      JSON.stringify(customData),
    ]);
  } catch (dbErr) {
    // Non-fatal if logging fails
  }

  if (!isLive()) {
    console.log(`[Meta CAPI SIMULATION] Event: ${eventName} | EventID: ${generatedEventId} | Lead #${lead.id || 'N/A'}`);
    try {
      await db.query(`UPDATE capi_events SET status = 'SIMULATED', response_payload = $1 WHERE event_id = $2`, [
        JSON.stringify({ simulated: true, eventName, pixelId: getPixelId() || 'sim_pixel' }),
        generatedEventId,
      ]);
    } catch (e) {}

    return {
      success: true,
      mode: 'SIMULATION',
      eventId: generatedEventId,
      eventName,
      pixelId: getPixelId() || 'sim_pixel',
    };
  }

  // Live Meta Graph API Dispatch
  try {
    const pixelId = getPixelId();
    const url = `${getGraph()}/${pixelId}/events`;
    const res = await axios.post(url, requestBody, {
      params: { access_token: getToken() },
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000,
    });

    const respData = res.data || {};
    await db.query(`UPDATE capi_events SET status = 'SENT', response_payload = $1 WHERE event_id = $2`, [
      JSON.stringify(respData),
      generatedEventId,
    ]);

    console.log(`[Meta CAPI LIVE] Event: ${eventName} successfully posted to Pixel ${pixelId}. Events received: ${respData.events_received}`);
    return {
      success: true,
      mode: 'LIVE',
      eventId: generatedEventId,
      eventName,
      eventsReceived: respData.events_received,
      fbtraceId: respData.fbtrace_id,
    };
  } catch (err) {
    const errorMsg = err.response?.data?.error?.message || err.message;
    console.error(`[Meta CAPI ERROR] Failed to post event ${eventName}:`, errorMsg);
    try {
      await db.query(`UPDATE capi_events SET status = 'FAILED', error_message = $1 WHERE event_id = $2`, [
        errorMsg,
        generatedEventId,
      ]);
    } catch (e) {}

    return {
      success: false,
      mode: 'LIVE',
      error: errorMsg,
      eventId: generatedEventId,
    };
  }
}

// Shortcut: Track Lead qualification / WhatsApp conversation entry (WF-01 / WF-02)
async function trackLead({ lead, customData = {}, req, tenantId = 'rta' }) {
  return sendEvent({
    eventName: 'Lead',
    lead,
    customData: {
      content_name: 'Recruitment Training Academy Inquiry',
      content_category: lead.stream || 'GENERAL',
      status: lead.status || 'QUALIFIED',
      value: 50.0, // Estimated top-of-funnel lead value
      ...customData,
    },
    actionSource: 'chat',
    req,
    tenantId,
  }).catch((e) => ({ success: false, error: e.message }));
}

// Shortcut: Track Webinar Registration completion (WF-03 / WF-05)
async function trackWebinarRegistration({ lead, session = {}, customData = {}, req, tenantId = 'rta' }) {
  return sendEvent({
    eventName: 'CompleteRegistration',
    lead,
    customData: {
      content_name: session.topic || `${lead.stream || 'HR'} Webinar Registration`,
      content_category: lead.stream || 'FRESHER',
      status: 'REGISTERED',
      value: 200.0, // Estimated value of a booked webinar seat
      ...customData,
    },
    actionSource: 'chat',
    req,
    tenantId,
  }).catch((e) => ({ success: false, error: e.message }));
}

// Shortcut: Track Course Payment & Student Enrollment (WF-14)
async function trackPurchase({ lead, amount, paymentRef, courseName, customData = {}, req, tenantId = 'rta' }) {
  const finalAmount = Number(amount || config.OFFER_PRICE || 4999);
  return sendEvent({
    eventName: 'Purchase',
    lead,
    eventId: `capi_purchase_${paymentRef || lead.id}_${Date.now()}`,
    customData: {
      content_name: courseName || 'Professional Recruiter Program',
      content_category: lead.stream || 'COURSE',
      value: finalAmount,
      currency: 'INR',
      order_id: paymentRef || undefined,
      ...customData,
    },
    actionSource: 'system_generated',
    req,
    tenantId,
  }).catch((e) => ({ success: false, error: e.message }));
}

// Test Connection & Ping Meta Events Manager
async function testCapiConnection({ pixelId, accessToken, testEventCode, bypassDisabledCheck = false } = {}) {
  if (!bypassDisabledCheck && !isEnabled()) {
    return {
      success: false,
      mode: 'DISABLED',
      enabled: false,
      message: 'Server-Side Meta Conversions API (CAPI) is currently DISABLED. Please switch the CAPI toggle to ENABLED first.',
    };
  }

  const token = accessToken || getToken();
  const pid = pixelId || getPixelId();
  const code = testEventCode || getTestCode();

  if (!token || !pid) {
    const simEventId = `sim_ping_${Date.now()}`;
    await ensureCapiTable();
    try {
      await db.query(`
        INSERT INTO capi_events (tenant_id, event_id, event_name, phone_hashed, email_hashed, status, custom_data, response_payload, created_at)
        VALUES ('rta', $1, 'TestPing', $2, $3, 'SIMULATED', $4, $5, NOW())
      `, [
        simEventId,
        hashSha256('917795783535'),
        hashSha256('admin@rta.academy'),
        JSON.stringify({ content_name: 'Test Lead Connection Ping (Simulated)', value: 1.0, currency: 'INR' }),
        JSON.stringify({ simulated: true, message: 'Pixel ID not set. Simulated ping.' }),
      ]);
    } catch (e) {}

    return {
      success: true,
      simulated: true,
      pixelId: pid || 'SIMULATED_PIXEL',
      eventName: 'TestPing',
      eventsReceived: 1,
      fbtraceId: `sim_trace_${Date.now()}`,
      testCodeUsed: code || null,
      message: 'Test event simulated successfully. Set META_PIXEL_ID to stream live into Meta Events Manager.',
    };
  }

  const testEventId = `test_ping_${Date.now()}`;
  const requestBody = {
    data: [
      {
        event_name: 'Lead',
        event_time: Math.floor(Date.now() / 1000),
        event_id: testEventId,
        event_source_url: 'https://recruitmenttrainingacademy.com',
        action_source: 'system_generated',
        user_data: {
          ph: [hashSha256('917795783535')],
          em: [hashSha256('admin@rta.academy')],
          country: [hashSha256('in')],
        },
        custom_data: {
          content_name: 'Test Lead Connection Ping',
          value: 1.0,
          currency: 'INR',
        },
      },
    ],
  };

  if (code) requestBody.test_event_code = code;

  const url = `${getGraph()}/${pid}/events`;
  const res = await axios.post(url, requestBody, {
    params: { access_token: token },
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
  });

  return {
    success: true,
    pixelId: pid,
    eventsReceived: res.data?.events_received,
    fbtraceId: res.data?.fbtrace_id,
    testCodeUsed: code || null,
  };
}

// List recent CAPI events for dashboard reports
async function listRecentEvents({ tenantId = 'rta', limit = 50 } = {}) {
  try {
    await ensureCapiTable();
    const res = await db.query(
      `SELECT * FROM capi_events WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT $2`,
      [tenantId, limit]
    );
    return res?.rows || [];
  } catch (err) {
    return [];
  }
}

module.exports = {
  sendEvent,
  trackLead,
  trackWebinarRegistration,
  trackPurchase,
  testCapiConnection,
  listRecentEvents,
  isEnabled,
  setEnabled,
  hashSha256,
  normalizePhoneForCapi,
  normalizeEmailForCapi,
  isLive,
  getPixelId,
};
