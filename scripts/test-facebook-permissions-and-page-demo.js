const assert = require('assert');
const fs = require('fs');
const path = require('path');
const metalogin = require('../lib/metalogin');

async function runTests() {
  console.log('🧪 Testing Granted Facebook Permissions & Data Usage Demonstration Component...');

  // 1. Verify public/admin.html structure
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');

  assert(adminHtml.includes('Granted Facebook Permissions &amp; Data Usage Demonstration'), 'Header title must exist in admin.html');
  assert(adminHtml.includes('pages_manage_posts'), 'pages_manage_posts badge must exist');
  assert(adminHtml.includes('pages_manage_engagement'), 'pages_manage_engagement badge must exist');
  assert(adminHtml.includes('ads_management'), 'ads_management badge must exist');
  assert(adminHtml.includes('whatsapp_business_management'), 'whatsapp_business_management badge must exist');
  assert(adminHtml.includes('id="meta-panel-page-select"'), 'meta-panel-page-select must exist');
  assert(adminHtml.includes('value="1439741722551615"'), 'Initial fallback option for Smeram Naturals must be present in meta-panel-page-select');
  assert(adminHtml.includes('id="btn-panel-publish-post"'), 'btn-panel-publish-post must exist');
  assert(adminHtml.includes('id="panel-post-feedback"'), 'panel-post-feedback must exist');
  assert(adminHtml.includes('id="panel-post-feedback-msg"'), 'panel-post-feedback-msg must exist');
  assert(adminHtml.includes('id="panel-post-feedback-link"'), 'panel-post-feedback-link must exist');
  console.log('✅ admin.html markup verified: non-empty fallback options, 4/4 granted permission badges, and feedback components present.');

  // 2. Verify public/admin.js logic
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  assert(adminJs.includes('meta-panel-page-select'), 'admin.js must reference and populate meta-panel-page-select');
  assert(adminJs.includes('handlePanelPageSelectChange'), 'handlePanelPageSelectChange function must be defined');
  assert(adminJs.includes('handlePanelPublishTestPost'), 'handlePanelPublishTestPost function must be defined');
  console.log('✅ admin.js logic verified: dynamic page population, change handler, and live test post publisher defined.');

  // 3. Test metalogin backend endpoints for Smeram
  console.log('\n--- Testing Smeram Tenant ---');
  const smeramStatus = await metalogin.getStatus('smeram');
  assert(smeramStatus.selectedPageId, 'Smeram must have a selectedPageId');
  const smeramPages = await metalogin.listPages('smeram');
  assert(Array.isArray(smeramPages) && smeramPages.length > 0, 'Smeram must have pages');
  const targetSmeramPage = smeramPages.find(p => String(p.id) === '1439741722551615') || smeramPages[0];
  console.log(`Active Smeram Page: ${targetSmeramPage.name} (ID: ${targetSmeramPage.id})`);

  const selectSmeramRes = await metalogin.selectPage(targetSmeramPage.id, 'smeram');
  assert.strictEqual(String(selectSmeramRes.selectedPageId), String(targetSmeramPage.id), 'selectPage must update selectedPageId');

  const smeramPostRes = await metalogin.publishPagePost({
    tenantId: 'smeram',
    pageId: targetSmeramPage.id,
    message: 'Test Demonstration Post for Meta Review'
  });
  assert(smeramPostRes.success, 'Post publishing must succeed');
  assert(smeramPostRes.post && smeramPostRes.post.id, 'Post ID must be generated');
  assert(smeramPostRes.post.permalinkUrl, 'Permalink URL must be generated');
  console.log(`✅ Smeram Post Published: ID ${smeramPostRes.post.id}, URL: ${smeramPostRes.post.permalinkUrl}`);

  // 4. Test metalogin backend endpoints for RTA
  console.log('\n--- Testing RTA Tenant ---');
  const rtaStatus = await metalogin.getStatus('rta');
  assert(rtaStatus.selectedPageId, 'RTA must have a selectedPageId');
  const rtaPages = await metalogin.listPages('rta');
  assert(Array.isArray(rtaPages) && rtaPages.length > 0, 'RTA must have pages');
  const targetRtaPage = rtaPages.find(p => String(p.id) === '109283746592019') || rtaPages[0];
  console.log(`Active RTA Page: ${targetRtaPage.name} (ID: ${targetRtaPage.id})`);

  const selectRtaRes = await metalogin.selectPage(targetRtaPage.id, 'rta');
  assert.strictEqual(String(selectRtaRes.selectedPageId), String(targetRtaPage.id), 'selectPage must update selectedPageId for RTA');

  const rtaPostRes = await metalogin.publishPagePost({
    tenantId: 'rta',
    pageId: targetRtaPage.id
  });
  assert(rtaPostRes.success, 'Post publishing must succeed for RTA');
  assert(rtaPostRes.post && rtaPostRes.post.id, 'Post ID must be generated for RTA');
  console.log(`✅ RTA Post Published: ID ${rtaPostRes.post.id}, URL: ${rtaPostRes.post.permalinkUrl}`);

  console.log('\n🎉 ALL GRANTED PERMISSIONS & FACEBOOK PAGE DEMO TESTS PASSED SUCCESSFULLY!');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
