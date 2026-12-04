/**
 * Homecare Agency Workspaces & Workflows (Muruga Homecare & Sai Mangala Homecare)
 * Ported for ZKMetaAds Marketing Engine with isolated tenant workspaces,
 * no-charge Professional tier treatment, separate service/marketing consent,
 * and candidate verification tracking.
 */

const db = require('../db');
const settings = require('./settings');
const leadsflowCrm = require('./leadsflow-crm');

const HOMECARE_CLIENTS = [
  {
    id: 'muruga-homecare',
    code: 'muruga-homecare',
    slugs: ['muruga-homecare', 'muruga-homecare-service'],
    name: 'Muruga Homecare Service',
    clientType: 'META_ADS_WHATSAPP',
    industry: 'HOMECARE_AGENCY',
    email: 'murugahomecareservice@gmail.com',
    phone: '+91 8925677119',
    website: 'https://murugahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    monthlyBudget: 25000,
    imageDir: '/workspaces/muruga-homecare/images/',
    activeStreams: ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'],
  },
  {
    id: 'sai-mangala-homecare',
    code: 'sai-mangala-homecare',
    slugs: ['sai-mangala-homecare', 'sai-mangala-homecare-service'],
    name: 'Sai Mangala Homecare Service',
    clientType: 'META_ADS_WHATSAPP',
    industry: 'HOMECARE_AGENCY',
    email: 'saimangalahomecare@gmail.com',
    phone: '+91 7358120119',
    website: 'https://saimangalahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    monthlyBudget: 25000,
    imageDir: '/workspaces/sai-mangala-homecare/images/',
    activeStreams: ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'],
  },
];

const HOMECARE_SERVICE_CATEGORIES = {
  HOME_CARE: [
    { id: 'cook', label: 'Cook', schedules: ['morning', 'afternoon', 'evening', 'full_time_8', 'live_in_24'] },
    { id: 'baby_care', label: 'Baby Care', schedules: ['part_time_4', 'part_time_6', 'full_time_8', 'full_time_12', 'live_in_24'] },
    { id: 'maid', label: 'Maid', schedules: ['part_time_2', 'part_time_4', 'full_time_8', 'live_in_24'] },
  ],
  HOME_NURSING: [
    { id: 'elderly_care', label: 'Elderly Care', schedules: ['part_time_6', 'full_time_8', 'full_time_12', 'live_in_24'] },
    { id: 'home_nursing', label: 'Home Nursing', schedules: ['part_time_6', 'full_time_8', 'full_time_12', 'live_in_24'] },
    { id: 'physiotherapy', label: 'Physiotherapy (Part-time only)', partTimeOnly: true, schedules: ['part_time_2', 'part_time_4', 'part_time_6'] },
  ],
};

function resolveHomecareClient(idOrSlug) {
  const clean = String(idOrSlug || '').trim().toLowerCase();
  return HOMECARE_CLIENTS.find(
    (c) => c.id === clean || c.code === clean || c.slugs.includes(clean)
  ) || null;
}

function getHomecareOverview() {
  return {
    clients: HOMECARE_CLIENTS,
    serviceCategories: HOMECARE_SERVICE_CATEGORIES,
    privacyNotice: 'Nursing and physiotherapy intake avoids collecting diagnoses or medical records over public chat; clinical details are handled offline by qualified staff.',
    consentPolicy: 'Service-enquiry permission is required; optional marketing permission defaults to false and is tracked separately.',
  };
}

async function provisionHomecareWorkspaces() {
  const provisioned = [];
  for (const client of HOMECARE_CLIENTS) {
    let status = 'already-created';
    try {
      const existing = await db.query(
        'SELECT id FROM tenants WHERE id = $1 OR code = $1 LIMIT 1',
        [client.id]
      );
      if (!existing.rows || existing.rows.length === 0) {
        await db.query(
          `INSERT INTO tenants (
            id, name, code, contact_person, email, phone, plan, status,
            monthly_budget, client_type, whatsapp_number, brand_company_name,
            custom_domain, meta_status, aisensy_status, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8, $9, $10, $11, $12, 'READY_TO_CONNECT', 'READY_TO_CONNECT', NOW(), NOW())`,
          [
            client.id,
            client.name,
            client.code,
            client.name,
            client.email,
            client.phone,
            client.plan,
            client.monthlyBudget,
            client.clientType,
            client.phone.replace(/\D/g, ''),
            client.name,
            client.website.replace(/^https?:\/\//, ''),
          ]
        );
        status = 'created';
      } else {
        await db.query(
          `UPDATE tenants SET plan = $1, status = 'ACTIVE', updated_at = NOW() WHERE id = $2`,
          [client.plan, client.id]
        ).catch(() => {});
      }
    } catch (_) {
      // Fallback store when running without full SQL migration
      status = 'configured';
    }

    await settings.setValue(`homecare_workspace_${client.id}`, {
      ...client,
      billingExempt: true,
      recurringBilling: false,
      updatedAt: new Date().toISOString(),
    }).catch(() => {});

    provisioned.push({
      id: client.id,
      name: client.name,
      email: client.email,
      phone: client.phone,
      website: client.website,
      plan: client.plan,
      billingExempt: true,
      status,
    });
  }

  return {
    ok: true,
    workspaces: provisioned,
    message: 'Muruga Homecare and Sai Mangala Homecare workspaces are provisioned with Professional (no charge) access.',
  };
}

async function recordHomecareEntry(tenantId, entry) {
  const key = `homecare_leads_${tenantId}`;
  const current = (await settings.getValue(key, [])) || [];
  const next = [entry, ...(Array.isArray(current) ? current : [])].slice(0, 500);
  await settings.setValue(key, next).catch(() => {});
  return entry;
}

async function submitServiceRequest(tenantId, payload = {}) {
  const client = resolveHomecareClient(tenantId);
  const resolvedTenant = client ? client.id : (tenantId || 'muruga-homecare');

  const customerName = String(payload.customerName || payload.name || '').trim();
  const phone = String(payload.phone || '').replace(/\D/g, '');
  const serviceType = String(payload.serviceType || payload.service || '').trim().toLowerCase();
  const schedule = String(payload.schedule || '').trim().toLowerCase();
  const serviceArea = String(payload.serviceArea || payload.area || '').trim();
  const serviceContactConsent = Boolean(payload.serviceContactConsent);
  const marketingConsent = Boolean(payload.marketingConsent); // Always defaults false unless explicitly opted in

  if (!customerName || !phone || !serviceType || !serviceArea) {
    throw Object.assign(new Error('customerName, phone, serviceType, and serviceArea are required.'), { status: 400 });
  }
  if (!serviceContactConsent) {
    throw Object.assign(new Error('Explicit permission to handle this service enquiry (serviceContactConsent) is required.'), { status: 422 });
  }
  if (serviceType === 'physiotherapy' && (schedule.includes('full_time') || schedule.includes('live_in'))) {
    throw Object.assign(new Error('Physiotherapy service is available part-time only (2, 4, or 6 hours).'), { status: 422 });
  }

  const captured = await leadsflowCrm.captureLead({
    tenantId: resolvedTenant,
    name: customerName,
    phone,
    email: payload.email || '',
    source: 'homecare_service_request',
    stream: serviceType.toUpperCase(),
    metadata: {
      category: ['elderly_care', 'home_nursing', 'physiotherapy'].includes(serviceType) ? 'HOME_NURSING' : 'HOME_CARE',
      serviceType,
      schedule: schedule || 'part_time_4',
      serviceArea,
      startDate: payload.startDate || 'immediate',
      mealPreference: payload.mealPreference || null,
      daysPerWeek: payload.daysPerWeek || null,
      serviceContactConsent: true,
      marketingConsent,
    },
  });

  const record = {
    id: captured?.lead?.id || `hc_req_${Date.now()}`,
    kind: 'SERVICE_REQUEST',
    tenantId: resolvedTenant,
    customerName,
    phone,
    serviceType,
    schedule: schedule || 'part_time_4',
    serviceArea,
    startDate: payload.startDate || 'immediate',
    serviceContactConsent: true,
    marketingConsent,
    status: 'NEW_ENQUIRY',
    createdAt: new Date().toISOString(),
  };
  await recordHomecareEntry(resolvedTenant, record);
  return { ok: true, lead: record };
}

async function registerJobSeeker(tenantId, payload = {}) {
  const client = resolveHomecareClient(tenantId);
  const resolvedTenant = client ? client.id : (tenantId || 'muruga-homecare');

  const candidateName = String(payload.candidateName || payload.name || '').trim();
  const phone = String(payload.phone || '').replace(/\D/g, '');
  const jobRole = String(payload.jobRole || payload.role || '').trim().toLowerCase();
  const workArea = String(payload.workArea || '').trim();
  const workType = String(payload.workType || 'full_time').trim().toLowerCase();
  const serviceContactConsent = Boolean(payload.serviceContactConsent);
  const marketingConsent = Boolean(payload.marketingConsent);

  if (!candidateName || !phone || !jobRole || !workArea) {
    throw Object.assign(new Error('candidateName, phone, jobRole, and workArea are required.'), { status: 400 });
  }
  if (!serviceContactConsent) {
    throw Object.assign(new Error('Explicit permission to handle this job application (serviceContactConsent) is required.'), { status: 422 });
  }

  const captured = await leadsflowCrm.captureLead({
    tenantId: resolvedTenant,
    name: candidateName,
    phone,
    source: 'homecare_job_seeker',
    stream: `JOB_${jobRole.toUpperCase()}`,
    metadata: {
      jobRole,
      age: payload.age || null,
      workArea,
      workType,
      experience: payload.experience || '',
      languages: payload.languages || '',
      expectedPay: payload.expectedPay || '',
      joiningDate: payload.joiningDate || '',
      verificationStatus: 'Pending',
      serviceContactConsent: true,
      marketingConsent,
    },
  });

  const record = {
    id: captured?.lead?.id || `hc_cand_${Date.now()}`,
    kind: 'JOB_SEEKER',
    tenantId: resolvedTenant,
    candidateName,
    phone,
    jobRole,
    workArea,
    workType,
    status: 'Registered',
    verificationStatus: 'Pending',
    serviceContactConsent: true,
    marketingConsent,
    createdAt: new Date().toISOString(),
  };
  await recordHomecareEntry(resolvedTenant, record);
  return { ok: true, candidate: record };
}

async function listHomecareLeads(tenantId, { kind } = {}) {
  const client = resolveHomecareClient(tenantId);
  const resolvedTenant = client ? client.id : (tenantId || 'muruga-homecare');
  const key = `homecare_leads_${resolvedTenant}`;
  const items = (await settings.getValue(key, [])) || [];
  const filtered = kind ? items.filter((i) => i.kind === kind) : items;
  return { tenantId: resolvedTenant, count: filtered.length, items: filtered };
}

async function updateCandidateVerification(tenantId, leadId, verificationStatus, note = '') {
  const client = resolveHomecareClient(tenantId);
  const resolvedTenant = client ? client.id : (tenantId || 'muruga-homecare');
  const key = `homecare_leads_${resolvedTenant}`;
  const items = (await settings.getValue(key, [])) || [];
  const target = items.find((i) => String(i.id) === String(leadId));
  if (!target) {
    throw Object.assign(new Error(`Homecare lead "${leadId}" not found in workspace "${resolvedTenant}".`), { status: 404 });
  }
  target.verificationStatus = verificationStatus || 'Verified';
  if (note) target.verificationNote = note;
  target.updatedAt = new Date().toISOString();
  await settings.setValue(key, items);
  return { ok: true, lead: target };
}

module.exports = {
  HOMECARE_CLIENTS,
  HOMECARE_SERVICE_CATEGORIES,
  resolveHomecareClient,
  getHomecareOverview,
  provisionHomecareWorkspaces,
  submitServiceRequest,
  registerJobSeeker,
  listHomecareLeads,
  updateCandidateVerification,
};
