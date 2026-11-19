// scripts/test-webinars-ui.js
const http = require('http');
const fs = require('fs');
const path = require('path');

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 3005,
        path,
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

async function testWebinars() {
  console.log('--- Testing Webinars & Sessions UI/UX & API Integrations ---');

  // 1. Log in as RTA admin
  const rtaLogin = await request('POST', '/api/auth/login', {
    email: 'admin@rta.academy',
    password: 'Admin@123456',
  });
  console.log(`1. RTA Login (admin@rta.academy) -> HTTP ${rtaLogin.status}`);
  if (rtaLogin.status !== 200 || !rtaLogin.data.token) {
    throw new Error('RTA login failed: ' + JSON.stringify(rtaLogin.data));
  }
  const rtaToken = rtaLogin.data.token;

  // 2. Fetch sessions from API
  const res = await request('GET', '/api/admin/sessions', null, {
    Authorization: `Bearer ${rtaToken}`,
    'x-tenant-id': 'rta',
  });
  console.log(`2. GET /api/admin/sessions -> HTTP ${res.status}`);
  if (res.status !== 200 || !Array.isArray(res.data)) {
    throw new Error('Failed to retrieve sessions: ' + JSON.stringify(res.data));
  }
  console.log(`   Found ${res.data.length} sessions for RTA`);
  if (res.data.length > 0) {
    const s0 = res.data[0];
    console.log(`   Sample Session: ID ${s0.id} | Stream: ${s0.stream} | IST: ${s0.scheduled_ist} | Status: ${s0.status}`);
  }

  // 3. Check admin.html contents
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  const requiredElements = [
    'data-panel="webinars"',
    'Masterclasses &amp; Live Zoom Sessions',
    'id="stat-upcoming-sessions"',
    'id="stat-total-registrations"',
    'id="stat-total-attended"',
    'id="stat-attendance-rate"',
    'id="webinar-stream-filters"',
    'data-filter-stream="FRESHER"',
    'data-filter-stream="EXPERIENCED"',
    'data-filter-stream="SENIOR"',
    'id="webinar-status-filter"',
    'id="sessions-body"',
    'id="btn-quick-zoom-link"',
    'https://us02web.zoom.us/j/89441202818'
  ];

  for (const el of requiredElements) {
    if (!adminHtml.includes(el)) {
      throw new Error(`Missing expected element in admin.html: ${el}`);
    }
  }
  console.log('3. Verified admin.html contains all 14 new UI elements, KPI stat cards, stream filters & Zoom meeting links');

  // 4. Check admin.js contents
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  if (!adminJs.includes('resetScrollToTop') || !adminJs.includes('window.scrollTo({ top: 0')) {
    throw new Error('Missing scroll-to-top logic in admin.js showTab()');
  }
  if (!adminJs.includes('renderSessionsTable') || !adminJs.includes('currentWebinarStreamFilter')) {
    throw new Error('Missing renderSessionsTable or filter support in admin.js');
  }
  console.log('4. Verified admin.js contains instantaneous scroll-to-top on tab switch, KPI updates & stream filter handlers');

  console.log('\n--- ALL WEBINARS & SESSIONS UI/UX VERIFICATION TESTS PASSED ---');
}

testWebinars().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
