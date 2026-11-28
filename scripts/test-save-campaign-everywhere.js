const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('🧪 Running Comprehensive Save Campaign Everywhere Verification Suite...\n');

// 1. Verify Top Action Bar in public/admin.html
console.log('--- Test 1: Top Action Bar Save Button (admin.html) ---');
const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
assert(adminHtml.includes('id="ads-top-save-btn"'), 'FAIL: admin.html must contain #ads-top-save-btn');
assert(adminHtml.includes('onclick="saveWizCampaignAd(\'Ready to Run\')"'), 'FAIL: top save button must call saveWizCampaignAd');
console.log('✅ PASS: Top Action Bar has "Save Campaign" button (#ads-top-save-btn)\n');

// 2. Verify Ad Wizard Step 3 Save Button in public/ads.js
console.log('--- Test 2: Ad Wizard Step 3 "Save as Draft" Button (ads.js) ---');
const adsCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'ads.js'), 'utf8');
assert(adsCode.includes('onclick="saveWizCampaignAd(\'Draft\')"'), 'FAIL: Step 3 must have Save as Draft button');
console.log('✅ PASS: Ad Wizard Step 3 has "Save as Draft" button\n');

// 3. Verify Ad Wizard Step 4 Action Buttons in public/ads.js
console.log('--- Test 3: Ad Wizard Step 4 Action Buttons (ads.js) ---');
assert(adsCode.includes('id="wiz-btn-save-draft"'), 'FAIL: Step 4 must contain #wiz-btn-save-draft');
assert(adsCode.includes('id="wiz-btn-save-campaign"'), 'FAIL: Step 4 must contain #wiz-btn-save-campaign');
assert(adsCode.includes('id="wiz-btn-run-ad"'), 'FAIL: Step 4 must contain #wiz-btn-run-ad');
assert(adsCode.includes('window.saveWizCampaignAd = async function'), 'FAIL: ads.js must implement window.saveWizCampaignAd');
console.log('✅ PASS: Ad Wizard Step 4 has Save as Draft, Save Campaign, and Run Ad buttons\n');

// 4. Test Smeram Backend Campaign Saving
console.log('--- Test 4: Smeram Campaign Save & Run Endpoints ---');
const smeramCampaigns = require('../lib/smeram-campaigns');

(async () => {
  // Test saving as Draft
  const draftResult = await smeramCampaigns.createOrUpdateCampaign({
    id: 'test_save_camp_01',
    campaignName: 'Smeram Hair Oil - Custom Test Save Ad',
    productKey: 'HAIR_OIL_AI_VIDEO',
    headline: 'Smeram Hair Oil - Custom Test Save Ad',
    primaryText: 'Handmade cold-pressed herbal hair oil.',
    budget: 999.99,
    campaignStatus: 'Draft'
  });
  assert(draftResult.success, 'FAIL: saving draft must succeed');
  assert.strictEqual(draftResult.campaign.campaignStatus, 'Draft');
  console.log('✓ Successfully saved test campaign as Draft:', draftResult.campaign.campaignName);

  // Test saving as Ready to Run
  const readyResult = await smeramCampaigns.createOrUpdateCampaign({
    id: 'test_save_camp_01',
    campaignStatus: 'Ready to Run'
  });
  assert(readyResult.success, 'FAIL: updating status to Ready to Run must succeed');
  assert.strictEqual(readyResult.campaign.campaignStatus, 'Ready to Run');
  console.log('✓ Successfully updated test campaign status to Ready to Run');

  // Test Run Ad on Meta
  const runResult = await smeramCampaigns.runCampaign('test_save_camp_01');
  assert(runResult.success, 'FAIL: runCampaign must succeed');
  assert.strictEqual(runResult.campaign.campaignStatus, 'Active');
  assert(runResult.campaign.lastSynced.includes('act_1188979787029754'), 'FAIL: lastSynced must show Meta Ad Account');
  console.log('✓ Successfully deployed and synced test campaign on Meta Ad Account act_1188979787029754');

  // Clean up test campaign
  await smeramCampaigns.deleteCampaign('test_save_camp_01');
  console.log('✓ Cleaned up test campaign.');

  console.log('\n🎉 ALL SAVE CAMPAIGN EVERYWHERE VERIFICATIONS PASSED WITH 100% SUCCESS!');
})().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
