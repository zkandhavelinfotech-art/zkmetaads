// test-ad-credit-and-payments.js
// Validates Meta Ad Credit top-up (Google Pay / Debit Card), Spending Limit line, and tenant isolation

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const billing = require('../lib/billing');

async function runTests() {
  console.log('--- Step 1: Testing Meta Ad Account Billing for Smeram Naturals ---');
  const smeramBilling = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(smeramBilling.tenantId, 'smeram');
  assert(smeramBilling.adAccountId === 'act_1668276348359388' || smeramBilling.adAccountId === 'act_894120583194012');
  assert.strictEqual(smeramBilling.currentSpend, 0, 'Smeram debit card spend must be ₹0.00 in demo/draft mode');
  assert.strictEqual(smeramBilling.spendingLimit, 50000, 'Default monthly limit should be ₹50,000');
  assert.strictEqual(smeramBilling.adCreditBalance, 0, 'Smeram initial ad credit balance should start at ₹0');
  assert.strictEqual(smeramBilling.paymentMethods.length, 2, 'Must have Google Pay UPI and Visa Card');
  console.log('✔ Smeram billing profile passed:', {
    credit: smeramBilling.adCreditBalance,
    limit: smeramBilling.spendingLimit,
    spend: smeramBilling.currentSpend,
    headroom: smeramBilling.headroomRemaining,
    paymentMethods: smeramBilling.paymentMethods.map(p => p.identifier)
  });

  console.log('\n--- Step 2: Testing Adding Ad Credit via Google Pay ---');
  const prevBalance = smeramBilling.adCreditBalance;
  const topUpResult = await billing.addMetaAdCredit({
    tenantId: 'smeram',
    amount: 2500,
    paymentMethod: 'GOOGLE_PAY',
    upiId: 'smeram@okaxis'
  });
  assert.strictEqual(topUpResult.success, true);
  assert.strictEqual(topUpResult.newBalance, prevBalance + 2500);
  assert(topUpResult.transaction.id.startsWith('mpay_'));
  assert(topUpResult.transaction.method.includes('Google Pay'));
  console.log('✔ Add Ad Credit passed! New balance: ₹' + topUpResult.newBalance);

  console.log('\n--- Step 3: Testing Updating Spending Limit ---');
  const limitResult = await billing.updateMetaSpendingLimit({
    tenantId: 'smeram',
    limit: 75000
  });
  assert.strictEqual(limitResult.success, true);
  assert.strictEqual(limitResult.spendingLimit, 75000);
  const updatedSmeram = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(updatedSmeram.spendingLimit, 75000);
  assert.strictEqual(updatedSmeram.headroomRemaining, 75000);
  console.log('✔ Spending limit updated to ₹75,000 passed!');

  console.log('\n--- Step 4: Testing RTA Isolation & Billing Profile ---');
  const rtaBilling = await billing.getMetaAdAccountBilling('rta');
  assert.strictEqual(rtaBilling.tenantId, 'rta');
  assert.strictEqual(rtaBilling.adAccountId, 'act_102938475610293');
  assert.strictEqual(rtaBilling.currentSpend, 13594, 'RTA live demo spend should be ₹13,594');
  assert.strictEqual(rtaBilling.spendingLimit, 50000);
  assert.strictEqual(rtaBilling.headroomRemaining, 36406);
  assert.strictEqual(rtaBilling.spendPercentage, 27.2);
  console.log('✔ RTA billing profile passed (27.2% Used, ₹36,406 headroom, spend ₹13,594)');

  console.log('\n--- Step 5: Testing HTML & Modal Elements in admin.html ---');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf-8');
  assert(adminHtml.includes('id="popover-ad-credit-balance"'), 'admin.html must contain popover-ad-credit-balance');
  assert(adminHtml.includes('id="popover-ad-spending-limit"'), 'admin.html must contain popover-ad-spending-limit');
  assert(adminHtml.includes('id="popover-payment-methods"'), 'admin.html must contain popover-payment-methods');
  assert(adminHtml.includes('id="ad-credit-modal"'), 'admin.html must contain ad-credit-modal');
  assert(adminHtml.includes('id="adjust-limit-modal"'), 'admin.html must contain adjust-limit-modal');
  assert(adminHtml.includes('openAddAdCreditModal'), 'admin.html must bind openAddAdCreditModal');
  assert(adminHtml.includes('openAdjustSpendingLimitModal'), 'admin.html must bind openAdjustSpendingLimitModal');
  console.log('✔ admin.html modals and popover triggers verified!');

  console.log('\n--- Step 6: Testing Client JS Modal Handlers in ads.js ---');
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf-8');
  assert(adsJs.includes('window.openAddAdCreditModal'), 'ads.js must define openAddAdCreditModal');
  assert(adsJs.includes('window.submitAddAdCredit'), 'ads.js must define submitAddAdCredit');
  assert(adsJs.includes('window.openAdjustSpendingLimitModal'), 'ads.js must define openAdjustSpendingLimitModal');
  assert(adsJs.includes('window.submitAdjustSpendingLimit'), 'ads.js must define submitAdjustSpendingLimit');
  assert(adsJs.includes('window.syncTenantPopoverBilling'), 'ads.js must define syncTenantPopoverBilling');
  console.log('✔ ads.js functions verified!');

  console.log('\n=========================================');
  console.log('ALL AD CREDIT & PAYMENT TESTS PASSED (6/6)');
  console.log('=========================================');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
