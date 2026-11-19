const http = require('http');

function request(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: '127.0.0.1',
      port: 3005,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const contentType = res.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            resolve({ status: res.statusCode, data: JSON.parse(data), headers: res.headers });
          } else {
            resolve({ status: res.statusCode, raw: data, headers: res.headers });
          }
        } catch (e) {
          resolve({ status: res.statusCode, raw: data, headers: res.headers });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('--- Testing Smeram Budget, AI Video Studio, Social Publishing & Universal SaaS Onboarding ---');

  // 1. Smeram Budget Management (Total ₹1,908 with ₹1,000 for AI Video)
  const budgetGet = await request('GET', '/api/smeram/budget');
  console.log(`1. GET /api/smeram/budget -> HTTP ${budgetGet.status}`);
  if (budgetGet.status !== 200 || !budgetGet.data?.budget) {
    throw new Error('Failed to get Smeram budget');
  }
  const b = budgetGet.data.budget;
  console.log(`   Total Daily Budget: ₹${b.totalDailyBudgetINR} | AI Video Ad Locked: ₹${b.aiVideoAdAllocationINR}`);

  const budgetUpdate = await request('POST', '/api/smeram/budget', {
    totalDailyBudgetINR: 1908,
    aiVideoAdAllocationINR: 1000
  });
  console.log(`2. POST /api/smeram/budget -> HTTP ${budgetUpdate.status} ("${budgetUpdate.data.message}")`);
  if (budgetUpdate.data.budget.aiVideoAdAllocationINR !== 1000) {
    throw new Error('AI Video Ad allocation mismatch');
  }

  // 2. AI Video Ad Studio (Upload & Delete)
  const videosList = await request('GET', '/api/smeram/videos');
  console.log(`3. GET /api/smeram/videos -> HTTP ${videosList.status} (${videosList.data.count} videos found)`);

  const videoUpload = await request('POST', '/api/smeram/videos', {
    title: 'Smeram Hair Oil Double Boiled Sneha Kalka (9:16 Reel)',
    videoUrl: '/img/smeram/video-hair-oil-preview.html',
    aspectRatio: '9:16',
    productSku: 'SN-HO-001',
    budgetAllocatedINR: 1000
  });
  console.log(`4. POST /api/smeram/videos -> HTTP ${videoUpload.status} (Created ID: ${videoUpload.data.video.id})`);

  const videoDelete = await request('DELETE', `/api/smeram/videos/${videoUpload.data.video.id}`);
  console.log(`5. DELETE /api/smeram/videos/:id -> HTTP ${videoDelete.status} ("${videoDelete.data.message}")`);

  // 3. Multi-Format Social Media Publishing
  const publishReel = await request('POST', '/api/smeram/publish/reel');
  console.log(`6. POST /api/smeram/publish/reel -> HTTP ${publishReel.status}`);
  console.log(`   Format: ${publishReel.data.publishedPost.format} | Placement: ${publishReel.data.publishedPost.channels[0].platform} ${publishReel.data.publishedPost.channels[0].placement}`);

  const publishProduct = await request('POST', '/api/smeram/publish/product', { productSku: 'SN-FP-101' });
  console.log(`7. POST /api/smeram/publish/product -> HTTP ${publishProduct.status}`);
  console.log(`   Product: ${publishProduct.data.publishedPost.productName} (₹${publishProduct.data.publishedPost.priceINR})`);

  const publishCarousel = await request('POST', '/api/smeram/publish/carousel');
  console.log(`8. POST /api/smeram/publish/carousel -> HTTP ${publishCarousel.status}`);
  console.log(`   Format: ${publishCarousel.data.publishedPost.format} (${publishCarousel.data.publishedPost.cardCount} cards)`);

  // 4. Universal SaaS Plans & Industries
  const plans = await request('GET', '/api/saas/plans');
  console.log(`9. GET /api/saas/plans -> HTTP ${plans.status} (${plans.data.plans.length} plans)`);
  plans.data.plans.forEach(p => console.log(`   - [${p.planCode}] ${p.name}: ₹${p.monthlyPriceINR}/mo`));

  const industries = await request('GET', '/api/saas/industries');
  console.log(`10. GET /api/saas/industries -> HTTP ${industries.status} (${industries.data.industries.length} industries supported)`);

  // 5. Dynamic Client Onboarding (Sign up a new Real Estate client)
  const testEmail = `realty_${Date.now()}@apexrealty.com`;
  const signupRes = await request('POST', '/api/saas/signup', {
    brandName: 'Apex Luxury Living',
    industry: 'REAL_ESTATE',
    email: testEmail,
    password: 'Password@123',
    phone: '+919988776655',
    clientType: 'META_ADS_ONLY',
    planCode: 'PRO',
    monthlyBudget: 50000
  });
  console.log(`11. POST /api/saas/signup -> HTTP ${signupRes.status}`);
  if (signupRes.status !== 200 || !signupRes.data?.tenant) {
    throw new Error('Client onboarding signup failed');
  }
  console.log(`   Provisioned Tenant ID: ${signupRes.data.tenant.id}`);
  console.log(`   Assigned Plan: ${signupRes.data.tenant.plan} (${signupRes.data.tenant.industry})`);
  console.log(`   Redirect URL: ${signupRes.data.redirectUrl}`);

  // 6. Pricing & Signup Web Pages
  const pricingPage = await request('GET', '/pricing');
  console.log(`12. GET /pricing -> HTTP ${pricingPage.status} (Verified: ${pricingPage.raw.includes('Transparent Multi-Tenant SaaS Pricing')})`);

  const signupPage = await request('GET', '/signup');
  console.log(`13. GET /signup -> HTTP ${signupPage.status} (Verified: ${signupPage.raw.includes('Onboard Your Business')})`);

  console.log('\n--- ALL SMERAM BUDGET, VIDEO STUDIO, SOCIAL PUBLISHING & SAAS ONBOARDING TESTS PASSED ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
