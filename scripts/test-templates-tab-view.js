/**
 * Test script for Template Page Tab View and Provider Isolation (ZKWAConnect vs AiSensy).
 */
const fs = require('fs');
const path = require('path');

function run() {
  console.log('=== VERIFYING TEMPLATES PAGE TAB VIEW & PROVIDER SELECTION ===\n');

  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');

  // TEST 1: Check admin.html for Tab View elements
  console.log('--- TEST 1: admin.html Tab View Structure ---');
  if (!adminHtml.includes('id="tpl-sub-tabs"')) {
    throw new Error('admin.html must contain #tpl-sub-tabs container!');
  }
  if (!adminHtml.includes('data-tpl-subtab="steps"') || !adminHtml.includes('data-tpl-subtab="account"')) {
    throw new Error('admin.html must define data-tpl-subtab="steps" and data-tpl-subtab="account" buttons!');
  }
  if (!adminHtml.includes('id="tpl-section-steps"') || !adminHtml.includes('id="tpl-section-account"')) {
    throw new Error('admin.html must define #tpl-section-steps and #tpl-section-account tab containers!');
  }
  if (!adminHtml.includes('id="tpl-tab-account-label"') || !adminHtml.includes('id="tpl-tab-count"')) {
    throw new Error('admin.html must contain #tpl-tab-account-label and #tpl-tab-count on Tab 2!');
  }
  if (!adminHtml.includes('id="tpl-provider-toggle-wrap"') || !adminHtml.includes('id="tpl-provider-select"')) {
    throw new Error('admin.html must contain #tpl-provider-toggle-wrap and #tpl-provider-select for RTA!');
  }
  console.log('✓ admin.html structure properly verified with dedicated tab containers and provider toggle.\n');

  // TEST 2: Check admin.js for switchTemplateSubtab and tab isolation
  console.log('--- TEST 2: admin.js Tab Switching Functionality ---');
  if (!adminJs.includes('function switchTemplateSubtab') || !adminJs.includes("currentTemplateSubtab = tabName || 'steps'")) {
    throw new Error('admin.js must implement switchTemplateSubtab function!');
  }
  if (!adminJs.includes("stepsSec.classList.remove('hidden')") || !adminJs.includes("accountSec.classList.add('hidden')")) {
    throw new Error('admin.js must isolate tab views and not display both on the same page!');
  }
  console.log('✓ admin.js cleanly switches tabs and isolates step mappings from account templates.\n');

  // TEST 3: Check Provider Labeling & RTA vs Smeram rules
  console.log('--- TEST 3: Provider Labeling & RTA/Smeram Isolation ---');
  if (!adminJs.includes("const provider = isSmeram ? 'zkwaconnect' : (currentWhatsAppProvider || 'aisensy');")) {
    throw new Error('admin.js must lock Smeram to zkwaconnect while allowing RTA to use its chosen provider!');
  }
  if (!adminJs.includes("providerToggleWrap.classList.add('hidden')") || !adminJs.includes("providerToggleWrap.classList.remove('hidden')")) {
    throw new Error('admin.js must hide provider selector for Smeram and show for RTA!');
  }
  if (!adminJs.includes("headingEl.textContent = `All templates in your ${providerLabel} account`") ||
      !adminJs.includes("tabAccountLabel.textContent = `All templates in your ${providerLabel} account`")) {
    throw new Error('admin.js must dynamically set heading and tab label based on active provider!');
  }
  console.log('✓ Provider labeling and RTA/Smeram gateway isolation successfully validated.\n');

  console.log('======================================================');
  console.log('🎉 ALL TEMPLATES TAB VIEW & PROVIDER TESTS PASSED!');
  console.log('======================================================');
}

run();
