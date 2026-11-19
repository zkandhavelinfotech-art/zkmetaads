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
  console.log('--- Testing API Campaign Lifecycle (Draft, Demo Test, Live) & Go-Live RTA Isolation ---');

  // 1. Smeram Exclusion Check: Smeram must NOT have API Campaigns
  const smeramCampaigns = await request('GET', '/api/lifecycle/campaigns?tenantId=smeram');
  console.log(`1. Smeram API Campaigns Block -> HTTP ${smeramCampaigns.status} (Success: ${smeramCampaigns.data?.success === false})`);
  if (smeramCampaigns.data?.success !== false) {
    throw new Error('SECURITY VIOLATION: Smeram was able to access WhatsApp API Campaigns!');
  }
  console.log(`   Expected error message: "${smeramCampaigns.data.error}"`);

  // 2. RTA API Campaigns List
  const rtaCampaigns = await request('GET', '/api/lifecycle/campaigns?tenantId=rta');
  console.log(`2. RTA API Campaigns -> HTTP ${rtaCampaigns.status} (${rtaCampaigns.data.count} campaigns found)`);
  if (rtaCampaigns.status !== 200 || !rtaCampaigns.data.success) {
    throw new Error('Failed to retrieve RTA API campaigns');
  }
  console.log(`   Stages: Draft: ${rtaCampaigns.data.stages.draft} | Demo Tested: ${rtaCampaigns.data.stages.demoTested} | Live: ${rtaCampaigns.data.stages.live}`);

  // 3. Stage 1: Create new Campaign in DRAFT stage
  const createDraftRes = await request('POST', '/api/lifecycle/campaigns/draft', {
    tenantId: 'rta',
    name: 'RTA Campus Hiring Masterclass 2026',
    templateName: 'fresher_webinar_invite_v2',
    workflowCode: 'WF-03A',
    stream: 'FRESHER',
    developerApiKey: 'zkwa_live_sec_developer_key_9948',
    developerProjectId: 'proj_rta_campus_placement'
  });
  console.log(`3. Stage 1 DRAFT Creation -> HTTP ${createDraftRes.status}`);
  if (createDraftRes.status !== 200 || !createDraftRes.data.campaign) {
    throw new Error('Failed to create campaign in DRAFT stage');
  }
  const createdCamp = createDraftRes.data.campaign;
  console.log(`   Campaign ID: ${createdCamp.id} | Stage: ${createdCamp.stage} | Status: ${createdCamp.demoTestStatus}`);

  // 4. Stage 2: Run Pre-Flight DEMO TEST (1-2 numbers)
  const demoTestRes = await request('POST', `/api/lifecycle/campaigns/${createdCamp.id}/demo-test`, {
    tenantId: 'rta',
    testRecipient: '+919876543210',
    developerApiKey: 'zkwa_live_sec_developer_key_9948',
    developerProjectId: 'proj_rta_campus_placement'
  });
  console.log(`4. Stage 2 DEMO TEST Execution -> HTTP ${demoTestRes.status}`);
  if (demoTestRes.status !== 200 || demoTestRes.data.campaign?.stage !== 'DEMO_TESTED') {
    throw new Error('Demo Test failed or did not transition stage to DEMO_TESTED');
  }
  console.log(`   Stage: ${demoTestRes.data.campaign.stage} | Demo Test: ${demoTestRes.data.campaign.demoTestStatus}`);
  console.log(`   Message: "${demoTestRes.data.message}"`);

  // 5. Stage 3: Launch to LIVE ACTIVE
  const launchLiveRes = await request('POST', `/api/lifecycle/campaigns/${createdCamp.id}/launch-live`, {
    tenantId: 'rta'
  });
  console.log(`5. Stage 3 LAUNCH LIVE -> HTTP ${launchLiveRes.status}`);
  if (launchLiveRes.status !== 200 || launchLiveRes.data.campaign?.stage !== 'LIVE') {
    throw new Error('Failed to launch campaign to LIVE');
  }
  console.log(`   Stage: ${launchLiveRes.data.campaign.stage} | Activated At: ${launchLiveRes.data.campaign.liveActivatedAt}`);

  // 6. Template Creation with Meta Approval Return via ZKWAConnect
  const tplCreateRes = await request('POST', '/api/lifecycle/templates/create-and-approve', {
    tenantId: 'rta',
    templateName: 'fresher_placement_march_call',
    category: 'MARKETING',
    workflowCode: 'WF-03A',
    body: 'Hi {{1}}, reserve your free HR Placement seat on {{2}}!'
  });
  console.log(`6. Template Submission via ZKWAConnect -> HTTP ${tplCreateRes.status}`);
  if (tplCreateRes.status !== 200 || !tplCreateRes.data.template) {
    throw new Error('Failed to submit template for Meta approval');
  }
  console.log(`   Template: ${tplCreateRes.data.template.templateName} | Initial Status: ${tplCreateRes.data.template.status}`);

  console.log('\n--- ALL API CAMPAIGN LIFECYCLE & RTA GO-LIVE ISOLATION TESTS PASSED ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
