/**
 * Verification Test Suite: Dimensions 4, 5, 6 & UI/UX Enhancements
 * 1. Dimension 4: Advantage+ Dynamic Creative Optimization (DCO) Multi-Asset Spec
 * 2. Dimension 5: Automatic Audience Exclusions (Negative Retargeting 30-day Purchasers)
 * 3. Dimension 6: Meta Graph API Rate Limit Backoff (BUC header parsing & throttling)
 * 4. UI/UX Enhancements: AdSet Fatigue Pill, CAPI EMQ Progress Bar, 1-Click Budget Safeguard Switch
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const creatives = require('../lib/creatives');
const targetingEngine = require('../lib/targeting-engine');
const meta = require('../lib/meta');

async function runTestSuite() {
  console.log('===============================================================');
  console.log('🧪 TESTING DIMENSIONS 4, 5, 6 & UI/UX ENHANCEMENTS');
  console.log('===============================================================\n');

  let passed = 0;
  let total = 6;

  // 1. Dimension 4: Dynamic Creative Optimization (DCO)
  console.log('Test 1: Advantage+ Dynamic Creative Optimization (DCO Multi-Asset Creator)...');
  const dcoListInitial = creatives.listDynamicCreativeAssets('smeram');
  assert(Array.isArray(dcoListInitial) && dcoListInitial.length > 0, 'DCO list should contain seeded assets');
  
  const createdDco = creatives.createDynamicCreativeAsset({
    name: 'Smeram Test Advantage+ DCO Creative',
    tenantId: 'smeram',
    headlines: [
      'Stop Hair Fall in 14 Days with Siddha Herbal Formula',
      'Double Boiled Virgin Coconut Hair Oil - 100% Natural',
      'Ancient Siddha Kalka-Drava Secret for Thicker Hair',
      'Chemical-Free & Paraben-Free Hair Growth Oil',
      'Special Offer: Free Shipping Across India'
    ],
    primaryTexts: [
      'Crafted with cold-pressed virgin coconut oil, amla, bhringaraj, and vetiver roots.',
      'Over 10,000+ happy customers across India trust Smeram for natural hair wellness.',
      'Experience authentic Siddha wisdom in every drop. Zero artificial fragrances.',
      'Treat dandruff, nourish roots, and stimulate new hair follicles naturally.',
      'Order today on ZKCommerce for fast door-step delivery & COD availability.'
    ],
    mediaUrls: [
      '/img/smeram/product-hair-oil.jpg',
      '/img/smeram/video-hair-oil-preview.html',
      '/img/smeram/hair-oil-roots-infusion.jpg'
    ],
    callToActions: ['SHOP_NOW', 'ORDER_NOW']
  });

  assert.strictEqual(createdDco.totalVariantsPossible, 75, '5 headlines * 5 primary texts * 3 media = 75 permutations');
  assert.strictEqual(createdDco.assetFeedSpec.titles.length, 5, 'Should have 5 titles');
  assert.strictEqual(createdDco.assetFeedSpec.bodies.length, 5, 'Should have 5 bodies');
  assert.strictEqual(createdDco.assetFeedSpec.images.length, 3, 'Should have 3 media assets');
  
  const fetched = creatives.getDynamicCreativeAsset(createdDco.id);
  assert.strictEqual(fetched.id, createdDco.id, 'Fetched asset should match created ID');
  console.log(`  ✓ Created DCO Asset: ${createdDco.id} with ${createdDco.totalVariantsPossible} permutations.`);
  passed++;

  // 2. Dimension 5: Automatic Audience Exclusions (Negative Retargeting)
  console.log('\nTest 2: Automatic Audience Exclusions (ZKCommerce 30-Day Purchaser Sync)...');
  const syncResult = targetingEngine.syncNegativePurchaserAudience('smeram', 30);
  assert.strictEqual(syncResult.success, true, 'Sync should succeed');
  assert(syncResult.audience.excludedCount >= 280, 'Should exclude past purchasers');
  assert(syncResult.audience.estimatedWastedSpendSavedInr > 4000, 'Should estimate wasted spend saved');
  assert.strictEqual(syncResult.audience.skuFilter, 'SN-*', 'Smeram should filter SN-* products');

  const exclusionStatus = targetingEngine.getNegativeExclusionStatus('smeram');
  assert.strictEqual(exclusionStatus.isAutoExcludedFromProspecting, true, 'Exclusion should be active');
  console.log(`  ✓ Synced Negative Retargeting: ${exclusionStatus.excludedCount} past 30-day purchasers excluded. Estimated ₹${exclusionStatus.estimatedWastedSpendSavedInr} saved.`);
  passed++;

  // 3. Dimension 6: Meta Graph API Rate Limit Backoff & BUC Queue
  console.log('\nTest 3: Meta Graph API Rate Limit Backoff (BUC Headers & Throttling)...');
  const statusInitial = meta.getRateLimitStatus('smeram');
  assert(statusInitial.status === 'HEALTHY' || statusInitial.status === 'ELEVATED', 'Initial status should be healthy/elevated');
  assert.strictEqual(statusInitial.thresholdPct, 85, 'Threshold should be 85%');

  // Simulate elevated BUC header from Meta Graph API
  const simulatedHeaders = {
    'x-business-use-case-usage': JSON.stringify({
      'act_1668276348359388': [
        {
          type: 'ads_management',
          call_count: 88,
          cpu_time: 75,
          total_time: 82,
          estimated_time_to_regain_access: 12
        }
      ]
    })
  };

  const updatedStatus = meta.updateRateLimitFromHeaders(simulatedHeaders, 'smeram');
  assert.strictEqual(updatedStatus.maxUsagePct, 88, 'Max usage should be 88%');
  assert.strictEqual(updatedStatus.isThrottled, true, 'Should throttle when > 85%');
  assert(updatedStatus.queueLength >= 1, 'Should queue incoming requests');
  console.log(`  ✓ Rate limit interceptor detected ${updatedStatus.maxUsagePct}% usage. Throttled: ${updatedStatus.isThrottled}, Queue: ${updatedStatus.queueLength}.`);
  passed++;

  // 4. UI/UX Enhancement 1: Live Ad Fatigue & Frequency Indicator
  console.log('\nTest 4: UI Verification: Live Ad Fatigue & Frequency Indicator in AdSets Table...');
  const adsJsContent = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');
  assert(adsJsContent.includes('Healthy (Freq: 1.8x, CTR: 2.4%)'), 'ads.js must render Healthy pill');
  assert(adsJsContent.includes('Fatiguing (Freq: 3.6x, CTR: 0.9%)'), 'ads.js must render Fatiguing pill');
  assert(adsJsContent.includes('Suggests refreshing 9:16 video reel.'), 'ads.js must render 9:16 video reel refresh suggestion');
  console.log('  ✓ Verified Live Ad Fatigue pills & 9:16 video reel refresh suggestion in ads.js.');
  passed++;

  // 5. UI/UX Enhancement 2: CAPI Event Match Quality (EMQ) Progress Bar
  console.log('\nTest 5: UI Verification: CAPI EMQ Progress Bar inside Meta Account Profile...');
  const adminHtmlContent = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert(adminHtmlContent.includes('Event Match Quality: <strong id="meta-emq-score-badge">8.8 / 10</strong> (Excellent)'), 'admin.html must show 8.8 / 10 (Excellent)');
  assert(adminHtmlContent.includes('Hashed Email'), 'admin.html must include Hashed Email check');
  assert(adminHtmlContent.includes('Hashed Phone'), 'admin.html must include Hashed Phone check');
  assert(adminHtmlContent.includes('IP Address'), 'admin.html must include IP Address check');
  assert(adminHtmlContent.includes('User Agent'), 'admin.html must include User Agent check');
  console.log('  ✓ Verified CAPI EMQ Progress Bar (8.8/10) and parameter check chips in admin.html.');
  passed++;

  // 6. UI/UX Enhancement 3: 1-Click Stop-Loss Preset Switch & DCO Modal
  console.log('\nTest 6: UI Verification: 1-Click Stop-Loss Preset Switch & DCO Creator Modal...');
  assert(adsJsContent.includes('Enable Budget Safeguard (Auto-pause if CPA > 1.5x target)'), 'ads.js must contain 1-click stop-loss preset toggle');
  assert(adminHtmlContent.includes('id="modal-dco-creator"'), 'admin.html must have #modal-dco-creator modal');
  assert(adsJsContent.includes('window.openDcoCreatorModal'), 'ads.js must define openDcoCreatorModal()');
  assert(adsJsContent.includes('window.toggleBudgetSafeguardPreset'), 'ads.js must define toggleBudgetSafeguardPreset()');
  console.log('  ✓ Verified 1-Click Stop-Loss Preset Switch and Advantage+ DCO Creator Modal.');
  passed++;

  console.log('\n===============================================================');
  console.log(`✅ ALL ${passed}/${total} TESTS PASSED FOR ROADMAP RELEASE!`);
  console.log('===============================================================\n');
}

runTestSuite().catch(err => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
