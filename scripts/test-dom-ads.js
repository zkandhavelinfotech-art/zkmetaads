const fs = require('fs');
const path = require('path');

// Read public/admin.html to find all IDs in data-panel="ads"
const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');

// Build mock DOM elements
const elements = {};
function getOrCreate(id) {
  if (!elements[id]) {
    elements[id] = {
      id,
      className: '',
      classList: {
        _classes: new Set(),
        add(c) { this._classes.add(c); },
        remove(c) { this._classes.delete(c); },
        contains(c) { return this._classes.has(c); },
        toggle(c, v) { if (v === undefined) v = !this.contains(c); if (v) this.add(c); else this.remove(c); return v; }
      },
      style: {},
      dataset: {},
      innerHTML: '',
      textContent: '',
      children: [],
      childNodes: [],
      querySelectorAll() { return []; },
      querySelector() { return null; },
      addEventListener() {},
      removeEventListener() {},
      getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100 }; }
    };
  }
  return elements[id];
}

// Extract ids from adminHtml
const idMatches = adminHtml.match(/id="([^"]+)"/g) || [];
idMatches.forEach(m => {
  const id = m.replace(/id="([^"]+)"/, '$1');
  getOrCreate(id);
});

// Setup global mock
global.window = global;
global.document = {
  getElementById(id) { return getOrCreate(id); },
  querySelector(sel) {
    if (sel.startsWith('#')) return getOrCreate(sel.slice(1));
    if (sel.startsWith('[data-panel="')) return getOrCreate(sel.match(/data-panel="([^"]+)"/)[1]);
    return getOrCreate(sel.replace(/[^a-zA-Z0-9_-]/g, '_'));
  },
  querySelectorAll(sel) {
    return [];
  },
  createElement(tag) { return getOrCreate(tag + '_' + Math.random()); },
  addEventListener() {},
  removeEventListener() {},
  body: getOrCreate('body'),
  documentElement: getOrCreate('html')
};
global.$ = global.document.querySelector;
global.localStorage = { getItem: () => 'smeram', setItem: () => {} };
global.location = { search: '?tenant=smeram' };
global.toast = (msg) => console.log('TOAST:', msg);
global.api = async (url) => {
  console.log('API call:', url);
  return { streams: {}, options: {}, plans: {}, defaults: {}, campaigns: [] };
};
global.fetch = async (url) => {
  console.log('FETCH call:', url);
  return {
    ok: true,
    json: async () => ({ campaigns: [] })
  };
};

console.log('Loading ads.js...');
try {
  require('../public/ads.js');
  console.log('ads.js loaded successfully!');

  // Set tenant to smeram
  global.currentTenant = 'smeram';
  global.getCurrentTenantId = () => 'smeram';
  global.isCurrentTenantSmeram = () => true;

  console.log('Calling loadAds()...');
  global.loadAds().then(() => {
    console.log('loadAds() completed successfully!');
    console.log('ads-wizard-container innerHTML length:', elements['ads-wizard-container'].innerHTML.length);
    console.log('ads-campaigns-section innerHTML length:', elements['ads-campaigns-section'].innerHTML.length);
    console.log('ads-campaigns-section classList:', Array.from(elements['ads-campaigns-section'].classList._classes));
    console.log('ads-wizard-container classList:', Array.from(elements['ads-wizard-container'].classList._classes));
  }).catch(err => {
    console.error('loadAds() error:', err);
  });
} catch (e) {
  console.error('ads.js load error:', e);
}
