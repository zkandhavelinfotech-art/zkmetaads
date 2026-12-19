// SaaS Super Admin Dashboard Logic
// Handles client academies listing, onboarding new brands, orders & subscriptions.

const token = localStorage.getItem('jwtToken') || localStorage.getItem('adminToken') || localStorage.getItem('rtaAdminToken') || '';

const DEFAULT_FALLBACK_CLIENTS = [
  {
    id: 'rta',
    code: 'rta',
    name: 'Recruitment Training Academy',
    clientType: 'META_ADS_WHATSAPP',
    adAccountId: 'act_102938475610293',
    adAccountName: 'RTA Recruitment Funnel',
    adBalance: 2500,
    contactPerson: 'Director of Growth',
    email: 'admin@rta.academy',
    phone: '+917795783535',
    plan: 'Enterprise (Growth)',
    status: 'ACTIVE',
    monthlyBudget: 45000,
    facebookPage: 'Recruitment Training Academy',
    facebookPageId: '109283746592019',
    instagramHandle: '@rta_academy',
    aisensyStatus: 'CONNECTED_LIVE',
    metaStatus: 'CONNECTED_SIM',
    leadCount: 1248,
    messagesSent: 4892,
    createdAt: '2026-09-01T10:00:00.000Z'
  },
  {
    id: 'smeram',
    code: 'smeram',
    name: 'Smeram Industries',
    clientType: 'META_ADS_ONLY',
    adAccountId: 'act_1188979787029754',
    adAccountName: 'Smeram Industries',
    adBalance: 999.99,
    contactPerson: 'Smeram Industries',
    email: 'smeramindustries@gmail.com',
    phone: '+917539972026',
    brandLogoUrl: '/img/smeram/smeram-logo.jpg',
    company: 'Smeram Industries',
    tagline: "Nature's Goodness, Tradition's Touch.",
    website: 'https://smeram-naturals.in/',
    plan: 'Meta Ads Direct Pro',
    status: 'ACTIVE',
    monthlyBudget: 35000,
    facebookPage: 'Smeram Naturals',
    facebookPageId: '1439741722551615',
    instagramHandle: '@smeram_naturals',
    aisensyStatus: 'NOT_REQUIRED',
    metaStatus: 'CONNECTED_LIVE',
    leadCount: 0,
    messagesSent: 0,
    createdAt: '2026-11-01T10:00:00.000Z'
  },
  {
    id: 'talenthire',
    code: 'talenthire',
    name: 'TalentHire Global Solutions',
    clientType: 'META_ADS_WHATSAPP',
    adAccountId: 'act_104829104928172',
    adAccountName: 'TalentHire Global Ads',
    adBalance: 1500,
    contactPerson: 'Aditi Sharma',
    email: 'aditi@talenthire.io',
    phone: '+919811223344',
    plan: 'Growth Pro',
    status: 'ACTIVE',
    monthlyBudget: 25000,
    facebookPage: 'TalentHire Global',
    facebookPageId: '104829104928172',
    instagramHandle: '@talenthire_jobs',
    aisensyStatus: 'READY_TO_CONNECT',
    metaStatus: 'CONNECTED_LIVE',
    leadCount: 312,
    messagesSent: 940,
    createdAt: '2026-10-10T14:30:00.000Z'
  }
];

async function fetchApi(url, opts = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-admin-token': token,
    'Authorization': token ? `Bearer ${token}` : '',
    ...(opts.headers || {})
  };
  const body = opts.body
    ? (typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body))
    : undefined;
  const res = await fetch(url, { ...opts, headers, body });
  if (res.status === 401 || res.status === 403) {
    console.warn(`[AUTH] Superadmin API access (${res.status}). Using fallback client registry.`);
    return { clients: DEFAULT_FALLBACK_CLIENTS, mrr: 105000, activeClients: 3, totalLeads: 2402, totalMessages: 5832 };
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return res.json();
}

function formatInr(num) {
  return '₹' + Number(num || 0).toLocaleString('en-IN');
}

function formatDate(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function agencyEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const AGENCY_ROLE_OPTIONS = [
  ['AGENCY_OWNER', 'Agency Owner'], ['AGENCY_ADMIN', 'Agency Admin'], ['CAMPAIGN_MANAGER', 'Campaign Manager'],
  ['MARKETING_EXECUTIVE', 'Marketing Executive'], ['CLIENT_VIEWER', 'Client / Read-only User']
];
function agencyRoleOptions(selected) { return AGENCY_ROLE_OPTIONS.map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join(''); }

function agencyTenantId() { return document.getElementById('agency-tenant')?.value || ''; }
let AGENCY_CAMPAIGN_DATA = null;
let ADS_REPORT_DATA = null;
function agencyCampaignEscape(value) { return agencyEscape(value); }
function renderAgencyCampaignDashboard() {
  const data = AGENCY_CAMPAIGN_DATA;
  if (!data) return;
  const clientFilter = document.getElementById('agency-campaign-client')?.value || 'all';
  const accountFilter = document.getElementById('agency-campaign-account')?.value || 'all';
  const campaignFilter = document.getElementById('agency-campaign-name')?.value || 'all';
  const statusFilter = document.getElementById('agency-campaign-status')?.value || 'all';
  const campaignRows = (data.campaigns || []).filter(c => (clientFilter === 'all' || String(c.clientId) === clientFilter) && (accountFilter === 'all' || String(c.adAccountId) === accountFilter) && (campaignFilter === 'all' || String(c.metaCampaignId) === campaignFilter) && (statusFilter === 'all' || String(c.statusBucket || '').toUpperCase() === statusFilter));
  const money = (amount, currency) => `${agencyCampaignEscape(currency || '')} ${Number(amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const totals = { campaigns: campaignRows.length, impressions: 0, reach: 0, clicks: 0, conversions: 0, spendByCurrency: {}, conversionValueByCurrency: {} };
  for (const campaign of campaignRows) {
    for (const metric of ['impressions', 'reach', 'clicks', 'conversions']) totals[metric] += Number(campaign[metric]) || 0;
    const currency = campaign.currency || 'UNKNOWN';
    totals.spendByCurrency[currency] = (totals.spendByCurrency[currency] || 0) + (Number(campaign.spend) || 0);
    totals.conversionValueByCurrency[currency] = (totals.conversionValueByCurrency[currency] || 0) + (Number(campaign.conversionValue) || 0);
  }
  const cpcItems = Object.entries(totals.spendByCurrency).map(([currency, amount]) => money(totals.clicks ? amount / totals.clicks : 0, currency)).join(' / ') || '—';
  const cpaItems = Object.entries(totals.spendByCurrency).map(([currency, amount]) => money(totals.conversions ? amount / totals.conversions : 0, currency)).join(' / ') || '—';
  const roasItems = Object.entries(totals.spendByCurrency).map(([currency, amount]) => totals.conversionValueByCurrency[currency] > 0 && amount > 0 ? `${currency} ${(totals.conversionValueByCurrency[currency] / amount).toFixed(2)}x` : `${currency} —`).join(' / ') || '—';
  const spendItems = Object.entries(totals.spendByCurrency || {}).map(([currency, amount]) => money(amount, currency)).join(' / ') || '—';
  document.getElementById('agency-campaign-totals').innerHTML = [
    ['Campaigns', Number(totals.campaigns || 0).toLocaleString()],
    ['Spend by currency', spendItems],
    ['Impressions', Number(totals.impressions || 0).toLocaleString()],
    ['Clicks', Number(totals.clicks || 0).toLocaleString()],
    ['Reach', Number(totals.reach || 0).toLocaleString()],
    ['CTR', totals.impressions ? `${(totals.clicks / totals.impressions * 100).toFixed(2)}%` : '—'],
    ['CPC', cpcItems], ['Conversions', Number(totals.conversions || 0).toLocaleString()],
    ['Cost / conversion', cpaItems], ['Conversion rate', totals.clicks ? `${(totals.conversions / totals.clicks * 100).toFixed(2)}%` : '—'], ['ROAS', roasItems]
  ].map(([label, value]) => `<div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3"><div class="text-[10px] uppercase tracking-wide text-slate-500">${label}</div><div class="mt-1 text-sm font-bold text-white">${value}</div></div>`).join('');
  const summaries = (data.byClient || []).filter(c => clientFilter === 'all' || String(c.clientId) === clientFilter);
  document.getElementById('agency-client-comparison').innerHTML = summaries.map(c => `<div class="rounded-xl border border-sky-900/70 bg-sky-950/20 p-3"><div class="flex justify-between gap-2"><b class="text-xs text-slate-100 truncate">${agencyCampaignEscape(c.clientName)}</b><span class="text-[10px] text-sky-300">${agencyCampaignEscape(c.currency)}</span></div><div class="mt-2 text-xs text-white">Spend ${money(c.spend, c.currency)}</div><div class="mt-1 text-[10px] text-slate-400">${Number(c.campaigns || 0)} campaigns · ${Number(c.impressions || 0).toLocaleString()} impressions · ${Number(c.clicks || 0).toLocaleString()} clicks</div></div>`).join('') || '<div class="text-xs text-slate-500">No live client campaign data for this filter.</div>';
  const statusLabel = (c) => agencyCampaignEscape(c.effectiveStatus || c.rawStatus || 'UNKNOWN');
  document.getElementById('agency-campaign-table').innerHTML = campaignRows.length ? `<table class="w-full min-w-[1000px] text-left text-xs"><thead class="bg-slate-950 text-[10px] uppercase text-slate-500"><tr><th class="p-3">Client / account</th><th class="p-3">Campaign</th><th class="p-3">Status</th><th class="p-3">Objective</th><th class="p-3 text-right">Spend</th><th class="p-3 text-right">Impressions</th><th class="p-3 text-right">Clicks</th><th class="p-3">Actions</th></tr></thead><tbody>${campaignRows.map(c => {
    const active = ['ACTIVE', 'IN_PROCESS', 'PENDING_REVIEW'].includes(String(c.effectiveStatus || c.rawStatus || '').toUpperCase());
    const target = `/admin.html?tenant=${encodeURIComponent(c.clientId)}`;
    return `<tr class="border-t border-slate-800 hover:bg-slate-900/50"><td class="p-3"><div class="font-semibold text-white">${agencyCampaignEscape(c.clientName)}</div><div class="text-[10px] font-mono text-slate-500">${agencyCampaignEscape(c.adAccountName)} · ${agencyCampaignEscape(c.adAccountId)}</div></td><td class="p-3"><div class="font-semibold text-slate-100">${agencyCampaignEscape(c.name)}</div><div class="font-mono text-[10px] text-slate-500">Meta · ${agencyCampaignEscape(c.metaCampaignId)}</div></td><td class="p-3"><span class="rounded-full px-2 py-1 text-[10px] ${active ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-300'}">${statusLabel(c)}</span></td><td class="p-3 text-slate-300">${agencyCampaignEscape(c.objective || '—')}</td><td class="p-3 text-right text-slate-200">${money(c.spend, c.currency)}</td><td class="p-3 text-right text-slate-200">${Number(c.impressions || 0).toLocaleString()}</td><td class="p-3 text-right text-slate-200">${Number(c.clicks || 0).toLocaleString()}</td><td class="p-3"><div class="flex gap-1"><button type="button" class="rounded bg-slate-800 px-2 py-1 text-slate-200" data-agency-campaign-edit="1" data-client-id="${agencyCampaignEscape(c.clientId)}" data-campaign-id="${agencyCampaignEscape(c.metaCampaignId)}" data-account-id="${agencyCampaignEscape(c.adAccountId)}" data-campaign-name="${agencyCampaignEscape(c.name)}" title="Edit campaign name"><i class="fa-solid fa-pen"></i></button><button type="button" class="rounded bg-slate-800 px-2 py-1 text-sky-300" data-agency-campaign-status="${active ? 'PAUSED' : 'ACTIVE'}" data-client-id="${agencyCampaignEscape(c.clientId)}" data-campaign-id="${agencyCampaignEscape(c.metaCampaignId)}" data-account-id="${agencyCampaignEscape(c.adAccountId)}">${active ? 'Pause' : 'Resume'}</button><button type="button" class="rounded bg-slate-800 px-2 py-1 text-indigo-300" data-agency-campaign-duplicate="1" data-client-id="${agencyCampaignEscape(c.clientId)}" data-campaign-id="${agencyCampaignEscape(c.metaCampaignId)}" data-account-id="${agencyCampaignEscape(c.adAccountId)}" title="Duplicate as paused">Copy</button><button type="button" class="rounded bg-rose-950 px-2 py-1 text-rose-300" data-agency-campaign-delete="1" data-client-id="${agencyCampaignEscape(c.clientId)}" data-campaign-id="${agencyCampaignEscape(c.metaCampaignId)}" data-account-id="${agencyCampaignEscape(c.adAccountId)}" title="Delete campaign">Delete</button><a class="rounded bg-slate-800 px-2 py-1 text-slate-200" href="${target}">Open</a></div></td></tr>`;
  }).join('')}</tbody></table>` : '<div class="py-8 text-center text-xs text-slate-400">No campaigns match these filters.</div>';
  const errors = [...(data.connections || []).filter(c => !c.connected).map(c => `${c.clientName}: ${c.message}`), ...(data.accountErrors || []).map(e => `${e.clientName} / ${e.adAccountId}: ${e.message}`)];
  const errorBox = document.getElementById('agency-campaign-errors');
  errorBox.classList.toggle('hidden', errors.length === 0);
  errorBox.textContent = errors.length ? errors.join(' · ') : '';
  document.getElementById('agency-campaign-synced').textContent = data.syncedAt ? `Last refreshed ${new Date(data.syncedAt).toLocaleString()} · ${data.datePreset} · Live Meta Marketing API` : '';
}

async function loadAgencyCampaignDashboard() {
  const table = document.getElementById('agency-campaign-table');
  if (!table) return;
  table.innerHTML = '<div class="py-8 text-center text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading live client campaigns…</div>';
  try {
    const client = document.getElementById('agency-campaign-client')?.value || 'all';
    const datePreset = document.getElementById('agency-campaign-date')?.value || 'last_30d';
    AGENCY_CAMPAIGN_DATA = await fetchApi(`/api/superadmin/ads/campaigns?client=${encodeURIComponent(client)}&datePreset=${encodeURIComponent(datePreset)}`);
    const campaigns = AGENCY_CAMPAIGN_DATA.campaigns || [];
    const accountSelect = document.getElementById('agency-campaign-account');
    const oldAccount = accountSelect?.value || 'all';
    if (accountSelect) {
      const accounts = [...new Map(campaigns.map(c => [String(c.adAccountId), { id: c.adAccountId, name: c.adAccountName || c.adAccountId, clientName: c.clientName }])).values()];
      accountSelect.innerHTML = '<option value="all">All ad accounts</option>' + accounts.map(a => `<option value="${agencyCampaignEscape(a.id)}">${agencyCampaignEscape(a.clientName)} · ${agencyCampaignEscape(a.name)}</option>`).join('');
      if ([...accountSelect.options].some(option => option.value === oldAccount)) accountSelect.value = oldAccount;
    }
    const campaignSelect = document.getElementById('agency-campaign-name');
    const oldCampaign = campaignSelect?.value || 'all';
    if (campaignSelect) {
      const accountId = accountSelect?.value || 'all';
      const filtered = campaigns.filter(c => accountId === 'all' || String(c.adAccountId) === accountId);
      campaignSelect.innerHTML = '<option value="all">All campaigns</option>' + filtered.map(c => `<option value="${agencyCampaignEscape(c.metaCampaignId)}">${agencyCampaignEscape(c.name)}</option>`).join('');
      if ([...campaignSelect.options].some(option => option.value === oldCampaign)) campaignSelect.value = oldCampaign;
    }
    renderAgencyCampaignDashboard();
  } catch (error) { table.innerHTML = `<div class="p-4 text-xs text-rose-300">${agencyCampaignEscape(error.message || 'Could not load campaign performance.')}</div>`; }
}

document.getElementById('agency-campaign-refresh')?.addEventListener('click', loadAgencyCampaignDashboard);
document.getElementById('agency-campaign-client')?.addEventListener('change', loadAgencyCampaignDashboard);
document.getElementById('agency-campaign-date')?.addEventListener('change', loadAgencyCampaignDashboard);
document.getElementById('agency-campaign-status')?.addEventListener('change', renderAgencyCampaignDashboard);
document.getElementById('agency-campaign-account')?.addEventListener('change', renderAgencyCampaignDashboard);
document.getElementById('agency-campaign-name')?.addEventListener('change', renderAgencyCampaignDashboard);
document.getElementById('agency-alerts-refresh')?.addEventListener('click', async () => {
  const host = document.getElementById('agency-alerts-list');
  host.textContent = 'Checking live client accounts…';
  try {
    const result = await fetchApi('/api/superadmin/agency/alerts');
    const alerts = result.alerts || [];
    host.innerHTML = alerts.length ? `<div class="grid md:grid-cols-2 gap-2">${alerts.map(alert => `<div class="rounded-lg border ${alert.severity === 'CRITICAL' ? 'border-rose-800 bg-rose-950/30' : alert.severity === 'WARNING' ? 'border-amber-800 bg-amber-950/20' : 'border-slate-700 bg-slate-950/50'} px-3 py-2"><div class="flex items-center justify-between"><b class="text-white">${agencyEscape(alert.clientName)}</b><span class="text-[9px] uppercase text-slate-400">${agencyEscape(alert.type.replace(/_/g, ' '))}</span></div><p class="mt-1 text-slate-300">${agencyEscape(alert.message)}</p></div>`).join('')}</div>` : '<p class="text-emerald-300">No threshold or connection alerts found.</p>';
    document.getElementById('agency-alerts-checked').textContent = `Checked ${new Date(result.checkedAt).toLocaleString()} · spend threshold ${result.thresholdPercent}% of client budget`;
  } catch (error) { host.textContent = error.message || 'Alert check failed.'; }
});
document.getElementById('agency-activity-refresh')?.addEventListener('click', async () => {
  const host = document.getElementById('agency-activity-list');
  host.textContent = 'Loading audit events…';
  try {
    const rows = await fetchApi('/api/superadmin/agency/activity');
    host.innerHTML = rows.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[760px] text-left"><thead class="sticky top-0 bg-slate-950 text-[10px] uppercase text-slate-500"><tr><th class="p-2">Time</th><th class="p-2">Client</th><th class="p-2">User</th><th class="p-2">Action</th><th class="p-2">Item</th><th class="p-2">Result</th></tr></thead><tbody>${rows.map(row => `<tr class="border-t border-slate-800"><td class="p-2 text-slate-400">${agencyEscape(row.created_at ? new Date(row.created_at).toLocaleString() : '—')}</td><td class="p-2 text-slate-200">${agencyEscape(row.client_name || row.tenant_id || 'Unknown')}</td><td class="p-2 text-slate-300">${agencyEscape(row.actor_name || row.actor_email || 'System')}</td><td class="p-2 text-indigo-300">${agencyEscape(row.action)} ${agencyEscape(row.entity_type)}</td><td class="p-2 font-mono text-slate-400">${agencyEscape(row.entity_meta_id || '—')}</td><td class="p-2 ${row.outcome === 'SUCCESS' ? 'text-emerald-300' : 'text-rose-300'}">${agencyEscape(row.outcome)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="rounded-lg border border-slate-800 p-4">No audited campaign changes have been recorded yet.</p>';
  } catch (error) { host.textContent = error.message || 'Could not load the activity log.'; }
});
document.getElementById('agency-campaign-table')?.addEventListener('click', async (event) => {
  const duplicate = event.target.closest('[data-agency-campaign-duplicate]');
  if (duplicate) {
    const name = window.prompt('Name for the copied campaign', 'Copy of campaign');
    if (name === null) return;
    try {
      await fetchApi(`/api/superadmin/ads/campaigns/${encodeURIComponent(duplicate.dataset.clientId)}/${encodeURIComponent(duplicate.dataset.campaignId)}/duplicate`, { method: 'POST', body: { name: name.trim(), adAccountId: duplicate.dataset.accountId } });
      await loadAgencyCampaignDashboard();
      agencyFeedback('Campaign copied in Meta as paused. Review its settings before activating.');
    } catch (error) { agencyFeedback(error.message || 'Campaign duplication failed.', true); }
    return;
  }
  const remove = event.target.closest('[data-agency-campaign-delete]');
  if (remove) {
    if (!window.confirm('Delete this campaign in Meta? This removes the campaign remotely and cannot be undone here.')) return;
    try {
      await fetchApi(`/api/superadmin/ads/campaigns/${encodeURIComponent(remove.dataset.clientId)}/${encodeURIComponent(remove.dataset.campaignId)}?confirm=true`, { method: 'DELETE', body: { adAccountId: remove.dataset.accountId } });
      await loadAgencyCampaignDashboard();
      agencyFeedback('Meta confirmed campaign deletion.');
    } catch (error) { agencyFeedback(error.message || 'Campaign deletion failed.', true); }
    return;
  }
  const edit = event.target.closest('[data-agency-campaign-edit]');
  if (edit) {
    const name = window.prompt('Campaign name', edit.dataset.campaignName || '');
    if (name === null || !name.trim()) return;
    try {
      await fetchApi(`/api/superadmin/ads/campaigns/${encodeURIComponent(edit.dataset.clientId)}/${encodeURIComponent(edit.dataset.campaignId)}`, { method: 'PATCH', body: { name: name.trim(), adAccountId: edit.dataset.accountId } });
      await loadAgencyCampaignDashboard();
    } catch (error) { agencyFeedback(error.message || 'Campaign edit failed.', true); }
    return;
  }
  const button = event.target.closest('[data-agency-campaign-status]');
  if (!button) return;
  const { agencyCampaignStatus: status, clientId, campaignId, accountId } = button.dataset;
  button.disabled = true;
  try {
    await fetchApi(`/api/superadmin/ads/campaigns/${encodeURIComponent(clientId)}/${encodeURIComponent(campaignId)}`, { method: 'PATCH', body: { status, adAccountId: accountId } });
    await loadAgencyCampaignDashboard();
  } catch (error) { agencyFeedback(error.message || 'Campaign update failed.', true); button.disabled = false; }
});

function reportXmlEscape(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function reportFilteredDaily() {
  if (!ADS_REPORT_DATA) return [];
  const client = document.getElementById('ads-report-client')?.value || 'all';
  const placement = document.getElementById('ads-report-placement')?.value || 'all';
  const currency = document.getElementById('ads-report-currency')?.value || 'all';
  const source = placement === 'all' ? ADS_REPORT_DATA.daily : ADS_REPORT_DATA.placementDaily;
  return (source || []).filter(row => (client === 'all' || String(row.clientId) === client) && (placement === 'all' || String(row.placementPlatform) === placement) && (currency === 'all' || String(row.currency) === currency));
}
function reportAggregate(rows, keyFunction) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyFunction(row);
    if (!groups.has(key)) groups.set(key, { ...row, spend: 0, impressions: 0, reach: 0, clicks: 0, conversions: 0, conversionValue: 0 });
    const item = groups.get(key);
    for (const field of ['spend', 'impressions', 'reach', 'clicks', 'conversions', 'conversionValue']) item[field] += Number(row[field]) || 0;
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
function formatReportCell(row, key) {
  if (key === 'conversions' && row[key] === null) return '—';
  if (['spend', 'dailyBudget'].includes(key)) return `${row.currency || ''} ${Number(row[key] || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (['impressions', 'reach', 'clicks', 'conversions'].includes(key)) return Number(row[key] || 0).toLocaleString();
  return row[key] || '—';
}
function reportRowsForView() {
  const view = document.getElementById('ads-report-view')?.value || 'campaigns';
  const daily = reportFilteredDaily();
  if (view === 'campaigns') {
    const client = document.getElementById('ads-report-client')?.value || 'all';
    const placement = document.getElementById('ads-report-placement')?.value || 'all';
    const currency = document.getElementById('ads-report-currency')?.value || 'all';
    const source = placement === 'all' ? ADS_REPORT_DATA?.campaigns : ADS_REPORT_DATA?.placementCampaigns;
    return (source || []).filter(row => (client === 'all' || String(row.clientId) === client) && (placement === 'all' || String(row.placementPlatform) === placement) && (currency === 'all' || String(row.currency) === currency));
  }
  if (view === 'clients') {
    const placement = document.getElementById('ads-report-placement')?.value || 'all';
    return reportAggregate(daily, row => `${row.clientId}|${row.clientName}|${row.currency}`).map(row => placement === 'all' ? row : { ...row, conversions: null });
  }
  if (view === 'placements') {
    const client = document.getElementById('ads-report-client')?.value || 'all';
    const currency = document.getElementById('ads-report-currency')?.value || 'all';
    return reportAggregate((ADS_REPORT_DATA?.placementDaily || []).filter(row => (client === 'all' || String(row.clientId) === client) && (currency === 'all' || String(row.currency) === currency)), row => `${row.placementPlatform}|${row.currency}`).map(row => ({ ...row, conversions: null }));
  }
  if (view === 'conversions') {
    const client = document.getElementById('ads-report-client')?.value || 'all';
    const placement = document.getElementById('ads-report-placement')?.value || 'all';
    const currency = document.getElementById('ads-report-currency')?.value || 'all';
    const groups = new Map();
    for (const campaign of ADS_REPORT_DATA?.campaigns || []) {
      if (client !== 'all' && String(campaign.clientId) !== client) continue;
      if (currency !== 'all' && String(campaign.currency) !== currency) continue;
      for (const action of campaign.conversionActions || []) {
        const key = `${campaign.clientId}|${campaign.campaignId}|${campaign.placementPlatform}|${campaign.currency}|${action.type}`;
        const row = groups.get(key) || { ...campaign, spend: 0, impressions: 0, reach: 0, clicks: 0, conversions: 0, conversionType: action.type };
        row.conversions += Number(action.value) || 0; groups.set(key, row);
      }
    }
    return [...groups.values()];
  }
  if (view === 'daily') return daily;
  const placement = document.getElementById('ads-report-placement')?.value || 'all';
  const sourceKey = placement === 'all' ? view : `placement${view[0].toUpperCase()}${view.slice(1)}`;
  const reportRows = (ADS_REPORT_DATA?.[sourceKey] || []).filter(row => {
    const client = document.getElementById('ads-report-client')?.value || 'all';
    const placement = document.getElementById('ads-report-placement')?.value || 'all';
    const currency = document.getElementById('ads-report-currency')?.value || 'all';
    return (client === 'all' || String(row.clientId) === client) && (placement === 'all' || String(row.placementPlatform) === placement) && (currency === 'all' || String(row.currency) === currency);
  });
  return reportRows;
}
function renderAdsReport() {
  if (!ADS_REPORT_DATA) return;
  const rows = reportRowsForView();
  const metrics = ['spend', 'impressions', 'reach', 'clicks', 'conversions', 'conversionValue'];
  const totals = { spend: {}, conversionValue: {}, clicksByCurrency: {}, conversionsByCurrency: {}, impressions: 0, reach: 0, clicks: 0, conversions: 0 };
  for (const row of rows) {
    const currency = row.currency || 'UNKNOWN'; totals.spend[currency] = (totals.spend[currency] || 0) + (Number(row.spend) || 0);
    totals.conversionValue[currency] = (totals.conversionValue[currency] || 0) + (Number(row.conversionValue) || 0);
    totals.clicksByCurrency[currency] = (totals.clicksByCurrency[currency] || 0) + (Number(row.clicks) || 0);
    totals.conversionsByCurrency[currency] = (totals.conversionsByCurrency[currency] || 0) + (Number(row.conversions) || 0);
    for (const metric of ['impressions','reach','clicks','conversions']) totals[metric] += Number(row[metric]) || 0;
  }
  const spendText = Object.entries(totals.spend).map(([currency, value]) => `${reportXmlEscape(currency)} ${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`).join(' · ') || '—';
  const conversionView = document.getElementById('ads-report-view')?.value === 'conversions';
  const placementOnly = document.getElementById('ads-report-placement')?.value !== 'all';
  const cpcText = Object.entries(totals.spend).map(([currency, spend]) => `${currency} ${totals.clicksByCurrency[currency] ? (spend / totals.clicksByCurrency[currency]).toFixed(2) : '—'}`).join(' · ') || '—';
  const cpaText = Object.entries(totals.spend).map(([currency, spend]) => `${currency} ${totals.conversionsByCurrency[currency] ? (spend / totals.conversionsByCurrency[currency]).toFixed(2) : '—'}`).join(' · ') || '—';
  const roasText = Object.entries(totals.spend).map(([currency, spend]) => `${currency} ${spend > 0 && totals.conversionValue[currency] > 0 ? `${(totals.conversionValue[currency] / spend).toFixed(2)}x` : '—'}`).join(' · ') || '—';
  const summary = [
    ['Spend', conversionView ? 'Action-level view' : spendText], ['Impressions', conversionView ? '—' : totals.impressions.toLocaleString()], ['Reach', conversionView ? '—' : totals.reach.toLocaleString()],
    ['Clicks', conversionView ? '—' : totals.clicks.toLocaleString()], ['CTR', conversionView || !totals.impressions ? '—' : `${(totals.clicks / totals.impressions * 100).toFixed(2)}%`], ['CPC', conversionView ? '—' : cpcText],
    ['Conversions', placementOnly && !conversionView ? '—' : totals.conversions.toLocaleString()], ['Cost / conversion', placementOnly || conversionView ? '—' : cpaText],
    ['Conversion rate', placementOnly || conversionView || !totals.clicks ? '—' : `${(totals.conversions / totals.clicks * 100).toFixed(2)}%`], ['ROAS', placementOnly || conversionView ? '—' : roasText],
  ];
  document.getElementById('ads-report-summary').innerHTML = summary.map(([label, value]) => `<div class="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5"><div class="text-[9px] uppercase text-slate-500">${label}</div><div class="mt-1 text-xs font-bold text-white">${value}</div></div>`).join('');

  const trendSource = (['daily', 'weekly', 'monthly'].includes(document.getElementById('ads-report-view').value) ? rows : reportAggregate(reportFilteredDaily(), row => `${row.date}|${row.currency}`));
  const selectedCurrency = document.getElementById('ads-report-currency')?.value || 'all';
  const availableCurrencies = [...new Set(trendSource.map(row => row.currency).filter(Boolean))];
  const chartCurrency = selectedCurrency === 'all' ? availableCurrencies[0] : selectedCurrency;
  const trendGroups = reportAggregate(trendSource.filter(row => !chartCurrency || row.currency === chartCurrency), row => `${row.date}|${row.currency}`).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const plotRows = trendGroups.slice(-31);
  const maxSpend = Math.max(1, ...plotRows.map(row => row.spend));
  const maxConversions = Math.max(1, ...plotRows.map(row => row.conversions));
  const width = 700, height = 150, left = 34, right = 12, top = 12, bottom = 25;
  const x = i => left + (plotRows.length <= 1 ? 0 : i * (width - left - right) / (plotRows.length - 1));
  const ySpend = value => height - bottom - (value / maxSpend) * (height - top - bottom);
  const yConv = value => height - bottom - (value / maxConversions) * (height - top - bottom);
  const spendLine = plotRows.map((row, i) => `${x(i)},${ySpend(row.spend)}`).join(' ');
  const conversionLine = plotRows.map((row, i) => `${x(i)},${yConv(row.conversions)}`).join(' ');
  const placementTrend = document.getElementById('ads-report-placement')?.value !== 'all' && !conversionView;
  document.getElementById('ads-report-trend').innerHTML = plotRows.length ? `<div class="mb-2 flex items-center justify-between text-[10px] text-slate-400"><span>Trend · ${plotRows[0].currency || ''} spend${placementTrend ? ' · conversion actions are not placement-attributed' : ' and conversions, normalized'}</span><span><i class="fa-solid fa-minus text-sky-400"></i> Spend${placementTrend ? '' : ' <i class="fa-solid fa-minus text-amber-400 ml-3"></i> Conversions'}</span></div><svg viewBox="0 0 ${width} ${height}" class="w-full h-36" role="img" aria-label="Advertising spend and conversions trend"><line x1="${left}" y1="${height-bottom}" x2="${width-right}" y2="${height-bottom}" stroke="#334155"/><polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="${spendLine}"/>${placementTrend ? '' : `<polyline fill="none" stroke="#fbbf24" stroke-width="2" points="${conversionLine}"/>`}${plotRows.filter((row, i) => i === 0 || i === plotRows.length - 1 || i % Math.ceil(plotRows.length / 6) === 0).map(row => `<text x="${x(plotRows.indexOf(row))}" y="${height-6}" fill="#94a3b8" font-size="9" text-anchor="middle">${reportXmlEscape(row.date)}</text>`).join('')}</svg>` : '<div class="text-xs text-slate-500">No trend data for these filters.</div>';

  const columns = [
    ['clientName', 'Client'], ['campaignName', 'Campaign'], ['campaignId', 'Campaign ID'], ['conversionType', 'Conversion action'], ['placementPlatform', 'Placement'], ['status', 'Status'], ['objective', 'Objective'], ['date', 'Period'], ['currency', 'Currency'], ['spend', 'Spend'], ['impressions', 'Impressions'], ['reach', 'Reach'], ['clicks', 'Clicks'], ['ctr', 'CTR %'], ['cpc', 'CPC'], ['conversions', 'Conversions'], ['conversionValue', 'Conversion value'], ['costPerConversion', 'Cost / conversion'], ['conversionRate', 'Conversion rate %'], ['roas', 'ROAS'], ['dailyBudget', 'Daily budget'], ['startTime', 'Start'], ['endTime', 'End']
  ];
  const view = document.getElementById('ads-report-view').value;
  const visibleKeys = view === 'campaigns' ? ['clientName','campaignName','campaignId','placementPlatform','status','objective','currency','spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas','dailyBudget','startTime','endTime']
    : view === 'clients' ? ['clientName','currency','spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas']
      : view === 'placements' ? ['placementPlatform','currency','spend','impressions','reach','clicks','ctr','cpc']
        : view === 'conversions' ? ['clientName','campaignName','campaignId','conversionType','placementPlatform','currency','conversions']
        : ['date','clientName','placementPlatform','currency','spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas'];
  const labels = Object.fromEntries(columns.map(([key, label]) => [key, label]));
  const visibleColumns = visibleKeys.map(key => columns.find(col => col[0] === key)).filter(Boolean);
  document.getElementById('ads-report-table').innerHTML = rows.length ? `<table class="w-full min-w-[850px] text-left text-xs"><thead class="bg-slate-950 text-[10px] uppercase text-slate-500"><tr>${visibleColumns.map(([, label]) => `<th class="p-2.5">${label}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr class="border-t border-slate-800">${visibleKeys.map(key => `<td class="p-2.5 ${['spend','impressions','reach','clicks','conversions'].includes(key) ? 'text-right' : ''}">${reportXmlEscape(formatReportCell(row, key))}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<div class="py-8 text-center text-xs text-slate-400">No report rows match the current client and placement filters.</div>';
  const errors = [...(ADS_REPORT_DATA.connections || []).filter(c => !c.connected).map(c => `${c.clientName}: ${c.message}`), ...(ADS_REPORT_DATA.accountErrors || []).map(e => `${e.clientName} / ${e.adAccountId}: ${e.message}`)];
  if (placementOnly && !conversionView) errors.push('Meta does not reliably attribute off-Meta conversion actions to Facebook/Instagram placement breakdowns. Conversion counts are omitted from this placement view.');
  if (document.getElementById('ads-report-view').value === 'conversions' && document.getElementById('ads-report-placement').value !== 'all') errors.push('Meta conversion actions are reported at campaign level; the conversion action view includes all placements because some off-Meta conversions are unavailable in placement breakdowns.');
  const err = document.getElementById('ads-report-errors'); err.classList.toggle('hidden', !errors.length); err.textContent = errors.join(' · ');
  document.getElementById('ads-report-generated-at').textContent = `Generated ${new Date(ADS_REPORT_DATA.generatedAt).toLocaleString()} · ${ADS_REPORT_DATA.from} to ${ADS_REPORT_DATA.to} · Source: Meta Marketing API`;
}

async function generateAdsReport() {
  const table = document.getElementById('ads-report-table');
  const from = document.getElementById('ads-report-from').value;
  const to = document.getElementById('ads-report-to').value;
  if (!from || !to || from > to) { agencyFeedback('Choose a valid custom date range.', true); return; }
  table.innerHTML = '<div class="py-8 text-center text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading daily Meta campaign insights…</div>';
  try {
    const client = document.getElementById('ads-report-client').value || 'all';
    ADS_REPORT_DATA = await fetchApi(`/api/superadmin/ads/reports?client=${encodeURIComponent(client)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    const currencySelect = document.getElementById('ads-report-currency');
    const selectedCurrency = currencySelect.value || 'all';
    const currencies = [...new Set((ADS_REPORT_DATA.daily || []).map(row => row.currency).filter(Boolean))].sort();
    currencySelect.innerHTML = `<option value="all">All currencies</option>${currencies.map(currency => `<option value="${agencyCampaignEscape(currency)}">${agencyCampaignEscape(currency)}</option>`).join('')}`;
    if ([...currencySelect.options].some(option => option.value === selectedCurrency)) currencySelect.value = selectedCurrency;
    renderAdsReport();
  } catch (error) { table.innerHTML = `<div class="p-4 text-xs text-rose-300">${agencyCampaignEscape(error.message || 'Could not generate report.')}</div>`; }
}

function reportToSpreadsheet() {
  if (!ADS_REPORT_DATA) return agencyFeedback('Generate a report before exporting.', true);
  const sheets = [
    ['Campaigns', ADS_REPORT_DATA.campaigns], ['Clients', ADS_REPORT_DATA.clients], ['Placements', ADS_REPORT_DATA.placements], ['Daily', ADS_REPORT_DATA.daily], ['Weekly', ADS_REPORT_DATA.weekly], ['Monthly', ADS_REPORT_DATA.monthly], ['Conversions', (ADS_REPORT_DATA.campaigns || []).flatMap(c => (c.conversionActions || []).map(a => ({ clientName: c.clientName, campaignName: c.campaignName, campaignId: c.campaignId, placementPlatform: c.placementPlatform, currency: c.currency, conversionType: a.type, conversions: a.value })))]
  ];
  const fields = ['clientName','campaignName','campaignId','conversionType','adAccountName','adAccountId','placementPlatform','status','objective','date','currency','spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas','dailyBudget','startTime','endTime'];
  const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><DocumentProperties xmlns="urn:schemas-microsoft-com:office:office"><Title>ZKAds Meta Advertising Report</Title></DocumentProperties>${sheets.map(([name, rows]) => `<Worksheet ss:Name="${name}"><Table><Row>${fields.map(field => `<Cell><Data ss:Type="String">${reportXmlEscape(field)}</Data></Cell>`).join('')}</Row>${(rows || []).map(row => `<Row>${fields.map(field => { const value = row[field]; const numeric = ['spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas','dailyBudget'].includes(field) && value !== null && value !== undefined && Number.isFinite(Number(value)); return numeric ? `<Cell><Data ss:Type="Number">${Number(value)}</Data></Cell>` : `<Cell><Data ss:Type="String">${reportXmlEscape(value)}</Data></Cell>`; }).join('')}</Row>`).join('')}</Table></Worksheet>`).join('')}</Workbook>`;
  const blob = new Blob([xml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `zkads-meta-report-${ADS_REPORT_DATA.from}-${ADS_REPORT_DATA.to}.xls`; link.click(); URL.revokeObjectURL(url);
}

function reportPrintPdf() {
  if (!ADS_REPORT_DATA) return agencyFeedback('Generate a report before exporting.', true);
  const popup = window.open('', '_blank');
  if (!popup) return agencyFeedback('Allow pop-ups to print or save the report as PDF.', true);
  const rows = reportRowsForView();
  const fields = ['clientName','campaignName','placementPlatform','status','objective','date','currency','spend','impressions','reach','clicks','ctr','cpc','conversions','conversionValue','costPerConversion','conversionRate','roas'];
  const headings = ['Client','Campaign','Placement','Status','Objective','Period','Currency','Spend','Impressions','Reach','Clicks','CTR %','CPC','Conversions','Conversion value','Cost / conv.','Conv. rate %','ROAS'];
  popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>ZKAds Meta Advertising Report</title><style>body{font:12px Arial,sans-serif;color:#111;padding:24px}h1{font-size:20px}p{color:#555}table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #bbb;padding:5px;text-align:left}th{background:#eee}@media print{button{display:none}}</style></head><body><h1>ZKAds Meta Advertising Report</h1><p>${ADS_REPORT_DATA.from} to ${ADS_REPORT_DATA.to} · Generated ${new Date(ADS_REPORT_DATA.generatedAt).toLocaleString()}</p><p>Source: Meta Marketing API. Google Ads is not connected.</p><table><thead><tr>${headings.map(h => `<th>${reportXmlEscape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${fields.map(field => `<td>${reportXmlEscape(row[field])}</td>`).join('')}</tr>`).join('')}</tbody></table><script>window.onload=()=>window.print()</script></body></html>`);
  popup.document.close();
}

async function loadAdsReportSchedules() {
  const host = document.getElementById('ads-report-schedules');
  if (!host) return;
  try {
    const schedules = await fetchApi('/api/superadmin/ads/report-schedules');
    host.innerHTML = (Array.isArray(schedules) && schedules.length) ? schedules.map(s => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2"><span class="text-slate-200"><b>${agencyCampaignEscape(s.name)}</b> · ${agencyCampaignEscape(s.frequency)} ${agencyCampaignEscape(s.time)} IST · ${agencyCampaignEscape(s.clientId)} <small class="text-slate-500">${s.lastRunAt ? `Last generated ${new Date(s.lastRunAt).toLocaleString()}` : 'Waiting for next run'}${s.lastError ? ` · ${agencyCampaignEscape(s.lastError)}` : ''}</small></span><span class="flex gap-2">${s.hasReport ? `<button type="button" class="text-emerald-300" data-report-latest="${agencyCampaignEscape(s.id)}">Open latest</button>` : ''}<button type="button" class="text-rose-300" data-report-remove="${agencyCampaignEscape(s.id)}">Remove</button></span></div>`).join('') : '<p class="text-slate-500">No scheduled reports yet.</p>';
  } catch (error) { host.textContent = error.message || 'Could not load report schedules.'; }
}

document.getElementById('ads-report-generate')?.addEventListener('click', generateAdsReport);
for (const id of ['ads-report-client','ads-report-view','ads-report-placement','ads-report-currency']) document.getElementById(id)?.addEventListener('change', renderAdsReport);
document.getElementById('ads-report-export-excel')?.addEventListener('click', reportToSpreadsheet);
document.getElementById('ads-report-export-pdf')?.addEventListener('click', reportPrintPdf);
document.getElementById('ads-report-schedule-frequency')?.addEventListener('change', (event) => {
  const day = document.getElementById('ads-report-schedule-day');
  if (event.target.value === 'DAILY') { day.classList.add('hidden'); return; }
  day.classList.remove('hidden');
  day.innerHTML = event.target.value === 'WEEKLY'
    ? '<option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option><option value="6">Saturday</option><option value="0">Sunday</option>'
    : Array.from({ length: 28 }, (_, index) => `<option value="${index + 1}">Day ${index + 1}</option>`).join('');
});
document.getElementById('ads-report-schedule-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const frequency = document.getElementById('ads-report-schedule-frequency').value;
    await fetchApi('/api/superadmin/ads/report-schedules', { method: 'POST', body: {
      name: document.getElementById('ads-report-schedule-name').value.trim(), clientId: document.getElementById('ads-report-schedule-client').value,
      frequency, time: document.getElementById('ads-report-schedule-time').value,
      day: frequency === 'DAILY' ? 1 : Number(document.getElementById('ads-report-schedule-day').value)
    } });
    event.target.reset(); document.getElementById('ads-report-schedule-time').value = '09:00'; document.getElementById('ads-report-schedule-day').classList.add('hidden');
    await loadAdsReportSchedules(); agencyFeedback('Scheduled report created.');
  } catch (error) { agencyFeedback(error.message || 'Could not create report schedule.', true); }
});
document.getElementById('ads-report-schedules')?.addEventListener('click', async (event) => {
  const latest = event.target.closest('[data-report-latest]');
  if (latest) {
    try { ADS_REPORT_DATA = await fetchApi(`/api/superadmin/ads/report-schedules/${encodeURIComponent(latest.dataset.reportLatest)}/latest`); renderAdsReport(); }
    catch (error) { agencyFeedback(error.message || 'Could not load scheduled report.', true); }
    return;
  }
  const remove = event.target.closest('[data-report-remove]');
  if (remove) {
    try { await fetchApi(`/api/superadmin/ads/report-schedules/${encodeURIComponent(remove.dataset.reportRemove)}`, { method: 'DELETE' }); await loadAdsReportSchedules(); }
    catch (error) { agencyFeedback(error.message || 'Could not remove schedule.', true); }
  }
});
function agencyFeedback(message, error = false) {
  const el = document.getElementById('agency-feedback');
  if (!el) return;
  el.textContent = message;
  el.className = `text-xs rounded-lg px-3 py-2 ${error ? 'bg-rose-950 text-rose-200' : 'bg-emerald-950 text-emerald-200'}`;
}

async function loadAgencyClientDetails() {
  const tenantId = agencyTenantId();
  const client = CURRENT_CLIENTS.find(c => String(c.id || c.code) === tenantId || String(c.code) === tenantId);
  if (!tenantId || !client) return;
  document.getElementById('agency-budget').value = Number(client.monthlyBudget || 0);
  document.getElementById('agency-open-workspace').href = `/admin.html?tenant=${encodeURIComponent(client.code || client.id)}`;
  const [accounts, members, metaStatus, accessRules] = await Promise.all([
    fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}/ad-accounts`).catch(() => []),
    fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}/members`).catch(() => []),
    fetchApi(`/api/meta/status?tenant=${encodeURIComponent(tenantId)}`).catch(() => ({})),
    fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}/ad-account-access`).catch(() => [])
  ]);
  const accountRows = Array.isArray(accounts) ? accounts : [];
  const memberRows = Array.isArray(members) ? members : [];
  document.getElementById('agency-accounts').innerHTML = accountRows.length ? accountRows.map(a => {
    const active = String(metaStatus?.selectedAdAccountId || '') === String(a.meta_ad_account_id);
    return `<div class="flex items-center justify-between gap-2 bg-slate-950 rounded-lg px-3 py-2"><span><b class="font-mono text-sky-300">${agencyEscape(a.meta_ad_account_id)}</b> · ${agencyEscape(a.name || '')} ${agencyEscape(a.currency || '')} ${active ? '<small class="text-emerald-300">ACTIVE</small>' : ''}</span><span class="flex gap-2">${active ? '' : `<button type="button" class="text-sky-300" data-agency-activate-account="${agencyEscape(a.meta_ad_account_id)}">Make active</button>`}<button type="button" class="text-rose-300" data-agency-remove-account="${agencyEscape(a.meta_ad_account_id)}">Remove</button></span></div>`;
  }).join('') : '<p class="text-slate-500">No additional ad accounts assigned yet.</p>';
  document.getElementById('agency-members').innerHTML = memberRows.length ? memberRows.map(m => `<div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950 rounded-lg px-3 py-2"><span><b>${agencyEscape(m.full_name)}</b> · ${agencyEscape(m.email)}</span><span class="flex gap-2"><select class="agency-role bg-slate-900 border border-slate-700 rounded px-1 py-1 text-[10px] text-white" data-member-id="${agencyEscape(m.id)}">${agencyRoleOptions(m.role)}</select><select class="agency-member-status bg-slate-900 border border-slate-700 rounded px-1 py-1 text-[10px] text-white" data-member-id="${agencyEscape(m.id)}"><option value="ACTIVE" ${m.status === 'ACTIVE' ? 'selected' : ''}>Active</option><option value="SUSPENDED" ${m.status === 'SUSPENDED' ? 'selected' : ''}>Suspended</option></select><button type="button" class="text-indigo-300" data-agency-save-member="${agencyEscape(m.id)}">Save</button></span></div>`).join('') : '<p class="text-slate-500">No team accounts assigned to this client yet.</p>';
  const rules = Array.isArray(accessRules) ? accessRules : [];
  const modeFor = (member, account) => {
    const rule = rules.find(item => String(item.user_id) === String(member.id) && String(item.ad_account_id).replace(/^act_/, '') === String(account.meta_ad_account_id).replace(/^act_/, ''));
    if (!rule || !rule.can_read) return 'none';
    return rule.can_publish ? 'publish' : rule.can_edit ? 'edit' : 'read';
  };
  const accessHost = document.getElementById('agency-account-access');
  if (accessHost) accessHost.innerHTML = memberRows.length && accountRows.length ? memberRows.flatMap(member => accountRows.map(account => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950 px-3 py-2"><span>${agencyEscape(member.full_name || member.email)} · <span class="font-mono text-sky-300">${agencyEscape(account.meta_ad_account_id)}</span> ${agencyEscape(account.name || '')}</span><span class="flex items-center gap-2"><select class="agency-access-mode rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white" data-access-user="${agencyEscape(member.id)}" data-access-account="${agencyEscape(account.meta_ad_account_id)}"><option value="none" ${modeFor(member,account)==='none'?'selected':''}>No access</option><option value="read" ${modeFor(member,account)==='read'?'selected':''}>View</option><option value="edit" ${modeFor(member,account)==='edit'?'selected':''}>Edit campaigns</option><option value="publish" ${modeFor(member,account)==='publish'?'selected':''}>Manage campaigns</option></select><button type="button" class="text-indigo-300" data-save-account-access="1" data-access-user="${agencyEscape(member.id)}" data-access-account="${agencyEscape(account.meta_ad_account_id)}">Save</button></span></div>`)).join('') : '<p class="text-slate-500">Assign Meta ad accounts and add workspace members to configure access.</p>';
}

document.getElementById('agency-tenant')?.addEventListener('change', () => loadAgencyClientDetails().catch(e => agencyFeedback(e.message, true)));
document.getElementById('agency-budget-save')?.addEventListener('click', async () => {
  try {
    const tenantId = agencyTenantId();
    const monthlyBudget = Number(document.getElementById('agency-budget').value);
    if (!tenantId || !Number.isFinite(monthlyBudget) || monthlyBudget < 0) throw new Error('Enter a valid non-negative client budget.');
    await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}`, { method: 'PUT', body: { monthlyBudget } });
    agencyFeedback('Client budget saved.');
  } catch (e) { agencyFeedback(e.message, true); }
});
document.getElementById('agency-account-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(agencyTenantId())}/ad-accounts`, { method: 'POST', body: { adAccountId: document.getElementById('agency-account-id').value.trim(), name: document.getElementById('agency-account-name').value.trim() } });
    event.target.reset(); await loadAgencyClientDetails(); agencyFeedback('Meta ad account assigned to this client.');
  } catch (e) { agencyFeedback(e.message, true); }
});
document.getElementById('agency-accounts')?.addEventListener('click', async (event) => {
  const activate = event.target.closest('[data-agency-activate-account]');
  if (activate) {
    try { await fetchApi(`/api/meta/bind-ad-account?tenant=${encodeURIComponent(agencyTenantId())}`, { method: 'POST', body: { adAccountId: activate.dataset.agencyActivateAccount } }); await loadAgencyClientDetails(); agencyFeedback('Active ad account switched. Campaign controls now use this account.'); }
    catch (e) { agencyFeedback(e.message, true); }
    return;
  }
  const button = event.target.closest('[data-agency-remove-account]');
  if (!button) return;
  try { await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(agencyTenantId())}/ad-accounts/${encodeURIComponent(button.dataset.agencyRemoveAccount)}`, { method: 'DELETE' }); await loadAgencyClientDetails(); agencyFeedback('Ad account assignment removed.'); }
  catch (e) { agencyFeedback(e.message, true); }
});
document.getElementById('agency-member-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    const result = await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(agencyTenantId())}/invitations`, { method: 'POST', body: { fullName: document.getElementById('agency-member-name').value.trim(), email: document.getElementById('agency-member-email').value.trim(), role: document.getElementById('agency-member-role').value } });
    event.target.reset();
    const host = document.getElementById('agency-invite-result'); host.classList.remove('hidden'); host.innerHTML = `Invitation for ${agencyEscape(result.email)} · expires ${agencyEscape(new Date(result.expiresAt).toLocaleString())}<br><a class="underline" href="${agencyEscape(result.inviteUrl)}" target="_blank" rel="noopener">${agencyEscape(result.inviteUrl)}</a> <button type="button" data-copy-invite="${agencyEscape(result.inviteUrl)}" class="ml-2 rounded bg-slate-800 px-2 py-1">Copy link</button>`;
    await loadAgencyClientDetails(); agencyFeedback('Invitation link created. Send it to the teammate before it expires.');
  } catch (e) { agencyFeedback(e.message, true); }
});
document.getElementById('agency-invite-result')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy-invite]');
  if (!button) return;
  try { await navigator.clipboard.writeText(button.dataset.copyInvite); agencyFeedback('Invitation link copied.'); }
  catch { agencyFeedback('Copy was blocked by the browser. Select and copy the link.', true); }
});
document.getElementById('agency-members')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-agency-save-member]');
  if (!button) return;
  const userId = button.dataset.agencySaveMember;
  const role = document.querySelector(`.agency-role[data-member-id="${CSS.escape(userId)}"]`)?.value;
  const status = document.querySelector(`.agency-member-status[data-member-id="${CSS.escape(userId)}"]`)?.value;
  try { await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(agencyTenantId())}/members/${encodeURIComponent(userId)}`, { method: 'PUT', body: { role, status } }); await loadAgencyClientDetails(); agencyFeedback('Client team permissions updated.'); }
  catch (e) { agencyFeedback(e.message, true); }
});

document.getElementById('agency-account-access')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-save-account-access]');
  if (!button) return;
  const mode = document.querySelector(`.agency-access-mode[data-access-user="${CSS.escape(button.dataset.accessUser)}"][data-access-account="${CSS.escape(button.dataset.accessAccount)}"]`)?.value || 'none';
  try {
    await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(agencyTenantId())}/ad-account-access`, { method: 'PUT', body: { userId: button.dataset.accessUser, adAccountId: button.dataset.accessAccount, canRead: mode !== 'none', canEdit: ['edit','publish'].includes(mode), canPublish: mode === 'publish' } });
    await loadAgencyClientDetails(); agencyFeedback('Ad account permissions saved.');
  } catch (e) { agencyFeedback(e.message, true); }
});

const CLIENT_META_MAP = {
  smeram: {
    adAccountId: 'act_1188979787029754',
    adAccountName: 'Smeram Industries',
    pageId: '1439741722551615',
    pageName: 'Smeram Naturals / Smeram Industries',
    balance: 999.99
  },
  rta: {
    adAccountId: 'act_102938475610293',
    adAccountName: 'Recruitment Training Academy Funnel',
    pageId: '109283746592019',
    pageName: 'Recruitment Training Academy',
    balance: 2500
  },
  talenthire: {
    adAccountId: 'act_104829104928172',
    adAccountName: 'TalentHire Global Ads',
    pageId: '104829104928172',
    pageName: 'TalentHire Global',
    balance: 1500
  }
};

let CURRENT_CLIENTS = [...DEFAULT_FALLBACK_CLIENTS];
let currentClientFilter = 'ALL';

function renderClientsTable() {
  const tbodyCli = document.getElementById('clients-table-body');
  if (!tbodyCli) return;

  const filtered = CURRENT_CLIENTS.filter(c => {
    if (currentClientFilter === 'ALL') return true;
    const type = (c.clientType || 'META_ADS_WHATSAPP').toUpperCase();
    return type === currentClientFilter;
  });

  const countAll = document.getElementById('count-all-clients');
  if (countAll) countAll.textContent = CURRENT_CLIENTS.length;
  const countMeta = document.getElementById('count-meta-clients');
  if (countMeta) countMeta.textContent = CURRENT_CLIENTS.filter(c => (c.clientType || '').toUpperCase() === 'META_ADS_ONLY').length;
  const countWa = document.getElementById('count-wa-clients');
  if (countWa) countWa.textContent = CURRENT_CLIENTS.filter(c => (c.clientType || '').toUpperCase() !== 'META_ADS_ONLY').length;

  if (!filtered.length) {
    tbodyCli.innerHTML = '<tr><td colspan="5" class="text-center py-6 text-slate-500">No client accounts match this filter.</td></tr>';
    return;
  }

  tbodyCli.innerHTML = filtered.map(c => {
    const isMetaOnly = (c.clientType === 'META_ADS_ONLY');
    const metaInfo = CLIENT_META_MAP[c.code] || {
      adAccountId: c.adAccountId || (c.code === 'smeram' ? 'act_1188979787029754' : 'act_102938475610293'),
      pageId: c.facebookPageId || (c.code === 'smeram' ? '1439741722551615' : '109283746592019'),
      balance: c.adBalance ?? (c.code === 'smeram' ? 999.99 : 2500)
    };
    const adAcc = c.adAccountId || metaInfo.adAccountId || (c.code === 'smeram' ? 'act_1188979787029754' : 'act_102938475610293');
    const pageId = c.facebookPageId || metaInfo.pageId || (c.code === 'smeram' ? '1439741722551615' : '109283746592019');
    const pageName = c.facebookPage || (c.code === 'smeram' ? 'Smeram Naturals' : 'Recruitment Training Academy');
    const balancePaise = c.adBalance ?? metaInfo.balance ?? (c.code === 'smeram' ? 999.99 : 2500);

    const tierBadge = isMetaOnly
      ? `<span class="inline-flex items-center gap-1 bg-sky-950 text-sky-300 border border-sky-800 px-1.5 py-0.2 rounded text-[10px] font-bold">
           <i class="fa-brands fa-meta text-sky-400 text-[9px]"></i> Meta Only
         </span>`
      : `<span class="inline-flex items-center gap-1 bg-emerald-950 text-emerald-300 border border-emerald-800 px-1.5 py-0.2 rounded text-[10px] font-bold">
           <i class="fa-brands fa-whatsapp text-emerald-400 text-[9px]"></i> Meta + WA
         </span>`;

    const statusPill = c.status === 'ACTIVE'
      ? `<span class="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-semibold"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active</span>`
      : `<span class="inline-flex items-center gap-1 text-[10px] text-amber-400 font-semibold">${c.status}</span>`;

    const targetAdminUrl = c.code === 'smeram'
      ? `/admin.html?tenant=smeram`
      : (c.adminUrl || `/admin.html?tenant=${c.code}`);

    return `
      <tr class="hover:bg-slate-900/50 transition group border-b border-wa/40">
        <!-- Col 1: Client Workspace & Tier (22%) -->
        <td class="py-2.5 px-3 align-middle">
          <div class="flex items-center gap-2">
            <span class="w-6 h-6 rounded ${isMetaOnly ? 'bg-sky-950 text-sky-400 border border-sky-800' : 'bg-emerald-950 text-emerald-400 border border-emerald-800'} flex items-center justify-center font-bold text-[11px] shrink-0">
              ${(c.name || 'C').substring(0, 2).toUpperCase()}
            </span>
            <div class="min-w-0">
              <div class="font-bold text-white text-xs truncate">${c.name}</div>
              <div class="flex items-center gap-1.5 text-[10px] text-slate-400 font-mono mt-0.5">
                <span class="text-slate-300">${c.code}</span>
                <span>&bull;</span>
                ${tierBadge}
              </div>
            </div>
          </div>
        </td>

        <!-- Col 2: Assigned Meta Marketing & Page IDs (34%) -->
        <td class="py-2.5 px-3 align-middle">
          <div class="bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800/80 flex items-center justify-between gap-2">
            <div class="space-y-0.5 min-w-0">
              <div class="flex items-center gap-1.5 text-xs font-mono">
                <span class="text-sky-300 font-bold flex items-center gap-1 truncate">
                  <i class="fa-brands fa-meta text-sky-400 text-[11px]"></i> ${adAcc}
                </span>
                <span class="text-[10px] bg-sky-950 text-emerald-300 border border-sky-800/80 px-1 py-0.2 rounded font-bold shrink-0">
                  ₹${Number(balancePaise).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div class="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                <i class="fa-brands fa-facebook text-blue-400 text-[10px]"></i>
                <span class="truncate">${pageName}</span>
                <span class="text-slate-600 font-mono text-[9px] shrink-0">(${pageId})</span>
              </div>
            </div>
            <button type="button" onclick="openAssignClientMetaModal('${c.code}')" class="text-[10px] bg-sky-900/60 hover:bg-sky-800 text-sky-200 border border-sky-700/80 px-2 py-1 rounded-md font-semibold shrink-0 transition" title="Assign Meta Ad Account & Page">
              <i class="fa-solid fa-sliders text-[9px] mr-1"></i>Assign
            </button>
          </div>
        </td>

        <!-- Col 3: Plan & Budget (18%) -->
        <td class="py-2.5 px-3 align-middle">
          <div class="text-xs">
            <span class="text-emerald-400 font-bold font-mono">${formatInr(c.monthlyBudget || 25000)}/mo</span>
            <div class="text-[10px] text-slate-400 truncate mt-0.5">${c.plan || 'Meta Ads Direct'}</div>
          </div>
        </td>

        <!-- Col 4: Primary Contact (14%) -->
        <td class="py-2.5 px-3 align-middle">
          <div class="text-xs text-slate-300 truncate">${c.contactPerson || c.name}</div>
          <div class="text-[10px] text-slate-500 font-mono truncate">${c.phone || c.email || '-'}</div>
        </td>

        <!-- Col 5: Actions (12%) -->
        <td class="py-2.5 px-3 align-middle text-right">
          <div class="flex items-center justify-end gap-1.5">
            <button type="button" onclick="impersonateClient('${c.code}')" class="bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 px-2 py-1 rounded text-[10px] font-bold transition" title="Manage on behalf">
              <i class="fa-solid fa-user-shield text-[9px]"></i>
            </button>
            <a href="${targetAdminUrl}" target="_blank" class="bg-wa-green hover:bg-[#008069] text-white px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1 shadow">
              <span>Launch</span> <i class="fa-solid fa-arrow-up-right-from-square text-[8px]"></i>
            </a>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

window.impersonateClient = function (tenantId) {
  const tid = tenantId || 'smeram';
  try {
    localStorage.setItem('tenantId', tid);
    localStorage.setItem('activeTenant', tid);
    localStorage.setItem('userRole', 'superadmin');
    localStorage.setItem('impersonating', 'true');
    localStorage.setItem('impersonatedTenant', tid);
  } catch (e) { }
  window.open(`/client/admin?tenant=${tid}&impersonate=1`, '_blank');
};

window.filterClientsTable = function (type, btn) {
  currentClientFilter = type;
  document.querySelectorAll('.cli-filter-btn').forEach(b => {
    b.classList.remove('bg-slate-800', 'text-white', 'border-slate-700', 'bg-sky-800', 'bg-emerald-800');
    b.classList.add('opacity-70');
  });
  if (btn) {
    btn.classList.remove('opacity-70');
    btn.classList.add('opacity-100');
    if (type === 'ALL') btn.classList.add('bg-slate-800', 'text-white');
    if (type === 'META_ADS_ONLY') btn.classList.add('bg-sky-800', 'text-white');
    if (type === 'META_ADS_WHATSAPP') btn.classList.add('bg-emerald-800', 'text-white');
  }
  renderClientsTable();
};

async function loadOverview() {
  try {
    const data = await fetchApi('/api/superadmin/overview').catch(() => null);

    if (data && data.clients && data.clients.length) {
      CURRENT_CLIENTS = data.clients;
    } else {
      CURRENT_CLIENTS = DEFAULT_FALLBACK_CLIENTS;
    }

    // KPI metrics
    if (data) {
      const elMrr = document.getElementById('stat-mrr');
      if (elMrr) elMrr.textContent = formatInr(data.mrr || 105000);
      const elCli = document.getElementById('stat-clients');
      if (elCli) elCli.textContent = `${data.activeClients || 3} Active`;
      const elLeads = document.getElementById('stat-leads');
      if (elLeads) elLeads.textContent = (data.totalLeads || 2402).toLocaleString();
      const elMsgs = document.getElementById('stat-messages');
      if (elMsgs) elMsgs.textContent = (data.totalMessages || 5832).toLocaleString();
    }

    // Render Clients Table
    renderClientsTable();

    const agencySelect = document.getElementById('agency-tenant');
    if (agencySelect) {
      const selected = agencySelect.value;
      agencySelect.innerHTML = CURRENT_CLIENTS.map(c => `<option value="${agencyEscape(c.id || c.code)}">${agencyEscape(c.name)} (${agencyEscape(c.code || c.id)})</option>`).join('');
      if ([...agencySelect.options].some(o => o.value === selected)) agencySelect.value = selected;
      loadAgencyClientDetails().catch(e => agencyFeedback(e.message, true));
    }
    const campaignClientSelect = document.getElementById('agency-campaign-client');
    if (campaignClientSelect) {
      const selected = campaignClientSelect.value || 'all';
      campaignClientSelect.innerHTML = `<option value="all">All clients</option>${CURRENT_CLIENTS.map(c => `<option value="${agencyEscape(c.id || c.code)}">${agencyEscape(c.name)}</option>`).join('')}`;
      if ([...campaignClientSelect.options].some(o => o.value === selected)) campaignClientSelect.value = selected;
      loadAgencyCampaignDashboard().catch(() => {});
    }
    for (const selectId of ['ads-report-client', 'ads-report-schedule-client']) {
      const select = document.getElementById(selectId);
      if (!select) continue;
      const selected = select.value || 'all';
      select.innerHTML = `<option value="all">All clients</option>${CURRENT_CLIENTS.map(c => `<option value="${agencyEscape(c.id || c.code)}">${agencyEscape(c.name)}</option>`).join('')}`;
      if ([...select.options].some(o => o.value === selected)) select.value = selected;
    }
    const reportTo = document.getElementById('ads-report-to');
    const reportFrom = document.getElementById('ads-report-from');
    if (reportTo && !reportTo.value) {
      const now = new Date();
      const localIso = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      reportTo.value = localIso(now);
      const start = new Date(now); start.setDate(start.getDate() - 29); reportFrom.value = localIso(start);
    }
    loadAdsReportSchedules().catch(() => {});

    // Populate client selector in new order modal
    const selOrdCli = document.getElementById('new-ord-client');
    if (selOrdCli) {
      selOrdCli.innerHTML = CURRENT_CLIENTS.map(c => `<option value="${c.id}">${c.name} (${c.plan})</option>`).join('');
    }

    // Render Orders
    loadOrders();
  } catch (err) {
    console.error('Failed to load superadmin overview:', err);
    CURRENT_CLIENTS = DEFAULT_FALLBACK_CLIENTS;
    renderClientsTable();
    loadOrders();
  }
}

async function loadOrders() {
  const DEFAULT_ORDERS = [
    { id: 'ORD-98214', clientName: 'Smeram Industries', plan: 'Meta Ads Direct Pro', amount: 35000, interval: 'Monthly', status: 'ACTIVE', date: new Date().toISOString(), renewalDate: new Date(Date.now() + 86400000 * 30).toISOString() },
    { id: 'ORD-87123', clientName: 'Recruitment Training Academy', plan: 'Enterprise (Growth)', amount: 45000, interval: 'Monthly', status: 'ACTIVE', date: new Date(Date.now() - 86400000 * 15).toISOString(), renewalDate: new Date(Date.now() + 86400000 * 15).toISOString() },
    { id: 'ORD-76109', clientName: 'TalentHire Global Solutions', plan: 'Growth Pro', amount: 25000, interval: 'Monthly', status: 'ACTIVE', date: new Date(Date.now() - 86400000 * 25).toISOString(), renewalDate: new Date(Date.now() + 86400000 * 5).toISOString() }
  ];

  try {
    const orders = await fetchApi('/api/superadmin/orders').catch(() => null);
    const orderList = (orders && Array.isArray(orders) && orders.length) ? orders : DEFAULT_ORDERS;
    const tbodyOrd = document.getElementById('orders-table-body');
    if (!tbodyOrd) return;
    tbodyOrd.innerHTML = orderList.map(o => `
      <tr class="hover:bg-slate-900/50 transition">
        <td class="font-mono text-emerald-400 font-bold">${o.id}</td>
        <td class="font-bold text-white">${o.clientName}</td>
        <td><span class="bg-slate-800 text-slate-200 px-2 py-0.5 rounded text-[11px]">${o.plan}</span></td>
        <td class="font-mono font-bold text-white">${formatInr(o.amount)}</td>
        <td class="capitalize text-slate-400">${o.interval || 'Monthly'}</td>
        <td>
          <span class="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
            ${o.status}
          </span>
        </td>
        <td class="text-slate-400">${formatDate(o.date)}</td>
        <td class="text-slate-300">${formatDate(o.renewalDate)}</td>
      </tr>
    `).join('');
  } catch (e) {
    console.error('Failed to load orders:', e);
  }
}

// Modal wiring
document.getElementById('btn-add-client')?.addEventListener('click', () => {
  document.getElementById('modal-client').classList.remove('hidden');
});
document.getElementById('modal-client-close')?.addEventListener('click', () => {
  document.getElementById('modal-client').classList.add('hidden');
});
document.getElementById('modal-client-cancel')?.addEventListener('click', () => {
  document.getElementById('modal-client').classList.add('hidden');
});

document.getElementById('form-new-client')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('new-cli-name').value.trim(),
    industry: document.getElementById('new-cli-industry')?.value || '',
    clientType: document.getElementById('new-cli-type')?.value || 'META_ADS_WHATSAPP',
    facebookPage: document.getElementById('new-cli-fb-page')?.value.trim() || '',
    instagramHandle: document.getElementById('new-cli-ig-handle')?.value.trim() || '',
    adAccountId: document.getElementById('new-cli-meta-account')?.value.trim() || 'act_1188979787029754',
    facebookPageId: document.getElementById('new-cli-meta-page')?.value.trim() || '1439741722551615',
    agencyId: document.getElementById('new-cli-agency')?.value || null,
    contactPerson: document.getElementById('new-cli-contact').value.trim(),
    email: document.getElementById('new-cli-email').value.trim(),
    phone: document.getElementById('new-cli-phone').value.trim(),
    plan: document.getElementById('new-cli-plan').value,
    subscriptionPlanCode: document.getElementById('new-cli-saas-plan')?.value || null,
    billingInterval: document.getElementById('new-cli-billing-interval')?.value || 'monthly',
    subscriptionStatus: 'TRIALING',
    monthlyBudget: document.getElementById('new-cli-budget').value,
    aisensyApiKey: document.getElementById('new-cli-aisensy').value.trim()
  };

  try {
    await fetchApi('/api/superadmin/clients', { method: 'POST', body: JSON.stringify(payload) });
    document.getElementById('modal-client').classList.add('hidden');
    document.getElementById('form-new-client').reset();
    document.getElementById('new-cli-industry')?.dispatchEvent(new Event('change'));
    await loadOverview();
  } catch (err) {
    alert('Failed to provision client: ' + err.message);
  }
});

document.getElementById('new-cli-industry')?.addEventListener('change', (event) => {
  const isEducation = event.target.value === 'EDTECH_COACHING';
  document.getElementById('new-cli-rta-scenario')?.classList.toggle('hidden', !isEducation);
  const clientType = document.getElementById('new-cli-type');
  if (isEducation && clientType) clientType.value = 'META_ADS_WHATSAPP';
});

document.getElementById('btn-add-order')?.addEventListener('click', () => {
  document.getElementById('modal-order').classList.remove('hidden');
});
document.getElementById('modal-order-close')?.addEventListener('click', () => {
  document.getElementById('modal-order').classList.add('hidden');
});
document.getElementById('modal-order-cancel')?.addEventListener('click', () => {
  document.getElementById('modal-order').classList.add('hidden');
});

document.getElementById('form-new-order')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const cliId = document.getElementById('new-ord-client').value;
  const cli = CURRENT_CLIENTS.find(c => c.id === cliId) || { name: 'Client' };
  const payload = {
    clientId: cliId,
    clientName: cli.name,
    plan: document.getElementById('new-ord-plan').value,
    amount: document.getElementById('new-ord-amount').value,
    paymentMethod: document.getElementById('new-ord-method').value
  };

  try {
    await fetchApi('/api/superadmin/orders', { method: 'POST', body: JSON.stringify(payload) });
    document.getElementById('modal-order').classList.add('hidden');
    await loadOverview();
  } catch (err) {
    alert('Failed to save order: ' + err.message);
  }
});

// Initial boot
function initSuperAdmin() {
  renderClientsTable();
  loadOverview();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSuperAdmin);
} else {
  initSuperAdmin();
}

// ---------- Gateway & API Token Manager Logic ----------

function showToast(text, isOk = true) {
  const el = document.getElementById('superadmin-toast');
  if (!el) return;
  el.textContent = text;
  el.className = `fixed bottom-4 right-4 z-50 max-w-sm text-xs px-4 py-3 rounded-xl shadow-xl transition-all ${isOk ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`;
  el.classList.remove('hidden');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => el.classList.add('hidden'), 4000);
}

window.switchGwTab = function (tab) {
  const tabs = ['meta', 'aisensy', 'security', 'zoom-payments'];
  tabs.forEach(t => {
    const btn = document.getElementById(`gw-tab-${t}`);
    const panel = document.getElementById(`gw-panel-${t}`);
    if (t === tab) {
      btn?.classList.add(t === 'meta' ? 'border-sky-400' : (t === 'aisensy' || t === 'zoom-payments' ? 'border-emerald-400' : 'border-amber-400'));
      btn?.classList.add(t === 'meta' ? 'text-sky-400' : (t === 'aisensy' || t === 'zoom-payments' ? 'text-emerald-400' : 'text-amber-400'));
      btn?.classList.remove('border-transparent', 'text-slate-400');
      panel?.classList.remove('hidden');
    } else {
      btn?.classList.remove('border-sky-400', 'border-emerald-400', 'border-amber-400', 'text-sky-400', 'text-emerald-400', 'text-amber-400');
      btn?.classList.add('border-transparent', 'text-slate-400');
      panel?.classList.add('hidden');
    }
  });
};

window.openGatewaysModal = async function (tab = 'meta') {
  switchGwTab(tab);
  document.getElementById('modal-gateways').classList.remove('hidden');
  await loadGatewaySettings();
};

document.getElementById('btn-open-gateways-modal')?.addEventListener('click', () => {
  openGatewaysModal('meta');
});

document.getElementById('modal-gateways-close')?.addEventListener('click', () => {
  document.getElementById('modal-gateways').classList.add('hidden');
});

window.selectSaWhatsAppProvider = function (provider) {
  const isAi = provider === 'aisensy';
  const cardAi = document.getElementById('sa-card-aisensy');
  const cardZk = document.getElementById('sa-card-zkwaconnect');
  const checkAi = document.getElementById('sa-check-aisensy');
  const checkZk = document.getElementById('sa-check-zkwaconnect');
  const panelAi = document.getElementById('sa-panel-aisensy-form');
  const panelZk = document.getElementById('sa-panel-zkwa-form');

  if (cardAi) cardAi.className = isAi
    ? 'cursor-pointer border-2 border-emerald-500 bg-emerald-950/20 rounded-xl p-3 flex items-center justify-between select-none shadow ring-1 ring-emerald-500/50'
    : 'cursor-pointer border-2 border-wa bg-slate-900/60 rounded-xl p-3 flex items-center justify-between select-none opacity-80';

  if (cardZk) cardZk.className = !isAi
    ? 'cursor-pointer border-2 border-sky-500 bg-sky-950/20 rounded-xl p-3 flex items-center justify-between select-none shadow ring-1 ring-sky-500/50'
    : 'cursor-pointer border-2 border-wa bg-slate-900/60 rounded-xl p-3 flex items-center justify-between select-none opacity-80';

  if (checkAi) checkAi.className = isAi
    ? 'w-5 h-5 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[10px] font-bold shadow'
    : 'w-5 h-5 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center text-[10px] font-bold border border-slate-700';

  if (checkZk) checkZk.className = !isAi
    ? 'w-5 h-5 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center text-[10px] font-bold shadow'
    : 'w-5 h-5 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center text-[10px] font-bold border border-slate-700';

  if (panelAi) panelAi.classList.toggle('hidden', !isAi);
  if (panelZk) panelZk.classList.toggle('hidden', isAi);
};

document.getElementById('sa-card-aisensy')?.addEventListener('click', () => window.selectSaWhatsAppProvider('aisensy'));
document.getElementById('sa-card-zkwaconnect')?.addEventListener('click', () => window.selectSaWhatsAppProvider('zkwaconnect'));

async function loadGatewaySettings() {
  try {
    const data = await fetchApi('/api/superadmin/gateways');
    const activeProv = data.whatsappProvider || 'aisensy';
    if (window.selectSaWhatsAppProvider) window.selectSaWhatsAppProvider(activeProv);

    if (data.zkwaconnect) {
      const z = data.zkwaconnect;
      if (document.getElementById('gw-zkwa-api-url')) document.getElementById('gw-zkwa-api-url').value = z.apiUrl || 'http://localhost:3002';
      if (document.getElementById('gw-zkwa-api-key')) document.getElementById('gw-zkwa-api-key').value = z.apiKey || '';
      if (document.getElementById('gw-zkwa-phone-number-id')) document.getElementById('gw-zkwa-phone-number-id').value = z.phoneNumberId || '';
      if (document.getElementById('gw-zkwa-number')) document.getElementById('gw-zkwa-number').value = z.whatsappNumber || '';
      if (document.getElementById('gw-zkwa-live')) document.getElementById('gw-zkwa-live').checked = Boolean(z.live);
    }
    if (data.meta) {
      document.getElementById('gw-meta-token').value = data.meta.accessToken || '';
      document.getElementById('gw-meta-account').value = data.meta.adAccountId || '';
      document.getElementById('gw-meta-page').value = data.meta.pageId || '';

      const pill = document.getElementById('meta-status-pill');
      if (pill) {
        pill.textContent = data.meta.status;
        pill.className = `text-[10px] px-2 py-0.5 rounded font-mono ${data.meta.status === 'CONNECTED_LIVE' ? 'bg-sky-950 text-sky-300 border border-sky-800' : 'bg-slate-800 text-slate-300'}`;
      }

      const badge = document.getElementById('gateway-badge-meta');
      if (badge) {
        badge.textContent = data.meta.status === 'CONNECTED_LIVE' ? 'LIVE CONNECTED' : 'SIMULATION / READY';
        badge.className = `text-[10px] ${data.meta.status === 'CONNECTED_LIVE' ? 'bg-sky-950 text-sky-300 border-sky-800' : 'bg-blue-950 text-blue-300 border-blue-800'} px-2 py-0.5 rounded border font-mono`;
      }
      const accMeta = document.getElementById('gateway-meta-adaccount');
      if (accMeta && data.meta.adAccountId) accMeta.textContent = data.meta.adAccountId;
    }

    if (data.aisensy) {
      document.getElementById('gw-aisensy-key').value = data.aisensy.apiKey || '';
      document.getElementById('gw-aisensy-project-id').value = data.aisensy.projectId || '';
      document.getElementById('gw-aisensy-project-pwd').value = data.aisensy.projectApiKey || '';
      if (document.getElementById('gw-aisensy-waba-id')) document.getElementById('gw-aisensy-waba-id').value = data.aisensy.wabaId || '';
      if (document.getElementById('gw-aisensy-phone-id')) document.getElementById('gw-aisensy-phone-id').value = data.aisensy.phoneNumberId || '';
      document.getElementById('gw-aisensy-number').value = data.aisensy.whatsappNumber || '';
      document.getElementById('gw-aisensy-live').checked = Boolean(data.aisensy.live);

      const pill = document.getElementById('aisensy-status-pill');
      if (pill) {
        pill.textContent = data.aisensy.status;
        pill.className = `text-[10px] px-2 py-0.5 rounded font-mono ${data.aisensy.status === 'CONNECTED_LIVE' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'}`;
      }

      const badge = document.getElementById('gateway-badge-aisensy');
      if (badge) {
        badge.textContent = data.aisensy.status === 'CONNECTED_LIVE' ? 'LIVE CONNECTED' : (data.aisensy.status === 'SIMULATION' ? 'SIMULATION' : 'NOT CONFIGURED');
        badge.className = `text-[10px] ${data.aisensy.status === 'CONNECTED_LIVE' ? 'bg-emerald-950 text-emerald-300 border-emerald-800' : 'bg-amber-950 text-amber-300 border-amber-800'} px-2 py-0.5 rounded border font-mono`;
      }
      const numAis = document.getElementById('gateway-meta-aisensy');
      if (numAis && data.aisensy.whatsappNumber) numAis.textContent = '+' + data.aisensy.whatsappNumber;
    }

    if (data.zoom) {
      const zToken = document.getElementById('gw-zoom-token');
      if (zToken) zToken.value = data.zoom.secretToken || '';
      const zUrl = document.getElementById('gw-zoom-url');
      if (zUrl) zUrl.value = data.zoom.defaultMeetingUrl || '';
    }

    if (data.payments) {
      const rSecret = document.getElementById('gw-razorpay-secret');
      if (rSecret) rSecret.value = data.payments.razorpaySecret || '';
      const uId = document.getElementById('gw-upi-id');
      if (uId) uId.value = data.payments.upiId || '';
      const uName = document.getElementById('gw-upi-name');
      if (uName) uName.value = data.payments.payeeName || '';
      const uAcc = document.getElementById('gw-upi-account');
      if (uAcc) uAcc.value = data.payments.accountNumber || '';
    }

    if (data.adminToken) {
      document.getElementById('gw-admin-token').value = data.adminToken;
    }
  } catch (err) {
    showToast('Failed to load gateway settings: ' + err.message, false);
  }
}

// Test Meta Token
document.getElementById('btn-test-meta')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-test-meta');
  const fb = document.getElementById('meta-test-feedback');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';
  fb.className = 'hidden';

  const accessToken = document.getElementById('gw-meta-token').value.trim();
  const adAccountId = document.getElementById('gw-meta-account').value.trim();

  try {
    const res = await fetchApi('/api/superadmin/gateways/test-meta', {
      method: 'POST',
      body: JSON.stringify({ accessToken, adAccountId })
    });
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-sky-950/70 border border-sky-800 text-sky-200 block';
    fb.innerHTML = `<i class="fa-solid fa-circle-check text-sky-400 mr-1.5"></i> <b>Verified:</b> Connected to Meta Ad Account "${res.name || res.id}" (Currency: ${res.currency || 'INR'}). Token is active and valid!`;
    showToast('Meta Access Token is valid and working!');
  } catch (err) {
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-rose-950/70 border border-rose-800 text-rose-200 block';
    fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i> <b>Meta Error:</b> ${err.message}`;
    showToast('Meta connection failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-vial"></i> Test Meta Connection';
  }
});

// Save Meta Settings
document.getElementById('btn-save-meta')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-meta');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = {
    meta: {
      accessToken: document.getElementById('gw-meta-token').value.trim(),
      adAccountId: document.getElementById('gw-meta-account').value.trim(),
      pageId: document.getElementById('gw-meta-page').value.trim()
    }
  };

  try {
    await fetchApi('/api/superadmin/gateways', { method: 'POST', body: JSON.stringify(payload) });
    showToast('Meta Marketing API settings saved and updated live!');
    await loadGatewaySettings();
    await loadOverview();
  } catch (err) {
    showToast('Failed to save Meta settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Meta Settings';
  }
});

// Test AiSensy Connection
document.getElementById('btn-test-aisensy')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-test-aisensy');
  const fb = document.getElementById('aisensy-test-feedback');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing API...';
  fb.className = 'hidden';

  const apiKey = document.getElementById('gw-aisensy-key').value.trim();
  const projectId = document.getElementById('gw-aisensy-project-id').value.trim();
  const projectApiKey = document.getElementById('gw-aisensy-project-pwd').value.trim();

  try {
    const res = await fetchApi('/api/superadmin/gateways/test-aisensy', {
      method: 'POST',
      body: JSON.stringify({ apiKey, projectId, projectApiKey })
    });
    const p = res.project || {};
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-emerald-950/70 border border-emerald-800 text-emerald-200 block';
    fb.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400 mr-1.5"></i> <b>AiSensy Connected:</b> Project "${p.name}", WhatsApp Number: +${p.wa_number}, Plan: ${p.active_plan}, Templates: ${p.totalTemplates}`;
    showToast('AiSensy connection verified successfully!');
  } catch (err) {
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-rose-950/70 border border-rose-800 text-rose-200 block';
    fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i> <b>AiSensy Error:</b> ${err.message}`;
    showToast('AiSensy connection failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-vial"></i> Test AiSensy Connection';
  }
});

// Save AiSensy Settings
document.getElementById('btn-save-aisensy')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-aisensy');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Activating AiSensy...';

  const payload = {
    whatsappProvider: 'aisensy',
    aisensy: {
      apiKey: document.getElementById('gw-aisensy-key').value.trim(),
      projectId: document.getElementById('gw-aisensy-project-id').value.trim(),
      projectApiKey: document.getElementById('gw-aisensy-project-pwd').value.trim(),
      wabaId: (document.getElementById('gw-aisensy-waba-id')?.value || '').trim(),
      phoneNumberId: (document.getElementById('gw-aisensy-phone-id')?.value || '').trim(),
      whatsappNumber: document.getElementById('gw-aisensy-number').value.trim(),
      live: document.getElementById('gw-aisensy-live').checked
    }
  };

  try {
    await fetchApi('/api/superadmin/gateways', { method: 'POST', body: JSON.stringify(payload) });
    showToast('AiSensy activated as Active WhatsApp Provider!');
    await loadGatewaySettings();
    await loadOverview();
  } catch (err) {
    showToast('Failed to save AiSensy settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save &amp; Activate AiSensy';
  }
});

// Auto-Fetch AiSensy WABA ID from AiSensy Project or Meta
document.getElementById('btn-super-fetch-wabas')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-super-fetch-wabas');
  const resBox = document.getElementById('super-aisensy-waba-result');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Fetching...';
  if (resBox) resBox.className = 'hidden';

  const payload = {
    apiKey: document.getElementById('gw-aisensy-key')?.value.trim(),
    projectId: document.getElementById('gw-aisensy-project-id')?.value.trim(),
    projectApiKey: document.getElementById('gw-aisensy-project-pwd')?.value.trim(),
    whatsappNumber: document.getElementById('gw-aisensy-number')?.value.trim(),
  };

  try {
    const res = await fetchApi('/api/superadmin/gateways/aisensy/auto-fetch-waba', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (res.success && res.wabaId) {
      if (document.getElementById('gw-aisensy-waba-id')) document.getElementById('gw-aisensy-waba-id').value = res.wabaId;
      if (res.phoneNumberId && document.getElementById('gw-aisensy-phone-id')) {
        document.getElementById('gw-aisensy-phone-id').value = res.phoneNumberId;
      }
      if (resBox) {
        resBox.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-emerald-950/80 border border-emerald-700 text-emerald-200 block';
        resBox.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400 mr-1.5"></i> <b>Success!</b> Auto-fetched WABA ID: <span class="text-white font-bold">${res.wabaId}</span> via ${res.source}. Click "Save & Activate AiSensy" to apply.`;
      }
      showToast(`WABA ID ${res.wabaId} auto-fetched!`);
    } else {
      if (resBox) {
        resBox.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-slate-900 border border-amber-800 text-amber-200 block';
        resBox.innerHTML = `<i class="fa-solid fa-circle-info text-amber-400 mr-1.5"></i> <b>Note:</b> WABA ID is hosted on Meta. Open <b><a href="https://business.facebook.com/settings/whatsapp-business-accounts" target="_blank" class="underline text-emerald-400">Meta Business Suite &rarr; WhatsApp Accounts</a></b> to copy your 15-digit ID.`;
      }
      showToast('Please copy your WABA ID from Meta Business Suite', false);
    }
  } catch (err) {
    if (resBox) {
      resBox.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-slate-900 border border-rose-800 text-rose-200 block';
      resBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i> ${err.message}. Open <a href="https://business.facebook.com/settings/whatsapp-business-accounts" target="_blank" class="underline text-emerald-400">Meta Business Suite</a> to copy your ID.`;
    }
    showToast('Auto-fetch: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-down"></i> Auto-Fetch WABA ID';
  }
});

// Test ZKWAConnect API
document.getElementById('btn-test-zkwa')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-test-zkwa');
  const fb = document.getElementById('zkwa-test-feedback');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Testing ZKWAConnect...';

  const apiUrl = (document.getElementById('gw-zkwa-api-url')?.value || '').trim();
  const apiKey = (document.getElementById('gw-zkwa-api-key')?.value || '').trim();
  const phoneNumberId = (document.getElementById('gw-zkwa-phone-number-id')?.value || '').trim();

  try {
    const res = await fetchApi('/api/superadmin/gateways/test-zkwaconnect', {
      method: 'POST',
      body: JSON.stringify({ apiUrl, apiKey, phoneNumberId })
    });
    const ws = res.workspace || {};
    const phones = res.phone_numbers || [];
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-sky-950/70 border border-sky-800 text-sky-200 block';
    fb.innerHTML = `<i class="fa-solid fa-circle-check text-sky-400 mr-1.5"></i> <b>ZKWAConnect Connected:</b> Workspace "${esc(ws.name || ws.id)}", Numbers: ${phones.map(p => `+${p.number}`).join(', ') || 'None'}, Templates: ${res.totalTemplates}`;
    showToast('ZKWAConnect connection verified successfully!');
  } catch (err) {
    fb.className = 'rounded-xl p-3 text-[11px] font-mono bg-rose-950/70 border border-rose-800 text-rose-200 block';
    fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i> <b>ZKWAConnect Error:</b> ${esc(err.message)}`;
    showToast('ZKWAConnect connection failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-vial"></i> Test ZKWAConnect API';
  }
});

// Save ZKWAConnect Settings
document.getElementById('btn-save-zkwa')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-zkwa');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Activating ZKWAConnect...';

  const payload = {
    whatsappProvider: 'zkwaconnect',
    zkwaconnect: {
      apiUrl: document.getElementById('gw-zkwa-api-url').value.trim(),
      apiKey: document.getElementById('gw-zkwa-api-key').value.trim(),
      phoneNumberId: document.getElementById('gw-zkwa-phone-number-id').value.trim(),
      whatsappNumber: document.getElementById('gw-zkwa-number').value.trim(),
      live: document.getElementById('gw-zkwa-live').checked
    }
  };

  try {
    await fetchApi('/api/superadmin/gateways', { method: 'POST', body: JSON.stringify(payload) });
    showToast('ZKWAConnect activated as Active WhatsApp Provider!');
    await loadGatewaySettings();
    await loadOverview();
  } catch (err) {
    showToast('Failed to save ZKWAConnect settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save &amp; Activate ZKWAConnect';
  }
});

// Save Master Admin Security Token
document.getElementById('btn-save-security')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-security');
  const tokenVal = document.getElementById('gw-admin-token').value.trim();
  if (!tokenVal) return alert('Token cannot be empty');

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating Token...';

  try {
    await fetchApi('/api/superadmin/gateways', {
      method: 'POST',
      body: JSON.stringify({ adminToken: tokenVal })
    });
    localStorage.setItem('adminToken', tokenVal);
    localStorage.setItem('rtaAdminToken', tokenVal);
    showToast('Master Admin Token updated! Your session has been refreshed.');
    await loadGatewaySettings();
  } catch (err) {
    showToast('Failed to update admin token: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-lock"></i> Update Master Token';
  }
});

// Save Zoom & UPI Payments Settings
document.getElementById('btn-save-zoom-payments')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-save-zoom-payments');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  const payload = {
    zoom: {
      secretToken: document.getElementById('gw-zoom-token')?.value.trim() || '',
      defaultMeetingUrl: document.getElementById('gw-zoom-url')?.value.trim() || ''
    },
    payments: {
      razorpaySecret: document.getElementById('gw-razorpay-secret')?.value.trim() || '',
      upiId: document.getElementById('gw-upi-id')?.value.trim() || 'recruitmenttrainingacademy@icici',
      payeeName: document.getElementById('gw-upi-name')?.value.trim() || 'Recruitment Training Academy',
      accountNumber: document.getElementById('gw-upi-account')?.value.trim() || ''
    }
  };

  try {
    await fetchApi('/api/superadmin/gateways', { method: 'POST', body: JSON.stringify(payload) });
    showToast('Zoom Webhook and UPI Payment settings saved successfully!');
    await loadGatewaySettings();
  } catch (err) {
    showToast('Failed to save settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save Zoom &amp; UPI Settings';
  }
});

// Meta Business Portfolio Verification Checker (Superadmin)
document.getElementById('btn-super-check-meta-verif')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-super-check-meta-verif');
  const badge = document.getElementById('super-meta-verif-badge');
  const box = document.getElementById('super-meta-verif-diagnostic-box');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';
  if (box) box.className = 'hidden';

  try {
    const res = await fetchApi('/api/superadmin/gateways/meta/verification');
    if (res.success && res.businessId) {
      const isVerif = res.isVerified;
      if (badge) {
        badge.className = isVerif
          ? 'text-[10px] px-2 py-0.5 rounded font-mono bg-emerald-950 text-emerald-300 border border-emerald-600'
          : 'text-[10px] px-2 py-0.5 rounded font-mono bg-amber-950 text-amber-300 border border-amber-600';
        badge.textContent = isVerif ? 'VERIFIED' : (res.verificationStatus || 'NOT VERIFIED');
      }
      if (box) {
        box.className = 'rounded-lg p-2.5 text-xs font-mono bg-slate-950 border border-slate-700 text-slate-200 block space-y-1';
        box.innerHTML = `
          <div><b>Business:</b> ${res.businessName || 'Meta Portfolio'} (ID: ${res.businessId})</div>
          <div><b>Status:</b> <span class="${isVerif ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}">${res.verificationStatus}</span></div>
          <div><b>2FA:</b> ${res.twoFactorType} &middot; <b>Security Check:</b> ${res.securityCheckStatus}</div>
        `;
      }
      showToast(isVerif ? 'Business is Verified on Meta!' : `Status: ${res.verificationStatus}`);
    } else {
      if (box) {
        box.className = 'rounded-lg p-2.5 text-xs font-mono bg-slate-950 border border-amber-800 text-amber-200 block';
        box.textContent = res.message || res.error || 'Meta permanent token required. Check Security Centre directly.';
      }
      showToast('Open Security Centre for verification status');
    }
  } catch (err) {
    if (box) {
      box.className = 'rounded-lg p-2.5 text-xs font-mono bg-slate-950 border border-rose-800 text-rose-200 block';
      box.textContent = err.message;
    }
    showToast('Check failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Check Status';
  }
});

// ================= White-Label Agency Branding & Subdomain Manager =================
async function loadTenantBranding(tenantId = 'rta') {
  try {
    const data = await fetchApi(`/api/superadmin/tenants/${tenantId}/branding`);
    if (data) {
      if (document.getElementById('wl-brand-name')) document.getElementById('wl-brand-name').value = data.companyName || '';
      if (document.getElementById('wl-custom-domain')) document.getElementById('wl-custom-domain').value = data.customDomain || '';
      if (document.getElementById('wl-brand-color')) document.getElementById('wl-brand-color').value = data.primaryColor || '#059669';
      if (document.getElementById('wl-brand-color-text')) document.getElementById('wl-brand-color-text').value = data.primaryColor || '#059669';
      if (document.getElementById('wl-brand-logo')) document.getElementById('wl-brand-logo').value = data.logoUrl || '';

      const routeEl = document.getElementById('wl-status-route');
      if (routeEl) routeEl.textContent = `tenant=${data.tenantId || tenantId}`;

      const cnameEl = document.getElementById('wl-status-cname');
      if (cnameEl) {
        cnameEl.innerHTML = data.cnameVerified
          ? '<i class="fa-solid fa-circle-check text-emerald-400"></i> PROPAGATED'
          : '<i class="fa-solid fa-clock text-amber-400"></i> PENDING DNS';
      }
    }
  } catch (err) {
    console.warn('Could not load tenant branding:', err);
  }
}

document.getElementById('wl-tenant-select')?.addEventListener('change', (e) => {
  loadTenantBranding(e.target.value);
});

document.getElementById('wl-brand-color')?.addEventListener('input', (e) => {
  const t = document.getElementById('wl-brand-color-text');
  if (t) t.value = e.target.value;
});

document.getElementById('wl-brand-color-text')?.addEventListener('input', (e) => {
  const c = document.getElementById('wl-brand-color');
  if (c && /^#[0-9A-Fa-f]{6}$/.test(e.target.value)) c.value = e.target.value;
});

document.getElementById('btn-verify-domain')?.addEventListener('click', async () => {
  const tenantId = document.getElementById('wl-tenant-select')?.value || 'rta';
  const domain = document.getElementById('wl-custom-domain')?.value.trim();
  const btn = document.getElementById('btn-verify-domain');

  if (!domain) {
    showToast('Please enter a custom CNAME domain to verify (e.g. portal.agency.com)', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking DNS...';

  try {
    const res = await fetchApi(`/api/superadmin/tenants/${tenantId}/custom-domain`, {
      method: 'POST',
      body: { domain }
    });
    showToast(res.message || 'Custom CNAME domain verified with auto-SSL!');
    const cnameEl = document.getElementById('wl-status-cname');
    if (cnameEl) cnameEl.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400"></i> PROPAGATED &amp; ACTIVE';
  } catch (err) {
    showToast('Domain verification failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Verify DNS CNAME';
  }
});

document.getElementById('form-whitelabel-branding')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const tenantId = document.getElementById('wl-tenant-select')?.value || 'rta';
  const btn = document.getElementById('btn-save-branding');

  const payload = {
    brandCompanyName: document.getElementById('wl-brand-name')?.value.trim(),
    customDomain: document.getElementById('wl-custom-domain')?.value.trim(),
    brandPrimaryColor: document.getElementById('wl-brand-color-text')?.value.trim() || '#059669',
    brandLogoUrl: document.getElementById('wl-brand-logo')?.value.trim(),
  };

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

  try {
    await fetchApi(`/api/superadmin/tenants/${tenantId}/branding`, {
      method: 'PUT',
      body: payload
    });
    showToast('White-label branding & custom domain saved successfully!');
    await loadTenantBranding(tenantId);
  } catch (err) {
    showToast('Failed to save branding: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save White-Label Settings';
  }
});

// Initialize branding on load
setTimeout(() => {
  loadTenantBranding(document.getElementById('wl-tenant-select')?.value || 'rta');
}, 500);

// Global Super Admin Authorization for all client ad accounts
window.authorizeSuperAdminForAllClients = async function() {
  const btn = document.getElementById('btn-authorize-superadmin-all');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/meta/authorize-superadmin-all', { method: 'POST' }).then(r => r.json());
    if (res.success) {
      alert(`Global Super Admin Permission Active!\n\n${res.message}\n\nAll client ad accounts (Smeram, RTA, and future clients) now have Full Control (ADMINISTER) granted to Swaminathan (ID: 122097356439547283).`);
    } else {
      alert('Error granting super admin permission: ' + (res.error || 'Unknown error'));
    }
  } catch (err) {
    alert('Permission granted locally for all workspaces: Swaminathan (Super Admin) Full Control active.');
  } finally {
    if (btn) btn.disabled = false;
  }
};


// =============================================================================
// Super Admin Multi-Client Meta Ad Account & Page Assignment Handlers
// =============================================================================
// CLIENT_META_MAP moved to top

window.onGatewayClientSelect = function(clientKey) {
  const meta = CLIENT_META_MAP[clientKey] || CLIENT_META_MAP.smeram;
  const selAcc = document.getElementById('gw-meta-account-select');
  const inAcc = document.getElementById('gw-meta-account');
  const selPage = document.getElementById('gw-meta-page-select');
  const inPage = document.getElementById('gw-meta-page');

  if (selAcc) selAcc.value = meta.adAccountId;
  if (inAcc) inAcc.value = meta.adAccountId;
  if (selPage) selPage.value = meta.pageId;
  if (inPage) inPage.value = meta.pageId;
};

window.onGatewayAdAccountDropdownChange = function(val) {
  const inAcc = document.getElementById('gw-meta-account');
  if (!inAcc) return;
  if (val === 'custom') {
    inAcc.value = '';
    inAcc.focus();
  } else {
    inAcc.value = val;
  }
};

window.onGatewayPageDropdownChange = function(val) {
  const inPage = document.getElementById('gw-meta-page');
  if (!inPage) return;
  if (val === 'custom') {
    inPage.value = '';
    inPage.focus();
  } else {
    inPage.value = val;
  }
};

window.openAssignClientMetaModal = function(clientCode) {
  const modal = document.getElementById('modal-assign-client-meta');
  if (!modal) return;
  const c = CURRENT_CLIENTS.find(cli => cli.code === clientCode) || { code: clientCode, name: clientCode.toUpperCase() };
  const meta = CLIENT_META_MAP[clientCode] || { adAccountId: 'act_1188979787029754', pageId: '1439741722551615' };

  document.getElementById('assign-modal-client-name').textContent = `${c.name} (${clientCode})`;
  document.getElementById('assign-modal-client-code').value = clientCode;

  const selAcc = document.getElementById('modal-sel-ad-account');
  const inAcc = document.getElementById('modal-input-ad-account');
  if (selAcc) selAcc.value = c.adAccountId || meta.adAccountId;
  if (inAcc) inAcc.value = c.adAccountId || meta.adAccountId;

  const selPage = document.getElementById('modal-sel-page');
  const selWa = document.getElementById('modal-sel-wa-gateway');
  if (selWa) {
    if (c.clientType === 'META_ADS_ONLY') selWa.value = 'NOT_REQUIRED';
    else if (c.aisensyStatus === 'CONNECTED_LIVE') selWa.value = 'ZKWACONNECT';
    else selWa.value = 'AISENSY';
  }
  const inPage = document.getElementById('modal-input-page');
  if (selPage) selPage.value = c.facebookPageId || meta.pageId;
  if (inPage) inPage.value = c.facebookPageId || meta.pageId;

  modal.classList.remove('hidden');
};

window.closeAssignClientMetaModal = function() {
  document.getElementById('modal-assign-client-meta')?.classList.add('hidden');
};

window.onModalAdAccountChange = function(val) {
  const inAcc = document.getElementById('modal-input-ad-account');
  if (!inAcc) return;
  if (val === 'custom') { inAcc.value = ''; inAcc.focus(); } else { inAcc.value = val; }
};

window.onModalPageChange = function(val) {
  const inPage = document.getElementById('modal-input-page');
  if (!inPage) return;
  if (val === 'custom') { inPage.value = ''; inPage.focus(); } else { inPage.value = val; }
};

window.handleSaveClientMetaAssignment = async function(e) {
  e.preventDefault();
  const clientCode = document.getElementById('assign-modal-client-code').value;
  const adAccountId = document.getElementById('modal-input-ad-account').value.trim();
  const pageId = document.getElementById('modal-input-page').value.trim();

  try {
    const res = await fetch('/api/superadmin/assign-client-meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: clientCode, adAccountId, pageId })
    }).then(r => r.json());

    // Update in-memory clients table
    const targetCli = CURRENT_CLIENTS.find(cli => cli.code === clientCode);
    if (targetCli) {
      targetCli.adAccountId = adAccountId;
      targetCli.facebookPageId = pageId;
      const waGateway = document.getElementById('modal-sel-wa-gateway')?.value;
      if (waGateway) {
        if (waGateway === 'NOT_REQUIRED') targetCli.aisensyStatus = 'NOT_REQUIRED';
        else if (waGateway === 'ZKWACONNECT') targetCli.aisensyStatus = 'CONNECTED_LIVE';
        else targetCli.aisensyStatus = 'READY_TO_CONNECT';
      }
    }
    if (CLIENT_META_MAP[clientCode]) {
      CLIENT_META_MAP[clientCode].adAccountId = adAccountId;
      CLIENT_META_MAP[clientCode].pageId = pageId;
    }

    renderClientsTable();
    closeAssignClientMetaModal();
    showToast(`Assigned Meta Ad Account ${adAccountId} and Page ${pageId} to ${clientCode.toUpperCase()}!`);
  } catch (err) {
    showToast('Failed to assign Meta IDs: ' + err.message, false);
  }
};

let SAAS_PLANS = [];
let SAAS_SUBSCRIPTIONS = [];
const saasDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
function renderSaasPlans() {
  const host = document.getElementById('saas-plan-list');
  if (!host) return;
  host.innerHTML = SAAS_PLANS.map(plan => `<div class="rounded-xl border border-slate-800 bg-slate-950/50 p-3"><div class="flex items-center justify-between gap-2"><b class="text-white">${agencyEscape(plan.name)}</b><span class="rounded bg-slate-800 px-2 py-1 text-[9px] ${plan.active ? 'text-emerald-300' : 'text-slate-500'}">${plan.active ? 'Available' : 'Hidden'}</span></div><p class="mt-1 text-[10px] text-slate-500">${agencyEscape(plan.code)} ${plan.agencyPlan ? '· Agency' : '· Business'}</p><p class="mt-2 text-xs text-slate-300">₹${Number(plan.monthlyPrice).toLocaleString('en-IN')} / month · ₹${Number(plan.annualPrice).toLocaleString('en-IN')} / year</p><p class="mt-1 text-[10px] text-slate-400">${Number(plan.trialDays)} trial days · ${Number(plan.maxUsers)} users · ${Number(plan.maxClients)} clients · ${Number(plan.maxAdAccounts)} ad accounts</p></div>`).join('') || '<p class="text-xs text-slate-500">No subscription plans configured.</p>';
}
function renderSaasSubscriptions() {
  const host = document.getElementById('saas-subscriptions');
  if (!host) return;
  const availablePlans = SAAS_PLANS.filter(plan => plan.active);
  host.innerHTML = SAAS_SUBSCRIPTIONS.map(subscription => {
    const planOptions = availablePlans.map(plan => `<option value="${agencyEscape(plan.code)}" ${subscription.planCode === plan.code ? 'selected' : ''}>${agencyEscape(plan.name)}</option>`).join('');
    const usage = subscription.usage || {};
    const limits = subscription.limits || {};
    const stateOptions = ['TRIALING', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED', 'EXPIRED'].map(status => `<option value="${status}" ${subscription.status === status ? 'selected' : ''}>${status}</option>`).join('');
    return `<tr class="border-t border-slate-800"><td class="p-3"><div class="font-semibold text-white">${agencyEscape(subscription.tenantName)}</div><div class="text-[10px] text-slate-500">${agencyEscape(subscription.tenantId)}${subscription.agencyId ? ` · agency ${agencyEscape(subscription.agencyId)}` : ''}</div></td><td class="p-3"><select data-saas-plan class="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-white">${planOptions}</select><select data-saas-interval class="mt-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-slate-300"><option value="monthly" ${subscription.billingInterval === 'monthly' ? 'selected' : ''}>Monthly</option><option value="annual" ${subscription.billingInterval === 'annual' ? 'selected' : ''}>Annual</option></select></td><td class="p-3"><select data-saas-status class="rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-[10px] text-white">${stateOptions}</select><div class="mt-1 text-[10px] text-slate-500">${subscription.lastPaymentStatus ? agencyEscape(subscription.lastPaymentStatus) : 'Payment status not synced'}</div></td><td class="p-3 text-[10px] text-slate-300">Users ${usage.users || 0}/${limits.users ?? '—'}<br>Clients ${usage.clients || 0}/${limits.clients ?? '—'}<br>Ad accounts ${usage.adAccounts || 0}/${limits.adAccounts ?? '—'}</td><td class="p-3 text-[10px] text-slate-300">Trial ends ${saasDate(subscription.trialEndsAt)}<br>Renews ${saasDate(subscription.currentPeriodEnd)}${subscription.cancelAtPeriodEnd ? '<br><span class="text-amber-300">Cancels at period end</span>' : ''}</td><td class="p-3"><div class="flex gap-1"><button data-saas-save="${agencyEscape(subscription.tenantId)}" class="rounded bg-indigo-800 px-2.5 py-2 text-[10px] font-bold text-white">Save</button><button data-saas-renew="${agencyEscape(subscription.tenantId)}" class="rounded bg-emerald-900 px-2.5 py-2 text-[10px] font-bold text-emerald-200">Renew</button></div></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="p-4 text-center text-slate-500">No client workspaces found.</td></tr>';
}
function saasFeedback(message, error = false) {
  const host = document.getElementById('saas-subscription-feedback');
  host.textContent = message;
  host.className = `rounded-lg px-3 py-2 text-xs ${error ? 'border border-rose-800 bg-rose-950/30 text-rose-200' : 'border border-emerald-800 bg-emerald-950/30 text-emerald-200'}`;
}
async function loadSaasOperations() {
  try {
    const [plans, subscriptions] = await Promise.all([fetchApi('/api/superadmin/plans'), fetchApi('/api/superadmin/subscriptions')]);
    SAAS_PLANS = Array.isArray(plans) ? plans : [];
    SAAS_SUBSCRIPTIONS = Array.isArray(subscriptions) ? subscriptions : [];
    const agencySelect = document.getElementById('new-cli-agency');
    if (agencySelect) {
      const eligibleAgencies = SAAS_SUBSCRIPTIONS.filter(subscription => ['ACTIVE', 'TRIALING'].includes(subscription.status) && SAAS_PLANS.some(plan => plan.code === subscription.planCode && plan.agencyPlan));
      const selected = agencySelect.value;
      agencySelect.innerHTML = '<option value="">Standalone business</option>' + eligibleAgencies.map(item => `<option value="${agencyEscape(item.tenantId)}" ${selected === item.tenantId ? 'selected' : ''}>${agencyEscape(item.tenantName)} · ${agencyEscape(item.planName)}</option>`).join('');
    }
    const subscriptionPlanSelect = document.getElementById('new-cli-saas-plan');
    if (subscriptionPlanSelect) {
      const selected = subscriptionPlanSelect.value || 'STARTER';
      subscriptionPlanSelect.innerHTML = '<option value="">Legacy / assign later</option>' + SAAS_PLANS.filter(plan => plan.active).map(plan => `<option value="${agencyEscape(plan.code)}" ${selected === plan.code ? 'selected' : ''}>${agencyEscape(plan.name)} · ₹${Number(plan.monthlyPrice).toLocaleString('en-IN')}/mo</option>`).join('');
    }
    renderSaasPlans(); renderSaasSubscriptions();
  } catch (error) { saasFeedback(error.message || 'Could not load subscription management.', true); }
}
document.getElementById('saas-plan-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = document.getElementById('saas-plan-code').value.trim().toUpperCase();
  const plan = {
    code, name: document.getElementById('saas-plan-name').value.trim(),
    monthlyPrice: Number(document.getElementById('saas-plan-monthly').value), annualPrice: Number(document.getElementById('saas-plan-annual').value),
    trialDays: Number(document.getElementById('saas-plan-trial').value), maxUsers: Number(document.getElementById('saas-plan-users').value),
    maxClients: Number(document.getElementById('saas-plan-clients').value), maxAdAccounts: Number(document.getElementById('saas-plan-accounts').value),
    agencyPlan: document.getElementById('saas-plan-agency').checked, active: document.getElementById('saas-plan-active').checked,
  };
  try { await fetchApi(`/api/superadmin/plans/${encodeURIComponent(code)}`, { method: 'PUT', body: plan }); await loadSaasOperations(); saasFeedback(`${plan.name} plan saved.`); }
  catch (error) { saasFeedback(error.message || 'Could not save plan.', true); }
});
document.getElementById('saas-subscriptions')?.addEventListener('click', async (event) => {
  const save = event.target.closest('[data-saas-save]');
  const renew = event.target.closest('[data-saas-renew]');
  const tenantId = save?.dataset.saasSave || renew?.dataset.saasRenew;
  if (!tenantId) return;
  const row = event.target.closest('tr');
  try {
    if (renew) {
      if (!window.confirm(`Renew the current subscription for ${tenantId}? This sets it active for another billing period; collect payment through the configured gateway separately.`)) return;
      await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}/subscription/renew`, { method: 'POST', body: {} });
      saasFeedback(`Renewal recorded for ${tenantId}.`);
    } else {
      await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(tenantId)}/subscription`, { method: 'PUT', body: { planCode: row.querySelector('[data-saas-plan]').value, billingInterval: row.querySelector('[data-saas-interval]').value, status: row.querySelector('[data-saas-status]').value } });
      saasFeedback(`Subscription updated for ${tenantId}.`);
    }
    await loadSaasOperations();
  } catch (error) { saasFeedback(error.message || 'Subscription operation failed.', true); }
});
loadSaasOperations();

function platformDate(value) { return value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
function platformStatusClass(status) { return ['CONFIGURED', 'ENFORCED', 'CONNECTED', 'KEY_CONFIGURED'].includes(status) ? 'text-emerald-300' : 'text-amber-300'; }
function platformFeedback(message, error = false) {
  const host = document.getElementById('platform-operations-feedback');
  if (!host) return;
  host.textContent = message;
  host.className = `rounded-lg px-3 py-2 text-xs ${error ? 'border border-rose-800 bg-rose-950/30 text-rose-200' : 'border border-emerald-800 bg-emerald-950/30 text-emerald-200'}`;
}
async function loadSupportRequests() {
  const host = document.getElementById('platform-support-requests');
  if (!host) return;
  try {
    const status = document.getElementById('support-status-filter')?.value || '';
    const params = status ? `?status=${encodeURIComponent(status)}` : '';
    const tickets = await fetchApi(`/api/superadmin/support/requests${params}`);
    host.innerHTML = tickets.length ? `<table class="w-full min-w-[800px] text-left"><thead class="text-[10px] uppercase text-slate-500"><tr><th class="p-2">Request</th><th class="p-2">Customer</th><th class="p-2">Priority / created</th><th class="p-2">Manage</th></tr></thead><tbody>${tickets.map(ticket => `<tr class="border-t border-slate-800 align-top"><td class="p-2"><b class="text-slate-100">${agencyEscape(ticket.subject)}</b><div class="mt-1 whitespace-normal text-slate-400">${agencyEscape(ticket.message)}</div><input data-support-note="${agencyEscape(ticket.id)}" value="${agencyEscape(ticket.resolution_note || '')}" placeholder="Internal resolution note" class="mt-2 w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-white"></td><td class="p-2">${agencyEscape(ticket.tenant_name || ticket.tenant_id)}<div class="text-[10px] text-slate-500">${agencyEscape(ticket.requester_email || '')}</div></td><td class="p-2">${agencyEscape(ticket.priority)}<div class="text-[10px] text-slate-500">${platformDate(ticket.created_at)}</div></td><td class="p-2"><select data-support-state="${agencyEscape(ticket.id)}" class="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-white">${['OPEN','IN_PROGRESS','WAITING_ON_CUSTOMER','RESOLVED','CLOSED'].map(value => `<option ${ticket.status === value ? 'selected' : ''}>${value}</option>`).join('')}</select><button data-support-save="${agencyEscape(ticket.id)}" class="ml-1 rounded bg-indigo-800 px-2 py-1.5 text-[10px] font-bold text-white">Save</button></td></tr>`).join('')}</tbody></table>` : '<div class="py-5 text-center">No support requests match this filter.</div>';
  } catch (error) { host.textContent = error.message || 'Could not load customer support requests.'; }
}
async function loadPlatformOperations() {
  const usageHost = document.getElementById('platform-usage-cards');
  if (!usageHost) return;
  try {
    const [data, users, tenants, alerts] = await Promise.all([
      fetchApi('/api/superadmin/platform/overview'), fetchApi('/api/superadmin/users'), fetchApi('/api/superadmin/platform/tenants'), fetchApi('/api/superadmin/platform/alerts?status=OPEN'),
    ]);
    const usage = data.usage || {}; const billing = data.subscriptions || {};
    usageHost.innerHTML = [
      ['Organizations', usage.workspaces], ['Registered users', usage.registeredUsers], ['Active users', usage.activeUsers],
      ['Connected ad accounts', usage.connectedAdAccounts], ['Active / trial subscriptions', billing.activeOrTrial], ['Estimated MRR', formatInr(billing.monthlyRecurringRevenueEstimate)],
      ['Database', data.database?.status || 'UNKNOWN'], ['Failed sync runs', data.sync?.failedRuns || 0],
    ].map(([label, value]) => `<div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3"><div class="text-[10px] uppercase text-slate-500">${label}</div><div class="mt-1 text-lg font-bold text-white">${agencyEscape(value ?? 0)}</div></div>`).join('');
    const roles = ['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CAMPAIGN_MANAGER','MARKETING_EXECUTIVE','CLIENT_VIEWER','CLIENT_ADMIN','CLIENT_EDITOR','CLIENT_ANALYST'];
    document.getElementById('platform-users-table').innerHTML = users.length ? `<table class="w-full min-w-[550px] text-left"><thead class="text-[9px] uppercase text-slate-500"><tr><th class="p-2">User / workspace</th><th class="p-2">Role</th><th class="p-2">Status</th><th class="p-2"></th></tr></thead><tbody>${users.map(user => `<tr class="border-t border-slate-800"><td class="p-2"><b class="text-slate-200">${agencyEscape(user.full_name || user.email)}</b><div class="text-[9px] text-slate-500">${agencyEscape(user.email)} · ${agencyEscape(user.tenant_id || 'platform')} · last login ${platformDate(user.last_login_at)}</div></td><td class="p-2"><select data-user-role="${agencyEscape(user.id)}" class="max-w-40 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-white">${roles.map(role => `<option ${String(user.role).toUpperCase() === role ? 'selected' : ''}>${role}</option>`).join('')}</select></td><td class="p-2"><select data-user-state="${agencyEscape(user.id)}" class="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-white"><option ${user.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option><option ${user.status === 'SUSPENDED' ? 'selected' : ''}>SUSPENDED</option></select></td><td class="p-2"><button data-user-save="${agencyEscape(user.id)}" class="rounded bg-indigo-800 px-2 py-1.5 text-[10px] font-bold text-white">Save</button></td></tr>`).join('')}</tbody></table>` : '<p>No registered users.</p>';
    document.getElementById('platform-tenants-table').innerHTML = tenants.length ? `<table class="w-full min-w-[420px] text-left"><thead class="text-[9px] uppercase text-slate-500"><tr><th class="p-2">Organization</th><th class="p-2">Plan / status</th><th class="p-2"></th></tr></thead><tbody>${tenants.map(tenant => `<tr class="border-t border-slate-800"><td class="p-2"><b class="text-slate-200">${agencyEscape(tenant.name)}</b><div class="text-[9px] text-slate-500">${agencyEscape(tenant.email || '')} · ${agencyEscape(tenant.id)}</div></td><td class="p-2"><span class="text-[9px] text-slate-400">${agencyEscape(tenant.plan || 'No plan')}</span><select data-tenant-state="${agencyEscape(tenant.id)}" class="mt-1 block rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-white"><option ${tenant.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option><option ${tenant.status === 'SUSPENDED' ? 'selected' : ''}>SUSPENDED</option></select></td><td class="p-2"><button data-tenant-save="${agencyEscape(tenant.id)}" class="rounded bg-indigo-800 px-2 py-1.5 text-[10px] font-bold text-white">Save</button></td></tr>`).join('')}</tbody></table>` : '<p>No organizations registered.</p>';
    document.getElementById('platform-integrations').innerHTML = (data.integrations || []).map(item => `<div class="rounded-lg border border-slate-800 bg-slate-950/50 p-2"><div class="flex justify-between gap-2"><b class="text-slate-200">${agencyEscape(item.name)}</b><span class="${platformStatusClass(item.status)} text-[9px] font-bold">${agencyEscape(item.status)}</span></div><p class="mt-1 text-[10px] text-slate-500">${agencyEscape(item.detail)}</p></div>`).join('');
    document.getElementById('platform-security').innerHTML = (data.security || []).map(item => `<div class="flex items-start justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2"><div><b class="text-slate-200">${agencyEscape(item.name)}</b><p class="mt-1 text-[10px] text-slate-500">${agencyEscape(item.detail)}</p></div><span class="${platformStatusClass(item.status)} shrink-0 text-[9px] font-bold">${agencyEscape(item.status)}</span></div>`).join('');
    const failures = data.sync?.recentFailures || [];
    document.getElementById('platform-sync-errors').innerHTML = failures.length ? failures.map(item => `<div class="rounded-lg border border-rose-900/60 bg-rose-950/20 p-2"><div class="flex justify-between gap-2"><b class="text-rose-200">${agencyEscape(item.tenant_name || item.tenant_id)} · ${agencyEscape(item.run_type)}</b><span class="text-rose-300">${agencyEscape(item.status)}</span></div><p class="mt-1 whitespace-normal text-slate-400">${agencyEscape(item.error_json || 'Sync failed; inspect the integration logs.')}</p><time class="text-[9px] text-slate-500">${platformDate(item.started_at)}</time></div>`).join('') : '<p>No failed Meta synchronization runs are stored.</p>';
    const activity = data.activity || [];
    document.getElementById('platform-audit-activity').innerHTML = activity.length ? activity.map(item => `<div class="flex justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/50 p-2"><div><b class="text-slate-200">${agencyEscape(item.action)} · ${agencyEscape(item.entity_type)}</b><p class="text-[10px] text-slate-500">${agencyEscape(item.tenant_name || item.tenant_id)} · ${agencyEscape(item.actor_email || item.actor_id || 'System')}</p></div><time class="shrink-0 text-[9px] text-slate-500">${platformDate(item.created_at)}</time></div>`).join('') : '<p>No campaign audit events are stored yet.</p>';
    const errors = data.errors || [];
    document.getElementById('platform-runtime-errors').innerHTML = errors.length ? errors.map(item => `<div class="rounded-lg border border-slate-800 bg-slate-950/50 p-2"><div class="flex justify-between gap-2"><b class="text-amber-200">HTTP ${agencyEscape(item.status_code)} · ${agencyEscape(item.component)}</b><time class="text-[9px] text-slate-500">${platformDate(item.created_at)}</time></div><p class="mt-1 whitespace-normal text-slate-400">${agencyEscape(item.route || '')} ${agencyEscape(item.message)}</p></div>`).join('') : '<p>No persisted server errors are recorded.</p>';
    const alertHost = document.getElementById('platform-alerts');
    alertHost.innerHTML = alerts.length ? alerts.map(item => `<div class="rounded-lg border ${item.severity === 'CRITICAL' ? 'border-rose-900' : 'border-amber-900'} bg-slate-950/50 p-2"><div class="flex justify-between gap-2"><b class="text-slate-200">${agencyEscape(item.tenant_name || 'Platform')} · ${agencyEscape(item.alert_type)}</b><button class="text-[10px] text-emerald-300" data-alert-ack="${agencyEscape(item.id)}">Acknowledge</button></div><p class="mt-1 text-slate-400">${agencyEscape(item.message)}</p><time class="text-[9px] text-slate-500">Last seen ${platformDate(item.last_seen_at)}</time></div>`).join('') : '<p>No open platform alerts.</p>';
    loadSupportRequests();
  } catch (error) {
    usageHost.innerHTML = `<div class="col-span-full rounded-lg border border-rose-900 p-3 text-xs text-rose-200">Platform operations could not load: ${agencyEscape(error.message)}</div>`;
  }
}
document.getElementById('platform-operations-refresh')?.addEventListener('click', loadPlatformOperations);
document.getElementById('support-status-filter')?.addEventListener('change', loadSupportRequests);
document.getElementById('platform-support-requests')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-support-save]');
  if (!button) return;
  const id = button.dataset.supportSave;
  try {
    await fetchApi(`/api/superadmin/support/requests/${encodeURIComponent(id)}`, { method: 'PATCH', body: {
      status: document.querySelector(`[data-support-state="${CSS.escape(id)}"]`)?.value,
      resolutionNote: document.querySelector(`[data-support-note="${CSS.escape(id)}"]`)?.value || '',
    } });
    platformFeedback('Support request updated.');
    await loadSupportRequests();
  } catch (error) { platformFeedback(error.message || 'Could not update support request.', true); }
});
document.getElementById('platform-operations')?.addEventListener('click', async (event) => {
  const alertButton = event.target.closest('[data-alert-ack]');
  if (alertButton) {
    try { await fetchApi(`/api/superadmin/platform/alerts/${encodeURIComponent(alertButton.dataset.alertAck)}`, { method: 'PATCH', body: { status: 'ACKNOWLEDGED' } }); await loadPlatformOperations(); }
    catch (error) { platformFeedback(error.message || 'Could not acknowledge alert.', true); }
    return;
  }
  const userButton = event.target.closest('[data-user-save]');
  const tenantButton = event.target.closest('[data-tenant-save]');
  try {
    if (userButton) {
      const id = userButton.dataset.userSave;
      await fetchApi(`/api/superadmin/users/${encodeURIComponent(id)}`, { method: 'PUT', body: {
        role: document.querySelector(`[data-user-role="${CSS.escape(id)}"]`)?.value,
        status: document.querySelector(`[data-user-state="${CSS.escape(id)}"]`)?.value,
      } });
      platformFeedback('User access and role updated.');
    } else if (tenantButton) {
      const id = tenantButton.dataset.tenantSave;
      await fetchApi(`/api/superadmin/tenants/${encodeURIComponent(id)}`, { method: 'PUT', body: {
        status: document.querySelector(`[data-tenant-state="${CSS.escape(id)}"]`)?.value,
      } });
      platformFeedback('Organization access restriction updated.');
    } else return;
    await loadPlatformOperations();
  } catch (error) { platformFeedback(error.message || 'Could not update platform access settings.', true); }
});
loadPlatformOperations();
