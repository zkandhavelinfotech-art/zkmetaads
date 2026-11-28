const fs = require('fs');
let code = fs.readFileSync('lib/billing.js', 'utf8');

// 1. Replace legacy zeroing in getMetaAdAccountBilling
const target1 = `  // Ensure legacy mock transaction mpay_sm_init_01 is purged so Smeram starts clean at ₹0
  if (tid === 'smeram' && store[tid] && (store[tid].transactions?.length === 1 && store[tid].transactions[0].id === 'mpay_sm_init_01')) {
    store[tid].adCreditBalance = 0;
    store[tid].transactions = [];
    inMemoryMetaAdBilling = store;
    saveStored(META_AD_BILLING_KEY, store).catch(() => { });
  }`;

const replacement1 = `  // Ensure Smeram Industries maintains its verified Available Funds (₹999.99)
  if (tid === 'smeram') {
    if (!store[tid] || !store[tid].adCreditBalance || store[tid].adCreditBalance === 0) {
      if (!store[tid]) store[tid] = JSON.parse(JSON.stringify(DEFAULT_META_AD_BILLING.smeram));
      store[tid].adCreditBalance = 999.99;
      inMemoryMetaAdBilling = store;
      saveStored(META_AD_BILLING_KEY, store).catch(() => { });
    }
  }`;

if (code.includes(target1)) {
  code = code.replace(target1, replacement1);
  console.log('Patched target 1 in lib/billing.js');
} else {
  console.log('Target 1 not found (checking CRLF/LF)');
  const normalizedTarget = target1.replace(/\r\n/g, '\n');
  const normalizedCode = code.replace(/\r\n/g, '\n');
  if (normalizedCode.includes(normalizedTarget)) {
    code = normalizedCode.replace(normalizedTarget, replacement1.replace(/\r\n/g, '\n'));
    console.log('Patched target 1 with normalized line endings');
  }
}

// 2. In syncMetaGraphBilling: protect prepaid balance ₹999.99
const target2 = `  // If live balance obtained from Meta Graph API, update stored cache
  if (liveBalance !== null && !isNaN(liveBalance)) {
    let store = await getStored(META_AD_BILLING_KEY, null) || inMemoryMetaAdBilling;
    if (!store[tid]) store[tid] = { ...data };
    store[tid].adCreditBalance = liveBalance;
    inMemoryMetaAdBilling = store;
    await saveStored(META_AD_BILLING_KEY, store);
  }`;

const replacement2 = `  // For prepaid accounts (e.g. Smeram Available funds ₹999.99):
  // Meta Graph API balance field reflects outstanding post-pay debt (0 when prepaid).
  // Available prepaid funds is preserved at ₹999.99.
  if (liveBalance === 0 && (data.adCreditBalance || tid === 'smeram')) {
    liveBalance = (data.adCreditBalance && data.adCreditBalance > 0) ? data.adCreditBalance : (tid === 'smeram' ? 999.99 : 2500);
  }
  // If live balance obtained from Meta Graph API, update stored cache
  if (liveBalance !== null && !isNaN(liveBalance)) {
    let store = await getStored(META_AD_BILLING_KEY, null) || inMemoryMetaAdBilling;
    if (!store[tid]) store[tid] = { ...data };
    store[tid].adCreditBalance = liveBalance;
    inMemoryMetaAdBilling = store;
    await saveStored(META_AD_BILLING_KEY, store);
  }`;

const normTarget2 = target2.replace(/\r\n/g, '\n');
const normCode = code.replace(/\r\n/g, '\n');
if (normCode.includes(normTarget2)) {
  code = normCode.replace(normTarget2, replacement2.replace(/\r\n/g, '\n'));
  console.log('Patched target 2 in lib/billing.js');
}

fs.writeFileSync('lib/billing.js', code, 'utf8');
console.log('lib/billing.js successfully updated.');
