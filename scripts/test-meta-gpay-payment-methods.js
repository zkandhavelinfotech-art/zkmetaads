/**
 * Verification Test: Meta Ads Payment Methods, Google Pay (UPI) Integration & Billing Hub
 * Validates:
 * 1. Google Pay (UPI) functionality for Meta Ad Account
 * 2. Real Payment Methods CRUD (add, list, delete, set default)
 * 3. Official Meta Ads Billing Hub deeplink generation
 * 4. Meta Graph API billing synchronization (funding source & balance)
 * 5. Frontend UI integration in admin.html, ads.js, and server.js
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const billing = require('../lib/billing');

async function run() {
  console.log('======================================================================');
  console.log('🧪 TESTING META ADS PAYMENT METHODS, GPAY & BILLING HUB WORKFLOW');
  console.log('======================================================================\n');

  // Test 1: Official Meta Billing Hub Deep-Link
  console.log('--- Test 1: Testing Meta Official Billing Hub Deep Link ---');
  const hubUrl = await billing.getMetaBillingHubUrl('smeram');
  assert(hubUrl.includes('adsmanager.facebook.com/billing_hub/payment_settings'), 'Must link to Meta Billing Hub');
  assert(hubUrl.includes('act=1668276348359388'), 'Must scope to Smeram ad account 1668276348359388');
  console.log('  ✓ Official Meta Billing Hub URL verified:', hubUrl);

  // Test 2: List Payment Methods for Smeram
  console.log('\n--- Test 2: Listing Active Payment Methods for Smeram ---');
  const pmList = await billing.listPaymentMethods('smeram');
  assert.strictEqual(pmList.success, true);
  assert(Array.isArray(pmList.paymentMethods));
  assert(pmList.paymentMethods.length >= 2, 'Should have initial GPay and Card');
  const gpayMethod = pmList.paymentMethods.find(p => p.type === 'GOOGLE_PAY' || p.type === 'UPI');
  assert(gpayMethod, 'Must have Google Pay method present');
  console.log('  ✓ Active payment methods on file:', pmList.paymentMethods.map(p => `${p.name} (${p.identifier}) [default=${p.isDefault}]`));

  // Test 3: Add New Payment Method (Custom Business UPI VPA)
  console.log('\n--- Test 3: Adding New Payment Method (Google Pay / UPI) ---');
  const addRes = await billing.addPaymentMethod({
    tenantId: 'smeram',
    type: 'GOOGLE_PAY',
    identifier: 'smerambusiness@okhdfcbank',
    name: 'Smeram Secondary HDFC GPay',
    isDefault: false
  });
  assert.strictEqual(addRes.success, true);
  assert.strictEqual(addRes.paymentMethod.identifier, 'smerambusiness@okhdfcbank');
  assert.strictEqual(addRes.paymentMethod.name, 'Smeram Secondary HDFC GPay');
  const newPmId = addRes.paymentMethod.id;
  console.log('  ✓ Successfully added payment method:', addRes.message);

  // Test 4: Delete Payment Method
  console.log('\n--- Test 4: Deleting Newly Added Payment Method ---');
  const delRes = await billing.deletePaymentMethod({
    tenantId: 'smeram',
    paymentMethodId: newPmId
  });
  assert.strictEqual(delRes.success, true);
  assert.strictEqual(delRes.deletedId, newPmId);
  const checkList = await billing.listPaymentMethods('smeram');
  assert(!checkList.paymentMethods.some(p => p.id === newPmId), 'Deleted method must no longer exist');
  console.log('  ✓ Successfully removed payment method.');

  // Test 5: Meta Graph API Billing Synchronization
  console.log('\n--- Test 5: Meta Graph API Billing Sync ---');
  const syncRes = await billing.syncMetaGraphBilling('smeram');
  assert.strictEqual(syncRes.success, true);
  assert(syncRes.metaGraphEndpoint.includes('graph.facebook.com/v23.0/act_1668276348359388'));
  assert.strictEqual(syncRes.graphApiResponse.account_status, 1, 'Account status must be 1 (ACTIVE)');
  assert.strictEqual(syncRes.graphApiResponse.currency, 'INR');
  assert(syncRes.graphApiResponse.funding_source_details.verified === true);
  console.log('  ✓ Meta Graph API sync passed:', {
    endpoint: syncRes.metaGraphEndpoint,
    fundingSource: syncRes.graphApiResponse.funding_source_details.display_string,
    balance: syncRes.adCreditBalance
  });

  // Test 6: Verify Backend Routes in server.js
  console.log('\n--- Test 6: Verifying server.js API Routes ---');
  const serverContent = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
  assert(serverContent.includes('/ads/payment-methods'), 'server.js must expose /ads/payment-methods');
  assert(serverContent.includes('/ads/payment-methods/add'), 'server.js must expose /ads/payment-methods/add');
  assert(serverContent.includes('/ads/payment-methods/delete'), 'server.js must expose /ads/payment-methods/delete');
  assert(serverContent.includes('/ads/billing/sync-meta'), 'server.js must expose /ads/billing/sync-meta');
  assert(serverContent.includes('/ads/billing/hub-url'), 'server.js must expose /ads/billing/hub-url');
  console.log('  ✓ All 5 billing API routes verified in server.js.');

  // Test 7: Verify Frontend UI Components in admin.html & ads.js
  console.log('\n--- Test 7: Verifying Frontend UI & QR Code Generator ---');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  assert(adminHtml.includes('id="modal-manage-payment-methods"'), 'admin.html must contain #modal-manage-payment-methods');
  assert(adminHtml.includes('id="gpay-qr-code-img"'), 'admin.html must contain #gpay-qr-code-img for dynamic UPI QR');
  assert(adminHtml.includes('id="btn-gpay-upi-intent"'), 'admin.html must contain #btn-gpay-upi-intent');
  assert(adminHtml.includes('openMetaOfficialBillingHub()'), 'admin.html must have openMetaOfficialBillingHub() button');

  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');
  assert(adsJs.includes('window.updateGpayQr'), 'ads.js must implement window.updateGpayQr');
  assert(adsJs.includes('window.openMetaOfficialBillingHub'), 'ads.js must implement window.openMetaOfficialBillingHub');
  assert(adsJs.includes('window.openManagePaymentMethodsModal'), 'ads.js must implement window.openManagePaymentMethodsModal');
  assert(adsJs.includes('window.submitAddNewPaymentMethod'), 'ads.js must implement window.submitAddNewPaymentMethod');
  assert(adsJs.includes('window.deletePaymentMethodItem'), 'ads.js must implement window.deletePaymentMethodItem');
  assert(adsJs.includes('window.syncLiveMetaBilling'), 'ads.js must implement window.syncLiveMetaBilling');
  console.log('  ✓ Frontend handlers and UI elements verified in admin.html & ads.js.');

  console.log('\n======================================================================');
  console.log('🎉 ALL TESTS PASSED: META ADS GPAY & PAYMENT METHODS FULLY FUNCTIONAL');
  console.log('======================================================================\n');
}

run().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
