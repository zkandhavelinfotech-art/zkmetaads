// Multi-Tenant Academy Service (v0.6.0 Relational Store)
// Manages tenant workspaces, per-tenant credentials, and subscription status in the database.
const db = require('../db');
const config = require('../config');

async function listTenants() {
  const tenantsRes = await db.query('SELECT * FROM tenants ORDER BY created_at ASC');
  const tenants = tenantsRes.rows || [];

  for (const t of tenants) {
    try {
      const leadCountRes = await db.query('SELECT COUNT(*) as count FROM leads WHERE tenant_id = $1', [t.id]);
      const msgCountRes = await db.query("SELECT COUNT(*) as count FROM scheduled_messages WHERE tenant_id = $1 AND status = 'SENT'", [t.id]);
      t.leadCount = Number(leadCountRes.rows[0]?.count || 0);
      t.messagesSent = Number(msgCountRes.rows[0]?.count || 0);
    } catch (e) {
      t.leadCount = 0;
      t.messagesSent = 0;
    }
  }

  return tenants;
}

async function getTenant(idOrCode) {
  const res = await db.query(
    'SELECT * FROM tenants WHERE id = $1 OR code = $1 LIMIT 1',
    [idOrCode]
  );
  return res.rows && res.rows[0] ? res.rows[0] : null;
}

async function createTenant(payload) {
  const code = (payload.code || payload.name.toLowerCase().replace(/[^a-z0-9]/g, '')).substring(0, 20);
  const id = payload.id || code;

  const existing = await getTenant(id);
  if (existing) {
    throw Object.assign(new Error(`Tenant with code "${code}" already exists`), { status: 409 });
  }

  await db.query(`
    INSERT INTO tenants (
      id, name, code, contact_person, email, phone, plan, status, monthly_budget,
      aisensy_status, meta_status, whatsapp_number, aisensy_api_key, aisensy_project_id,
      aisensy_project_api_key, meta_access_token, meta_ad_account_id, meta_page_id,
      zoom_secret_token, zoom_meeting_url, upi_id, upi_payee_name, razorpay_secret,
      auto_segment_webinar, created_at, updated_at
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9,
      $10, $11, $12, $13, $14,
      $15, $16, $17, $18,
      $19, $20, $21, $22, $23,
      $24, NOW(), NOW()
    )
  `, [
    id,
    payload.name || 'New Academy',
    code,
    payload.contactPerson || 'Account Owner',
    payload.email || '',
    payload.phone || '',
    payload.plan || 'Growth Pro',
    payload.status || 'ACTIVE',
    Number(payload.monthlyBudget || 15000),
    payload.aisensyApiKey ? 'CONNECTED_LIVE' : 'PENDING_CONFIG',
    payload.metaAccessToken ? 'CONNECTED_LIVE' : 'READY_TO_CONNECT',
    payload.whatsappNumber || '',
    payload.aisensyApiKey || null,
    payload.aisensyProjectId || null,
    payload.aisensyProjectApiKey || null,
    payload.metaAccessToken || null,
    payload.metaAdAccountId || null,
    payload.metaPageId || null,
    payload.zoomSecretToken || null,
    payload.zoomMeetingUrl || process.env.ZOOM_DEFAULT_MEETING_URL || '',
    payload.upiId || 'recruitmenttrainingacademy@icici',
    payload.upiPayeeName || payload.name || 'Academy',
    payload.razorpaySecret || null,
    payload.autoSegmentWebinar !== false
  ]);

  return getTenant(id);
}

async function updateTenant(id, updates) {
  const existing = await getTenant(id);
  if (!existing) throw Object.assign(new Error('Tenant not found'), { status: 404 });

  const allowedFields = [
    'name', 'contact_person', 'email', 'phone', 'plan', 'status', 'monthly_budget',
    'aisensy_status', 'meta_status', 'whatsapp_number', 'aisensy_api_key', 'aisensy_project_id',
    'aisensy_project_api_key', 'meta_access_token', 'meta_ad_account_id', 'meta_page_id',
    'zoom_secret_token', 'zoom_meeting_url', 'upi_id', 'upi_payee_name', 'razorpay_secret',
    'auto_segment_webinar'
  ];

  const sets = [];
  const params = [];
  for (const [key, val] of Object.entries(updates)) {
    // Convert camelCase to snake_case
    const snake = key.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`);
    if (allowedFields.includes(snake)) {
      params.push(val);
      sets.push(`${snake} = $${params.length}`);
    }
  }

  if (sets.length > 0) {
    params.push(id);
    await db.query(`UPDATE tenants SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${params.length}`, params);
  }

  return getTenant(id);
}

// Retrieves tenant-specific credentials, falling back to global environment variables
async function getTenantCredentials(tenantId = 'rta') {
  const tenant = await getTenant(tenantId);
  return {
    aisensy: {
      apiKey: tenant?.aisensy_api_key || process.env.AISENSY_API_KEY || '',
      projectId: tenant?.aisensy_project_id || process.env.AISENSY_PROJECT_ID || '',
      projectApiKey: tenant?.aisensy_project_api_key || process.env.AISENSY_PROJECT_API_KEY || '',
      whatsappNumber: tenant?.whatsapp_number || config.WHATSAPP_NUMBER || process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535',
    },
    meta: {
      accessToken: tenant?.meta_access_token || process.env.META_ACCESS_TOKEN || '',
      adAccountId: tenant?.meta_ad_account_id || process.env.META_AD_ACCOUNT_ID || '',
      pageId: tenant?.meta_page_id || process.env.META_PAGE_ID || '',
    },
    zoom: {
      secretToken: tenant?.zoom_secret_token || process.env.ZOOM_WEBHOOK_SECRET_TOKEN || '',
      meetingUrl: tenant?.zoom_meeting_url || process.env.ZOOM_DEFAULT_MEETING_URL || 'https://us02web.zoom.us/j/89441202818',
      autoSegment: tenant?.auto_segment_webinar !== false,
    },
    payments: {
      upiId: tenant?.upi_id || process.env.UPI_ID || 'recruitmenttrainingacademy@icici',
      payeeName: tenant?.upi_payee_name || process.env.UPI_PAYEE_NAME || 'Recruitment Training Academy',
      razorpaySecret: tenant?.razorpay_secret || process.env.RAZORPAY_WEBHOOK_SECRET || '',
    }
  };
}

module.exports = {
  listTenants,
  getTenant,
  createTenant,
  updateTenant,
  getTenantCredentials,
};
