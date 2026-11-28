// scripts/test-meta-auth-and-client-isolation.js
const assert = require('assert');
const metalogin = require('../lib/metalogin');
const meta = require('../lib/meta');

async function runTests() {
  console.log('=== RUNNING META AUTH & TENANT ISOLATION VERIFICATION SUITE ===');

  // 1. Smeram Meta Status & Identity Test
  console.log('1. Testing Smeram Status & Identity...');
  const smeramStatus = await metalogin.getStatus('smeram');
  assert.strictEqual(smeramStatus.tenantId, 'smeram');
  assert.strictEqual(smeramStatus.adAccountId, 'act_1188979787029754');
  assert.strictEqual(smeramStatus.userName, 'Smeram Naturals');
  assert.strictEqual(smeramStatus.connected, true);
  assert.strictEqual(smeramStatus.pages.length >= 2, true);
  assert.strictEqual(smeramStatus.pages[0].id, '1439741722551615');
  assert(smeramStatus.pages[0].name.includes('Smeram Naturals'));
  // Strict non-contamination check
  const smeramStatusStr = JSON.stringify(smeramStatus);
  assert(!smeramStatusStr.includes('Priya Sharma'), 'Smeram status must NOT contain Priya Sharma');
  assert(!smeramStatusStr.includes('109283746592019'), 'Smeram status must NOT contain RTA Page ID');
  assert(!smeramStatusStr.includes('Recruitment Training Academy'), 'Smeram status must NOT contain RTA');
  console.log('  ✓ Smeram status strictly isolated with zero RTA contamination');

  // 2. Smeram Ad Account Auth Check
  console.log('2. Testing Smeram Ad Account Authentication...');
  const smeramAuth = await metalogin.getAdAccountAuth('smeram');
  assert.strictEqual(smeramAuth.adAccountId, 'act_1188979787029754');
  assert.strictEqual(smeramAuth.businessManager, '1668276348359388 (Smeram Naturals)');
  assert.strictEqual(smeramAuth.statusBadge, 'AUTHENTICATED • ACTIVE');
  assert.strictEqual(smeramAuth.active, true);
  assert.strictEqual(meta.getAdAccountId('smeram'), 'act_1188979787029754');
  assert.strictEqual(meta.getPageId('smeram'), '1439741722551615');
  console.log('  ✓ Smeram Ad Account act_1188979787029754 verified authenticated & active');

  // 3. RTA Meta Status & Identity Test
  console.log('3. Testing RTA Status & Identity...');
  const rtaStatus = await metalogin.getStatus('rta');
  assert.strictEqual(rtaStatus.tenantId, 'rta');
  assert.strictEqual(rtaStatus.adAccountId, 'act_102938475610293');
  assert.strictEqual(rtaStatus.userName, 'Priya Sharma (Academy Director)');
  assert.strictEqual(rtaStatus.connected, true);
  assert.strictEqual(rtaStatus.pages[0].id, '109283746592019');
  assert(rtaStatus.pages[0].name.includes('Recruitment Training Academy'));
  // Strict non-contamination check
  const rtaStatusStr = JSON.stringify(rtaStatus);
  assert(!rtaStatusStr.includes('Kavitha'), 'RTA status must NOT contain Kavitha');
  assert(!rtaStatusStr.includes('Smeram'), 'RTA status must NOT contain Smeram');
  assert(!rtaStatusStr.includes('Hair Oil'), 'RTA status must NOT contain Hair Oil');
  console.log('  ✓ RTA status strictly isolated with zero Smeram contamination');

  // 4. RTA Ad Account Auth Check
  console.log('4. Testing RTA Ad Account Authentication...');
  const rtaAuth = await metalogin.getAdAccountAuth('rta');
  assert.strictEqual(rtaAuth.adAccountId, 'act_102938475610293');
  assert.strictEqual(rtaAuth.businessManager, 'BM_4410294101 (RTA Learning Suite)');
  assert.strictEqual(rtaAuth.statusBadge, 'AUTHENTICATED • ACTIVE');
  assert(meta.getAdAccountId('rta').startsWith('act_'));
  assert.strictEqual(meta.getPageId('rta'), '109283746592019');
  console.log('  ✓ RTA Ad Account act_102938475610293 verified authenticated & active');

  // 5. Publish Post to Smeram Facebook Page
  console.log('5. Testing Facebook Page Post Publishing for Smeram...');
  const postRes = await metalogin.publishPagePost({
    tenantId: 'smeram',
    pageId: '994120583194012',
    message: '🌿 Smeram Traditional Hair Oil: Stop hair fall & promote rapid growth. Order at ₹349 COD!',
    imageUrl: '/img/poster-smeram-hair-oil.svg'
  });
  assert.strictEqual(postRes.success, true);
  assert.strictEqual(postRes.post.pageId, '994120583194012');
  assert(postRes.post.pageName.includes('Smeram Naturals'));
  assert(postRes.post.message.includes('Smeram Traditional Hair Oil'));
  assert.strictEqual(postRes.post.imageUrl, '/img/poster-smeram-hair-oil.svg');
  console.log(`  ✓ Published post ID: ${postRes.post.id} on Smeram Page (${postRes.post.pageName})`);

  // 6. Dynamic Workspace Isolation for New Onboarded Client
  console.log('6. Testing Dynamic Workspace Provisioning for New Client (client_nexora)...');
  const newClientStatus = await metalogin.getStatus('client_nexora');
  assert.strictEqual(newClientStatus.tenantId, 'client_nexora');
  assert.strictEqual(newClientStatus.adAccountId.startsWith('act_client_nexora'), true);
  assert.strictEqual(newClientStatus.businessManager, 'BM_CLIENT_NEXORA');
  assert.strictEqual(newClientStatus.connected, true);
  assert.strictEqual(newClientStatus.pages.length, 1);
  assert.strictEqual(newClientStatus.pages[0].id, 'page_client_nexora_01');
  // Strict check: new client has zero RTA and zero Smeram data
  const newStr = JSON.stringify(newClientStatus);
  assert(!newStr.includes('Priya Sharma'), 'New client must NOT have Priya Sharma');
  assert(!newStr.includes('Kavitha'), 'New client must NOT have Kavitha');
  assert(!newStr.includes('Hair Oil'), 'New client must NOT have Hair Oil');
  assert(!newStr.includes('Recruitment Training Academy'), 'New client must NOT have RTA');
  console.log('  ✓ New client dynamic workspace provisioned cleanly with ZERO cross-tenant leakage');

  console.log('=== ALL META AUTH & TENANT ISOLATION TESTS PASSED! ===');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
