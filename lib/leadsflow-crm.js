// ZKMetaAds v1.4.0 ZKLeadsFlow CRM & Deterministic Lead Qualification Engine (No AI)
// Pure rule-based, deterministic lead validation, 100-point scoring, sales rep round-robin routing, and closed-loop Meta CAPI feedback.

const db = require('../db');
const capi = require('./capi');

// Sales Representative Registry
const SALES_REPRESENTATIVES = [
  {
    id: 'rep_001',
    name: 'Priya Sharma',
    role: 'Senior Enterprise Lead Specialist',
    email: 'priya.s@zkengine.io',
    phone: '+919876543201',
    territory: 'Pan-India Tech & Enterprise',
    status: 'ACTIVE',
    activeLeadsCount: 14,
    maxCapacity: 30
  },
  {
    id: 'rep_002',
    name: 'Aditi Verma',
    role: 'Growth & Inbound Account Executive',
    email: 'aditi.v@zkengine.io',
    phone: '+919876543202',
    territory: 'South India & D2C Brands',
    status: 'ACTIVE',
    activeLeadsCount: 18,
    maxCapacity: 35
  },
  {
    id: 'rep_003',
    name: 'Rahul Mehta',
    role: 'Commercial Sales Consultant',
    email: 'rahul.m@zkengine.io',
    phone: '+919876543203',
    territory: 'North & Western India',
    status: 'ACTIVE',
    activeLeadsCount: 11,
    maxCapacity: 30
  },
  {
    id: 'rep_004',
    name: 'Sneha Rao',
    role: 'Qualification & Onboarding Specialist',
    email: 'sneha.r@zkengine.io',
    phone: '+919876543204',
    territory: 'All Regions (Nurture Pool)',
    status: 'ACTIVE',
    activeLeadsCount: 8,
    maxCapacity: 40
  }
];

let roundRobinPointer = 0;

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

// Seeded Leads Store (ZKLeadsFlow CRM)
const LEADS_STORE = [
  {
    id: 'lead_zk_101',
    tenantId: 'rta',
    fullName: 'Vikramaditya Singhania',
    email: 'vikram.singh@cognizant.com',
    phone: '+919840112233',
    company: 'Cognizant Technology Solutions',
    source: 'META_INSTANT_FORM',
    campaignName: 'RTA_LEADS_CTWA_RECRUITMENT_FUNNEL',
    rawRequirements: 'Senior Technical Recruiter (7+ Years Exp) looking for executive search certification.',
    budgetDeclaredInr: 35000,
    timeline: 'IMMEDIATE', // IMMEDIATE, 1_TO_3_WEEKS, OVER_1_MONTH
    location: 'Chennai (600096 / OMR Tech Corridor)',
    score: 94,
    category: 'HOT',
    stage: 'QUALIFIED',
    assignedRep: { id: 'rep_001', name: 'Priya Sharma' },
    capiEventDispatched: 'LeadQualified_HighIntent',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    notes: ['Candidate submitted Instant Form with work email.', 'Scored 94/100 (HOT). Fired CAPI LeadQualified event to Meta.']
  },
  {
    id: 'lead_zk_102',
    tenantId: 'smeram',
    fullName: 'Deepika Soundararajan',
    email: 'deepika.s@gmail.com',
    phone: '+919789012345',
    source: 'INSTAGRAM_REELS_DIRECT',
    campaignName: 'SMERAM_D2C_NATURALS_ECOM_2026',
    rawRequirements: 'Interested in bulk orders of Smeram Hair Oil & Ayurgold Face Pack for boutique spa.',
    budgetDeclaredInr: 25000,
    timeline: '1_TO_3_WEEKS',
    location: 'Bengaluru (560001)',
    score: 82,
    category: 'HOT',
    stage: 'MEETING_BOOKED',
    assignedRep: { id: 'rep_002', name: 'Aditi Verma' },
    capiEventDispatched: 'LeadQualified_HighIntent',
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    notes: ['Inquired for commercial boutique wellness packs.', 'Meeting scheduled for product sample demonstration.']
  },
  {
    id: 'lead_zk_103',
    tenantId: 'rta',
    fullName: 'Ananya Deshmukh',
    email: 'ananya.d@gmail.com',
    phone: '+919820123456',
    source: 'WHATSAPP_CLICK_TO_CHAT',
    campaignName: 'RTA_LEADS_CTWA_RECRUITMENT_FUNNEL',
    rawRequirements: 'Fresher graduate seeking first HR talent acquisition job with placement assistance.',
    budgetDeclaredInr: 15000,
    timeline: '1_TO_3_WEEKS',
    location: 'Pune (411001)',
    score: 68,
    category: 'WARM',
    stage: 'CONTACTED',
    assignedRep: { id: 'rep_003', name: 'Rahul Mehta' },
    capiEventDispatched: 'LeadQualified_Standard',
    createdAt: new Date(Date.now() - 28800000).toISOString(),
    updatedAt: new Date(Date.now() - 14400000).toISOString(),
    notes: ['WhatsApp brochure sent automatically.', 'Outreach call scheduled by Rahul Mehta.']
  }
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
function assignNextSalesRep(territory = 'All') {
  const activeReps = SALES_REPRESENTATIVES.filter(r => r.status === 'ACTIVE');
  if (!activeReps.length) {
    return { id: 'unassigned', name: 'Unassigned Pool' };
  }

  // Pick next rep using round-robin pointer
  const rep = activeReps[roundRobinPointer % activeReps.length];
  roundRobinPointer++;
  rep.activeLeadsCount++;
  return { id: rep.id, name: rep.name, email: rep.email, phone: rep.phone };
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
function captureLead(payload = {}) {
  const validation = validateLeadInput(payload);
  if (!validation.valid) {
    throw new Error(`Lead Validation Failed: ${validation.errors.join(' ')}`);
  }

  const tenantId = (payload.tenantId || 'rta').toLowerCase();
  
  // Deduplication check
  const duplicate = LEADS_STORE.find(l => l.phone === validation.cleanPhone && l.tenantId === tenantId);
  if (duplicate) {
    duplicate.updatedAt = new Date().toISOString();
    duplicate.notes.push(`Duplicate inquiry received from ${payload.source || 'WEB'}. Updated existing lead record.`);
    return { isDuplicate: true, lead: duplicate };
  }

  // Run deterministic scoring
  const scoring = calculateDeterministicScore(payload);

  // Assign Sales Rep
  const assignedRep = assignNextSalesRep(payload.location);

  const id = `lead_zk_${Date.now()}`;
  const newLead = {
    id,
    tenantId,
    fullName: validation.cleanName,
    email: validation.cleanEmail,
    phone: validation.cleanPhone,
    company: payload.company || '',
    source: payload.source || 'META_INSTANT_FORM',
    campaignName: payload.campaignName || 'Meta Ads Campaign',
    rawRequirements: payload.rawRequirements || payload.requirements || 'General Inquiry',
    budgetDeclaredInr: Number(payload.budgetDeclaredInr || 0),
    timeline: payload.timeline || '1_TO_3_WEEKS',
    location: payload.location || 'India',
    score: scoring.totalScore,
    category: scoring.category,
    stage: 'NEW',
    assignedRep: { id: assignedRep.id, name: assignedRep.name },
    capiEventDispatched: scoring.capiEvent,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    notes: [
      `Lead captured via ${payload.source || 'Instant Form'}.`,
      `Scored ${scoring.totalScore}/100 (${scoring.category}) using deterministic rule-based qualification.`,
      `Auto-assigned to ${assignedRep.name} via round-robin distribution.`
    ]
  };

  LEADS_STORE.unshift(newLead);

  // Trigger CAPI Conversion Feedback if high-intent
  if (scoring.capiEvent) {
    try {
      capi.sendEvent({
        eventName: scoring.capiEvent,
        eventSource: 'crm',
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
    } catch (e) {
      // Non-blocking CAPI logging
    }
  }

  return { isDuplicate: false, lead: newLead };
}

// 2. List Leads with Filtering
function listLeads(tenantId = 'all', { stage = null, category = null, search = '' } = {}) {
  let list = [...LEADS_STORE];
  const tid = tenantId.toLowerCase();
  if (tid !== 'all') {
    list = list.filter(l => l.tenantId === tid);
  }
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
function updateLeadStage(leadId, newStage, { notes = '', repName = 'Sales Rep' } = {}) {
  const lead = LEADS_STORE.find(l => l.id === leadId);
  if (!lead) {
    throw new Error(`Lead not found: ${leadId}`);
  }

  const validStage = PIPELINE_STAGES.find(s => s.code === newStage.toUpperCase());
  if (!validStage) {
    throw new Error(`Invalid Pipeline Stage: ${newStage}`);
  }

  const oldStage = lead.stage;
  lead.stage = validStage.code;
  lead.updatedAt = new Date().toISOString();
  lead.notes.push(`Stage transitioned from ${oldStage} to ${validStage.code} by ${repName}. ${notes ? `Note: ${notes}` : ''}`);

  // Closed-loop CAPI Feedback on Stage Milestones
  if (validStage.code === 'QUALIFIED') {
    try {
      capi.sendEvent({
        eventName: 'LeadQualified',
        eventSource: 'crm',
        userData: { email: lead.email, phone: lead.phone },
        customData: { leadId: lead.id, stage: 'QUALIFIED' }
      });
    } catch (e) {}
  } else if (validStage.code === 'WON') {
    try {
      capi.sendEvent({
        eventName: 'Purchase',
        eventSource: 'crm',
        userData: { email: lead.email, phone: lead.phone },
        customData: { leadId: lead.id, value: lead.budgetDeclaredInr || 29999, currency: 'INR' }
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
function getPipelineSummary(tenantId = 'all') {
  const leads = listLeads(tenantId);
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
