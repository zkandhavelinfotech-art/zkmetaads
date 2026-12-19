/**
 * Google Ads Engine (REST API v26 + Best-Practice Presets & Analyzer)
 * Supports multi-tenant Google OAuth readiness, MCC / Customer ID discovery,
 * GAQL campaign sync, and local Search / Performance Max / YouTube drafts.
 */

const axios = require('axios');
const settings = require('./settings');
const metalogin = require('./metalogin');
const secrets = require('./secrets');
const db = require('../db');

const GOOGLE_ADS_API_VERSION = 'v26';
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
  const decode = (value) => {
    if (!value) return '';
    const stored = String(value);
    return /^(?:v1:|v2:|dev:)/.test(stored) ? secrets.decrypt(stored) || '' : stored;
  };
  const accessToken = decode(saved.accessToken || metaStatus.googleAccessToken || '');
  const refreshToken = decode(saved.refreshToken || metaStatus.googleRefreshToken || '');
  // Migrate credentials previously stored as plaintext into the same authenticated
  // encryption envelope used for Meta tokens. Keep the migration additive.
  if (saved.accessToken && secrets.needsRotation(saved.accessToken)
      || saved.refreshToken && secrets.needsRotation(saved.refreshToken)) {
    await settings.setValue(`google_ads_config_${tid}`, {
      ...saved,
      accessToken: accessToken ? secrets.encrypt(accessToken) : null,
      refreshToken: refreshToken ? secrets.encrypt(refreshToken) : null,
      updatedAt: new Date().toISOString(),
    });
  }
  return {
    tenantId: tid,
    loginCustomerId: cleanCustomerId(saved.loginCustomerId || process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID || ''),
    customerId: cleanCustomerId(saved.customerId || metaStatus.googleAdsAccountId || ''),
    customerName: saved.customerName || '',
    conversionActionId: saved.conversionActionId || '',
    accessToken,
    refreshToken,
    accessTokenExpiresAt: saved.accessTokenExpiresAt || null,
    googleEmail: saved.googleEmail || metaStatus.gmailAccount || metaStatus.googleEmail || '',
    hasAdwordsScope: Boolean(saved.hasAdwordsScope || metaStatus.googleAdsScopeGranted),
    verifiedCustomerId: cleanCustomerId(saved.verifiedCustomerId || ''),
    customerVerifiedAt: saved.customerVerifiedAt || null,
    currencyCode: String(saved.currencyCode || '').trim().toUpperCase(),
    updatedAt: saved.updatedAt || null,
  };
}

async function saveGoogleAdsConfig(tenantId = 'rta', payload = {}) {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const current = await getGoogleAdsConfig(tid);
  const next = {
    loginCustomerId: payload.loginCustomerId !== undefined ? cleanCustomerId(payload.loginCustomerId) : current.loginCustomerId,
    customerId: payload.customerId !== undefined ? cleanCustomerId(payload.customerId) : current.customerId,
    customerName: payload.customerName !== undefined ? String(payload.customerName).trim() : current.customerName,
    conversionActionId: payload.conversionActionId !== undefined ? String(payload.conversionActionId).trim() : current.conversionActionId,
    accessToken: secrets.encrypt(payload.accessToken !== undefined ? String(payload.accessToken).trim() : current.accessToken),
    refreshToken: secrets.encrypt(payload.refreshToken !== undefined ? String(payload.refreshToken).trim() : current.refreshToken),
    accessTokenExpiresAt: payload.accessTokenExpiresAt !== undefined ? payload.accessTokenExpiresAt : current.accessTokenExpiresAt,
    googleEmail: payload.googleEmail !== undefined ? String(payload.googleEmail).trim() : current.googleEmail,
    hasAdwordsScope: payload.hasAdwordsScope !== undefined ? Boolean(payload.hasAdwordsScope) : current.hasAdwordsScope,
    verifiedCustomerId: payload.verifiedCustomerId !== undefined ? cleanCustomerId(payload.verifiedCustomerId) : current.verifiedCustomerId,
    customerVerifiedAt: payload.customerVerifiedAt !== undefined ? payload.customerVerifiedAt : current.customerVerifiedAt,
    currencyCode: payload.currencyCode !== undefined ? String(payload.currencyCode).trim().toUpperCase() : current.currencyCode,
    updatedAt: new Date().toISOString(),
  };
  await settings.setValue(`google_ads_config_${tid}`, next);
  const saved = await getGoogleAdsConfig(tid);
  return {
    tenantId: saved.tenantId,
    customerId: saved.customerId,
    loginCustomerId: saved.loginCustomerId,
    customerName: saved.customerName,
    googleEmail: saved.googleEmail,
    hasAdwordsScope: saved.hasAdwordsScope,
    verifiedCustomerId: saved.verifiedCustomerId,
    customerVerifiedAt: saved.customerVerifiedAt,
    currencyCode: saved.currencyCode,
    updatedAt: saved.updatedAt,
    credentialsEncrypted: Boolean(process.env.CREDENTIAL_ENCRYPTION_KEY),
  };
}

async function getGoogleAdsReadiness(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  const oauthConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const hasGoogleToken = Boolean(cfg.accessToken || cfg.refreshToken);
  const hasCustomer = Boolean(cfg.customerId);
  const hasDeveloperToken = Boolean(process.env.GOOGLE_ADS_DEVELOPER_TOKEN);
  const liveConnectionVerified = Boolean(cfg.customerId && cfg.verifiedCustomerId === cfg.customerId && cfg.customerVerifiedAt);

  const checks = [
    {
      id: 'developer_token',
      label: 'Google Ads developer token',
      ready: hasDeveloperToken,
      detail: hasDeveloperToken ? 'Developer token is configured for Google Ads API access.' : 'Set GOOGLE_ADS_DEVELOPER_TOKEN from the approved Google Ads API manager account.',
    },
    {
      id: 'oauth',
      label: 'Google OAuth (Ads Scope)',
      ready: Boolean(oauthConfigured && hasGoogleToken && cfg.hasAdwordsScope),
      detail: hasGoogleToken && cfg.hasAdwordsScope
        ? `Connected as ${cfg.googleEmail || 'Google Account'} with Google Ads scope.`
        : 'Click "Connect Google Ads" to authorize Google OAuth with https://www.googleapis.com/auth/adwords.',
    },
    {
      id: 'customer',
      label: 'Google Ads Customer ID',
      ready: liveConnectionVerified,
      detail: liveConnectionVerified
        ? `Customer ${cfg.customerId} (${cfg.currencyCode}) was verified with live account discovery.`
        : hasCustomer ? `Customer ID ${cfg.customerId} is saved but not live-verified. Discover and select an authorized customer account.` : 'Discover and select a 10-digit Google Ads Customer ID authorized for the connected OAuth user.',
    },
  ];

  return {
    tenantId: cfg.tenantId,
    ready: checks.every((c) => c.ready),
    connectionState: hasGoogleToken && cfg.hasAdwordsScope ? 'CREDENTIALS_CONFIGURED' : 'NOT_CONNECTED',
    liveConnectionVerified,
    verificationHint: liveConnectionVerified ? `Customer ${cfg.customerId} was verified through live account discovery.` : 'Use Discover Accounts and select an account to verify OAuth scope, developer token, Google Cloud project access, and customer authorization.',
    checks,
    customerId: cfg.customerId || null,
    currencyCode: cfg.currencyCode || null,
    verifiedCustomerId: cfg.verifiedCustomerId || null,
    customerVerifiedAt: cfg.customerVerifiedAt || null,
    loginCustomerId: cfg.loginCustomerId || null,
    googleEmail: cfg.googleEmail || null,
    oauthUrl: `/auth/google?mode=connect&scope=google_ads&tenant=${encodeURIComponent(cfg.tenantId)}`,
  };
}

function googleHeaders(cfg) {
  if (!process.env.GOOGLE_ADS_DEVELOPER_TOKEN) throw Object.assign(new Error('GOOGLE_ADS_DEVELOPER_TOKEN is required for Google Ads API requests.'), { status: 412, code: 'GOOGLE_ADS_DEVELOPER_TOKEN_REQUIRED' });
  return {
    Authorization: `Bearer ${cfg.accessToken}`,
    'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    ...(cfg.loginCustomerId ? { 'login-customer-id': cfg.loginCustomerId } : {}),
  };
}

async function refreshGoogleAdsToken(cfg) {
  if (!cfg.refreshToken || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    throw Object.assign(new Error('Google Ads session expired. Reconnect the Google account with Ads access.'), { status: 412, code: 'GOOGLE_ADS_RECONNECT_REQUIRED' });
  }
  const response = await axios.post('https://oauth2.googleapis.com/token', {
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    refresh_token: cfg.refreshToken,
    grant_type: 'refresh_token',
  }, { timeout: 15000 });
  const accessTokenExpiresAt = response.data?.expires_in
    ? new Date(Date.now() + Number(response.data.expires_in) * 1000).toISOString()
    : null;
  await saveGoogleAdsConfig(cfg.tenantId, {
    accessToken: response.data?.access_token,
    refreshToken: response.data?.refresh_token || cfg.refreshToken,
    accessTokenExpiresAt,
  });
  return getGoogleAdsConfig(cfg.tenantId);
}

async function googleRequest(config, options = {}) {
  let cfg = await getGoogleAdsConfig(config.tenantId);
  const expiresAt = cfg.accessTokenExpiresAt ? Date.parse(cfg.accessTokenExpiresAt) : NaN;
  if (Number.isFinite(expiresAt) && expiresAt <= Date.now() + 60000) cfg = await refreshGoogleAdsToken(cfg);
  const execute = (credentials) => axios({
    ...options,
    ...config,
    headers: { ...googleHeaders(credentials), ...(options.headers || {}), ...(config.headers || {}) },
  });
  try {
    return await execute(cfg);
  } catch (error) {
    if (error.response?.status !== 401 || !cfg.refreshToken) throw error;
    return execute(await refreshGoogleAdsToken(cfg));
  }
}

async function listAccessibleCustomers(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  if (!cfg.accessToken || !cfg.hasAdwordsScope) {
    throw Object.assign(
      new Error('Connect a Google account with the Google Ads scope before discovering live accounts.'),
      { status: 412, code: 'GOOGLE_ADS_NOT_READY' }
    );
  }
  const res = await googleRequest({ method: 'get', url: `${GOOGLE_ADS_BASE}/customers:listAccessibleCustomers`, tenantId: cfg.tenantId }, { timeout: 15000 });
  const resourceNames = Array.isArray(res.data?.resourceNames) ? res.data.resourceNames : [];
  return resourceNames.map((r) => ({
    resourceName: r,
    customerId: cleanCustomerId(r),
  }));
}

async function verifyGoogleAdsCustomer(tenantId, customerId) {
  const id = cleanCustomerId(customerId);
  if (!/^\d{10}$/.test(id)) throw Object.assign(new Error('Select a valid 10-digit Google Ads Customer ID.'), { status: 400, code: 'GOOGLE_ADS_CUSTOMER_ID_INVALID' });
  const accounts = await listAccessibleCustomers(tenantId);
  if (!accounts.some(account => account.customerId === id)) throw Object.assign(new Error('This Google Ads customer is not accessible to the connected Google user.'), { status: 403, code: 'GOOGLE_ADS_CUSTOMER_NOT_AUTHORIZED' });
  const response = await googleRequest({ method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${id}/googleAds:search`, data: { query: 'SELECT customer.id, customer.currency_code FROM customer LIMIT 1' }, tenantId }, { timeout: 15000 });
  const currencyCode = String(response.data?.results?.[0]?.customer?.currencyCode || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(currencyCode)) throw Object.assign(new Error('Google Ads customer currency could not be verified.'), { status: 502, code: 'GOOGLE_ADS_CURRENCY_NOT_VERIFIED' });
  return saveGoogleAdsConfig(tenantId, { customerId: id, verifiedCustomerId: id, customerVerifiedAt: new Date().toISOString(), currencyCode });
}

async function searchGoogleGeoTargets(tenantId, searchTerm) {
  const term = String(searchTerm || '').trim();
  if (term.length < 2 || term.length > 80) throw Object.assign(new Error('Enter at least 2 characters to search for a location.'), { status: 400, code: 'GOOGLE_GEO_QUERY_INVALID' });
  const cfg = await getGoogleAdsConfig(tenantId);
  const isVerified = Boolean(cfg.customerId && cfg.verifiedCustomerId === cfg.customerId && cfg.customerVerifiedAt);
  if (!isVerified) throw Object.assign(new Error('Verify a Google Ads customer account before searching locations.'), { status: 412, code: 'GOOGLE_ADS_NOT_READY' });
  const escaped = term.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const query = `SELECT geo_target_constant.resource_name, geo_target_constant.name, geo_target_constant.canonical_name, geo_target_constant.country_code, geo_target_constant.target_type FROM geo_target_constant WHERE geo_target_constant.name LIKE '%${escaped}%' AND geo_target_constant.status = 'ENABLED' ORDER BY geo_target_constant.name LIMIT 20`;
  const response = await googleRequest({ method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/googleAds:search`, data: { query }, tenantId: cfg.tenantId }, { timeout: 15000 });
  return (response.data?.results || []).map(row => row.geoTargetConstant).filter(Boolean).map(target => ({ resourceName: target.resourceName, name: target.name, canonicalName: target.canonicalName, countryCode: target.countryCode, targetType: target.targetType }));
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
  const config = await getGoogleAdsConfig(tid);
  return (Array.isArray(saved) ? saved : []).filter((campaign) => campaign.mode !== 'LIVE_GOOGLE_ADS_API' || String(campaign.customerId || '') === String(config.customerId || '')).map((c) => ({
    ...c,
    audit: c.audit || analyzeGoogleCampaignBestPractices(c),
  }));
}

async function updateGoogleCampaignStatus(tenantId, campaignId, requestedStatus) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const cid = String(campaignId || '').trim();
  const status = String(requestedStatus || '').toUpperCase();
  if (!/^\d{1,30}$/.test(cid) || !['ACTIVE', 'PAUSED'].includes(status)) throw Object.assign(new Error('Choose an owned Google campaign and set it to active or paused.'), { status: 400 });
  const cfg = await getGoogleAdsConfig(tid);
  if (!cfg.accessToken || !cfg.hasAdwordsScope || !cfg.customerId || cfg.verifiedCustomerId !== cfg.customerId || !cfg.customerVerifiedAt) {
    throw Object.assign(new Error('Connect Google Ads and verify the selected customer before changing campaign delivery.'), { status: 412, code: 'GOOGLE_ADS_NOT_READY' });
  }
  const records = await listGoogleCampaigns(tid);
  const record = records.find(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === cid);
  const expectedResource = `customers/${cfg.customerId}/campaigns/${cid}`;
  if (!record || record.mode !== 'LIVE_GOOGLE_ADS_API' || String(record.customerId || '') !== cfg.customerId || String(record.resourceName || '') !== expectedResource) {
    throw Object.assign(new Error('This Google campaign is not a live campaign owned by the currently selected customer account.'), { status: 404, code: 'GOOGLE_CAMPAIGN_NOT_OWNED' });
  }
  if (status === 'ACTIVE' && String(record.status || '').toUpperCase() === 'REMOVED') throw Object.assign(new Error('A removed Google campaign cannot be activated.'), { status: 409 });
  const providerStatus = status === 'ACTIVE' ? 'ENABLED' : 'PAUSED';
  const resourceName = record.resourceName;
  const response = await googleRequest({
    method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/googleAds:mutate`, tenantId: tid,
    data: { mutateOperations: [{ campaignOperation: { update: { resourceName, status: providerStatus }, updateMask: 'status' } }], partialFailure: false },
  }, { timeout: 20000 });
  const key = `google_ads_campaigns_${tid}`;
  const saved = (await settings.getValue(key, [])) || [];
  const updated = (Array.isArray(saved) ? saved : []).map(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === cid ? { ...item, status: providerStatus, lastStatusUpdateAt: new Date().toISOString() } : item);
  await settings.setValue(key, updated);
  return { success: true, tenantId: tid, customerId: cfg.customerId, campaignId: cid, status: providerStatus, response: response.data };
}

async function updateGoogleCampaign(tenantId, campaignId, changes = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const cid = String(campaignId || '').trim();
  if (!/^\d{1,30}$/.test(cid)) throw Object.assign(new Error('Choose a valid Google campaign.'), { status: 400 });
  const cfg = await getGoogleAdsConfig(tid);
  if (!cfg.accessToken || !cfg.hasAdwordsScope || !cfg.customerId || cfg.verifiedCustomerId !== cfg.customerId || !cfg.customerVerifiedAt) throw Object.assign(new Error('Connect Google Ads and verify the selected customer before editing campaigns.'), { status: 412, code: 'GOOGLE_ADS_NOT_READY' });
  const records = await listGoogleCampaigns(tid);
  const record = records.find(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === cid);
  const expectedResource = `customers/${cfg.customerId}/campaigns/${cid}`;
  if (!record || record.mode !== 'LIVE_GOOGLE_ADS_API' || String(record.customerId || '') !== cfg.customerId || String(record.resourceName || '') !== expectedResource) throw Object.assign(new Error('This campaign is not owned by the currently selected Google Ads customer.'), { status: 404, code: 'GOOGLE_CAMPAIGN_NOT_OWNED' });
  if (['REMOVED', 'REMOVING'].includes(String(record.status || '').toUpperCase())) throw Object.assign(new Error('A removed Google campaign cannot be edited.'), { status: 409 });
  const operations = [];
  const updatedFields = {};
  if (changes.name !== undefined) {
    const name = String(changes.name || '').trim();
    if (!name || name.length > 255) throw Object.assign(new Error('Campaign name must contain 1–255 characters.'), { status: 400 });
    if (name !== record.name) {
      operations.push({ campaignOperation: { update: { resourceName: expectedResource, name }, updateMask: 'name' } });
      updatedFields.name = name;
    }
  }
  if (changes.dailyBudget !== undefined) {
    const budget = Number(changes.dailyBudget);
    if (!Number.isFinite(budget) || budget <= 0 || !cfg.currencyCode) throw Object.assign(new Error('Enter a positive daily budget in the verified Google Ads account currency.'), { status: 400 });
    if (!record.campaignBudgetResourceName || record.campaignBudgetShared !== false) throw Object.assign(new Error('This campaign budget cannot be safely edited because its individual ownership was not verified.'), { status: 409, code: 'GOOGLE_BUDGET_NOT_EDITABLE' });
    operations.push({ campaignBudgetOperation: { update: { resourceName: record.campaignBudgetResourceName, amountMicros: String(Math.round(budget * 1e6)) }, updateMask: 'amount_micros' } });
    updatedFields.dailyBudget = budget;
  }
  if (!operations.length) throw Object.assign(new Error('Change the campaign name or daily budget.'), { status: 400, code: 'GOOGLE_CAMPAIGN_CHANGES_REQUIRED' });
  const response = await googleRequest({ method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/googleAds:mutate`, tenantId: tid, data: { mutateOperations: operations, partialFailure: false } }, { timeout: 20000 });
  const key = `google_ads_campaigns_${tid}`;
  const saved = (await settings.getValue(key, [])) || [];
  const updated = (Array.isArray(saved) ? saved : []).map(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === cid && String(item.customerId || '') === cfg.customerId ? { ...item, ...updatedFields, updatedAt: new Date().toISOString() } : item);
  await settings.setValue(key, updated);
  return { success: true, tenantId: tid, customerId: cfg.customerId, campaignId: cid, updatedFields, response: response.data };
}

async function syncGoogleCampaigns(tenantId = 'rta') {
  const cfg = await getGoogleAdsConfig(tenantId);
  if (!cfg.accessToken || !cfg.hasAdwordsScope || !cfg.customerId || cfg.verifiedCustomerId !== cfg.customerId || !cfg.customerVerifiedAt) {
    throw Object.assign(
      new Error('Google Ads OAuth access, Ads scope, and an authorized Customer ID are required to sync campaigns.'),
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
      campaign_budget.resource_name,
      campaign_budget.explicitly_shared,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions
    FROM campaign
    WHERE segments.date DURING LAST_30_DAYS
    ORDER BY campaign.id DESC
    LIMIT 100
  `;
  const res = await googleRequest({
    method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${cfg.customerId}/googleAds:search`, data: { query }, tenantId: cfg.tenantId,
  }, { timeout: 20000 });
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
      resourceName: `customers/${cfg.customerId}/campaigns/${camp.id}`,
      customerId: cfg.customerId,
      mode: 'LIVE_GOOGLE_ADS_API',
      name: camp.name || `Google Campaign ${camp.id}`,
      channelType: camp.advertisingChannelType || 'SEARCH',
      status: camp.status || 'PAUSED',
      dailyBudgetInr,
      campaignBudgetResourceName: row.campaignBudget?.resourceName || null,
      campaignBudgetShared: row.campaignBudget?.explicitlyShared === false,
      impressions: Number(m.impressions || 0),
      clicks: Number(m.clicks || 0),
      spend: Number((Number(m.costMicros || 0) / 1e6).toFixed(2)),
      conversions: Number(m.conversions || 0),
      lastSyncedAt: new Date().toISOString(),
    };
    rec.audit = analyzeGoogleCampaignBestPractices(rec);
    return rec;
  });

  const campaignKey = `google_ads_campaigns_${cfg.tenantId}`;
  const previous = (await settings.getValue(campaignKey, [])) || [];
  const preserved = (Array.isArray(previous) ? previous : []).filter(campaign => campaign.mode !== 'LIVE_GOOGLE_ADS_API' || String(campaign.customerId || '') !== cfg.customerId);
  await settings.setValue(campaignKey, [...preserved, ...normalized]);
  return { ok: true, tenantId: cfg.tenantId, count: normalized.length, campaigns: normalized, source: 'GOOGLE_ADS_API' };
}

async function createGoogleAdsCampaign(tenantId = 'rta', payload = {}) {
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const preset = getGoogleAdsPreset(payload.presetId || 'PERFORMANCE_MAX_SALES');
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

  if (payload.publishLive) {
    if (draft.channelType !== 'SEARCH') throw Object.assign(new Error('Live publishing is currently supported only for Search campaigns. Performance Max, Display, Video, Shopping, and Demand Gen remain draft-only.'), { status: 501, code: 'GOOGLE_ADS_CHANNEL_WORKFLOW_INCOMPLETE' });
    return publishGoogleSearchCampaign(tid, { ...payload, ...draft, idempotencyKey: payload.idempotencyKey });
  }
  const key = `google_ads_campaigns_${tid}`;
  const current = (await settings.getValue(key, [])) || [];
  const next = [draft, ...(Array.isArray(current) ? current : [])].slice(0, 100);
  await settings.setValue(key, next).catch(() => {});

  return { ok: true, tenantId: tid, campaign: draft };
}

async function publishGoogleSearchCampaign(tenantId, payload = {}) {
  const cfg = await getGoogleAdsConfig(tenantId);
  if (!cfg.accessToken || !cfg.hasAdwordsScope || !cfg.customerId || cfg.verifiedCustomerId !== cfg.customerId || !cfg.customerVerifiedAt) {
    throw Object.assign(new Error('Connect Google Ads, discover accounts, and select a verified Customer ID before publishing.'), { status: 412, code: 'GOOGLE_ADS_NOT_READY' });
  }
  const key = String(payload.idempotencyKey || '').trim();
  if (key.length < 16 || key.length > 128) throw Object.assign(new Error('Provide an Idempotency-Key (16–128 characters) before publishing to prevent duplicate campaigns.'), { status: 400, code: 'GOOGLE_ADS_IDEMPOTENCY_KEY_REQUIRED' });
  const existing = await db.query('SELECT status,response_json FROM google_ads_publish_requests WHERE tenant_id=$1 AND idempotency_key=$2 LIMIT 1', [tenantId, key]);
  if (existing.rows?.[0]) {
    const prior = existing.rows[0];
    if (prior.status === 'SUCCEEDED') return JSON.parse(prior.response_json || '{}');
    throw Object.assign(new Error('This publish request is already in progress or has an uncertain provider outcome. Check Google Ads before creating a new request.'), { status: 409, code: 'GOOGLE_ADS_PUBLISH_REQUEST_EXISTS' });
  }
  const name = String(payload.name || '').trim();
  const finalUrl = String(payload.finalUrl || payload.destinationUrl || '').trim();
  const dailyBudget = Number(payload.dailyBudgetInr || payload.dailyBudget || 0);
  const maxCpc = Number(payload.maxCpc || payload.maxCpcInr || 0);
  const rawKeywords = Array.isArray(payload.keywords) ? payload.keywords : String(payload.keywords || '').split(',');
  const keywords = rawKeywords.map(value => typeof value === 'string' ? { text: value.trim(), matchType: 'PHRASE' } : ({ text: String(value?.text || '').trim(), matchType: String(value?.matchType || 'PHRASE').toUpperCase(), negative: Boolean(value?.negative) })).filter(item => item.text);
  const headlines = (Array.isArray(payload.headlines) ? payload.headlines : String(payload.headlines || '').split(',')).map(value => String(value).trim()).filter(Boolean);
  const descriptions = (Array.isArray(payload.descriptions) ? payload.descriptions : String(payload.descriptions || '').split(',')).map(value => String(value).trim()).filter(Boolean);
  const geoResourceNames = (Array.isArray(payload.geoTargetResourceNames) ? payload.geoTargetResourceNames : []).map(String).filter(value => /^geoTargetConstants\/\d+$/.test(value));
  const euPolitical = String(payload.containsEuPoliticalAdvertising || '').toUpperCase();
  const currencyCode = String(payload.currencyCode || cfg.currencyCode || '').toUpperCase();
  if (!name || name.length > 255) throw Object.assign(new Error('Campaign name is required and must not exceed 255 characters.'), { status: 400 });
  if (!Number.isFinite(dailyBudget) || dailyBudget <= 0 || !Number.isFinite(maxCpc) || maxCpc <= 0) throw Object.assign(new Error('Enter a positive daily budget and maximum CPC in the Google Ads account currency.'), { status: 400 });
  if (!cfg.currencyCode || currencyCode !== cfg.currencyCode) throw Object.assign(new Error(`Enter amounts in the verified Google Ads account currency (${cfg.currencyCode || 'unknown'}).`), { status: 400, code: 'GOOGLE_ADS_CURRENCY_MISMATCH' });
  if (!/^https:\/\/\S+$/i.test(finalUrl)) throw Object.assign(new Error('A public HTTPS final URL is required.'), { status: 400 });
  if (keywords.length < 1 || keywords.some(item => !['BROAD', 'PHRASE', 'EXACT'].includes(item.matchType))) throw Object.assign(new Error('Add at least one keyword using BROAD, PHRASE, or EXACT match.'), { status: 400 });
  if (headlines.length < 3 || headlines.length > 15 || headlines.some(value => value.length > 30)) throw Object.assign(new Error('Add 3–15 Search headlines, each up to 30 characters.'), { status: 400 });
  if (descriptions.length < 2 || descriptions.length > 4 || descriptions.some(value => value.length > 90)) throw Object.assign(new Error('Add 2–4 Search descriptions, each up to 90 characters.'), { status: 400 });
  if (!geoResourceNames.length) throw Object.assign(new Error('Select at least one supported Google geo target before publishing.'), { status: 400 });
  if (!['DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING', 'CONTAINS_EU_POLITICAL_ADVERTISING'].includes(euPolitical)) throw Object.assign(new Error('Declare whether this campaign contains EU political advertising.'), { status: 400 });

  const customer = cfg.customerId;
  const resource = (kind, id) => `customers/${customer}/${kind}/${id}`;
  const operations = [
    { campaignBudgetOperation: { create: { resourceName: resource('campaignBudgets', '-1'), name: `${name} budget`, deliveryMethod: 'STANDARD', amountMicros: String(Math.round(dailyBudget * 1e6)), explicitlyShared: false } } },
    { campaignOperation: { create: { resourceName: resource('campaigns', '-2'), name, status: 'PAUSED', advertisingChannelType: 'SEARCH', campaignBudget: resource('campaignBudgets', '-1'), manualCpc: {}, networkSettings: { targetGoogleSearch: true, targetSearchNetwork: true, targetContentNetwork: false, targetPartnerSearchNetwork: false }, geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE_OR_INTEREST', negativeGeoTargetType: 'PRESENCE_OR_INTEREST' }, containsEuPoliticalAdvertising: euPolitical } } },
    { adGroupOperation: { create: { resourceName: resource('adGroups', '-3'), name: String(payload.adGroupName || `${name} ad group`).trim().slice(0, 255), campaign: resource('campaigns', '-2'), status: 'PAUSED', type: 'SEARCH_STANDARD', cpcBidMicros: String(Math.round(maxCpc * 1e6)) } } },
  ];
  for (const keyword of keywords) operations.push({ adGroupCriterionOperation: { create: { adGroup: resource('adGroups', '-3'), status: 'ENABLED', negative: keyword.negative, keyword: { text: keyword.text.slice(0, 80), matchType: keyword.matchType } } } });
  for (const geoTargetConstant of geoResourceNames) operations.push({ campaignCriterionOperation: { create: { campaign: resource('campaigns', '-2'), location: { geoTargetConstant } } } });
  operations.push({ adGroupAdOperation: { create: { adGroup: resource('adGroups', '-3'), status: 'PAUSED', ad: { finalUrls: [finalUrl], responsiveSearchAd: { headlines: headlines.map(text => ({ text })), descriptions: descriptions.map(text => ({ text })) } } } } });

  let confirmedResult = null;
  try {
    await db.query(`INSERT INTO google_ads_publish_requests (id,tenant_id,idempotency_key,status,created_at,updated_at)
      VALUES ($1,$2,$3,'PENDING',NOW(),NOW())`, [require('crypto').randomUUID(), tenantId, key]);
  } catch (error) {
    if (db.isDuplicateError(error)) throw Object.assign(new Error('This idempotency key is already in use. Check the earlier campaign request before trying again.'), { status: 409, code: 'GOOGLE_ADS_PUBLISH_REQUEST_EXISTS' });
    throw error;
  }

  try {
    const response = await googleRequest({ method: 'post', url: `${GOOGLE_ADS_BASE}/customers/${customer}/googleAds:mutate`, data: { mutateOperations: operations, partialFailure: false }, tenantId }, { timeout: 30000 });
    const responses = response.data?.mutateOperationResponses || [];
    const campaignResourceName = responses.find(item => item.campaignResult)?.campaignResult?.resourceName || '';
    const campaignBudgetResourceName = responses.find(item => item.campaignBudgetResult)?.campaignBudgetResult?.resourceName || '';
    const campaignId = campaignResourceName.split('/').pop();
    if (!campaignId) throw Object.assign(new Error('Google Ads accepted the request but did not return a campaign resource name; check the account before retrying.'), { status: 502, code: 'GOOGLE_ADS_PUBLISH_RESULT_UNCERTAIN' });
    const result = { ok: true, tenantId, mode: 'LIVE_GOOGLE_ADS_API', campaign: { id: `gads_${campaignId}`, googleCampaignId: campaignId, resourceName: campaignResourceName, campaignBudgetResourceName, campaignBudgetShared: false, customerId: customer, mode: 'LIVE_GOOGLE_ADS_API', name, channelType: 'SEARCH', status: 'PAUSED', dailyBudgetInr: dailyBudget, finalUrl, keywords, headlines, descriptions, createdAt: new Date().toISOString() }, message: 'Google Ads created the Search campaign hierarchy paused. Request activation approval before activating it.' };
    result.campaign.audit = analyzeGoogleCampaignBestPractices(result.campaign);
    await db.query(`UPDATE google_ads_publish_requests SET status='SUCCEEDED',response_json=$1,updated_at=NOW() WHERE tenant_id=$2 AND idempotency_key=$3`, [JSON.stringify(result), tenantId, key]);
    confirmedResult = result;
    const campaignKey = `google_ads_campaigns_${tenantId}`;
    const saved = (await settings.getValue(campaignKey, [])) || [];
    await settings.setValue(campaignKey, [result.campaign, ...(Array.isArray(saved) ? saved : []).filter(item => !(String(item.customerId || '') === customer && String(item.googleCampaignId || '') === campaignId))].slice(0, 100)).catch(error => console.error('Google campaign created but local listing cache could not be updated:', error.message));
    return result;
  } catch (error) {
    if (confirmedResult) return confirmedResult;
    await db.query(`UPDATE google_ads_publish_requests SET status='UNKNOWN',error_text=$1,updated_at=NOW() WHERE tenant_id=$2 AND idempotency_key=$3`, [String(error.message || 'Publish response uncertain').slice(0,2000), tenantId, key]).catch(() => {});
    if (error.status) throw error;
    throw Object.assign(new Error(`Google Ads Search publish did not complete cleanly. Check the Google Ads account before retrying. ${error.response?.data?.error?.message || error.message}`), { status: 502, code: 'GOOGLE_ADS_PUBLISH_OUTCOME_UNCERTAIN' });
  }
}

module.exports = {
  GOOGLE_ADS_PRESETS,
  listGoogleAdsPresets,
  getGoogleAdsPreset,
  getGoogleAdsConfig,
  saveGoogleAdsConfig,
  getGoogleAdsReadiness,
  listAccessibleCustomers,
  verifyGoogleAdsCustomer,
  searchGoogleGeoTargets,
  analyzeGoogleCampaignBestPractices,
  listGoogleCampaigns,
  updateGoogleCampaignStatus,
  updateGoogleCampaign,
  syncGoogleCampaigns,
  createGoogleAdsCampaign,
};
