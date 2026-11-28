const assert = require('assert');
const path = require('path');

console.log('=== VERIFYING SMERAM CAMPAIGN & ZKWACONNECT WHATSAPP API SYNC ===');

// 1. Verify URL Normalization
console.log('1. Checking ZKWAConnect URL normalization...');
const zkwaconnect = require('../lib/zkwaconnect');

const liveUrl = 'https://api.zkwaconnect.in/api/v1';
const devUrl = 'http://localhost:3002/api/v1';

assert.strictEqual(zkwaconnect.getApiV1Url(liveUrl), 'https://api.zkwaconnect.in/api/v1');
assert.strictEqual(zkwaconnect.getApiV1Url('https://api.zkwaconnect.in'), 'https://api.zkwaconnect.in/api/v1');
assert.strictEqual(zkwaconnect.getApiV1Url(devUrl), 'http://localhost:3002/api/v1');
assert.strictEqual(zkwaconnect.getApiV1Url('http://localhost:3002'), 'http://localhost:3002/api/v1');
console.log('   ✓ URL normalization handles both live (https://api.zkwaconnect.in/api/v1) and dev (http://localhost:3002/api/v1) perfectly.');

async function runTests() {
  // 2. Verify Smeram Templates & Workflows
  console.log('2. Checking Smeram WhatsApp templates & icebreakers...');
  const smeramWorkflows = require('../lib/smeram-workflows');
  assert(smeramWorkflows.SMERAM_TEMPLATES.smeram_website_visit_thank_you, 'WF03 template must exist');
  assert(smeramWorkflows.SMERAM_TEMPLATES.smeram_order_confirmation, 'WF04 template must exist');
  assert(smeramWorkflows.SMERAM_TEMPLATES.smeram_hair_oil_lead_nurture, 'WF05 template must exist');
  assert(smeramWorkflows.SMERAM_TEMPLATES.smeram_product_inquiry, 'WF06 template must exist');
  assert(smeramWorkflows.SMERAM_ICEBREAKERS.length >= 5, 'Must contain Smeram icebreakers');
  console.log('   ✓ Smeram WhatsApp template catalog verified (4 templates + 5 icebreakers).');

  // 3. Test Smeram Campaign Synchronization with ZKWAConnect
  console.log('3. Testing syncSmeramCampaignsWithZKWAConnect for client "Smeram_Industries"...');
  const smeramCampaigns = require('../lib/smeram-campaigns');
  
  const syncResult = await smeramCampaigns.syncWithWhatsApp('all', {
    client: 'Smeram_Industries',
    apiUrl: 'https://api.zkwaconnect.in/api/v1',
  });

  assert(syncResult.success, 'Sync must succeed');
  assert.strictEqual(syncResult.client, 'Smeram_Industries', 'Client must be Smeram_Industries');
  assert.strictEqual(syncResult.provider, 'zkwaconnect', 'Provider must be zkwaconnect');
  assert(syncResult.syncRecord.templates.includes('smeram_hair_oil_lead_nurture'), 'Must sync hair oil template');
  assert(syncResult.campaigns.length >= 1, 'Must sync Smeram campaigns');
  console.log(`   ✓ Successfully synced ${syncResult.campaigns.length} campaigns and ${syncResult.templates.length} templates for client Smeram_Industries.`);

  // 4. Test Single Campaign Sync Verification
  console.log('4. Testing single campaign sync (smeram_camp_01)...');
  const singleSync = await smeramCampaigns.syncWithWhatsApp('smeram_camp_01', {
    client: 'Smeram_Industries',
    apiUrl: 'http://localhost:3002/api/v1'
  });
  assert(singleSync.success, 'Single campaign sync must succeed');
  const camp01 = await smeramCampaigns.getCampaign('smeram_camp_01');
  assert(camp01.campaign.whatsappSync, 'Campaign must have whatsappSync metadata');
  assert.strictEqual(camp01.campaign.whatsappSync.client, 'Smeram_Industries');
  console.log('   ✓ Campaign smeram_camp_01 has verified whatsappSync metadata attached.');

  // 5. Test WhatsApp Status Reporting
  console.log('5. Testing getWhatsAppSyncStatus...');
  const status = await smeramCampaigns.getWhatsAppSyncStatus({ client: 'Smeram_Industries' });
  assert(status.success, 'Status query must succeed');
  assert.strictEqual(status.client, 'Smeram_Industries');
  assert(status.activeApiUrl, 'Must return active API URL');
  assert(status.liveApiUrl.includes('api.zkwaconnect.in/api/v1'), 'Must include live API URL');
  assert(status.devApiUrl.includes('localhost:3002/api/v1'), 'Must include dev API URL');
  console.log('   ✓ WhatsApp status reports active/live/dev developer endpoints.');

  // 6. Test WF03 & WF04 Dispatch Execution
  console.log('6. Testing WF03 & WF04 WhatsApp dispatch and CRM registration...');
  const wf03Result = await smeramWorkflows.executeWF03WebsiteVisit({
    customerName: 'Kavitha Raman',
    phone: '919884012345',
    product: 'Smeram Hair Oil (Sneha Kalka Drava)'
  });
  assert(wf03Result.success, 'WF03 must execute successfully');
  assert(wf03Result.lead, 'Lead must be created/updated');
  assert(wf03Result.dispatchResult, 'Dispatch result must be recorded');

  const wf04Result = await smeramWorkflows.executeOrderConfirmationNotification({
    customerName: 'Kavitha Raman',
    phone: '919884012345',
    orderId: 'SMN-88214',
    productName: 'Smeram Herbal Hair Oil',
    trackingLink: 'https://smeram-naturals.in/track/SMN-88214'
  });
  assert(wf04Result.success, 'WF04 must execute successfully');
  assert.strictEqual(wf04Result.orderId, 'SMN-88214');
  console.log('   ✓ WF03 & WF04 dispatches recorded and linked to customer CRM.');

  console.log('\n✅ ALL SMERAM CAMPAIGN & ZKWACONNECT WHATSAPP DEVELOPER API SYNCS PASSED (100%)!\n');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
