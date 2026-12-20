/**
 * Universal SaaS Client Onboarding, Multi-Industry Engine & Pricing Plans (lib/saas-onboarding.js)
 * Supports dynamic onboarding for ANY industry/stream:
 * - D2C E-Commerce & Retail
 * - EdTech & Career Coaching
 * - Real Estate & High-Ticket Services
 * - Healthcare & Clinics
 * - B2B SaaS & Agencies
 */

const db = require('../db');
const auth = require('./auth');
const settings = require('./settings');

// Standard SaaS Pricing Plans
const SAAS_PLANS = [
  {
    planCode: 'STARTER',
    name: 'Starter Growth',
    monthlyPriceINR: 4999,
    annualPriceINR: 47990,
    tagline: 'Ideal for emerging brands launching direct Meta ad campaigns.',
    features: [
      '1 Connected Meta Business Ad Account',
      'Facebook & Instagram Feed & Stories',
      'Instant Lead Form & Conversion Tracking',
      'Deterministic 100-pt Lead Scoring Engine',
      'Weekly Report Export (CSV / PDF)',
      'Up to ₹50,000 monthly ad spend management'
    ],
    recommendedFor: 'Solo founders & new brand launches'
  },
  {
    planCode: 'PRO',
    name: 'Performance Pro',
    monthlyPriceINR: 8999,
    annualPriceINR: 86390,
    isPopular: true,
    tagline: 'Engineered for scaling businesses requiring precision dayparting & reels.',
    features: [
      '3 Connected Meta Ad Accounts (FB Pages + IG Accounts)',
      '9:16 Vertical AI Video Ad Studio & Reels Safe Zones',
      'Multi-Product Carousel Gallery Publisher',
      'Peak Commerce Dayparting Matrix (Hourly Pacing)',
      'Algorithmic CPQL-Weighted Budget Rebalancer',
      'Automated Retargeting Workflows (Drop-offs & Video Viewers)',
      'Up to ₹2,50,000 monthly ad spend management'
    ],
    recommendedFor: 'Growing D2C brands, E-commerce, & Fast-growth agencies'
  },
  {
    planCode: 'ENTERPRISE',
    name: 'Enterprise Omnichannel',
    monthlyPriceINR: 19999,
    annualPriceINR: 191990,
    tagline: 'Complete marketing & automation suite with custom domains & white-labeling.',
    features: [
      'Unlimited Meta Ad Accounts & Brand Portals',
      'Omnichannel Suite (Meta CTWA + WhatsApp Bot Funnel)',
      'Full 7-Stage ZKLeadsFlow CRM Pipeline & Sales Routing',
      'Custom White-Label Domain (CNAME portal.yourbrand.com)',
      'Closed-Loop Conversions API (CAPI) Optimization',
      'Dedicated Customer Success & Strategy Manager',
      'Unlimited monthly ad spend management'
    ],
    recommendedFor: 'EdTech academies, Real estate developers, & Healthcare networks'
  }
];

// Multi-Industry Domain Catalog
const INDUSTRY_DOMAINS = [
  {
    id: 'D2C_ECOMMERCE',
    name: 'D2C E-Commerce & Retail',
    description: 'Physical products, herbal care, apparel, jewelry & direct-to-consumer storefronts.',
    defaultClientType: 'META_ADS_ONLY',
    suggestedObjectives: ['Sales', 'Traffic', 'Engagement'],
    defaultPlacements: ['Instagram Reels', 'Facebook Feed', 'Instagram Shop'],
    exampleCampaign: 'Hero Product AI Video Reel & 4-Product Carousel'
  },
  {
    id: 'EDTECH_COACHING',
    name: 'Education / Online Learning',
    description: 'Online learning, career training, academies, coaching, masterclasses and student enrollment.',
    defaultClientType: 'META_ADS_WHATSAPP',
    suggestedObjectives: ['Leads', 'Engagement'],
    defaultPlacements: ['Click-to-WhatsApp', 'Instagram Feed', 'Facebook Feed'],
    exampleCampaign: 'RTA Online Career Development — Lead-to-Enrollment Funnel',
    scenarioId: 'RTA_EDUCATION_ONLINE_LEARNING'
  },
  {
    id: 'REAL_ESTATE',
    name: 'Real Estate & Property Development',
    description: 'Residential apartments, luxury villas, commercial plots & site visit bookings.',
    defaultClientType: 'META_ADS_ONLY',
    suggestedObjectives: ['Leads'],
    defaultPlacements: ['Instant Forms', 'Instagram Feed', 'Facebook Feed'],
    exampleCampaign: 'Site Visit Consultation & Verified Lead Qualified Scoring'
  },
  {
    id: 'TOURISM_TRAVEL',
    name: 'Tours, Travel & Experiences',
    description: 'Tour operators, local experiences, guided travel, custom itineraries and booking enquiries.',
    defaultClientType: 'META_ADS_WHATSAPP',
    suggestedObjectives: ['Leads', 'Messages', 'Sales'],
    defaultPlacements: ['Instagram Reels', 'Instagram Feed', 'Facebook Feed'],
    exampleCampaign: 'Travel Enquiry, Itinerary Consultation & Booking'
  },
  {
    id: 'HEALTHCARE_WELLNESS',
    name: 'Healthcare, Clinics & Wellness',
    description: 'Ayurvedic wellness, dental clinics, specialty doctors & consultation booking.',
    defaultClientType: 'META_ADS_ONLY',
    suggestedObjectives: ['Leads', 'Traffic'],
    defaultPlacements: ['Facebook Feed', 'Instagram Stories', 'Instant Forms'],
    exampleCampaign: 'Specialist Consultation & Location Radius Targeting'
  },
  {
    id: 'HOMECARE_AGENCY',
    name: 'Home Care & Home Nursing Agency',
    description: 'Cook, Baby Care, Maid, Elderly Care, Home Nursing, part-time Physiotherapy & caregiver recruitment.',
    defaultClientType: 'META_ADS_WHATSAPP',
    suggestedObjectives: ['Leads', 'Messages'],
    defaultPlacements: ['Click-to-WhatsApp', 'Facebook Feed', 'Instagram Feed'],
    exampleCampaign: 'Homecare Service Enquiry & Caregiver Job Seeker Registration'
  },
  {
    id: 'B2B_SAAS_AGENCY',
    name: 'B2B SaaS, Agency & Professional Services',
    description: 'Software platforms, marketing agencies, B2B consulting & corporate solutions.',
    defaultClientType: 'META_ADS_ONLY',
    suggestedObjectives: ['Leads', 'Traffic'],
    defaultPlacements: ['Facebook Feed', 'Instagram Feed', 'Desktop Placements'],
    exampleCampaign: 'Product Demo Request & Closed-Loop CAPI Lead Attribution'
  }
];

// RTA-style education journey seeded only for new EdTech/online-learning clients.
const RTA_EDUCATION_ONLINE_LEARNING_SCENARIO = {
  id: 'RTA_EDUCATION_ONLINE_LEARNING',
  name: 'Online Career Development Platform',
  sourceProject: 'RTA',
  summary: 'Generate qualified leads, nurture them with automation, and turn them into enrolled students.',
  audienceSegments: [
    {
      id: 'FRESHERS_STUDENTS',
      name: 'Freshers / Students',
      description: 'Career development, job readiness and recruitment opportunities.',
      ageMin: 18,
      ageMax: 26,
      campaignName: 'Freshers & Students — Free Career Webinar',
      objective: 'OUTCOME_ENGAGEMENT',
      adDestination: 'click_to_whatsapp',
      headline: 'Build your career in recruitment',
      primaryText: 'Join a free career webinar for freshers and students. Learn recruitment skills, get job-ready and explore career opportunities. Message us to register.',
    },
    {
      id: 'EXPERIENCED_JOB_SEEKERS',
      name: 'Experienced Professionals / Job Seekers',
      description: 'Career growth, skill development and better employment opportunities.',
      ageMin: 22,
      ageMax: 45,
      campaignName: 'Experienced Professionals — Career Growth Webinar',
      objective: 'OUTCOME_ENGAGEMENT',
      adDestination: 'click_to_whatsapp',
      headline: 'Grow your career in talent acquisition',
      primaryText: 'Explore career growth and better employment opportunities in talent acquisition. Join a free career webinar and message us to reserve your place.',
    },
  ],
  funnel: [
    { id: 'META_ADS', label: 'Meta Ads', detail: 'Facebook and Instagram campaign entry', workflow: 'META_CAMPAIGN' },
    { id: 'LEAD_GENERATION', label: 'Lead Generation', detail: 'Capture lead details and campaign source', workflow: 'WF-01' },
    { id: 'WHATSAPP', label: 'WhatsApp', detail: 'Start the opted-in conversation', workflow: 'WHATSAPP_ENTRY' },
    { id: 'AI_AUTOMATION', label: 'AI Agency Automation', detail: 'Route intent and automate responses', workflow: 'WORKFLOW_ROUTER' },
    { id: 'QUALIFICATION', label: 'Qualification', detail: 'Identify student, fresher or experienced track', workflow: 'WF-02' },
    { id: 'WEBINAR_REGISTRATION', label: 'Free Webinar Registration', detail: 'Register for the next career webinar', workflow: 'WF-03A / WF-03B' },
    { id: 'WEBINAR_REMINDERS', label: 'Webinar Reminders', detail: 'Send scheduled attendance reminders', workflow: 'WF-06–WF-10' },
    { id: 'WEBINAR_ATTENDANCE', label: 'Webinar Attendance', detail: 'Record attended and no-show outcomes', workflow: 'WF-12' },
    { id: 'NURTURE', label: 'Nurturing / Follow-up', detail: 'Follow up after the webinar based on engagement', workflow: 'WF-13A / WF-13B' },
    { id: 'COUNSELLING', label: 'Counselling', detail: 'Route qualified prospects to a counsellor', workflow: 'WF-19' },
    { id: 'COURSE_ENROLLMENT', label: 'Course Enrollment', detail: 'Verify enrollment and start student onboarding', workflow: 'WF-14 / WF-15' },
  ],
};

function buildEducationStarterCampaigns(brandName, tenantCode) {
  return RTA_EDUCATION_ONLINE_LEARNING_SCENARIO.audienceSegments.map((segment) => ({
    id: `camp_${tenantCode}_${segment.id.toLowerCase()}_${Date.now()}`,
    name: `${brandName} — ${segment.campaignName}`,
    stream: 'GENERAL',
    scenarioId: RTA_EDUCATION_ONLINE_LEARNING_SCENARIO.id,
    audienceSegmentId: segment.id,
    audienceSegmentName: segment.name,
    audienceDescription: segment.description,
    objective: segment.objective,
    adDestination: segment.adDestination,
    callToAction: 'SEND_WHATSAPP_MESSAGE',
    platforms: ['Facebook', 'Instagram'],
    dailyBudget: 500,
    durationDays: 14,
    locations: 'India',
    ageMin: segment.ageMin,
    ageMax: segment.ageMax,
    gender: 'ALL',
    audienceExpansion: true,
    headline: segment.headline,
    primaryText: segment.primaryText,
    destinationUrl: '',
    prefilledMessage: `Hi ${brandName}, I would like to join the free career development webinar.`,
    greeting: `Welcome to ${brandName}! Are you a student/fresher or an experienced professional looking to grow your career?`,
    icebreakers: [
      { text: 'I am a fresher / student', workflowTemplate: 'WF-03A', workflowBlock: 'direct_register' },
      { text: 'I am an experienced professional', workflowTemplate: 'WF-03B', workflowBlock: 'direct_register' },
    ],
    status: 'DRAFT',
    createdAt: new Date().toISOString(),
  }));
}

class SaaSOnboardingEngine {
  /**
   * Returns list of available SaaS pricing plans.
   */
  async getPlans() {
    const plans = require('./saas-subscriptions');
    const activePlans = await plans.listPlans();
    return {
      success: true,
      source: 'SUBSCRIPTION_CATALOG',
      plans: activePlans.map(({ code, name, description, monthlyPrice, annualPrice, trialDays, maxUsers, maxClients, maxAdAccounts, agencyPlan, features }) => ({
        code, planCode: code, name, description, tagline: description,
        monthlyPrice, annualPrice, monthlyPriceINR: monthlyPrice, annualPriceINR: annualPrice,
        trialDays, maxUsers, maxClients, maxAdAccounts, agencyPlan, features,
      })),
    };
  }

  /**
   * Returns list of supported industries with domain templates.
   */
  getIndustries() {
    return {
      success: true,
      industries: INDUSTRY_DOMAINS
    };
  }

  /**
   * Registers a new tenant and client admin user.
   */
  async registerClient({
    brandName,
    fullName = '',
    email,
    password,
    phone = '',
    industry = 'D2C_ECOMMERCE',
    clientType = 'META_ADS_ONLY',
    planCode = 'FREE',
    monthlyBudget = 25000,
    websiteUrl = ''
  } = {}) {
    if (!brandName || !brandName.trim()) {
      throw Object.assign(new Error('Brand or Company Name is required.'), { status: 400 });
    }
    if (!email || !email.trim() || !email.includes('@')) {
      throw Object.assign(new Error('Valid business email address is required.'), { status: 400 });
    }
    if (!password || password.length < 6) {
      throw Object.assign(new Error('Password must be at least 6 characters.'), { status: 400 });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check if user already exists
    const existingUser = await db.query('SELECT id FROM admin_users WHERE email = $1', [cleanEmail]);
    if (existingUser.rows && existingUser.rows.length > 0) {
      throw Object.assign(new Error('An account with this email address already exists. Please sign in.'), { status: 409 });
    }

    // Generate unique tenant code
    const slug = brandName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'client';
    const suffix = Math.random().toString(36).slice(2, 6);
    const tenantId = `cli_${slug}_${suffix}`;
    const tenantCode = `${slug}_${suffix}`;

    const indObj = INDUSTRY_DOMAINS.find(i => i.id === industry) || INDUSTRY_DOMAINS[0];
    industry = indObj.id;
    const subscriptionPlans = require('./saas-subscriptions');
    const selectedPlan = (await subscriptionPlans.listPlans()).find(plan => plan.code === String(planCode || '').toUpperCase());
    if (!selectedPlan) throw Object.assign(new Error('Select an active plan from the current pricing catalog.'), { status: 400, code: 'PLAN_NOT_AVAILABLE' });
    const planObj = {
      planCode: selectedPlan.code, name: selectedPlan.name, monthlyPriceINR: selectedPlan.monthlyPrice,
      annualPriceINR: selectedPlan.annualPrice, trialDays: selectedPlan.trialDays,
    };
    const educationScenario = industry === 'EDTECH_COACHING'
      ? RTA_EDUCATION_ONLINE_LEARNING_SCENARIO
      : null;
    if (educationScenario) clientType = 'META_ADS_WHATSAPP';

    // 1. Insert into tenants table
    const tenantInsertSql = `
      INSERT INTO tenants (
        id, name, code, industry, contact_person, email, phone, plan, status,
        monthly_budget, client_type, brand_company_name, brand_tagline,
        custom_domain, meta_status, aisensy_status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW(), NOW())
      RETURNING *
    `;
    const tenantValues = [
      tenantId,
      brandName.trim(),
      tenantCode,
      industry,
      brandName.trim(),
      cleanEmail,
      phone || '+919876543210',
      planObj.name,
      'ACTIVE',
      parseFloat(monthlyBudget) || 25000,
      clientType,
      brandName.trim(),
      `Precision Marketing Powered by ZKMetaAds Engine (${indObj.name})`,
      websiteUrl ? new URL(websiteUrl.startsWith('http') ? websiteUrl : `https://${websiteUrl}`).hostname : `${tenantCode}.marketingportal.in`,
      'NOT_CONNECTED',
      clientType === 'META_ADS_WHATSAPP' ? 'ACTIVE' : 'NOT_REQUIRED'
    ];

    const tenantRes = await db.query(tenantInsertSql, tenantValues);
    const newTenant = tenantRes.rows[0];

    // 2. Hash password and insert into admin_users table
    const passwordHash = auth.hashPassword(password);
    const userInsertSql = `
      INSERT INTO admin_users (
        email, password_hash, full_name, role, tenant_id, status, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING id, email, full_name, role, tenant_id, status
    `;
    const userValues = [
      cleanEmail,
      passwordHash,
      String(fullName || '').trim() || `${brandName.trim()} Admin`,
      'CLIENT_ADMIN',
      tenantId,
      'ACTIVE'
    ];

    const userRes = await db.query(userInsertSql, userValues);
    const newUser = userRes.rows[0];

    await subscriptionPlans.assignSubscription(tenantId, {
      planCode: selectedPlan.code,
      billingInterval: 'monthly',
      status: selectedPlan.trialDays > 0 ? 'TRIALING' : 'ACTIVE',
      lastPaymentStatus: selectedPlan.trialDays > 0 ? 'TRIAL_STARTED' : 'NOT_REQUIRED',
    });

    // 3. Generate isolated clean workspace defaults & initial campaign for their chosen industry
    const initialStream = industry === 'HOMECARE_AGENCY'
      ? 'HOME_CARE'
      : (clientType === 'META_ADS_WHATSAPP' ? 'GENERAL' : 'CATALOG');
    const initialCampaigns = educationScenario
      ? buildEducationStarterCampaigns(brandName.trim(), tenantCode)
      : [
      {
        id: `camp_${tenantCode}_launch_${Date.now()}`,
        name: `${brandName.trim()} - Initial Launch Campaign (${indObj.name})`,
        stream: initialStream,
        objective: indObj.suggestedObjectives[0] || 'Sales',
        platforms: ['Facebook', 'Instagram'],
        dailyBudget: 1000,
        durationDays: 14,
        headline: `Welcome to ${brandName.trim()}`,
        primaryText: `Explore top offerings from ${brandName.trim()}. Book online or chat with us today!`,
        destinationUrl: websiteUrl || `https://${newTenant.custom_domain}`,
        callToAction: clientType === 'META_ADS_WHATSAPP' ? 'SEND_WHATSAPP_MESSAGE' : 'SHOP_NOW',
        status: 'READY_FOR_TEST',
        createdAt: new Date().toISOString()
      }
    ];
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, initialCampaigns);
    await settings.setValue(`ad_audiences_${tenantId}`, []);
    await settings.setValue(`ad_plans_${tenantId}`, {
      [initialStream]: {
        campaignName: `${brandName.trim()} Primary Campaign`,
        objective: educationScenario ? 'OUTCOME_ENGAGEMENT' : (indObj.suggestedObjectives[0] || 'Engagement'),
        performanceGoal: clientType === 'META_ADS_WHATSAPP' ? 'Maximise number of conversations' : 'Maximise conversions',
        audienceType: 'Public',
        customAudiences: '',
        locations: 'India',
        ageMin: 18,
        ageMax: 55,
        gender: 'All',
        platforms: ['Instagram', 'Facebook'],
        dailyBudget: 1000,
        durationDays: 14,
        primaryText: `Explore top offerings from ${brandName.trim()}.`,
        headline: `Welcome to ${brandName.trim()}`,
        prefilledMessage: `Hi ${brandName.trim()}, I saw your ad and would like more details.`,
        greeting: `Welcome to ${brandName.trim()}! How can we help you today?`,
        icebreakerName: `${brandName.trim()} Starter Icebreakers`,
        icebreakers: [
          { text: 'Explore services & pricing', workflowTemplate: '', workflowBlock: '' },
          { text: 'Talk to a specialist', workflowTemplate: '', workflowBlock: '' },
        ],
      },
    });
    await settings.setValue(`client_scenario_${tenantId}`, educationScenario);
    await settings.setValue(`workflows_${tenantId}`, []);
    await settings.setValue(`templates_${tenantId}`, []);

    // 4. Sign JWT token for immediate access
    const token = auth.signJwt({
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.full_name,
      role: newUser.role,
      tenantId: newTenant.id
    });

    return {
      success: true,
      message: `Congratulations! ${brandName} workspace created successfully on the ${planObj.name} plan.`,
      tenant: {
        id: newTenant.id,
        code: newTenant.code,
        name: newTenant.name,
        plan: newTenant.plan,
        industry: indObj.name,
        clientType: newTenant.client_type,
        customDomain: newTenant.custom_domain
      },
      scenario: educationScenario,
      user: {
        id: newUser.id,
        email: newUser.email,
        fullName: newUser.full_name,
        role: newUser.role
      },
      token,
      redirectUrl: `/client/admin?tenant=${encodeURIComponent(newTenant.id)}&onboarding=1`
    };
  }
}

const engine = new SaaSOnboardingEngine();
engine.getScenarioForIndustry = (industry) => industry === 'EDTECH_COACHING' ? RTA_EDUCATION_ONLINE_LEARNING_SCENARIO : null;
engine.buildEducationStarterCampaigns = buildEducationStarterCampaigns;

module.exports = engine;
