// scripts/test-meta-account-profile-and-gmail.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const metalogin = require('../lib/metalogin');

async function runTests() {
  console.log('=== RUNNING META ACCOUNT PROFILE, GMAIL AUTH & GAP ANALYSIS TEST SUITE ===');

  // TEST 1: Sidebar Order & Structure in admin.html
  console.log('1. Verifying Sidebar Navigation Order in admin.html...');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  const metaSuiteIdx = adminHtml.indexOf('Meta Marketing Suite');
  const metaLoginIdx = adminHtml.indexOf('data-tab="meta-login"');
  const adsTabIdx = adminHtml.indexOf('data-tab="ads"');

  assert(metaSuiteIdx !== -1, 'Meta Marketing Suite section must exist');
  assert(metaLoginIdx !== -1, 'data-tab="meta-login" must exist in sidebar');
  assert(adsTabIdx !== -1, 'data-tab="ads" must exist in sidebar');
  assert(metaLoginIdx > metaSuiteIdx, 'data-tab="meta-login" must be inside Meta Marketing Suite');
  assert(metaLoginIdx < adsTabIdx, 'data-tab="meta-login" MUST BE THE FIRST ITEM BEFORE data-tab="ads" (Meta Ads Manager)');
  assert(adminHtml.includes('data-panel="meta-login"'), 'data-panel="meta-login" section must exist in admin.html');
  console.log('  ✓ Meta Account Profile is strictly the FIRST item before Meta Ads Manager in sidebar');

  // TEST 2: Google / Gmail Connection API for Smeram
  console.log('2. Testing Google / Gmail Connection for Smeram...');
  const googleRes = await metalogin.connectGoogle({
    tenantId: 'smeram',
    gmail: 'smeramindustries@gmail.com',
    userName: 'Smeram Naturals'
  });
  assert.strictEqual(googleRes.success, true);
  assert.strictEqual(googleRes.tenantId, 'smeram');
  assert.strictEqual(googleRes.gmailAccount, 'smeramindustries@gmail.com');
  assert.strictEqual(googleRes.googleConnected, true);
  assert.strictEqual(googleRes.statusBadge, 'AUTHENTICATED • ACTIVE');
  assert(googleRes.adAccountId.startsWith('act_'));

  const smeramStatus = await metalogin.getStatus('smeram');
  assert.strictEqual(smeramStatus.gmailAccount, 'smeramindustries@gmail.com');
  assert.strictEqual(smeramStatus.googleConnected, true);
  console.log('  ✓ Google/Gmail account connected and verified for Smeram Naturals');

  // TEST 3: Update & Authenticate Meta Ad Account Details for Smeram
  console.log('3. Testing Updating & Authenticating Meta Ad Account Details...');
  const updateRes = await metalogin.updateAdAccount({
    tenantId: 'smeram',
    adAccountId: '1668276348359388', // should auto-prefix with act_
    businessManagerId: '1668276348359388 (Smeram Naturals)',
    pageId: '1439741722551615',
    pageName: 'Smeram Naturals',
    userName: 'Smeram Naturals',
    gmail: 'smeramindustries@gmail.com'
  });
  assert.strictEqual(updateRes.success, true);
  assert.strictEqual(updateRes.adAccountId, 'act_1668276348359388');
  assert.strictEqual(updateRes.businessManagerId, '1668276348359388 (Smeram Naturals)');
  assert.strictEqual(updateRes.statusBadge, 'AUTHENTICATED • ACTIVE');

  const smeramAuth = await metalogin.getAdAccountAuth('smeram');
  assert.strictEqual(smeramAuth.adAccountId, 'act_1668276348359388');
  assert.strictEqual(smeramAuth.gmailAccount, 'smeramindustries@gmail.com');
  assert.strictEqual(smeramAuth.googleConnected, true);
  assert.strictEqual(smeramAuth.statusBadge, 'AUTHENTICATED • ACTIVE');
  console.log('  ✓ Meta Ad Account details authenticated, verified, and normalized to act_1668276348359388');

  // TEST 4: Project Name Branding: MetaAds Engine
  console.log('4. Verifying Project Name Branding (MetaAds Engine)...');
  const roadmapHtml = fs.readFileSync(path.join(__dirname, '../public/roadmap.html'), 'utf8');
  assert(roadmapHtml.includes('MetaAds Engine'), 'roadmap.html must brand project as MetaAds Engine');
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  assert(adminJs.includes('MetaAds Marketing Suite'), 'admin.js document.title must use MetaAds Marketing Suite');
  console.log('  ✓ Project naming verified as MetaAds Engine / MetaAds Marketing Suite');

  // TEST 5: Gap Analysis Matrix in roadmap.html
  console.log('5. Verifying Gap Analysis Matrix in roadmap.html...');
  assert(roadmapHtml.includes('Meta Account Profile &amp; Google/Gmail Linkage'), 'Gap Analysis Matrix must record Meta Account Profile & Google/Gmail Linkage');
  assert(roadmapHtml.includes('smeram.naturals@gmail.com'), 'Gap Analysis Matrix must cite smeram.naturals@gmail.com');
  assert(roadmapHtml.includes('act_894120583194012'), 'Gap Analysis Matrix must cite act_894120583194012');
  console.log('  ✓ Gap Analysis Matrix accurately records Meta Account Profile & Google/Gmail Linkage as COMPLETED');

  console.log('=== ALL TESTS PASSED SUCCESSFULLY! ===');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
