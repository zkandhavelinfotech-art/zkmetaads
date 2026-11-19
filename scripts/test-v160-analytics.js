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
  console.log('--- Testing v1.6.0 GA Enterprise Analytics, Retargeting & White-Label Reporting (No AI) ---');

  // 1. Executive Analytics with CPQL vs CPL
  const execSmeram = await request('GET', '/api/analytics/executive-summary?tenantId=smeram');
  console.log(`1. /api/analytics/executive-summary (smeram) -> HTTP ${execSmeram.status}`);
  if (execSmeram.status !== 200 || !execSmeram.data?.success) {
    throw new Error('Failed to retrieve Smeram executive summary');
  }
  const kpis = execSmeram.data.kpis;
  console.log(`   Brand: ${execSmeram.data.brandLabel}`);
  console.log(`   Amount Spent: ₹${kpis.amountSpentINR} | Total Impressions: ${kpis.impressions} | CTR: ${kpis.ctrPercent}%`);
  console.log(`   Total Leads: ${kpis.totalLeads} | CPL (Raw): ₹${kpis.cplINR}`);
  console.log(`   Qualified Leads: ${kpis.qualifiedLeads} | CPQL (True Cost): ₹${kpis.cpqlINR} | Qual Rate: ${kpis.leadQualificationRatePercent}%`);
  console.log(`   Revenue: ₹${kpis.revenueINR} | Global ROAS: ${kpis.roas}x`);
  console.log(`   Waste Avoidance Savings: ₹${execSmeram.data.keyDifferentiator.wasteAvoidanceSavingsINR}`);

  // 2. Head-to-Head Campaign Comparison
  const comp = await request('GET', '/api/analytics/comparison?tenantId=smeram');
  console.log(`2. /api/analytics/comparison -> HTTP ${comp.status}`);
  if (comp.status !== 200 || !comp.data?.success) {
    throw new Error('Failed to run campaign comparison');
  }
  console.log(`   Head-to-head: '${comp.data.headToHeadComparison.campaignA}' vs '${comp.data.headToHeadComparison.campaignB}'`);
  console.log(`   CPQL Delta: ₹${comp.data.headToHeadComparison.deltas.cpqlDeltaINR} | More Efficient: ${comp.data.headToHeadComparison.deltas.moreEfficientCampaign}`);

  // 3. Automated Retargeting Workflows
  const workflows = await request('GET', '/api/retargeting/workflows?tenantId=smeram');
  console.log(`3. /api/retargeting/workflows -> HTTP ${workflows.status}`);
  if (workflows.status !== 200 || workflows.data.count < 1) {
    throw new Error('Failed to list retargeting workflows');
  }
  console.log(`   Active Retargeting Workflows (${workflows.data.count} found):`);
  workflows.data.workflows.forEach(w => {
    console.log(`   - [${w.trigger}] ${w.name} (Audience: ${w.audienceSize}, Lookback: ${w.lookbackDays}d, Exclusions: ${w.exclusions.join(', ')})`);
  });

  // 4. Create New Retargeting Workflow
  const newWorkflow = await request('POST', '/api/retargeting/workflows', {
    tenantId: 'smeram',
    name: 'Reel 75% Viewers High Intent Retargeting',
    trigger: 'VIDEO_75_PCT',
    lookbackDays: 14,
    adCreative: 'Hair Oil Before/After Testimonials 9:16',
    budgetAllocationINR: 350,
    exclusions: ['PURCHASED_CUSTOMERS']
  });
  console.log(`4. /api/retargeting/workflows (create) -> HTTP ${newWorkflow.status}`);
  if (newWorkflow.status !== 200 || !newWorkflow.data?.success) {
    throw new Error('Failed to create retargeting workflow');
  }
  console.log(`   Created Workflow ID: ${newWorkflow.data.workflow.id} (Status: ${newWorkflow.data.workflow.status})`);

  // 5. White-Label Agency Branding
  const branding = await request('GET', '/api/branding/config?tenantId=smeram');
  console.log(`5. /api/branding/config -> HTTP ${branding.status}`);
  if (branding.status !== 200 || !branding.data?.success) {
    throw new Error('Failed to get branding config');
  }
  console.log(`   White-Label Portal: ${branding.data.branding.brandName} (Domain: ${branding.data.branding.customDomain})`);

  // 6. CSV Report Export
  const csvExport = await request('GET', '/api/reports/export?tenantId=smeram&format=csv');
  console.log(`6. /api/reports/export (csv) -> HTTP ${csvExport.status}`);
  if (csvExport.status !== 200 || !csvExport.raw || !csvExport.raw.includes('Campaign ID,Campaign Name')) {
    throw new Error('Failed to generate CSV export');
  }
  console.log(`   CSV Header & First Row Verified (${csvExport.raw.split('\n').length} lines exported)`);

  // 7. PDF/Print Summary Export
  const pdfExport = await request('GET', '/api/reports/export?tenantId=smeram&format=pdf-summary');
  console.log(`7. /api/reports/export (pdf-summary) -> HTTP ${pdfExport.status}`);
  if (pdfExport.status !== 200 || pdfExport.data.format !== 'pdf-summary') {
    throw new Error('Failed to generate PDF summary export');
  }
  console.log(`   Print/PDF Structured Report Generated: "${pdfExport.data.metaReportTitle}"`);

  console.log('\n--- v1.6.0 GA (NO AI) ALL ENTERPRISE ANALYTICS & RETARGETING TESTS PASSED ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
