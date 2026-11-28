const assert = require('assert');
const fs = require('fs');
const path = require('path');
const smeramCampaigns = require('../lib/smeram-campaigns');

async function testCampaignDurationEdit() {
  console.log('--- Testing Campaign Duration Editable Field ---');

  // 1. Verify public/ads.js has interactive editable select for duration
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

  assert(adsJs.includes('id="edit-ad-duration"'), 'FAIL: ads.js must have editable #edit-ad-duration select');
  assert(adsJs.includes('setSmeramDurationPreset'), 'FAIL: ads.js must have setSmeramDurationPreset function');
  assert(!adsJs.includes('readonly value="Continuous / 14 Days (Auto-Optimized)"'), 'FAIL: static readonly duration field still present');
  assert(adsJs.includes('1 Day (Daily Test / Quick Run)'), 'FAIL: 1 Day option missing in duration select');

  console.log('✓ UI check passed: Campaign Duration is editable with 1 Day default');

  // 2. Verify backend persistence of duration
  const updateRes = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    durationDays: 1,
    duration: '1 Day'
  });

  assert.strictEqual(updateRes.success, true);
  assert.strictEqual(updateRes.campaign.durationDays, 1);
  assert.strictEqual(updateRes.campaign.duration, '1 Day');

  // Change to 3 days
  const update3Days = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    durationDays: 3,
    duration: '3 Days'
  });
  assert.strictEqual(update3Days.campaign.durationDays, 3);
  assert.strictEqual(update3Days.campaign.duration, '3 Days');

  // Reset back to 1 day
  const reset1Day = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    durationDays: 1,
    duration: '1 Day'
  });
  assert.strictEqual(reset1Day.campaign.durationDays, 1);
  assert.strictEqual(reset1Day.campaign.duration, '1 Day');

  console.log('✓ Backend check passed: createOrUpdateCampaign successfully persisted durationDays and duration');
  console.log('ALL DURATION TESTS PASSED!');
}

testCampaignDurationEdit().catch(err => {
  console.error(err);
  process.exit(1);
});
