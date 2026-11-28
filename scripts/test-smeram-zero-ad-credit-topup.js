/**
 * Verification Test: Smeram Naturals Zero Initial Ad Credit & ₹1,000 Top-Up Workflow
 * Requirement:
 * 1. Smeram Naturals client available ad credit starts at strictly ₹0
 * 2. When client adds credit of ₹1,000 via Google Pay / Card and payment succeeds:
 *    - Finally available ad credit becomes strictly ₹1,000 (0 + 1,000 = 1,000)
 *    - Receipts ledger records the top-up transaction with status CREDITED
 * 3. Frontend admin.html, ads.js, and admin.js are verified for initial ₹0 and dynamic updates.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const billing = require('../lib/billing');

async function runTest() {
  console.log('===============================================================');
  console.log('🧪 TESTING SMERAM NATURALS ZERO AD CREDIT & ₹1,000 TOP-UP');
  console.log('===============================================================\n');

  // Step 1: Ensure Smeram starts at ₹0
  console.log('Step 1: Resetting & verifying Smeram starts at ₹0 Available Ad Credit...');
  await billing.resetMetaAdCredit({ tenantId: 'smeram' });
  const initialBilling = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(initialBilling.tenantId, 'smeram', 'Tenant must be smeram');
  assert.strictEqual(initialBilling.adCreditBalance, 0, 'Smeram Available Ad Credit must start at strictly ₹0');
  assert.strictEqual(initialBilling.transactions.length, 0, 'Smeram transaction ledger must start empty with 0 mock charges');
  console.log('  ✓ Verified: Smeram Naturals Available Ad Credit is ₹0 (Transactions: 0).');

  // Step 2: Add ₹1,000 Ad Credit via Google Pay
  console.log('\nStep 2: Adding ₹1,000 Ad Credit via Google Pay (smeram@okaxis)...');
  const topUpResult = await billing.addMetaAdCredit({
    tenantId: 'smeram',
    amount: 1000,
    paymentMethod: 'GOOGLE_PAY',
    upiId: 'smeram@okaxis'
  });

  assert.strictEqual(topUpResult.success, true, 'Payment must succeed');
  assert.strictEqual(topUpResult.creditedAmount, 1000, 'Credited amount must be ₹1,000');
  assert.strictEqual(topUpResult.newBalance, 1000, 'New available balance must be strictly ₹1,000 (0 + 1000 = 1000)');
  assert.strictEqual(topUpResult.transaction.status, 'CREDITED', 'Transaction status must be CREDITED');
  assert.strictEqual(topUpResult.transaction.amount, 1000, 'Transaction amount must be 1000');
  console.log('  ✓ Payment Success! Top-up message: ' + topUpResult.message);
  console.log('  ✓ Finally Available Ad Credit: ₹' + topUpResult.newBalance.toLocaleString('en-IN'));

  // Step 3: Verify Persistence
  console.log('\nStep 3: Checking persistent billing state for Smeram...');
  const updatedBilling = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(updatedBilling.adCreditBalance, 1000, 'Persistent Available Ad Credit must be ₹1,000');
  assert.strictEqual(updatedBilling.transactions.length, 1, 'Should have 1 recorded payment receipt');
  console.log('  ✓ Verified persistent state: ₹1,000 available across sessions.');

  // Step 4: Verify Frontend UI Defaults in admin.html, ads.js, admin.js
  console.log('\nStep 4: Verifying frontend UI files for ₹0 initial and ₹1,000 default...');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert(adminHtml.includes('id="panel-ad-balance-text" class="text-white font-bold font-mono">₹0</span>'), 'admin.html panel must show ₹0');
  assert(adminHtml.includes('id="header-ad-credit-bal" class="text-emerald-300 font-bold">₹0</strong>'), 'admin.html header must show ₹0');
  assert(adminHtml.includes('id="popover-ad-credit-balance" class="text-white font-bold font-mono">₹0</span>'), 'admin.html popover must show ₹0');
  assert(adminHtml.includes('id="modal-current-credit-badge" class="font-extrabold text-emerald-400 font-mono text-sm">₹0</div>'), 'admin.html modal badge must show ₹0');
  assert(adminHtml.includes('value="1000"'), 'admin.html top-up modal must default to ₹1,000');

  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');
  assert(adsJs.includes('adCreditBalance: 0'), 'ads.js cache must start Smeram at 0');
  assert(adsJs.includes('setAdCreditAmount(1000)'), 'ads.js must default modal to 1000');

  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');
  assert(adminJs.includes('smBal = (window.metaAdBalance?.smeram ?? 0)'), 'admin.js must default Smeram balance to 0');
  console.log('  ✓ Frontend UI verified: All UI cards, popovers, badges start at ₹0 and default to ₹1,000 top-up.');

  console.log('\n===============================================================');
  console.log('✅ ALL CHECKS PASSED: Available Ad Credit starts at ₹0, finally ₹1,000 upon adding ₹1,000!');
  console.log('===============================================================\n');
}

runTest().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
