// Idempotent ZKWAConnect-to-ZKMetaAds event ledger for CTWA attribution.
const crypto = require('crypto');
const db = require('../db');
const syncStore = require('./meta-sync-store');
const adLedger = require('./meta-ad-ledger');

function validSignature(raw, signature, secret) {
  if (!secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(raw || Buffer.alloc(0)).digest('hex');
  const a = Buffer.from(String(signature || '')); const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function ingest(event = {}, tenantId) {
  const eventId = String(event.event_id || event.id || crypto.randomUUID());
  const type = String(event.type || 'unknown').toUpperCase();
  const payload = JSON.stringify(event);
  try {
    await db.query(`INSERT INTO suite_event_ledger (id, tenant_id, event_type, meta_campaign_id, meta_adset_id, meta_ad_id, waba_id, phone_number_id, contact_id, payload_json, received_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,CURRENT_TIMESTAMP)`, [eventId, tenantId, type, event.meta_campaign_id || null, event.meta_adset_id || null, event.meta_ad_id || null, event.waba_id || null, event.phone_number_id || null, event.contact_id || null, payload]);
  } catch (error) {
    if (db.isDuplicateError(error)) return { accepted: true, duplicate: true, eventId };
    throw error;
  }
  // Preserve the CTWA referral -> lead/contact -> order chain in the tenant
  // advertising ledger for deterministic attribution and later CAPI replay.
  await adLedger.recordConversionEvent({ tenantId, event: { ...event, event_id: eventId, type } });
  await syncStore.audit({ tenantId, action: `ZKWA_${type}`, entityType: 'SUITE_EVENT', entityId: eventId, after: event });
  return { accepted: true, duplicate: false, eventId };
}
module.exports = { validSignature, ingest };
