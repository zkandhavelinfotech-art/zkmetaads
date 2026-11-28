const assert = require('assert');
const fs = require('fs');
const path = require('path');
const billing = require('../lib/billing');

async function runCreditLimitTests() {
  console.log('=== STARTING CREDIT LIMIT & PRESETS TEST SUITE ===\n');

  // TEST 1: Backend minimum credit limit and updateSpendingLimit
  console.log('1. Testing minimum credit limit update on backend...');
  const limit500 = await billing.updateMetaSpendingLimit({ tenantId: 'smeram', limit: 500 });
  assert.strictEqual(limit500.success, true);
  assert.strictEqual(limit500.spendingLimit, 500);
  console.log('  ✓ Minimum spending limit ₹500 successfully accepted');

  const limit1500 = await billing.updateMetaSpendingLimit({ tenantId: 'smeram', limit: 1500 });
  assert.strictEqual(limit1500.spendingLimit, 1500);
  console.log('  ✓ Preset spending limit ₹1,500 successfully accepted');

  const limit2500 = await billing.updateMetaSpendingLimit({ tenantId: 'smeram', limit: 2500 });
  assert.strictEqual(limit2500.spendingLimit, 2500);
  console.log('  ✓ Preset spending limit ₹2,500 successfully accepted');

  const limit5000 = await billing.updateMetaSpendingLimit({ tenantId: 'smeram', limit: 5000 });
  assert.strictEqual(limit5000.spendingLimit, 5000);
  console.log('  ✓ Preset spending limit ₹5,000 successfully accepted');

  // Sub-500 floor validation
  const limitFloor = await billing.updateMetaSpendingLimit({ tenantId: 'smeram', limit: 100 });
  assert.strictEqual(limitFloor.spendingLimit, 500, 'Values below 500 must clamp to minimum ₹500');
  console.log('  ✓ Floor clamp to minimum ₹500 verified');

  // TEST 2: Backend addMetaAdCredit minimum
  console.log('\n2. Testing minimum ad credit top-up on backend...');
  const credit500 = await billing.addMetaAdCredit({ tenantId: 'smeram', amount: 500 });
  assert.strictEqual(credit500.success, true);
  assert.strictEqual(credit500.creditedAmount, 500);
  console.log('  ✓ Minimum top-up amount ₹500 successfully credited');

  // TEST 3: Verify admin.html UI controls
  console.log('\n3. Verifying frontend UI presets and quick-add controls in admin.html...');
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');

  // Top-Up modal presets and increment buttons
  assert(adminHtml.includes('incrementAdCreditAmount(500)'), 'Must have +500 quick add button for top-up');
  assert(adminHtml.includes('incrementAdCreditAmount(1000)'), 'Must have +1000 quick add button for top-up');
  assert(adminHtml.includes('setAdCreditAmount(500)'), 'Must have ₹500 preset button');
  assert(adminHtml.includes('setAdCreditAmount(1000)'), 'Must have ₹1,000 preset button');
  assert(adminHtml.includes('setAdCreditAmount(1500)'), 'Must have ₹1,500 preset button');
  assert(adminHtml.includes('setAdCreditAmount(2000)'), 'Must have ₹2,000 preset button');
  assert(adminHtml.includes('setAdCreditAmount(2500)'), 'Must have ₹2,500 preset button');
  assert(adminHtml.includes('setAdCreditAmount(5000)'), 'Must have ₹5,000 preset button');
  assert(adminHtml.includes('min="500"'), 'Top-up amount input must specify min="500"');
  console.log('  ✓ All 6 preset chips (500, 1000, 1500, 2000, 2500, 5000) & quick-adds (+500, +1000) verified in Top-Up Modal');

  // Spending limit modal presets and increment buttons
  assert(adminHtml.includes('incrementSpendingLimitAmount(500)'), 'Must have +500 quick add button for spending limit');
  assert(adminHtml.includes('incrementSpendingLimitAmount(1000)'), 'Must have +1000 quick add button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(500)'), 'Must have ₹500 preset button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(1000)'), 'Must have ₹1,000 preset button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(1500)'), 'Must have ₹1,500 preset button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(2000)'), 'Must have ₹2,000 preset button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(2500)'), 'Must have ₹2,500 preset button for spending limit');
  assert(adminHtml.includes('setSpendingLimitAmount(5000)'), 'Must have ₹5,000 preset button for spending limit');
  console.log('  ✓ All 6 preset chips & quick-adds verified in Adjust Credit Limit Modal');

  // TEST 4: Verify ads.js JavaScript functions
  console.log('\n4. Verifying ads.js functions...');
  const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');
  assert(adsJs.includes('window.setAdCreditAmount = function'), 'ads.js must define setAdCreditAmount');
  assert(adsJs.includes('window.incrementAdCreditAmount = function'), 'ads.js must define incrementAdCreditAmount');
  assert(adsJs.includes('window.setSpendingLimitAmount = function'), 'ads.js must define setSpendingLimitAmount');
  assert(adsJs.includes('window.incrementSpendingLimitAmount = function'), 'ads.js must define incrementSpendingLimitAmount');
  console.log('  ✓ All credit limit and preset handler functions verified in ads.js');

  console.log('\n=== ALL CREDIT LIMIT PRESET TESTS PASSED SUCCESSFULLY! ===');
}

runCreditLimitTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
