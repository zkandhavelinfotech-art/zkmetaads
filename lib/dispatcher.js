// Sends due scheduled_messages through AiSensy. Each message is re-checked at send time
// (opt-out, still relevant for the lead's current stage) and retried on failure (WF-21).
const db = require('../db');
const config = require('../config');
const aisensy = require('./aisensy');
const zkwaconnect = require('./zkwaconnect');
const { formatIST, formatISTDate, formatISTClock } = require('./schedule');

const getProvider = () => (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();

// Reminder lead time as words for {{time_until}}: 1440 -> "24 hours", 120 -> "2 hours", 15 -> "15 minutes".
function timeUntilLabel(minutes) {
  if (minutes >= 60 && minutes % 60 === 0) return `${minutes / 60} hour${minutes === 60 ? '' : 's'}`;
  return `${minutes} minutes`;
}
const { getLead, getSession, getUpcomingSession, logEvent } = require('./workflows');

const REMINDER_CODES = config.REMINDERS.map((r) => r.code);

// Returns a reason to skip the message, or null to send it.
async function skipReason(msg, lead) {
  const campaign = config.CAMPAIGNS[msg.campaign_key];
  if (!campaign) return `unknown campaign ${msg.campaign_key}`;
  if (!config.isWorkflowEnabled(msg.workflow_code)) return `${msg.workflow_code} is switched off`;
  if (lead.opted_out && !campaign.ignoreOptOut) return 'lead opted out';

  if (REMINDER_CODES.includes(msg.workflow_code) || msg.workflow_code === 'WF-05') {
    const res = await db.query(
      `SELECT r.attendance_status, s.status FROM webinar_registrations r JOIN webinar_sessions s ON s.id = r.session_id
       WHERE r.lead_id = $1 AND r.session_id = $2`,
      [lead.id, msg.session_id]
    );
    const reg = res.rows[0];
    if (!reg || reg.attendance_status !== 'REGISTERED') return 'no active registration';
    if (!['SCHEDULED', 'LIVE'].includes(reg.status)) return `session ${reg.status.toLowerCase()}`;
  }
  if (msg.workflow_code === 'WF-04' && lead.status !== 'QUALIFIED') return `lead is ${lead.status}`;
  if (msg.workflow_code === 'WF-13A' && lead.status === 'ENROLLED') return 'lead enrolled';
  if (msg.workflow_code === 'WF-13B' && lead.status !== 'NO_SHOW') return `lead is ${lead.status}`;
  if (['WF-16', 'WF-17', 'WF-18'].includes(msg.workflow_code) && lead.status !== 'ENROLLED') return 'lead not enrolled';
  if (campaign.to === 'counsellor' && !config.COUNSELLOR_PHONE) return 'COUNSELLOR_PHONE not set';
  // Live sends only: don't call the WhatsApp provider for a template that isn't approved yet.
  const provider = getProvider();
  if (provider === 'zkwaconnect') {
    if (zkwaconnect.isLive() && (await zkwaconnect.templateReady(campaign.template)) === false) {
      return `template ${campaign.template} is not approved in ZKWAConnect yet`;
    }
  } else {
    if (aisensy.isLive() && (await aisensy.templateReady(campaign.template)) === false) {
      return `template ${campaign.template} is not approved in AiSensy yet`;
    }
  }
  return null;
}

// Template values are built at send time, so they reflect the latest session details and links.
async function buildContext(lead, msg) {
  const stream = config.STREAMS[lead.stream];
  const session = msg.session_id ? await getSession(msg.session_id) : null;
  // "Next webinar" is always the one after the lead's own session (post-webinar and no-show messages).
  const after = session ? new Date(Math.max(Date.now(), new Date(session.scheduled_at).getTime())) : new Date();
  const next = stream ? await getUpcomingSession(stream.code, after) : null;
  const current = session || (stream ? await getUpcomingSession(stream.code) : null);
  return {
    name: lead.full_name || 'there',
    program: stream ? stream.program : 'RTA Career Webinar',
    webinar_time: current ? formatIST(current.scheduled_at) : 'TBA',
    webinar_date: current ? formatISTDate(current.scheduled_at) : 'TBA',
    webinar_clock: current ? formatISTClock(current.scheduled_at) : 'TBA',
    join_link: current?.join_link || stream?.webinarLink || 'will be shared shortly',
    replay_link: session?.replay_link || config.REPLAY_LINK || config.COURSE_URL,
    community_link: stream?.communityLink || 'will be shared shortly',
    next_webinar_time: next ? formatIST(next.scheduled_at) : 'TBA',
    next_webinar_date: next ? formatISTDate(next.scheduled_at) : 'TBA',
    next_webinar_clock: next ? formatISTClock(next.scheduled_at) : 'TBA',
    time_until: timeUntilLabel(config.REMINDERS.find((r) => r.code === msg.workflow_code)?.minutesBefore ?? 60),
    course_url: config.COURSE_URL,
    price: config.OFFER_PRICE,
    student_community_link: config.STUDENT_COMMUNITY_LINK || 'will be shared shortly',
    lead_phone: lead.phone_number,
  };
}

const setMessage = (id, fields) => {
  const entries = Object.entries(fields);
  const sets = entries.map(([key], i) => `${key} = $${i + 1}`).join(', ');
  return db.query(`UPDATE scheduled_messages SET ${sets} WHERE id = $${entries.length + 1}`, [...entries.map(([, v]) => v), id]);
};

async function dispatchOne(msg) {
  // Claim the row so a message is never sent twice, even with several server instances.
  const claim = await db.query(
    `UPDATE scheduled_messages SET status = 'SENDING', attempts = attempts + 1 WHERE id = $1 AND status = 'PENDING'`,
    [msg.id]
  );
  if (claim.rowCount !== 1) return;
  const attempts = msg.attempts + 1;

  const lead = await getLead(msg.lead_id);
  const reason = lead ? await skipReason(msg, lead) : 'lead deleted';
  if (reason) {
    await setMessage(msg.id, { status: 'SKIPPED', last_error: reason });
    return;
  }

  const campaign = config.CAMPAIGNS[msg.campaign_key];
  const ctx = await buildContext(lead, msg);
  const templateParams = campaign.params.map((key) => String(ctx[key] ?? ''));
  const provider = getProvider();
  const destination = campaign.to === 'counsellor' ? config.COUNSELLOR_PHONE : lead.phone_number;
  try {
    let response;
    if (provider === 'zkwaconnect') {
      response = await zkwaconnect.sendTemplate({
        destination,
        campaignName: campaign.template || campaign.campaign,
        userName: lead.full_name,
        templateParams,
      });
    } else {
      response = await aisensy.sendTemplate({
        destination,
        campaignName: campaign.campaign,
        userName: lead.full_name,
        templateParams,
      });
    }
    await setMessage(msg.id, {
      status: 'SENT',
      sent_at: new Date(),
      template_params: JSON.stringify(templateParams),
      response_payload: JSON.stringify(response ?? null).slice(0, 4000),
      last_error: null,
    });
  } catch (err) {
    const detail = JSON.stringify(err.response?.data || err.message).slice(0, 2000);
    const finalFailure = attempts >= config.MAX_SEND_ATTEMPTS;
    await setMessage(msg.id, {
      status: finalFailure ? 'FAILED' : 'PENDING',
      scheduled_for: finalFailure ? new Date(msg.scheduled_for) : new Date(Date.now() + attempts * 5 * 60 * 1000),
      template_params: JSON.stringify(templateParams),
      last_error: detail,
    });
    if (finalFailure) await logEvent(lead.id, 'WF-21', 'SEND_FAILED', { campaign: campaign.campaign, error: detail });
  }
}

let current = null;
let rerun = false;

// One dispatch loop at a time; a call made while it runs triggers another pass and waits for it.
function dispatchDue(limit = 50) {
  if (current) {
    rerun = true;
    return current;
  }
  current = (async () => {
    try {
      do {
        rerun = false;
        const due = await db.query(
          `SELECT * FROM scheduled_messages WHERE status = 'PENDING' AND scheduled_for <= $1 ORDER BY scheduled_for, id LIMIT ${Number(limit)}`,
          [new Date()]
        );
        for (const msg of due.rows) await dispatchOne(msg);
        if (due.rows.length === limit) rerun = true;
      } while (rerun);
    } finally {
      current = null;
    }
  })();
  return current;
}

// On startup: messages left in SENDING by a stopped server go back to the queue.
async function recoverStuck() {
  await db.query(`UPDATE scheduled_messages SET status = 'PENDING' WHERE status = 'SENDING' AND sent_at IS NULL`);
}

module.exports = { dispatchDue, recoverStuck, buildContext };
