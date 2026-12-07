const crypto = require('crypto');
const db = require('../db');

async function acquireJobLock(key, ttlMs = 14 * 60 * 1000) {
  const ownerId = crypto.randomUUID();
  const expires = new Date(Date.now() + ttlMs);
  if (db.client === 'mysql') {
    await db.query(`INSERT INTO job_locks (lock_key,owner_id,locked_until,updated_at) VALUES ($1,$2,$3,NOW())
      ON DUPLICATE KEY UPDATE owner_id=IF(locked_until<NOW(),VALUES(owner_id),owner_id),locked_until=IF(locked_until<NOW(),VALUES(locked_until),locked_until),updated_at=NOW()`, [key,ownerId,expires]);
    const result = await db.query('SELECT owner_id FROM job_locks WHERE lock_key=$1 LIMIT 1', [key]);
    return result.rows?.[0]?.owner_id === ownerId ? { key, ownerId } : null;
  }
  const result = await db.query(`INSERT INTO job_locks (lock_key,owner_id,locked_until,updated_at) VALUES ($1,$2,$3,NOW())
    ON CONFLICT (lock_key) DO UPDATE SET owner_id=EXCLUDED.owner_id,locked_until=EXCLUDED.locked_until,updated_at=NOW()
    WHERE job_locks.locked_until<NOW() RETURNING owner_id`, [key,ownerId,expires]);
  return result.rows?.[0]?.owner_id === ownerId ? { key, ownerId } : null;
}

async function releaseJobLock(lock) {
  if (lock) await db.query('DELETE FROM job_locks WHERE lock_key=$1 AND owner_id=$2', [lock.key,lock.ownerId]);
}

async function logError({ req = null, error, component = 'HTTP_API', statusCode = 500, details = null } = {}) {
  const message = String(error?.message || error || 'Unknown error').slice(0, 4000);
  try {
    await db.query(`INSERT INTO platform_error_logs (id,request_id,tenant_id,actor_id,component,method,route,status_code,message,stack_text,details_json,created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW())`, [
      crypto.randomUUID(), req?.id || req?.headers?.['x-request-id'] || null, req?.tenantId || req?.user?.tenantId || null,
      req?.user?.id == null ? null : String(req.user.id), String(component).slice(0,100), req?.method || null,
      req?.originalUrl?.split('?')[0]?.slice(0,255) || null, Number(statusCode) || 500, message,
      String(error?.stack || '').slice(0,16000) || null, details ? JSON.stringify(details).slice(0,8000) : null,
    ]);
    await db.query("DELETE FROM platform_error_logs WHERE created_at < $1", [new Date(Date.now() - 90 * 86400000)]).catch(() => {});
  } catch (logErr) { console.error('Could not persist platform error:', logErr.message, message); }
}

async function upsertAlert({ tenantId = null, key, severity = 'WARNING', type = 'PLATFORM', message, payload = null } = {}) {
  if (!key || !message) throw new Error('Alert key and message are required.');
  const alertKey = String(key).slice(0, 255);
  const serialized = payload ? JSON.stringify(payload).slice(0, 10000) : null;
  if (db.client === 'mysql') {
    await db.query(`INSERT INTO platform_alerts (id,tenant_id,alert_key,severity,alert_type,message,payload_json,status,first_seen_at,last_seen_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'OPEN',NOW(),NOW()) ON DUPLICATE KEY UPDATE severity=VALUES(severity),alert_type=VALUES(alert_type),message=VALUES(message),payload_json=VALUES(payload_json),last_seen_at=NOW()`,
    [crypto.randomUUID(), tenantId, alertKey, severity, type, String(message).slice(0,4000), serialized]);
  } else {
    await db.query(`INSERT INTO platform_alerts (id,tenant_id,alert_key,severity,alert_type,message,payload_json,status,first_seen_at,last_seen_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,'OPEN',NOW(),NOW()) ON CONFLICT (alert_key) DO UPDATE SET severity=EXCLUDED.severity,alert_type=EXCLUDED.alert_type,message=EXCLUDED.message,payload_json=EXCLUDED.payload_json,status='OPEN',last_seen_at=NOW()`,
    [crypto.randomUUID(), tenantId, alertKey, severity, type, String(message).slice(0,4000), serialized]);
  }
}

async function resolveMissingAlerts(activeKeys = [], tenantIds = []) {
  const keys = [...new Set(activeKeys.map(String))];
  const tenants = [...new Set(tenantIds.map(String))];
  if (!tenants.length) return { rowCount: 0 };
  const values = [...tenants];
  const tenantPlaceholders = tenants.map((_, i) => `$${i + 1}`).join(',');
  let condition = `tenant_id IN (${tenantPlaceholders}) AND alert_type <> 'PLATFORM'`;
  if (keys.length) {
    values.push(...keys);
    condition += ` AND alert_key NOT IN (${keys.map((_, i) => `$${tenants.length + i + 1}`).join(',')})`;
  }
  return db.query(`UPDATE platform_alerts SET status='RESOLVED' WHERE status='OPEN' AND ${condition}`, values);
}

async function listAlerts({ status = null, limit = 100 } = {}) {
  const maximum = Math.min(250, Math.max(1, Number(limit) || 100));
  const result = status
    ? await db.query('SELECT a.*,t.name AS tenant_name FROM platform_alerts a LEFT JOIN tenants t ON t.id=a.tenant_id WHERE a.status=$1 ORDER BY a.last_seen_at DESC LIMIT $2', [String(status).toUpperCase(), maximum])
    : await db.query('SELECT a.*,t.name AS tenant_name FROM platform_alerts a LEFT JOIN tenants t ON t.id=a.tenant_id ORDER BY a.last_seen_at DESC LIMIT $1', [maximum]);
  return result.rows || [];
}

async function acknowledgeAlert(id, status = 'ACKNOWLEDGED') {
  const allowed = ['ACKNOWLEDGED', 'RESOLVED', 'OPEN'];
  const next = String(status).toUpperCase();
  if (!allowed.includes(next)) throw Object.assign(new Error('Alert state is invalid.'), { status: 400 });
  const result = await db.query('UPDATE platform_alerts SET status=$1,acknowledged_at=CASE WHEN $1=\'OPEN\' THEN NULL ELSE NOW() END,last_seen_at=NOW() WHERE id=$2', [next, id]);
  if (!result.rowCount) throw Object.assign(new Error('Alert not found.'), { status: 404 });
  return { success: true, id, status: next };
}

async function listErrors({ limit = 100, tenantId = null, component = null } = {}) {
  const values = [];
  const clauses = [];
  if (tenantId) { values.push(tenantId); clauses.push(`tenant_id=$${values.length}`); }
  if (component) { values.push(String(component).slice(0,100)); clauses.push(`component=$${values.length}`); }
  values.push(Math.min(500, Math.max(1, Number(limit) || 100)));
  const result = await db.query(`SELECT id,request_id,tenant_id,actor_id,component,method,route,status_code,message,details_json,created_at
    FROM platform_error_logs ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT $${values.length}`, values);
  return result.rows || [];
}

async function recordAgencyAlerts(alerts = [], tenantIds = []) {
  const activeKeys = [];
  for (const alert of alerts) {
    const key = `${alert.clientId || 'platform'}:${alert.type}:${alert.campaignId || alert.adAccountId || 'workspace'}`;
    activeKeys.push(key);
    await upsertAlert({ tenantId: alert.clientId || null, key, severity: alert.severity || 'WARNING', type: alert.type || 'PLATFORM', message: `${alert.clientName ? `${alert.clientName}: ` : ''}${alert.message}`, payload: alert });
  }
  await resolveMissingAlerts(activeKeys, tenantIds);
  return { active: activeKeys.length };
}

module.exports = { logError, upsertAlert, resolveMissingAlerts, listAlerts, acknowledgeAlert, listErrors, recordAgencyAlerts, acquireJobLock, releaseJobLock };
