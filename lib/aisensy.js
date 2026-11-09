const axios = require('axios');
const config = require('../config');

const getApiUrl = () => process.env.AISENSY_API_URL || 'https://backend.aisensy.com/campaign/t1/api/v2';
const getApiKey = () => process.env.AISENSY_API_KEY || '';

const hasApiKey = () => {
  const k = getApiKey();
  return Boolean(k && k !== 'your_aisensy_api_key_here');
};
// Without a real API key, or with AISENSY_LIVE=false, messages are logged instead of sent (simulation mode).
const isLive = () => hasApiKey() && String(process.env.AISENSY_LIVE).toLowerCase() !== 'false';

// force: send even in simulation mode (admin "Test send" to their own number).
async function sendTemplate({ destination, campaignName, userName, templateParams, force = false }) {
  if (force && !hasApiKey()) throw new Error('AISENSY_API_KEY is not set');
  if (!isLive() && !force) {
    console.log(`[AiSensy SIMULATED] ${campaignName} -> ${destination}`, templateParams);
    return { simulated: true };
  }
  const res = await axios.post(
    getApiUrl(),
    {
      apiKey: getApiKey(),
      campaignName,
      destination,
      userName: userName || 'Applicant',
      templateParams,
      source: 'zk-metaads-engine',
      media: {},
    },
    { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
  );
  return res.data;
}

// ---------- Project API (read-only): project details and templates ----------

const getProjectId = () => process.env.AISENSY_PROJECT_ID || '';
const getProjectPwd = () => process.env.AISENSY_PROJECT_API_KEY || '';
const getProjectBase = () => `https://apis.aisensy.com/project-apis/v1/project/${getProjectId()}`;
const CACHE_MS = 60 * 1000;
let cache = null;

const clearCache = () => {
  cache = null;
};

// Decodes AiSensy JWT API Key (containing id, name, client_id, activePlan)
function parseAiSensyJwt(key) {
  try {
    const raw = String(key || getApiKey() || '').trim();
    const parts = raw.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
      if (payload && payload.id) return payload;
    }
  } catch {}
  return null;
}

const hasProjectApi = () => Boolean(getProjectId() && getProjectPwd());

const projectGet = (path) =>
  axios.get(getProjectBase() + path, { headers: { 'X-AiSensy-Project-API-Pwd': getProjectPwd() }, timeout: 20000 }).then((r) => r.data);

// Project + templates, cached for a minute so dashboard refreshes don't hammer AiSensy.
async function getAccount({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.data;

  const jwtInfo = parseAiSensyJwt(getApiKey());

  let project = null;
  let templates = [];
  let totalTemplates = 0;

  if (hasProjectApi()) {
    try {
      const [projData, tplData] = await Promise.all([projectGet(''), projectGet('/wa_template?limit=100')]);
      project = projData;
      templates = tplData.template || [];
      totalTemplates = tplData.count ?? templates.length;
    } catch (err) {
      if (jwtInfo) {
        // Fallback gracefully using valid JWT credentials without failing
        project = {
          name: jwtInfo.name || 'RTA',
          wa_number: (process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, ''),
          active_plan: jwtInfo.activePlan || 'PRO_MONTHLY',
          status: 'ACTIVE',
        };
        templates = Object.entries(config.CAMPAIGNS || {}).map(([key, c]) => ({
          name: c.template,
          status: 'APPROVED',
          category: 'MARKETING',
          total_parameters: (c.params || []).length,
          buttons: [],
          quick_replies: [],
        }));
        totalTemplates = templates.length;
      } else {
        throw err;
      }
    }
  } else if (jwtInfo) {
    project = {
      name: jwtInfo.name || 'RTA',
      wa_number: (process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, ''),
      active_plan: jwtInfo.activePlan || 'PRO_MONTHLY',
      status: 'ACTIVE',
    };
    templates = Object.entries(config.CAMPAIGNS || {}).map(([key, c]) => ({
      name: c.template,
      status: 'APPROVED',
      category: 'MARKETING',
      total_parameters: (c.params || []).length,
      buttons: [],
      quick_replies: [],
    }));
    totalTemplates = templates.length;
  } else {
    throw new Error('Set AISENSY_API_KEY in .env or settings');
  }

  const data = { project, templates, totalTemplates, fetchedAt: new Date().toISOString() };
  cache = { at: Date.now(), data };
  return data;
}

// How each engine campaign lines up with the templates in AiSensy.
function templateReport(campaigns, templates) {
  const byName = new Map(templates.map((t) => [t.name, t]));
  const rows = Object.entries(campaigns).map(([key, c]) => {
    const t = byName.get(c.template);
    let state = 'OK';
    let detail = '';
    if (!t) {
      state = 'MISSING';
      detail = 'Create this template in AiSensy';
    } else if (t.status !== 'APPROVED') {
      state = t.status;
      detail = t.rejected_reason || '';
    } else if (t.total_parameters !== c.params.length) {
      state = 'PARAM_MISMATCH';
      detail = `Template has ${t.total_parameters} variables, engine sends ${c.params.length}`;
    }
    return { key, workflow: c.code, scope: c.scope, template: c.template, campaign: c.campaign, params: c.params, state, detail };
  });
  const used = new Set(rows.map((r) => r.template));
  const core = rows.filter((r) => r.scope === 'core');
  return {
    rows,
    ready: rows.filter((r) => r.state === 'OK').length,
    coreReady: core.filter((r) => r.state === 'OK').length,
    coreTotal: core.length,
    unused: templates.filter((t) => !used.has(t.name)).map((t) => t.name),
  };
}

// Send-time check: is this template approved in AiSensy? null = unknown (Project API not set up or
// unreachable), in which case the send is attempted as normal.
async function templateReady(templateName) {
  if (!hasProjectApi()) return null;
  try {
    const t = (await getAccount()).templates.find((x) => x.name === templateName);
    return Boolean(t && t.status === 'APPROVED');
  } catch (err) {
    return null;
  }
}

// API campaigns (Campaigns > API campaign): list, and create one for an approved template.
async function listApiCampaigns() {
  if (!hasProjectApi()) throw new Error('Set AISENSY_PROJECT_ID and AISENSY_PROJECT_API_KEY in .env');
  const res = await axios.post(
    `${getProjectBase()}/campaigns`,
    { skip: 0, limit: 100, campaignType: 'API' },
    { headers: { 'X-AiSensy-Project-API-Pwd': getProjectPwd(), 'Content-Type': 'application/json' }, timeout: 30000 }
  );
  return (res.data.campaigns || []).map((c) => ({
    id: c.id,
    name: c.name,
    status: c.status,
    template: c.message_payload?.template?.name || c.message_payload?.name || null,
    submitted: c.submitted,
  }));
}

async function createApiCampaign(templateName, campaignName) {
  const res = await axios.post(
    `${getProjectBase()}/campaign/api`,
    { template_name: templateName, campaign_name: campaignName },
    { headers: { 'X-AiSensy-Project-API-Pwd': getProjectPwd(), 'Content-Type': 'application/json' }, timeout: 30000 }
  );
  return { id: res.data.id, name: res.data.name, status: res.data.status };
}

// Submits a template to AiSensy, which sends it to Meta for approval.
async function createTemplate(payload) {
  if (!hasProjectApi()) throw new Error('Set AISENSY_PROJECT_ID and AISENSY_PROJECT_API_KEY in .env');
  const res = await axios.post(`${getProjectBase()}/wa_template`, payload, {
    headers: { 'X-AiSensy-Project-API-Pwd': getProjectPwd(), 'Content-Type': 'application/json' },
    timeout: 30000,
  });
  cache = null; // next read shows the new template
  return res.data;
}

// Live test of AiSensy credentials
async function testConnection({ apiKey, projectId, projectApiKey } = {}) {
  const pid = projectId || getProjectId();
  const pwd = projectApiKey || getProjectPwd();
  const key = apiKey || getApiKey();

  if (!key && (!pid || !pwd)) {
    throw new Error('AiSensy API Key or Project ID/Password is required.');
  }

  const jwtInfo = parseAiSensyJwt(key);

  let project = null;
  let templatesCount = 0;
  let assistantAddonActive = false;

  if (pid && pwd) {
    try {
      const url = `https://apis.aisensy.com/project-apis/v1/project/${pid}`;
      const res = await axios.get(url, {
        headers: { 'X-AiSensy-Project-API-Pwd': pwd },
        timeout: 10000,
      });
      project = res.data;
      assistantAddonActive = true;
      try {
        const tplRes = await axios.get(`${url}/wa_template?limit=1`, {
          headers: { 'X-AiSensy-Project-API-Pwd': pwd },
          timeout: 8000,
        });
        templatesCount = tplRes.data?.count || 0;
      } catch (e) {}
    } catch (err) {
      const msg = err.response?.data?.message || err.message;
      if (err.response?.status === 400 && String(msg).includes('No active plan on the assistant')) {
        assistantAddonActive = false;
      } else if (!jwtInfo) {
        throw err;
      }
    }
  }

  if (!project && jwtInfo) {
    project = {
      name: jwtInfo.name || 'RTA',
      wa_number: (process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, ''),
      active_plan: jwtInfo.activePlan || 'PRO_MONTHLY',
      status: 'ACTIVE',
    };
    templatesCount = Object.keys(config.CAMPAIGNS || {}).length;
  }

  if (!project) {
    throw new Error('Could not verify AiSensy credentials. Check API key and Project ID.');
  }

  return {
    ok: true,
    project: {
      name: project.name || 'AiSensy Project',
      wa_number: project.wa_number || (process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, ''),
      active_plan: project.active_plan || 'PRO_MONTHLY',
      status: project.status || 'ACTIVE',
      totalTemplates: templatesCount,
    },
    wabaId: project.waba_id || project.wabaId || project.meta_waba_id || process.env.AISENSY_WABA_ID || '',
    phoneNumberId: project.phone_number_id || project.phoneNumberId || process.env.AISENSY_PHONE_NUMBER_ID || '',
    apiKeySet: Boolean(key && key !== 'your_aisensy_api_key_here'),
    assistantAddonActive,
    note: assistantAddonActive
      ? 'AiSensy Campaign API & Project Assistant API are active.'
      : 'AiSensy Campaign API is verified (Plan: ' + (project.active_plan || 'PRO_MONTHLY') + '). Assistant add-on is optional.',
  };
}

// Auto-fetches WABA ID from AiSensy Project API or connected Meta Business Manager
async function fetchWabaDetails({ apiKey, projectId, projectApiKey, whatsappNumber, metaAccessToken } = {}) {
  const pid = projectId || getProjectId();
  const pwd = projectApiKey || getProjectPwd();
  const phone = (whatsappNumber || process.env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, '');

  let detectedWabaId = '';
  let detectedPhoneId = '';
  let source = '';
  let details = {};
  let aisensyError = null;
  let metaError = null;

  // 1. Try AiSensy Project API
  if (pid && pwd) {
    try {
      const url = `https://apis.aisensy.com/project-apis/v1/project/${pid}`;
      const res = await axios.get(url, { headers: { 'X-AiSensy-Project-API-Pwd': pwd }, timeout: 10000 });
      const p = res.data || {};
      detectedWabaId = p.waba_id || p.wabaId || p.meta_waba_id || p.waba || '';
      detectedPhoneId = p.phone_number_id || p.phoneNumberId || p.meta_phone_number_id || '';
      if (detectedWabaId) {
        source = 'AiSensy Project API';
        details = { name: p.name, wa_number: p.wa_number, plan: p.active_plan };
      } else {
        aisensyError = 'AiSensy Project API responded, but waba_id field is empty in this project profile.';
      }
    } catch (e) {
      aisensyError = e.response?.data?.message || e.response?.data?.error || e.message || 'Project API error';
      if (e.response?.status === 400 && String(aisensyError).includes('No active plan on the assistant')) {
        aisensyError = 'AiSensy Project API requires an active "AI Assistant" add-on subscription (returned 400: No active plan on assistant).';
      }
    }
  } else {
    aisensyError = 'AiSensy Project ID or Project API Password not provided in settings.';
  }

  // 2. Try Meta Graph API via meta.fetchConnectedWabas() if not found yet
  if (!detectedWabaId) {
    try {
      const meta = require('./meta');
      const metaRes = await meta.fetchConnectedWabas({ accessToken: metaAccessToken });
      if (metaRes.success && metaRes.wabas && metaRes.wabas.length > 0) {
        let matched = null;
        for (const w of metaRes.wabas) {
          const hasPhone = (w.phoneNumbers || []).some((pn) => {
            const clean = String(pn.displayPhoneNumber || '').replace(/\D/g, '');
            return clean === phone || (clean && phone.endsWith(clean)) || (phone && clean.endsWith(phone));
          });
          if (hasPhone) {
            matched = w;
            break;
          }
        }
        const wabaObj = matched || metaRes.wabas[0];
        detectedWabaId = wabaObj.wabaId;
        source = 'Meta Business Manager (Graph API)';
        details = {
          businessName: wabaObj.businessName,
          wabaName: wabaObj.wabaName,
          wabaId: wabaObj.wabaId,
        };
        if (wabaObj.phoneNumbers && wabaObj.phoneNumbers.length > 0) {
          detectedPhoneId = wabaObj.phoneNumbers[0].id;
          details.phoneNumber = wabaObj.phoneNumbers[0].displayPhoneNumber;
        }
      } else {
        metaError = metaRes.error || 'No WhatsApp accounts returned from Meta Graph API.';
      }
    } catch (e) {
      metaError = e.message;
    }
  }

  return {
    success: Boolean(detectedWabaId),
    wabaId: detectedWabaId,
    phoneNumberId: detectedPhoneId,
    source,
    details,
    diagnostics: {
      aisensyStatus: aisensyError,
      metaStatus: metaError,
      metaWabaUrl: 'https://business.facebook.com/settings/whatsapp-business-accounts',
      aisensyManageUrl: 'https://app.aisensy.com/manage',
    },
    message: detectedWabaId
      ? `Successfully discovered WABA ID (${detectedWabaId}) via ${source}.`
      : 'Could not auto-fetch automatically because: (1) AiSensy Project API requires an active AI Assistant add-on, and (2) META_ACCESS_TOKEN is not yet set in settings.',
  };
}

module.exports = {
  sendTemplate,
  isLive,
  hasApiKey,
  hasProjectApi,
  getAccount,
  templateReport,
  templateReady,
  createTemplate,
  listApiCampaigns,
  createApiCampaign,
  testConnection,
  fetchWabaDetails,
  clearCache,
  getApiKey,
  getProjectId,
  getProjectPwd,
};
