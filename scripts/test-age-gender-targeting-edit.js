const assert = require('assert');
const fs = require('fs');
const path = require('path');
const smeramCampaigns = require('../lib/smeram-campaigns');

async function testAgeGenderTargeting() {
  console.log('--- Testing Age Bracket & Gender Focus Editable Controls ---');

  // 1. Verify public/ads.js has interactive editable inputs for targeting
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

  assert(adsJs.includes('id="edit-ad-locations"'), 'FAIL: ads.js must have editable #edit-ad-locations input');
  assert(adsJs.includes('id="edit-ad-age-min"'), 'FAIL: ads.js must have editable #edit-ad-age-min input');
  assert(adsJs.includes('id="edit-ad-age-max"'), 'FAIL: ads.js must have editable #edit-ad-age-max input');
  assert(adsJs.includes('id="edit-ad-gender"'), 'FAIL: ads.js must have editable #edit-ad-gender select');
  assert(adsJs.includes('setSmeramAgePreset'), 'FAIL: ads.js must have setSmeramAgePreset function');

  // Check that readonly is not present on these inputs
  assert(!adsJs.includes('<input type="text" readonly value="18 – 65+ Years"'), 'FAIL: readonly Age Bracket input still present');
  assert(!adsJs.includes('<input type="text" readonly value="All (Men &amp; Women)"'), 'FAIL: readonly Gender Focus input still present');

  console.log('✓ UI check passed: Targeting inputs in Step 2 are interactive and non-readonly');

  // 2. Verify backend persistence of targeting parameters
  const updateRes = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    locations: 'South India (TN, KL, KA)',
    ageMin: 22,
    ageMax: 45,
    gender: 'Women'
  });

  assert.strictEqual(updateRes.success, true, 'FAIL: update must succeed');
  assert.strictEqual(updateRes.campaign.locations, 'South India (TN, KL, KA)', 'FAIL: locations not persisted');
  assert.strictEqual(updateRes.campaign.ageMin, 22, 'FAIL: ageMin not persisted');
  assert.strictEqual(updateRes.campaign.ageMax, 45, 'FAIL: ageMax not persisted');
  assert.strictEqual(updateRes.campaign.gender, 'Women', 'FAIL: gender not persisted');

  console.log('✓ Backend check passed: createOrUpdateCampaign successfully persisted locations, ageMin, ageMax, gender');

  // 3. Verify brand new campaign creation with targeting
  const newCampRes = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_test_target_camp',
    campaignName: 'Targeting Test Ad',
    locations: 'Metros (Mumbai, Delhi, Bangalore)',
    ageMin: 25,
    ageMax: 55,
    gender: 'All',
    campaignStatus: 'Draft'
  });

  assert.strictEqual(newCampRes.success, true);
  assert.strictEqual(newCampRes.campaign.locations, 'Metros (Mumbai, Delhi, Bangalore)');
  assert.strictEqual(newCampRes.campaign.ageMin, 25);
  assert.strictEqual(newCampRes.campaign.ageMax, 55);
  assert.strictEqual(newCampRes.campaign.gender, 'All');

  // Clean up test campaign
  await smeramCampaigns.deleteCampaign('smeram_test_target_camp');

  console.log('✓ New campaign targeting test passed');
  console.log('ALL TESTS PASSED!');
}

testAgeGenderTargeting().catch(err => {
  console.error(err);
  process.exit(1);
});
