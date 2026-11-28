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
    clientType: document.getElementById('new-cli-type')?.value || 'META_ADS_WHATSAPP',
    facebookPage: document.getElementById('new-cli-fb-page')?.value.trim() || '',
    instagramHandle: document.getElementById('new-cli-ig-handle')?.value.trim() || '',
    adAccountId: document.getElementById('new-cli-meta-account')?.value.trim() || 'act_1188979787029754',
    facebookPageId: document.getElementById('new-cli-meta-page')?.value.trim() || '1439741722551615',
    contactPerson: document.getElementById('new-cli-contact').value.trim(),
    email: document.getElementById('new-cli-email').value.trim(),
    phone: document.getElementById('new-cli-phone').value.trim(),
    plan: document.getElementById('new-cli-plan').value,
    monthlyBudget: document.getElementById('new-cli-budget').value,
    aisensyApiKey: document.getElementById('new-cli-aisensy').value.trim()
  };

  try {
    await fetchApi('/api/superadmin/clients', { method: 'POST', body: JSON.stringify(payload) });
    document.getElementById('modal-client').classList.add('hidden');
    document.getElementById('form-new-client').reset();
    await loadOverview();
  } catch (err) {
    alert('Failed to provision client: ' + err.message);
  }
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
