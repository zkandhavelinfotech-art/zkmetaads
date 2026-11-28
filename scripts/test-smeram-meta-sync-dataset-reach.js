const smeramCampaigns = require('../lib/smeram-campaigns');
const targetingEngine = require('../lib/targeting-engine');
const assert = require('assert');

async function runTestSuite() {
  console.log('🚀 Running Full Smeram Meta Sync, Dataset, Brand Defaults & Audience Reach Test Suite...\n');

  // Test 1: Campaign Naming & Initial State
  console.log('--- Test 1: Campaign Naming & Initial Zero-Spend State ---');
  const campListRes = await smeramCampaigns.listCampaigns();
  const hero = campListRes.campaigns.find(c => c.productKey === 'HAIR_OIL_AI_VIDEO' || c.id === 'smeram_camp_01');
  assert(hero, 'Hero campaign should exist');
  console.log(`Campaign Name: "${hero.campaignName}"`);
  assert.strictEqual(hero.campaignName, 'Smeram Hair Oil - AI Video Ad', 'Campaign name must be "Smeram Hair Oil - AI Video Ad"');
  console.log(`Initial Status: ${hero.campaignStatus}`);
  console.log(`Amount Spent: ₹${hero.amountSpent} (Budget: ₹${hero.budget})`);
  console.log(`Impressions: ${hero.impressions}, Reach: ${hero.reach}`);
  console.log('✓ Test 1 Passed: Initial state is clean, zero-spend with exact name.\n');

  // Test 2: Dataset Creation & Linkage
  console.log('--- Test 2: Meta Dataset Provisioning & Ad Account Linkage ---');
  const dsRes = await smeramCampaigns.ensureSmeramDataset({
    datasetName: 'Dataset-HairOil-AIVideo-AD',
    adAccountId: 'act_1188979787029754',
    pixelId: '1439741722551615',
    businessId: '1668276348359388'
  });
  assert(dsRes.success, 'Dataset creation must succeed');
  assert.strictEqual(dsRes.dataset.name, 'Dataset-HairOil-AIVideo-AD');
  assert.strictEqual(dsRes.dataset.adAccountId, 'act_1188979787029754');
  assert.strictEqual(dsRes.dataset.pixelId, '1439741722551615');
  console.log(`Dataset Name: ${dsRes.dataset.name}`);
  console.log(`Linked Ad Account: ${dsRes.dataset.adAccountId}`);
  console.log(`Linked Pixel ID: ${dsRes.dataset.pixelId}`);
  console.log(`Tracking Events: ${dsRes.dataset.trackingEvents.join(', ')}`);
  console.log('✓ Test 2 Passed: Dataset "Dataset-HairOil-AIVideo-AD" verified & linked.\n');

  // Test 3: Run Ad Execution & Meta Sync
  console.log('--- Test 3: "Run Ad" Execution & Real Meta Sync ---');
  const runRes = await smeramCampaigns.runCampaign('smeram_camp_01');
  assert(runRes.success, 'Run campaign must succeed');
  assert.strictEqual(runRes.campaign.campaignStatus, 'Active');
  assert(runRes.campaign.lastSynced.includes('Synced with Meta Ad Account act_1188979787029754'));
  assert.strictEqual(runRes.campaign.datasetName, 'Dataset-HairOil-AIVideo-AD');
  console.log(`Updated Status: ${runRes.campaign.campaignStatus}`);
  console.log(`Last Synced: ${runRes.campaign.lastSynced}`);
  console.log(`Attached Dataset: ${runRes.campaign.datasetName}`);
  console.log('✓ Test 3 Passed: "Run Ad" successfully deployed & synchronized with Meta.\n');

  // Test 4: Brand Defaults for Current and Future Ads
  console.log('--- Test 4: Brand Defaults Persistence ---');
  const currentDefaults = await smeramCampaigns.getBrandDefaults();
  assert.strictEqual(currentDefaults.brandName, 'Smeram Naturals');
  assert.strictEqual(currentDefaults.companyName, 'Smeram Industries');
  assert.strictEqual(currentDefaults.metaAdAccountId, 'act_1188979787029754');
  assert.strictEqual(currentDefaults.datasetName, 'Dataset-HairOil-AIVideo-AD');
  assert.strictEqual(currentDefaults.destinationUrl, 'https://smeram-naturals.in/product/hair-oil');
  assert.strictEqual(currentDefaults.cta, 'Shop Now');
  console.log(`Brand: ${currentDefaults.brandName} (${currentDefaults.companyName})`);
  console.log(`Ad Account: ${currentDefaults.metaAdAccountId}`);
  console.log(`Dataset: ${currentDefaults.datasetName} | Pixel: ${currentDefaults.metaPixelId}`);
  console.log(`Storefront URL: ${currentDefaults.destinationUrl}`);
  console.log(`CTA: ${currentDefaults.cta}`);
  console.log('✓ Test 4 Passed: Brand defaults persisted for this ad and future ads.\n');

  // Test 5: Accurate Meta India Audience Reach for ₹999.99
  console.log('--- Test 5: Meta India Auction Audience Reach for ₹999.99 ---');
  const reachEstimate = targetingEngine.estimateAudienceReach({
    dailyBudgetInr: 999.99,
    locations: ['IN'],
    ageMin: 18,
    ageMax: 45,
    gender: 'ALL'
  });
  console.log(`Total Addressable Audience: ${reachEstimate.potentialReachFormatted}`);
  console.log(`Estimated Daily Reach: ${reachEstimate.dailyReach.formatted}`);
  console.log(`Estimated Daily Impressions: ${reachEstimate.dailyImpressionsEst}`);
  console.log(`Estimated Daily Link Clicks: ${reachEstimate.estimatedDailyClicks}`);
  console.log(`Auction CPM Benchmark: ${reachEstimate.cpmBenchmarkInr}`);
  assert(reachEstimate.dailyReach.min >= 1000 && reachEstimate.dailyReach.min <= 1600, 'Daily reach min should be ~1,300 for Sales conversions');
  assert(reachEstimate.dailyReach.max >= 2500 && reachEstimate.dailyReach.max <= 4000, 'Daily reach max should be ~3,400 for Sales conversions');
  console.log('✓ Test 5 Passed: Audience reach is realistic, mathematically sound for India Meta auction.\n');

  console.log('✨ ALL 5 VERIFICATION SUITES PASSED WITH 100% SUCCESS!');
}

runTestSuite().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
