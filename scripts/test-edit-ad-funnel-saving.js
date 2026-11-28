const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('🧪 Testing "Edit Campaign Ad & Funnel" Save Functionality...\n');

// 1. Verify openSmeramEditAdModal is declared exactly once in public/ads.js
const adsCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'ads.js'), 'utf8');
const modalMatches = adsCode.match(/window\.openSmeramEditAdModal\s*=\s*async\s*function/g);
assert.strictEqual(modalMatches.length, 1, 'FAIL: openSmeramEditAdModal must be defined exactly once');
console.log('✅ PASS: openSmeramEditAdModal is cleanly defined exactly once (duplicate removed)');

// 2. Verify all 3 Save buttons exist in modal footer
assert(adsCode.includes('Save as Draft'), 'FAIL: modal must have "Save as Draft"');
assert(adsCode.includes('Save Changes'), 'FAIL: modal must have "Save Changes"');
assert(adsCode.includes('Save &amp; Run Ad on Meta'), 'FAIL: modal must have "Save & Run Ad on Meta"');
console.log('✅ PASS: Modal footer contains Save as Draft, Save Changes, and Save & Run Ad on Meta');

// 3. Verify saveComprehensiveSmeramAd saves mediaUrl, videoUrl, posterUrl
assert(adsCode.includes('mediaUrl: activeMedia'), 'FAIL: saveComprehensiveSmeramAd must include mediaUrl');
assert(adsCode.includes('videoUrl: isVideo ? activeMedia : \'\''), 'FAIL: saveComprehensiveSmeramAd must include videoUrl');
assert(adsCode.includes('posterUrl: activeMedia'), 'FAIL: saveComprehensiveSmeramAd must include posterUrl');
console.log('✅ PASS: saveComprehensiveSmeramAd preserves all media, video, and creative URLs');

// 4. Test backend campaign persistence with media
const smeramCampaigns = require('../lib/smeram-campaigns');

(async () => {
  console.log('\n--- Testing Backend Update with Media & Funnel Attributes ---');
  
  // Create / Update campaign with video and workflow
  const updateResult = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    headline: 'Smeram Hair Oil - Sneha Kalka Drava Formulation (Updated)',
    budget: 999.99,
    mediaUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
    posterUrl: '/img/smeram/product-hair-oil.jpg',
    workflow: 'WF03',
    template: 'smeram_website_visit_thank_you',
    campaignStatus: 'Ready to Run'
  });

  assert(updateResult.success, 'FAIL: update must succeed');
  assert.strictEqual(updateResult.campaign.id, 'smeram_camp_01');
  assert.strictEqual(updateResult.campaign.headline, 'Smeram Hair Oil - Sneha Kalka Drava Formulation (Updated)');
  assert.strictEqual(updateResult.campaign.videoUrl, '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4');
  assert.strictEqual(updateResult.campaign.workflow, 'WF03');
  assert.strictEqual(updateResult.campaign.campaignStatus, 'Ready to Run');
  console.log('✅ PASS: Backend properly updated and persisted campaign attributes including media and workflow');

  // Verify listCampaigns returns the updated campaign
  const res = await smeramCampaigns.listCampaigns();
  const campList = res.campaigns || res;
  const found = campList.find(c => c.id === 'smeram_camp_01');
  assert(found, 'FAIL: smeram_camp_01 must be in campaigns list');
  assert.strictEqual(found.headline, 'Smeram Hair Oil - Sneha Kalka Drava Formulation (Updated)');
  assert.strictEqual(found.videoUrl, '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4');
  console.log('✅ PASS: listCampaigns verified updated campaign data in persistent store');

  console.log('\n🎉 ALL EDIT CAMPAIGN AD & FUNNEL SAVE TESTS PASSED WITH 100% SUCCESS!');
})().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
