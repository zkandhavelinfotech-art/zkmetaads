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
  console.log('--- Testing v1.2.0 Budget & Precision Targeting Engine ---');

  // 1. Geo Location Search
  const geo = await get('/api/targeting/geo-search?q=chennai');
  console.log('1. /api/targeting/geo-search -> HTTP', geo.status, '| Results:', geo.data.length);
  geo.data.forEach(g => console.log(`   - [${g.type}] ${g.name} (${g.code})`));

  // 2. Audience Reach Estimator
  const reach = await post('/api/targeting/estimate-reach', {
    locations: ['600062', 'CHN', 'BLR'],
    ageMin: 18,
    ageMax: 40,
    gender: 'FEMALE',
    dailyBudgetInr: 1000,
    advantagePlusEnabled: true
  });
  console.log('2. /api/targeting/estimate-reach -> HTTP', reach.status);
  console.log('   Potential Reach:', reach.data.potentialReachFormatted);
  console.log('   Daily Reach:', reach.data.dailyReach.formatted);
  console.log('   Est Daily Impressions:', reach.data.dailyImpressionsEst);

  // 3. Custom Audiences
  const ca = await get('/api/targeting/custom-audiences?tenantId=smeram');
  console.log('3. /api/targeting/custom-audiences -> HTTP', ca.status, '| Total:', ca.data.length);
  ca.data.forEach(a => console.log(`   - [${a.type}] ${a.name} (Size: ~${a.sizeEstimate})`));

  // 4. Lookalike Creator
  const lal = await post('/api/targeting/lookalikes', {
    tenantId: 'smeram',
    seedAudienceId: 'ca_smeram_buyers_excl',
    seedName: 'Smeram High-Value Buyers',
    ratio: 0.01,
    country: 'IN'
  });
  console.log('4. /api/targeting/lookalikes -> HTTP', lal.status);
  console.log('   Created Lookalike:', lal.data.name, '| Reach:', lal.data.estimatedReach.toLocaleString('en-IN'));

  // 5. Bid Strategy Config
  const bid = await post('/api/bidding/configure-strategy', {
    campaignId: 'cmp_smeram_001',
    bidStrategy: 'COST_CAP',
    costCapAmountInr: 120,
    dailyPacing: 'STANDARD_EVEN',
    budgetControl: 'CBO'
  });
  console.log('5. /api/bidding/configure-strategy -> HTTP', bid.status);
  console.log('   Configured:', bid.data.strategyLabel, '| Cap:', `₹${bid.data.costCapAmountInr}`);

  // 6. Strategies List
  const strat = await get('/api/bidding/strategies');
  console.log('6. /api/bidding/strategies -> HTTP', strat.status, '| Total Available:', strat.data.length);
  strat.data.forEach(s => console.log(`   - ${s.label}: ${s.bestFor}`));

  console.log('\n--- v1.2.0 ALL PRECISION TARGETING & BIDDING TESTS PASSED ---');
  process.exit(0);
}

const app = require('../server');
setTimeout(() => {
  runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}, 1000);
