const crypto = require('crypto');
const db = require('../db');

async function list({ tenantId = null, status = null, limit = 100 } = {}) {
  const values = [];
  const where = [];
  if (tenantId) { values.push(tenantId); where.push(`r.tenant_id=$${values.length}`); }
  if (status) { values.push(String(status).toUpperCase()); where.push(`r.status=$${values.length}`); }
  values.push(Math.min(250, Math.max(1, Number(limit) || 100)));
  const result = await db.query(`SELECT r.*, t.name AS tenant_name
    FROM support_requests r LEFT JOIN tenants t ON t.id=r.tenant_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY CASE r.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 ELSE 2 END, r.created_at DESC LIMIT $${values.length}`, values);
  return result.rows || [];
}

async function create({ tenantId, requesterId, requesterEmail, subject, message, priority = 'NORMAL' } = {}) {
  const title = String(subject || '').trim();
  const body = String(message || '').trim();
  if (!tenantId || title.length < 4 || title.length > 200 || body.length < 10 || body.length > 10000) {
    throw Object.assign(new Error('Enter a subject (4–200 characters) and a message (10–10,000 characters).'), { status: 400 });
  }
  const severity = String(priority).toUpperCase();
  if (!['LOW', 'NORMAL', 'HIGH', 'URGENT'].includes(severity)) throw Object.assign(new Error('Select a valid support priority.'), { status: 400 });
  const id = crypto.randomUUID();
  await db.query(`INSERT INTO support_requests (id, tenant_id, requester_id, requester_email, subject, message, priority, status, created_at, updated_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,'OPEN',NOW(),NOW())`, [id, tenantId, requesterId || null, requesterEmail || null, title, body, severity]);
  const created = await db.query('SELECT r.*, t.name AS tenant_name FROM support_requests r LEFT JOIN tenants t ON t.id=r.tenant_id WHERE r.id=$1 LIMIT 1', [id]);
  return created.rows?.[0] || null;
}

async function update(id, input = {}) {
  const status = String(input.status || '').toUpperCase();
  if (!['OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED'].includes(status)) {
    throw Object.assign(new Error('Select a valid support request status.'), { status: 400 });
  }
  const result = await db.query(`UPDATE support_requests SET status=$1, assigned_to=$2, resolution_note=$3, updated_at=NOW() WHERE id=$4`, [status, input.assignedTo ? String(input.assignedTo).slice(0, 100) : null, input.resolutionNote ? String(input.resolutionNote).slice(0, 4000) : null, id]);
  if (!result.rowCount) throw Object.assign(new Error('Support request not found.'), { status: 404 });
  return (await list({ limit: 250 })).find(row => row.id === id) || null;
}

module.exports = { list, create, update };
