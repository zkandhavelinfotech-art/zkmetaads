// LMS Integration & Real Student Progress Tracking (v0.6.0)
// Listens for webhooks from LMS platforms (Graphy, Spayee, Teachable, or Custom LMS)
// and tracks real module completions and watch-time progress for WF-18 inactivity checks.
const db = require('../db');
const workflows = require('./workflows');

async function handleLmsWebhook(payload = {}, tenantId = 'rta') {
  console.log('[LMS Webhook] Received event:', payload.event || payload.action || 'progress_update');

  const rawPhone = payload.phone || payload.user?.phone || payload.student?.phone || payload.customer?.phone;
  const email = payload.email || payload.user?.email || payload.student?.email || payload.customer?.email;
  const progressPercent = Math.min(100, Math.max(0, Number(payload.progress_percent || payload.progress || payload.percentage || 0)));
  const moduleName = payload.module_name || payload.module || payload.lesson || 'General Progress';
  const eventType = payload.event || (progressPercent >= 100 ? 'COURSE_COMPLETE' : 'PROGRESS_UPDATE');

  let lead = null;
  if (rawPhone) {
    const phone = workflows.normalizePhone(rawPhone);
    if (phone) {
      const res = await db.query('SELECT * FROM leads WHERE tenant_id = $1 AND phone_number = $2', [tenantId, phone]);
      lead = res.rows && res.rows[0];
    }
  }

  if (!lead && email) {
    const res = await db.query('SELECT * FROM leads WHERE tenant_id = $1 AND LOWER(email) = LOWER($2)', [tenantId, email.trim()]);
    lead = res.rows && res.rows[0];
  }

  if (!lead) {
    console.warn('[LMS Webhook] Lead not found for phone/email:', rawPhone, email);
    return { ok: true, matched: false, reason: 'Student not found in funnel database' };
  }

  // Update lead's LMS columns
  const isComplete = progressPercent >= 100 || eventType === 'COURSE_COMPLETE';
  await db.query(
    `UPDATE leads
     SET lms_course_progress = $1,
         lms_last_activity_at = NOW(),
         lms_completed_at = CASE WHEN $2 = true THEN NOW() ELSE lms_completed_at END,
         updated_at = NOW()
     WHERE id = $3`,
    [progressPercent, isComplete, lead.id]
  );

  // Record LMS progress event
  await db.query(
    `INSERT INTO lms_progress_events (tenant_id, lead_id, event_type, module_name, progress_percent, details, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
    [tenantId, lead.id, eventType, moduleName, progressPercent, JSON.stringify(payload)]
  );

  await workflows.logEvent(lead.id, 'WF-18', 'LMS_ACTIVITY_RECORDED', {
    moduleName,
    progressPercent,
    eventType
  });

  console.log(`[LMS Webhook] Updated student #${lead.id} (${lead.full_name || lead.phone_number}) to ${progressPercent}% progress.`);
  return { ok: true, matched: true, leadId: lead.id, progress: progressPercent, isComplete };
}

async function getStudentLmsHistory(leadId) {
  const events = await db.query(
    'SELECT * FROM lms_progress_events WHERE lead_id = $1 ORDER BY created_at DESC LIMIT 50',
    [leadId]
  );
  return events.rows || [];
}

module.exports = {
  handleLmsWebhook,
  getStudentLmsHistory,
};
