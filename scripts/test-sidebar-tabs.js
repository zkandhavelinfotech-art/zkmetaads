const http = require('http');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PORT = parseInt(process.env.PORT, 10) || 3005;

function request(method, urlPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path: urlPath,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch (e) {
            parsed = data;
          }
          resolve({ status: res.statusCode, data: parsed });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('=== VERIFYING ADMIN SIDEBAR MENU ITEMS & WEBINARS UX ===\n');

  // 1. Verify /admin route
  const adminPage = await request('GET', '/admin?tenant=rta');
  console.log(`1. GET /admin?tenant=rta -> HTTP ${adminPage.status}`);
  if (adminPage.status !== 200 || typeof adminPage.data !== 'string' || !adminPage.data.includes('id="app-sidebar"')) {
    throw new Error('Failed to load /admin?tenant=rta properly');
  }

  // 2. Login as RTA
  const login = await request('POST', '/api/auth/login', {
    email: 'admin@rta.academy',
    password: 'Admin@123456',
  });
  console.log(`2. POST /api/auth/login (admin@rta.academy) -> HTTP ${login.status}`);
  if (login.status !== 200 || !login.data.token) {
    throw new Error('Login failed: ' + JSON.stringify(login.data));
  }
  const token = login.data.token;
  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'x-admin-token': token,
    'x-tenant-id': 'rta',
  };

  // 3. Test API endpoints for all sidebar tabs
  const endpoints = [
    { name: 'Live Messages Log', url: '/api/admin/messages' },
    { name: 'Templates Catalog (AiSensy/ZKWA)', url: '/api/admin/aisensy' },
    { name: 'Contacts (591)', url: '/api/admin/contacts?page=1&limit=50' },
    { name: 'Leads Pipeline', url: '/api/admin/leads' },
    { name: 'Handoffs', url: '/api/admin/leads?handoff=1' },
    { name: 'Masterclasses & Zoom', url: '/api/admin/sessions' },
    { name: 'Simulators & Tools (GSheets)', url: '/api/admin/gsheets/status' },
    { name: 'Payments & UPI (UPI info)', url: '/api/payments/upi-info' },
    { name: 'Payments & UPI (Pending)', url: '/api/admin/payments/upi-pending' },
    { name: 'Metering & Billing (Usage)', url: '/api/billing/usage' },
    { name: 'Metering & Billing (Invoices)', url: '/api/billing/invoices' },
  ];

  for (const ep of endpoints) {
    const res = await request('GET', ep.url, null, authHeaders);
    console.log(`   [Tab API] ${ep.name} -> HTTP ${res.status}`);
    if (res.status !== 200) {
      throw new Error(`Endpoint ${ep.url} failed with status ${res.status}`);
    }
  }

  // 4. Verify Static Pages for Visual Builder and Roadmap Matrix
  const builderRes = await request('GET', '/workflow-builder.html');
  console.log(`4. GET /workflow-builder.html -> HTTP ${builderRes.status}`);
  if (builderRes.status !== 200) throw new Error('/workflow-builder.html failed to load');

  const roadmapRes = await request('GET', '/roadmap.html');
  console.log(`5. GET /roadmap.html -> HTTP ${roadmapRes.status}`);
  if (roadmapRes.status !== 200) throw new Error('/roadmap.html failed to load');

  // 5. Verify DOM & Code consistency
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
  const js = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');

  // Check that scroll to top scrolls window and panel
  if (!js.includes('resetScrollToTop') || !js.includes('scrollIntoView')) {
    throw new Error('resetScrollToTop with scrollIntoView missing from admin.js');
  }

  // Check that all 19 panel sections are inside <main id="app-main">
  const mainStart = html.indexOf('<main id="app-main"');
  const mainEnd = html.indexOf('</main>');
  const requiredPanels = [
    'overview', 'golive', 'ads', 'catalog', 'workflows', 'workflow-builder',
    'editor', 'aisensy', 'zkwaconnect', 'templates', 'webinars', 'leads',
    'contacts', 'handoffs', 'messages', 'payments', 'tools', 'roadmap', 'billing'
  ];

  for (const p of requiredPanels) {
    const pIdx = html.indexOf(`data-panel="${p}"`);
    if (pIdx === -1) throw new Error(`Missing panel data-panel="${p}" in admin.html`);
    if (pIdx < mainStart || pIdx > mainEnd) throw new Error(`Panel data-panel="${p}" is outside <main id="app-main">`);
  }
  console.log(`6. Verified all ${requiredPanels.length} panels are cleanly nested inside <main id="app-main">`);

  console.log('\n=== ALL TESTS PASSED SUCCESSFULLY! ===');
}

// Start server inline if not running, then test
const net = require('net');
const checkPort = new Promise((resolve) => {
  const socket = new net.Socket();
  socket.setTimeout(500);
  socket.on('connect', () => { socket.destroy(); resolve(true); });
  socket.on('timeout', () => { socket.destroy(); resolve(false); });
  socket.on('error', () => { resolve(false); });
  socket.connect(PORT, '127.0.0.1');
});

checkPort.then(async (running) => {
  let serverProc = null;
  if (!running) {
    console.log('Starting server for verification...');
    require('../server');
    await new Promise((r) => setTimeout(r, 2000));
  }
  try {
    await runTests();
    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
});
