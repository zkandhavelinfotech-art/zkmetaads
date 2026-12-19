// ZKMetaAds v1.4.0 ZKLeadsFlow CRM & Deterministic Lead Qualification Engine (No AI)
// Pure rule-based, deterministic lead validation, 100-point scoring, sales rep round-robin routing, and closed-loop Meta CAPI feedback.

const db = require('../db');
const capi = require('./capi');
const crypto = require('crypto');

// Team assignment is intentionally unassigned until workspace-specific team
// membership is wired into the CRM routing policy.
const SALES_REPRESENTATIVES = [];

// Pipeline Stages Definition
const PIPELINE_STAGES = [
  { code: 'NEW', label: 'New Lead Captured', order: 1 },
  { code: 'CONTACTED', label: 'Outreach Initiated', order: 2 },
  { code: 'QUALIFIED', label: 'Qualified Prospect', order: 3 },
  { code: 'MEETING_BOOKED', label: 'Consultation / Demo Booked', order: 4 },
  { code: 'PROPOSAL_SENT', label: 'Proposal / Offer Sent', order: 5 },
  { code: 'WON', label: 'Closed / Customer Won', order: 6 },
  { code: 'LOST', label: 'Closed / Disqualified', order: 7 }
];

// Deterministic 100-Point Rule-Based Scoring Algorithm (NO AI DEPENDENCY)
function calculateDeterministicScore(data = {}) {
  let budgetScore = 0;
  let requirementScore = 0;
  let intentScore = 0;
  let timelineScore = 0;
  let locationScore = 0;

  // 1. Budget Factor (Max 25 pts)
  const budget = Number(data.budgetDeclaredInr || 0);
  if (budget >= 30000) {
    budgetScore = 25;
  } else if (budget >= 15000) {
    budgetScore = 20;
  } else if (budget >= 5000) {
    budgetScore = 15;
  } else if (budget > 0) {
    budgetScore = 10;
  } else {
    budgetScore = 5; // Unspecified budget
  }

  // 2. Requirement Clarity Factor (Max 25 pts)
  const reqText = String(data.rawRequirements || data.requirements || '').toLowerCase();
  if (reqText.length > 50 || reqText.includes('bulk') || reqText.includes('certification') || reqText.includes('consultation')) {
    requirementScore = 25;
  } else if (reqText.length > 20 || reqText.includes('course') || reqText.includes('oil') || reqText.includes('pack')) {
    requirementScore = 18;
  } else if (reqText.length > 5) {
    requirementScore = 10;
  } else {
    requirementScore = 5;
  }

  // 3. Purchase Intention Factor (Max 20 pts)
  const source = String(data.source || '').toUpperCase();
  if (source.includes('INSTANT_FORM') || source.includes('QUOTE_REQUEST')) {
    intentScore = 20;
  } else if (source.includes('WHATSAPP') || source.includes('DIRECT')) {
    intentScore = 16;
  } else if (source.includes('WEBSITE_FORM')) {
    intentScore = 14;
  } else {
    intentScore = 10;
  }

  // 4. Purchase Timeline Factor (Max 15 pts)
  const timeline = String(data.timeline || '1_TO_3_WEEKS').toUpperCase();
  if (timeline.includes('IMMEDIATE') || timeline.includes('NOW') || timeline.includes('7_DAYS')) {
    timelineScore = 15;
  } else if (timeline.includes('1_TO_3_WEEKS') || timeline.includes('MONTH')) {
    timelineScore = 10;
  } else {
    timelineScore = 5;
  }

  // 5. Location / Serviceability Factor (Max 15 pts)
  const loc = String(data.location || '').toLowerCase();
  const primeCities = ['chennai', 'bengaluru', 'mumbai', 'delhi', 'pune', 'hyderabad', '600', '560', '400', '110'];
  if (primeCities.some(c => loc.includes(c))) {
    locationScore = 15;
  } else if (loc.length > 3) {
    locationScore = 10;
  } else {
    locationScore = 5;
  }

  const totalScore = budgetScore + requirementScore + intentScore + timelineScore + locationScore;

  let category = 'LOW';
  let capiEvent = null;
  if (totalScore >= 80) {
    category = 'HOT';
    capiEvent = 'LeadQualified_HighIntent';
  } else if (totalScore >= 60) {
    category = 'WARM';
    capiEvent = 'LeadQualified_Standard';
  } else if (totalScore >= 40) {
    category = 'NURTURE';
    capiEvent = 'Lead_Nurture';
  } else {
    category = 'LOW';
    capiEvent = null;
  }

  return {
    totalScore,
    category,
    factors: {
      budget: { score: budgetScore, max: 25 },
      requirement: { score: requirementScore, max: 25 },
      intent: { score: intentScore, max: 20 },
      timeline: { score: timelineScore, max: 15 },
      location: { score: locationScore, max: 15 }
    },
    capiEvent
  };
}

// Deterministic Round-Robin Sales Rep Assignment
function assignNextSalesRep() {
  return { id: null, name: 'Unassigned' };
}

// Lead Validation
function validateLeadInput(payload = {}) {
  const errors = [];

  const name = String(payload.fullName || payload.name || '').trim();
  if (!name || name.length < 2) {
    errors.push('Full name is required and must be at least 2 characters.');
  }

  const phone = String(payload.phone || payload.phone_number || '').replace(/[^0-9+]/g, '');
  if (!phone || phone.length < 10) {
    errors.push('Valid contact phone number is required (at least 10 digits).');
  }

  const email = String(payload.email || '').trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email && !emailRegex.test(email)) {
    errors.push('Email format is invalid.');
  }

  return {
    valid: errors.length === 0,
    errors,
    cleanName: name,
    cleanPhone: phone.startsWith('+') ? phone : (phone.length === 10 ? `+91${phone}` : `+${phone}`),
    cleanEmail: email
  };
}

// 1. Capture & Validate Lead (Webhook / Form intake)
async function captureLead(payload = {}) {
  const tenantId = String(payload.tenantId || '').trim().toLowerCase();
  if (!tenantId) throw Object.assign(new Error('An authenticated workspace is required to capture a lead.'), { status: 400, code: 'TENANT_REQUIRED' });
  const validation = validateLeadInput(payload);
  if (!validation.valid) {
    throw new Error(`Lead Validation Failed: ${validation.errors.join(' ')}`);
  }

  // Deduplication is performed against durable tenant-scoped storage.
  const existing = await db.query('SELECT payload_json FROM leadsflow_records WHERE tenant_id=$1 AND phone=$2 LIMIT 1', [tenantId, validation.cleanPhone]);
  if (existing.rows?.[0]) {
    const duplicate = JSON.parse(existing.rows[0].payload_json);
    duplicate.updatedAt = new Date().toISOString();
    duplicate.notes = [...(duplicate.notes || []), `Duplicate inquiry received from ${payload.source || 'WEB'}. Updated existing lead record.`];
    if (payload.leadgenId) {
      duplicate.attributionTouches = Array.isArray(duplicate.attributionTouches) ? duplicate.attributionTouches : [];
      if (!duplicate.attributionTouches.some(touch => String(touch.leadgenId) === String(payload.leadgenId))) {
        duplicate.attributionTouches.push({ source: payload.source || 'META_INSTANT_FORM', leadgenId: String(payload.leadgenId), campaignId: payload.campaignId || null, adSetId: payload.adSetId || null, adId: payload.adId || null, adAccountId: payload.adAccountId || null, receivedAt: new Date().toISOString() });
      }
    }
    for (const key of ['campaignId', 'campaignName', 'adSetId', 'adSetName', 'adId', 'adName', 'adAccountId', 'leadgenId', 'formId']) {
      if (!duplicate[key] && payload[key]) duplicate[key] = payload[key];
    }
    if (duplicate.attributionStatus !== 'ATTRIBUTED' && payload.attributionStatus === 'ATTRIBUTED') duplicate.attributionStatus = 'ATTRIBUTED';
    if (payload.consentGiven === true) {
      duplicate.consentGiven = true;
      duplicate.consentSource = payload.consentSource || duplicate.consentSource || null;
      duplicate.consentAt = payload.consentAt || duplicate.consentAt || new Date().toISOString();
    }
    await db.query('UPDATE leadsflow_records SET payload_json=$1,updated_at=NOW() WHERE tenant_id=$2 AND phone=$3', [JSON.stringify(duplicate), tenantId, validation.cleanPhone]);
    return { isDuplicate: true, lead: duplicate, source: 'DATABASE' };
  }

  // Run deterministic scoring
  const scoring = calculateDeterministicScore(payload);

  // Assign Sales Rep
  const assignedRep = assignNextSalesRep();

  const id = `lead_zk_${crypto.randomUUID()}`;
  const newLead = {
    id,
    tenantId,
    fullName: validation.cleanName,
    email: validation.cleanEmail,
    phone: validation.cleanPhone,
    company: payload.company || '',
    source: payload.source || 'META_INSTANT_FORM',
    campaignId: payload.campaignId || null,
    campaignName: payload.campaignName || null,
    adSetId: payload.adSetId || null,
    adSetName: payload.adSetName || null,
    adId: payload.adId || null,
    adName: payload.adName || null,
    adAccountId: payload.adAccountId || null,
    leadgenId: payload.leadgenId || null,
    formId: payload.formId || null,
    attributionStatus: payload.attributionStatus || (payload.campaignId ? 'ATTRIBUTED' : 'UNATTRIBUTED'),
    attributionModel: 'FIRST_TOUCH',
    attributionTouches: payload.leadgenId ? [{ source: payload.source || 'META_INSTANT_FORM', leadgenId: String(payload.leadgenId), campaignId: payload.campaignId || null, adSetId: payload.adSetId || null, adId: payload.adId || null, adAccountId: payload.adAccountId || null, receivedAt: new Date().toISOString() }] : [],
    consentGiven: payload.consentGiven === true,
    consentSource: payload.consentSource || null,
    consentAt: payload.consentGiven === true ? (payload.consentAt || new Date().toISOString()) : null,
    wonRevenue: null,
    rawRequirements: payload.rawRequirements || payload.requirements || 'General Inquiry',
    budgetDeclaredInr: Number(payload.budgetDeclaredInr || 0),
    timeline: payload.timeline || '1_TO_3_WEEKS',
    location: payload.location || 'India',
    score: scoring.totalScore,
    category: scoring.category,
    stage: 'NEW',
    assignedRep: { id: assignedRep.id, name: assignedRep.name },
    capiEventDispatched: null,
    capiEventCandidate: payload.consentGiven === true ? 'Lead' : null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    storageMode: 'DATABASE',
    notes: [
      `Lead captured via ${payload.source || 'Instant Form'}.`,
      `Scored ${scoring.totalScore}/100 (${scoring.category}) using deterministic rule-based qualification.`,
      `Auto-assigned to ${assignedRep.name} via round-robin distribution.`
    ]
  };

  try {
    await db.query('INSERT INTO leadsflow_records (id,tenant_id,phone,payload_json,created_at,updated_at) VALUES ($1,$2,$3,$4,NOW(),NOW())', [id, tenantId, validation.cleanPhone, JSON.stringify(newLead)]);
  } catch (error) {
    // A concurrent submission for this phone may have won the unique-key race.
    const raced = await db.query('SELECT payload_json FROM leadsflow_records WHERE tenant_id=$1 AND phone=$2 LIMIT 1', [tenantId, validation.cleanPhone]).catch(() => ({ rows: [] }));
    if (raced.rows?.[0]) return { isDuplicate: true, lead: JSON.parse(raced.rows[0].payload_json), source: 'DATABASE' };
    throw error;
  }

  // Trigger CAPI Conversion Feedback if high-intent
  if (newLead.consentGiven) {
    try {
      const capiResult = await capi.sendEvent({
        eventName: 'Lead',
        eventSource: 'crm',
        eventId: `zkads_MetaLead_${newLead.leadgenId || id}`,
        eventId: `zkads_${scoring.capiEvent}_${id}`,
        userData: {
          email: validation.cleanEmail,
          phone: validation.cleanPhone
        },
        customData: {
          leadId: id,
          leadScore: scoring.totalScore,
          category: scoring.category,
          tenantId
        }
      });
      newLead.capiEventMode = capiResult.mode || 'UNKNOWN';
      newLead.capiEventDispatched = capiResult.mode === 'LIVE' || capiResult.mode === 'DEDUPLICATED' ? 'Lead' : null;
      await db.query('UPDATE leadsflow_records SET payload_json=$1,updated_at=NOW() WHERE tenant_id=$2 AND id=$3', [JSON.stringify(newLead), tenantId, id]);
    } catch (e) {
      // Lead persistence succeeds even if the optional CAPI event is unavailable.
    }
  }

  return { isDuplicate: false, lead: newLead, source: 'DATABASE' };
}

// 2. List Leads with Filtering
async function listLeads(tenantId, { stage = null, category = null, search = '' } = {}) {
  if (!tenantId) throw Object.assign(new Error('A workspace is required to list leads.'), { status: 400, code: 'TENANT_REQUIRED' });
  const tid = String(tenantId).toLowerCase();
  if (tid === 'all') throw Object.assign(new Error('Unscoped lead listings are not allowed.'), { status: 403, code: 'TENANT_REQUIRED' });
  const rows = await db.query('SELECT payload_json FROM leadsflow_records WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 1000', [tid]);
  let list = (rows.rows || []).map(row => JSON.parse(row.payload_json));
  if (stage) {
    list = list.filter(l => l.stage === stage.toUpperCase());
  }
  if (category) {
    list = list.filter(l => l.category === category.toUpperCase());
  }
  if (search && search.trim() !== '') {
    const q = search.toLowerCase().trim();
    list = list.filter(l =>
      l.fullName.toLowerCase().includes(q) ||
      l.phone.includes(q) ||
      (l.email && l.email.toLowerCase().includes(q))
    );
  }
  return list;
}

// 3. Transition Pipeline Stage
async function updateLeadStage(leadId, newStage, { tenantId, notes = '', repName = 'Sales Rep', wonRevenue } = {}) {
  if (!tenantId) throw Object.assign(new Error('A workspace is required to update a lead.'), { status: 400, code: 'TENANT_REQUIRED' });
  const tid = String(tenantId).toLowerCase();
  const record = await db.query('SELECT payload_json FROM leadsflow_records WHERE tenant_id=$1 AND id=$2 LIMIT 1', [tid, leadId]);
  if (!record.rows?.[0]) throw Object.assign(new Error('Lead not found in this workspace.'), { status: 404 });
  const lead = JSON.parse(record.rows[0].payload_json);

  const validStage = PIPELINE_STAGES.find(s => s.code === newStage.toUpperCase());
  if (!validStage) {
    throw new Error(`Invalid Pipeline Stage: ${newStage}`);
  }

  const oldStage = lead.stage;
  const actualWonRevenue = Number(wonRevenue);
  if (validStage.code === 'WON' && (!Number.isFinite(actualWonRevenue) || actualWonRevenue <= 0)) {
    throw Object.assign(new Error('Record the actual sale amount to mark a lead as won.'), { status: 400, code: 'WON_REVENUE_REQUIRED' });
  }
  lead.stage = validStage.code;
  if (validStage.code === 'WON') lead.wonRevenue = actualWonRevenue;
  lead.updatedAt = new Date().toISOString();
  lead.notes.push(`Stage transitioned from ${oldStage} to ${validStage.code} by ${repName}. ${notes ? `Note: ${notes}` : ''}`);
  await db.query('UPDATE leadsflow_records SET payload_json=$1,updated_at=NOW() WHERE tenant_id=$2 AND id=$3', [JSON.stringify(lead), tid, leadId]);

  // Closed-loop CAPI Feedback on Stage Milestones
  if (lead.consentGiven && validStage.code === 'QUALIFIED' && oldStage !== validStage.code) {
    try {
      await capi.sendEvent({
        eventName: 'LeadQualified',
        eventId: `zkads_LeadQualified_${lead.id}`,
        eventSource: 'crm',
        userData: { email: lead.email, phone: lead.phone },
        customData: { leadId: lead.id, stage: 'QUALIFIED' }
      });
    } catch (e) {}
  } else if (lead.consentGiven && validStage.code === 'WON' && oldStage !== validStage.code) {
    try {
      await capi.sendEvent({
        eventName: 'Purchase',
        eventId: `zkads_Purchase_${lead.id}`,
        eventSource: 'crm',
        userData: { email: lead.email, phone: lead.phone },
        customData: { leadId: lead.id, value: lead.wonRevenue, currency: lead.revenueCurrency || 'INR' }
      });
    } catch (e) {}
  }

  return lead;
}

// 4. Sales Reps Directory
function listSalesReps() {
  return SALES_REPRESENTATIVES;
}

// 5. Pipeline Analytics Summary
async function getPipelineSummary(tenantId) {
  const leads = await listLeads(tenantId);
  const byStage = {};
  for (const s of PIPELINE_STAGES) {
    byStage[s.code] = 0;
  }
  for (const l of leads) {
    byStage[l.stage] = (byStage[l.stage] || 0) + 1;
  }

  const hotCount = leads.filter(l => l.category === 'HOT').length;
  const warmCount = leads.filter(l => l.category === 'WARM').length;
  const nurtureCount = leads.filter(l => l.category === 'NURTURE').length;
  const wonCount = byStage.WON || 0;
  const qualifiedCount = (byStage.QUALIFIED || 0) + (byStage.MEETING_BOOKED || 0) + (byStage.PROPOSAL_SENT || 0) + wonCount;

  return {
    source: 'DATABASE',
    totalLeads: leads.length,
    byStage,
    stages: PIPELINE_STAGES,
    categories: {
      hot: hotCount,
      warm: warmCount,
      nurture: nurtureCount,
      low: leads.length - (hotCount + warmCount + nurtureCount)
    },
    conversionMetrics: {
      qualificationRate: leads.length ? ((qualifiedCount / leads.length) * 100).toFixed(1) + '%' : '0%',
      winRate: leads.length ? ((wonCount / leads.length) * 100).toFixed(1) + '%' : '0%'
    }
  };
}

module.exports = {
  PIPELINE_STAGES,
  SALES_REPRESENTATIVES,
  calculateDeterministicScore,
  validateLeadInput,
  captureLead,
  listLeads,
  updateLeadStage,
  listSalesReps,
  getPipelineSummary
};
