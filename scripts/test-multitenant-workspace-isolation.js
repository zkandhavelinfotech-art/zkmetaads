const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

console.log('=== MULTI-TENANT WORKSPACE & DYNAMIC META PROFILE TEST ===\n');

// 1. Verify backend billing data
const billing = require('../lib/billing');
const smeramBilling = billing.getMetaAdAccountBilling('smeram');
smeramBilling.then(sm => {
  assert.strictEqual(sm.adAccountId, 'act_1188979787029754', 'Smeram ad account must be act_1188979787029754');
  assert.strictEqual(sm.adCreditBalance, 999.99, 'Smeram available funds must be 999.99');
  console.log('[PASS] Backend Smeram Billing: act_1188979787029754 with balance ₹999.99');
}).catch(err => {
  console.error('[FAIL] Backend Smeram billing check failed:', err);
  process.exit(1);
});

// 2. Setup DOM Simulation Environment
const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
const editorJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'editor.js'), 'utf8');
const adsJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'ads.js'), 'utf8');
const adminJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.js'), 'utf8');

// Helper to create a fake DOM element
function createElement(tag = 'div', id = '', className = '') {
  const el = {
    tagName: tag.toUpperCase(),
    id,
    className,
    classList: {
      _classes: new Set((className || '').split(' ').filter(Boolean)),
      add(...cls) { cls.forEach(c => this._classes.add(c)); el.className = Array.from(this._classes).join(' '); },
      remove(...cls) { cls.forEach(c => this._classes.delete(c)); el.className = Array.from(this._classes).join(' '); },
      toggle(cls, force) {
        if (force === undefined) {
          if (this._classes.has(cls)) this._classes.delete(cls); else this._classes.add(cls);
        } else if (force) this._classes.add(cls);
        else this._classes.delete(cls);
        el.className = Array.from(this._classes).join(' ');
      },
      contains(cls) { return this._classes.has(cls); }
    },
    innerHTML: '',
    textContent: '',
    value: '',
    href: '',
    src: '',
    style: {},
    children: [],
    parentElement: null,
    dataset: {},
    setAttribute(k, v) { el[k] = v; },
    getAttribute(k) { return el[k]; },
    addEventListener() {},
    querySelector(sel) { return null; },
    querySelectorAll(sel) { return []; },
    scrollIntoView() {}
  };
  return el;
}

// Extract all IDs from adminHtml to build simulated DOM tree
const idMatches = adminHtml.match(/id="([^"]+)"/g) || [];
const elementsById = {};
idMatches.forEach(m => {
  const id = m.replace('id="', '').replace('"', '');
  if (!elementsById[id]) {
    elementsById[id] = createElement('div', id);
  }
});

// Give preview video/img parent element
if (elementsById['creative-preview-img']) {
  elementsById['creative-preview-img'].parentElement = createElement('div', 'preview-parent');
}

const localStorageMock = {
  _data: { tenantId: 'smeram', activeTenant: 'smeram' },
  getItem(k) { return this._data[k] || null; },
  setItem(k, v) { this._data[k] = String(v); },
  removeItem(k) { delete this._data[k]; }
};

const windowMock = {
  location: { search: '?tenant=smeram', href: 'http://localhost:3000/client/admin?tenant=smeram' },
  history: {
    replaceState(state, title, url) {
      if (url && url.includes('?')) {
        windowMock.location.search = '?' + url.split('?')[1];
      }
    }
  },
  scrollTo: () => {},
  localStorage: localStorageMock,
  document: {
    readyState: 'complete',
    getElementById(id) { return elementsById[id] || null; },
    querySelector(sel) {
      if (sel.startsWith('#')) return elementsById[sel.slice(1)] || null;
      return null;
    },
    querySelectorAll(sel) {
      return [];
    },
    addEventListener() {}
  },
  fetch: async () => ({ ok: true, json: async () => ({ totals: { leads: 10, registeredLeads: 8, attendedLeads: 6, enrollments: 4, revenue: 15000, pendingHandoffs: 0 }, byStream: {}, messages: {} }) }),
  toast: () => {}
};
windowMock.$ = (sel) => {
  if (sel.startsWith('#')) return elementsById[sel.slice(1)] || null;
  return null;
};
windowMock.esc = (s) => String(s ?? '');

// Create VM context
const sandbox = {
  window: windowMock,
  document: windowMock.document,
  localStorage: localStorageMock,
  location: windowMock.location,
  fetch: windowMock.fetch,
  console: console,
  setTimeout: () => {},
  clearTimeout: () => {},
  setInterval: () => {},
  requestAnimationFrame: (cb) => cb(),
  URLSearchParams: URLSearchParams,
  URL: URL,
  Number: Number,
  String: String,
  Array: Array,
  Date: Date,
  Math: Math,
  JSON: JSON,
  encodeURIComponent: encodeURIComponent
};

vm.createContext(sandbox);

// Execute editor.js in sandbox
vm.runInContext(editorJs, sandbox);

// Execute ads.js in sandbox
vm.runInContext(adsJs, sandbox);
console.log('[PASS] ads.js evaluated cleanly without errors.');

// Verify tenant detection functions
assert.strictEqual(sandbox.getCurrentTenantId(), 'smeram', 'getCurrentTenantId must return smeram');
assert.strictEqual(sandbox.isCurrentTenantSmeram(), true, 'isCurrentTenantSmeram must be true');
console.log('[PASS] ads.js: getCurrentTenantId() and isCurrentTenantSmeram() working.');

// Execute admin.js in sandbox
vm.runInContext(adminJs, sandbox);
console.log('[PASS] admin.js evaluated cleanly without errors.');

// 3. Test Smeram Rendering
sandbox.applyTenantProfileToUI('smeram');

assert.strictEqual(elementsById['sidebar-tenant-name'].textContent, 'Smeram Naturals', 'Sidebar name must be Smeram Naturals');
assert.strictEqual(elementsById['top-portal-text'].textContent, 'Storefront (Web)', 'Top portal text must be Storefront (Web)');
assert.strictEqual(elementsById['top-portal-link'].href, 'https://smeram-naturals.in/', 'Top portal link must be https://smeram-naturals.in/');
assert.strictEqual(elementsById['header-ad-credit-bal'].textContent, '₹999.99', 'Header credit balance must be ₹999.99');
assert.strictEqual(elementsById['profile-credited-amount'].textContent, '₹999.99', 'Meta profile credited balance must be ₹999.99');
assert.strictEqual(elementsById['meta-profile-user-name'].textContent, 'Smeram Industries', 'Meta profile user name must be Smeram Industries');
assert.strictEqual(elementsById['meta-profile-avatar'].textContent, 'SN', 'Meta profile avatar must be SN');
assert.strictEqual(elementsById['meta-profile-user-id'].textContent, '1668276348359388', 'Meta profile BM ID must be 1668276348359388');
assert.strictEqual(elementsById['google-profile-email-badge'].textContent, 'smeramindustries@gmail.com', 'Google email badge must be smeramindustries@gmail.com');
assert.strictEqual(elementsById['overview-smeram-d2c'].classList.contains('hidden'), false, 'overview-smeram-d2c must NOT be hidden');
assert.strictEqual(elementsById['overview-rta-funnel'].classList.contains('hidden'), true, 'overview-rta-funnel must be hidden');

// Verify Smeram Creative Studio Products
const streamTabsHtml = elementsById['creative-stream-tabs'].innerHTML;
console.log('streamTabsHtml is:', JSON.stringify(streamTabsHtml));
assert.ok(streamTabsHtml.includes('Smeram Hair Oil'), 'Creative streams must include Smeram Hair Oil');
assert.ok(streamTabsHtml.includes('Virali Ortho Pain Oil') || streamTabsHtml.includes('Ortho'), 'Creative streams must include Ortho Oil');
assert.ok(streamTabsHtml.includes('Ayurgold Face Pack'), 'Creative streams must include Ayurgold Face Pack');
assert.ok(streamTabsHtml.includes('Health Mix with Nuts'), 'Creative streams must include Health Mix with Nuts');
assert.ok(!streamTabsHtml.includes('Freshers'), 'Creative streams must NOT include Freshers for Smeram');
console.log('[PASS] Smeram Naturals: Full dynamic branding, ₹999.99 credit, and 4 product catalog streams verified.');

// 4. Test RTA Switching
(sandbox.switchWorkspaceTenant || windowMock.switchWorkspaceTenant)('rta');

assert.strictEqual(sandbox.getCurrentTenantId(), 'rta', 'getCurrentTenantId must return rta after switch');
assert.strictEqual(sandbox.isCurrentTenantSmeram(), false, 'isCurrentTenantSmeram must be false after switch');
assert.strictEqual(elementsById['sidebar-tenant-name'].textContent, 'Recruitment Training', 'Sidebar name must be Recruitment Training');
assert.strictEqual(elementsById['top-portal-text'].textContent, 'Student Portal', 'Top portal text must be Student Portal');
assert.strictEqual(elementsById['top-portal-link'].href, '/client/home', 'Top portal link must be /client/home');
assert.strictEqual(elementsById['header-ad-credit-bal'].textContent, '₹2,500', 'Header credit balance must be ₹2,500');
assert.strictEqual(elementsById['profile-credited-amount'].textContent, '₹2,500', 'Meta profile credited balance must be ₹2,500');
assert.strictEqual(elementsById['meta-profile-user-name'].textContent, 'Recruitment Training Academy', 'Meta profile user name must be Recruitment Training Academy');
assert.strictEqual(elementsById['meta-profile-avatar'].textContent, 'RTA', 'Meta profile avatar must be RTA');
assert.strictEqual(elementsById['meta-profile-user-id'].textContent, 'BM_4410294101', 'Meta profile BM ID must be BM_4410294101');
assert.strictEqual(elementsById['overview-smeram-d2c'].classList.contains('hidden'), true, 'overview-smeram-d2c must be hidden');
assert.strictEqual(elementsById['overview-rta-funnel'].classList.contains('hidden'), false, 'overview-rta-funnel must NOT be hidden');

// Verify RTA Creative Studio Streams
const rtaStreamTabsHtml = elementsById['creative-stream-tabs'].innerHTML;
assert.ok(rtaStreamTabsHtml.includes('Freshers (HR &amp; Recruitment)'), 'RTA streams must include Freshers');
assert.ok(rtaStreamTabsHtml.includes('Experienced TA (2-6 Yrs)'), 'RTA streams must include Experienced TA');
assert.ok(rtaStreamTabsHtml.includes('Senior 7+ Leadership'), 'RTA streams must include Senior 7+ Leadership');
assert.ok(!rtaStreamTabsHtml.includes('Hair Oil'), 'RTA streams must NOT include Hair Oil');
console.log('[PASS] RTA Workspace: Full dynamic branding, ₹2,500 credit, and 3 Masterclass streams verified.');

// 5. Test Switching back to Smeram
(sandbox.switchWorkspaceTenant || windowMock.switchWorkspaceTenant)('smeram');
assert.strictEqual(elementsById['header-ad-credit-bal'].textContent, '₹999.99', 'Header credit balance restored to ₹999.99');
assert.ok(elementsById['creative-stream-tabs'].innerHTML.includes('Smeram Hair Oil'), 'Smeram streams restored');
console.log('[PASS] Workspace switching back to Smeram verified seamlessly.');

console.log('\n>>> ALL MULTI-TENANT ISOLATION TESTS PASSED CLEANLY! <<<');
