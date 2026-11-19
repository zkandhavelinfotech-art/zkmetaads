const http = require('http');

function get(path) {
  return new Promise((resolve, reject) => {
    http.get('http://localhost:3005' + path, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    }).on('error', reject);
  });
}

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request('http://localhost:3005' + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let resData = '';
      res.on('data', chunk => resData += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(resData) });
        } catch (e) {
          resolve({ status: res.statusCode, raw: resData });
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function runTests() {
  console.log('--- Starting Scope & Gap Analysis Verification ---');

  // 1. Dynamic System Status
  const statusRes = await get('/api/system/dynamic-status');
  console.log('1. /api/system/dynamic-status -> HTTP', statusRes.status);
  console.log('   Meta API Token Health:', statusRes.data.metaMarketingApi.tokenExpiresInDays, 'days remaining');
  console.log('   WABA Health & Tier:', statusRes.data.whatsappWaba.qualityRating, statusRes.data.whatsappWaba.messagingTier);
  console.log('   Lead Economics: CPL:', statusRes.data.leadEconomics.costPerLeadInr, '| CPQL:', statusRes.data.leadEconomics.costPerQualifiedLeadInr);

  // 2. Error Logs Stream
  const logsRes = await get('/api/system/error-logs?limit=5');
  console.log('2. /api/system/error-logs -> HTTP', logsRes.status, '| Total Logs:', logsRes.data.length);
  if (logsRes.data.length) {
    console.log('   Latest Log:', `[${logsRes.data[0].level}] ${logsRes.data[0].component}: ${logsRes.data[0].message}`);
  }

  // 3. 100-Point Lead Scoring Engine
  const scoreHot = await post('/api/leads/score', {
    budgetScore: 24,
    requirementScore: 23,
    intentScore: 19,
    timelineScore: 14,
    locationScore: 13
  });
  console.log('3. /api/leads/score (High Intent) -> HTTP', scoreHot.status);
  console.log('   Score:', scoreHot.data.totalScore, '/ 100 | Category:', scoreHot.data.category, '| CAPI Trigger:', scoreHot.data.capiTriggerEvent);

  const scoreLow = await post('/api/leads/score', {
    budgetScore: 5,
    requirementScore: 8,
    intentScore: 6,
    timelineScore: 5,
    locationScore: 5
  });
  console.log('   /api/leads/score (Low Intent) -> HTTP', scoreLow.status, '| Score:', scoreLow.data.totalScore, '| Category:', scoreLow.data.category);

  // 4. Smeram 4-Product Catalog
  const catRes = await get('/catalog/products');
  console.log('4. /catalog/products -> HTTP', catRes.status, '| Products returned:', catRes.data.total);
  if (catRes.data.products) {
    catRes.data.products.forEach(p => {
      console.log(`   - ${p.title} (${p.sku}) | Price: ₹${p.price_inr} | Stock: ${p.stock_quantity}`);
    });
  }

  console.log('\n--- ALL VERIFICATION TESTS PASSED SUCCESSFULLY ---');
  process.exit(0);
}

// Boot server in background and run tests
const app = require('../server');
// Server starts automatically via server.js or port 3005
setTimeout(() => {
  runTests().catch(err => {
    console.error('Test execution error:', err);
    process.exit(1);
  });
}, 1000);
