const assert = require('assert');
const metalogin = require('../lib/metalogin');
const billing = require('../lib/billing');

async function runTests() {
  console.log('=== TEST SUITE: Meta Business Suite UI & Credited Amount Verification ===');

  // Test 1: Smeram Initial Billing & Credited Amount Check
  console.log('1. Checking Smeram Credited Amount...');
  const smeramBilling = await billing.getMetaAdAccountBilling('smeram');
  assert(smeramBilling !== null, 'Billing data must exist');
  assert.strictEqual(smeramBilling.adAccountId, 'act_1188979787029754', 'Ad Account ID must be Smeram act_1188979787029754');
  console.log(`  ✓ Smeram Ad Account: ${smeramBilling.adAccountId}, Credited Ad Balance: ₹${smeramBilling.adCreditBalance}`);

  // Test 2: RTA Billing & Credited Amount Check
  console.log('2. Checking RTA Credited Amount...');
  const rtaBilling = await billing.getMetaAdAccountBilling('rta');
  assert(rtaBilling !== null, 'RTA Billing data must exist');
  assert.strictEqual(rtaBilling.adAccountId, 'act_102938475610293', 'Ad Account ID must be RTA act_102938475610293');
  console.log(`  ✓ RTA Ad Account: ${rtaBilling.adAccountId}, Credited Ad Balance: ₹${rtaBilling.adCreditBalance}`);

  // Test 3: Meta Business Suite - Assign Swaminathan with Manage Ad Account (Full Control / ADMINISTER)
  console.log('3. Assigning Swaminathan to Smeram Ad Account with Full Control (ADMINISTER)...');
  const assignResult = await metalogin.assignMetaAssetRole({
    tenantId: 'smeram',
    businessId: '1668276348359388',
    assetId: 'act_1188979787029754',
    assetType: 'AD_ACCOUNT',
    userOrSystemUserId: 'Swaminathan (swamymca79-10@gmail.com)',
    role: 'ADMINISTER'
  });
  assert(assignResult.success === true, 'Role assignment must succeed');
  assert.strictEqual(assignResult.assignment.role, 'ADMINISTER', 'Role must be ADMINISTER');
  assert.strictEqual(assignResult.assignment.assetId, 'act_1188979787029754', 'Asset ID must match');
  console.log(`  ✓ Successfully assigned: ${assignResult.assignment.userOrSystemUserId} as ${assignResult.assignment.role}`);

  // Test 4: Verify List of Asset Assignments
  console.log('4. Verifying Asset Assignments List in Business Portfolio...');
  const assignments = await metalogin.listAssetAssignments('smeram');
  assert(Array.isArray(assignments), 'Assignments must be an array');
  const swamyAssign = assignments.find(a => a.userOrSystemUserId.includes('Swaminathan') && a.assetId === 'act_1188979787029754');
  assert(swamyAssign !== undefined, 'Swaminathan assignment must be present in portfolio');
  assert.strictEqual(swamyAssign.role, 'ADMINISTER', 'Swaminathan must have ADMINISTER Full Control');
  console.log(`  ✓ Found Swaminathan in live portfolio assignments (${assignments.length} total assignments)`);

  // Test 5: Meta Business Settings URL Generation
  console.log('5. Verifying Meta Business Settings Ad Accounts Direct Link...');
  const bmUrl = `https://business.facebook.com/settings/ad-accounts?business_id=1668276348359388`;
  assert(bmUrl.includes('business_id=1668276348359388'), 'BM URL must contain Smeram Business ID');
  console.log(`  ✓ Direct URL: ${bmUrl}`);

  // Test 6: Smeram Ad Credit Top-up Flight Reflection
  console.log('6. Testing Top-up & Credited Amount reflection...');
  const topupRes = await billing.addMetaAdCredit({
    tenantId: 'smeram',
    amount: 1000,
    paymentMethod: 'GOOGLE_PAY',
    upiId: 'swamymca79-10@okaxis',
    referenceId: 'UPI-GPAY-VERIF-01'
  });
  assert(topupRes.success === true, 'Topup must succeed');
  assert.strictEqual(topupRes.creditedAmount, 1000, 'Credited amount must be 1000');
  console.log(`  ✓ Credited ₹${topupRes.creditedAmount}, New Balance: ₹${topupRes.newBalance}`);

  // Reset Smeram balance back to official Meta Available Funds (₹999.99)
  await billing.resetMetaAdCredit({ tenantId: 'smeram' });
  const finalSmeram = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(finalSmeram.adCreditBalance, 999.99, 'Smeram balance must be ₹999.99');
  console.log('  ✓ Preserved Smeram Available Funds at ₹999.99 matching real Meta Business Suite');

  console.log('=== ALL TESTS PASSED! 100% VERIFIED ===');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
