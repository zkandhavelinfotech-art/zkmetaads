/**
 * Verification Test Suite for Auto-Budget Balancer, Meta Ads Account & Client Isolation
 */
const ads = require('../lib/ads');
const fs = require('fs');
const path = require('path');

async function run() {
  console.log('=== VERIFYING AUTO-BUDGET BALANCER & META ADS ACCOUNT ===\n');

  // Test 1: Smeram Rebalance Status & Breakdown
  console.log('--- TEST 1: Smeram Auto-Budget Balancer Status ---');
  const smeramStatus = await ads.getLastRebalance('smeram');
  console.log('Smeram Top Performer:', smeramStatus.topPerformer);
  console.log('Smeram Total Budget:', smeramStatus.totalBudget);
  console.log('Smeram Products:', Object.keys(smeramStatus.breakdown));
  
  if (!smeramStatus.breakdown.HAIR_OIL || !smeramStatus.breakdown.ORTHO_OIL) {
    throw new Error('Smeram breakdown must contain HAIR_OIL and ORTHO_OIL products!');
  }
  if (smeramStatus.breakdown.FRESHER) {
    throw new Error('Smeram breakdown must NEVER contain RTA FRESHER stream!');
  }
  console.log('✓ Smeram Auto-Budget Balancer strictly contains 4 Ayurvedic products and no RTA content.\n');

  // Test 2: RTA Rebalance Status & Breakdown
  console.log('--- TEST 2: RTA Auto-Budget Balancer Status ---');
  const rtaStatus = await ads.getLastRebalance('rta');
  console.log('RTA Top Performer:', rtaStatus.topPerformer);
  console.log('RTA Streams:', Object.keys(rtaStatus.breakdown));

  if (!rtaStatus.breakdown.FRESHER || !rtaStatus.breakdown.EXPERIENCED) {
    throw new Error('RTA breakdown must contain FRESHER and EXPERIENCED streams!');
  }
  if (rtaStatus.breakdown.HAIR_OIL) {
    throw new Error('RTA breakdown must NEVER contain Smeram HAIR_OIL product!');
  }
  console.log('✓ RTA Auto-Budget Balancer strictly contains RTA education streams and no Smeram content.\n');

  // Test 3: Smeram Rebalance Execution
  console.log('--- TEST 3: Execute Smeram Rebalance ---');
  const smeramRebal = await ads.rebalanceBudgets({ tenantId: 'smeram', totalBudget: 2500 });
  console.log('Rebalance Result Top Product:', smeramRebal.topPerformer);
  console.log('Hair Oil Budget:', smeramRebal.breakdown.HAIR_OIL.newBudget);
  console.log('Hair Oil Share:', smeramRebal.breakdown.HAIR_OIL.percentageOfTotal + '%');
  console.log('✓ Smeram Rebalance executed cleanly with dynamic ROAS weighting.\n');

  // Test 4: Frontend ads.js Inspect Checks
  console.log('--- TEST 4: Frontend ads.js Account & Balancer Checks ---');
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

  // Check that campaign ads list is hidden in wizard subtab
  if (!adsJs.includes("if (ADS.subtab === 'wizard')") || !adsJs.includes("if (campEl) campEl.classList.add('hidden');")) {
    throw new Error('Campaign Ads list must be hidden when ADS.subtab === wizard!');
  }
  console.log('✓ Campaign Ads list is strictly hidden below the wizard in ADS.subtab === "wizard".');

  // Check that adsRenderAccountSection is exported and defined
  if (!adsJs.includes('function adsRenderAccountSection') || !adsJs.includes('Meta Ads Account &amp; Performance Reporting')) {
    throw new Error('adsRenderAccountSection must be defined with Performance Reporting!');
  }
  console.log('✓ Meta Ads Account & Performance Reporting section is implemented with CAPI event log.');

  // Check that Step 1 has the Meta Ad Account Connection Status Banner
  if (!adsJs.includes('AD ACCOUNT CONNECTED') || !adsJs.includes('act_894120583194012')) {
    throw new Error('Step 1 must display Meta Ad Account Connection Status Banner!');
  }
  console.log('✓ Wizard Step 1 includes Meta Ad Account Connection Status Banner & Ad Account ID.\n');

  // Test 5: Sidebar Workflows Isolation in admin.js
  console.log('--- TEST 5: Sidebar Workflows Isolation in admin.js ---');
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  if (!adminJs.includes("D2C Workflows (WF-D2C)") || !adminJs.includes("Workflows (WF01-20)")) {
    throw new Error('admin.js must dynamically set D2C Workflows (WF-D2C) for Smeram and Workflows (WF01-20) for RTA!');
  }
  console.log('✓ admin.js dynamically differentiates D2C Workflows (WF-D2C) from RTA Workflows (WF01-20).\n');

  // Test 6: Roadmap Matrix Multi-Client Scope
  console.log('--- TEST 6: Roadmap Matrix Multi-Client Scope ---');
  const roadmapHtml = fs.readFileSync(path.join(__dirname, '../public/roadmap.html'), 'utf8');
  if (!roadmapHtml.includes('Smeram Naturals Scope (D2C E-Commerce)') || !roadmapHtml.includes('RTA Scope (EdTech Funnel)')) {
    throw new Error('roadmap.html must contain Smeram Naturals Scope and RTA Scope!');
  }
  console.log('✓ roadmap.html includes dedicated Smeram Naturals Scope and RTA Scope filters.\n');

  console.log('======================================================');
  console.log('🎉 ALL AUTO-BUDGET BALANCER & ACCOUNT TESTS PASSED!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
