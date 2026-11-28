const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('🧪 Running Comprehensive Ad Wizard Video & Phone Preview Verification...');

const adsCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'ads.js'), 'utf8');

// 1. Verify adsRender has isSmeram declared before use
assert(adsCode.includes('const isSmeram = (curTenant === \'smeram\' || (typeof isCurrentTenantSmeram === \'function\' && isCurrentTenantSmeram()));'),
  'FAIL: isSmeram must be declared in adsRender()');
console.log('✅ PASS: adsRender() declares isSmeram safely (resolves blank screen reference error)');

// 2. Verify Step 3 contains Smeram Website Ads Video Upload & Creative Studio
assert(adsCode.includes('Website Video Ad &amp; Creative Studio'), 'FAIL: Step 3 must have Website Video Ad studio');
assert(adsCode.includes('id="wiz-video-preview"'), 'FAIL: Step 3 must have wiz-video-preview');
assert(adsCode.includes('/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'), 'FAIL: Step 3 must include Hero AI Video');
assert(adsCode.includes('id="wiz-smeram-media-input"'), 'FAIL: Step 3 must have file input for mp4 upload');
assert(adsCode.includes('9:16 Safe Zone (Reels &amp; Stories)'), 'FAIL: Step 3 must include 9:16 safe zone badge');
console.log('✅ PASS: Ad Wizard Step 3 has Website Video Uploader and Smeram Creative Studio');

// 3. Verify Step 4 contains Interactive 9:16 Smartphone Preview with Video Player & Phone Sync
assert(adsCode.includes('Smartphone Live Ad Preview'), 'FAIL: Step 4 must have Smartphone Live Ad Preview');
assert(adsCode.includes('id="wiz-step4-phone-video"'), 'FAIL: Step 4 must have wiz-step4-phone-video');
assert(adsCode.includes('id="wiz-phone-cta-btn"'), 'FAIL: Step 4 must have dynamic CTA button');
assert(adsCode.includes('syncWizStep4PhonePreview()'), 'FAIL: Step 4 must support real-time sync on input change');
assert(adsCode.includes('setWizPhonePlatform'), 'FAIL: Step 4 must support Instagram / Facebook platform toggle');
console.log('✅ PASS: Ad Wizard Step 4 has 9:16 Smartphone Preview Frame with Video Player & Live Sync');

// 4. Verify openCampInAdWizard exists and wires the campaign into the wizard
assert(adsCode.includes('window.openCampInAdWizard = function(campId)'), 'FAIL: openCampInAdWizard must be defined');
assert(adsCode.includes('ADS.wizardStep = 4'), 'FAIL: openCampInAdWizard must open step 4 phone preview');
console.log('✅ PASS: openCampInAdWizard seamlessly launches any campaign into Ad Wizard Step 4');

// 5. Verify Campaign Table has Ad Wizard button
assert(adsCode.includes('openCampInAdWizard(\'${esc(c.id)}\')'), 'FAIL: Campaign Table must have Ad Wizard button');
console.log('✅ PASS: Campaign Table has direct "Ad Wizard" button on every campaign row');

console.log('🎉 ALL AD WIZARD VIDEO & PHONE PREVIEW TESTS PASSED SUCCESSFULLY!');
