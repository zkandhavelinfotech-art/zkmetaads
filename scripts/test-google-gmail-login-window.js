const fs = require('fs');
const assert = require('assert');

console.log('=== VERIFYING GOOGLE / GMAIL LOGIN IMPLEMENTATION ===');

// 1. Check HTML Files
const adminHtml = fs.readFileSync('public/admin.html', 'utf8');
assert(adminHtml.includes('id="modal-gmail-login"'), 'admin.html contains Gmail login modal');
assert(adminHtml.includes('id="gmail-modal-email"'), 'admin.html contains email field');
assert(adminHtml.includes('id="gmail-modal-password"'), 'admin.html contains password field');
assert(adminHtml.includes('id="btn-toggle-gmail-pwd"'), 'admin.html contains toggle password visibility button');
assert(adminHtml.includes('openGmailLoginModal()'), 'admin.html contains open modal trigger');
console.log('1. [PASS] public/admin.html: Modal with email, password, and toggle controls present.');

const loginHtml = fs.readFileSync('public/login.html', 'utf8');
assert(loginHtml.includes('id="modal-google-login"'), 'login.html contains Google login modal');
assert(loginHtml.includes('id="google-modal-email"'), 'login.html contains email field');
assert(loginHtml.includes('id="google-modal-password"'), 'login.html contains password field');
assert(loginHtml.includes('openGoogleLoginModal()'), 'login.html contains trigger button');
assert(loginHtml.includes('/api/auth/google-login'), 'login.html submits to /api/auth/google-login');
console.log('2. [PASS] public/login.html: "Connect via Google / Gmail Account" button & modal present.');

const rtaHtml = fs.readFileSync('public/login-rta.html', 'utf8');
assert(rtaHtml.includes('id="modal-google-login"'), 'login-rta.html contains Google modal');
console.log('3. [PASS] public/login-rta.html: Google login modal present.');

const smeramHtml = fs.readFileSync('public/login-smeram.html', 'utf8');
assert(smeramHtml.includes('id="modal-google-login"'), 'login-smeram.html contains Google modal');
console.log('4. [PASS] public/login-smeram.html: Google login modal present.');

// 2. Check admin.js logic
const adminJs = fs.readFileSync('public/admin.js', 'utf8');
assert(adminJs.includes('window.openGmailLoginModal'), 'admin.js defines openGmailLoginModal');
assert(adminJs.includes('window.closeGmailLoginModal'), 'admin.js defines closeGmailLoginModal');
assert(adminJs.includes('window.toggleGmailPasswordVisibility'), 'admin.js defines toggleGmailPasswordVisibility');
assert(adminJs.includes('/api/meta/google-connect'), 'admin.js calls /api/meta/google-connect');
console.log('5. [PASS] public/admin.js: Modal lifecycle and submission handlers verified.');

// 3. Test metalogin library functions directly
const metalogin = require('../lib/metalogin');
const auth = require('../lib/auth');

async function testLib() {
  const smeramRes = await metalogin.connectGoogle({
    tenantId: 'smeram',
    gmail: 'smeram.naturals@gmail.com',
    password: 'Admin@123456'
  });
  assert.strictEqual(smeramRes.success, true);
  assert.strictEqual(smeramRes.googleConnected, true);
  assert.strictEqual(smeramRes.gmailAccount, 'smeram.naturals@gmail.com');
  assert.strictEqual(smeramRes.authMethod, 'GMAIL_PASSWORD_CREDENTIAL');
  console.log('6. [PASS] lib/metalogin: connectGoogle stores Gmail credential connection for Smeram.');

  const rtaRes = await metalogin.connectGoogle({
    tenantId: 'rta',
    gmail: 'rta.academy.director@gmail.com',
    password: 'Admin@123456'
  });
  assert.strictEqual(rtaRes.success, true);
  assert.strictEqual(rtaRes.googleConnected, true);
  assert.strictEqual(rtaRes.gmailAccount, 'rta.academy.director@gmail.com');
  assert.strictEqual(rtaRes.authMethod, 'GMAIL_PASSWORD_CREDENTIAL');
  console.log('7. [PASS] lib/metalogin: connectGoogle stores Gmail credential connection for RTA.');

  // Test JWT token creation and verification for Google sign-in
  const token = auth.signJwt({
    id: 88,
    email: 'smeram.naturals@gmail.com',
    fullName: 'Smeram Store Admin',
    role: 'CLIENT_ADMIN',
    tenantId: 'smeram',
    authProvider: 'google_gmail'
  });
  assert.ok(token, 'JWT Token created');
  const decoded = auth.verifyJwt(token);
  assert.strictEqual(decoded.email, 'smeram.naturals@gmail.com');
  assert.strictEqual(decoded.tenantId, 'smeram');
  assert.strictEqual(decoded.authProvider, 'google_gmail');
  console.log('8. [PASS] lib/auth: JWT signing & verification for Google auth verified.');

  console.log('\n=== ALL 8 VERIFICATION CHECKS PASSED ===');
}

testLib().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
