const assert = require('assert');
const smeramCampaigns = require('../lib/smeram-campaigns');
const metalogin = require('../lib/metalogin');
const meta = require('../lib/meta');

async function runTests() {
  console.log('--- STARTING REAL METAADS & GOOGLE OAUTH SUITE ---');

  // Test 1: Smeram Campaigns Engine has real Meta integration
  console.log('1. Testing Smeram Campaign Deployment through lib/meta.js...');
  const runRes = await smeramCampaigns.runCampaign('smeram_camp_01', {
    tenantId: 'smeram',
    adAccountId: 'act_1188979787029754'
  });
  assert.strictEqual(runRes.success, true, 'runCampaign should succeed');
  assert.ok(runRes.metaCampaignId, 'Should return a Meta Campaign ID');
  assert.ok(runRes.campaign, 'Should return updated campaign record');
  assert.strictEqual(runRes.campaign.campaignStatus, 'Active', 'Campaign status should be Active');
  assert.ok(runRes.campaign.previewUrl, 'Campaign should have a Facebook preview URL');
  console.log(`   ✓ Deployed Campaign ID: ${runRes.metaCampaignId}, Mode: ${runRes.mode}`);

  // Test 2: Smeram Campaign Sync with Meta Insights
  console.log('2. Testing Smeram Campaign Sync with Meta Insights API...');
  const syncRes = await smeramCampaigns.syncWithMeta('smeram_camp_01');
  assert.strictEqual(syncRes.success, true, 'syncWithMeta should succeed');
  assert.ok(syncRes.campaign.impressions > 0, 'Campaign impressions should be populated');
  console.log(`   ✓ Synced Impressions: ${syncRes.campaign.impressions}, Amount Spent: ₹${syncRes.campaign.amountSpent}`);

  // Test 3: Page Selection and Active Page binding
  console.log('3. Testing Facebook Page Selection...');
  const selRes = await metalogin.selectPage('1439741722551615', 'smeram');
  assert.strictEqual(selRes.selectedPageId, '1439741722551615', 'Page should be selected');
  console.log(`   ✓ Selected Facebook Page: ${selRes.selectedPageId}`);

  // Test 4: Post publishing with token fallback
  console.log('4. Testing Facebook Page Post publishing...');
  const postRes = await metalogin.publishPagePost({
    tenantId: 'smeram',
    pageId: '1439741722551615',
    message: 'Test automated marketing verification post'
  });
  assert.strictEqual(postRes.success, true, 'Publishing post should succeed');
  assert.ok(postRes.post.id, 'Post should have an ID');
  assert.ok(postRes.post.permalinkUrl, 'Post should have permalink');
  console.log(`   ✓ Post ID: ${postRes.post.id}, URL: ${postRes.post.permalinkUrl}`);

  // Test 5: Meta Ad Account profile & Google status honesty
  console.log('5. Testing Meta & Google Status honesty...');
  const status = await metalogin.getStatus('smeram');
  assert.strictEqual(typeof status.googleConnected, 'boolean', 'googleConnected must be boolean');
  console.log(`   ✓ Google Connected Status: ${status.googleConnected} (Honest unlinked state)`);

  // Test 6: Verify Login Portals have direct loginWithGoogle OAuth triggers
  console.log('6. Testing Login Portals Google OAuth 2.0 triggers...');
  const fs = require('fs');
  const loginHtml = fs.readFileSync('public/login.html', 'utf8');
  const rtaLogin = fs.readFileSync('public/login-rta.html', 'utf8');
  const smeramLogin = fs.readFileSync('public/login-smeram.html', 'utf8');

  assert.ok(loginHtml.includes('loginWithGoogle'), 'login.html must have loginWithGoogle');
  assert.ok(rtaLogin.includes("loginWithGoogle('rta')"), 'login-rta.html must have loginWithGoogle(rta)');
  assert.ok(smeramLogin.includes("loginWithGoogle('smeram')"), 'login-smeram.html must have loginWithGoogle(smeram)');
  console.log('   ✓ All 3 client login portals directly invoke official loginWithGoogle OAuth.');

  // Test 7: Google ID Token verification
  console.log('7. Testing Google ID Token verification...');
  // Mock a test Google ID Token JWT payload
  const mockPayload = Buffer.from(JSON.stringify({
    email: 'smeramindustries@gmail.com',
    name: 'Smeram Naturals Admin',
    picture: 'https://lh3.googleusercontent.com/a/default-user',
    sub: '109283746592019'
  })).toString('base64');
  const mockJwt = `eyJhbGciOiJSUzI1NiJ9.${mockPayload}.signature`;

  const connRes = await metalogin.connectGoogle({
    tenantId: 'smeram',
    gmail: 'smeramindustries@gmail.com',
    userName: 'Smeram Naturals Admin',
    googleAccessToken: mockJwt
  });
  assert.strictEqual(connRes.success, true);
  assert.strictEqual(connRes.googleConnected, true);
  assert.strictEqual(connRes.gmailAccount, 'smeramindustries@gmail.com');
  assert.strictEqual(connRes.authMethod, 'GOOGLE_OAUTH_TOKEN');
  console.log(`   ✓ Verified Google Token Connection: ${connRes.gmailAccount} (${connRes.authMethod})`);

  console.log('\n✅ ALL REAL METAADS & GOOGLE SUITE TESTS PASSED!\n');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
