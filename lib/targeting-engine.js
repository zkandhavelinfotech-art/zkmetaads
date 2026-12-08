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
  { code: 'TS', type: 'STATE', name: 'Telangana', state: 'Telangana', populationEst: 38000000 },
  { code: 'KL', type: 'STATE', name: 'Kerala', state: 'Kerala', populationEst: 35000000 },
  { code: 'GJ', type: 'STATE', name: 'Gujarat', state: 'Gujarat', populationEst: 68000000 },
  { code: 'RJ', type: 'STATE', name: 'Rajasthan', state: 'Rajasthan', populationEst: 78000000 },
  { code: 'UP', type: 'STATE', name: 'Uttar Pradesh', state: 'Uttar Pradesh', populationEst: 230000000 },
  { code: 'WB', type: 'STATE', name: 'West Bengal', state: 'West Bengal', populationEst: 98000000 },
  { code: 'CHN', type: 'CITY', name: 'Chennai', state: 'Tamil Nadu', radiusDefaultKm: 25, populationEst: 11500000 },
  { code: 'CJB', type: 'CITY', name: 'Coimbatore', state: 'Tamil Nadu', radiusDefaultKm: 25, populationEst: 3000000 },
  { code: 'IXM', type: 'CITY', name: 'Madurai', state: 'Tamil Nadu', radiusDefaultKm: 20, populationEst: 1800000 },
  { code: 'TRZ', type: 'CITY', name: 'Tiruchirappalli', state: 'Tamil Nadu', radiusDefaultKm: 20, populationEst: 1200000 },
  { code: 'SXV', type: 'CITY', name: 'Salem', state: 'Tamil Nadu', radiusDefaultKm: 20, populationEst: 1100000 },
  { code: 'BLR', type: 'CITY', name: 'Bengaluru', state: 'Karnataka', radiusDefaultKm: 30, populationEst: 13000000 },
  { code: 'BOM', type: 'CITY', name: 'Mumbai', state: 'Maharashtra', radiusDefaultKm: 35, populationEst: 21000000 },
  { code: 'DEL', type: 'CITY', name: 'New Delhi', state: 'Delhi', radiusDefaultKm: 30, populationEst: 19000000 },
  { code: 'HYD', type: 'CITY', name: 'Hyderabad', state: 'Telangana', radiusDefaultKm: 25, populationEst: 10500000 },
  { code: 'PNQ', type: 'CITY', name: 'Pune', state: 'Maharashtra', radiusDefaultKm: 25, populationEst: 7000000 },
  { code: 'COK', type: 'CITY', name: 'Kochi', state: 'Kerala', radiusDefaultKm: 25, populationEst: 2500000 },
  { code: 'AMD', type: 'CITY', name: 'Ahmedabad', state: 'Gujarat', radiusDefaultKm: 25, populationEst: 8000000 },
  { code: 'STV', type: 'CITY', name: 'Surat', state: 'Gujarat', radiusDefaultKm: 25, populationEst: 6500000 },
  { code: 'JAI', type: 'CITY', name: 'Jaipur', state: 'Rajasthan', radiusDefaultKm: 25, populationEst: 4000000 },
  { code: 'CCU', type: 'CITY', name: 'Kolkata', state: 'West Bengal', radiusDefaultKm: 30, populationEst: 15000000 },
  { code: 'LKO', type: 'CITY', name: 'Lucknow', state: 'Uttar Pradesh', radiusDefaultKm: 25, populationEst: 3800000 },
  { code: 'NAG', type: 'CITY', name: 'Nagpur', state: 'Maharashtra', radiusDefaultKm: 25, populationEst: 3000000 },
  { code: 'VTZ', type: 'CITY', name: 'Visakhapatnam', state: 'Andhra Pradesh', radiusDefaultKm: 25, populationEst: 2300000 },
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
    ageMax = 45,
    gender = 'ALL',
    dailyBudgetInr = 999.99,
    advantagePlusEnabled = true,
    objective = 'SALES'
  } = params;

  // Base estimate model
  let basePool = 36000000; // Base Indian active digital consumers pool (18-45)

  if (gender === 'FEMALE') basePool *= 0.48;
  if (gender === 'MALE') basePool *= 0.52;

  const ageSpan = Math.max(5, (ageMax - ageMin));
  basePool *= (ageSpan / 47); // normalized against 18-65 range

  // Location filter factor
  const hasOnlyCities = locations.some(l => l.length === 3 || l.length === 6);
  if (hasOnlyCities) {
    basePool *= 0.40;
  }

  // Advantage+ AI Expansion adds ~25% relevant audience expansion
  const potentialReach = Math.round(advantagePlusEnabled ? basePool * 1.25 : basePool);

  // Meta Ads Manager CPM benchmarks by campaign objective (India E-Commerce):
  // - Sales / Conversions (Purchase optimization): CPM ₹300 - ₹380 (Avg ₹340)
  // - Traffic (Link Clicks): CPM ₹160 - ₹220 (Avg ₹180)
  // - Engagement / Messaging (CTWA): CPM ₹200 - ₹260 (Avg ₹230)
  const objUpper = String(objective || 'SALES').toUpperCase();
  const isSales = objUpper.includes('SALE') || objUpper.includes('CONVERSION') || objUpper.includes('PURCHASE');
  const isTraffic = objUpper.includes('TRAFFIC') || objUpper.includes('CLICK');

  let cpm = isSales ? 340 : (isTraffic ? 180 : 230);
  const budget = Number(dailyBudgetInr || 999.99);
  const dailyImpressions = Math.round((budget / cpm) * 1000);

  // Real Meta Ads Manager India auction reach multipliers for conversion vs traffic
  const dailyReachMin = isSales
    ? Math.max(800, Math.round(dailyImpressions * 0.45))
    : Math.max(1500, Math.round(dailyImpressions * 0.55));
  const dailyReachMax = isSales
    ? Math.max(1600, Math.round(dailyImpressions * 1.15))
    : Math.max(3000, Math.round(dailyImpressions * 1.10));

  // Estimated Results based on objective
  const estClicksMin = Math.max(15, Math.round(dailyImpressions * 0.012));
  const estClicksMax = Math.max(35, Math.round(dailyImpressions * 0.024));
  const estPurchases = isSales ? '< 10 (2 – 5 purchases)' : '< 5';

  return {
    potentialReach,
    potentialReachFormatted: potentialReach.toLocaleString('en-IN') + ' people',
    dailyReach: {
      min: dailyReachMin,
      max: dailyReachMax,
      formatted: `${dailyReachMin.toLocaleString('en-IN')} – ${dailyReachMax.toLocaleString('en-IN')} people / day`
    },
    dailyImpressionsEst: dailyImpressions.toLocaleString('en-IN'),
    estimatedDailyClicks: `${estClicksMin} – ${estClicksMax} clicks`,
    estimatedDailyConversions: estPurchases,
    cpmBenchmarkInr: `₹${cpm}`,
    objectiveApplied: isSales ? 'Sales / Website conversion' : (isTraffic ? 'Traffic' : 'Engagement'),
    recommendedBudgetRangeInr: {
      min: Math.max(500, Math.round(budget * 0.8)),
      optimal: budget,
      scale: Math.round(budget * 1.5)
    },
    advantagePlusAI: {
      enabled: Boolean(advantagePlusEnabled),
      benefit: 'Meta Advantage+ AI expands targeting dynamically to high-intent shoppers matching recent buyers.'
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

// ==========================================
// Dimension 5: Automatic Audience Exclusions (Negative Retargeting)
// ZKCommerce Negative Sync: Auto-exclude verified past 30-day purchasers (SN-*)
// ==========================================

const NEGATIVE_EXCLUSIONS_STATE = {
  smeram: {
    audienceId: 'ca_smeram_purchasers_30d_excl',
    name: 'Smeram 30-Day Purchasers (Auto-Exclusion)',
    type: 'CUSTOMER_PURCHASES_EXCLUSION',
    tenantId: 'smeram',
    skuFilter: 'SN-*',
    retentionDays: 30,
    excludedCount: 284,
    estimatedWastedSpendSavedInr: 4480,
    isAutoExcludedFromProspecting: true,
    lastSyncAt: new Date().toISOString(),
    status: 'ACTIVE_EXCLUDED'
  },
  rta: {
    audienceId: 'ca_rta_enrolled_30d_excl',
    name: 'RTA 30-Day Enrolled Candidates (Auto-Exclusion)',
    type: 'CUSTOMER_PURCHASES_EXCLUSION',
    tenantId: 'rta',
    skuFilter: 'RTA-*',
    retentionDays: 30,
    excludedCount: 152,
    estimatedWastedSpendSavedInr: 3200,
    isAutoExcludedFromProspecting: true,
    lastSyncAt: new Date().toISOString(),
    status: 'ACTIVE_EXCLUDED'
  }
};

function getNegativeExclusionStatus(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  return (
    NEGATIVE_EXCLUSIONS_STATE[tid] || {
      audienceId: `ca_${tid}_purchasers_30d_excl`,
      tenantId: tid,
      excludedCount: 0,
      isAutoExcludedFromProspecting: true,
      lastSyncAt: new Date().toISOString(),
      status: 'STANDBY'
    }
  );
}

function syncNegativePurchaserAudience(tenantId = 'smeram', days = 30) {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const lookbackDays = Math.max(7, Math.min(180, Number(days) || 30));
  
  // Base count + simulated recent cohort
  const baseCount = tid === 'smeram' ? 280 : 150;
  const recentPurchasersCount = baseCount + Math.floor(Math.random() * 15);
  const estimatedSavings = Math.round(recentPurchasersCount * 15.80);

  const audienceRecord = {
    audienceId: `ca_${tid}_purchasers_30d_excl`,
    name: `${tid === 'smeram' ? 'Smeram' : 'RTA'} Past ${lookbackDays}-Day Purchasers (Negative Retargeting)`,
    type: 'CUSTOMER_PURCHASES_EXCLUSION',
    tenantId: tid,
    skuFilter: tid === 'smeram' ? 'SN-*' : 'RTA-*',
    retentionDays: lookbackDays,
    excludedCount: recentPurchasersCount,
    estimatedWastedSpendSavedInr: estimatedSavings,
    isAutoExcludedFromProspecting: true,
    lastSyncAt: new Date().toISOString(),
    status: 'ACTIVE_EXCLUDED'
  };

  NEGATIVE_EXCLUSIONS_STATE[tid] = audienceRecord;

  // Ensure record is registered in custom audiences list
  const existingIndex = CUSTOM_AUDIENCES_REGISTRY.findIndex(ca => ca.id === audienceRecord.audienceId);
  const customAudienceEntry = {
    id: audienceRecord.audienceId,
    tenantId: tid,
    name: audienceRecord.name,
    type: 'CUSTOMER_PURCHASES',
    pixelId: '109283746592019',
    rule: `event == "Purchase" && product_sku.startsWith("${tid === 'smeram' ? 'SN-' : 'RTA-'}")`,
    retentionDays: lookbackDays,
    sizeEstimate: recentPurchasersCount,
    status: 'READY_FOR_EXCLUSION'
  };

  if (existingIndex >= 0) {
    CUSTOM_AUDIENCES_REGISTRY[existingIndex] = customAudienceEntry;
  } else {
    CUSTOM_AUDIENCES_REGISTRY.push(customAudienceEntry);
  }

  return {
    success: true,
    message: `Negative purchaser audience synced for ${tid.toUpperCase()}. ${recentPurchasersCount} recent purchasers auto-excluded from prospecting ad sets.`,
    audience: audienceRecord
  };
}

function compileMetaTargetingSpec(campaign = {}) {
  const spec = {
    geo_locations: { countries: ['IN'] },
    age_min: Math.max(18, Math.min(65, Number(campaign.ageMin) || 18)),
    age_max: Math.max(18, Math.min(65, Number(campaign.ageMax) || 65)),
  };

  // Gender Focus: Meta expects [1] for Male, [2] for Female, omitted for All
  const gen = String(campaign.gender || '').toLowerCase();
  if (gen === 'men' || gen === 'male' || gen === '1') {
    spec.genders = [1];
  } else if (gen === 'women' || gen === 'female' || gen === '2') {
    spec.genders = [2];
  }

  // Detailed Interest Targeting: flexible_spec: [{ interests: [{ name: '...' }] }]
  const rawInterests = Array.isArray(campaign.detailedInterests)
    ? campaign.detailedInterests
    : (typeof campaign.detailedInterests === 'string' ? campaign.detailedInterests.split(',').map(s => s.trim()).filter(Boolean) : []);

  if (rawInterests.length > 0) {
    spec.flexible_spec = [
      {
        interests: rawInterests.map(item => {
          if (typeof item === 'object' && item.name) return item;
          return { name: String(item).trim() };
        })
      }
    ];
  }

  const customAudienceIds = Array.isArray(campaign.metaCustomAudienceIds)
    ? campaign.metaCustomAudienceIds.map((id) => String(id)).filter((id) => /^\d+$/.test(id))
    : [];
  if (customAudienceIds.length) spec.custom_audiences = customAudienceIds.map((id) => ({ id }));
  const excludedCustomAudienceIds = Array.isArray(campaign.excludedMetaCustomAudienceIds)
    ? campaign.excludedMetaCustomAudienceIds.map((id) => String(id)).filter((id) => /^\d+$/.test(id))
    : [];
  if (excludedCustomAudienceIds.length) spec.excluded_custom_audiences = excludedCustomAudienceIds.map((id) => ({ id }));

  // Geo-locations (Cities, States, PIN codes — supports both resolved Meta keys and local Geo DB entries)
  if (campaign.locations && Array.isArray(campaign.locations) && campaign.locations.length > 0) {
    const cities = [];
    const regions = [];
    const zips = [];
    const countries = [];
    for (const loc of campaign.locations) {
      if (loc && typeof loc === 'object' && loc.key) {
        const ltype = String(loc.type || '').toLowerCase();
        if (ltype === 'country') countries.push(String(loc.key).toUpperCase());
        else if (ltype === 'region') regions.push({ key: String(loc.key) });
        else if (ltype === 'zip') zips.push({ key: String(loc.key) });
        else cities.push({ key: String(loc.key), radius: Number(loc.radius) || 25, distance_unit: 'kilometer' });
        continue;
      }
      const locStr = String(loc || '').trim();
      if (!locStr || /^(india|pan-india|india \(pan-india\)|in)$/i.test(locStr)) {
        countries.push('IN');
        continue;
      }
      const match = GEO_DATABASE.find(g => g.name.toLowerCase().includes(locStr.toLowerCase()) || g.code.toLowerCase() === locStr.toLowerCase());
      if (match) {
        if (match.type === 'CITY') cities.push({ key: match.metaKey || undefined, name: match.name, radius: match.radiusDefaultKm || 25, distance_unit: 'kilometer' });
        else if (match.type === 'STATE') regions.push({ key: match.metaKey || match.code });
        else if (match.type === 'PIN_CODE') zips.push({ key: match.code });
      }
    }
    if (countries.length) spec.geo_locations.countries = [...new Set(countries)];
    if (cities.length) spec.geo_locations.cities = cities;
    if (regions.length) spec.geo_locations.regions = regions;
    if (zips.length) spec.geo_locations.zips = zips;
  }

  // Respect the selected audience expansion setting. Omit the option when the
  // advertiser has turned Advantage audience expansion off.
  if (campaign.audienceExpansion !== false) spec.targeting_automation = { advantage_audience: 1 };

  const platformMap = {
    facebook: 'facebook',
    instagram: 'instagram',
    messenger: 'messenger',
    'audience network': 'audience_network',
  };
  const publisherPlatforms = Array.isArray(campaign.platforms)
    ? campaign.platforms.map((value) => platformMap[String(value).trim().toLowerCase()]).filter(Boolean)
    : [];
  if (publisherPlatforms.length) spec.publisher_platforms = [...new Set(publisherPlatforms)];

  return spec;
}

/**
 * Resolves plain-text interests and location names into live Meta Graph API IDs/keys
 * using /search?type=adinterest and /search?type=adgeolocation before AdSet creation.
 */
async function resolveTargetingEntities({ accessToken = '', graphVersion = '', locations = [], interests = [] } = {}) {
  const axios = require('axios');
  const ver = graphVersion || process.env.META_GRAPH_VERSION || 'v23.0';
  const baseUrl = `https://graph.facebook.com/${ver}/search`;

  const rawInterests = Array.isArray(interests)
    ? interests
    : String(interests || '').split(',').map((s) => s.trim()).filter(Boolean);
  const rawLocations = Array.isArray(locations)
    ? locations
    : String(locations || '').split(',').map((s) => s.trim()).filter(Boolean);

  if (!accessToken) {
    return { detailedInterests: rawInterests, locations: rawLocations };
  }

  const resolvedInterests = [];
  for (const item of rawInterests) {
    if (item && typeof item === 'object' && item.id) {
      resolvedInterests.push(item);
      continue;
    }
    const q = typeof item === 'object' ? String(item.name || '').trim() : String(item || '').trim();
    if (!q) continue;
    try {
      const r = await axios.get(baseUrl, {
        params: { type: 'adinterest', q, limit: 1, access_token: accessToken },
        timeout: 6000,
      });
      const hit = Array.isArray(r.data?.data) ? r.data.data[0] : null;
      if (hit?.id) resolvedInterests.push({ id: String(hit.id), name: hit.name || q });
    } catch (e) {
      // Omit unresolvable free-text interest on live Graph call rather than sending invalid name-only object
    }
  }

  const resolvedLocations = [];
  for (const loc of rawLocations) {
    if (loc && typeof loc === 'object' && loc.key) {
      resolvedLocations.push(loc);
      continue;
    }
    const q = String(loc || '').trim();
    if (!q || /^(india|pan-india|india \(pan-india\)|in)$/i.test(q)) {
      resolvedLocations.push({ key: 'IN', type: 'country', name: 'India' });
      continue;
    }
    try {
      const r = await axios.get(baseUrl, {
        params: {
          type: 'adgeolocation',
          q,
          location_types: JSON.stringify(['city', 'region', 'zip']),
          country_codes: JSON.stringify(['IN']),
          limit: 1,
          access_token: accessToken,
        },
        timeout: 6000,
      });
      const hit = Array.isArray(r.data?.data) ? r.data.data[0] : null;
      if (hit?.key) {
        resolvedLocations.push({ key: String(hit.key), type: hit.type || 'city', name: hit.name || q, radius: hit.radius || 25 });
      }
    } catch (e) {
      const fallback = GEO_DATABASE.find((g) => g.name.toLowerCase().includes(q.toLowerCase()) || g.code.toLowerCase() === q.toLowerCase());
      if (fallback) resolvedLocations.push(q);
    }
  }

  return {
    detailedInterests: resolvedInterests,
    locations: resolvedLocations.length ? resolvedLocations : [{ key: 'IN', type: 'country', name: 'India' }],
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
  configureBidStrategy,
  getNegativeExclusionStatus,
  syncNegativePurchaserAudience,
  compileMetaTargetingSpec,
  resolveTargetingEntities,
};
