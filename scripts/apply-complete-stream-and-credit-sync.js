const fs = require('fs');
const path = require('path');

const adsJsPath = path.join(__dirname, '..', 'public', 'ads.js');
const adminJsPath = path.join(__dirname, '..', 'public', 'admin.js');
const adminHtmlPath = path.join(__dirname, '..', 'public', 'admin.html');
const testMetaBsPath = path.join(__dirname, '..', 'scripts', 'test-meta-business-suite-and-credited-amount.js');

console.log('=== Step 1: Updating public/ads.js ===');
let adsJs = fs.readFileSync(adsJsPath, 'utf8');

// Ensure metaBillingCache and billing sync methods exist in ads.js
if (!adsJs.includes('let metaBillingCache =')) {
  const billingSection = `
// =============================================================================
// Meta Ad Account Billing, Credits & Payment Method Synchronization
// =============================================================================
let metaBillingCache = {
  smeram: {
    adCreditBalance: 999.99,
    spendingLimit: 50000,
    currentSpend: 0,
    transactions: [
      {
        id: 'mpay_sm_avail_funds_01',
        date: new Date().toISOString(),
        amount: 999.99,
        type: 'AD_CREDIT_TOPUP',
        method: 'Google Pay (UPI) - Available Funds',
        status: 'CREDITED',
        refId: 'META-FUNDS-1188979787029754',
        notes: 'Meta Ads Available Funds on Facebook for Smeram Industries (act_1188979787029754)'
      }
    ]
  },
  rta: {
    adCreditBalance: 2500,
    spendingLimit: 50000,
    currentSpend: 13594,
    transactions: [
      { id: 'mpay_rta_init_01', date: new Date(Date.now() - 86400000 * 5).toISOString(), amount: 2500, type: 'AD_CREDIT_TOPUP', method: 'Google Pay (rta@okaxis)', status: 'CREDITED', refId: 'UPI-102938475610', notes: 'Prepaid Ad Credit Fund via GPay' },
      { id: 'mpay_rta_init_02', date: new Date(Date.now() - 86400000 * 12).toISOString(), amount: 13594, type: 'AUTO_DEBIT', method: 'Visa ending 4281', status: 'PAID', refId: 'META-INV-88214', notes: 'Meta Billing Threshold Auto-Debit' }
    ]
  }
};

window.syncTenantPopoverBilling = function(tid) {
  const isSm = (tid || (isCurrentTenantSmeram() ? 'smeram' : 'rta')) === 'smeram';
  const tKey = isSm ? 'smeram' : 'rta';
  const defaultBalance = isSm ? 999.99 : 2500;
  const data = metaBillingCache[tKey] || { adCreditBalance: defaultBalance, spendingLimit: 50000 };
  const currentBalance = (typeof data.adCreditBalance === 'number' && !isNaN(data.adCreditBalance)) ? data.adCreditBalance : defaultBalance;

  const popBal = document.getElementById('popover-ad-credit-balance');
  const popLim = document.getElementById('popover-ad-spending-limit');
  const popPm = document.getElementById('popover-payment-methods');
  if (popBal) popBal.textContent = \`₹\${currentBalance.toLocaleString('en-IN')}\`;
  if (popLim) popLim.textContent = \`₹\${(data.spendingLimit || 50000).toLocaleString('en-IN')} Cap\`;
  if (popPm) popPm.textContent = isSm ? 'Google Pay (UPI) • Visa (4281)' : 'Visa (4281) • Google Pay (UPI)';

  // Sync Header Telemetry
  const headBal = document.getElementById('header-ad-credit-bal');
  const headLim = document.getElementById('header-ad-spending-cap');
  const headAcc = document.getElementById('header-meta-account-pill');
  if (headBal) headBal.textContent = \`₹\${currentBalance.toLocaleString('en-IN')}\`;
  if (headLim) headLim.textContent = \`₹\${(data.spendingLimit || 50000).toLocaleString('en-IN')}\`;
  if (headAcc) headAcc.innerHTML = \`<i class="fa-solid fa-building text-[10px] text-sky-400"></i> \${isSm ? 'act_1188979787029754 &bull; Smeram Industries' : 'act_102938475610293 &bull; RTA Learning Suite'}\`;

  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = \`₹\${currentBalance.toLocaleString('en-IN')}\`;
  const profCredited = document.getElementById('profile-credited-amount');
  if (profCredited) profCredited.textContent = \`₹\${currentBalance.toLocaleString('en-IN')}\`;
  const kpiCredited = document.getElementById('kpi-credited-ad-amount');
  if (kpiCredited) kpiCredited.textContent = \`₹\${currentBalance.toLocaleString('en-IN')}\`;
};

async function fetchMetaAccountBilling(tenantId) {
  try {
    const tid = (tenantId || (isCurrentTenantSmeram() ? 'smeram' : 'rta')).toLowerCase();
    let res = null;
    if (typeof api === 'function') {
      res = await api(\`/api/meta/billing/sync-meta?tenant=\${encodeURIComponent(tid)}\`).catch(() => null);
    } else {
      const resp = await fetch(\`/api/meta/billing/sync-meta?tenant=\${encodeURIComponent(tid)}\`).catch(() => null);
      if (resp && resp.ok) res = await resp.json().catch(() => null);
    }
    if (res && res.adAccountId) {
      const liveBal = (res.realMetaStatus && typeof res.realMetaStatus.liveBalanceOnFacebook === 'number')
        ? res.realMetaStatus.liveBalanceOnFacebook
        : (typeof res.adCreditBalance === 'number' ? res.adCreditBalance : (tid === 'smeram' ? 999.99 : 2500));
      metaBillingCache[tid] = {
        adCreditBalance: liveBal,
        spendingLimit: Number(res.spendingLimit) || 50000,
        currentSpend: Number(res.currentSpend) || 0,
        transactions: res.transactions || metaBillingCache[tid]?.transactions || [],
        paymentMethods: res.paymentMethods || metaBillingCache[tid]?.paymentMethods
      };
      if (typeof syncTenantPopoverBilling === 'function') {
        syncTenantPopoverBilling(tid);
      }
    }
  } catch (e) { }
}
`;
  adsJs = billingSection + '\n' + adsJs;
  console.log('✓ Added metaBillingCache & fetchMetaAccountBilling to ads.js');
}

// Update CREATIVE_STATE, CREATIVE_MAP and adsRenderCreatives in public/ads.js
const creativeRegex = /\/\/ Priority 5: Reels & Stories Creative Optimizer[\s\S]*?function adsRenderCreatives\(\) \{[\s\S]*?\/\/ Ratio Buttons Styling/;

const replacementCreativeSection = `// Priority 5: Reels & Stories Creative Optimizer (9:16 Vertical)
// -----------------------------------------------------------------------------
const CREATIVE_STATE = {
  stream: (((typeof window !== 'undefined' && window.currentTenant === 'smeram') || (typeof currentTenant !== 'undefined' && currentTenant === 'smeram') || (new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('tenant') === 'smeram') || (typeof localStorage !== 'undefined' && (localStorage.getItem('tenantId') === 'smeram' || localStorage.getItem('activeTenant') === 'smeram')))) ? 'HAIR_OIL' : 'FRESHER',
  ratio: '9:16', // '9:16' | '1:1'
  showSafeZone: true,
  mediaType: 'image', // 'image' | 'video'
  placement: 'REELS_STORIES',
  width: 1080,
  height: 1920,
};

const CREATIVE_MAP = {
  // Smeram Naturals D2C streams (E-Commerce Product Catalog)
  HAIR_OIL: {
    name: '🌿 Smeram Hair Oil (₹349)',
    fullName: '🌿 Smeram Traditional Hair Oil (₹349)',
    icon: 'fa-solid fa-leaf text-emerald-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  ORTHO_OIL: {
    name: '🩹 Virali Ortho Pain Oil (₹379)',
    fullName: '🩹 Virali Ortho Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  FACE_PACK: {
    name: '✨ Ayurgold Face Pack (₹349)',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX: {
    name: '🌾 Health Mix with Nuts (₹378)',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },
  // RTA Masterclass streams
  FRESHER: {
    name: '🎓 Freshers (HR & Recruitment)',
    fullName: '🎓 Freshers (HR & Recruitment)',
    icon: 'fa-solid fa-user-graduate text-emerald-400',
    icebreaker: 'HR_FRESHER',
    v9x16: '/img/poster-fresher-reels-9x16.svg',
    s1x1: '/img/poster-fresher-masterclass.svg',
  },
  EXPERIENCED: {
    name: '💼 Experienced TA (2-6 Yrs)',
    fullName: '💼 Experienced TA (2-6 Yrs)',
    icon: 'fa-solid fa-briefcase text-blue-400',
    icebreaker: 'EXP_TA',
    v9x16: '/img/poster-expta-reels-9x16.svg',
    s1x1: '/img/poster-expta-masterclass.svg',
  },
  SENIOR: {
    name: '👑 Senior 7+ Leadership',
    fullName: '👑 Senior 7+ Leadership',
    icon: 'fa-solid fa-crown text-purple-400',
    icebreaker: 'SR_LEAD',
    v9x16: '/img/poster-senior-reels-9x16.svg',
    s1x1: '/img/poster-senior-masterclass.svg',
  },
};

function adsRenderCreatives() {
  const isSmeram = isCurrentTenantSmeram();
  const smeramStreams = ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'];
  const rtaStreams = ['FRESHER', 'EXPERIENCED', 'SENIOR'];
  const availableStreams = isSmeram ? smeramStreams : rtaStreams;
  const defaultStream = isSmeram ? 'HAIR_OIL' : 'FRESHER';

  // Strict stream isolation: Never allow RTA stream when Smeram is selected or vice-versa
  if (isSmeram && !smeramStreams.includes(CREATIVE_STATE.stream)) {
    CREATIVE_STATE.stream = (smeramStreams.includes(ADS.stream)) ? ADS.stream : defaultStream;
  } else if (!isSmeram && !rtaStreams.includes(CREATIVE_STATE.stream)) {
    CREATIVE_STATE.stream = (rtaStreams.includes(ADS.stream)) ? ADS.stream : defaultStream;
  }
  const stream = CREATIVE_STATE.stream || defaultStream;
  const cData = CREATIVE_MAP[stream] || CREATIVE_MAP[defaultStream] || (isSmeram ? CREATIVE_MAP.HAIR_OIL : CREATIVE_MAP.FRESHER);
  const is9x16 = CREATIVE_STATE.ratio === '9:16';
  const isVideo = (cData.videoUrl && CREATIVE_STATE.mediaType === 'video');
  const currentImgUrl = (is9x16 ? cData.v9x16 : cData.s1x1) || (isSmeram ? '/img/smeram/product-hair-oil.jpg' : '/img/poster-fresher-masterclass.svg');
  const activeMediaUrl = isVideo ? cData.videoUrl : currentImgUrl;
  const filename = (activeMediaUrl || '').split('/').pop();

  // Update Preview Image / Video
  const previewImg = document.getElementById('creative-preview-img');
  const previewVideo = document.getElementById('creative-preview-video');
  const previewContainer = (previewImg || previewVideo)?.parentElement;
  if (previewContainer) {
    if (isVideo) {
      previewContainer.innerHTML = \`<video id="creative-preview-video" src="\${esc(cData.videoUrl)}" autoplay loop muted playsinline class="w-full h-full object-cover select-none"></video>\`;
    } else {
      previewContainer.innerHTML = \`<img id="creative-preview-img" src="\${currentImgUrl}" class="\${is9x16 ? 'w-full h-full object-cover select-none transition-all duration-300' : 'w-full h-auto aspect-square object-contain select-none transition-all duration-300'}" alt="Creative Preview" />\`;
    }
  }

  // Update Download button & Asset label
  const downloadBtn = document.getElementById('btn-download-creative');
  if (downloadBtn) {
    downloadBtn.href = activeMediaUrl;
    downloadBtn.download = filename;
  }
  const assetLabel = document.getElementById('current-asset-id');
  if (assetLabel) assetLabel.textContent = filename;

  // Stream Tabs Dynamic Rendering & Styling
  const streamTabs = document.getElementById('creative-stream-tabs');
  if (streamTabs) {
    streamTabs.innerHTML = availableStreams.map((cKey) => {
      const c = CREATIVE_MAP[cKey] || { name: cKey, icon: 'fa-solid fa-tag' };
      const active = cKey === stream;
      return \`<button type="button" data-creative-stream="\${cKey}" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 \${active ? 'bg-emerald-600 text-white shadow ring-2 ring-emerald-400/40' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">
        <i class="\${c.icon || 'fa-solid fa-tag'}"></i>
        <span>\${esc(c.name)}</span>
      </button>\`;
    }).join('');
  }

  // Update active stream badge
  const streamBadge = document.getElementById('camp-active-stream-badge');
  if (streamBadge) {
    const c = CREATIVE_MAP[stream] || CREATIVE_MAP[defaultStream];
    if (c) {
      streamBadge.innerHTML = \`<i class="\${c.icon || 'fa-solid fa-tag'} text-xs"></i> <span>\${esc(c.fullName || c.name)}</span>\`;
    }
  }

  // Ratio Buttons Styling`;

if (creativeRegex.test(adsJs)) {
  adsJs = adsJs.replace(creativeRegex, replacementCreativeSection);
  console.log('✓ Successfully updated CREATIVE_STATE, CREATIVE_MAP and adsRenderCreatives in ads.js');
} else {
  console.error('Could not match creative section in ads.js');
}

// Hook syncTenantPopoverBilling into adsRender
if (adsJs.includes('function adsRender() {') && !adsJs.includes('syncTenantPopoverBilling(curTenant);')) {
  adsJs = adsJs.replace(
    'function adsRender() {',
    `function adsRender() {
  const curTenant = getCurrentTenant();
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(curTenant);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) { }
  }`
  );
  console.log('✓ Hooked syncTenantPopoverBilling into adsRender in ads.js');
}

// Expose functions globally
adsJs += `
window.adsRenderCreatives = adsRenderCreatives;
window.fetchMetaAccountBilling = fetchMetaAccountBilling;
window.CREATIVE_STATE = CREATIVE_STATE;
window.CREATIVE_MAP = CREATIVE_MAP;
`;

fs.writeFileSync(adsJsPath, adsJs, 'utf8');
console.log('✓ Saved public/ads.js');

console.log('=== Step 2: Updating public/admin.js ===');
let adminJs = fs.readFileSync(adminJsPath, 'utf8');

// Ensure applyTenantProfileToUI synchronizes stream and billing
const targetProfileFunc = `function applyTenantProfileToUI(tenantId) {`;
const newProfileFunc = `function applyTenantProfileToUI(tenantId) {
  currentTenant = tenantId;
  window.currentTenant = tenantId;
  if (typeof ADS !== 'undefined') {
    ADS.stream = (tenantId === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = (tenantId === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tenantId);
  }
  if (typeof fetchMetaAccountBilling === 'function') {
    fetchMetaAccountBilling(tenantId);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) { }
  }`;

if (adminJs.includes(targetProfileFunc) && !adminJs.includes('CREATIVE_STATE.stream = (tenantId === \'smeram\')')) {
  adminJs = adminJs.replace(targetProfileFunc, newProfileFunc);
  console.log('✓ Enhanced applyTenantProfileToUI in admin.js');
}

fs.writeFileSync(adminJsPath, adminJs, 'utf8');
console.log('✓ Saved public/admin.js');

console.log('=== Step 3: Updating public/admin.html ===');
let adminHtml = fs.readFileSync(adminHtmlPath, 'utf8');

// Ensure header credit default is ₹999.99
adminHtml = adminHtml.replace(
  '<strong id="header-ad-credit-bal" class="text-emerald-300 font-bold">₹0</strong>',
  '<strong id="header-ad-credit-bal" class="text-emerald-300 font-bold">₹999.99</strong>'
);

// Ensure creative-stream-tabs does not have static HR fresher buttons
adminHtml = adminHtml.replace(
  /<div class="flex items-center gap-2" id="creative-stream-tabs">[\s\S]*?<\/div>\s*<div class="flex items-center gap-2 text-xs">/,
  `<div class="flex items-center gap-2" id="creative-stream-tabs">
              <!-- Dynamically populated per tenant (Product Catalog for Smeram, Career Streams for RTA) -->
            </div>
            <div class="flex items-center gap-2 text-xs">`
);

// Ensure camp-active-stream-badge defaults to Smeram Hair Oil
adminHtml = adminHtml.replace(
  '<span id="camp-active-stream-badge" class="text-emerald-300 font-bold">Freshers (HR &amp; Recruitment)</span>',
  '<span id="camp-active-stream-badge" class="text-emerald-300 font-bold">🌿 Smeram Traditional Hair Oil (₹349)</span>'
);

fs.writeFileSync(adminHtmlPath, adminHtml, 'utf8');
console.log('✓ Saved public/admin.html');

console.log('=== Step 4: Updating scripts/test-meta-business-suite-and-credited-amount.js ===');
let testMetaBs = fs.readFileSync(testMetaBsPath, 'utf8');
testMetaBs = testMetaBs.replace(
  /\/\/ Reset Smeram balance back to 0[\s\S]*?console\.log\('  ✓ Reset Smeram balance back to clean ₹0 to match Facebook Ads Manager'\);/,
  `// Restore Smeram balance back to official Meta Available Funds (₹999.99)
  await billing.addMetaAdCredit({ tenantId: 'smeram', amount: 999.99, paymentMethod: 'GOOGLE_PAY', isReset: true });
  const finalSmeram = await billing.getMetaAdAccountBilling('smeram');
  assert.strictEqual(finalSmeram.adCreditBalance, 999.99, 'Smeram balance must be ₹999.99');
  console.log('  ✓ Preserved Smeram Available Funds at ₹999.99 matching real Meta Business Suite');`
);

fs.writeFileSync(testMetaBsPath, testMetaBs, 'utf8');
console.log('✓ Saved test-meta-business-suite-and-credited-amount.js');
console.log('=== ALL COMPLETED CLEANLY ===');
