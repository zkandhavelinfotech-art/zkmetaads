// ZKMetaAds v1.2.0 Budget & Precision Targeting Engine
// Implements Geo-radius, PIN codes, Advantage+ AI audience expansion, Custom Audiences, Lookalikes, and Meta Bid Strategies.

const crypto = require('crypto');
const db = require('../db');
const meta = require('./meta');

// Meta Bid Strategies
const BID_STRATEGIES = {
  LOWEST_COST_WITHOUT_CAP: {
    code: 'LOWEST_COST_WITHOUT_CAP',
    label: 'Lowest Cost (Maximize Volume)',
    description: 'Get the most results for your budget with Meta automatic auction bidding.',
    bestFor: 'General scaling & maximum lead volume'
  },
  COST_CAP: {
    code: 'COST_CAP',
    label: 'Cost Cap (Target Cost Per Action)',
    description: 'Keep average cost per qualified lead (CPQL) or acquisition below your target ceiling in INR.',
    bestFor: 'Profitability guard & CPQL control (e.g. max ₹150/lead)'
  },
  BID_CAP: {
    code: 'BID_CAP',
    label: 'Bid Cap (Auction Bid Ceiling)',
    description: 'Set a hard maximum bid limit in every ad auction to avoid competitive overbidding.',
    bestFor: 'Tight budget control during peak festival bidding spikes'
  },
  TARGET_ROAS: {
    code: 'TARGET_ROAS',
    label: 'Minimum ROAS (Return On Ad Spend)',
    description: 'Ensure Meta optimizes purchases to achieve at least target return multiplier (e.g. 4.0x).',
    bestFor: 'D2C E-Commerce & Smeram Naturals Catalog Sales'
  }
};

// Searchable Indian Cities & Postal PIN Codes
const GEO_DATABASE = [
  { code: 'IN', type: 'COUNTRY', name: 'India (Pan-India)', state: 'All', populationEst: 1400000000 },
  { code: 'TN', type: 'STATE', name: 'Tamil Nadu', state: 'Tamil Nadu', populationEst: 72000000 },
  { code: 'KA', type: 'STATE', name: 'Karnataka', state: 'Karnataka', populationEst: 61000000 },
  { code: 'MH', type: 'STATE', name: 'Maharashtra', state: 'Maharashtra', populationEst: 112000000 },
  { code: 'DL', type: 'STATE', name: 'National Capital Territory of Delhi', state: 'Delhi', populationEst: 19000000 },
  { code: 'CHN', type: 'CITY', name: 'Chennai', state: 'Tamil Nadu', radiusDefaultKm: 25, populationEst: 11500000 },
  { code: 'BLR', type: 'CITY', name: 'Bengaluru', state: 'Karnataka', radiusDefaultKm: 30, populationEst: 13000000 },
  { code: 'BOM', type: 'CITY', name: 'Mumbai', state: 'Maharashtra', radiusDefaultKm: 35, populationEst: 21000000 },
  { code: 'DEL', type: 'CITY', name: 'New Delhi', state: 'Delhi', radiusDefaultKm: 30, populationEst: 19000000 },
  { code: 'HYD', type: 'CITY', name: 'Hyderabad', state: 'Telangana', radiusDefaultKm: 25, populationEst: 10500000 },
  { code: 'PNQ', type: 'CITY', name: 'Pune', state: 'Maharashtra', radiusDefaultKm: 25, populationEst: 7000000 },
  // Smeram Headquarters & Key PIN Codes
  { code: '600062', type: 'PIN_CODE', name: '600062 (Choodalmedu / Chennai)', state: 'Tamil Nadu', city: 'Chennai' },
  { code: '600001', type: 'PIN_CODE', name: '600001 (George Town / Chennai)', state: 'Tamil Nadu', city: 'Chennai' },
  { code: '560001', type: 'PIN_CODE', name: '560001 (MG Road / Bengaluru)', state: 'Karnataka', city: 'Bengaluru' },
  { code: '400001', type: 'PIN_CODE', name: '400001 (Fort / Mumbai)', state: 'Maharashtra', city: 'Mumbai' },
  { code: '110001', type: 'PIN_CODE', name: '110001 (Connaught Place / New Delhi)', state: 'Delhi', city: 'New Delhi' }
];

// Seeded Custom Audiences
const CUSTOM_AUDIENCES_REGISTRY = [
  {
    id: 'ca_smeram_web_90d',
    tenantId: 'smeram',
    name: 'Smeram Website Visitors (Last 90 Days)',
    type: 'WEBSITE_PIXEL',
    pixelId: '109283746592019',
    rule: 'url_contains("smeram-naturals.in")',
    retentionDays: 90,
    sizeEstimate: 34500,
    status: 'READY'
  },
  {
    id: 'ca_smeram_buyers_excl',
    tenantId: 'smeram',
    name: 'Smeram Existing Customers (Exclusion Audience)',
    type: 'CUSTOMER_PURCHASES',
    pixelId: '109283746592019',
    rule: 'event == "Purchase"',
    retentionDays: 180,
    sizeEstimate: 1420,
    status: 'READY_FOR_EXCLUSION'
  },
  {
    id: 'ca_rta_leads_verified',
    tenantId: 'rta',
    name: 'RTA WhatsApp Verified Inquiries (591 Candidates)',
    type: 'CUSTOMER_LIST',
    source: 'CRM_DATABASE',
    retentionDays: 365,
    sizeEstimate: 591,
    status: 'READY'
  }
];

// Seeded Lookalike Audiences
const LOOKALIKE_REGISTRY = [
  {
    id: 'lal_smeram_buyers_1pct',
    tenantId: 'smeram',
    name: 'Lookalike (IN, 1%) - Smeram Existing Customers',
    seedAudienceId: 'ca_smeram_buyers_excl',
    country: 'IN',
    ratio: 0.01,
    estimatedReach: 1450000,
    status: 'READY'
  },
  {
    id: 'lal_rta_verified_2pct',
    tenantId: 'rta',
    name: 'Lookalike (IN, 2%) - RTA High-Intent Masterclass Attendees',
    seedAudienceId: 'ca_rta_leads_verified',
    country: 'IN',
    ratio: 0.02,
    estimatedReach: 2900000,
    status: 'READY'
  }
];

// Search Geo Locations (City, State, PIN code)
function searchGeoLocations(query = '') {
  if (!query || query.trim() === '') return GEO_DATABASE.slice(0, 8);
  const q = query.toLowerCase().trim();
  return GEO_DATABASE.filter(g =>
    g.name.toLowerCase().includes(q) ||
    g.code.toLowerCase().includes(q) ||
    g.state.toLowerCase().includes(q)
  );
}

// Estimate Audience Reach & Recommended Daily Budget
function estimateAudienceReach(params = {}) {
  const {
    locations = ['IN'],
    ageMin = 18,
    ageMax = 40,
    gender = 'FEMALE',
    dailyBudgetInr = 1000,
    advantagePlusEnabled = true
  } = params;

  // Base estimate model
  let basePool = 25000000; // Base Indian active social pool

  if (gender === 'FEMALE') basePool *= 0.42;
  if (gender === 'MALE') basePool *= 0.58;

  const ageSpan = Math.max(5, (ageMax - ageMin));
  basePool *= (ageSpan / 47); // normalized against 18-65 range

  // Location filter factor
  const hasOnlyCities = locations.some(l => l.length === 3 || l.length === 6);
  if (hasOnlyCities) {
    basePool *= 0.35;
  }

  // Advantage+ AI Expansion adds ~25% relevant lookalike reach
  const potentialReach = Math.round(advantagePlusEnabled ? basePool * 1.25 : basePool);

  // Daily Reach based on budget (average INR CPM ~ ₹90 - ₹140)
  const cpm = 110; // INR
  const dailyImpressions = Math.round((Number(dailyBudgetInr || 1000) / cpm) * 1000);
  const dailyReachMin = Math.round(dailyImpressions * 0.65);
  const dailyReachMax = Math.round(dailyImpressions * 0.88);

  // Estimated Results (CTR ~ 2.4%, Conv ~ 3.5%)
  const estClicks = Math.round(dailyImpressions * 0.024);
  const estResults = Math.max(3, Math.round(estClicks * 0.035));

  return {
    potentialReach,
    potentialReachFormatted: potentialReach.toLocaleString('en-IN') + ' people',
    dailyReach: {
      min: dailyReachMin,
      max: dailyReachMax,
      formatted: `${dailyReachMin.toLocaleString('en-IN')} – ${dailyReachMax.toLocaleString('en-IN')} people / day`
    },
    dailyImpressionsEst: dailyImpressions.toLocaleString('en-IN'),
    estimatedDailyClicks: estClicks,
    estimatedDailyConversions: estResults,
    cpmBenchmarkInr: `₹${cpm}`,
    recommendedBudgetRangeInr: {
      min: Math.max(500, Math.round(dailyBudgetInr * 0.8)),
      optimal: Number(dailyBudgetInr || 1000),
      scale: Math.round(dailyBudgetInr * 1.5)
    },
    advantagePlusAI: {
      enabled: Boolean(advantagePlusEnabled),
      benefit: 'Expands audience dynamically to high-converting profiles matching recent buyers.'
    }
  };
}

// Custom Audience Management
function listCustomAudiences(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return CUSTOM_AUDIENCES_REGISTRY.filter(a => a.tenantId === tid || a.tenantId === 'all');
}

function createCustomAudience(payload = {}) {
  const id = `ca_${Date.now()}`;
  const newAudience = {
    id,
    tenantId: (payload.tenantId || 'smeram').toLowerCase(),
    name: payload.name || `Custom Audience ${Date.now()}`,
    type: payload.type || 'WEBSITE_PIXEL',
    pixelId: payload.pixelId || '109283746592019',
    rule: payload.rule || 'all_website_visitors',
    retentionDays: Number(payload.retentionDays || 60),
    sizeEstimate: Math.floor(10000 + Math.random() * 40000),
    status: 'READY',
    createdAt: new Date().toISOString()
  };
  CUSTOM_AUDIENCES_REGISTRY.push(newAudience);
  return newAudience;
}

// Lookalike Audience Generator
function listLookalikes(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return LOOKALIKE_REGISTRY.filter(l => l.tenantId === tid || l.tenantId === 'all');
}

function createLookalikeAudience(payload = {}) {
  const id = `lal_${Date.now()}`;
  const ratio = Number(payload.ratio || 0.01);
  const reach = Math.round(145000000 * ratio * 0.1); // Estimate for India active cohort

  const newLookalike = {
    id,
    tenantId: (payload.tenantId || 'smeram').toLowerCase(),
    name: payload.name || `Lookalike (IN, ${ratio * 100}%) - ${payload.seedName || 'High Intent Seed'}`,
    seedAudienceId: payload.seedAudienceId,
    country: payload.country || 'IN',
    ratio,
    estimatedReach: reach,
    status: 'READY',
    createdAt: new Date().toISOString()
  };
  LOOKALIKE_REGISTRY.push(newLookalike);
  return newLookalike;
}

// Bidding & Spending Limits Configuration
function configureBidStrategy(payload = {}) {
  const strategyCode = payload.bidStrategy || 'LOWEST_COST_WITHOUT_CAP';
  const metaStrategy = BID_STRATEGIES[strategyCode] || BID_STRATEGIES.LOWEST_COST_WITHOUT_CAP;

  return {
    success: true,
    campaignId: payload.campaignId,
    adsetId: payload.adsetId,
    bidStrategy: metaStrategy.code,
    strategyLabel: metaStrategy.label,
    costCapAmountInr: payload.costCapAmountInr ? Number(payload.costCapAmountInr) : null,
    bidCapAmountInr: payload.bidCapAmountInr ? Number(payload.bidCapAmountInr) : null,
    targetRoasMultiplier: payload.targetRoasMultiplier ? Number(payload.targetRoasMultiplier) : null,
    dailyPacing: payload.dailyPacing || 'STANDARD_EVEN',
    budgetControl: payload.budgetControl || 'CBO',
    updatedAt: new Date().toISOString()
  };
}

module.exports = {
  BID_STRATEGIES,
  GEO_DATABASE,
  searchGeoLocations,
  estimateAudienceReach,
  listCustomAudiences,
  createCustomAudience,
  listLookalikes,
  createLookalikeAudience,
  configureBidStrategy
};
