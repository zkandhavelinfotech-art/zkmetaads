// scripts/test-meta-ads-all-9-gap-analysis.js
const assert = require('assert');
const metalogin = require('../lib/metalogin');
const catalog = require('../lib/catalog');
const billing = require('../lib/billing');

async function runAll9PointsGapAnalysisTests() {
  console.log('=== STARTING TEST SUITE: ALL 9 GAP ANALYSIS POINTS RESOLUTION ===\n');

  // POINT 1: Meta Ads Account Authentication (60-Day Token Auto-Refresh)
  console.log('1. Testing Meta Ads Account Authentication & 60-Day Token Auto-Refresh...');
  const tokenRes = await metalogin.refreshLongLivedToken('smeram');
  assert.strictEqual(tokenRes.success, true);
  assert.strictEqual(tokenRes.daysExtended, 60);
  assert(new Date(tokenRes.tokenExpiresAt).getTime() > Date.now());
  console.log('  ✓ Token refresh extends 60 days with audit timestamp');

  // POINT 2: Meta Account Profile & Multi-Business Portfolio Switcher
  console.log('2. Testing Meta Account Profile & Multi-Business Portfolio Switcher...');
  const portRes = await metalogin.switchBusinessPortfolio({ tenantId: 'smeram', portfolioId: '1668276348359388' });
  assert.strictEqual(portRes.success, true);
  assert.strictEqual(portRes.activePortfolio.id, '1668276348359388');
  assert(portRes.activePortfolio.name.includes('Smeram Naturals'));
  console.log('  ✓ Multi-portfolio switcher successfully binds active portfolio 1668276348359388');

  // POINT 3: Meta Ads Payment Health & GST Invoicing
  console.log('3. Testing Meta Ads Payment Health & GST Invoicing...');
  const payStatus = await billing.inspectAdAccountPaymentStatus('smeram');
  assert.strictEqual(payStatus.success, true);
  assert.strictEqual(payStatus.fundingSourceStatus, 'HEALTHY_VERIFIED');
  assert(payStatus.spendingLimit >= 50000);

  const gstRes = await billing.generateGSTInvoice({ tenantId: 'smeram', amount: 5000 });
  assert.strictEqual(gstRes.success, true);
  assert.strictEqual(gstRes.invoice.clientLegalName, 'Smeram Industries');
  assert.strictEqual(gstRes.invoice.igstRate, 18);
  assert.strictEqual(gstRes.invoice.hsnCode, '998311');
  console.log('  ✓ Payment inspection verified and Indian GST Invoice (HSN 998311, 18% IGST) generated');

  // POINT 4: Meta Ads Account Permissions (Granular Scope Inspector)
  console.log('4. Testing Meta Ads Account Permissions & Scope Delta Inspector...');
  const permRes = await metalogin.validatePermissions('smeram');
  assert.strictEqual(permRes.success, true);
  assert(Array.isArray(permRes.grantedPermissions));
  assert.strictEqual(permRes.allGranted, true);
  assert.strictEqual(permRes.statusText, 'ALL_GRANTED');
  assert.strictEqual(permRes.missingScopes.length, 0);
  console.log(`  ✓ Scope validator verified ${permRes.grantedCount} permissions (${permRes.statusText} - 100% Core Scopes Active)`);

  // POINT 5: Meta Ads Account Creation (Programmatic Provisioning)
  console.log('5. Testing Meta Ads Account Creation & Programmatic Provisioning...');
  const createAccRes = await metalogin.createAdAccount({
    tenantId: 'smeram',
    businessId: '1668276348359388',
    name: 'Smeram Scaling Ad Account (Auto-Provisioned)'
  });
  assert.strictEqual(createAccRes.success, true);
  assert(createAccRes.adAccountId.startsWith('act_'));
  assert.strictEqual(createAccRes.currency, 'INR');
  console.log(`  ✓ Programmatic ad account provisioned: ${createAccRes.adAccountId}`);

  // POINT 6: Facebook & Instagram Account Linking & Verification
  console.log('6. Testing Facebook Page Creation & Instagram Link Verification...');
  const pageRes = await metalogin.createFacebookPage({
    tenantId: 'smeram',
    name: 'Smeram Naturals Organic Care'
  });
  assert.strictEqual(pageRes.success, true);
  assert(pageRes.page.id.length > 5);

  const igRes = await metalogin.verifyInstagramLink({
    tenantId: 'smeram',
    pageId: pageRes.page.id,
    instagramHandle: '@smeram_naturals'
  });
  assert.strictEqual(igRes.success, true);
  assert.strictEqual(igRes.instagramHandle, '@smeram_naturals');
  assert.strictEqual(igRes.isLinked, true);
  console.log('  ✓ Facebook Page and Instagram Professional handle (@smeram_naturals) paired');

  // POINT 7: Assign Assets and Roles Permission in Meta Ads Manager
  console.log('7. Testing Assign Assets & Roles Permission in Meta Ads Manager...');
  const roleRes = await metalogin.assignMetaAssetRole({
    tenantId: 'smeram',
    assetId: 'act_1668276348359388',
    assetType: 'AD_ACCOUNT',
    userOrSystemUserId: 'Smeram Naturals Campaign Manager',
    role: 'ADMINISTER'
  });
  assert.strictEqual(roleRes.success, true);
  assert.strictEqual(roleRes.assignment.role, 'ADMINISTER');

  const assignments = await metalogin.listAssetAssignments('smeram');
  assert(assignments.length >= 1);
  console.log(`  ✓ Asset role assignment verified: ${assignments.length} assets assigned`);

  // POINT 8: App Review Hub Submission Package
  console.log('8. Testing Meta App Review Hub Submission Package Generation...');
  const reviewPkg = await metalogin.getAppReviewPackage('smeram');
  assert(reviewPkg.appId);
  assert.strictEqual(reviewPkg.screencastSteps.length, 4);
  assert.strictEqual(reviewPkg.testCredentials.testUserEmail, 'meta-reviewer-test@smeram-naturals.in');
  console.log('  ✓ Meta App Review 4-step submission package generated with test credentials');

  // POINT 9: Product Catalog - ZKCommerce Webhook & Sync Engine
  console.log('9. Testing Product Catalog - ZKCommerce Webhook & Feeds (NOT Shopify - ZKCommerce)...');
  
  // 9A: Inventory update event from ZKCommerce
  const zkcInvRes = await catalog.handleZKCommerceWebhook({
    event: 'inventory.updated',
    tenantId: 'smeram',
    payload: { id: 'SN-HO-101', stock: 450 }
  });
  assert.strictEqual(zkcInvRes.success, true);
  assert.strictEqual(zkcInvRes.platform, 'ZKCommerce');
  assert.strictEqual(zkcInvRes.actionTaken, 'INVENTORY_UPDATED');
  assert.strictEqual(zkcInvRes.product.stock, 450);

  // 9B: Product created event from ZKCommerce
  const zkcProdRes = await catalog.handleZKCommerceWebhook({
    event: 'product.created',
    tenantId: 'smeram',
    payload: {
      id: 'SN-TEST-ZKCOMMERCE',
      sku: 'SN-TEST-ZKCOMMERCE',
      title: 'Smeram ZKCommerce Organic Herb Mix',
      price: 499,
      stock: 75
    }
  });
  assert.strictEqual(zkcProdRes.success, true);
  assert.strictEqual(zkcProdRes.actionTaken, 'CREATED');
  assert.strictEqual(zkcProdRes.product.price, '499.00 INR');

  // 9C: CSV Export & ZKCommerce Status
  const csvExport = catalog.exportCatalogCsv('smeram');
  assert(csvExport.includes('SN-TEST-ZKCOMMERCE'));
  assert(csvExport.includes('Smeram ZKCommerce Organic Herb Mix'));

  const zkcStatus = catalog.getZKCommerceSyncStatus('smeram');
  assert.strictEqual(zkcStatus.platform, 'ZKCommerce');
  assert(zkcStatus.totalProducts >= 5);
  console.log(`  ✓ ZKCommerce webhook ingested real-time inventory & product events (${zkcStatus.totalProducts} products in Meta feed)`);

  console.log('\n=== ALL 9 GAP ANALYSIS POINTS RESOLVED AND PASSED CLEANLY! ===');
}

runAll9PointsGapAnalysisTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
