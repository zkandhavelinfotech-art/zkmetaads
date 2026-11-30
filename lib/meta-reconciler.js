// Reads Meta as the authoritative state and marks local records when drift occurs.
const axios = require('axios');
const meta = require('./meta');
const runtime = require('./runtime');
const syncStore = require('./meta-sync-store');
const adLedger = require('./meta-ad-ledger');
const db = require('../db');

const fieldsByType = {
  CAMPAIGN: 'id,name,status,effective_status,configured_status,updated_time,issues_info',
  ADSET: 'id,name,status,effective_status,configured_status,updated_time,issues_info,daily_budget,lifetime_budget',
  AD: 'id,name,status,effective_status,configured_status,updated_time,issues_info,creative{id,name}',
  CREATIVE: 'id,name,status,thumbnail_url,effective_object_story_id'
};

async function reconcileTenant(tenantId, { objectType = null } = {}) {
  if (!meta.isLive(tenantId)) {
    if (runtime.isProduction()) runtime.requireLiveOrThrow('Meta Marketing API', false);
    return { tenantId, mode: 'SANDBOX', reconciled: 0, drifted: 0 };
  }
  const runId = await adLedger.startSyncRun(tenantId, 'RECONCILE');
  const params = [tenantId];
  let sql = `SELECT * FROM meta_remote_objects WHERE tenant_id=$1`;
  if (objectType) { params.push(String(objectType).toUpperCase()); sql += ` AND object_type=$2`; }
  const records = (await db.query(sql, params)).rows || [];
  let reconciled = 0; let drifted = 0; const failures = [];
  for (const row of records) {
    try {
      const response = await axios.get(`${meta.getGraph()}/${row.meta_id}`, {
        headers: { Authorization: `Bearer ${meta.getToken(tenantId)}` },
        params: { fields: fieldsByType[row.object_type] || 'id,name,status,updated_time' }, timeout: 15000
      });
      const remote = response.data || {};
      const previous = JSON.parse(row.payload_json || '{}');
      const changed = JSON.stringify(previous) !== JSON.stringify(remote);
      await syncStore.upsertRemoteObject({ tenantId, objectType: row.object_type, metaId: row.meta_id, parentMetaId: row.parent_meta_id, localId: row.local_id, status: changed ? 'DRIFTED' : 'SYNCED', payload: remote });
      if (changed) { drifted++; await syncStore.audit({ tenantId, action: 'META_DRIFT_DETECTED', entityType: row.object_type, entityId: row.meta_id, before: previous, after: remote }); }
      reconciled++;
    } catch (error) {
      const message = error.response?.data?.error?.message || error.message;
      failures.push({ metaId: row.meta_id, objectType: row.object_type, error: message });
      await syncStore.upsertRemoteObject({ tenantId, objectType: row.object_type, metaId: row.meta_id, parentMetaId: row.parent_meta_id, localId: row.local_id, status: 'FAILED', payload: { error: message } });
    }
  }
  const result = { tenantId, mode: 'LIVE', reconciled, drifted, failed: failures.length, failures };
  await adLedger.finishSyncRun(runId, { status: failures.length ? 'COMPLETED_WITH_ERRORS' : 'COMPLETED', recordsSeen: records.length, recordsChanged: drifted, error: failures.length ? failures : null });
  return result;
}
module.exports = { reconcileTenant };
