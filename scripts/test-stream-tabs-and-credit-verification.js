const assert = require('assert');
const fs = require('fs');
const path = require('path');

const adsJsContent = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf8');

console.log('=== Verifying public/ads.js content ===');
assert(adsJsContent.includes('HAIR_OIL'), 'ads.js must contain HAIR_OIL in CREATIVE_MAP');
assert(adsJsContent.includes('ORTHO_OIL'), 'ads.js must contain ORTHO_OIL in CREATIVE_MAP');
assert(adsJsContent.includes('FACE_PACK'), 'ads.js must contain FACE_PACK in CREATIVE_MAP');
assert(adsJsContent.includes('HEALTH_MIX'), 'ads.js must contain HEALTH_MIX in CREATIVE_MAP');
assert(adsJsContent.includes('smeramStreams = [\'HAIR_OIL\', \'ORTHO_OIL\', \'FACE_PACK\', \'HEALTH_MIX\']'), 'ads.js must define smeramStreams');
console.log('✓ CREATIVE_MAP has all 4 E-Commerce Product Catalog streams');

// Mock DOM verification
const mockElements = {
  'creative-stream-tabs': { innerHTML: '', querySelectorAll: () => [] },
  'camp-active-stream-badge': { innerHTML: '', textContent: '' },
  'header-ad-credit-bal': { textContent: '' },
  'header-ad-spending-cap': { textContent: '' },
  'header-meta-account-pill': { innerHTML: '' },
  'popover-ad-credit-balance': { textContent: '' },
  'popover-ad-spending-limit': { textContent: '' },
  'popover-payment-methods': { textContent: '' },
  'panel-ad-balance-text': { textContent: '' },
  'profile-credited-amount': { textContent: '' },
  'kpi-credited-ad-amount': { textContent: '' },
  'current-asset-id': { textContent: '' },
  'btn-ratio-9x16': { className: '' },
  'btn-ratio-1x1': { className: '' },
  'creative-preview-img': { parentElement: { innerHTML: '' } }
};

const dom = {
  getElementById: (id) => mockElements[id] || { textContent: '', innerHTML: '', style: {} },
  querySelector: (sel) => null,
  querySelectorAll: () => [],
  addEventListener: () => {}
};

// Create sandbox
const sandbox = {
  $: (sel) => null,
  document: dom,
  window: { addEventListener: () => {}, location: { search: '?tenant=smeram' } },
  localStorage: { getItem: (k) => k === 'tenantId' ? 'smeram' : null, setItem: () => {} },
  currentTenant: 'smeram',
  api: async () => ({}),
  toast: () => {},
  esc: (s) => s,
  console: console,
  URLSearchParams: URLSearchParams
};

const runInSandbox = new Function('$', 'document', 'window', 'localStorage', 'currentTenant', 'api', 'toast', 'esc', 'console', 'URLSearchParams', adsJsContent);
runInSandbox(sandbox.$, sandbox.document, sandbox.window, sandbox.localStorage, sandbox.currentTenant, sandbox.api, sandbox.toast, sandbox.esc, sandbox.console, sandbox.URLSearchParams);

console.log('\n=== Testing Smeram Workspace Rendering ===');
sandbox.window.syncTenantPopoverBilling('smeram');
sandbox.window.adsRenderCreatives();

console.log('Header Ad Credit Balance:', mockElements['header-ad-credit-bal'].textContent);
assert.strictEqual(mockElements['header-ad-credit-bal'].textContent, '₹999.99', 'Header credit must be ₹999.99 for Smeram');
console.log('Header Meta Account Pill:', mockElements['header-meta-account-pill'].innerHTML);
assert(mockElements['header-meta-account-pill'].innerHTML.includes('1188979787029754'), 'Must show Smeram Ad Account ID');

console.log('\nGenerated Stream Tabs for Smeram:');
console.log(mockElements['creative-stream-tabs'].innerHTML);
assert(mockElements['creative-stream-tabs'].innerHTML.includes('HAIR_OIL'), 'Smeram tabs must contain HAIR_OIL');
assert(mockElements['creative-stream-tabs'].innerHTML.includes('ORTHO_OIL'), 'Smeram tabs must contain ORTHO_OIL');
assert(mockElements['creative-stream-tabs'].innerHTML.includes('FACE_PACK'), 'Smeram tabs must contain FACE_PACK');
assert(mockElements['creative-stream-tabs'].innerHTML.includes('HEALTH_MIX'), 'Smeram tabs must contain HEALTH_MIX');
assert(!mockElements['creative-stream-tabs'].innerHTML.includes('FRESHER'), 'Smeram tabs must NEVER contain FRESHER (Zero RTA leakage)');

console.log('\n=== Testing RTA Workspace Rendering ===');
sandbox.window.location.search = '?tenant=rta';
sandbox.currentTenant = 'rta';
sandbox.window.currentTenant = 'rta';
sandbox.window.syncTenantPopoverBilling('rta');
sandbox.window.adsRenderCreatives();

console.log('Header Ad Credit Balance:', mockElements['header-ad-credit-bal'].textContent);
assert.strictEqual(mockElements['header-ad-credit-bal'].textContent, '₹2,500', 'Header credit must be ₹2,500 for RTA');

console.log('\nGenerated Stream Tabs for RTA:');
console.log(mockElements['creative-stream-tabs'].innerHTML);
assert(mockElements['creative-stream-tabs'].innerHTML.includes('FRESHER'), 'RTA tabs must contain FRESHER');
assert(mockElements['creative-stream-tabs'].innerHTML.includes('EXPERIENCED'), 'RTA tabs must contain EXPERIENCED');
assert(mockElements['creative-stream-tabs'].innerHTML.includes('SENIOR'), 'RTA tabs must contain SENIOR');
assert(!mockElements['creative-stream-tabs'].innerHTML.includes('HAIR_OIL'), 'RTA tabs must NEVER contain HAIR_OIL (Zero Smeram leakage)');

console.log('\n======================================================');
console.log('ALL VERIFICATION CHECKS PASSED PERFECTLY (100% PROVEN)');
console.log('======================================================');
