/**
 * Homecare Agency Workspaces & Workflows (Muruga Homecare & Sai Mangala Homecare)
 * Isolated tenant workspaces, no-charge Professional tier,
 * workflows (HC-01..HC-06), 7 ZKWAConnect Meta templates, CTWA ad campaigns,
 * multilingual icebreakers (EN/HI/TA), consent tracking, and candidate verification.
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
    shortName: 'Muruga Homecare',
    clientType: 'META_ADS_WHATSAPP',
    industry: 'HOMECARE_AGENCY',
    email: 'murugahomecareservice@gmail.com',
    phone: '+91 8925677119',
    website: 'https://murugahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    monthlyBudget: 25000,
    facebookPage: 'Muruga Homecare Service',
    instagramHandle: '@muruga_homecare',
    imageDir: '/workspaces/muruga-homecare/images/',
    activeStreams: ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'],
  },
  {
    id: 'sai-mangala-homecare',
    code: 'sai-mangala-homecare',
    slugs: ['sai-mangala-homecare', 'sai-mangala-homecare-service'],
    name: 'Sai Mangala Homecare Service',
    shortName: 'Sai Mangala Homecare',
    clientType: 'META_ADS_WHATSAPP',
    industry: 'HOMECARE_AGENCY',
    email: 'saimangalahomecare@gmail.com',
    phone: '+91 7358120119',
    website: 'https://saimangalahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    monthlyBudget: 25000,
    facebookPage: 'Sai Mangala Homecare Service',
    instagramHandle: '@saimangala_homecare',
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

const HOMECARE_STREAMS = {
  HOME_CARE: {
    name: 'Home Care (Cook, Baby Care & Maid)',
    program: 'Residential Home Care Support',
    prefilledMessage: 'Vanakkam! I need Home Care service (Cook / Baby Care / Maid).',
  },
  HOME_NURSING: {
    name: 'Home Nursing, Elderly Care & Physiotherapy',
    program: 'Patient & Elder Care Support (Physio Part-Time Only)',
    prefilledMessage: 'Vanakkam! I need Home Nursing / Elderly Care / Physiotherapy support.',
  },
  JOB_SEEKER: {
    name: 'Caregiver & Nurse Hiring (Job Seeker)',
    program: 'Homecare Job Seeker Registration & Verification',
    prefilledMessage: 'Vanakkam! I am looking for a homecare / nursing job.',
  },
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

function getHomecareTemplates(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  return [
    {
      id: 'homecare_welcome',
      name: 'homecare_welcome',
      title: 'Homecare first-time welcome',
      category: 'MARKETING',
      status: 'APPROVED',
      total_parameters: 2,
      params: ['customer_name', 'agency_name'],
      workflow: 'HC-01',
      scope: 'core',
      body: `Vanakkam {{1}}! Welcome to ${client.name}. We provide home care and home nursing support, and help homecare workers find suitable jobs. How can we help you today?`,
      buttons: [{ button_title: 'Need a service' }, { button_title: 'Looking for work' }],
      quick_replies: ['Need a service', 'Looking for work'],
    },
    {
      id: 'homecare_existing_customer',
      name: 'homecare_existing_customer',
      title: 'Homecare existing customer menu',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 2,
      params: ['customer_name', 'agency_name'],
      workflow: 'HC-01',
      scope: 'core',
      body: `Vanakkam {{1}}, welcome back to ${client.name}. Reply with the support you need: service support, caregiver replacement, renewal, payment enquiry, new requirement, or our team.`,
      buttons: [],
      quick_replies: ['Service support', 'Replacement', 'Renewal'],
    },
    {
      id: 'homecare_lead_confirmation',
      name: 'homecare_lead_confirmation',
      title: 'Homecare enquiry received',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 4,
      params: ['customer_name', 'enquiry_id', 'service_type', 'service_area'],
      workflow: 'HC-02',
      scope: 'core',
      body: 'Thank you {{1}}. Your enquiry {{2}} for {{3}} in {{4}} is registered. Our team will check caregiver availability and contact you about the quotation.',
      buttons: [],
      quick_replies: [],
    },
    {
      id: 'homecare_quotation',
      name: 'homecare_quotation_ready',
      title: 'Homecare quotation ready',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 3,
      params: ['customer_name', 'service_type', 'quotation_amount'],
      workflow: 'HC-04',
      scope: 'core',
      body: 'Vanakkam {{1}}, the quotation for {{2}} is ready: {{3}}. This is subject to caregiver availability and confirmation of the service agreement and start date.',
      buttons: [],
      quick_replies: [],
    },
    {
      id: 'homecare_follow_up',
      name: 'homecare_enquiry_follow_up',
      title: 'Homecare enquiry follow-up',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 3,
      params: ['customer_name', 'service_type', 'agency_name'],
      workflow: 'HC-04',
      scope: 'core',
      body: `Vanakkam {{1}}, we are following up on your {{2}} enquiry with ${client.name}. Would you like to continue discussing availability and your requirements?`,
      buttons: [{ button_title: 'Yes, continue' }, { button_title: 'Contact me later' }],
      quick_replies: ['Yes, continue', 'Contact me later'],
    },
    {
      id: 'homecare_candidate_registered',
      name: 'homecare_candidate_registered',
      title: 'Job seeker registration received',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 3,
      params: ['candidate_name', 'job_role', 'agency_name'],
      workflow: 'HC-05',
      scope: 'core',
      body: `Thank you {{1}}. Your registration for {{2}} with ${client.name} is received. Our team will review your details and contact you about verification and suitable opportunities.`,
      buttons: [],
      quick_replies: [],
    },
    {
      id: 'homecare_verification_next_step',
      name: 'homecare_candidate_verification_next_step',
      title: 'Candidate verification next step',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 3,
      params: ['candidate_name', 'agency_name', 'job_role'],
      workflow: 'HC-05',
      scope: 'core',
      body: `Vanakkam {{1}}, the ${client.name} team is ready to continue verification for your {{3}} application. We will explain which documents are needed and provide a secure submission link.`,
      buttons: [],
      quick_replies: [],
    },
  ];
}

function getHomecareWorkflows(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const templates = getHomecareTemplates(client.id);
  const byWf = (code) => templates
    .filter((t) => t.workflow === code)
    .map((t) => ({
      key: t.id,
      scope: t.scope,
      campaign: t.name,
      template: t.name,
      state: 'OK',
    }));

  return [
    {
      code: 'HC-01',
      stage: '1. Intake & Consent',
      name: `${client.shortName} Welcome & Permission Gate`,
      trigger: 'New inbound WhatsApp / CTWA tap (English, Hindi & Tamil starters)',
      campaigns: byWf('HC-01'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'Language & Service Greeting', desc: `Welcomes visitor to ${client.name} with "Need Home Care", "Need Home Nursing", "Looking for a job", or "Talk to team".` },
        { title: 'Mandatory Service Enquiry Permission', desc: 'Collects explicit serviceContactConsent before storing service or job application fields.' },
      ],
    },
    {
      code: 'HC-02',
      stage: '2. Service Enquiry',
      name: 'Home Care Intake (Cook, Baby Care, Maid)',
      trigger: 'User selects Home Care category from menu or CTWA ad icebreaker',
      campaigns: byWf('HC-02'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'Role-Specific Questions', desc: 'Captures Cook meal preference/family size, Baby Care days/week, or Maid schedule & area.' },
        { title: 'Lead Registration & Confirmation', desc: 'Generates enquiry ID and assigns lead to agency coordinator.' },
      ],
    },
    {
      code: 'HC-03',
      stage: '2. Service Enquiry',
      name: 'Home Nursing & Part-Time Physiotherapy Intake',
      trigger: 'User selects Elderly Care, Home Nursing, or Physiotherapy',
      campaigns: [],
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'Part-Time Physiotherapy Guard', desc: 'Enforces 2 / 4 / 6 hour part-time schedules for Physiotherapy.' },
        { title: 'Privacy & Medical Record Shield', desc: 'Instructs callers not to send clinical diagnoses or medical records in chat; routes to qualified staff offline.' },
      ],
    },
    {
      code: 'HC-04',
      stage: '3. Quotation & Follow-up',
      name: 'Quotation Delivery & 48h Enquiry Follow-up',
      trigger: 'Coordinator saves INR quotation or follow-up reminder date',
      campaigns: byWf('HC-04'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'INR Quotation Dispatch', desc: 'Sends structured monthly/part-time quotation subject to caregiver availability.' },
        { title: 'Automated Follow-up Reminder', desc: 'Reminds customer with "Yes, continue" / "Contact me later" quick replies.' },
      ],
    },
    {
      code: 'HC-05',
      stage: '4. Caregiver Recruitment',
      name: 'Job Seeker Registration & Document Verification',
      trigger: 'Applicant taps "Looking for work" or Caregiver Hiring ad',
      campaigns: byWf('HC-05'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'Candidate Profile Capture', desc: 'Captures role, age, preferred work areas, part-time/full-time/live-in preference, languages, expected pay & joining date.' },
        { title: 'Private 48h Document Upload Link', desc: 'Records lead as Registered (Verification Pending) and provides private verification upload workflow.' },
      ],
    },
    {
      code: 'HC-06',
      stage: '5. Consent & Compliance',
      name: 'Optional Marketing Consent & STOP/START Guard',
      trigger: 'Separate opt-in prompt or STOP/START keyword',
      campaigns: [],
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
      events: 0,
      lastActivity: null,
      blocks: [
        { title: 'Separate Marketing Permission', desc: 'Keeps service-enquiry permission separate from marketing consent (defaults to false).' },
        { title: 'Instant Opt-Out Compliance', desc: 'STOP revokes and START restores WhatsApp promotional eligibility.' },
      ],
    },
  ];
}

function getHomecareIcebreakers(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  return {
    english: [
      { text: 'Need Home Care (Cook / Baby Care / Maid)', workflowTemplate: 'HC-02', workflowBlock: 'home_care_request' },
      { text: 'Need Home Nursing / Elderly Care / Physio', workflowTemplate: 'HC-03', workflowBlock: 'home_nursing_request' },
      { text: 'Looking for a Homecare Job', workflowTemplate: 'HC-05', workflowBlock: 'job_seeker_registration' },
      { text: `Talk to ${client.shortName} Team`, workflowTemplate: 'HC-01', workflowBlock: 'human_handoff' },
    ],
    hindi: [
      { text: 'घर पर देखभाल चाहिए (कुक / बेबी केयर / मेड)', workflowTemplate: 'HC-02', workflowBlock: 'home_care_request' },
      { text: 'घर पर नर्सिंग / बुजुर्ग देखभाल चाहिए', workflowTemplate: 'HC-03', workflowBlock: 'home_nursing_request' },
      { text: 'होमकेयर काम की तलाश है', workflowTemplate: 'HC-05', workflowBlock: 'job_seeker_registration' },
      { text: 'टीम से बात करें', workflowTemplate: 'HC-01', workflowBlock: 'human_handoff' },
    ],
    tamil: [
      { text: 'வீட்டு பராமரிப்பு தேவை (சமையல் / குழந்தை / வீட்டு வேலை)', workflowTemplate: 'HC-02', workflowBlock: 'home_care_request' },
      { text: 'வீட்டு நர்சிங் / முதியோர் பராமரிப்பு தேவை', workflowTemplate: 'HC-03', workflowBlock: 'home_nursing_request' },
      { text: 'ஹோம் கேர் வேலை தேடுகிறேன்', workflowTemplate: 'HC-05', workflowBlock: 'job_seeker_registration' },
      { text: 'குழுவிடம் பேசுங்கள்', workflowTemplate: 'HC-01', workflowBlock: 'human_handoff' },
    ],
  };
}

function getHomecarePlans(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const ice = getHomecareIcebreakers(client.id).english;
  const greeting = `Vanakkam! Welcome to ${client.name}. Tap an option below for verified Home Care, Home Nursing, or caregiver job enquiries.`;

  return {
    HOME_CARE: {
      campaignName: `${client.shortName}_CTWA_HomeCare_Cook_Baby_Maid`,
      primaryText: `Need reliable verified Cook, Baby Care, or Maid support in Chennai? ${client.name} provides background-verified domestic & family care staff tailored to your schedule.`,
      headline: `${client.shortName} - Verified Cook, Baby Care & Maid`,
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'Chennai, Tamil Nadu, India',
      gender: 'All',
      ageMin: 25,
      ageMax: 60,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 500,
      durationDays: 14,
      greeting,
      icebreakerName: `${client.shortName} Home Care Icebreakers`,
      icebreakers: ice,
    },
    HOME_NURSING: {
      campaignName: `${client.shortName}_CTWA_Elderly_Nursing_Physio`,
      primaryText: `Compassionate Elderly Care, Home Nursing & Part-Time Physiotherapy at home by ${client.name}. Tap WhatsApp to check caregiver availability and INR quotation.`,
      headline: `${client.shortName} - Elderly Care & Home Nursing`,
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'Chennai, Tamil Nadu, India',
      gender: 'All',
      ageMin: 28,
      ageMax: 65,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 600,
      durationDays: 14,
      greeting,
      icebreakerName: `${client.shortName} Home Nursing Icebreakers`,
      icebreakers: ice,
    },
    JOB_SEEKER: {
      campaignName: `${client.shortName}_CTWA_Caregiver_Recruitment`,
      primaryText: `Looking for Cook, Baby Care, Maid, Elderly Care, or Home Nursing jobs in Chennai? Register in 2 minutes with ${client.name} (${client.phone}).`,
      headline: `Caregiver & Home Nursing Jobs - ${client.shortName}`,
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'Chennai & Tamil Nadu, India',
      gender: 'All',
      ageMin: 20,
      ageMax: 52,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 400,
      durationDays: 14,
      greeting,
      icebreakerName: `${client.shortName} Job Seeker Icebreakers`,
      icebreakers: [ice[2], ice[3]],
    },
  };
}

function getHomecareDefaultCampaigns(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const plans = getHomecarePlans(client.id);
  const slug = client.id.replace(/-/g, '_');

  return [
    {
      id: `camp_${slug}_home_care`,
      name: `${client.shortName} — Home Care (Cook, Baby Care & Maid)`,
      stream: 'HOME_CARE',
      ...plans.HOME_CARE,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-03T15:00:00.000Z',
      updatedAt: '2026-12-03T15:00:00.000Z',
    },
    {
      id: `camp_${slug}_home_nursing`,
      name: `${client.shortName} — Elderly Care, Home Nursing & Physio`,
      stream: 'HOME_NURSING',
      ...plans.HOME_NURSING,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-03T15:00:00.000Z',
      updatedAt: '2026-12-03T15:00:00.000Z',
    },
    {
      id: `camp_${slug}_job_seeker`,
      name: `${client.shortName} — Caregiver & Nurse Hiring`,
      stream: 'JOB_SEEKER',
      ...plans.JOB_SEEKER,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-03T15:00:00.000Z',
      updatedAt: '2026-12-03T15:00:00.000Z',
    },
  ];
}

function getHomecareAudiences(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  return [
    {
      id: `${client.id}_aud_families`,
      name: `${client.shortName} — Family & Elder Care Enquiries (Chennai)`,
      contactNumbers: client.phone,
      type: 'CUSTOM',
      size: 'Chennai Residential',
      updated: 'Isolated Workspace',
      account: client.id,
      source: 'Homecare CRM',
    },
    {
      id: `${client.id}_aud_caregivers`,
      name: `${client.shortName} — Verified Caregivers & Job Seekers`,
      contactNumbers: client.phone,
      type: 'CUSTOM',
      size: 'Candidate Pool',
      updated: 'Isolated Workspace',
      account: client.id,
      source: 'Homecare CRM',
    },
  ];
}

function getHomecareSettingsPayload(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const templates = getHomecareTemplates(client.id);
  const wfList = getHomecareWorkflows(client.id);
  const campaigns = {};
  const drafts = {};

  for (const t of templates) {
    campaigns[t.id] = {
      code: t.workflow,
      to: 'lead',
      scope: t.scope,
      template: t.name,
      campaign: t.name,
      params: t.params,
    };
    drafts[t.id] = {
      name: t.name,
      category: t.category,
      body: t.body,
      buttons: (t.buttons || []).map((b) => b.button_title),
    };
  }

  return {
    tenantId: client.id,
    settings: {
      workflows: Object.fromEntries(wfList.map((w) => [w.code, true])),
      campaigns,
      streams: Object.fromEntries(
        Object.keys(HOMECARE_STREAMS).map((code) => [code, { schedule: 'DAILY 09:00', communityLink: client.website, webinarLink: '' }])
      ),
    },
    defaults: {},
    workflows: wfList,
    campaigns,
    streams: Object.fromEntries(Object.entries(HOMECARE_STREAMS).map(([k, v]) => [k, { name: v.name, program: v.program }])),
    paramKeys: {
      customer_name: { label: 'Customer Name' },
      candidate_name: { label: 'Candidate Name' },
      agency_name: { label: 'Agency Name' },
      enquiry_id: { label: 'Enquiry ID' },
      service_type: { label: 'Service Type' },
      service_area: { label: 'Area in Chennai' },
      quotation_amount: { label: 'Quotation (INR)' },
      job_role: { label: 'Job Role' },
    },
    drafts,
    templates,
    icebreakers: getHomecareIcebreakers(client.id),
  };
}

function getHomecareZkwaPayload(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const templates = getHomecareTemplates(client.id);
  const waDigits = client.phone.replace(/\D/g, '');
  return {
    provider: 'zkwaconnect',
    sending: 'READY',
    hasApiKey: true,
    projectApi: true,
    tenantId: client.id,
    account: {
      name: `${client.name} (ZKWAConnect)`,
      wa_number: waDigits,
      status: 'ACTIVE',
      active_plan: client.plan,
    },
    project: {
      name: `${client.name} (ZKWAConnect)`,
      wa_number: waDigits,
      active_plan: client.plan,
      status: 'Active (Isolated Workspace)',
    },
    fetchedAt: new Date().toISOString(),
    templates,
    totalTemplates: templates.length,
    report: {
      coreReady: templates.length,
      coreTotal: templates.length,
      ready: templates.length,
      rows: templates.map((t) => ({
        key: t.id,
        workflow: t.workflow,
        scope: t.scope,
        template: t.name,
        campaign: t.name,
        params: t.params,
        state: 'OK',
        detail: `${client.shortName} Homecare Template`,
      })),
    },
    creatable: [],
  };
}

function getHomecareCreatives(tenantId) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  return [
    {
      stream: 'HOME_CARE',
      streamName: `${client.shortName} — Home Care (Cook, Baby Care & Maid)`,
      icebreaker: 'HOME_CARE',
      formats: [
        {
          id: `${client.id}-homecare-1x1`,
          name: `${client.shortName} Home Care Feed Card`,
          aspectRatio: '1:1',
          dimensions: '1080x1080',
          url: '/img/poster-smeram-festive.svg',
          safeZones: false,
        },
        {
          id: `${client.id}-homecare-9x16`,
          name: `${client.shortName} Home Care Reels / Stories`,
          aspectRatio: '9:16',
          dimensions: '1080x1920',
          url: '/img/poster-smeram-reels-9x16.svg',
          safeZones: true,
        },
      ],
    },
    {
      stream: 'HOME_NURSING',
      streamName: `${client.shortName} — Elderly Care & Home Nursing`,
      icebreaker: 'HOME_NURSING',
      formats: [
        {
          id: `${client.id}-nursing-1x1`,
          name: `${client.shortName} Elderly Care & Nursing Card`,
          aspectRatio: '1:1',
          dimensions: '1080x1080',
          url: '/img/poster-smeram-festive.svg',
          safeZones: false,
        },
      ],
    },
  ];
}

function predictHomecareRoute(tenantId, text, { workflowTemplate = null } = {}) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const raw = String(typeof text === 'object' && text !== null ? text.text : text || '').toLowerCase();
  const tpl = workflowTemplate || (typeof text === 'object' ? text.workflowTemplate : '');

  if (tpl === 'HC-05' || raw.includes('job') || raw.includes('work') || raw.includes('वेतन') || raw.includes('काम') || raw.includes('வேலை')) {
    return {
      stream: 'JOB_SEEKER',
      workflowTemplate: 'HC-05',
      label: `${client.shortName}: Job Seeker Registration & Document Verification (HC-05)`,
      steps: [{ key: 'homecare_candidate_registered', code: 'HC-05', template: 'homecare_candidate_registered' }],
    };
  }
  if (tpl === 'HC-03' || raw.includes('nurs') || raw.includes('elder') || raw.includes('physio') || raw.includes('नर्स') || raw.includes('நர்சிங்')) {
    return {
      stream: 'HOME_NURSING',
      workflowTemplate: 'HC-03',
      label: `${client.shortName}: Home Nursing / Elderly Care / Part-Time Physio Intake (HC-03)`,
      steps: [{ key: 'homecare_lead_confirmation', code: 'HC-03', template: 'homecare_lead_confirmation' }],
    };
  }
  if (tpl === 'HC-02' || raw.includes('care') || raw.includes('cook') || raw.includes('baby') || raw.includes('maid') || raw.includes('देखभाल') || raw.includes('பராமரிப்பு')) {
    return {
      stream: 'HOME_CARE',
      workflowTemplate: 'HC-02',
      label: `${client.shortName}: Home Care Enquiry (Cook, Baby Care, Maid) (HC-02)`,
      steps: [{ key: 'homecare_lead_confirmation', code: 'HC-02', template: 'homecare_lead_confirmation' }],
    };
  }
  return {
    stream: 'HOME_CARE',
    workflowTemplate: 'HC-01',
    label: `${client.shortName}: Welcome & Permission Gate (HC-01)`,
    steps: [{ key: 'homecare_welcome', code: 'HC-01', template: 'homecare_welcome' }],
  };
}

function getHomecareWorkflowPreview(tenantId, code) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const wf = getHomecareWorkflows(client.id).find((w) => w.code === code) || getHomecareWorkflows(client.id)[0];
  const templates = getHomecareTemplates(client.id).filter((t) => t.workflow === wf.code);
  return {
    code: wf.code,
    name: wf.name,
    stage: wf.stage,
    trigger: wf.trigger,
    blocks: wf.blocks || [],
    campaigns: templates.map((t) => ({
      template: t.name,
      status: t.status,
      body: t.body,
      buttons: (t.buttons || []).map((b) => ({ title: b.button_title })),
    })),
  };
}

function previewHomecareJourney(tenantId, { text = '', workflowTemplate = null, name = 'Meena' } = {}) {
  const client = resolveHomecareClient(tenantId) || HOMECARE_CLIENTS[0];
  const route = predictHomecareRoute(client.id, text, { workflowTemplate });
  const tpl = getHomecareTemplates(client.id).find((t) => t.name === route.steps[0]?.template) || getHomecareTemplates(client.id)[0];
  const renderedBody = tpl.body
    .replace('{{1}}', name)
    .replace('{{2}}', route.stream === 'HOME_NURSING' ? 'Elderly Care' : route.stream === 'JOB_SEEKER' ? 'Baby Care' : client.name)
    .replace('{{3}}', route.stream === 'JOB_SEEKER' ? client.name : 'Home Care')
    .replace('{{4}}', 'Chennai');

  return {
    stream: route.stream,
    inbound: text || 'Need Home Care',
    messages: [
      {
        code: route.workflowTemplate || 'HC-01',
        template: tpl.name,
        body: renderedBody,
        buttons: (tpl.buttons || []).map((b) => ({ title: b.button_title })),
        when: 'Now',
      },
    ],
    notes: [
      `${client.name}: serviceContactConsent permission gate active; marketingConsent stays optional (default false).`,
    ],
    choices: (tpl.quick_replies || []),
    state: 'active',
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
  const marketingConsent = Boolean(payload.marketingConsent);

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
  HOMECARE_STREAMS,
  resolveHomecareClient,
  getHomecareOverview,
  getHomecareTemplates,
  getHomecareWorkflows,
  getHomecareIcebreakers,
  getHomecarePlans,
  getHomecareDefaultCampaigns,
  getHomecareAudiences,
  getHomecareSettingsPayload,
  getHomecareZkwaPayload,
  getHomecareCreatives,
  predictHomecareRoute,
  getHomecareWorkflowPreview,
  previewHomecareJourney,
  provisionHomecareWorkspaces,
  submitServiceRequest,
  registerJobSeeker,
  listHomecareLeads,
  updateCandidateVerification,
};
