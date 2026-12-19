// ZKMetaAds System Health, Diagnostic Logger & Dynamic Lead Qualification Engine (v1.0.0 - v1.6.0)
// Provides real-time dynamic connection health, log streaming, and 100-point AI lead scoring.

const db = require('../db');
const metalogin = require('./metalogin');

// Rolling in-memory log buffer (maximum 100 recent entries)
const LOG_BUFFER_MAX = 100;
const systemLogs = [];

function addSystemLog(level, component, message, { status = 'OK', retryable = false, payload = null } = {}) {
  const entry = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    level: (level || 'INFO').toUpperCase(),
    component: (component || 'SYSTEM').toUpperCase(),
    message,
    status,
    retryable: Boolean(retryable),
    payload: payload || undefined
  };
  systemLogs.unshift(entry);
  if (systemLogs.length > LOG_BUFFER_MAX) {
    systemLogs.pop();
  }
  return entry;
}

function getSystemLogs({ limit = 50, level = null, component = null } = {}) {
  let list = [...systemLogs];
  if (level) {
    list = list.filter(l => l.level === level.toUpperCase());
  }
  if (component) {
    list = list.filter(l => l.component === component.toUpperCase());
  }
  return list.slice(0, Number(limit) || 50);
}

function clearSystemLogs() {
  systemLogs.length = 0;
  return { success: true, count: systemLogs.length };
}

// Dynamic System Health Monitor
async function getDynamicSystemHealth(tenantId = 'rta') {
  const startTime = Date.now();
  const tid = String(tenantId || 'rta').trim().toLowerCase();
  const [publicMeta, privateMeta] = await Promise.all([
    metalogin.getPublicStatus(tid),
    metalogin.getStatus(tid),
  ]);
  let liveConnectionVerified = false;
  let authorizedAdAccountCount = 0;
  let metaVerificationError = null;
  const token = privateMeta.accessToken || privateMeta.metaAccessToken;
  if (token && ['LIVE_META_OAUTH', 'LIVE_META_TOKEN'].includes(privateMeta.connectionMode)) {
    try {
      const assets = await metalogin.discoverLiveMetaAssets(tid, token);
      liveConnectionVerified = Boolean(assets.isLiveApiConnected && !assets.isDemoData);
      authorizedAdAccountCount = (assets.liveAdAccounts || []).length;
    } catch (error) {
      metaVerificationError = error.message;
    }
  }

  // 4. PostgreSQL Database Health
  let dbLatency = 0;
  let dbStatus = 'DISCONNECTED';
  try {
    const dbPingStart = Date.now();
    await db.query('SELECT 1');
    dbLatency = Date.now() - dbPingStart;
    dbStatus = 'CONNECTED';
  } catch (err) {
    dbStatus = 'ERROR';
    dbLatency = -1;
  }

  return {
    engine: 'ZKAds platform diagnostics',
    serverTime: new Date().toISOString(),
    responseLatencyMs: Date.now() - startTime,
    dataMode: 'LIVE_CONNECTION_CHECKS_NO_CAMPAIGN_METRICS',
    overallHealth: dbStatus === 'CONNECTED' ? 'CHECKS_INCOMPLETE' : 'DEGRADED',
    metaMarketingApi: {
      credentialsConfigured: Boolean(publicMeta.accessTokenConfigured),
      liveConnectionVerified,
      connected: liveConnectionVerified,
      mode: privateMeta.connectionMode || 'NOT_CONNECTED',
      apiVersion: process.env.META_GRAPH_API_VERSION || null,
      authorizedAdAccountCount,
      verificationError: metaVerificationError,
      checkedAt: new Date().toISOString(),
    },
    metaConversionsApi: { status: 'NOT_CHECKED', credentialsConfigured: Boolean(process.env.META_CAPI_ACCESS_TOKEN) },
    whatsappWaba: { status: 'NOT_CHECKED', provider: (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase() },
    database: {
      status: dbStatus,
      client: db.client || 'postgresql',
      pingLatencyMs: dbLatency,
      connectionPool: null
    },
    crm: { storageMode: 'TENANT_SCOPED_DATABASE', liveSyncVerified: false },
    leadEconomics: { available: false, reason: 'Verified live spend and CRM attribution are not configured.' }
  };
}

// 100-Point AI Lead Scoring Engine
// Factors:
// 1. Budget Availability: Max 25
// 2. Requirement Clarity: Max 25
// 3. Purchase Intention: Max 20
// 4. Purchase Timeline: Max 15
// 5. Location / Serviceability: Max 15
function calculateLeadScore(data = {}) {
  const budget = Math.min(25, Math.max(0, Number(data.budgetScore ?? 15)));
  const requirement = Math.min(25, Math.max(0, Number(data.requirementScore ?? 15)));
  const intent = Math.min(20, Math.max(0, Number(data.intentScore ?? 12)));
  const timeline = Math.min(15, Math.max(0, Number(data.timelineScore ?? 10)));
  const location = Math.min(15, Math.max(0, Number(data.locationScore ?? 10)));

  const total = budget + requirement + intent + timeline + location;

  let category = 'LOW';
  let badgeColor = 'bg-slate-800 text-slate-300';
  let repAssignmentAction = 'Add to marketing self-service nurture queue.';
  let capiTriggerEvent = null;

  if (total >= 80) {
    category = 'HOT';
    badgeColor = 'bg-rose-950 text-rose-300 border-rose-800';
    repAssignmentAction = 'Immediate Priority! Instant WhatsApp notification to Senior Sales Rep and direct consultation booking.';
    capiTriggerEvent = 'LeadQualified_HighIntent';
  } else if (total >= 60) {
    category = 'WARM';
    badgeColor = 'bg-amber-950 text-amber-300 border-amber-800';
    repAssignmentAction = 'Assign to Territory Account Executive. Automated WhatsApp portfolio & case study brochure within 15 mins.';
    capiTriggerEvent = 'LeadQualified_Standard';
  } else if (total >= 40) {
    category = 'NURTURE';
    badgeColor = 'bg-blue-950 text-blue-300 border-blue-800';
    repAssignmentAction = 'Enroll in 5-day Educational Drip Series on WhatsApp & invite to next Saturday live Masterclass.';
    capiTriggerEvent = 'Lead_Nurture';
  } else {
    category = 'LOW';
    badgeColor = 'bg-slate-900 text-slate-400 border-slate-800';
    repAssignmentAction = 'Self-service catalog link sent. Exclude from high-budget sales calls.';
    capiTriggerEvent = null;
  }

  return {
    totalScore: total,
    category,
    badgeColor,
    factors: {
      budget: { score: budget, max: 25, label: 'Budget Availability' },
      requirement: { score: requirement, max: 25, label: 'Requirement Clarity' },
      intent: { score: intent, max: 20, label: 'Purchase Intention' },
      timeline: { score: timeline, max: 15, label: 'Purchase Timeline' },
      location: { score: location, max: 15, label: 'Location & Serviceability' }
    },
    repAssignmentAction,
    capiTriggerEvent,
    evaluatedAt: new Date().toISOString()
  };
}

module.exports = {
  addSystemLog,
  getSystemLogs,
  clearSystemLogs,
  getDynamicSystemHealth,
  calculateLeadScore
};
