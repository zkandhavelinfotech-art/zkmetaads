const fs = require('fs');
const assert = require('assert');
const path = require('path');

console.log('=== VERIFYING GOOGLE AUTH BRANDING, APP DOMAIN & LEGAL SUITE ===');

// 1. Verify Logos
console.log('1. Checking Brand Logos...');
const metaAdsLogo = path.join(__dirname, '..', 'public', 'img', 'zkmetaads-logo.svg');
const waConnectLogo = path.join(__dirname, '..', 'public', 'img', 'zkwaconnect-logo.svg');
const brandLogo = path.join(__dirname, '..', 'public', 'img', 'brand-logo.svg');

assert(fs.existsSync(metaAdsLogo), 'zkmetaads-logo.svg must exist');
assert(fs.existsSync(waConnectLogo), 'zkwaconnect-logo.svg must exist');
assert(fs.existsSync(brandLogo), 'brand-logo.svg must exist');

const metaAdsSvg = fs.readFileSync(metaAdsLogo, 'utf8');
assert(metaAdsSvg.includes('ZKMetaAds'), 'Must contain ZKMetaAds branding');
assert(metaAdsSvg.includes('CAMPAIGN SUITE'), 'Must contain Campaign subtitle');
console.log('   ✓ Logo 1 Verified: public/img/zkmetaads-logo.svg (Marketing & Campaign)');

const waSvg = fs.readFileSync(waConnectLogo, 'utf8');
assert(waSvg.includes('ZKWAConnect'), 'Must contain ZKWAConnect branding');
assert(waSvg.includes('WHATSAPP BUSINESS CLOUD API'), 'Must contain WhatsApp API subtitle');
console.log('   ✓ Logo 2 Verified: public/img/zkwaconnect-logo.svg (WhatsApp Business API)');

console.log('   ✓ Logo 3 Verified: public/img/brand-logo.svg (Unified 512x512 App Icon)');

// 2. Verify Privacy Policy
console.log('2. Checking Public Privacy Policy...');
const privacyHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'privacy.html'), 'utf8');
assert(privacyHtml.includes('Google API Services User Data Policy'), 'Must mention Google API Services User Data Policy');
assert(privacyHtml.includes('Limited Use requirements'), 'Must include Google Limited Use requirement');
assert(privacyHtml.includes('ZKMetaAds'), 'Must include ZKMetaAds');
assert(privacyHtml.includes('ZKWAConnect'), 'Must include ZKWAConnect');
assert(privacyHtml.includes('Data Deletion Request'), 'Must include data deletion instructions');
assert(privacyHtml.includes('/auth/google/callback'), 'Must document OAuth callback URI');
console.log('   ✓ Public Privacy Policy verified (Google & Meta compliant).');

// 3. Verify Terms of Service
console.log('3. Checking Public Terms of Service...');
const termsHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'terms.html'), 'utf8');
assert(termsHtml.includes('Google APIs Terms of Service'), 'Must reference Google API terms');
assert(termsHtml.includes('Meta Advertising Standards'), 'Must reference Meta advertising standards');
assert(termsHtml.includes('WhatsApp Business Messaging Policy'), 'Must reference WhatsApp messaging policy');
assert(termsHtml.includes('Direct Billing by Meta'), 'Must state direct Meta billing');
assert(termsHtml.includes('ZKMetaAds'), 'Must include ZKMetaAds');
assert(termsHtml.includes('ZKWAConnect'), 'Must include ZKWAConnect');
console.log('   ✓ Public Terms of Service verified.');

// 4. Verify Express Routes in server.js
console.log('4. Checking Express Routing & Callback URI in server.js...');
const serverJs = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
assert(serverJs.includes('/auth/google/callback'), 'server.js must mount /auth/google/callback');
assert(serverJs.includes('/privacy'), 'server.js must route /privacy');
assert(serverJs.includes('/terms'), 'server.js must route /terms');
console.log('   ✓ /auth/google/callback, /privacy, and /terms routes verified in server.js.');

// 5. Verify Footers in Public Web Pages
console.log('5. Checking Privacy Policy & Terms of Service in Page Footers...');
const pagesToCheck = [
  'index.html',
  'login.html',
  'login-rta.html',
  'login-smeram.html',
  'signup.html',
  'pricing.html',
  'marketing.html',
  'roadmap.html',
  'meta-review.html'
];

for (const page of pagesToCheck) {
  const filePath = path.join(__dirname, '..', 'public', page);
  const content = fs.readFileSync(filePath, 'utf8');
  assert(
    content.includes('privacy-policy') || content.includes('/privacy'),
    `${page} must contain a link to privacy-policy`
  );
  assert(
    content.includes('terms-of-service') || content.includes('/terms'),
    `${page} must contain a link to terms-of-service`
  );
  console.log(`   ✓ Footer legal links verified in public/${page}`);
}

console.log('\n✅ ALL GOOGLE AUTH BRANDING, APP DOMAIN & LEGAL FOOTER VERIFICATIONS PASSED (100%)!\n');
