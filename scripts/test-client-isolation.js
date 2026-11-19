const http = require('http');

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port: 3005,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const contentType = res.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            resolve({ status: res.statusCode, data: JSON.parse(data), headers: res.headers });
          } else {
            resolve({ status: res.statusCode, raw: data, headers: res.headers });
          }
        } catch (e) {
          resolve({ status: res.statusCode, raw: data, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('--- Testing Separate Client Logins & Strict Multi-Tenant Data Isolation ---');

  // 1. Smeram Client Login
  const smeramLogin = await request('POST', '/api/auth/login', {
    email: 'admin@smeram.com',
    password: 'Admin@123456'
  });
  console.log(`1. Smeram Login (admin@smeram.com) -> HTTP ${smeramLogin.status}`);
  if (smeramLogin.status !== 200 || !smeramLogin.data.token) {
    throw new Error('Smeram login failed');
  }
  const smeramToken = smeramLogin.data.token;
  console.log(`   Tenant assigned: ${smeramLogin.data.tenant}`);
  console.log(`   Redirect URL: ${smeramLogin.data.redirectUrl}`);
  if (smeramLogin.data.tenant !== 'smeram' || !smeramLogin.data.redirectUrl.includes('tenant=smeram')) {
    throw new Error('Smeram login did not return dedicated smeram tenant/redirectUrl');
  }

  // 2. RTA Client Login
  const rtaLogin = await request('POST', '/api/auth/login', {
    email: 'admin@rta.academy',
    password: 'Admin@123456'
  });
  console.log(`2. RTA Login (admin@rta.academy) -> HTTP ${rtaLogin.status}`);
  if (rtaLogin.status !== 200 || !rtaLogin.data.token) {
    throw new Error('RTA login failed');
  }
  const rtaToken = rtaLogin.data.token;
  console.log(`   Tenant assigned: ${rtaLogin.data.tenant}`);
  console.log(`   Redirect URL: ${rtaLogin.data.redirectUrl}`);
  if (rtaLogin.data.tenant !== 'rta' || !rtaLogin.data.redirectUrl.includes('tenant=rta')) {
    throw new Error('RTA login did not return dedicated rta tenant/redirectUrl');
  }

  // 3. Backend Anti-Tamper Isolation Test: Smeram User Attempts To Access RTA
  const smeramTamperAttempt = await request('GET', '/api/auth/me?tenant=rta', null, {
    'Authorization': `Bearer ${smeramToken}`,
    'x-tenant-id': 'rta'
  });
  console.log(`3. Smeram Anti-Tamper Check -> HTTP ${smeramTamperAttempt.status}`);
  console.log(`   Client requested: 'rta' | Backend enforced req.tenantId: '${smeramTamperAttempt.data.tenantId}'`);
  if (smeramTamperAttempt.data.tenantId !== 'smeram') {
    throw new Error('SECURITY VIOLATION: Smeram token was able to spoof tenant to RTA!');
  }

  // 4. Backend Anti-Tamper Isolation Test: RTA User Attempts To Access Smeram
  const rtaTamperAttempt = await request('GET', '/api/auth/me?tenant=smeram', null, {
    'Authorization': `Bearer ${rtaToken}`,
    'x-tenant-id': 'smeram'
  });
  console.log(`4. RTA Anti-Tamper Check -> HTTP ${rtaTamperAttempt.status}`);
  console.log(`   Client requested: 'smeram' | Backend enforced req.tenantId: '${rtaTamperAttempt.data.tenantId}'`);
  if (rtaTamperAttempt.data.tenantId !== 'rta') {
    throw new Error('SECURITY VIOLATION: RTA token was able to spoof tenant to Smeram!');
  }

  // 5. Dedicated Login Pages Existence
  const smeramLoginPage = await request('GET', '/login/smeram');
  console.log(`5. GET /login/smeram -> HTTP ${smeramLoginPage.status} (Contains 'Smeram Client Login': ${smeramLoginPage.raw.includes('Smeram Client Login')})`);
  if (smeramLoginPage.status !== 200) throw new Error('Failed to load /login/smeram');

  const rtaLoginPage = await request('GET', '/login/rta');
  console.log(`6. GET /login/rta -> HTTP ${rtaLoginPage.status} (Contains 'RTA Client Login': ${rtaLoginPage.raw.includes('RTA Client Login')})`);
  if (rtaLoginPage.status !== 200) throw new Error('Failed to load /login/rta');

  console.log('\n--- ALL CLIENT LOGIN & STRICT WORKSPACE ISOLATION TESTS PASSED ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
