// Zoom Webhook & Automated Attendance Service
// Handles Zoom URL validation challenges, webhook HMAC signatures, and automated attendee matching.
const crypto = require('crypto');
const db = require('../db');
const config = require('../config');
const workflows = require('./workflows');

function getSecretToken() {
  return process.env.ZOOM_WEBHOOK_SECRET_TOKEN || '';
}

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
    );
    if (byId.rows && byId.rows[0]) return byId.rows[0];
  }

  // 2. Stream detection from topic (Fresher, Experienced, Senior)
  if (topic) {
    const stream = workflows.streamFromText(topic);
    if (stream) {
      const byStream = await db.query(
        `SELECT * FROM webinar_sessions WHERE stream = $1 AND status IN ('SCHEDULED', 'LIVE') ORDER BY scheduled_at ASC LIMIT 1`,
        [stream]
      );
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
    );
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
      const emailRes = await db.query('SELECT * FROM leads WHERE LOWER(email) = LOWER($1)', [email.trim()]);
      lead = emailRes.rows && emailRes.rows[0] ? emailRes.rows[0] : null;
    }

    // D. Search by exact full name if unique
    if (!lead && userName && userName.trim().length >= 3) {
      const nameRes = await db.query('SELECT * FROM leads WHERE LOWER(full_name) = LOWER($1)', [userName.trim()]);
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
      );

      if (!updated.rowCount) {
        // Walk-in attendee (registered/joined directly)
        const tid = session.tenant_id || lead.tenant_id || 'rta';
        await db.query(
          `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, tenant_id, registered_at, attended_at)
           VALUES ($1, $2, 'ATTENDED', $3, $4, $4)`,
          [lead.id, session.id, tid, joinTime]
        ).catch(() => {});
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
        ).catch(() => {});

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
      await db.query(`UPDATE webinar_sessions SET status = 'ENDED' WHERE id = $1 AND status != 'COMPLETED'`, [session.id]);
      await workflows.logEvent(null, 'ZOOM', 'MEETING_ENDED', { meetingId, topic, sessionId: session.id });
      console.log(`[Zoom Webhook] Meeting "${topic}" ended. Session #${session.id} status updated to ENDED.`);

      // Automated Trigger for WF-12 / WF-13 Post-Webinar Segmentation
      try {
        const tenantRes = await db.query('SELECT auto_segment_webinar FROM tenants WHERE id = $1', [session.tenant_id || 'rta']);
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
  verifyUrlValidation,
  verifySignature,
  handleZoomEvent,
  resolveSessionForMeeting,
  extractPhoneFromText,
};
