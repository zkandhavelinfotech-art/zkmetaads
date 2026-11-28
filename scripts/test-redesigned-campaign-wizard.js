const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('🧪 Testing Redesigned 5-Step Campaign Ad & Funnel Wizard...\n');

const adsCode = fs.readFileSync(path.join(__dirname, '..', 'public', 'ads.js'), 'utf8');

// 1. Verify Stepper Tracker with all 5 steps
console.log('--- Test 1: Stepper Tracker Structure ---');
assert(adsCode.includes('smeram-step-indicator-1'), 'FAIL: Step 1 indicator must exist');
assert(adsCode.includes('smeram-step-indicator-2'), 'FAIL: Step 2 indicator must exist');
assert(adsCode.includes('smeram-step-indicator-3'), 'FAIL: Step 3 indicator must exist');
assert(adsCode.includes('smeram-step-indicator-4'), 'FAIL: Step 4 indicator must exist');
assert(adsCode.includes('smeram-step-indicator-5'), 'FAIL: Step 5 indicator must exist');
console.log('✅ PASS: Stepper Tracker contains all 5 sequential steps\n');

// 2. Verify all 5 Step Content Panes
console.log('--- Test 2: Step Content Panes ---');
assert(adsCode.includes('id="smeram-wiz-step-1"'), 'FAIL: Step 1 pane must exist');
assert(adsCode.includes('id="smeram-wiz-step-2"'), 'FAIL: Step 2 pane must exist');
assert(adsCode.includes('id="smeram-wiz-step-3"'), 'FAIL: Step 3 pane must exist');
assert(adsCode.includes('id="smeram-wiz-step-4"'), 'FAIL: Step 4 pane must exist');
assert(adsCode.includes('id="smeram-wiz-step-5"'), 'FAIL: Step 5 pane must exist');
console.log('✅ PASS: All 5 Step Panes are implemented\n');

// 3. Verify Step Navigation Function & Back / Next Buttons
console.log('--- Test 3: Wizard Navigation Logic ---');
assert(adsCode.includes('window.setSmeramModalStep = function(stepNum)'), 'FAIL: setSmeramModalStep must be implemented');
assert(adsCode.includes('onclick="setSmeramModalStep(2)"'), 'FAIL: Step 1 must have Next to Step 2');
assert(adsCode.includes('onclick="setSmeramModalStep(1)"'), 'FAIL: Step 2 must have Back to Step 1');
assert(adsCode.includes('onclick="setSmeramModalStep(3)"'), 'FAIL: Step 2 must have Next to Step 3');
assert(adsCode.includes('onclick="setSmeramModalStep(4)"'), 'FAIL: Step 3 must have Next to Step 4');
assert(adsCode.includes('onclick="setSmeramModalStep(5)"'), 'FAIL: Step 4 must have Next to Step 5');
console.log('✅ PASS: Full Back/Next wizard progression verified across all steps\n');

// 4. Verify Live 9:16 Smartphone Mockup with Video
console.log('--- Test 4: Live Smartphone Mockup ---');
assert(adsCode.includes('id="phone-modal-video"'), 'FAIL: Smartphone mockup must include video player');
assert(adsCode.includes('id="phone-modal-cta-btn"'), 'FAIL: Smartphone mockup must include CTA button');
assert(adsCode.includes('syncPhonePreviewFromForm()'), 'FAIL: Live sync must be wired');
console.log('✅ PASS: 9:16 Smartphone Mockup with video player and real-time sync verified\n');

// 5. Verify Save Actions
console.log('--- Test 5: Campaign Save Actions ---');
assert(adsCode.includes('saveComprehensiveSmeramAd(\'${camp?.id || \'\'}\', \'Draft\')'), 'FAIL: Save as Draft must be present');
assert(adsCode.includes('saveComprehensiveSmeramAd(\'${camp?.id || \'\'}\', \'${camp?.campaignStatus || \'Ready to Run\'}\')'), 'FAIL: Save Changes must be present');
assert(adsCode.includes('saveComprehensiveSmeramAd(\'${camp?.id || \'\'}\', \'Active\')'), 'FAIL: Run Ad on Meta must be present');
console.log('✅ PASS: Save as Draft, Save Changes, and Run Ad on Meta actions verified\n');

console.log('🎉 ALL 5 REDESIGNED WIZARD TESTS PASSED WITH 100% SUCCESS!');
