const smeramCampaigns = require('../lib/smeram-campaigns');
const assert = require('assert');
const fs = require('fs');

async function testEditAndDraftAds() {
  console.log('🚀 Running Edit Ads & Draft Ads Verification Suite...\n');

  // Test 1: Create a New Draft Ad
  console.log('--- Test 1: Create New Draft Ad ---');
  const draftPayload = {
    campaignName: 'Smeram Hair Oil - Festive Promo Draft',
    product: 'Hair Oil – AI-generated promotional video',
    productKey: 'HAIR_OIL_AI_VIDEO',
    budget: 999.99,
    campaignStatus: 'Draft',
    headline: 'Diwali Glow Herbal Hair Care',
    primaryText: 'Special seasonal Ayurvedic hair oil offer with free delivery across India.',
    adDestination: 'https://smeram-naturals.in/product/hair-oil',
    ctaRecommended: 'Shop Now'
  };

  const createRes = await smeramCampaigns.createOrUpdateCampaign(draftPayload);
  assert(createRes.success, 'Draft creation must succeed');
  assert.strictEqual(createRes.campaign.campaignStatus, 'Draft');
  assert.strictEqual(createRes.campaign.campaignName, 'Smeram Hair Oil - Festive Promo Draft');
  const draftId = createRes.campaign.id;
  console.log(`✓ Created Draft Ad ID: ${draftId}`);
  console.log(`  Name: ${createRes.campaign.campaignName}`);
  console.log(`  Status: ${createRes.campaign.campaignStatus}\n`);

  // Test 2: Edit the Draft Ad
  console.log('--- Test 2: Edit Existing Ad ---');
  const editPayload = {
    id: draftId,
    campaignName: 'Smeram Hair Oil - Festive Mega Sale Draft (Updated)',
    budget: 1200,
    headline: 'Ayurvedic Hair Growth Mega Sale'
  };

  const updateRes = await smeramCampaigns.createOrUpdateCampaign(editPayload);
  assert(updateRes.success, 'Update must succeed');
  assert.strictEqual(updateRes.campaign.campaignName, 'Smeram Hair Oil - Festive Mega Sale Draft (Updated)');
  assert.strictEqual(updateRes.campaign.budget, 1200);
  console.log(`✓ Updated Ad Name: ${updateRes.campaign.campaignName}`);
  console.log(`  Updated Budget: ₹${updateRes.campaign.budget}\n`);

  // Test 3: Verify Status Filtering
  console.log('--- Test 3: Status Filtering (Draft vs Active) ---');
  const listRes = await smeramCampaigns.listCampaigns();
  const drafts = listRes.campaigns.filter(c => c.campaignStatus === 'Draft' || c.campaignStatus === 'Ready to Run');
  const actives = listRes.campaigns.filter(c => c.campaignStatus === 'Active');
  console.log(`Total Campaigns: ${listRes.campaigns.length}`);
  console.log(`Draft Campaigns: ${drafts.length}`);
  console.log(`Active Campaigns: ${actives.length}`);
  assert(drafts.length >= 1, 'Should have at least 1 draft campaign');
  console.log('✓ Status filtering verified.\n');

  // Test 4: Delete the Test Draft Ad
  console.log('--- Test 4: Delete Draft Ad ---');
  const delRes = await smeramCampaigns.deleteCampaign(draftId);
  assert(delRes.success, 'Delete must succeed');
  const afterList = await smeramCampaigns.listCampaigns();
  const deletedItem = afterList.campaigns.find(c => c.id === draftId);
  assert(!deletedItem, 'Draft ad should be removed');
  console.log(`✓ Draft Ad "${draftId}" cleanly deleted.\n`);

  // Test 5: Verify UI contains Edit Ad modal and Draft filter buttons
  console.log('--- Test 5: UI Code Verification ---');
  const adsJs = fs.readFileSync('public/ads.js', 'utf8');
  assert(adsJs.includes('openSmeramEditAdModal'), 'ads.js must contain openSmeramEditAdModal');
  assert(adsJs.includes('setSmeramCampFilter'), 'ads.js must contain setSmeramCampFilter');
  assert(adsJs.includes('Draft Ads'), 'ads.js must render Draft Ads tab');
  assert(adsJs.includes('Save as Draft'), 'ads.js must have Save as Draft button');
  console.log('✓ UI verified: openSmeramEditAdModal, Draft Ads filter tab, and Save as Draft present.');

  console.log('\n✨ ALL EDIT ADS & DRAFT ADS TESTS PASSED WITH 100% SUCCESS!');
}

testEditAndDraftAds().catch(err => {
  console.error('Test Failed:', err);
  process.exit(1);
});
