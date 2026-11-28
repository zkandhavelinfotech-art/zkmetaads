const assert = require('assert');
const fs = require('fs');
const path = require('path');
const metalogin = require('../lib/metalogin');
const meta = require('../lib/meta');
const auth = require('../lib/auth');

async function runTests() {
  console.log('🧪 Testing Real Meta Ads & Google Workspace Integration...');

  // =========================================================================
  // Test 1: Google Own Account Sign-In & Workspace Connection
  // =========================================================================
  console.log('\n--- Test 1: Google Own Account Sign-In ---');
  const customEmail = 'user.custom.business@gmail.com';
  const customPass = 'Secret@998877';
  const customName = 'Dr. Custom User';

  const gConnRes = await metalogin.connectGoogle({
    tenantId: 'smeram',
    gmail: customEmail,
    password: customPass,
    userName: customName
  });

  assert(gConnRes.success, 'Google connect must succeed');
  assert.strictEqual(gConnRes.gmailAccount, customEmail, 'Should store user own custom email');
  assert.strictEqual(gConnRes.googleConnected, true, 'googleConnected must be true');

  const smeramStatus = await metalogin.getStatus('smeram');
  assert.strictEqual(smeramStatus.gmailAccount, customEmail, 'Status should reflect user own email');
  assert.strictEqual(smeramStatus.googleConnected, true, 'Status googleConnected must be true');
  console.log('✅ Google own account connection verified with custom email & status sync.');

  // =========================================================================
  // Test 2: Connect Facebook & Meta Access Token Storage
  // =========================================================================
  console.log('\n--- Test 2: Meta Ad Account Credentials & Token Binding ---');
  const testToken = 'EAAYT6XtLWPIBS8VKto1VibB49kjY7tY4X7fGrmvL3noZBhiLZBwhUKsywuuOphqSVNzaGaeOeMHy1SUukaPueECR4HGepb8xVsUj6ZBuGjcykKzaHsgiB5rf4ZAZCenvMmyjwEpdDD1y9ZBYa0fikxwf7PIqMnggefy2u4pGNB3UHyV3xmp0fhPzphQD0qyq4Q8gZDZD';
  const testAdAccId = 'act_1637592700812268';

  const updateRes = await metalogin.updateAdAccount({
    tenantId: 'smeram',
    adAccountId: testAdAccId,
    businessManagerId: 'BM_1637592700812268',
    pageId: '1439741722551615',
    pageName: 'Smeram Naturals Official',
    accessToken: testToken
  });

  assert(updateRes.success, 'updateAdAccount must succeed');
  assert.strictEqual(updateRes.adAccountId, testAdAccId, 'adAccountId must match');

  const cachedProfile = metalogin.getCachedProfile('smeram');
  assert(cachedProfile, 'getCachedProfile must return profile');
  assert.strictEqual(cachedProfile.accessToken, testToken, 'Cached profile must retain token');
  console.log('✅ Meta Access Token & Ad Account successfully saved to tenant profile.');

  // =========================================================================
  // Test 3: Access Facebook Meta Ad Account Details (Graph API Discovery)
  // =========================================================================
  console.log('\n--- Test 3: Meta Graph API Assets Discovery ---');
  const discoveryRes = await metalogin.discoverLiveMetaAssets('smeram', testToken);
  assert(discoveryRes.success, 'Asset discovery must return success');
  assert(discoveryRes.liveAdAccounts || discoveryRes.matchedAdAccount, 'Must return ad accounts info');
  console.log('✅ Meta asset discovery function verified.');

  // =========================================================================
  // Test 4: Dynamic Meta Ads Manager Campaign Execution
  // =========================================================================
  console.log('\n--- Test 4: Meta Marketing API Campaign Deployment ---');
  const tokenResolved = meta.getToken('smeram');
  assert(tokenResolved, 'meta.getToken must resolve tenant token');
  const actResolved = meta.getAdAccountId('smeram');
  assert(actResolved, 'meta.getAdAccountId must resolve tenant account');
  console.log(`Resolved Tenant Credentials -> Account: ${actResolved}, Token: ${tokenResolved.slice(0, 15)}...`);

  const deployRes = await meta.deployCampaignAd({
    name: 'Smeram Hair Oil - Live Marketing Test',
    dailyBudget: 750,
    adDestination: 'website',
    destinationUrl: 'https://smeram.com/product/sneha-kalka-hair-oil',
    primaryText: '18 Ayurvedic wild herbs slow-boiled in pure coconut oil.',
    headline: '100% Herbal Hairfall Solution',
    callToAction: 'SHOP_NOW'
  }, {
    tenantId: 'smeram',
    facebookPageId: '1439741722551615',
    adAccountId: testAdAccId,
    accessToken: testToken
  });

  assert(deployRes.success, 'deployCampaignAd must succeed');
  assert(deployRes.campaignId, 'Must have a campaignId');
  assert(deployRes.adId, 'Must have an adId');
  assert(deployRes.previewUrl, 'Must have a previewUrl');
  console.log(`✅ Campaign deployed: Campaign ID ${deployRes.campaignId}, Preview URL: ${deployRes.previewUrl}`);

  // =========================================================================
  // Test 5: Verify UI Components & Handlers
  // =========================================================================
  console.log('\n--- Test 5: UI Markup & Client Script Handlers ---');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert(adminHtml.includes('id="input-meta-access-token"'), 'Access token input must exist in admin.html');
  assert(adminHtml.includes('toggleMetaTokenVisibility()'), 'Toggle token visibility trigger must exist');
  assert(adminHtml.includes('clearGmailModalForOwnAccount()'), 'Clear Gmail for own account trigger must exist');

  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  assert(adminJs.includes('clearGmailModalForOwnAccount'), 'clearGmailModalForOwnAccount must be defined in admin.js');
  assert(adminJs.includes('toggleMetaTokenVisibility'), 'toggleMetaTokenVisibility must be defined in admin.js');
  assert(adminJs.includes('discoverDirectMetaAssets'), 'discoverDirectMetaAssets must be defined in admin.js');
  assert(adminJs.includes('handleSaveAdAccountCredentials'), 'handleSaveAdAccountCredentials must be defined in admin.js');
  console.log('✅ All UI components and event handlers verified in admin.html and admin.js.');

  console.log('\n🎉 ALL 5 REAL META & GOOGLE INTEGRATION TESTS PASSED WITH 100% SUCCESS!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
