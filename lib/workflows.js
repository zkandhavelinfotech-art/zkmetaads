// Funnel workflows WF-01 .. WF-21 (see WORKFLOWS.md for the full map).
const db = require('../db');
const config = require('../config');
const meta = require('./meta');
const capi = require('./capi');
const { nextOccurrence } = require('./schedule');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const hoursFromNow = (h) => new Date(Date.now() + h * HOUR);

// ---------- helpers ----------

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = config.DEFAULT_COUNTRY_CODE + digits;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

const clip = (value, max) => (value === undefined || value === null || value === '' ? null : String(value).slice(0, max));

async function logEvent(leadId, workflowCode, eventType, details, tenantId = null) {
  let tid = tenantId;
  if (!tid && leadId) {
    try {
      const l = await db.query('SELECT tenant_id FROM leads WHERE id = $1', [leadId]);
      tid = l.rows[0]?.tenant_id || 'rta';
    } catch (e) {
      tid = 'rta';
    }
  }
  await db.query(
    'INSERT INTO lead_events (lead_id, workflow_code, event_type, details, tenant_id, created_at) VALUES ($1, $2, $3, $4, $5, $6)',
    [leadId, workflowCode, eventType, details ? JSON.stringify(details) : null, tid || 'rta', new Date()]
  );
}

async function addTag(leadId, tag) {
  try {
    await db.query('INSERT INTO lead_tags (lead_id, tag, created_at) VALUES ($1, $2, $3)', [leadId, tag, new Date()]);
  } catch (err) {
    if (!db.isDuplicateError(err)) throw err;
  }
}

async function getLead(id) {
  return (await db.query('SELECT * FROM leads WHERE id = $1', [id])).rows[0] || null;
}

async function findLeadByPhone(phone, tenantId = null) {
  if (tenantId) {
    return (await db.query('SELECT * FROM leads WHERE phone_number = $1 AND tenant_id = $2', [phone, tenantId])).rows[0] || null;
  }
  return (await db.query('SELECT * FROM leads WHERE phone_number = $1 ORDER BY updated_at DESC LIMIT 1', [phone])).rows[0] || null;
}

async function updateLead(id, fields) {
  const entries = Object.entries({ ...fields, updated_at: new Date() });
  const sets = entries.map(([key], i) => `${key} = $${i + 1}`).join(', ');
  await db.query(`UPDATE leads SET ${sets} WHERE id = $${entries.length + 1}`, [...entries.map(([, v]) => v), id]);
}

async function queueMessage(leadId, campaignKey, { at = new Date(), sessionId = null, dedupeKey = null, tenantId = null } = {}) {
  const campaign = config.CAMPAIGNS[campaignKey];
  if (!campaign) throw new Error(`Unknown campaign "${campaignKey}"`);
  if (!config.isWorkflowEnabled(campaign.code)) return null; // switched off in the dashboard editor
  let tid = tenantId;
  if (!tid && leadId) {
    try {
      const l = await db.query('SELECT tenant_id FROM leads WHERE id = $1', [leadId]);
      tid = l.rows[0]?.tenant_id || 'rta';
    } catch (e) {
      tid = 'rta';
    }
  }
  try {
    return await db.insert(
      `INSERT INTO scheduled_messages
        (lead_id, session_id, workflow_code, campaign_key, campaign_name, scheduled_for, status, attempts, dedupe_key, tenant_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', 0, $7, $8, $9)`,
      [leadId, sessionId, campaign.code, campaignKey, campaign.campaign, at, dedupeKey, tid || 'rta', new Date()]
    );
  } catch (err) {
    if (db.isDuplicateError(err)) return null; // WF-21: already queued
    throw err;
  }
}

async function cancelPending(leadId, workflowCodes, sessionId = null) {
  const codes = workflowCodes.map((_, i) => `$${i + 2}`).join(', ');
  const params = [leadId, ...workflowCodes];
  let sql = `UPDATE scheduled_messages SET status = 'CANCELLED'
             WHERE lead_id = $1 AND status = 'PENDING' AND workflow_code IN (${codes})`;
  if (sessionId) {
    params.push(sessionId);
    sql += ` AND session_id = $${params.length}`;
  }
  await db.query(sql, params);
}

// ---------- webinar sessions ----------

async function getSession(id) {
  return (await db.query('SELECT * FROM webinar_sessions WHERE id = $1', [id])).rows[0] || null;
}

// Next scheduled session for a stream, creating it from the stream's schedule when needed.
async function getUpcomingSession(streamCode, after = new Date(), tenantId = 'rta') {
  const stream = config.STREAMS[streamCode];
  const existing = await db.query(
    `SELECT * FROM webinar_sessions WHERE stream = $1 AND status = 'SCHEDULED' AND scheduled_at > $2 AND tenant_id = $3
     ORDER BY scheduled_at LIMIT 1`,
    [streamCode, after, tenantId]
  );
  if (existing.rows[0]) return existing.rows[0];

  let candidate = nextOccurrence(stream.schedule, after);
  for (let i = 0; i < 12; i++) {
    const found = await db.query('SELECT * FROM webinar_sessions WHERE stream = $1 AND scheduled_at = $2 AND tenant_id = $3', [
      streamCode,
      candidate,
      tenantId,
    ]);
    const row = found.rows[0];
    if (!row) {
      try {
        const defaultLink = process.env.ZOOM_DEFAULT_MEETING_URL || stream.webinarLink || null;
        await db.query(
          `INSERT INTO webinar_sessions (stream, title, scheduled_at, join_link, status, tenant_id, created_at)
           VALUES ($1, $2, $3, $4, 'SCHEDULED', $5, $6)`,
          [streamCode, `${stream.program} Webinar`, candidate, defaultLink, tenantId, new Date()]
        );
      } catch (err) {
        if (!db.isDuplicateError(err)) throw err;
      }
      continue; // re-read the row we (or a concurrent request) just created
    }
    if (row.status === 'SCHEDULED') return row;
    candidate = nextOccurrence(stream.schedule, candidate); // cancelled/completed slot: try the next one
  }
  throw new Error(`Could not find an upcoming session for ${streamCode}`);
}

async function ensureUpcomingSessions(tenantId = 'rta') {
  for (const code of config.STREAM_ORDER) await getUpcomingSession(code, new Date(), tenantId);
}

async function scheduleReminders(leadId, session) {
  const start = new Date(session.scheduled_at).getTime();
  for (const reminder of config.REMINDERS) {
    const at = new Date(start - reminder.minutesBefore * 60 * 1000);
    if (at.getTime() < Date.now() - 60 * 1000) continue; // already passed (late registration)
    await queueMessage(leadId, reminder.campaign, {
      at,
      sessionId: session.id,
      dedupeKey: `${reminder.code}:${leadId}:${session.id}:${at.getTime()}`,
    });
  }
}

// ---------- WF-01 / WF-02: lead entry, qualification and stream routing ----------

const ATTRIBUTE_FIELDS = {
  full_name: ['name', 'full_name', 'fullname'],
  email: ['email', 'email_id'],
  education_level: ['education', 'education_level', 'qualification'],
  graduation_year: ['graduation_year', 'passout_year', 'year_of_graduation'],
  career_status: ['current_status', 'career_status'],
  years_experience: ['years_experience', 'experience', 'experience_years', 'total_experience'],
  interested_career: ['interested_career', 'career_interest', 'interest'],
};
const FIELD_LIMITS = { full_name: 100, email: 150, education_level: 100, graduation_year: 10, career_status: 100, interested_career: 100 };

function parseExperience(value) {
  if (value === undefined || value === null || value === '') return null;
  if (/fresher|student|intern|college|graduate|no experience|none|0\s*[-to]\s*1/i.test(String(value))) return 0;
  const n = parseInt(String(value), 10);
  return Number.isNaN(n) ? null : n;
}

// Accepts AiSensy webhook payloads in their common shapes, plus a simple { phone, text } form.
function parseInbound(body = {}) {
  const data = body.data && typeof body.data === 'object' ? body.data : body;
  const contact = data.contact || body.contact || {};
  const message = data.incomingMessage || data.message || body.incomingMessage || {};
  const msgObj = typeof message === 'object' ? message : {};
  const text =
    (typeof message === 'string' ? message : msgObj.text?.body || msgObj.text || msgObj.body) ||
    data.text ||
    body.text ||
    '';

  const rawAttributes = { ...(contact.attributes || {}), ...(data.attributes || {}), ...(body.attributes || {}) };
  const attrs = {};
  for (const [k, v] of Object.entries(rawAttributes)) attrs[k.toLowerCase().replace(/[\s-]+/g, '_')] = v;
  const fields = {};
  for (const [field, keys] of Object.entries(ATTRIBUTE_FIELDS)) {
    const key = keys.find((k) => attrs[k] !== undefined && attrs[k] !== '');
    if (key) fields[field] = field === 'years_experience' ? parseExperience(attrs[key]) : clip(attrs[key], FIELD_LIMITS[field]);
  }
  if (!fields.full_name && (contact.name || data.name || data.userName)) fields.full_name = clip(contact.name || data.name || data.userName, 100);

  return {
    phone: normalizePhone(contact.phone || contact.phone_number || data.phone || data.from || msgObj.from || body.phone),
    text: String(typeof text === 'string' ? text : '').trim(),
    messageId: clip(msgObj.id || msgObj.messageId || data.messageId || body.messageId, 150),
    referral: msgObj.referral || data.referral || body.referral || null,
    fields,
  };
}

const keywordRegex = (kw) => new RegExp(`(^|[^a-z0-9])${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`, 'i');

function streamFromText(text) {
  const t = text.trim();
  for (const code of config.STREAM_ORDER) {
    const stream = config.STREAMS[code];
    if (t === stream.menuOption) return code;
    if (stream.keywords.some((kw) => keywordRegex(kw).test(t))) return code;
  }
  return null;
}

const INTENTS = {
  optOut: /^\s*(stop|unsubscribe|opt[\s-]?out)\s*[.!]*\s*$/i,
  optIn: /^\s*(start|subscribe|opt[\s-]?in)\s*[.!]*\s*$/i,
  handoff: /\b(counsell?or|counselor|advisor|mentor|call me|callback|help me|talk to (a |an )?(human|person|someone|agent|counsell?or)|speak to|human|agent)\b/i,
  register: /\b(register|registration|re-?register|(book|confirm)( my)? seat|reserve|sign ?up|join (the )?webinar|interested|start onboarding|share my details|first-job|confirm registration)\b|^\s*yes\b/i,
  enroll: /\b(enrol+(ment)?|admission|buy|pay(ment)?|join (the )?course)\b/i,
  curriculum: /\b(curriculum|syllabus|course details|program details|prp details|what is prp|check curriculum|about prp|course outline|what will i learn)\b/i,
  notReady: /\b(not now|later|not ready|no thanks|maybe later)\b/i,
  upiPaid: /\b(utr|ref|txn|transaction|upi|gpay|phonepe|paytm)[\s:#-]*([0-9]{8,14})\b|^\s*([0-9]{12})\s*$/i,
};

function detectIntent(text) {
  for (const intent of ['optOut', 'optIn', 'handoff', 'register', 'enroll', 'curriculum', 'notReady', 'upiPaid']) {
    if (INTENTS[intent].test(text)) return intent;
  }
  return null;
}

async function upcomingRegistration(leadId) {
  const res = await db.query(
    `SELECT r.*, s.stream, s.scheduled_at FROM webinar_registrations r
     JOIN webinar_sessions s ON s.id = r.session_id
     WHERE r.lead_id = $1 AND r.attendance_status = 'REGISTERED' AND s.status IN ('SCHEDULED', 'LIVE') AND s.scheduled_at > $2
     ORDER BY s.scheduled_at LIMIT 1`,
    [leadId, new Date(Date.now() - config.WEBINAR_DURATION_MINUTES * 60 * 1000)]
  );
  return res.rows[0] || null;
}

async function trackSource(lead, referral) {
  const adId = clip(referral?.source_id || referral?.sourceId, 50);
  const fields = {
    lead_source: adId ? 'META_CTWA' : 'WHATSAPP_DIRECT',
    source_ad_id: adId,
    source_url: clip(referral?.source_url || referral?.sourceUrl, 500),
    ctwa_clid: clip(referral?.ctwa_clid || referral?.ctwaClid, 255),
  };
  let streamFromAd = null;
  const ad = await meta.lookupAd(adId);
  if (ad) {
    fields.source_campaign = clip(ad.campaignName || ad.campaignId, 150);
    fields.source_adset = clip(ad.adsetName || ad.adsetId, 150);
    streamFromAd = config.STREAM_ORDER.find((code) => config.STREAMS[code].adsetId && config.STREAMS[code].adsetId === ad.adsetId) || null;
  }
  await updateLead(lead.id, fields);
  await addTag(lead.id, fields.lead_source === 'META_CTWA' ? 'source_meta_ctwa' : 'source_whatsapp');
  await logEvent(lead.id, 'WF-01', 'SOURCE_TRACKED', { ...fields, ad });
  const headline = [referral?.headline, referral?.body].filter(Boolean).join(' ');
  return streamFromAd || (headline ? streamFromText(headline) : null);
}

async function setStream(lead, streamCode, reason) {
  if (lead.stream === streamCode) return;
  const promote = ['NEW', 'QUALIFYING'].includes(lead.status);
  await updateLead(lead.id, { stream: streamCode, ...(promote ? { status: 'QUALIFIED' } : {}) });
  await addTag(lead.id, `stream_${streamCode.toLowerCase()}`);
  await logEvent(lead.id, 'WF-02', 'STREAM_ROUTED', { stream: streamCode, reason });
  lead.stream = streamCode;
  if (promote) lead.status = 'QUALIFIED';
}

// WF-03 + WF-05: register for the stream's next webinar, confirm and send the community link.
async function registerLead(lead, streamCode, via = 'WHATSAPP') {
  const stream = config.STREAMS[streamCode];
  const tenantId = lead.tenant_id || 'rta';
  const session = await getUpcomingSession(streamCode, new Date(), tenantId);
  try {
    await db.query(
      `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, tenant_id, registered_at) VALUES ($1, $2, 'REGISTERED', $3, $4)`,
      [lead.id, session.id, tenantId, new Date()]
    );
  } catch (err) {
    if (!db.isDuplicateError(err)) throw err;
    await queueMessage(lead.id, 'already_registered', { sessionId: session.id, tenantId });
    return { session, alreadyRegistered: true };
  }

  if (lead.status !== 'ENROLLED') await updateLead(lead.id, { stream: streamCode, status: 'REGISTERED' });
  await addTag(lead.id, 'webinar_registered');
  await addTag(lead.id, `registered_${streamCode.toLowerCase()}`);
  await cancelPending(lead.id, ['WF-04', 'WF-13B']);
  await queueMessage(lead.id, 'registration_confirmed', {
    sessionId: session.id,
    dedupeKey: `WF-05:${lead.id}:${session.id}`,
    tenantId,
  });
  await scheduleReminders(lead.id, session);
  await logEvent(lead.id, stream.registrationCode, 'REGISTERED', { sessionId: session.id, scheduledAt: session.scheduled_at, via }, tenantId);
  await logEvent(lead.id, 'WF-05', 'CONFIRMATION_AND_COMMUNITY_QUEUED', { group: stream.communityGroup }, tenantId);

  // Meta CAPI Server-Side Event: CompleteRegistration (v0.7.0)
  capi.trackWebinarRegistration({
    lead,
    session,
    customData: { stream: streamCode, via },
    tenantId,
  }).catch(() => {});

  return { session, alreadyRegistered: false };
}

// WF-03 invite (with "Register" button) + WF-04 follow-ups if the lead doesn't register.
async function inviteToWebinar(lead, streamCode) {
  const stream = config.STREAMS[streamCode];
  const tenantId = lead.tenant_id || 'rta';
  await queueMessage(lead.id, stream.inviteCampaign, { tenantId });
  await cancelPending(lead.id, ['WF-04']);
  for (const h of config.FOLLOW_UPS.registrationNudges) {
    await queueMessage(lead.id, 'registration_followup', { at: hoursFromNow(h), tenantId });
  }
  await logEvent(lead.id, stream.registrationCode, 'INVITED', { followUpsAfterHours: config.FOLLOW_UPS.registrationNudges }, tenantId);
}

// WF-19
async function handoffToHuman(lead, reason) {
  const tenantId = lead.tenant_id || 'rta';
  await updateLead(lead.id, { needs_human: true });
  await addTag(lead.id, 'human_handoff');
  await queueMessage(lead.id, 'handoff_ack', { tenantId });
  if (config.COUNSELLOR_PHONE) await queueMessage(lead.id, 'counsellor_alert', { tenantId });
  await logEvent(lead.id, 'WF-19', 'HUMAN_HANDOFF', { reason }, tenantId);
}

// WF-20
async function optOut(lead) {
  const tenantId = lead.tenant_id || 'rta';
  await updateLead(lead.id, { opted_out: true });
  await addTag(lead.id, 'opted_out');
  await db.query(`UPDATE scheduled_messages SET status = 'CANCELLED' WHERE lead_id = $1 AND status = 'PENDING'`, [lead.id]);
  await queueMessage(lead.id, 'optout_confirmation', { tenantId });
  await logEvent(lead.id, 'WF-20', 'OPTED_OUT', null, tenantId);
}

async function handleInbound(body, tenantId = 'rta') {
  const msg = parseInbound(body);
  if (!msg.phone) {
    const err = new Error('Phone missing or invalid');
    err.status = 400;
    throw err;
  }

  // WF-21: ignore webhook retries of a message we already processed.
  let inboundId;
  try {
    inboundId = await db.insert(
      'INSERT INTO inbound_messages (message_id, phone_number, body, tenant_id, received_at) VALUES ($1, $2, $3, $4, $5)',
      [msg.messageId, msg.phone, msg.text.slice(0, 4000), tenantId, new Date()]
    );
  } catch (err) {
    if (db.isDuplicateError(err)) return { status: 'DUPLICATE_IGNORED' };
    throw err;
  }

  // WF-01: lead entry (WF-21: one lead per normalized phone number per tenant).
  let lead = await findLeadByPhone(msg.phone, tenantId);
  const isNew = !lead;
  if (isNew) {
    try {
      await db.query(
        `INSERT INTO leads (phone_number, full_name, status, tenant_id, created_at, updated_at, last_inbound_at) VALUES ($1, $2, 'NEW', $3, $4, $4, $4)`,
        [msg.phone, msg.fields.full_name || null, tenantId, new Date()]
      );
    } catch (err) {
      if (!db.isDuplicateError(err)) throw err;
    }
    lead = await findLeadByPhone(msg.phone, tenantId);
    await logEvent(lead.id, 'WF-01', 'LEAD_CREATED', { text: msg.text.slice(0, 200) }, tenantId);

    // Meta CAPI Server-Side Event: Lead (v0.7.0)
    capi.trackLead({
      lead,
      customData: { lead_source: 'WHATSAPP_CTWA', text: msg.text.slice(0, 100) },
      tenantId,
    }).catch(() => {});
  }
  const captured = { ...msg.fields };
  if (!isNew && lead.full_name) delete captured.full_name; // keep the name we already have
  await updateLead(lead.id, { ...captured, last_inbound_at: new Date() });
  Object.assign(lead, captured);

  const intent = detectIntent(msg.text);
  await db.query('UPDATE inbound_messages SET lead_id = $1, intent = $2 WHERE id = $3', [lead.id, intent, inboundId]);
  const result = (action, extra = {}) => ({ status: 'PROCESSED', leadId: lead.id, isNew, intent, action, ...extra });

  // WF-20: opt-out / opt-in and suppression.
  if (intent === 'optOut') {
    await optOut(lead);
    return result('OPTED_OUT');
  }
  if (lead.opted_out) {
    if (intent !== 'optIn') return result('SUPPRESSED');
    await updateLead(lead.id, { opted_out: false });
    lead.opted_out = false;
    await logEvent(lead.id, 'WF-20', 'OPTED_IN');
  }

  // WF-19: human handoff.
  if (intent === 'handoff') {
    // e.g. an ad icebreaker "Talk to a counsellor about the Fresher program": keep the program too.
    const handoffStream = streamFromText(msg.text);
    if (handoffStream && !lead.stream) await setStream(lead, handoffStream, 'message');
    await handoffToHuman(lead, msg.text.slice(0, 200));
    return result('HUMAN_HANDOFF');
  }

  const sourceStream = isNew ? await trackSource(lead, msg.referral) : null;

  // Direct UPI Payment submission (GPay/PhonePe/Paytm UTR shared via WhatsApp)
  if (intent === 'upiPaid') {
    const m = msg.text.match(/(?:utr|ref|txn|transaction|upi|gpay|phonepe|paytm)?[\s:#-]*([0-9]{8,14})/i);
    const utr = m ? m[1] : '';
    await addTag(lead.id, 'upi_submitted');
    await logEvent(lead.id, 'UPI', 'PAYMENT_SUBMITTED', { utr, text: msg.text.slice(0, 200) });
    if (config.COUNSELLOR_PHONE) {
      await queueMessage(lead.id, 'counsellor_alert');
    }
    return result('UPI_SUBMITTED', { utr });
  }

  // WF-11: existing students are routed to support.
  if (lead.status === 'ENROLLED') {
    await updateLead(lead.id, { needs_human: true });
    await logEvent(lead.id, 'WF-11', 'ROUTED_TO_STUDENT_SUPPORT', { text: msg.text.slice(0, 200) });
    return result('STUDENT_SUPPORT');
  }

  // WF-13A: post-webinar replies.
  if (['ATTENDED_NOT_ENROLLED', 'NO_SHOW'].includes(lead.status)) {
    // After a webinar, "interested" means interested in the course, not another webinar.
    if (intent === 'enroll' || /\binterested\b/i.test(msg.text)) {
      await queueMessage(lead.id, 'enrollment_link');
      await addTag(lead.id, 'interested');
      await logEvent(lead.id, 'WF-13A', 'ENROLLMENT_LINK_SENT');
      return result('ENROLLMENT_LINK');
    }
    if (intent === 'notReady') {
      await addTag(lead.id, 'not_ready');
      await queueMessage(lead.id, 'nurture_not_ready', { at: hoursFromNow(config.FOLLOW_UPS.notReadyNurtureHours) });
      await logEvent(lead.id, 'WF-13A', 'NOT_READY_NURTURE');
      return result('NURTURE');
    }
  }

  // WF-04: "Not now" to a registration nudge stops further nudges.
  if (intent === 'notReady' && lead.status === 'QUALIFIED') {
    await cancelPending(lead.id, ['WF-04']);
    await addTag(lead.id, 'not_now');
    await logEvent(lead.id, 'WF-04', 'FOLLOW_UPS_STOPPED');
    return result('FOLLOW_UPS_STOPPED');
  }

  // WF-02: qualification and stream routing.
  const textStream = streamFromText(msg.text);
  const stream =
    textStream || sourceStream || lead.stream || config.streamForExperience(lead.years_experience ?? null) || null;
  if (!stream) {
    if (lead.status === 'NEW') {
      await updateLead(lead.id, { status: 'QUALIFYING' });
      await queueMessage(lead.id, 'qualify_menu');
      await logEvent(lead.id, 'WF-02', 'QUALIFICATION_ASKED');
      return result('ASKED_PROGRAM');
    }
    await logEvent(lead.id, 'WF-11', 'UNROUTED_MESSAGE', { text: msg.text.slice(0, 200) });
    return result('NO_ACTION');
  }
  const streamChanged = lead.stream !== stream;
  await setStream(lead, stream, textStream ? 'message' : sourceStream ? 'ad' : 'profile');

  // WF-11: existing contact who is already registered.
  const existing = await upcomingRegistration(lead.id);
  if (existing) {
    if (intent === 'register' || textStream) {
      await queueMessage(lead.id, 'already_registered', { sessionId: existing.session_id });
      await logEvent(lead.id, 'WF-11', 'ALREADY_REGISTERED');
      return result('ALREADY_REGISTERED', { sessionId: existing.session_id });
    }
    return result('NO_ACTION');
  }

  if (intent === 'curriculum') {
    if (config.CAMPAIGNS.prp_program_info) {
      await queueMessage(lead.id, 'prp_program_info');
      await logEvent(lead.id, 'WF-02', 'CURRICULUM_SENT', { stream });
      return result('CURRICULUM_SENT');
    }
  }

  if (intent === 'register') {
    const reg = await registerLead(lead, stream);
    return result('REGISTERED', { sessionId: reg.session.id });
  }
  if (isNew || textStream || streamChanged) {
    await inviteToWebinar(lead, stream);
    return result('INVITED');
  }
  return result('NO_ACTION');
}

// ---------- WF-12 / WF-13: attendance and post-webinar segmentation ----------

async function markAttendance(sessionId, phones) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  let matched = 0;
  const unmatched = [];
  for (const raw of phones) {
    const phone = normalizePhone(raw);
    const lead = phone && (await findLeadByPhone(phone));
    if (!lead) {
      unmatched.push(raw);
      continue;
    }
    const updated = await db.query(
      `UPDATE webinar_registrations SET attendance_status = 'ATTENDED', attended_at = $1 WHERE lead_id = $2 AND session_id = $3`,
      [new Date(), lead.id, session.id]
    );
    if (!updated.rowCount) {
      // Walk-in attendee (joined via a shared link without registering).
      await db.query(
        `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, registered_at, attended_at)
         VALUES ($1, $2, 'ATTENDED', $3, $3)`,
        [lead.id, session.id, new Date()]
      );
    }
    matched++;
  }
  return { matched, unmatched };
}

async function completeSession(sessionId, { force = false } = {}) {
  const session = await getSession(sessionId);
  if (!session) throw Object.assign(new Error('Session not found'), { status: 404 });
  if (session.segmented_at && !force) {
    throw Object.assign(new Error('Follow-ups already sent for this session'), { status: 409 });
  }
  await db.query(`UPDATE webinar_sessions SET status = 'COMPLETED', segmented_at = $1 WHERE id = $2`, [new Date(), session.id]);
  await db.query(`UPDATE scheduled_messages SET status = 'CANCELLED' WHERE session_id = $1 AND status = 'PENDING'`, [session.id]);

  const regs = await db.query(
    `SELECT r.attendance_status, l.* FROM webinar_registrations r JOIN leads l ON l.id = r.lead_id WHERE r.session_id = $1`,
    [session.id]
  );
  const summary = { attended: 0, noShow: 0, skipped: 0 };
  for (const row of regs.rows) {
    const leadId = row.id;
    if (row.status === 'ENROLLED' || row.opted_out) {
      summary.skipped++;
      continue;
    }
    if (row.attendance_status === 'ATTENDED') {
      summary.attended++;
      await updateLead(leadId, { status: 'ATTENDED_NOT_ENROLLED' });
      await addTag(leadId, 'attended');
      for (const step of config.FOLLOW_UPS.attendedNotEnrolled) {
        await queueMessage(leadId, step.campaign, {
          at: hoursFromNow(step.afterHours),
          sessionId: session.id,
          dedupeKey: `WF-13A:${step.campaign}:${leadId}:${session.id}`,
        });
      }
      await logEvent(leadId, 'WF-12', 'SEGMENTED_ATTENDED', { sessionId: session.id });
    } else {
      summary.noShow++;
      await db.query(`UPDATE webinar_registrations SET attendance_status = 'NO_SHOW' WHERE lead_id = $1 AND session_id = $2`, [
        leadId,
        session.id,
      ]);
      if (await upcomingRegistration(leadId)) continue; // already booked another session
      await updateLead(leadId, { status: 'NO_SHOW' });
      await addTag(leadId, 'no_show');
      for (const step of config.FOLLOW_UPS.noShow) {
        await queueMessage(leadId, step.campaign, {
          at: hoursFromNow(step.afterHours),
          sessionId: session.id,
          dedupeKey: `WF-13B:${step.campaign}:${leadId}:${session.id}`,
        });
      }
      await logEvent(leadId, 'WF-12', 'SEGMENTED_NO_SHOW', { sessionId: session.id });
    }
  }
  return summary;
}

// Moving a session re-times the reminders of everyone registered for it.
async function rescheduleSession(sessionId, newTime) {
  await db.query('UPDATE webinar_sessions SET scheduled_at = $1 WHERE id = $2', [newTime, sessionId]);
  const session = await getSession(sessionId);
  const regs = await db.query(`SELECT lead_id FROM webinar_registrations WHERE session_id = $1 AND attendance_status = 'REGISTERED'`, [
    sessionId,
  ]);
  const reminderCodes = config.REMINDERS.map((r) => r.code);
  for (const { lead_id } of regs.rows) {
    await cancelPending(lead_id, reminderCodes, sessionId);
    await scheduleReminders(lead_id, session);
  }
  return { session, registrantsUpdated: regs.rows.length };
}

// ---------- WF-14 .. WF-18: enrollment, onboarding and learning journey ----------

async function recordEnrollment({ phone, name, amount, paymentRef, courseName, tenantId = null }) {
  const normalized = normalizePhone(phone);
  if (!normalized) throw Object.assign(new Error('Phone missing or invalid'), { status: 400 });

  let lead = await findLeadByPhone(normalized, tenantId);
  const tid = tenantId || lead?.tenant_id || 'rta';
  if (!lead) {
    await db.query(
      `INSERT INTO leads (phone_number, full_name, status, lead_source, tenant_id, created_at, updated_at) VALUES ($1, $2, 'NEW', 'DIRECT_PAYMENT', $3, $4, $4)`,
      [normalized, clip(name, 100), tid, new Date()]
    );
    lead = await findLeadByPhone(normalized, tid);
  }

  let enrollmentId;
  try {
    enrollmentId = await db.insert(
      `INSERT INTO enrollments (lead_id, course_name, amount, payment_ref, status, tenant_id, enrolled_at) VALUES ($1, $2, $3, $4, 'PAID', $5, $6)`,
      [lead.id, clip(courseName, 150) || 'Recruitment Internship Program', amount || null, clip(paymentRef, 100), tid, new Date()]
    );
  } catch (err) {
    if (db.isDuplicateError(err)) return { status: 'DUPLICATE_PAYMENT', leadId: lead.id };
    throw err;
  }

  // WF-14: verified -> tag as student and stop sales follow-ups.
  await updateLead(lead.id, { status: 'ENROLLED', needs_human: false });
  await addTag(lead.id, 'student');
  await cancelPending(lead.id, ['WF-02', 'WF-03A', 'WF-03B', 'WF-03C', 'WF-04', 'WF-13A', 'WF-13B']);
  await logEvent(lead.id, 'WF-14', 'ENROLLMENT_VERIFIED', { enrollmentId, amount, paymentRef }, tid);

  // Meta CAPI Server-Side Event: Purchase (v0.7.0)
  capi.trackPurchase({
    lead,
    amount,
    paymentRef,
    courseName,
    tenantId: tid,
  }).catch(() => {});

  // WF-15 onboarding, WF-16 module 1 check, WF-17 weekly session reminders.
  await queueMessage(lead.id, 'student_welcome', { dedupeKey: `WF-15:${lead.id}:${enrollmentId}`, tenantId: tid });
  await queueMessage(lead.id, 'module1_check', {
    at: hoursFromNow(config.FOLLOW_UPS.module1CheckHours),
    dedupeKey: `WF-16:${lead.id}:${enrollmentId}`,
    tenantId: tid,
  });
  for (let week = 1; week <= config.FOLLOW_UPS.courseWeeks; week++) {
    await queueMessage(lead.id, 'weekly_session_reminder', {
      at: new Date(Date.now() + week * 7 * DAY),
      dedupeKey: `WF-17:${lead.id}:${enrollmentId}:${week}`,
      tenantId: tid,
    });
  }
  await logEvent(lead.id, 'WF-15', 'ONBOARDING_QUEUED', null, tid);
  return { status: 'ENROLLED', leadId: lead.id, enrollmentId };
}

// WF-18: nudge enrolled students who have gone quiet (checks WhatsApp + LMS activity).
async function runInactivityCheck(tenantId = null) {
  const cutoff = new Date(Date.now() - config.FOLLOW_UPS.inactivityDays * DAY);
  const params = [false, cutoff];
  let tenantClause = '';
  if (tenantId && tenantId !== 'all') {
    params.push(tenantId);
    tenantClause = `AND l.tenant_id = $${params.length} `;
  }
  const res = await db.query(
    `SELECT l.id, l.tenant_id FROM leads l
     WHERE l.status = 'ENROLLED' AND l.opted_out = $1
       ${tenantClause}AND (l.last_inbound_at IS NULL OR l.last_inbound_at < $2)
       AND (l.lms_last_activity_at IS NULL OR l.lms_last_activity_at < $2)
       AND l.updated_at < $2
       AND NOT EXISTS (SELECT 1 FROM scheduled_messages m WHERE m.lead_id = l.id AND m.workflow_code = 'WF-18' AND m.created_at > $2)`,
    params
  );
  for (const { id, tenant_id } of res.rows) {
    await queueMessage(id, 'inactivity_followup', { tenantId: tenant_id });
    await logEvent(id, 'WF-18', 'INACTIVITY_NUDGE', null, tenant_id);
  }
  return res.rows.length;
}

// Session lifecycle: SCHEDULED -> LIVE at start -> ENDED after the webinar duration.
async function updateSessionStatuses() {
  const now = new Date();
  await db.query(`UPDATE webinar_sessions SET status = 'LIVE' WHERE status = 'SCHEDULED' AND scheduled_at <= $1`, [now]);
  await db.query(`UPDATE webinar_sessions SET status = 'ENDED' WHERE status = 'LIVE' AND scheduled_at <= $1`, [
    new Date(now.getTime() - config.WEBINAR_DURATION_MINUTES * 60 * 1000),
  ]);
}

module.exports = {
  normalizePhone,
  parseInbound,
  detectIntent,
  streamFromText,
  handleInbound,
  registerLead,
  getLead,
  findLeadByPhone,
  getSession,
  getUpcomingSession,
  ensureUpcomingSessions,
  markAttendance,
  completeSession,
  rescheduleSession,
  recordEnrollment,
  runInactivityCheck,
  updateSessionStatuses,
  logEvent,
  updateLead,
  addTag,
};
