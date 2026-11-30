const crypto = require('crypto');
const db = require('../db');

function json(value) { return JSON.stringify(value || {}); }

async function audit({ tenantId, actorId = null, action, entityType, entityId = null, before = null, after = null, requestId = null }) {
  return db.query(
    `INSERT INTO meta_audit_events (tenant_id, actor_id, action, entity_type, entity_id, before_json, after_json, request_id, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_TIMESTAMP)`,
    [tenantId, actorId, action, entityType, entityId, before ? json(before) : null, after ? json(after) : null, requestId]
  );
}

async function upsertRemoteObject({ tenantId, objectType, metaId, parentMetaId = null, localId = null, status = 'SYNCED', payload = {}, syncedAt = new Date().toISOString() }) {
  const key = `${tenantId}:${objectType}:${metaId}`;
  const now = new Date();
  try {
    await db.query(
      `INSERT INTO meta_remote_objects (id, tenant_id, object_type, meta_id, parent_meta_id, local_id, sync_status, payload_json, last_synced_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
       ON CONFLICT (tenant_id, object_type, meta_id) DO UPDATE SET parent_meta_id=EXCLUDED.parent_meta_id, local_id=EXCLUDED.local_id, sync_status=EXCLUDED.sync_status, payload_json=EXCLUDED.payload_json, last_synced_at=EXCLUDED.last_synced_at, updated_at=CURRENT_TIMESTAMP`,
      [key, tenantId, objectType, metaId, parentMetaId, localId, status, json(payload), syncedAt]
    );
  } catch (error) {
    // MySQL's unique-key syntax differs from PostgreSQL.
    if (db.client !== 'mysql') throw error;
    await db.query(
      `INSERT INTO meta_remote_objects (id, tenant_id, object_type, meta_id, parent_meta_id, local_id, sync_status, payload_json, last_synced_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),NOW())
       ON DUPLICATE KEY UPDATE parent_meta_id=VALUES(parent_meta_id), local_id=VALUES(local_id), sync_status=VALUES(sync_status), payload_json=VALUES(payload_json), last_synced_at=VALUES(last_synced_at), updated_at=NOW()`,
      [key, tenantId, objectType, metaId, parentMetaId, localId, status, json(payload), syncedAt]
    );
  }
  return { tenantId, objectType, metaId, syncStatus: status, lastSyncedAt: syncedAt };
}

async function enqueue({ tenantId, operation, payload, idempotencyKey = null }) {
  const id = crypto.randomUUID();
  const key = idempotencyKey || crypto.createHash('sha256').update(`${tenantId}:${operation}:${json(payload)}`).digest('hex');
  try {
    await db.query(
      `INSERT INTO meta_sync_jobs (id, tenant_id, operation, idempotency_key, status, payload_json, attempts, available_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,'QUEUED',$5,0,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`,
      [id, tenantId, operation, key, json(payload)]
    );
  } catch (error) {
    if (!db.isDuplicateError(error)) throw error;
    const existing = await db.query(`SELECT * FROM meta_sync_jobs WHERE tenant_id=$1 AND idempotency_key=$2 LIMIT 1`, [tenantId, key]);
    return { ...existing.rows[0], deduplicated: true };
  }
  return { id, tenantId, operation, idempotencyKey: key, status: 'QUEUED' };
}

module.exports = { audit, upsertRemoteObject, enqueue };
