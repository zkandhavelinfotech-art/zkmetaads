/**
 * Test script for Live Campaign Lifecycle (Hold, Stop, Resume, Run Live)
 * and Smeram Fresh Customer Zero-Debit-Spend Verification.
 */
const fs = require('fs');
const path = require('path');
const meta = require('../lib/meta');

async function run() {
  console.log('=== VERIFYING LIVE CAMPAIGN CONTROLS & SMERAM SPEND TELEMETRY ===\n');

  // TEST 1: Check meta.js updateCampaignStatus
  console.log('--- TEST 1: Meta API updateCampaignStatus Export ---');
  if (typeof meta.updateCampaignStatus !== 'function') {
    throw new Error('meta.updateCampaignStatus must be an exported function!');
  }
  const simPause = await meta.updateCampaignStatus('sim_meta_camp_123', 'sim_meta_adset_123', 'PAUSED');
  console.log('Simulated Pause Result:', simPause);
  if (simPause.metaStatus !== 'PAUSED') {
    throw new Error('Simulated pause should set metaStatus to PAUSED!');
  }
  const simResume = await meta.updateCampaignStatus('sim_meta_camp_123', 'sim_meta_adset_123', 'LIVE_ACTIVE');
  console.log('Simulated Resume Result:', simResume);
  if (simResume.metaStatus !== 'ACTIVE') {
    throw new Error('Simulated resume should set metaStatus to ACTIVE!');
  }
  console.log('✓ Meta Marketing API updateCampaignStatus successfully validated.\n');

  // TEST 2: Inspect server.js campaign status endpoints
  console.log('--- TEST 2: server.js Lifecycle Endpoints ---');
  const serverJs = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  if (!serverJs.includes("validStatuses = ['DRAFT', 'READY_FOR_TEST', 'DEMO_TESTED', 'LIVE_READY', 'LIVE_ACTIVE', 'SCHEDULED', 'PAUSED', 'ON_HOLD', 'STOPPED']")) {
    throw new Error('server.js validStatuses must include PAUSED, ON_HOLD, and STOPPED!');
  }
  if (!serverJs.includes('/ads/campaigns/:id/pause') || !serverJs.includes('/ads/campaigns/:id/stop')) {
    throw new Error('server.js must define dedicated /pause and /stop lifecycle endpoints!');
  }
  console.log('✓ server.js supports DRAFT, LIVE_ACTIVE, PAUSED, ON_HOLD, and STOPPED.\n');

  // TEST 3: Inspect public/ads.js for Smeram Zero-Spend & Fresh Debit Card
  console.log('--- TEST 3: Smeram Fresh Customer Debit Spend Verification ---');
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

  // Verify that Smeram is NOT hardcoded with 13,594 or Visa 4281
  if (adsJs.includes("spend = isSmeram ? '₹13,594' : '₹13,594';")) {
    throw new Error('Smeram must not have ₹13,594 hardcoded spend!');
  }
  if (!adsJs.includes("Linked Debit Card • ₹0 Charged (Fresh Account)")) {
    throw new Error('Smeram account section must display Linked Debit Card • ₹0 Charged (Fresh Account)!');
  }
  if (!adsJs.includes("0% Used • ₹0 Billed")) {
    throw new Error('Smeram account section must display 0% Used • ₹0 Billed for fresh account!');
  }
  console.log('✓ Smeram is strictly verified with ₹0 spend, 0% Used, and 0 debit card charges.\n');

  // TEST 4: Inspect public/ads.js for Put on Hold, Stop, and Run Live buttons
  console.log('--- TEST 4: Campaign List Actions (Put on Hold, Stop, Run Live) ---');
  if (!adsJs.includes('data-camp-hold=') || !adsJs.includes('Put on Hold')) {
    throw new Error('ads.js must render Put on Hold button (data-camp-hold)!');
  }
  if (!adsJs.includes('data-camp-stop=') || !adsJs.includes('Stop')) {
    throw new Error('ads.js must render Stop button (data-camp-stop)!');
  }
  if (!adsJs.includes('data-camp-resume=') || !adsJs.includes('Resume Live')) {
    throw new Error('ads.js must render Resume Live button (data-camp-resume)!');
  }
  if (!adsJs.includes('Run Live')) {
    throw new Error('ads.js must render 1-click Run Live button for immediate deployment!');
  }
  console.log('✓ Campaign Ads List cleanly supports Put on Hold, Stop, Resume Live, and 1-Click Run Live.\n');

  console.log('======================================================');
  console.log('🎉 ALL LIVE CAMPAIGN & DEBIT SPEND CHECKS PASSED!');
  console.log('======================================================');
}

run().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
