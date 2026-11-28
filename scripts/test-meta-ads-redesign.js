// test-meta-ads-redesign.js
// Validates the redesigned Meta Ads Manager UI/UX architecture

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('--- Step 1: Validating Redesigned Command Header in admin.html ---');
const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf-8');

assert(adminHtml.includes('id="header-meta-account-pill"'), 'Header must have account pill badge');
assert(adminHtml.includes('id="header-ad-credit-bal"'), 'Header must show quick Ad Credit balance widget');
assert(adminHtml.includes('id="header-ad-spending-cap"'), 'Header must show quick Spend Limit cap widget');
assert(adminHtml.includes('id="ads-save-campaign"'), 'Header must have primary + Create Ad CTA');
assert(adminHtml.includes('id="ads-open-demo"'), 'Header must have Demo Test CTA');
console.log('✔ Modern Executive Command Header verified!');

console.log('\n--- Step 2: Validating Streamlined Single-Row Tabs in admin.html ---');
assert(adminHtml.includes('id="ads-sub-tabs"'), 'Must have subtabs container');
assert(adminHtml.includes('data-subtab="list"'), 'Must have Campaigns tab');
assert(adminHtml.includes('data-subtab="wizard"'), 'Must have Ad Wizard tab');
assert(adminHtml.includes('data-subtab="creatives"'), 'Must have Creative Studio tab');
assert(adminHtml.includes('data-subtab="balancer"'), 'Must have Budget Balancer tab');
assert(adminHtml.includes('data-subtab="account"'), 'Must have Account & Billing tab');
assert(adminHtml.includes('data-subtab="audiences"'), 'Must have Audiences tab');
assert(adminHtml.includes('data-subtab="detailed"'), 'Must have Copy & Routing tab');
assert(adminHtml.includes('id="tab-campaign-count"'), 'Campaigns tab must have counter badge');
assert(adminHtml.includes('id="camp-active-stream-badge"'), 'Must have active stream indicator pill');
console.log('✔ Streamlined 1-row tab navigation verified!');

console.log('\n--- Step 3: Validating Relocated Save & Reset in Detailed Stream Section ---');
// Verify ads-save and ads-reset are inside ads-detailed-section
const detailedSec = adminHtml.slice(adminHtml.indexOf('id="ads-detailed-section"'), adminHtml.indexOf('id="ads-showcase-section"'));
assert(detailedSec.includes('id="ads-save"'), 'ads-save must be located in ads-detailed-section');
assert(detailedSec.includes('id="ads-reset"'), 'ads-reset must be located in ads-detailed-section');
console.log('✔ Save Plans and Reset cleanly placed inside Stream Copy editor!');

console.log('\n--- Step 4: Validating Enhanced Campaigns View in ads.js ---');
const adsJs = fs.readFileSync(path.join(__dirname, '../public/ads.js'), 'utf-8');
assert(adsJs.includes('window.filterCampaignsList'), 'ads.js must provide filterCampaignsList');
assert(adsJs.includes('window.filterCampaignsByStatus'), 'ads.js must provide filterCampaignsByStatus');
assert(adsJs.includes('tab-campaign-count'), 'ads.js must update tab-campaign-count');
assert(adsJs.includes('header-ad-credit-bal'), 'ads.js must update header-ad-credit-bal in syncTenantPopoverBilling');
assert(adsJs.includes('header-meta-account-pill'), 'ads.js must update header-meta-account-pill');
console.log('✔ ads.js campaign list filters and header telemetry synchronization verified!');

console.log('\n=========================================');
console.log('ALL META ADS MANAGER REDESIGN TESTS PASSED');
console.log('=========================================');
