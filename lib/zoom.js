// Zoom Webhook, Server-to-Server OAuth Meeting Generator & Automated Attendance Service
// Handles Zoom URL validation challenges, webhook HMAC signatures, Server-to-Server OAuth,
// programmatic meeting creation, and automated attendee matching.
const crypto = require('crypto');
const axios = require('axios');
const db = require('../db');
const config = require('../config');
const workflows = require('./workflows');

function getSecretToken() {
  return process.env.ZOOM_WEBHOOK_SECRET_TOKEN || '';
}

const getAccountId = () => (process.env.ZOOM_ACCOUNT_ID || '').trim();
const getClientId = () => (process.env.ZOOM_CLIENT_ID || '').trim();
const getClientSecret = () => (process.env.ZOOM_CLIENT_SECRET || '').trim();

const hasOAuthCredentials = () => Boolean(getAccountId() && getClientId() && getClientSecret());
const isOAuthLive = () => hasOAuthCredentials() && String(process.env.ZOOM_OAUTH_LIVE).toLowerCase() !== 'false';

let tokenCache = { token: null, expiresAt: 0 };

function clearTokenCache() {
  tokenCache = { token: null, expiresAt: 0 };
}

/**
 * Retrieve Zoom Server-to-Server OAuth 2.0 Access Token
 */
async function getAccessToken() {
  if (!hasOAuthCredentials()) return null;
  if (tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const authHeader = Buffer.from(`${getClientId()}:${getClientSecret()}`).toString('base64');
  const tokenUrl = `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(getAccountId())}`;

  try {
    const res = await axios.post(tokenUrl, null, {
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 10000,
    });

    const { access_token, expires_in } = res.data;
    tokenCache = {
      token: access_token,
      expiresAt: Date.now() + (expires_in - 120) * 1000,
    };
    return access_token;
  } catch (err) {
    console.error('[Zoom OAuth] Failed to get Server-to-Server OAuth token:', err.response?.data || err.message);
    throw new Error(`Zoom OAuth token request failed: ${err.response?.data?.message || err.message}`);
  }
}

/**
 * Test Server-to-Server OAuth connectivity
 */
async function testZoomOAuth() {
  if (!hasOAuthCredentials()) {
    return {
      connected: false,
      mode: 'SIMULATION',
      message: 'ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET are required for live Server-to-Server OAuth.',
    };
  }

  try {
    const token = await getAccessToken();
    const res = await axios.get('https://api.zoom.us/v2/users/me', {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10000,
    });

    return {
      connected: true,
      mode: 'LIVE',
      userId: res.data.id,
      email: res.data.email,
      accountName: `${res.data.first_name || ''} ${res.data.last_name || ''}`.trim() || 'Zoom Account Host',
      accountType: res.data.type === 2 ? 'Licensed / Pro' : (res.data.type === 1 ? 'Basic' : 'Corporate'),
      timezone: res.data.timezone,
      status: 'ACTIVE',
    };
  } catch (err) {
    return {
      connected: false,
      mode: 'ERROR',
      error: err.response?.data?.message || err.message,
    };
  }
}

/**
 * Programmatically create a new Zoom webinar/meeting via Server-to-Server OAuth
 * or generate a deterministic simulated session when in simulation mode.
 */
async function createMeeting({
  topic = 'RTA HR Masterclass & Job Placement Roadmap',
  startTime = null,
  duration = 120,
  stream = 'FRESHER',
  agenda = 'Free live training on talent acquisition, sourcing frameworks, and recruitment agency secrets.',
  tenantId = 'rta',
} = {}) {
  const scheduleTime = startTime ? new Date(startTime) : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000); // 2 days ahead
  const streamCode = (stream || 'FRESHER').toUpperCase();

  let meetingData = null;

  if (isOAuthLive()) {
    try {
      const token = await getAccessToken();
      const payload = {
        topic: `${topic} [${streamCode}]`,
        type: 2, // Scheduled meeting
        start_time: scheduleTime.toISOString(),
        duration: Number(duration) || 120,
        timezone: 'Asia/Kolkata',
        agenda,
        settings: {
          host_video: true,
          participant_video: false,
          join_before_host: false,
          mute_upon_entry: true,
          waiting_room: true,
          approval_type: 0, // Automatically approve
          audio: 'both',
          auto_recording: 'cloud',
        },
      };

      const res = await axios.post('https://api.zoom.us/v2/users/me/meetings', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      });

      meetingData = {
        mode: 'LIVE',
        meetingId: String(res.data.id),
        joinUrl: res.data.join_url,
        startUrl: res.data.start_url,
        password: res.data.password,
        topic: res.data.topic,
        scheduledAt: scheduleTime.toISOString(),
        duration,
        stream: streamCode,
        tenantId,
      };
    } catch (err) {
      console.warn('[Zoom OAuth] Live creation failed, falling back to deterministic simulation:', err.message);
    }
  }

  // Fallback Simulation Mode
  if (!meetingData) {
    const defaultUrl = process.env.ZOOM_DEFAULT_MEETING_URL || 'https://us02web.zoom.us/j/89441202818';
    const numId = String(Date.now()).substring(2, 13);
    const simJoinUrl = defaultUrl.includes('89441202818') ? defaultUrl : `https://us02web.zoom.us/j/${numId}`;

    meetingData = {
      mode: 'SIMULATION',
      meetingId: '89441202818',
      joinUrl: simJoinUrl,
      startUrl: `https://us02web.zoom.us/s/89441202818`,
      password: 'RTA' + Math.floor(1000 + Math.random() * 9000),
      topic: `${topic} [${streamCode}]`,
      scheduledAt: scheduleTime.toISOString(),
      duration,
      stream: streamCode,
      tenantId,
    };
  }

  // Persist session to webinar_sessions table
  let sessionId = null;
  try {
    const insertRes = await db.query(
      `INSERT INTO webinar_sessions (stream, scheduled_at, join_link, status, tenant_id, created_at, updated_at)
       VALUES ($1, $2, $3, 'SCHEDULED', $4, NOW(), NOW())
       RETURNING id`,
      [streamCode, scheduleTime, meetingData.joinUrl, tenantId]
    ).catch(async () => {
      // Fallback for MySQL or simple insert
      const id = await db.insert(
        `INSERT INTO webinar_sessions (stream, scheduled_at, join_link, status, tenant_id, created_at, updated_at)
         VALUES ($1, $2, $3, 'SCHEDULED', $4, NOW(), NOW())`,
        [streamCode, scheduleTime, meetingData.joinUrl, tenantId]
      );
      return { rows: [{ id }] };
    });

    sessionId = insertRes?.rows?.[0]?.id || null;
  } catch (dbErr) {
    console.warn('[Zoom Service] Could not persist webinar_sessions to database:', dbErr.message);
  }

  meetingData.sessionId = sessionId;

  // Update stream default link in memory runtime
  if (config.STREAMS?.[streamCode]) {
    config.STREAMS[streamCode].webinarLink = meetingData.joinUrl;
  }

  return meetingData;
}

/**
 * Generate 1-click personalized join link for a lead with tracking query parameters
 */
async function generatePersonalizedJoinLink({ leadId, stream = 'FRESHER', candidateName = '' } = {}) {
  const streamCode = (stream || 'FRESHER').toUpperCase();
  const baseLink = config.STREAMS?.[streamCode]?.webinarLink ||
    process.env[`WEBINAR_LINK_${streamCode}`] ||
    process.env.ZOOM_DEFAULT_MEETING_URL ||
    'https://us02web.zoom.us/j/89441202818';

  const uname = candidateName ? encodeURIComponent(candidateName.trim()) : '';
  const delimiter = baseLink.includes('?') ? '&' : '?';

  let personalizedUrl = baseLink;
  if (uname) {
    personalizedUrl += `${delimiter}uname=${uname}&lead_id=${leadId || ''}`;
  } else if (leadId) {
    personalizedUrl += `${delimiter}lead_id=${leadId}`;
  }

  return {
    stream: streamCode,
    leadId,
    candidateName,
    baseLink,
    personalizedUrl,
    trackingEnabled: true,
  };
}

/**
 * Diagnostic status for Zoom module
 */
function getZoomStatus() {
  const hasOAuth = hasOAuthCredentials();
  const liveOAuth = isOAuthLive();
  const hasSecret = Boolean(getSecretToken());

  return {
    provider: 'zoom',
    oauthMode: liveOAuth ? 'LIVE' : (hasOAuth ? 'CONFIGURED_SIM' : 'SIMULATION'),
    accountIdConfigured: Boolean(getAccountId()),
    clientIdConfigured: Boolean(getClientId()),
    clientSecretConfigured: Boolean(getClientSecret()),
    webhookTokenConfigured: hasSecret,
    webhookEndpoint: '/api/webhooks/zoom',
    defaultMeetingUrl: process.env.ZOOM_DEFAULT_MEETING_URL || 'https://us02web.zoom.us/j/89441202818',
    activeStreams: {
      FRESHER: config.STREAMS?.FRESHER?.webinarLink || process.env.WEBINAR_LINK_FRESHER || '',
      EXPERIENCED: config.STREAMS?.EXPERIENCED?.webinarLink || process.env.WEBINAR_LINK_EXPERIENCED || '',
      SENIOR: config.STREAMS?.SENIOR?.webinarLink || process.env.WEBINAR_LINK_SENIOR || '',
    },
  };
}

// -------------------------------------------------------------
// Existing Zoom Webhook & Attendance Logic
// -------------------------------------------------------------

function verifyUrlValidation(body) {
  const plainToken = body?.payload?.plainToken;
  const secret = getSecretToken();
  if (!plainToken) return null;
  const encryptedToken = crypto.createHmac('sha256', secret).update(plainToken).digest('hex');
  return { plainToken, encryptedToken };
}

function verifySignature(req) {
  const secret = getSecretToken();
  if (!secret) return true; // allow testing if secret is not set yet

  const signature = req.headers['x-zm-signature'];
  const timestamp = req.headers['x-zm-request-timestamp'];
  if (!signature || !timestamp) return false;

  const currentTime = Math.floor(Date.now() / 1000);
  if (Math.abs(currentTime - Number(timestamp)) > 300) {
    console.warn('[Zoom Webhook] Request timestamp out of tolerance (> 5 min)');
    return false;
  }

  const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body || {});
  const message = `v0:${timestamp}:${raw}`;
  const expected = 'v0=' + crypto.createHmac('sha256', secret).update(message).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch (err) {
    return false;
  }
}

// Extracts 10-12 digit Indian phone number from text/name (e.g., "Rahul 9876543210")
function extractPhoneFromText(text) {
  if (!text) return null;
  const match = String(text).match(/(?:\+?91[\s-]?)?([6-9]\d{9})/);
  if (match && match[1]) {
    return config.DEFAULT_COUNTRY_CODE + match[1];
  }
  return null;
}

// Find closest scheduled or live session
async function resolveSessionForMeeting(meetingId, topic) {
  // 1. Exact match if session stored meetingId or link contains meetingId
  if (meetingId) {
    const byId = await db.query(
      `SELECT * FROM webinar_sessions WHERE join_link LIKE $1 ORDER BY scheduled_at DESC LIMIT 1`,
      [`%${meetingId}%`]
    ).catch(() => ({ rows: [] }));
    if (byId.rows && byId.rows[0]) return byId.rows[0];
  }

  // 2. Stream detection from topic (Fresher, Experienced, Senior)
  if (topic) {
    const stream = workflows.streamFromText(topic);
    if (stream) {
      const byStream = await db.query(
        `SELECT * FROM webinar_sessions WHERE stream = $1 AND status IN ('SCHEDULED', 'LIVE') ORDER BY scheduled_at ASC LIMIT 1`,
        [stream]
      ).catch(() => ({ rows: [] }));
      if (byStream.rows && byStream.rows[0]) return byStream.rows[0];
    }
  }

  // 3. Fallback: Any session happening right now or closest in the last 4 hours
  const windowStart = new Date(Date.now() - 4 * 60 * 60 * 1000);
  const windowEnd = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const recent = await db.query(
    `SELECT * FROM webinar_sessions WHERE scheduled_at BETWEEN $1 AND $2 ORDER BY ABS(TIMESTAMPDIFF(MINUTE, scheduled_at, NOW())) ASC LIMIT 1`,
    [windowStart, windowEnd]
  ).catch(async () => {
    // Postgres fallback
    return db.query(
      `SELECT * FROM webinar_sessions WHERE scheduled_at BETWEEN $1 AND $2 ORDER BY scheduled_at DESC LIMIT 1`,
      [windowStart, windowEnd]
    ).catch(() => ({ rows: [] }));
  });

  return recent.rows && recent.rows[0] ? recent.rows[0] : null;
}

async function handleZoomEvent(body) {
  const event = body?.event;
  const payload = body?.payload || {};
  const obj = payload.object || {};
  const participant = obj.participant || {};
  const meetingId = obj.id || '';
  const topic = obj.topic || '';

  console.log(`[Zoom Webhook] Received ${event} for meeting "${topic}" (${meetingId})`);

  // Handle participant join
  if (event === 'meeting.participant_joined' || event === 'webinar.participant_joined') {
    const userName = participant.user_name || '';
    const email = participant.email || '';
    const rawPhone = participant.phone_number || '';
    const joinTime = participant.join_time ? new Date(participant.join_time) : new Date();

    // Try finding lead:
    // A. Direct phone
    let phone = workflows.normalizePhone(rawPhone);
    // B. Embedded phone in name (e.g. "Asha - 9876543210")
    if (!phone) phone = extractPhoneFromText(userName);

    let lead = null;
    if (phone) {
      lead = await workflows.findLeadByPhone(phone);
    }

    // C. Search by email
    if (!lead && email && !email.includes('zoom.us') && !email.includes('anonymous')) {
      const emailRes = await db.query('SELECT * FROM leads WHERE LOWER(email) = LOWER($1)', [email.trim()]).catch(() => ({ rows: [] }));
      lead = emailRes.rows && emailRes.rows[0] ? emailRes.rows[0] : null;
    }

    // D. Search by exact full name if unique
    if (!lead && userName && userName.trim().length >= 3) {
      const nameRes = await db.query('SELECT * FROM leads WHERE LOWER(full_name) = LOWER($1)', [userName.trim()]).catch(() => ({ rows: [] }));
      if (nameRes.rows && nameRes.rows.length === 1) {
        lead = nameRes.rows[0];
      }
    }

    const session = await resolveSessionForMeeting(meetingId, topic);

    if (lead && session) {
      // Mark attendance in database
      const updated = await db.query(
        `UPDATE webinar_registrations SET attendance_status = 'ATTENDED', attended_at = $1 WHERE lead_id = $2 AND session_id = $3`,
        [joinTime, lead.id, session.id]
      ).catch(() => ({ rowCount: 0 }));

      if (!updated.rowCount) {
        // Walk-in attendee (registered/joined directly)
        const tid = session.tenant_id || lead.tenant_id || 'rta';
        await db.query(
          `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, tenant_id, registered_at, attended_at)
           VALUES ($1, $2, 'ATTENDED', $3, $4, $4)`,
          [lead.id, session.id, tid, joinTime]
        ).catch(() => { });
      }

      await workflows.addTag(lead.id, 'attended');
      await workflows.addTag(lead.id, 'attended_zoom');
      await workflows.logEvent(lead.id, 'ZOOM', 'PARTICIPANT_JOINED', {
        meetingId,
        topic,
        userName,
        email,
        sessionId: session.id,
        joinTime: joinTime.toISOString()
      }, session.tenant_id || 'rta');

      console.log(`[Zoom Webhook] Successfully marked lead #${lead.id} (${lead.full_name || lead.phone_number}) as ATTENDED in session #${session.id}`);
      return { ok: true, matched: true, leadId: lead.id, sessionId: session.id };
    }

    // If lead not found, but we extracted a phone number, create a walk-in lead
    if (!lead && phone && session) {
      const tid = session.tenant_id || 'rta';
      const created = await db.insert(
        `INSERT INTO leads (phone_number, full_name, email, status, stream, lead_source, tenant_id, created_at, updated_at)
         VALUES ($1, $2, $3, 'QUALIFIED', $4, 'ZOOM_WALKIN', $5, $6, $6)`,
        [phone, userName || 'Zoom Attendee', email || null, session.stream, tid, new Date()]
      ).catch(() => null);

      if (created) {
        await db.query(
          `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, tenant_id, registered_at, attended_at)
           VALUES ($1, $2, 'ATTENDED', $3, $4, $4)`,
          [created, session.id, tid, joinTime]
        ).catch(() => { });

        await workflows.addTag(created, 'attended');
        await workflows.addTag(created, 'attended_zoom');
        await workflows.logEvent(created, 'ZOOM', 'WALKIN_ATTENDED', { meetingId, topic, userName, email });
        console.log(`[Zoom Webhook] Created new walk-in lead #${created} from Zoom attendee "${userName}"`);
        return { ok: true, walkinCreated: true, leadId: created };
      }
    }

    // Log unmapped attendee for admin review
    await workflows.logEvent(null, 'ZOOM', 'UNMAPPED_ATTENDEE', { meetingId, topic, userName, email, rawPhone });
    return { ok: true, matched: false, reason: 'Lead not found in database', userName, email, phone };
  }

  // Handle meeting ended: auto-mark status and auto-trigger WF-12 / WF-13 follow-ups
  if (event === 'meeting.ended' || event === 'webinar.ended') {
    const session = await resolveSessionForMeeting(meetingId, topic);
    let segmentation = null;
    if (session) {
      await db.query(`UPDATE webinar_sessions SET status = 'ENDED' WHERE id = $1 AND status != 'COMPLETED'`, [session.id]).catch(() => { });
      await workflows.logEvent(null, 'ZOOM', 'MEETING_ENDED', { meetingId, topic, sessionId: session.id });
      console.log(`[Zoom Webhook] Meeting "${topic}" ended. Session #${session.id} status updated to ENDED.`);

      // Automated Trigger for WF-12 / WF-13 Post-Webinar Segmentation
      try {
        const tenantRes = await db.query('SELECT auto_segment_webinar FROM tenants WHERE id = $1', [session.tenant_id || 'rta']).catch(() => ({ rows: [] }));
        const autoSegment = tenantRes.rows && tenantRes.rows[0]?.auto_segment_webinar !== false;
        if (autoSegment && !session.segmented_at) {
          console.log(`[Zoom Webhook] Auto-triggering WF-12 / WF-13 post-webinar segmentation for session #${session.id}...`);
          segmentation = await workflows.completeSession(session.id);
          console.log('[Zoom Webhook] Auto-segmentation completed:', segmentation);
        }
      } catch (err) {
        console.error('[Zoom Webhook] Failed to auto-segment session after meeting ended:', err.message);
      }
    }
    return { ok: true, event: 'MEETING_ENDED', sessionId: session ? session.id : null, autoSegmented: Boolean(segmentation), segmentation };
  }

  return { ok: true, event: 'IGNORED' };
}

module.exports = {
  getSecretToken,
  hasOAuthCredentials,
  isOAuthLive,
  clearTokenCache,
  getAccessToken,
  testZoomOAuth,
  createMeeting,
  generatePersonalizedJoinLink,
  getZoomStatus,
  verifyUrlValidation,
  verifySignature,
  handleZoomEvent,
  resolveSessionForMeeting,
  extractPhoneFromText,
};
