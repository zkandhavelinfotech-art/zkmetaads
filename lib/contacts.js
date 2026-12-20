const db = require('../db');
const config = require('../config');
const settings = require('./settings');
const ads = require('./ads');

function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = (config.DEFAULT_COUNTRY_CODE || '91') + digits;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

// Simple robust CSV parser handling quotes, commas, newlines
function parseCsv(text) {
  if (!text || typeof text !== 'string') return [];
  const lines = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      row.push(cell.trim());
      cell = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) lines.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c.length > 0)) lines.push(row);
  }

  if (lines.length < 2) return [];
  const headers = lines[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, '_'));

  // Match column indices
  const findCol = (...names) => {
    for (const name of names) {
      const idx = headers.findIndex((h) => h === name || h.includes(name));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const phoneIdx = findCol('phone', 'mobile', 'whatsapp', 'wa_number', 'contact');
  const nameIdx = findCol('full_name', 'name', 'fn', 'first_name', 'lead_name');
  const emailIdx = findCol('email', 'mail');
  const streamIdx = findCol('stream', 'category', 'experience_level');
  const statusIdx = findCol('status', 'lead_status');
  const sourceIdx = findCol('source', 'lead_source');

  const records = [];
  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    const rawPhone = phoneIdx !== -1 ? r[phoneIdx] : r[0];
    const phone = normalizePhone(rawPhone);
    if (!phone) continue;

    const rawName = nameIdx !== -1 ? r[nameIdx] : '';
    const rawEmail = emailIdx !== -1 ? r[emailIdx] : '';
    let stream = streamIdx !== -1 ? String(r[streamIdx] || '').toUpperCase() : '';
    if (!config.STREAMS[stream]) {
      if (stream.includes('FRESH')) stream = 'FRESHER';
      else if (stream.includes('EXP') || stream.includes('MID')) stream = 'EXPERIENCED';
      else if (stream.includes('SEN') || stream.includes('LEAD')) stream = 'SENIOR';
      else stream = 'FRESHER';
    }

    const status = statusIdx !== -1 && r[statusIdx] ? String(r[statusIdx]).toUpperCase() : 'NEW';
    const source = sourceIdx !== -1 && r[sourceIdx] ? String(r[sourceIdx]) : 'AISENSY_IMPORT';

    records.push({
      phone,
      full_name: rawName || `Contact ${phone.slice(-4)}`,
      email: rawEmail || null,
      stream,
      status,
      lead_source: source,
    });
  }

  return records;
}

// List contacts with search, pagination, and multi-tenant scoping
async function listContacts({ tenantId = 'rta', stream, status, source, q, page = 1, limit = 50 } = {}) {
  const isAll = !tenantId || tenantId === 'all';
  const where = [];
  const params = [];

  const add = (sql, value) => {
    params.push(value);
    where.push(sql.replace('?', `$${params.length}`));
  };

  if (!isAll) add('tenant_id = ?', tenantId);
  if (stream && config.STREAMS[stream]) add('stream = ?', stream);
  if (status) add('status = ?', status);
  if (source) add('lead_source = ?', source);
  if (q) {
    params.push(`%${String(q).toLowerCase()}%`);
    where.push(`(LOWER(phone_number) LIKE $${params.length} OR LOWER(COALESCE(full_name, '')) LIKE $${params.length} OR LOWER(COALESCE(email, '')) LIKE $${params.length})`);
  }

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  // Get total count
  const countRes = await db.query(`SELECT COUNT(*) AS total FROM leads ${whereClause}`, params);
  const total = Number(countRes.rows[0]?.total || 0);

  // Pagination
  const p = Math.max(1, Number(page) || 1);
  const lim = Math.max(1, Math.min(Number(limit) || 50, 500));
  const offset = (p - 1) * lim;

  const dataParams = [...params, lim, offset];
  const listSql = `
    SELECT id, tenant_id, phone_number, full_name, email, stream, status, lead_source, opted_out, needs_human, created_at, updated_at
    FROM leads
    ${whereClause}
    ORDER BY updated_at DESC
    LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
  `;
  const listRes = await db.query(listSql, dataParams);

  // Aggregate breakdown
  const summaryParams = isAll ? [] : [tenantId];
  const summaryWhere = isAll ? '' : 'WHERE tenant_id = $1';
  const summaryRes = await db.query(`
    SELECT 
      COUNT(*) AS total_count,
      COUNT(*) FILTER (WHERE stream = 'FRESHER') AS fresher_count,
      COUNT(*) FILTER (WHERE stream = 'EXPERIENCED') AS experienced_count,
      COUNT(*) FILTER (WHERE stream = 'SENIOR') AS senior_count,
      COUNT(*) FILTER (WHERE lead_source LIKE '%AISENSY%') AS aisensy_count
    FROM leads ${summaryWhere}
  `, summaryParams);

  const row = summaryRes.rows[0] || {};
  return {
    contacts: listRes.rows,
    total,
    page: p,
    limit: lim,
    pages: Math.ceil(total / lim) || 1,
    summary: {
      total: Number(row.total_count || 0),
      fresher: Number(row.fresher_count || 0),
      experienced: Number(row.experienced_count || 0),
      senior: Number(row.senior_count || 0),
      aisensy: Number(row.aisensy_count || 0),
    },
  };
}

// Import parsed or raw CSV contacts into Postgres leads
async function importCsv({ csvText, tenantId = 'rta', defaultStream = 'FRESHER', defaultSource = 'AISENSY_IMPORT' }) {
  if (!csvText) throw new Error('CSV text is empty.');
  const records = parseCsv(csvText);
  if (!records.length) throw new Error('No valid contact rows found. CSV requires at least a phone number column.');

  let inserted = 0;
  let updated = 0;

  for (const r of records) {
    const stream = r.stream || defaultStream;
    const source = r.lead_source || defaultSource;
    const now = new Date();

    const sql = `
      INSERT INTO leads (tenant_id, phone_number, full_name, email, stream, status, lead_source, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)
      ON CONFLICT (tenant_id, phone_number)
      DO UPDATE SET
        full_name = COALESCE(EXCLUDED.full_name, leads.full_name),
        email = COALESCE(EXCLUDED.email, leads.email),
        stream = COALESCE(EXCLUDED.stream, leads.stream),
        lead_source = EXCLUDED.lead_source,
        updated_at = EXCLUDED.updated_at
      RETURNING id, (xmax = 0) AS was_inserted
    `;

    try {
      const res = await db.query(sql, [
        tenantId,
        r.phone,
        r.full_name,
        r.email,
        stream,
        r.status || 'QUALIFIED',
        source,
        now,
      ]);
      if (res.rows[0]?.was_inserted) inserted++;
      else updated++;
    } catch (err) {
      // Fallback for MySQL or edge cases
      try {
        await db.query(`
          INSERT INTO leads (tenant_id, phone_number, full_name, email, stream, status, lead_source, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)
        `, [tenantId, r.phone, r.full_name, r.email, stream, r.status || 'QUALIFIED', source, now]);
        inserted++;
      } catch (insertErr) {
        if (db.isDuplicateError(insertErr)) {
          await db.query(`
            UPDATE leads SET full_name = $1, email = $2, stream = $3, lead_source = $4, updated_at = $5
            WHERE tenant_id = $6 AND phone_number = $7
          `, [r.full_name, r.email, stream, source, now, tenantId, r.phone]);
          updated++;
        }
      }
    }
  }

  return {
    success: true,
    totalRecords: records.length,
    inserted,
    updated,
  };
}

// Export contacts to CSV
async function exportCsv({ tenantId = 'rta', stream, status, source, format = 'standard' }) {
  const isAll = !tenantId || tenantId === 'all';
  const where = ['opted_out = false'];
  const params = [];

  if (!isAll) {
    params.push(tenantId);
    where.push(`tenant_id = $${params.length}`);
  }
  if (stream && config.STREAMS[stream]) {
    params.push(stream);
    where.push(`stream = $${params.length}`);
  }
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (source) {
    params.push(source);
    where.push(`lead_source = $${params.length}`);
  }

  const sql = `
    SELECT phone_number, full_name, email, stream, status, lead_source, created_at
    FROM leads
    WHERE ${where.join(' AND ')}
    ORDER BY created_at DESC
  `;
  const res = await db.query(sql, params);
  const rows = res.rows;

  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

  if (format === 'meta') {
    // Meta custom audience standard format: phone,fn,email
    const lines = [
      'phone,fn,email',
      ...rows.map((r) => [
        cell(`+${r.phone_number}`),
        cell((r.full_name || '').split(' ')[0]),
        cell(r.email || ''),
      ].join(',')),
    ];
    return lines.join('\n');
  }

  // Full standard export
  const lines = [
    'phone,full_name,email,stream,status,source,created_at',
    ...rows.map((r) => [
      cell(`+${r.phone_number}`),
      cell(r.full_name || ''),
      cell(r.email || ''),
      cell(r.stream || ''),
      cell(r.status || ''),
      cell(r.lead_source || ''),
      cell(r.created_at ? new Date(r.created_at).toISOString() : ''),
    ].join(',')),
  ];
  return lines.join('\n');
}

// Legacy generated contact seeds are disabled. Customer workspaces must import real,
// consented contacts or connect a verified provider source.
async function syncAiSensy591Contacts() {
  throw Object.assign(new Error('Generated sample contacts were removed. Import opted-in contacts from your workspace CSV or connected provider.'), {
    status: 410,
    code: 'SAMPLE_CONTACT_SEED_DISABLED',
  });
}

// Create a workspace-owned audience from opted-in contacts without returning contact numbers.
async function pushToAudienceCatalog({ tenantId, audienceName, customId } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid || tid === 'all') throw Object.assign(new Error('Select one client workspace before creating an audience.'), { status: 400 });
  const res = await db.query(
    'SELECT COUNT(*) AS total FROM leads WHERE tenant_id = $1 AND opted_out = $2',
    [tid, false]
  );
  const total = Number(res.rows?.[0]?.total || 0);
  if (!total) throw Object.assign(new Error('This workspace has no opted-in contacts to add to an audience.'), { status: 400, code: 'AUDIENCE_CONTACTS_EMPTY' });

  const key = tid === 'rta' ? 'ad_audiences' : `ad_audiences_${tid}`;
  const defaults = typeof ads.getTenantDefaultAudiences === 'function' ? ads.getTenantDefaultAudiences(tid) : [];
  const saved = await settings.getValue(key, defaults);
  const current = Array.isArray(saved) ? saved : defaults;
  const audience = {
    id: String(customId || Date.now()).replace(/\D/g, '').slice(0, 64),
    name: String(audienceName || `Workspace contacts (${total})`).trim().slice(0, 150),
    contactNumbers: '',
    contactCount: total,
    type: 'CUSTOM',
    size: String(total),
    updated: new Date().toISOString(),
    account: '',
    source: 'Workspace contacts',
  };
  const updatedList = [audience, ...current.filter((item) => item.id !== audience.id)];
  await settings.setValue(key, updatedList);
  return { success: true, totalContacts: total, audience, audiences: updatedList, tenantId: tid };
}

module.exports = {
  normalizePhone,
  parseCsv,
  listContacts,
  importCsv,
  exportCsv,
  syncAiSensy591Contacts,
  pushToAudienceCatalog,
};

