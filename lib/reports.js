// Lead tracking & reporting queries for the admin dashboard (v0.6.0 Multi-Tenant Scoped).
const db = require('../db');
const config = require('../config');

const num = (v) => Number(v || 0);

async function summary(tenantId = 'rta') {
  const isAll = !tenantId || tenantId === 'all';
  const tenantWhere = isAll ? '' : 'WHERE tenant_id = $1';
  const tenantParams = isAll ? [] : [tenantId];

  const statusRows = await db.query(
    `SELECT stream, status, COUNT(*) AS n FROM leads ${tenantWhere} GROUP BY stream, status`,
    tenantParams
  );
  const byStream = {};
  for (const code of [...config.STREAM_ORDER, 'UNROUTED']) byStream[code] = { total: 0, statuses: {} };
  const totals = { leads: 0, statuses: {} };
  for (const row of statusRows.rows) {
    const key = row.stream || 'UNROUTED';
    byStream[key] = byStream[key] || { total: 0, statuses: {} };
    byStream[key].total += num(row.n);
    byStream[key].statuses[row.status] = num(row.n);
    totals.leads += num(row.n);
    totals.statuses[row.status] = (totals.statuses[row.status] || 0) + num(row.n);
  }

  const regRows = await db.query(
    `SELECT s.stream, r.attendance_status, COUNT(*) AS n FROM webinar_registrations r
     JOIN webinar_sessions s ON s.id = r.session_id
     ${isAll ? '' : 'WHERE r.tenant_id = $1'}
     GROUP BY s.stream, r.attendance_status`,
    tenantParams
  );
  for (const row of regRows.rows) {
    const s = byStream[row.stream];
    if (s) s[`registrations_${row.attendance_status.toLowerCase()}`] = num(row.n);
  }

  const enrolled = await db.query(
    `SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS revenue FROM enrollments ${tenantWhere}`,
    tenantParams
  );
  const messages = await db.query(
    `SELECT status, COUNT(*) AS n FROM scheduled_messages ${tenantWhere} GROUP BY status`,
    tenantParams
  );
  const handoffs = await db.query(
    `SELECT COUNT(*) AS n FROM leads WHERE ${isAll ? 'needs_human = $1' : 'tenant_id = $1 AND needs_human = $2'}`,
    isAll ? [true] : [tenantId, true]
  );
  const registrations = await db.query(
    `SELECT COUNT(DISTINCT lead_id) AS n FROM webinar_registrations ${tenantWhere}`,
    tenantParams
  );
  const attended = await db.query(
    `SELECT COUNT(DISTINCT lead_id) AS n FROM webinar_registrations WHERE ${isAll ? "attendance_status = 'ATTENDED'" : "tenant_id = $1 AND attendance_status = 'ATTENDED'"}`,
    tenantParams
  );

  return {
    totals: {
      ...totals,
      registeredLeads: num(registrations.rows[0]?.n),
      attendedLeads: num(attended.rows[0]?.n),
      enrollments: num(enrolled.rows[0]?.n),
      revenue: num(enrolled.rows[0]?.revenue),
      pendingHandoffs: num(handoffs.rows[0]?.n),
    },
    byStream,
    messages: Object.fromEntries(messages.rows.map((r) => [r.status, num(r.n)])),
  };
}

async function sessions({ tenantId = 'rta', limit = 30 } = {}) {
  const isAll = !tenantId || tenantId === 'all';
  const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  const params = isAll ? [cutoff] : [tenantId, cutoff];
  const tenantClause = isAll ? '' : 's.tenant_id = $1 AND ';
  const cutoffParamIdx = isAll ? '$1' : '$2';

  const res = await db.query(
    `SELECT s.*,
       (SELECT COUNT(*) FROM webinar_registrations r WHERE r.session_id = s.id) AS registered,
       (SELECT COUNT(*) FROM webinar_registrations r WHERE r.session_id = s.id AND r.attendance_status = 'ATTENDED') AS attended
     FROM webinar_sessions s
     WHERE ${tenantClause}s.scheduled_at > ${cutoffParamIdx}
     ORDER BY s.scheduled_at DESC LIMIT ${Number(limit)}`,
    params
  );
  return res.rows.map((r) => ({ ...r, registered: num(r.registered), attended: num(r.attended) }));
}

async function leads({ tenantId = 'rta', stream, status, q, handoff, limit = 100 } = {}) {
  const isAll = !tenantId || tenantId === 'all';
  const where = [];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };

  if (!isAll) add('tenant_id = ?', tenantId);
  if (stream) add('stream = ?', stream);
  if (status) add('status = ?', status);
  if (handoff) add('needs_human = ?', true);
  if (q) {
    params.push(`%${String(q).toLowerCase()}%`);
    where.push(`(LOWER(phone_number) LIKE $${params.length} OR LOWER(COALESCE(full_name, '')) LIKE $${params.length})`);
  }
  const res = await db.query(
    `SELECT * FROM leads ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY updated_at DESC LIMIT ${Math.min(Number(limit) || 100, 500)}`,
    params
  );
  return res.rows;
}

async function leadDetail(id, tenantId = null) {
  const params = [id];
  let leadSql = 'SELECT * FROM leads WHERE id = $1';
  if (tenantId && tenantId !== 'all') {
    leadSql += ' AND tenant_id = $2';
    params.push(tenantId);
  }
  const lead = (await db.query(leadSql, params)).rows[0];
  if (!lead) return null;
  const [tags, registrations, messages, events, enrollments, lmsHistory] = await Promise.all([
    db.query('SELECT tag FROM lead_tags WHERE lead_id = $1 ORDER BY created_at', [id]),
    db.query(
      `SELECT r.*, s.stream, s.scheduled_at, s.status AS session_status FROM webinar_registrations r
       JOIN webinar_sessions s ON s.id = r.session_id WHERE r.lead_id = $1 ORDER BY s.scheduled_at DESC`,
      [id]
    ),
    db.query('SELECT * FROM scheduled_messages WHERE lead_id = $1 ORDER BY scheduled_for DESC LIMIT 100', [id]),
    db.query('SELECT * FROM lead_events WHERE lead_id = $1 ORDER BY created_at DESC, id DESC LIMIT 100', [id]),
    db.query('SELECT * FROM enrollments WHERE lead_id = $1 ORDER BY enrolled_at DESC', [id]),
    db.query('SELECT * FROM lms_progress_events WHERE lead_id = $1 ORDER BY created_at DESC LIMIT 50', [id]).catch(() => ({ rows: [] })),
  ]);
  return {
    lead,
    tags: tags.rows.map((t) => t.tag),
    registrations: registrations.rows,
    messages: messages.rows,
    events: events.rows,
    enrollments: enrollments.rows,
    lmsHistory: lmsHistory.rows,
  };
}

async function messages({ tenantId = 'rta', status, limit = 100 } = {}) {
  const isAll = !tenantId || tenantId === 'all';
  const where = [];
  const params = [];
  if (!isAll) {
    params.push(tenantId);
    where.push(`m.tenant_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`m.status = $${params.length}`);
  }
  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const res = await db.query(
    `SELECT m.*, l.phone_number, l.full_name FROM scheduled_messages m JOIN leads l ON l.id = m.lead_id
     ${whereClause} ORDER BY m.scheduled_for DESC LIMIT ${Math.min(Number(limit) || 100, 500)}`,
    params
  );
  return res.rows;
}

module.exports = { summary, sessions, leads, leadDetail, messages };
