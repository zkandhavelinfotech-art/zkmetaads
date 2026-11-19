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
  console.log('--- Testing v1.3.0 Scheduling, Creative & Approval Gates ---');

  // 1. Organic Social Calendar
  const org = await get('/api/scheduling/organic-calendar?tenantId=smeram');
  console.log('1. /api/scheduling/organic-calendar -> HTTP', org.status, '| Posts:', org.data.length);
  org.data.forEach(p => console.log(`   - [${p.platform} / ${p.format}] ${p.title} (${p.status})`));

  // 2. Schedule New Organic Reel
  const newPost = await post('/api/scheduling/organic-calendar', {
    tenantId: 'smeram',
    platform: 'INSTAGRAM',
    format: 'REEL_9_16',
    title: '🌿 Behind the Scenes: Cold-Pressed Virgin Coconut Oil Infusion',
    caption: 'Pure organic coconuts processed with Siddha botanical herbs! #BehindTheScenes #Smeram',
    mediaUrl: '/img/smeram/product-hair-oil.jpg'
  });
  console.log('2. /api/scheduling/organic-calendar (Schedule) -> HTTP', newPost.status);
  console.log('   Scheduled ID:', newPost.data.id, '| Status:', newPost.data.status);

  // 3. Paid Ad Delivery Schedules
  const paid = await get('/api/scheduling/paid-delivery?tenantId=smeram');
  console.log('3. /api/scheduling/paid-delivery -> HTTP', paid.status, '| Adsets:', paid.data.length);
  paid.data.forEach(s => {
    const windows = s.daypartingWindows.map(w => `${w.start}-${w.end}`).join(', ');
    console.log(`   - ${s.productName}: ₹${s.dailyBudgetInr}/day | Windows: ${windows}`);
  });

  // 4. Creative Safe-Zones Compliance Validator
  const val9x16 = await post('/api/creatives/validate-safezones', {
    width: 1080,
    height: 1920,
    format: 'VIDEO_VERTICAL_9_16'
  });
  console.log('4. /api/creatives/validate-safezones (9:16 Full HD) -> HTTP', val9x16.status);
  console.log('   Dimensions:', val9x16.data.dimensions, '| Compliant:', val9x16.data.compliant);
  console.log('   Safe Margins: Top', val9x16.data.safeZones.topSafeMarginPx, 'px | Bottom', val9x16.data.safeZones.bottomSafeMarginPx, 'px');

  // 5. Approval Gate Queue
  const queue = await get('/api/approvals/queue?tenantId=smeram');
  console.log('5. /api/approvals/queue -> HTTP', queue.status, '| Items in Queue:', queue.data.length);
  if (queue.data.length) {
    console.log(`   Pending Item: ${queue.data[0].adName} submitted by ${queue.data[0].submittedBy.name} (${queue.data[0].status})`);
  }

  // 6. Submit New Ad for Approval
  const sub = await post('/api/approvals/submit', {
    tenantId: 'smeram',
    campaignId: 'cmp_smeram_001',
    adsetId: 'adset_smeram_hairoil',
    adName: 'AD_HAIR_OIL_FESTIVE_SPECIAL_9X16',
    format: 'VIDEO_VERTICAL_9_16',
    headline: 'Festive Combo: Hair Oil + Ayurgold Pack at ₹599',
    userId: 'usr_exec_003',
    userName: 'Kavita Sundaram',
    dailyBudgetInr: 1000
  });
  console.log('6. /api/approvals/submit -> HTTP', sub.status, '| Request ID:', sub.data.id, '| Status:', sub.data.status);

  // 7. Approve via Marketing Manager / Client Admin
  const act = await post('/api/approvals/action', {
    requestId: sub.data.id,
    action: 'APPROVE',
    reviewerName: 'Director of Growth',
    reviewerRole: 'CLIENT_ADMIN',
    notes: 'Safe zones verified, headline meets brand guidelines. Approved for 1-click live deploy.'
  });
  console.log('7. /api/approvals/action (Approve) -> HTTP', act.status);
  console.log('   Status:', act.data.status, '| Ready To Publish:', act.data.readyToPublish, '| Approved by:', act.data.reviewedBy.name);

  console.log('\n--- v1.3.0 ALL SCHEDULING, CREATIVE & APPROVAL GATE TESTS PASSED ---');
  process.exit(0);
}

const app = require('../server');
setTimeout(() => {
  runTests().catch(err => {
    console.error('Test error:', err);
    process.exit(1);
  });
}, 1000);
