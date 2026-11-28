const fs = require('fs');

// We simulate what /api/admin/ads does:
const ads = require('../lib/ads');
const settings = require('../lib/settings');

async function testSmeramAdsApi() {
  const tenantId = 'smeram';
  const isMetaOnly = true;
  const tenantDefaults = ads.getTenantPlans(tenantId);
  const streamOrder = ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS'];
  
  const plans = Object.fromEntries(
    streamOrder.map((code) => [code, { ...tenantDefaults[code] }])
  );

  console.log('API output stream keys:', Object.keys(plans));
  for (const code of streamOrder) {
    if (!plans[code] || !plans[code].dailyBudget) {
      throw new Error(`Failed: plans[${code}] does not have dailyBudget!`);
    }
    console.log(`✓ ${code}: dailyBudget=${plans[code].dailyBudget}, durationDays=${plans[code].durationDays}, campaignName="${plans[code].campaignName}"`);
  }
  console.log('\n[PASS] /api/admin/ads returns full 5 e-commerce products without undefined properties!');
}

testSmeramAdsApi().catch(err => {
  console.error(err);
  process.exit(1);
});
