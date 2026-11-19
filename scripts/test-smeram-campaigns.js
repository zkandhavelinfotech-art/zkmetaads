const catalog = require('../lib/catalog');
const ads = require('../lib/ads');
const tenants = require('../lib/tenants');

async function runTests() {
  console.log('--- TEST 1: Tenant Information ---');
  const smeramTenant = await tenants.getTenant('smeram');
  console.log('Tenant Name:', smeramTenant.name);
  console.log('Brand Logo:', smeramTenant.brand_logo_url || smeramTenant.brandLogoUrl);
  console.log('Contact Person / Company:', smeramTenant.contact_person || smeramTenant.contactPerson);
  console.log('Phone:', smeramTenant.phone);
  console.log('Email:', smeramTenant.email);
  console.log('Facebook Page:', smeramTenant.facebook_page || smeramTenant.facebookPage);
  console.log('Instagram:', smeramTenant.instagram_handle || smeramTenant.instagramHandle);
  if (smeramTenant.name !== 'Smeram Naturals') throw new Error('Tenant name mismatch');

  console.log('\n--- TEST 2: Smeram Naturals Product Catalog ---');
  const items = catalog.getCatalogItems('smeram');
  console.log('Products Count:', items.length);
  items.forEach(p => {
    console.log(`  - [${p.sku}] ${p.title} | Price: ${p.price} (MRP: ${p.mrp}) | Stock: ${p.stock} | Daily Budget: ₹${p.daily_budget}/d | Category: ${p.category} | Video: ${p.has_ai_video}`);
  });
  if (items.length !== 4) throw new Error('Expected 4 products for Smeram');
  const hairOil = items.find(i => i.sku === 'SN-HO-101');
  if (!hairOil || !hairOil.has_ai_video || hairOil.daily_budget !== 1000) throw new Error('Hair oil validation failed');

  console.log('\n--- TEST 3: Meta Commerce XML & JSON Feeds ---');
  const xml = catalog.generateMetaCatalogXml({ baseUrl: 'https://smeram-naturals.in', tenantId: 'smeram' });
  console.log('XML Length:', xml.length, '| Contains Smeram Naturals:', xml.includes('Smeram Naturals'));
  const jsonBatch = catalog.generateMetaCatalogJson({ baseUrl: 'https://smeram-naturals.in', tenantId: 'smeram' });
  console.log('JSON Batch Count:', jsonBatch.length, '| First SKU:', jsonBatch[0].retailer_id);

  console.log('\n--- TEST 4: Smeram Campaign Plans & Dayparting ---');
  const smeramPlans = ads.getTenantPlans('smeram');
  const planKeys = Object.keys(smeramPlans);
  console.log('Plan Streams:', planKeys);
  planKeys.forEach(k => {
    const pl = smeramPlans[k];
    console.log(`  Stream: ${k} | Budget: ₹${pl.dailyBudget}/day | Target: ${pl.gender} ${pl.ageMin}-${pl.ageMax} (${pl.locations}) | Destination: ${pl.destinationUrl}`);
  });

  const smeramCamps = ads.getTenantDefaultCampaigns('smeram');
  console.log('Default Campaigns Count:', smeramCamps.length);
  smeramCamps.forEach(c => {
    console.log(`  Campaign: ${c.name} | Budget: ₹${c.dailyBudget}/day | Schedule Strategy: ${c.adsetSchedule?.strategy}`);
  });

  console.log('\n--- ALL SMERAM NATURALS VERIFICATIONS PASSED CLEANLY ---');
}

runTests().catch(e => {
  console.error('Test error:', e);
  process.exit(1);
});
