const assert = require('assert');
const fs = require('fs');
const path = require('path');
const metalogin = require('../lib/metalogin');

async function testMetaAuthProfileAndChannels() {
  console.log('--- Testing Dynamic Meta Authentication, Profile & Social Channels ---');

  // 1. Verify public/admin.html has all required dynamic elements
  const adminHtml = fs.readFileSync(path.join(__dirname, '../public/admin.html'), 'utf8');

  assert(adminHtml.includes('id="meta-profile-gmail-status"'), 'admin.html has #meta-profile-gmail-status');
  assert(adminHtml.includes('id="meta-panel-user-status"'), 'admin.html has #meta-panel-user-status');
  assert(adminHtml.includes('id="meta-ig-link-status"'), 'admin.html has #meta-ig-link-status');
  assert(adminHtml.includes('id="fb-page-display-name"'), 'admin.html has #fb-page-display-name');
  assert(adminHtml.includes('id="ig-handle-display-name"'), 'admin.html has #ig-handle-display-name');
  assert(adminHtml.includes('id="modal-gmail-login"'), 'admin.html has #modal-gmail-login');
  assert(adminHtml.includes('id="modal-create-page-instagram"'), 'admin.html has #modal-create-page-instagram');

  console.log('✓ HTML check passed: All status badges and modals exist.');

  // 2. Verify public/admin.js defines all dynamic connection handlers
  const adminJs = fs.readFileSync(path.join(__dirname, '../public/admin.js'), 'utf8');

  assert(adminJs.includes('window.renderMetaAccountProfile'), 'admin.js has renderMetaAccountProfile');
  assert(adminJs.includes('/api/meta/status'), 'admin.js dynamically calls /api/meta/status');
  assert(adminJs.includes('window.openGmailLoginModal'), 'admin.js defines openGmailLoginModal');
  assert(adminJs.includes('window.handleGmailLoginSubmit'), 'admin.js defines handleGmailLoginSubmit');
  assert(adminJs.includes('window.connectFacebookProfile'), 'admin.js defines connectFacebookProfile');
  assert(adminJs.includes('window.disconnectFacebookProfile'), 'admin.js defines disconnectFacebookProfile');
  assert(adminJs.includes('window.openPageInstagramLinkModal'), 'admin.js defines openPageInstagramLinkModal');
  assert(adminJs.includes('window.handleLinkPageInstagramSubmit'), 'admin.js defines handleLinkPageInstagramSubmit');
  assert(adminJs.includes('/api/meta/verify-instagram'), 'admin.js calls /api/meta/verify-instagram');

  console.log('✓ JS check passed: Dynamic handlers defined.');

  // 3. Test backend dynamic API workflows for Smeram
  console.log('Testing Smeram dynamic status & linking...');
  const initialStatus = await metalogin.getStatus('smeram');
  assert.strictEqual(initialStatus.tenantId, 'smeram');
  assert(initialStatus.pages && initialStatus.pages.length > 0, 'Smeram has Facebook Page');

  // Test dynamic Instagram Handle pairing
  const linkRes = await metalogin.verifyInstagramLink({
    tenantId: 'smeram',
    pageId: '1439741722551615',
    instagramHandle: '@smeram_naturals'
  });
  assert.strictEqual(linkRes.success, true);
  assert.strictEqual(linkRes.instagramHandle, '@smeram_naturals');
  assert.strictEqual(linkRes.isLinked, true);

  // Check updated status reflects paired account
  const updatedStatus = await metalogin.getStatus('smeram');
  const page = updatedStatus.pages.find(p => String(p.id) === '1439741722551615') || updatedStatus.pages[0];
  assert.strictEqual(page.instagramHandle, '@smeram_naturals');
  assert.strictEqual(page.instagramLinked, true);
  console.log('✓ Instagram pairing dynamically verified and status updated.');

  // Test Google account connection
  const googleRes = await metalogin.connectGoogle({
    tenantId: 'smeram',
    gmail: 'smeramindustries@gmail.com',
    password: 'Admin@123456',
    userName: 'Smeram Naturals'
  });
  assert.strictEqual(googleRes.success, true);
  assert.strictEqual(googleRes.googleConnected, true);
  assert.strictEqual(googleRes.gmailAccount, 'smeramindustries@gmail.com');
  console.log('✓ Google connection dynamically verified and status updated.');

  console.log('ALL DYNAMIC AUTH & CHANNEL CONNECTION TESTS PASSED!');
}

testMetaAuthProfileAndChannels().catch(err => {
  console.error(err);
  process.exit(1);
});
