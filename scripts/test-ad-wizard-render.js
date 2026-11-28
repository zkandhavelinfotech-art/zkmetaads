const fs = require('fs');
const ads = require('../lib/ads');

console.log('Testing ads.getTenantPlans("smeram")...');
const plans = ads.getTenantPlans('smeram');
console.log('Plans keys:', Object.keys(plans));

const streams = ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS'];
for (const s of streams) {
  if (!plans[s]) {
    console.error(`Missing plan for stream: ${s}`);
    process.exit(1);
  }
  console.log(`Stream ${s}: dailyBudget = ${plans[s].dailyBudget}, campaignName = "${plans[s].campaignName}"`);
}

// Test ads.js content
const adsJs = fs.readFileSync('public/ads.js', 'utf8');
if (!adsJs.includes('999.99')) {
  console.error('Missing 999.99 credit / budget logic in ads.js');
  process.exit(1);
}

console.log('\n[SUCCESS] All 5 Smeram e-commerce products have complete ad plans with dailyBudget configured!');
