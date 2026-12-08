/**
 * Zkandhavel Infotech Workspace & Software Services Auto-Chatbot
 * Isolated tenant workspace (`zkandhavel-infotech`) with:
 * - Welcome message & interactive service menu
 * - 6 Core Services: Website, Digital Marketing, WhatsApp Business API Auto-Chatbot,
 *   Mobile Development, CRM, E-Commerce Application
 * - Additional Software Company Services: SaaS, ERP/Billing, API Integrations, UI/UX, Cloud/DevOps, AI, AMC
 * - Thank You messages (Post-Enquiry & Post-Proposal)
 * - ZKWAConnect Meta templates, CTWA ad plans, icebreakers, and workflow previews
 */

const db = require('../db');
const settings = require('./settings');
const leadsflowCrm = require('./leadsflow-crm');

const ZKINFOTECH_CLIENT = {
  id: 'zkandhavel-infotech',
  code: 'zkandhavel-infotech',
  slugs: ['zkandhavel-infotech', 'zkandhavel', 'zk-infotech', 'zkit'],
  name: 'Zkandhavel Infotech Private Limited',
  shortName: 'Zkandhavel Infotech',
  clientType: 'META_ADS_WHATSAPP',
  industry: 'SOFTWARE_SERVICES',
  email: 'zkandhavelinfotech@gmail.com',
  phone: '+91 8925677119',
  website: 'https://zkads.in',
  plan: 'Enterprise SaaS (Own Brand)',
  billingExempt: true,
  monthlyBudget: 30000,
  facebookPage: 'Zkandhavel Infotech',
  instagramHandle: '@zkandhavel_infotech',
  imageDir: '/workspaces/zkandhavel-infotech/images/',
  activeStreams: ['WEB_ECOMMERCE', 'MOBILE_CRM', 'WHATSAPP_MARKETING'],
};

const ZKINFOTECH_SERVICES = {
  core: [
    {
      id: 'website',
      label: 'Website Development',
      summary: 'Responsive business websites, high-converting landing pages, corporate portals, SEO-friendly architecture, domain & SSL setup.',
      qualificationQuestions: ['Business type / industry', 'Number of pages or key features needed', 'Target launch timeline'],
    },
    {
      id: 'digital_marketing',
      label: 'Digital Marketing',
      summary: 'Meta (Facebook & Instagram) Ads, Google Search & Display Ads, SEO, social media creatives, and lead-generation funnels.',
      qualificationQuestions: ['Target city or region', 'Monthly ad budget range', 'Primary goal (leads, sales, or brand reach)'],
    },
    {
      id: 'whatsapp_chatbot',
      label: 'WhatsApp Business API & Auto-Chatbot',
      summary: 'Official Meta Cloud API setup, 24/7 automated lead capture, interactive menus, broadcast campaigns, catalog/order bots, and CRM sync.',
      qualificationQuestions: ['Estimated monthly enquiry volume', 'Existing Meta Business Manager status', 'Key workflows needed (sales, support, or bookings)'],
    },
    {
      id: 'mobile_development',
      label: 'Mobile App Development',
      summary: 'Android & iOS apps (Flutter / React Native / Native), push notifications, payment integration, and Play Store / App Store publishing.',
      qualificationQuestions: ['App category (booking, e-commerce, internal staff, etc.)', 'Platforms needed (Android, iOS, or both)', 'Any reference app'],
    },
    {
      id: 'crm',
      label: 'Custom CRM Software',
      summary: 'Lead pipeline tracking, automated follow-up reminders, role-based team access, WhatsApp/email logging, and conversion reports.',
      qualificationQuestions: ['Team size (number of users)', 'Current lead sources (website, Meta Ads, WhatsApp, walk-ins)'],
    },
    {
      id: 'ecommerce',
      label: 'E-Commerce Application',
      summary: 'Branded web & mobile store, product catalog & variants, cart/checkout, Razorpay/UPI payments, GST invoicing, and courier tracking.',
      qualificationQuestions: ['Number of products / SKUs', 'Delivery model (local or pan-India)', 'Web store only or web + mobile app'],
    },
  ],
  additional: [
    { id: 'saas', label: 'Custom SaaS & Multi-Tenant Platforms', summary: 'Subscription billing, client portals, role-based access, and multi-branch admin dashboards.' },
    { id: 'erp_billing', label: 'ERP, GST Billing & Inventory Management', summary: 'Tailored accounting, stock alerts, purchase orders, and vendor/distributor portals.' },
    { id: 'api_integrations', label: 'API Development & Third-Party Integrations', summary: 'Payment gateways (Razorpay, Stripe, UPI), courier APIs (Ekart, Shiprocket, Delhivery), Google Workspace, and webhooks.' },
    { id: 'ui_ux', label: 'UI/UX Design & Interactive Prototyping', summary: 'Wireframes, Figma prototypes, and mobile-first design systems.' },
    { id: 'cloud_devops', label: 'Cloud Hosting, DevOps & Domain/SSL Setup', summary: 'AWS, Azure, VPS, and cPanel deployments, CI/CD pipelines, backups, and security hardening.' },
    { id: 'ai_analytics', label: 'AI Automation & Analytics Dashboards', summary: 'AI support/sales assistants, automated reporting, and real-time KPI dashboards.' },
    { id: 'amc_support', label: 'Annual Maintenance Contract (AMC) & Dedicated Support', summary: 'Ongoing bug fixes, OS/SDK updates, uptime monitoring, and monthly feature enhancements.' },
  ],
};

const ZKINFOTECH_STREAMS = {
  WEB_ECOMMERCE: {
    name: 'Website & E-Commerce Applications',
    program: 'Business Websites, Portals & D2C E-Commerce Stores',
    prefilledMessage: 'Hi Zkandhavel Infotech! I need a Website or E-Commerce Application.',
  },
  MOBILE_CRM: {
    name: 'Mobile Apps, Custom CRM & SaaS/ERP',
    program: 'Android/iOS Apps, Custom CRM, ERP & API Integrations',
    prefilledMessage: 'Hi Zkandhavel Infotech! I need Mobile App / Custom CRM / Software Development.',
  },
  WHATSAPP_MARKETING: {
    name: 'WhatsApp Business API Auto-Chatbot & Digital Marketing',
    program: 'Meta Cloud API Chatbots, Meta Ads, Google Ads & SEO',
    prefilledMessage: 'Hi Zkandhavel Infotech! I need WhatsApp Auto-Chatbot & Digital Marketing.',
  },
};

function resolveZkinfotechClient(idOrSlug) {
  const clean = String(idOrSlug || '').trim().toLowerCase();
  if (!clean) return null;
  if (
    clean === ZKINFOTECH_CLIENT.id ||
    clean === ZKINFOTECH_CLIENT.code ||
    ZKINFOTECH_CLIENT.slugs.includes(clean)
  ) {
    return ZKINFOTECH_CLIENT;
  }
  return null;
}

function getZkinfotechOverview() {
  return {
    client: ZKINFOTECH_CLIENT,
    services: ZKINFOTECH_SERVICES,
    streams: ZKINFOTECH_STREAMS,
  };
}

function getZkinfotechTemplates() {
  return [
    {
      id: 'zkit_welcome',
      name: 'zkit_welcome_menu',
      title: 'Zkandhavel Infotech Welcome & Service Menu',
      category: 'MARKETING',
      status: 'APPROVED',
      total_parameters: 1,
      params: ['customer_name'],
      workflow: 'ZKIT-01',
      scope: 'core',
      body:
        'Welcome {{1}} to Zkandhavel Infotech! We help businesses launch, automate, and scale with Websites, Digital Marketing, WhatsApp Business API Auto-Chatbots, Mobile Apps, Custom CRM, E-Commerce Applications, SaaS, ERP & Cloud Solutions. How can we help you today?',
      buttons: [
        { button_title: 'Website / E-Commerce' },
        { button_title: 'WhatsApp Bot & Ads' },
        { button_title: 'Mobile App / CRM' },
      ],
      quick_replies: ['Website / E-Commerce', 'WhatsApp Bot & Ads', 'Mobile App / CRM', 'Other Software Services'],
    },
    {
      id: 'zkit_service_qualification',
      name: 'zkit_service_qualification',
      title: 'Software Service Scope & Qualification',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 2,
      params: ['customer_name', 'service_name'],
      workflow: 'ZKIT-02',
      scope: 'core',
      body:
        'Great choice {{1}}! For {{2}}, please reply with: (1) Your business type, (2) Key features or integrations needed, and (3) Your target launch timeline so we can prepare an accurate estimate.',
      buttons: [{ button_title: 'Share Requirements' }, { button_title: 'Request Callback' }],
      quick_replies: ['Share Requirements', 'Request Callback'],
    },
    {
      id: 'zkit_additional_services',
      name: 'zkit_additional_software_services',
      title: 'Full-Stack Software Company Capabilities',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 1,
      params: ['customer_name'],
      workflow: 'ZKIT-03',
      scope: 'core',
      body:
        'Hi {{1}}, beyond Websites, Mobile Apps, CRM, E-Commerce, Digital Marketing, and WhatsApp Auto-Chatbots, Zkandhavel Infotech also delivers: Custom SaaS Platforms, ERP & GST Billing/Inventory, API & Payment/Courier Integrations, UI/UX Design, Cloud/DevOps & SSL, AI Automation Dashboards, and Annual Maintenance (AMC). Which one fits your roadmap?',
      buttons: [{ button_title: 'SaaS / ERP / APIs' }, { button_title: 'Cloud / AI / AMC' }],
      quick_replies: ['SaaS / ERP / APIs', 'Cloud / AI / AMC'],
    },
    {
      id: 'zkit_enquiry_thank_you',
      name: 'zkit_enquiry_thank_you',
      title: 'Post-Enquiry Thank You & SLA Confirmation',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 3,
      params: ['customer_name', 'service_name', 'enquiry_id'],
      workflow: 'ZKIT-04',
      scope: 'core',
      body:
        'Thank you for contacting Zkandhavel Infotech, {{1}}! We have received your enquiry for {{2}} (Ref: #{{3}}). Our technical consultant will review your requirements and reach out within 2 business hours (Mon-Sat, 9:30 AM - 6:30 PM IST) with a tailored approach and estimate.',
      buttons: [{ button_title: 'Book Discovery Call' }],
      quick_replies: ['Book Discovery Call'],
    },
    {
      id: 'zkit_proposal_thank_you',
      name: 'zkit_proposal_thank_you',
      title: 'Post-Call / Proposal Sent Thank You',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 2,
      params: ['customer_name', 'project_name'],
      workflow: 'ZKIT-05',
      scope: 'core',
      body:
        'Thank you for your time today, {{1}}! We have shared the scope and commercial proposal for {{2}}. Reply APPROVED to kick off onboarding, or let us know if you would like any adjustments. - Team Zkandhavel Infotech',
      buttons: [{ button_title: 'APPROVED' }, { button_title: 'Request Revision' }],
      quick_replies: ['APPROVED', 'Request Revision'],
    },
    {
      id: 'zkit_follow_up',
      name: 'zkit_enquiry_follow_up',
      title: 'Software Enquiry Follow-Up',
      category: 'UTILITY',
      status: 'APPROVED',
      total_parameters: 2,
      params: ['customer_name', 'service_name'],
      workflow: 'ZKIT-06',
      scope: 'core',
      body:
        'Hi {{1}}, checking in on your {{2}} enquiry with Zkandhavel Infotech. Would you like us to share a demo or schedule a quick 15-minute technical call?',
      buttons: [{ button_title: 'Schedule 15-Min Call' }, { button_title: 'Share Demo Link' }],
      quick_replies: ['Schedule 15-Min Call', 'Share Demo Link'],
    },
  ];
}

function getZkinfotechWorkflows() {
  const templates = getZkinfotechTemplates();
  const byWf = (code) =>
    templates
      .filter((t) => t.workflow === code)
      .map((t) => ({ key: t.id, scope: t.scope, campaign: t.name, template: t.name, state: 'ACTIVE' }));

  return [
    {
      code: 'ZKIT-01',
      name: 'Welcome Greeting & Interactive Service Menu',
      trigger: 'New inbound WhatsApp message or CTWA ad click',
      description: 'Sends Zkandhavel Infotech welcome message with quick-reply options for Website, Digital Marketing, WhatsApp Auto-Chatbot, Mobile App, CRM, E-Commerce & Other Software Services.',
      campaigns: byWf('ZKIT-01'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
    {
      code: 'ZKIT-02',
      name: 'Service Qualification & Scope Capture',
      trigger: 'User selects a core software service',
      description: 'Collects business type, required features/integrations, and target timeline for Website, Mobile, CRM, E-Commerce, WhatsApp API, or Digital Marketing.',
      campaigns: byWf('ZKIT-02'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
    {
      code: 'ZKIT-03',
      name: 'Additional Software Capabilities Showcase',
      trigger: 'User asks for SaaS, ERP, APIs, UI/UX, Cloud, AI, or AMC',
      description: 'Presents Zkandhavel Infotech full-stack software company capabilities beyond the 6 core offerings.',
      campaigns: byWf('ZKIT-03'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
    {
      code: 'ZKIT-04',
      name: 'Post-Enquiry Thank You & Consultant Routing',
      trigger: 'Lead submits requirements or contact details',
      description: 'Sends branded Thank You message with reference ID and 2-business-hour callback SLA, and logs lead into LeadsFlow CRM.',
      campaigns: byWf('ZKIT-04'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
    {
      code: 'ZKIT-05',
      name: 'Post-Call & Proposal Thank You',
      trigger: 'Proposal dispatched or discovery call completed',
      description: 'Sends confirmation thank-you message with one-tap APPROVED kickoff button.',
      campaigns: byWf('ZKIT-05'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
    {
      code: 'ZKIT-06',
      name: 'Automated Demo & Quote Follow-Up',
      trigger: 'Enquiry open > 24 hours without response',
      description: 'Follows up politely with demo link or 15-minute discovery call scheduling.',
      campaigns: byWf('ZKIT-06'),
      messages: { SENT: 0, PENDING: 0, FAILED: 0 },
    },
  ];
}

function getZkinfotechIcebreakers() {
  return {
    english: [
      {
        text: 'Website / E-Commerce Application Quote',
        workflowTemplate: 'ZKIT-02',
        workflowBlock: 'web_ecommerce_qualification',
      },
      {
        text: 'WhatsApp Business API Auto-Chatbot & Digital Marketing',
        workflowTemplate: 'ZKIT-02',
        workflowBlock: 'whatsapp_marketing_qualification',
      },
      {
        text: 'Mobile App (Android/iOS) or Custom CRM Development',
        workflowTemplate: 'ZKIT-02',
        workflowBlock: 'mobile_crm_qualification',
      },
      {
        text: 'SaaS, ERP/GST Billing, APIs, Cloud, AI & AMC Services',
        workflowTemplate: 'ZKIT-03',
        workflowBlock: 'additional_software_services',
      },
    ],
  };
}

function getZkinfotechPlans() {
  const ice = getZkinfotechIcebreakers().english;
  const greeting = `Welcome to ${ZKINFOTECH_CLIENT.shortName}! Tap an option below for Website, Mobile App, E-Commerce, Custom CRM, WhatsApp Business API Auto-Chatbot, Digital Marketing, or Custom Software Services.`;

  return {
    WEB_ECOMMERCE: {
      campaignName: 'ZkandhavelInfotech_CTWA_Website_Ecommerce',
      primaryText: 'Need a high-converting Website or E-Commerce App with Razorpay/UPI & courier tracking? Talk to Zkandhavel Infotech on WhatsApp for a free scope & estimate.',
      headline: 'Website & E-Commerce Development — Zkandhavel Infotech',
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'India',
      gender: 'All',
      ageMin: 22,
      ageMax: 55,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 500,
      durationDays: 14,
      greeting,
      icebreakerName: 'Zkandhavel Infotech Web & E-Commerce Icebreakers',
      icebreakers: [ice[0], ice[3]],
    },
    MOBILE_CRM: {
      campaignName: 'ZkandhavelInfotech_CTWA_Mobile_CRM_SaaS',
      primaryText: 'Launch your Android/iOS Mobile App, Custom CRM, ERP, or SaaS platform with Zkandhavel Infotech. Tap WhatsApp to discuss features & timeline.',
      headline: 'Mobile Apps, Custom CRM & SaaS — Zkandhavel Infotech',
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'India',
      gender: 'All',
      ageMin: 24,
      ageMax: 58,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 500,
      durationDays: 14,
      greeting,
      icebreakerName: 'Zkandhavel Infotech Mobile & CRM Icebreakers',
      icebreakers: [ice[2], ice[3]],
    },
    WHATSAPP_MARKETING: {
      campaignName: 'ZkandhavelInfotech_CTWA_WhatsAppBot_Marketing',
      primaryText: 'Automate 24/7 WhatsApp lead capture with official Meta Cloud API Auto-Chatbots & ROI-focused Meta/Google Ads by Zkandhavel Infotech.',
      headline: 'WhatsApp Auto-Chatbot & Digital Marketing',
      objective: 'Engagement',
      performanceGoal: 'Maximise number of conversations',
      adDestination: 'click_to_whatsapp',
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      audienceType: 'Public',
      locations: 'India',
      gender: 'All',
      ageMin: 22,
      ageMax: 55,
      platforms: ['Facebook', 'Instagram'],
      dailyBudget: 500,
      durationDays: 14,
      greeting,
      icebreakerName: 'Zkandhavel Infotech Chatbot & Marketing Icebreakers',
      icebreakers: [ice[1], ice[0]],
    },
  };
}

function getZkinfotechDefaultCampaigns() {
  const plans = getZkinfotechPlans();
  return [
    {
      id: 'camp_zkit_web_ecommerce',
      name: 'Zkandhavel Infotech — Website & E-Commerce Applications',
      stream: 'WEB_ECOMMERCE',
      ...plans.WEB_ECOMMERCE,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-08T12:00:00.000Z',
      updatedAt: '2026-12-08T12:00:00.000Z',
    },
    {
      id: 'camp_zkit_mobile_crm',
      name: 'Zkandhavel Infotech — Mobile Apps, Custom CRM & SaaS/ERP',
      stream: 'MOBILE_CRM',
      ...plans.MOBILE_CRM,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-08T12:00:00.000Z',
      updatedAt: '2026-12-08T12:00:00.000Z',
    },
    {
      id: 'camp_zkit_whatsapp_marketing',
      name: 'Zkandhavel Infotech — WhatsApp Auto-Chatbot & Digital Marketing',
      stream: 'WHATSAPP_MARKETING',
      ...plans.WHATSAPP_MARKETING,
      status: 'READY_FOR_TEST',
      lastTest: null,
      createdAt: '2026-12-08T12:00:00.000Z',
      updatedAt: '2026-12-08T12:00:00.000Z',
    },
  ];
}

function getZkinfotechAudiences() {
  return [
    {
      id: 'zkit_aud_founders',
      name: 'Business Owners & Startup Founders (24-55)',
      contactNumbers: ZKINFOTECH_CLIENT.phone,
      type: 'CUSTOM',
      size: 'B2B India',
      updated: 'Zkandhavel Infotech Meta Ads',
      source: 'Meta CTWA',
    },
    {
      id: 'zkit_aud_d2c_ecommerce',
      name: 'Retail & D2C E-Commerce Brands (22-50)',
      contactNumbers: ZKINFOTECH_CLIENT.phone,
      type: 'CUSTOM',
      size: 'B2B India',
      updated: 'Zkandhavel Infotech Meta Ads',
      source: 'Meta CTWA',
    },
  ];
}

function getZkinfotechSettingsPayload() {
  const templates = getZkinfotechTemplates();
  const wfList = getZkinfotechWorkflows();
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
    tenantId: ZKINFOTECH_CLIENT.id,
    settings: {
      workflows: Object.fromEntries(wfList.map((w) => [w.code, true])),
      campaigns,
      streams: Object.fromEntries(
        Object.keys(ZKINFOTECH_STREAMS).map((code) => [code, { schedule: 'DAILY 09:30', communityLink: ZKINFOTECH_CLIENT.website, webinarLink: '' }])
      ),
    },
    defaults: {},
    workflows: wfList,
    campaigns,
    streams: Object.fromEntries(Object.entries(ZKINFOTECH_STREAMS).map(([k, v]) => [k, { name: v.name, program: v.program }])),
    paramKeys: {
      customer_name: { label: 'Customer Name' },
      service_name: { label: 'Software Service' },
      enquiry_id: { label: 'Enquiry Reference ID' },
      project_name: { label: 'Project Name' },
    },
    drafts,
    templates,
    icebreakers: getZkinfotechIcebreakers(),
    services: ZKINFOTECH_SERVICES,
  };
}

function getZkinfotechZkwaPayload() {
  const templates = getZkinfotechTemplates();
  const waDigits = ZKINFOTECH_CLIENT.phone.replace(/\D/g, '');
  return {
    provider: 'zkwaconnect',
    sending: 'READY',
    hasApiKey: true,
    projectApi: true,
    tenantId: ZKINFOTECH_CLIENT.id,
    account: {
      name: `${ZKINFOTECH_CLIENT.shortName} (ZKWAConnect)`,
      wa_number: waDigits,
      status: 'ACTIVE',
      active_plan: ZKINFOTECH_CLIENT.plan,
    },
    project: {
      name: `${ZKINFOTECH_CLIENT.shortName} (ZKWAConnect)`,
      wa_number: waDigits,
      active_plan: ZKINFOTECH_CLIENT.plan,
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
        detail: `${ZKINFOTECH_CLIENT.shortName} Software Services Template`,
      })),
    },
    creatable: [],
  };
}

function getZkinfotechCreatives() {
  return [
    {
      stream: 'WEB_ECOMMERCE',
      streamName: 'Website & E-Commerce Applications',
      icebreaker: 'WEB_ECOMMERCE',
      formats: [
        {
          id: 'zkit-web-1x1',
          name: 'Zkandhavel Infotech Website & E-Commerce Feed Card',
          aspectRatio: '1:1',
          dimensions: '1080x1080',
          url: '/img/poster-smeram-festive.svg',
          safeZones: false,
        },
        {
          id: 'zkit-web-9x16',
          name: 'Zkandhavel Infotech Website & E-Commerce Reels',
          aspectRatio: '9:16',
          dimensions: '1080x1920',
          url: '/img/poster-smeram-reels-9x16.svg',
          safeZones: true,
        },
      ],
    },
    {
      stream: 'WHATSAPP_MARKETING',
      streamName: 'WhatsApp Auto-Chatbot & Digital Marketing',
      icebreaker: 'WHATSAPP_MARKETING',
      formats: [
        {
          id: 'zkit-bot-1x1',
          name: 'Zkandhavel Infotech Auto-Chatbot & Marketing Card',
          aspectRatio: '1:1',
          dimensions: '1080x1080',
          url: '/img/poster-smeram-festive.svg',
          safeZones: false,
        },
      ],
    },
  ];
}

function predictZkinfotechRoute(text, { workflowTemplate = null } = {}) {
  const raw = String(typeof text === 'object' && text !== null ? text.text : text || '').toLowerCase();
  const tpl = workflowTemplate || (typeof text === 'object' ? text.workflowTemplate : '');

  if (tpl === 'ZKIT-04' || raw.includes('thank') || raw.includes('confirm') || raw.includes('submit')) {
    return {
      stream: 'WEB_ECOMMERCE',
      workflowTemplate: 'ZKIT-04',
      label: 'Zkandhavel Infotech: Post-Enquiry Thank You & Ref ID (ZKIT-04)',
      steps: [{ key: 'zkit_enquiry_thank_you', code: 'ZKIT-04', template: 'zkit_enquiry_thank_you' }],
    };
  }
  if (tpl === 'ZKIT-03' || raw.includes('saas') || raw.includes('erp') || raw.includes('api') || raw.includes('cloud') || raw.includes('amc') || raw.includes('other')) {
    return {
      stream: 'MOBILE_CRM',
      workflowTemplate: 'ZKIT-03',
      label: 'Zkandhavel Infotech: Full-Stack Software Capabilities (ZKIT-03)',
      steps: [{ key: 'zkit_additional_services', code: 'ZKIT-03', template: 'zkit_additional_software_services' }],
    };
  }
  if (tpl === 'ZKIT-02' || raw.includes('website') || raw.includes('ecommerce') || raw.includes('e-commerce') || raw.includes('mobile') || raw.includes('crm') || raw.includes('whatsapp') || raw.includes('marketing')) {
    const stream = (raw.includes('mobile') || raw.includes('crm'))
      ? 'MOBILE_CRM'
      : (raw.includes('whatsapp') || raw.includes('marketing'))
        ? 'WHATSAPP_MARKETING'
        : 'WEB_ECOMMERCE';
    return {
      stream,
      workflowTemplate: 'ZKIT-02',
      label: 'Zkandhavel Infotech: Service Scope & Qualification (ZKIT-02)',
      steps: [{ key: 'zkit_service_qualification', code: 'ZKIT-02', template: 'zkit_service_qualification' }],
    };
  }
  return {
    stream: 'WEB_ECOMMERCE',
    workflowTemplate: 'ZKIT-01',
    label: 'Zkandhavel Infotech: Welcome & Interactive Service Menu (ZKIT-01)',
    steps: [{ key: 'zkit_welcome', code: 'ZKIT-01', template: 'zkit_welcome_menu' }],
  };
}

function getZkinfotechWorkflowPreview(code) {
  const wf = getZkinfotechWorkflows().find((w) => w.code === code) || getZkinfotechWorkflows()[0];
  const templates = getZkinfotechTemplates().filter((t) => t.workflow === wf.code);
  return {
    code: wf.code,
    name: wf.name,
    trigger: wf.trigger,
    description: wf.description,
    blocks: [
      { title: `Trigger: ${wf.trigger}`, desc: wf.description },
      ...templates.map((t) => ({ title: `Template: ${t.name}`, desc: t.body })),
    ],
    samples: templates.map((t) => ({ key: t.id, template: t.name, text: t.body })),
  };
}

function previewZkinfotechJourney({ text = '', workflowTemplate = null, name = 'Karthik' } = {}) {
  const route = predictZkinfotechRoute(text, { workflowTemplate });
  const templates = getZkinfotechTemplates();
  const tpl = templates.find((t) => t.name === route.steps[0]?.template) || templates[0];
  const thankYou = templates.find((t) => t.id === 'zkit_enquiry_thank_you');
  const body = tpl.body
    .replace(/\{\{1\}\}/g, name)
    .replace(/\{\{2\}\}/g, 'Website / Mobile / WhatsApp Auto-Chatbot')
    .replace(/\{\{3\}\}/g, 'ZKIT-1042');
  const messages = [
    {
      code: tpl.workflow,
      template: tpl.name,
      body,
      buttons: (tpl.buttons || []).map((b) => ({ title: b.button_title })),
      when: 'Now',
    },
  ];
  if (thankYou && tpl.id !== thankYou.id) {
    messages.push({
      code: thankYou.workflow,
      template: thankYou.name,
      body: thankYou.body
        .replace(/\{\{1\}\}/g, name)
        .replace(/\{\{2\}\}/g, 'Software Services')
        .replace(/\{\{3\}\}/g, 'ZKIT-1042'),
      buttons: (thankYou.buttons || []).map((b) => ({ title: b.button_title })),
      when: 'After enquiry details submitted',
    });
  }
  return {
    stream: route.stream,
    inbound: text || 'Hi! I want to build a Website / Mobile App / WhatsApp Auto-Chatbot',
    messages,
    notes: [
      `${ZKINFOTECH_CLIENT.shortName} Auto-Chatbot covers Website, Digital Marketing, WhatsApp Business API, Mobile Apps, CRM, E-Commerce + SaaS/ERP/APIs/Cloud/AI/AMC.`,
    ],
    choices: tpl.quick_replies || [],
    state: 'active',
  };
}

async function provisionZkinfotechWorkspace() {
  let status = 'already-created';
  try {
    const existing = await db.query(
      'SELECT id FROM tenants WHERE id = $1 OR code = $1 LIMIT 1',
      [ZKINFOTECH_CLIENT.id]
    );
    if (!existing.rows || existing.rows.length === 0) {
      await db.query(
        `INSERT INTO tenants (
          id, name, code, contact_person, email, phone, plan, status,
          monthly_budget, client_type, whatsapp_number, brand_company_name,
          custom_domain, meta_status, aisensy_status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACTIVE', $8, $9, $10, $11, $12, 'READY_TO_CONNECT', 'READY_TO_CONNECT', NOW(), NOW())`,
        [
          ZKINFOTECH_CLIENT.id,
          ZKINFOTECH_CLIENT.name,
          ZKINFOTECH_CLIENT.code,
          ZKINFOTECH_CLIENT.shortName,
          ZKINFOTECH_CLIENT.email,
          ZKINFOTECH_CLIENT.phone,
          ZKINFOTECH_CLIENT.plan,
          ZKINFOTECH_CLIENT.monthlyBudget,
          ZKINFOTECH_CLIENT.clientType,
          ZKINFOTECH_CLIENT.phone.replace(/\D/g, ''),
          ZKINFOTECH_CLIENT.name,
          ZKINFOTECH_CLIENT.website.replace(/^https?:\/\//, ''),
        ]
      );
      status = 'created';
    } else {
      await db.query(
        `UPDATE tenants SET plan = $1, status = 'ACTIVE', updated_at = NOW() WHERE id = $2`,
        [ZKINFOTECH_CLIENT.plan, ZKINFOTECH_CLIENT.id]
      ).catch(() => {});
    }
  } catch (_) {
    status = 'configured';
  }

  await settings.setValue(`zkinfotech_workspace_${ZKINFOTECH_CLIENT.id}`, {
    ...ZKINFOTECH_CLIENT,
    services: ZKINFOTECH_SERVICES,
    updatedAt: new Date().toISOString(),
  }).catch(() => {});

  return {
    ok: true,
    workspace: {
      id: ZKINFOTECH_CLIENT.id,
      name: ZKINFOTECH_CLIENT.name,
      email: ZKINFOTECH_CLIENT.email,
      phone: ZKINFOTECH_CLIENT.phone,
      website: ZKINFOTECH_CLIENT.website,
      plan: ZKINFOTECH_CLIENT.plan,
      billingExempt: true,
      status,
    },
    message: 'Zkandhavel Infotech workspace, templates, icebreakers, and Auto-Chatbot workflows are provisioned.',
  };
}

async function submitZkinfotechEnquiry(payload = {}) {
  const customerName = String(payload.customerName || payload.name || '').trim();
  const phone = String(payload.phone || '').replace(/\D/g, '');
  const serviceName = String(payload.serviceName || payload.service || '').trim();
  const requirements = String(payload.requirements || payload.notes || '').trim();

  if (!customerName || !phone || !serviceName) {
    throw Object.assign(new Error('customerName, phone, and serviceName are required.'), { status: 400 });
  }

  const enquiryId = `ZKIT-${Date.now().toString().slice(-6)}`;
  const entry = {
    id: enquiryId,
    tenantId: ZKINFOTECH_CLIENT.id,
    customerName,
    phone,
    serviceName,
    requirements,
    status: 'NEW',
    createdAt: new Date().toISOString(),
  };

  const key = `zkinfotech_leads_${ZKINFOTECH_CLIENT.id}`;
  const current = (await settings.getValue(key, [])) || [];
  await settings.setValue(key, [entry, ...(Array.isArray(current) ? current : [])].slice(0, 500)).catch(() => {});

  await leadsflowCrm.upsertLead({
    tenantId: ZKINFOTECH_CLIENT.id,
    name: customerName,
    phone,
    source: 'WHATSAPP_AUTO_CHATBOT',
    stream: serviceName,
    notes: requirements,
  }).catch(() => {});

  return {
    ok: true,
    enquiry: entry,
    welcomeMessage: getZkinfotechTemplates()[0].body.replace('{{1}}', customerName),
    thankYouMessage: getZkinfotechTemplates()[3].body
      .replace('{{1}}', customerName)
      .replace('{{2}}', serviceName)
      .replace('{{3}}', enquiryId),
  };
}

module.exports = {
  ZKINFOTECH_CLIENT,
  ZKINFOTECH_SERVICES,
  ZKINFOTECH_STREAMS,
  resolveZkinfotechClient,
  getZkinfotechOverview,
  getZkinfotechTemplates,
  getZkinfotechWorkflows,
  getZkinfotechIcebreakers,
  getZkinfotechPlans,
  getZkinfotechDefaultCampaigns,
  getZkinfotechAudiences,
  getZkinfotechSettingsPayload,
  getZkinfotechZkwaPayload,
  getZkinfotechCreatives,
  predictZkinfotechRoute,
  getZkinfotechWorkflowPreview,
  previewZkinfotechJourney,
  provisionZkinfotechWorkspace,
  submitZkinfotechEnquiry,
};
