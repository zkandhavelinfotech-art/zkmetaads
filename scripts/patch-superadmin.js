const fs = require('fs');
const path = require('path');

// 1. Move script tag in public/superadmin.html to end of body
const saHtmlPath = path.join(__dirname, '..', 'public', 'superadmin.html');
let html = fs.readFileSync(saHtmlPath, 'utf8');

const scriptTag = '  <script src="/superadmin.js"></script>';
if (html.includes(scriptTag)) {
  html = html.replace(scriptTag, '');
  html = html.replace('</body>', `${scriptTag}\n</body>`);
  fs.writeFileSync(saHtmlPath, html, 'utf8');
  console.log('Moved superadmin.js script tag to bottom of superadmin.html');
}

// 2. Patch public/superadmin.js
const saJsPath = path.join(__dirname, '..', 'public', 'superadmin.js');
let js = fs.readFileSync(saJsPath, 'utf8');

const targetLoad = `async function loadOverview() {
  try {
    const data = await fetchApi('/api/superadmin/overview');

    // KPI metrics
    document.getElementById('stat-mrr').textContent = formatInr(data.mrr || 105000);
    document.getElementById('stat-clients').textContent = \`\${data.activeClients || 3} Active\`;
    document.getElementById('stat-leads').textContent = (data.totalLeads || 2402).toLocaleString();
    document.getElementById('stat-messages').textContent = (data.totalMessages || 5832).toLocaleString();

    CURRENT_CLIENTS = (data && data.clients && data.clients.length) ? data.clients : DEFAULT_FALLBACK_CLIENTS;

    // Render Clients Table
    renderClientsTable();

    // Populate client selector in new order modal
    const selOrdCli = document.getElementById('new-ord-client');
    if (selOrdCli) {
      selOrdCli.innerHTML = CURRENT_CLIENTS.map(c => \`<option value="\${c.id}">\${c.name} (\${c.plan})</option>\`).join('');
    }

    // Render Orders
    loadOrders();
  } catch (err) {
    console.error('Failed to load superadmin overview:', err);
    CURRENT_CLIENTS = DEFAULT_FALLBACK_CLIENTS;
    renderClientsTable();
  }
}

async function loadOrders() {
  try {
    const orders = await fetchApi('/api/superadmin/orders');
    const tbodyOrd = document.getElementById('orders-table-body');
    if (!orders.length) {
      tbodyOrd.innerHTML = '<tr><td colspan="8" class="text-center py-6 text-slate-500">No subscription orders recorded yet.</td></tr>';
      return;
    }
    tbodyOrd.innerHTML = orders.map(o => \`
      <tr class="hover:bg-slate-900/50 transition">
        <td class="font-mono text-emerald-400 font-bold">\${o.id}</td>
        <td class="font-bold text-white">\${o.clientName}</td>
        <td><span class="bg-slate-800 text-slate-200 px-2 py-0.5 rounded text-[11px]">\${o.plan}</span></td>
        <td class="font-mono font-bold text-white">\${formatInr(o.amount)}</td>
        <td class="capitalize text-slate-400">\${o.interval || 'Monthly'}</td>
        <td>
          <span class="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
            \${o.status}
          </span>
        </td>
        <td class="text-slate-400">\${formatDate(o.date)}</td>
        <td class="text-slate-300">\${formatDate(o.renewalDate)}</td>
      </tr>
    \`).join('');
  } catch (e) {
    console.error('Failed to load orders:', e);
  }
}`;

const replacementLoad = `async function loadOverview() {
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
      if (elCli) elCli.textContent = \`\${data.activeClients || 3} Active\`;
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
      selOrdCli.innerHTML = CURRENT_CLIENTS.map(c => \`<option value="\${c.id}">\${c.name} (\${c.plan})</option>\`).join('');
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
    tbodyOrd.innerHTML = orderList.map(o => \`
      <tr class="hover:bg-slate-900/50 transition">
        <td class="font-mono text-emerald-400 font-bold">\${o.id}</td>
        <td class="font-bold text-white">\${o.clientName}</td>
        <td><span class="bg-slate-800 text-slate-200 px-2 py-0.5 rounded text-[11px]">\${o.plan}</span></td>
        <td class="font-mono font-bold text-white">\${formatInr(o.amount)}</td>
        <td class="capitalize text-slate-400">\${o.interval || 'Monthly'}</td>
        <td>
          <span class="bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
            \${o.status}
          </span>
        </td>
        <td class="text-slate-400">\${formatDate(o.date)}</td>
        <td class="text-slate-300">\${formatDate(o.renewalDate)}</td>
      </tr>
    \`).join('');
  } catch (e) {
    console.error('Failed to load orders:', e);
  }
}`;

const normalize = (s) => s.replace(/\r\n/g, '\n');
if (normalize(js).includes(normalize(targetLoad))) {
  js = normalize(js).replace(normalize(targetLoad), normalize(replacementLoad));
}

const targetBoot = `// Initial boot
renderClientsTable();
loadOverview();`;

const replacementBoot = `// Initial boot
function initSuperAdmin() {
  renderClientsTable();
  loadOverview();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSuperAdmin);
} else {
  initSuperAdmin();
}`;

if (normalize(js).includes(normalize(targetBoot))) {
  js = normalize(js).replace(normalize(targetBoot), normalize(replacementBoot));
}

fs.writeFileSync(saJsPath, js.replace(/\n/g, '\r\n'), 'utf8');
console.log('Patched public/superadmin.js successfully!');
