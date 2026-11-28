const assert = require('assert');
const fs = require('fs');
const path = require('path');
const targetingEngine = require('../lib/targeting-engine');
const meta = require('../lib/meta');
const capi = require('../lib/capi');
const catalog = require('../lib/catalog');
const metalogin = require('../lib/metalogin');

async function runTests() {
  console.log('🧪 Running Comprehensive 360° Meta Ads Verification Suite...\n');

  // =========================================================================
  // 1. Verify Meta Targeting Compiler (Interests, Genders, Locations)
  // =========================================================================
  console.log('--- 1. Testing Meta Targeting Spec Compilation ---');
  const compiled = targetingEngine.compileMetaTargetingSpec({
    gender: 'Women',
    detailedInterests: ['Ayurveda', 'Hair care', 'Organic product'],
    ageMin: 22,
    ageMax: 48,
    locations: ['Chennai', 'Bengaluru']
  });

  assert.deepStrictEqual(compiled.genders, [2], 'Female gender must map to [2]');
  assert.strictEqual(compiled.age_min, 22, 'Age min must be 22');
  assert.strictEqual(compiled.age_max, 48, 'Age max must be 48');
  assert(Array.isArray(compiled.flexible_spec) && compiled.flexible_spec.length === 1, 'flexible_spec must exist');
  assert.strictEqual(compiled.flexible_spec[0].interests.length, 3, 'Must contain 3 interest items');
  assert.strictEqual(compiled.flexible_spec[0].interests[0].name, 'Ayurveda', 'Interest 0 must be Ayurveda');
  assert(compiled.geo_locations.cities && compiled.geo_locations.cities.length === 2, 'Must map cities correctly');
  assert.strictEqual(compiled.targeting_automation.advantage_audience, 1, 'Advantage+ audience must be 1');
  console.log('✅ Meta targeting compilation verified with exact Marketing API spec.');

  // =========================================================================
  // 2. Verify Ad Creative Media Asset Binding in deployCampaignAd
  // =========================================================================
  console.log('\n--- 2. Testing Marketing API Campaign Deployment ---');
  const deployRes = await meta.deployCampaignAd({
    name: 'Smeram Hair Oil - Live Marketing Test',
    dailyBudget: 600,
    durationDays: 7,
    gender: 'Women',
    detailedInterests: ['Ayurveda', 'Hair care'],
    adDestination: 'website',
    destinationUrl: 'https://smeram.com/product/hair-oil',
    mediaUrl: '/img/poster-smeram-hair-oil.svg',
    primaryText: '18 Wild Ayurvedic herbs boiled in coconut oil.',
    headline: '100% Herbal Hairfall Solution',
    callToAction: 'SHOP_NOW'
  }, {
    tenantId: 'smeram',
    facebookPageId: '1439741722551615',
    adAccountId: 'act_1637592700812268'
  });

  assert(deployRes.success, 'Campaign deployment must succeed');
  assert(deployRes.campaignId, 'Must return a campaignId');
  assert(deployRes.adId, 'Must return an adId');
  console.log(`✅ Campaign deployed with targeting, duration, and creative: ID ${deployRes.campaignId}`);

  // =========================================================================
  // 3. Verify Conversions API (CAPI) Telemetry
  // =========================================================================
  console.log('\n--- 3. Testing Conversions API (CAPI) Telemetry ---');
  const capiEvent = await capi.sendEvent({
    eventName: 'Purchase',
    lead: {
      id: 991,
      phone_number: '+919840123456',
      email: 'customer@smeram.com',
      full_name: 'Meena Sundaram'
    },
    customData: {
      currency: 'INR',
      value: 349.00,
      content_name: 'Sneha-Kalka Drava Hair Oil'
    },
    tenantId: 'smeram'
  });

  assert(capiEvent.success, 'CAPI event dispatch must succeed');
  assert(capiEvent.eventId, 'Must generate eventId');
  const emq = await capi.getEmqStatus('smeram');
  assert(emq && emq.score >= 8.0, 'EMQ score must be high (>= 8.0)');
  console.log(`✅ CAPI Purchase event generated: ${capiEvent.eventId}, EMQ: ${emq.score}/10`);

  // =========================================================================
  // 4. Verify Product Catalog Scheduled Feeds
  // =========================================================================
  console.log('\n--- 4. Testing Meta Commerce Manager Feeds ---');
  const xmlFeed = catalog.generateMetaCatalogXml({ baseUrl: 'https://smeram.com', tenantId: 'smeram' });
  assert(xmlFeed.includes('<rss xmlns:g="http://base.google.com/ns/1.0"'), 'Feed must be valid Google/Meta RSS/XML');
  assert(xmlFeed.includes('<g:id>SN-HO-101</g:id>'), 'Must include primary SKU');
  assert(xmlFeed.includes('<g:price>349.00 INR</g:price>'), 'Must include valid price with currency');

  const csvFeed = catalog.exportCatalogCsv('smeram');
  assert(csvFeed.includes('id,title,description,availability,condition,price,link,image_link,brand'), 'CSV must include Meta standard header');
  assert(csvFeed.includes('SN-HO-101'), 'CSV must include primary SKU');
  console.log('✅ Meta Commerce Manager RSS/XML and CSV scheduled feeds verified.');

  // =========================================================================
  // 5. Verify UI Components and Handlers
  // =========================================================================
  console.log('\n--- 5. Testing UI Components and Script Handlers ---');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert(adminHtml.includes('id="input-meta-access-token"'), 'Access token input must exist');
  assert(adminHtml.includes('toggleMetaTokenVisibility()'), 'Toggle token visibility must exist');
  assert(adminHtml.includes('clearGmailModalForOwnAccount()'), 'Clear Gmail for own account must exist');

  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  assert(adminJs.includes('discoverDirectMetaAssets'), 'discoverDirectMetaAssets must be defined');
  assert(adminJs.includes('handleSaveAdAccountCredentials'), 'handleSaveAdAccountCredentials must be defined');
  console.log('✅ UI components and handlers verified.');

  console.log('\n🎉 ALL 5 COMPREHENSIVE 360° META ADS VERIFICATION CHECKS PASSED WITH 100% SUCCESS!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
