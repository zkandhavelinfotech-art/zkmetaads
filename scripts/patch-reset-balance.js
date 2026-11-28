const fs = require('fs');

// Update lib/billing.js
let b = fs.readFileSync('lib/billing.js', 'utf8');
const oldFunc = /async function resetMetaAdCredit\(\{ tenantId = 'smeram' \} = \{\}\) \{[\s\S]*?return \{ success: true, tenantId: tid, adCreditBalance: 0 \};\s*\}/;
const newFunc = `async function resetMetaAdCredit({ tenantId = 'smeram', targetBalance = null } = {}) {
  const tid = (tenantId || 'smeram').toLowerCase() === 'rta' ? 'rta' : 'smeram';
  let store = await getStored(META_AD_BILLING_KEY, null);
  if (!store || !store[tid]) {
    store = inMemoryMetaAdBilling;
  }
  const defaultBal = DEFAULT_META_AD_BILLING[tid]?.adCreditBalance ?? (tid === 'smeram' ? 999.99 : 2500);
  const bal = (targetBalance !== null && typeof targetBalance === 'number') ? targetBalance : defaultBal;
  store[tid].adCreditBalance = bal;
  store[tid].transactions = [];
  inMemoryMetaAdBilling = store;
  await saveStored(META_AD_BILLING_KEY, store);
  return { success: true, tenantId: tid, adCreditBalance: bal };
}`;

b = b.replace(oldFunc, newFunc);
fs.writeFileSync('lib/billing.js', b, 'utf8');
console.log('lib/billing.js updated.');

// Update test-meta-business-suite-and-credited-amount.js
let t = fs.readFileSync('scripts/test-meta-business-suite-and-credited-amount.js', 'utf8');
const oldTest6 = /\/\/ Restore Smeram balance back to official Meta Available Funds[\s\S]*?console\.log\('  ✓ Preserved Smeram Available Funds at ₹999\.99 matching real Meta Business Suite'\);/;
const newTest6 = `// Reset Smeram balance back to official Meta Available Funds (₹999.99)
  await billing.resetMetaAdCredit({ tenantId: 'smeram' });
  const finalSmeram = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(finalSmeram.adCreditBalance, 999.99, 'Smeram balance must be ₹999.99');
  console.log('  ✓ Preserved Smeram Available Funds at ₹999.99 matching real Meta Business Suite');`;

t = t.replace(oldTest6, newTest6);
fs.writeFileSync('scripts/test-meta-business-suite-and-credited-amount.js', t, 'utf8');
console.log('test-meta-business-suite-and-credited-amount.js updated.');
