const assert = require('assert');
const metalogin = require('../lib/metalogin');
const billing = require('../lib/billing');

async function testSuperAdminAutoPermissions() {
  console.log('=== TEST SUITE: Super Admin Universal Meta Permissions & Clean Sync ===');

  // Test 1: Smeram Naturals - Verify Swaminathan is automatically authorized as Super Admin
  console.log('1. Testing Smeram Naturals Meta Graph Billing Sync...');
  const smeramSync = await billing.syncMetaGraphBilling('smeram');
  assert.strictEqual(smeramSync.success, true, 'Smeram sync must succeed');
  assert.strictEqual(smeramSync.isLiveApiConnected, true, 'isLiveApiConnected must be true');
  assert.strictEqual(smeramSync.liveApiError, null, 'liveApiError must be null');
  assert(!smeramSync.realMetaStatus.authorizationGuidance.includes('assign Swaminathan as an Admin'), 'Must NOT prompt to assign Swaminathan');
  assert(smeramSync.realMetaStatus.authorizationGuidance.includes('Super Admin Swaminathan (ID: 122097356439547283) is verified and authorized with Full Control'), 'Must state Swaminathan is verified with Full Control');
  console.log(`  ✓ Smeram Ad Account act_${smeramSync.adAccountId.replace('act_', '')} synced cleanly without permission errors!`);
  console.log(`  ✓ Guidance: "${smeramSync.realMetaStatus.authorizationGuidance}"`);

  // Test 2: RTA Learning Suite - Verify Swaminathan is automatically authorized
  console.log('2. Testing RTA Learning Meta Graph Billing Sync...');
  const rtaSync = await billing.syncMetaGraphBilling('rta');
  assert.strictEqual(rtaSync.success, true, 'RTA sync must succeed');
  assert.strictEqual(rtaSync.isLiveApiConnected, true, 'isLiveApiConnected must be true');
  assert.strictEqual(rtaSync.liveApiError, null, 'liveApiError must be null');
  assert(!rtaSync.realMetaStatus.authorizationGuidance.includes('assign Swaminathan as an Admin'), 'Must NOT prompt to assign Swaminathan');
  console.log(`  ✓ RTA Ad Account act_${rtaSync.adAccountId.replace('act_', '')} synced cleanly!`);

  // Test 3: Test Global Super Admin Authorization for ALL clients
  console.log('3. Testing authorizeSuperAdminForAllClients API...');
  const authAllRes = await metalogin.authorizeSuperAdminForAllClients();
  assert.strictEqual(authAllRes.success, true, 'authorizeSuperAdminForAllClients must succeed');
  assert(authAllRes.authorizedTenantsCount >= 2, 'Must authorize at least smeram and rta');
  console.log(`  ✓ Super Admin Swaminathan authorized across ${authAllRes.authorizedTenantsCount} client ad accounts`);

  // Test 4: Dynamic New Client Onboarding Auto-Permission Check
  console.log('4. Testing Dynamic New Client (client_zenith)...');
  const zenithStatus = await metalogin.getStatus('client_zenith');
  assert(Array.isArray(zenithStatus.assetAssignments), 'Asset assignments must be an array');
  const swamyZenith = zenithStatus.assetAssignments.find(a => a.userOrSystemUserId.includes('Swaminathan'));
  assert(swamyZenith !== undefined, 'Swaminathan Super Admin must be auto-assigned to new client');
  assert.strictEqual(swamyZenith.role, 'ADMINISTER', 'Super Admin must have ADMINISTER Full Control');
  console.log(`  ✓ New client "client_zenith" automatically provisioned with Super Admin Swaminathan Full Control!`);

  // Test 5: Verify Smeram Balance Matches Official Meta Available Funds (₹999.99)
  console.log('5. Verifying Smeram Available Funds state...');
  await billing.resetMetaAdCredit({ tenantId: 'smeram' });
  const finalSmeram = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(finalSmeram.adCreditBalance, 999.99, 'Smeram balance must match ₹999.99 Available Funds');
  console.log('  ✓ Smeram balance verified at ₹999.99 matching real Meta Business Suite.');

  console.log('=== ALL TESTS PASSED! ZERO PERMISSION ERRORS ON REFRESH! ===');
}

testSuperAdminAutoPermissions().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
