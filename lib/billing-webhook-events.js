const crypto = require('crypto');
const db = require('../db');

const payloadDigest = rawBody => crypto.createHash('sha256').update(Buffer.isBuffer(rawBody) ? rawBody : String(rawBody || '')).digest('hex');

async function claim({ eventId, eventType, rawBody } = {}) {
  const id = String(eventId || '').trim().slice(0, 128);
  const type = String(eventType || 'unknown').slice(0, 80);
  if (!id) throw Object.assign(new Error('A stable billing webhook event ID is required.'), { status: 400, code: 'BILLING_EVENT_ID_REQUIRED' });
  const digest = payloadDigest(rawBody);
  try {
    await db.query(`INSERT INTO billing_webhook_events (event_id,event_type,payload_sha256,status,attempts,received_at,updated_at)
      VALUES ($1,$2,$3,'PROCESSING',1,NOW(),NOW())`, [id, type, digest]);
    return { claimed: true, eventId: id, attempts: 1 };
  } catch (error) {
    if (!db.isDuplicateError(error)) throw error;
  }
  const existing = (await db.query('SELECT event_type,payload_sha256,status,attempts,updated_at FROM billing_webhook_events WHERE event_id=$1 LIMIT 1', [id])).rows?.[0];
  if (!existing) throw Object.assign(new Error('Billing event deduplication state could not be read.'), { status: 503 });
  if (existing.payload_sha256 !== digest || existing.event_type !== type) throw Object.assign(new Error('The billing provider reused an event ID with different payload data.'), { status: 409, code: 'BILLING_EVENT_ID_COLLISION' });
  if (existing.status === 'PROCESSED') return { claimed: false, processed: true, eventId: id };
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000);
  const updated = await db.query(`UPDATE billing_webhook_events SET status='PROCESSING',attempts=attempts+1,last_error=NULL,updated_at=NOW()
    WHERE event_id=$1 AND (status='FAILED' OR updated_at<$2)`, [id, staleBefore]);
  if (!updated.rowCount) return { claimed: false, processing: true, eventId: id };
  return { claimed: true, eventId: id, attempts: Number(existing.attempts || 1) + 1 };
}

async function finish(eventId, error = null) {
  const id = String(eventId || '').trim().slice(0, 128);
  if (!id) return;
  if (error) {
    await db.query(`UPDATE billing_webhook_events SET status='FAILED',last_error=$1,updated_at=NOW()
      WHERE event_id=$2 AND status='PROCESSING'`, [String(error.message || 'Billing event failed.').slice(0, 2000), id]);
  } else {
    await db.query(`UPDATE billing_webhook_events SET status='PROCESSED',last_error=NULL,processed_at=NOW(),updated_at=NOW()
      WHERE event_id=$1 AND status='PROCESSING'`, [id]);
  }
}

module.exports = { claim, finish, payloadDigest };
