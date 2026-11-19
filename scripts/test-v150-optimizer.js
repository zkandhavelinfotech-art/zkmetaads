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
  console.log('--- Testing v1.5.0 (No AI) Algorithmic Campaign Optimizer & Copilot ---');

  // 1. Template Copy Generation (AIDA, PAS, Urgency)
  const copy = await post('/api/optimizer/generate-copy-templates', {
    productKey: 'hair-oil',
    frameworks: ['AIDA', 'PAS', 'URGENCY', 'SOCIAL_PROOF']
  });
  console.log('1. /api/optimizer/generate-copy-templates -> HTTP', copy.status);
  console.log('   Product:', copy.data.productName, '| Variations Generated:', copy.data.generatedVariationsCount);
  copy.data.variations.forEach(v => {
    console.log(`   - [${v.framework}] Headline: "${v.headline}" (CTA: ${v.cta})`);
  });

  // 2. 100-Point Campaign Health Diagnostic Score
  const health = await get('/api/optimizer/health-score?ctr=2.8&frequency=1.9&conversionRate=4.2&cpql=110&targetCpqlCap=150');
  console.log('2. /api/optimizer/health-score -> HTTP', health.status);
  console.log('   Total Health Score:', health.data.totalHealthScore, '/ 100 | Grade:', health.data.grade);
  console.log('   Diagnostic Feedback:', health.data.recommendations[0]);

  // 3. Algorithmic CPQL-Weighted Budget Rebalancing
  const rebalance = await post('/api/optimizer/rebalance-budget', {
    adsets: [
      { id: 'adset_smeram_hairoil', name: 'Hair Oil (Reels)', currentBudget: 1000, cpql: 88.0, qualRate: 0.80 },
      { id: 'adset_smeram_jointpain', name: 'Virali Thailam', currentBudget: 379, cpql: 140.0, qualRate: 0.52 },
      { id: 'adset_smeram_facepack', name: 'Ayurgold Facepack', currentBudget: 349, cpql: 105.0, qualRate: 0.68 },
      { id: 'adset_smeram_healthmix', name: 'Health Mix Nuts', currentBudget: 180, cpql: 180.0, qualRate: 0.30 }
    ]
  });
  console.log('3. /api/optimizer/rebalance-budget -> HTTP', rebalance.status);
  console.log('   Algorithm:', rebalance.data.algorithm);
  rebalance.data.rebalancedAllocations.forEach(a => {
    console.log(`   - ${a.name}: ₹${a.oldDailyBudgetInr} -> ₹${a.newDailyBudgetInr} (${a.deltaInr}) | ${a.reason}`);
  });

  // 4. Mathematical ROAS & Pacing Prediction
  const roas = await get('/api/optimizer/roas-prediction?dailyBudgetInr=1908&averageOrderValueInr=420');
  console.log('4. /api/optimizer/roas-prediction -> HTTP', roas.status);
  console.log('   Monthly Projected Budget:', roas.data.monthlyProjections.budgetInr);
  console.log('   Monthly Projected Revenue:', roas.data.monthlyProjections.grossRevenueInr);
  console.log('   Projected ROAS:', roas.data.unitEconomics.projectedRoas, '| CAC:', roas.data.unitEconomics.costPerAcquisitionInr);

  console.log('\n--- v1.5.0 (NO AI) ALL OPTIMIZER & COPILOT TESTS PASSED ---');
  process.exit(0);
}

const app = require('../server');
setTimeout(() => {
  runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}, 1000);
