/**
 * Google Ads Engine (REST API v19 + Best-Practice Presets & Analyzer)
 * Supports multi-tenant Google Ads readiness, OAuth + Developer Token config,
 * MCC / Customer ID discovery, GAQL campaign sync, and Search / Performance Max / YouTube creation.
 */

const axios = require('axios');
const settings = require('./settings');
const runtime = require('./runtime');
const metalogin = require('./metalogin');

const GOOGLE_ADS_API_VERSION = process.env.GOOGLE_ADS_API_VERSION || 'v19';
const GOOGLE_ADS_BASE = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}`;

const GOOGLE_ADS_PRESETS = {
  PERFORMANCE_MAX_SALES: {
    id: 'PERFORMANCE_MAX_SALES',
    adSetTypeName: 'Performance Max — Online Shop Sales',
    channelType: 'PERFORMANCE_MAX',
    recommendedFor: 'E-commerce purchases across Search, Shopping, YouTube, Display & Discover',
    biddingStrategy: 'MAXIMIZE_CONVERSION_VALUE',
    recommendedDailyBudgetInr: 1000,
    checklist: [
      'Google Tag (gtag.js) + Enhanced Conversions for Purchase active',
      'Specific Product Page URLs + UTM parameters configured',
      'Vertical 9:16 + Landscape 16:9 YouTube video & headlines added',
    ],
  },
  SEARCH_HIGH_INTENT: {
    id: 'SEARCH_HIGH_INTENT',
    adSetTypeName: 'Search — High-Intent Leads & Buyers',
    channelType: 'SEARCH',
    recommendedFor: 'Capturing active buyers & B2B service enquiries on Google Search',
    biddingStrategy: 'MAXIMIZE_CONVERSIONS',
    recommendedDailyBudgetInr: 600,
    checklist: [
      'Exact & Phrase match commercial keywords + Negative keyword list',
      'Responsive Search Ad: 8-15 headlines + 3-4 descriptions',
      'Lead / Purchase conversion action verified',
    ],
  },
  YOUTUBE_AI_VIDEO: {
    id: 'YOUTUBE_AI_VIDEO',
    adSetTypeName: 'YouTube & Demand Gen — AI Video',
    channelType: 'DEMAND_GEN',
    recommendedFor: 'AI Video awareness & product launch demand across YouTube Shorts & Feed',
    biddingStrategy: 'MAXIMIZE_CONVERSIONS',
    recommendedDailyBudgetInr: 500,
    checklist: [
      '9:16 Shorts + 16:9 In-Stream AI video uploaded to YouTube',
      'Direct product landing page URL with Shop Now / Learn More CTA',
    ],
  },
};

function listGoogleAdsPresets() {
  return Object.values(GOOGLE_ADS_PRESETS);
}

function getGoogleAdsPreset(id = 'PERFORMANCE_MAX_SALES') {
  return GOOGLE_ADS_PRESETS[String(id || '').toUpperCase()] || GOOGLE_ADS_PRESETS.PERFORMANCE_MAX_SALES;
}

function cleanCustomerId(id) {
  return String(id || '').replace(/\D/g, '');
}

async function getGoogleAdsConfig(tenantId = 'rta') {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const saved = (await settings.getValue(`google_ads_config_${tid}`, {})) || {};
  const metaStatus = await metalogin.getStatus(tid).catch(() => ({}));
  return {
    tenantId: tid,
    developerToken: saved.developerToken || process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '',
    loginCustomerId: cleanCustomerId(saved.loginCustomerId || process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || ''),
    customerId: cleanCustomerId(saved.customerId || metaStatus.googleAdsAccountId || ''),
    customerName: saved.customerName || '',
    conversionActionId: saved.conversionActionId || '',
    accessToken: saved.accessToken || metaStatus.googleAccessToken || '',
    refreshToken: saved.refreshToken || metaStatus.googleRefreshToken || '',
    googleEmail: saved.googleEmail || metaStatus.gmailAccount || metaStatus.googleEmail || '',
    hasAdwordsScope: Boolean(saved.hasAdwordsScope || metaStatus.googleAdsScopeGranted),
    updatedAt: saved.updatedAt || null,
  };
}

async function saveGoogleAdsConfig(tenantId = 'rta', payload = {}) {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const current = await getGoogleAdsConfig(tid);
  const next = {
    developerToken: payload.developerToken !== undefined ? String(payload.developerToken).trim() : current.developerToken,
    loginCustomerId: payload.loginCustomerId !== undefined ? cleanCustomerId(payload.loginCustomerId) : current.loginCustomerId,
    customerId: payload.customerId !== undefined ? cleanCustomerId(payload.customerId) : current.customerId,
    customerName: payload.customerName !== undefined ? String(payload.customerName).trim() : current.customerName,
    conversionActionId: payload.conversionActionId !== undefined ? String(payload.conversionActionId).trim() : current.conversionActionId,
    accessToken: payload.accessToken !== undefined ? String(payload.accessToken).trim() : current.accessToken,
    refreshToken: payload.refreshToken !== undefined ? String(payload.refreshToken).trim() : current.refreshToken,
    googleEmail: payload.googleEmail !== undefined ? String(payload.googleEmail).trim() : current.googleEmail,
    hasAdwordsScope: payload.hasAdwordsScope !== undefined ? Boolean(payload.hasAdwordsScope) : current.hasAdwordsScope,
    updatedAt: new Date().toISOString(),
  };
  await settings.setValue(`google_ads_config_${tid}`, next);
  return getGoogleAdsConfig(tid);
}

async function getGoogleAdsReadiness(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  const oauthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const hasGoogleToken = Boolean(cfg.accessToken || cfg.refreshToken);
  const hasDevToken = Boolean(cfg.developerToken);
  const hasCustomer = Boolean(cfg.customerId);

  const checks = [
    {
      id: 'oauth',
      label: 'Google OAuth (Ads Scope)',
      ready: Boolean(oauthConfigured && hasGoogleToken && cfg.hasAdwordsScope),
      detail: hasGoogleToken && cfg.hasAdwordsScope
        ? `Connected as ${cfg.googleEmail || 'Google Account'} with Google Ads scope.`
        : 'Click "Connect Google Ads" to authorize Google OAuth with https://www.googleapis.com/auth/adwords.',
    },
    {
      id: 'developer_token',
      label: 'Google Ads Developer Token',
      ready: hasDevToken,
      detail: hasDevToken
        ? 'Developer Token configured.'
        : 'Add GOOGLE_ADS_DEVELOPER_TOKEN in env or paste it in Google Ads Setup.',
    },
    {
      id: 'customer',
      label: 'Google Ads Customer ID',
      ready: hasCustomer,
      detail: hasCustomer
        ? `Customer ID ${cfg.customerId}${cfg.customerName ? ` (${cfg.customerName})` : ''} selected.`
        : 'Enter or discover your 10-digit Google Ads Customer ID (without dashes).',
    },
  ];

  return {
    tenantId: cfg.tenantId,
    ready: checks.every((c) => c.ready),
    checks,
    customerId: cfg.customerId || null,
    loginCustomerId: cfg.loginCustomerId || null,
    googleEmail: cfg.googleEmail || null,
    hasDeveloperToken: hasDevToken,
    oauthUrl: `/auth/google?mode=connect&scope=google_ads&tenant=${encodeURIComponent(cfg.tenantId)}`,
  };
}

function googleHeaders(cfg) {
  return {
    Authorization: `Bearer ${cfg.accessToken}`,
    'developer-token': cfg.developerToken,
    ...(cfg.loginCustomerId ? { 'login-customer-id': cfg.loginCustomerId } : {}),
  };
}

async function listAccessibleCustomers(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  if (!cfg.accessToken || !cfg.developerToken) {
    throw Object.assign(
      new Error('Google Ads OAuth token (adwords scope) and Developer Token are required to discover live Google Ads accounts.'),
      { status: 412, code: 'GOOGLE_ADS_NOT_READY' }
    );
  }
  const res = await axios.get(`${GOOGLE_ADS_BASE}/customers:listAccessibleCustomers`, {
    headers: googleHeaders(cfg),
    timeout: 15000,
  });
  const resourceNames = Array.isArray(res.data?.resourceNames) ? res.data.resourceNames : [];
  return resourceNames.map((r) => ({
    resourceName: r,
    customerId: cleanCustomerId(r),
  }));
}

function analyzeGoogleCampaignBestPractices(campaign = {}) {
  const issues = [];
  let score = 100;
  const budget = Number(campaign.dailyBudgetInr || campaign.dailyBudget || 0);
  const channel = String(campaign.channelType || 'SEARCH').toUpperCase();
  const dest = String(campaign.finalUrl || campaign.destinationUrl || '').trim();

  if (budget < 400) {
    score -= 10;
    issues.push({
      severity: 'medium',
      level: 'Budget',
      title: 'Daily budget below ₹400/day may slow Google Ads bidding',
      detail: 'Start with ₹500–₹1,000/day so Smart Bidding collects enough conversions.',
    });
  }
  if (!/^https:\/\/\S+/i.test(dest)) {
    score -= 15;
    issues.push({
      severity: 'high',
      level: 'Ad',
      title: 'Valid HTTPS Final URL is required',
      detail: 'Use a specific HTTPS product or landing page URL with UTM tracking.',
    });
  }
  if (channel === 'SEARCH' && (!Array.isArray(campaign.keywords) || campaign.keywords.length < 3)) {
    score -= 10;
    issues.push({
      severity: 'medium',
      level: 'Ad Group',
      title: 'Add at least 3 high-intent keywords for Search',
      detail: 'Include phrase/exact match commercial keywords for stronger Quality Score.',
    });
  }

  return {
    score: Math.max(0, score),
    grade: score >= 90 ? 'OPTIMAL' : score >= 75 ? 'NEEDS_TUNING' : 'CRITICAL',
    issues,
  };
}

async function listGoogleCampaigns(tenantId = 'rta') {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const key = `google_ads_campaigns_${tid}`;
  const saved = (await settings.getValue(key, [])) || [];
  return (Array.isArray(saved) ? saved : []).map((c) => ({
    ...c,
    audit: c.audit || analyzeGoogleCampaignBestPractices(c),
  }));
}

async function syncGoogleCampaigns(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  if (!cfg.accessToken || !cfg.developerToken || !cfg.customerId) {
    throw Object.assign(
      new Error('Google Ads OAuth token, Developer Token, and Customer ID are required to sync live Google Ads campaigns.'),
      { status: 412, code: 'GOOGLE_ADS_NOT_READY' }
    );
  }
  const query = `
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      campaign.advertising_channel_type,
      campaign_budget.amount_micros,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions
    FROM campaign
    WHERE segments.date DURING LAST_30_DAYS
    ORDER BY campaign.id DESC
    LIMIT 100
  `;
  const res = await axios.post(
    `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/googleAds:search`,
    { query },
    { headers: googleHeaders(cfg), timeout: 20000 }
  );
  const rows = Array.isArray(res.data?.results) ? res.data.results : [];
  const normalized = rows.map((row) => {
    const camp = row.campaign || {};
    const m = row.metrics || {};
    const dailyBudgetInr = row.campaignBudget?.amountMicros
      ? Number((Number(row.campaignBudget.amountMicros) / 1e6).toFixed(2))
      : 0;
    const rec = {
      id: `gads_${camp.id}`,
      googleCampaignId: String(camp.id),
      name: camp.name || `Google Campaign ${camp.id}`,
      channelType: camp.advertisingChannelType || 'SEARCH',
      status: camp.status || 'PAUSED',
      dailyBudgetInr,
      impressions: Number(m.impressions || 0),
      clicks: Number(m.clicks || 0),
      spend: Number((Number(m.costMicros || 0) / 1e6).toFixed(2)),
      conversions: Number(m.conversions || 0),
      lastSyncedAt: new Date().toISOString(),
    };
    rec.audit = analyzeGoogleCampaignBestPractices(rec);
    return rec;
  });

  await settings.setValue(`google_ads_campaigns_${cfg.tenantId}`, normalized);
  return { ok: true, tenantId: cfg.tenantId, count: normalized.length, campaigns: normalized, source: 'GOOGLE_ADS_API' };
}

async function createGoogleAdsCampaign(tenantId = 'rta', payload = {}) {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const preset = getGoogleAdsPreset(payload.presetId || 'PERFORMANCE_MAX_SALES');
  const cfg = await getGoogleAdsConfig(tid);

  const name = String(payload.name || `${tid.toUpperCase()} — ${preset.adSetTypeName}`).trim();
  const dailyBudgetInr = Number(payload.dailyBudgetInr || payload.dailyBudget || preset.recommendedDailyBudgetInr);
  const finalUrl = String(payload.finalUrl || payload.destinationUrl || '').trim();
  const keywords = Array.isArray(payload.keywords)
    ? payload.keywords
    : String(payload.keywords || '').split(',').map((s) => s.trim()).filter(Boolean);
  const headlines = Array.isArray(payload.headlines)
    ? payload.headlines
    : String(payload.headlines || '').split(',').map((s) => s.trim()).filter(Boolean);
  const descriptions = Array.isArray(payload.descriptions)
    ? payload.descriptions
    : String(payload.descriptions || '').split(',').map((s) => s.trim()).filter(Boolean);

  const draft = {
    id: payload.id || `gads_draft_${Date.now()}`,
    tenantId: tid,
    presetId: preset.id,
    adSetTypeName: preset.adSetTypeName,
    name,
    channelType: payload.channelType || preset.channelType,
    biddingStrategy: payload.biddingStrategy || preset.biddingStrategy,
    dailyBudgetInr,
    finalUrl,
    keywords,
    headlines,
    descriptions,
    merchantCenterId: String(payload.merchantCenterId || '').trim() || null,
    youtubeVideoUrl: String(payload.youtubeVideoUrl || '').trim() || null,
    status: 'PAUSED',
    mode: 'LOCAL_DRAFT',
    createdAt: new Date().toISOString(),
  };
  draft.audit = analyzeGoogleCampaignBestPractices(draft);

  const liveReady = Boolean(cfg.accessToken && cfg.developerToken && cfg.customerId);
  if (payload.publishLive && !liveReady) {
    runtime.requireLiveOrThrow('Google Ads', false);
  }

  if (liveReady && payload.publishLive) {
    const budgetRes = await axios.post(
      `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/campaignBudgets:mutate`,
      {
        operations: [{
          create: {
            name: `${name} Budget ${Date.now()}`,
            amountMicros: String(Math.round(dailyBudgetInr * 1e6)),
            deliveryMethod: 'STANDARD',
          },
        }],
      },
      { headers: googleHeaders(cfg), timeout: 15000 }
    );
    const budgetResource = budgetRes.data?.results?.[0]?.resourceName;
    const campRes = await axios.post(
      `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/campaigns:mutate`,
      {
        operations: [{
          create: {
            name,
            advertisingChannelType: draft.channelType,
            status: 'PAUSED',
            campaignBudget: budgetResource,
            manualCpc: draft.channelType === 'SEARCH' ? {} : undefined,
          },
        }],
      },
      { headers: googleHeaders(cfg), timeout: 15000 }
    );
    draft.googleCampaignResource = campRes.data?.results?.[0]?.resourceName || null;
    draft.mode = 'LIVE_PAUSED';
  }

  const key = `google_ads_campaigns_${tid}`;
  const current = (await settings.getValue(key, [])) || [];
  const next = [draft, ...(Array.isArray(current) ? current : [])].slice(0, 100);
  await settings.setValue(key, next).catch(() => {});

  return { ok: true, tenantId: tid, campaign: draft };
}

module.exports = {
  GOOGLE_ADS_PRESETS,
  listGoogleAdsPresets,
  getGoogleAdsPreset,
  getGoogleAdsConfig,
  saveGoogleAdsConfig,
  getGoogleAdsReadiness,
  listAccessibleCustomers,
  analyzeGoogleCampaignBestPractices,
  listGoogleCampaigns,
  syncGoogleCampaigns,
  createGoogleAdsCampaign,
};
