const assert = require('assert');
const fs = require('fs');
const path = require('path');
const smeramCampaigns = require('../lib/smeram-campaigns');

async function testDetailedInterestTargeting() {
  console.log('--- Testing Detailed Interest Targeting Controls ---');

  // 1. Verify public/ads.js has interactive Detailed Targeting controls
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

  assert(adsJs.includes('id="edit-ad-interests"'), 'FAIL: ads.js must have editable #edit-ad-interests textarea');
  assert(adsJs.includes('id="edit-ad-behaviors"'), 'FAIL: ads.js must have #edit-ad-behaviors input');
  assert(adsJs.includes('id="edit-ad-audience-expansion"'), 'FAIL: ads.js must have #edit-ad-audience-expansion checkbox');
  assert(adsJs.includes('addSmeramInterestChip'), 'FAIL: ads.js must have addSmeramInterestChip function');
  assert(adsJs.includes('Detailed Targeting (Interests &amp; Behaviors)'), 'FAIL: Step 2 header for Detailed Targeting missing');

  console.log('✓ UI check passed: Detailed Interest Targeting card and chips are fully implemented in Step 2');

  // 2. Verify backend persistence of interests and behaviors
  const updateRes = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    interests: 'Hair care, Ayurveda, Hair loss prevention, Organic cosmetics',
    behaviors: 'Engaged Shoppers, Online Payment Users',
    audienceExpansion: true
  });

  assert.strictEqual(updateRes.success, true);
  assert.strictEqual(updateRes.campaign.interests, 'Hair care, Ayurveda, Hair loss prevention, Organic cosmetics');
  assert.strictEqual(updateRes.campaign.behaviors, 'Engaged Shoppers, Online Payment Users');
  assert.strictEqual(updateRes.campaign.audienceExpansion, true);

  // Update with different product interests (e.g. Virali Thailam)
  const updateVirali = await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    interests: 'Joint pain relief, Ayurvedic medicine, Arthritis, Physical therapy',
    behaviors: 'Health & Wellness Shoppers',
    audienceExpansion: false
  });

  assert.strictEqual(updateVirali.campaign.interests, 'Joint pain relief, Ayurvedic medicine, Arthritis, Physical therapy');
  assert.strictEqual(updateVirali.campaign.behaviors, 'Health & Wellness Shoppers');
  assert.strictEqual(updateVirali.campaign.audienceExpansion, false);

  // Reset back to Hair Oil defaults
  await smeramCampaigns.createOrUpdateCampaign({
    id: 'smeram_camp_01',
    interests: 'Hair care, Ayurveda, Hair loss prevention, Organic products, Herbalism, Online shopping',
    behaviors: 'Engaged Shoppers, Online Payment Users',
    audienceExpansion: true
  });

  console.log('✓ Backend check passed: createOrUpdateCampaign successfully persisted detailed targeting attributes');
  console.log('ALL DETAILED INTEREST TARGETING TESTS PASSED!');
}

testDetailedInterestTargeting().catch(err => {
  console.error(err);
  process.exit(1);
});
