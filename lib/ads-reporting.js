const axios = require('axios');
const db = require('../db');
const meta = require('./meta');
const metalogin = require('./metalogin');

const CONVERSION_ACTIONS = new Set([
  'lead', 'offsite_conversion.fb_pixel_lead', 'onsite_conversion.lead_grouped',
  'purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase',
  'onsite_conversion.messaging_conversation_started_7d', 'complete_registration',
]);
const PURCHASE_ACTIONS = new Set(['purchase', 'offsite_conversion.fb_pixel_purchase', 'omni_purchase']);

function normalizeDate(value, label) {
  const date = String(value || '');
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw Object.assign(new Error(`${label} must be a valid YYYY-MM-DD date.`), { status: 400 });
  }
  return date;
}

function validateRange(from, to) {
  const start = normalizeDate(from, 'Start date');
  const end = normalizeDate(to, 'End date');
  const days = Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
  if (days < 1) throw Object.assign(new Error('End date must be the same as or later than start date.'), { status: 400 });
  if (days > 731) throw Object.assign(new Error('Custom report ranges can cover up to 731 days.'), { status: 400 });
  return { from: start, to: end, days };
}

async function fetchAccountDailyInsights({ tenantId, account, token, from, to }) {
  const accountId = String(account.id || '').startsWith('act_') ? String(account.id) : `act_${account.id}`;
  const baseParams = {
    level: 'campaign',
    fields: 'campaign_id,campaign_name,objective,date_start,date_stop,spend,impressions,reach,clicks,ctr,cpc,actions,action_values,purchase_roas',
    time_range: JSON.stringify({ since: from, until: to }),
    time_increment: 1,
    limit: 500,
  };
  const getRows = async (params) => {
    const rows = [];
    let after = null;
    for (let page = 0; page < 20; page += 1) {
      const response = await axios.get(`${meta.getGraph()}/${accountId}/insights`, {
        params: { ...params, ...(after ? { after } : {}) },
        headers: { Authorization: `Bearer ${token}` }, timeout: 20000,
      });
      rows.push(...(Array.isArray(response.data?.data) ? response.data.data : []));
      after = response.data?.paging?.cursors?.after || null;
      if (!after || !response.data?.paging?.next) break;
    }
    return rows;
  };
  const [placementRows, actionRows] = await Promise.all([
    getRows({ ...baseParams, breakdowns: 'publisher_platform' }),
    getRows({ ...baseParams, fields: `${baseParams.fields},actions` }),
  ]);
  let campaignStatuses = {};
  try {
    const response = await axios.get(`${meta.getGraph()}/${accountId}/campaigns`, {
      params: { fields: 'id,name,status,effective_status,daily_budget,lifetime_budget,start_time,stop_time,objective', limit: 500 },
      headers: { Authorization: `Bearer ${token}` }, timeout: 20000,
    });
    campaignStatuses = Object.fromEntries((response.data?.data || []).map(campaign => [String(campaign.id), campaign]));
  } catch (e) {}

  const normalize = (row, placementPlatform, includeConversions) => {
    const campaign = campaignStatuses[String(row.campaign_id)] || {};
    const actions = includeConversions && Array.isArray(row.actions) ? row.actions : [];
    const conversions = actions.filter(action => CONVERSION_ACTIONS.has(action.action_type)).reduce((sum, action) => sum + (Number(action.value) || 0), 0);
    const actionValues = includeConversions && Array.isArray(row.action_values) ? row.action_values : [];
    const conversionValue = actionValues.filter(action => PURCHASE_ACTIONS.has(action.action_type)).reduce((sum, action) => sum + (Number(action.value) || 0), 0);
    const spend = Number(row.spend || 0);
    const clicks = Number(row.clicks || 0);
    const roasValues = includeConversions && Array.isArray(row.purchase_roas) ? row.purchase_roas : [];
    const roas = roasValues.length ? Number(roasValues[0].value) || null : (spend > 0 && conversionValue > 0 ? Number((conversionValue / spend).toFixed(4)) : null);
    return {
      platform: 'META',
      placementPlatform,
      clientId: tenantId,
      adAccountId: accountId,
      adAccountName: account.name || accountId,
      currency: account.currency || 'UNKNOWN',
      campaignId: String(row.campaign_id || ''),
      campaignName: row.campaign_name || campaign.name || `Meta campaign ${row.campaign_id}`,
      objective: row.objective || campaign.objective || '',
      status: String(campaign.effective_status || campaign.status || 'NOT_RETURNED').toUpperCase(),
      dailyBudget: campaign.daily_budget ? Number(campaign.daily_budget) / 100 : null,
      lifetimeBudget: campaign.lifetime_budget ? Number(campaign.lifetime_budget) / 100 : null,
      startTime: campaign.start_time || null,
      endTime: campaign.stop_time || null,
      date: row.date_start,
      spend, impressions: Number(row.impressions || 0), reach: Number(row.reach || 0), clicks, ctr: Number(row.ctr || 0), cpc: Number(row.cpc || 0), conversionValue, roas,
      costPerConversion: conversions > 0 ? Number((spend / conversions).toFixed(2)) : null,
      conversionRate: clicks > 0 ? Number(((conversions / clicks) * 100).toFixed(4)) : null,
      conversions,
      conversionActions: actions.filter(action => CONVERSION_ACTIONS.has(action.action_type)).map(action => ({ type: action.action_type, value: Number(action.value) || 0 })),
    };
  };
  return {
    placementRows: placementRows.map(row => normalize(row, String(row.publisher_platform || 'unknown').toUpperCase(), false)),
    dailyRows: actionRows.map(row => normalize(row, 'ALL', true)),
  };
}

function periodKey(date, period) {
  if (period === 'daily') return date;
  const d = new Date(`${date}T00:00:00Z`);
  if (period === 'monthly') return `${date.slice(0, 7)}`;
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

function aggregate(rows, groupFn) {
  const groups = new Map();
  for (const row of rows) {
    const key = groupFn(row);
    if (!groups.has(key)) groups.set(key, { ...row, spend: 0, impressions: 0, reach: 0, clicks: 0, conversions: 0, conversionValue: 0, conversionActions: [] });
    const item = groups.get(key);
    for (const metric of ['spend', 'impressions', 'reach', 'clicks', 'conversions', 'conversionValue']) item[metric] += Number(row[metric]) || 0;
    for (const action of row.conversionActions || []) {
      const existing = item.conversionActions.find(entry => entry.type === action.type);
      if (existing) existing.value += action.value;
      else item.conversionActions.push({ ...action });
    }
  }
  return [...groups.values()].map(item => ({
    ...item,
    ctr: item.impressions > 0 ? Number((item.clicks / item.impressions * 100).toFixed(4)) : null,
    cpc: item.clicks > 0 ? Number((item.spend / item.clicks).toFixed(2)) : null,
    costPerConversion: Number(item.conversions) > 0 ? Number((item.spend / item.conversions).toFixed(2)) : null,
    conversionRate: Number(item.conversions) > 0 && item.clicks > 0 ? Number((item.conversions / item.clicks * 100).toFixed(4)) : null,
    roas: item.spend > 0 && item.conversionValue > 0 ? Number((item.conversionValue / item.spend).toFixed(4)) : null,
  }));
}

async function generateAgencyReport({ clientId = 'all', from, to, user = null } = {}) {
  const range = validateRange(from, to);
  const tenantRows = await db.query('SELECT id,name,code FROM tenants ORDER BY name ASC');
  const allClients = tenantRows.rows || [];
  const clients = clientId === 'all' ? allClients : allClients.filter(c => String(c.id) === String(clientId) || String(c.code) === String(clientId));
  if (!clients.length) throw Object.assign(new Error('No matching client workspace was found.'), { status: 404 });

  const connections = [];
  const jobs = [];
  for (const client of clients) {
    try {
      const status = await metalogin.getStatus(client.id);
      const token = status.accessToken || status.metaAccessToken;
      if (!token) { connections.push({ clientId: client.id, clientName: client.name, connected: false, message: 'Meta OAuth is not connected.' }); continue; }
      const assets = await metalogin.discoverLiveMetaAssets(client.id, token);
      if (!assets.isLiveApiConnected) { connections.push({ clientId: client.id, clientName: client.name, connected: false, message: 'Meta authorization could not be verified.' }); continue; }
      const visibleAccounts = [];
      for (const account of assets.liveAdAccounts || []) {
        try {
          if (user) await require('./access-control').assertAdAccountAccess({ tenantId: client.id, user, adAccountId: account.id, action: 'read' });
          visibleAccounts.push(account);
        } catch (error) {
          if (error.status !== 403) throw error;
        }
      }
      connections.push({ clientId: client.id, clientName: client.name, connected: true, accountCount: visibleAccounts.length });
      for (const account of visibleAccounts) jobs.push({ client, token, account });
    } catch (error) {
      connections.push({ clientId: client.id, clientName: client.name, connected: false, message: error.message || 'Meta connection check failed.' });
    }
  }

  const rawRows = [];
  const placementRows = [];
  const accountErrors = [];
  let index = 0;
  const worker = async () => {
    while (index < jobs.length) {
      const job = jobs[index++];
      try {
        const result = await fetchAccountDailyInsights({ tenantId: job.client.id, account: job.account, token: job.token, from: range.from, to: range.to });
        rawRows.push(...result.dailyRows.map(row => ({ ...row, clientName: job.client.name })));
        placementRows.push(...result.placementRows.map(row => ({ ...row, clientName: job.client.name })));
      } catch (error) {
        accountErrors.push({ clientId: job.client.id, clientName: job.client.name, adAccountId: job.account.id, message: error.response?.data?.error?.message || error.message || 'Meta insights request failed.' });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));

  // CRM attribution is kept separate from Meta's modeled/attributed conversion
  // metrics. Only a persisted CRM campaign ID match is attributed here.
  const crmCampaigns = new Map();
  const crmClients = new Map();
  let crmUnattributed = 0;
  const dayAfterEnd = new Date(`${range.to}T00:00:00Z`);
  dayAfterEnd.setUTCDate(dayAfterEnd.getUTCDate() + 1);
  for (const client of clients) {
    const records = await db.query(
      'SELECT payload_json FROM leadsflow_records WHERE tenant_id=$1 AND created_at >= $2 AND created_at < $3 ORDER BY created_at DESC',
      [String(client.id).toLowerCase(), `${range.from} 00:00:00`, `${dayAfterEnd.toISOString().slice(0, 10)} 00:00:00`]
    ).catch(() => ({ rows: [] }));
    for (const record of records.rows || []) {
      let lead;
      try { lead = JSON.parse(record.payload_json); } catch (error) { continue; }
      const isMetaLead = String(lead.source || '').toUpperCase().includes('META') || Boolean(lead.leadgenId);
      if (!isMetaLead) continue;
      const clientKey = String(client.id);
      if (!crmClients.has(clientKey)) crmClients.set(clientKey, { clientId: clientKey, clientName: client.name, leads: 0, qualified: 0, won: 0, actualRevenue: 0, currency: 'INR' });
      const clientTotal = crmClients.get(clientKey);
      clientTotal.leads += 1;
      if (['QUALIFIED', 'MEETING_BOOKED', 'PROPOSAL_SENT', 'WON'].includes(String(lead.stage).toUpperCase())) clientTotal.qualified += 1;
      if (String(lead.stage).toUpperCase() === 'WON' && Number(lead.wonRevenue) > 0) {
        clientTotal.won += 1;
        clientTotal.actualRevenue += Number(lead.wonRevenue);
      }
      if (!lead.campaignId) { crmUnattributed += 1; continue; }
      const key = `${clientKey}|${lead.campaignId}`;
      if (!crmCampaigns.has(key)) crmCampaigns.set(key, { clientId: clientKey, clientName: client.name, campaignId: String(lead.campaignId), campaignName: lead.campaignName || null, leads: 0, qualified: 0, won: 0, actualRevenue: 0, currency: 'INR', attributionSource: 'CRM_CAMPAIGN_ID_MATCH' });
      const campaign = crmCampaigns.get(key);
      campaign.leads += 1;
      if (['QUALIFIED', 'MEETING_BOOKED', 'PROPOSAL_SENT', 'WON'].includes(String(lead.stage).toUpperCase())) campaign.qualified += 1;
      if (String(lead.stage).toUpperCase() === 'WON' && Number(lead.wonRevenue) > 0) {
        campaign.won += 1;
        campaign.actualRevenue += Number(lead.wonRevenue);
      }
    }
  }

  const metrics = ['spend', 'impressions', 'reach', 'clicks', 'conversions', 'conversionValue'];
  const summarize = (rows) => {
    const result = { campaigns: new Set(rows.map(row => `${row.clientId}:${row.campaignId}`)).size, spendByCurrency: {}, impressions: 0, reach: 0, clicks: 0, conversions: 0, conversionValueByCurrency: {}, ctr: null, cpcByCurrency: {}, costPerConversionByCurrency: {}, conversionRate: null, roasByCurrency: {} };
    for (const row of rows) {
      result.spendByCurrency[row.currency] = (result.spendByCurrency[row.currency] || 0) + row.spend;
      result.conversionValueByCurrency[row.currency] = (result.conversionValueByCurrency[row.currency] || 0) + (Number(row.conversionValue) || 0);
      for (const metric of metrics.slice(1)) result[metric] += Number(row[metric]) || 0;
    }
    result.ctr = result.impressions > 0 ? Number((result.clicks / result.impressions * 100).toFixed(4)) : null;
    for (const currency of Object.keys(result.spendByCurrency)) {
      const spend = result.spendByCurrency[currency];
      result.cpcByCurrency[currency] = result.clicks > 0 ? Number((spend / result.clicks).toFixed(2)) : null;
      result.costPerConversionByCurrency[currency] = result.conversions > 0 ? Number((spend / result.conversions).toFixed(2)) : null;
      result.roasByCurrency[currency] = spend > 0 && result.conversionValueByCurrency[currency] > 0 ? Number((result.conversionValueByCurrency[currency] / spend).toFixed(4)) : null;
    }
    result.conversionRate = result.clicks > 0 ? Number((result.conversions / result.clicks * 100).toFixed(4)) : null;
    return { ...result, spendByCurrency: result.spendByCurrency };
  };
  const crmByCampaign = new Map([...crmCampaigns.values()].map(row => [`${row.clientId}|${row.campaignId}`, row]));
  const campaignRows = aggregate(rawRows, row => [row.clientId, row.adAccountId, row.campaignId, row.placementPlatform, row.currency].join('|')).map(row => {
    const crm = crmByCampaign.get(`${row.clientId}|${row.campaignId}`);
    return {
      ...row,
      date: undefined,
      crmAttributionSource: 'TENANT_CRM_CAMPAIGN_ID_MATCH',
      crmLeads: crm?.leads || 0,
      crmQualified: crm?.qualified || 0,
      crmWon: crm?.won || 0,
      crmActualRevenue: crm?.actualRevenue || 0,
      crmRevenueCurrency: crm?.currency || 'INR',
    };
  });
  const placementCampaignRows = aggregate(placementRows, row => [row.clientId, row.adAccountId, row.campaignId, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, conversions: null, conversionActions: [], date: undefined }));
  const clientRows = aggregate(rawRows, row => [row.clientId, row.clientName, row.currency].join('|')).map(row => ({ ...row, campaignId: undefined, campaignName: undefined, date: undefined }));
  const platformRows = aggregate(placementRows, row => [row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, conversions: null, conversionActions: [], clientId: undefined, clientName: undefined, campaignId: undefined, campaignName: undefined, date: undefined }));
  const dailyRows = aggregate(rawRows, row => [row.date, row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, campaignId: undefined, campaignName: undefined }));
  const weeklyRows = aggregate(rawRows, row => [periodKey(row.date, 'weekly'), row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, date: periodKey(row.date, 'weekly'), campaignId: undefined, campaignName: undefined }));
  const monthlyRows = aggregate(rawRows, row => [periodKey(row.date, 'monthly'), row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, date: periodKey(row.date, 'monthly'), campaignId: undefined, campaignName: undefined }));
  const placementDailyRows = aggregate(placementRows, row => [row.date, row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, conversions: null, conversionActions: [], campaignId: undefined, campaignName: undefined }));
  const placementWeeklyRows = aggregate(placementRows, row => [periodKey(row.date, 'weekly'), row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, conversions: null, conversionActions: [], date: periodKey(row.date, 'weekly'), campaignId: undefined, campaignName: undefined }));
  const placementMonthlyRows = aggregate(placementRows, row => [periodKey(row.date, 'monthly'), row.clientId, row.clientName, row.placementPlatform, row.currency].join('|')).map(row => ({ ...row, conversions: null, conversionActions: [], date: periodKey(row.date, 'monthly'), campaignId: undefined, campaignName: undefined }));
  return {
    source: rawRows.length ? 'META_MARKETING_API_PLUS_TENANT_CRM' : 'TENANT_CRM_ONLY', platform: 'META', from: range.from, to: range.to, generatedAt: new Date().toISOString(),
    summary: summarize(rawRows), campaigns: campaignRows, placementCampaigns: placementCampaignRows, clients: clientRows, placements: platformRows,
    crmAttribution: { source: 'TENANT_CRM_CAMPAIGN_ID_MATCH', window: { from: range.from, to: range.to }, unattributedLeadCount: crmUnattributed, clients: [...crmClients.values()], campaigns: [...crmCampaigns.values()] },
    daily: dailyRows, weekly: weeklyRows, monthly: monthlyRows, placementDaily: placementDailyRows, placementWeekly: placementWeeklyRows, placementMonthly: placementMonthlyRows, connections, accountErrors,
  };
}

module.exports = { generateAgencyReport, validateRange };
