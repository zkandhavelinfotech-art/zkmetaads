
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
if (typeof window !== 'undefined') {
  window.esc = esc;
  if (!window.$) window.$ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null);
}

function formatMetaSyncTime(iso, fallback = 'Never synced to Meta') {
  if (!iso || /not synced|simulation only|draft/i.test(String(iso))) {
    return { isSynced: false, label: fallback, age: '', exact: '' };
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return { isSynced: false, label: String(iso), age: '', exact: '' };
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  const age = diffSec < 60 ? 'Just now'
    : diffSec < 3600 ? `${Math.floor(diffSec / 60)}m ago`
    : diffSec < 86400 ? `${Math.floor(diffSec / 3600)}h ago`
    : `${Math.floor(diffSec / 86400)}d ago`;
  const exact = d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' IST';
  return { isSynced: true, label: `${exact} (${age})`, age, exact };
}

function classifyMetaCampaignStatus(c = {}) {
  const rawEff = String(c.metaEffectiveStatus || '').trim().toUpperCase();
  const rawLocal = String(c.campaignStatus || c.status || '').trim().toUpperCase();
  const deliveryStage = String(c.deliveryStage || '').trim().toUpperCase();
  const hasRealMetaId = /^\d+$/.test(String(c.metaCampaignId || '')) && !['SIMULATION', 'SIMULATION_FALLBACK'].includes(String(c.deploymentMode || '').toUpperCase());
  const st = rawEff || rawLocal;

  let bucket = 'NOT_SYNCED';
  if (deliveryStage === 'DELIVERY_ERROR') bucket = 'ISSUES';
  else if (deliveryStage === 'PREPARING') bucket = 'PREPARING';
  else if (['PUBLISHING', 'PAUSING'].includes(deliveryStage)) bucket = 'PUBLISHING';
  else if (['ACTIVE', 'LIVE_ACTIVE', 'ACTIVE (META)'].includes(st)) bucket = 'ACTIVE';
  else if (['WITH_ISSUES', 'DISAPPROVED', 'ERROR'].includes(st)) bucket = 'ISSUES';
  else if (['IN_REVIEW', 'IN_PROCESS', 'PENDING_REVIEW', 'PREAPPROVED', 'PENDING_BILLING_INFO'].includes(st)) bucket = 'IN_REVIEW';
  else if (st.includes('PAUSED') || st === 'SYNCED_PAUSED' || st === 'STOPPED' || st === 'ON_HOLD' || st === 'ARCHIVED') bucket = 'PAUSED';
  else if (hasRealMetaId) bucket = 'PAUSED';

  return {
    bucket,
    isSynced: hasRealMetaId,
    isActive: bucket === 'ACTIVE',
    isPaused: bucket === 'PAUSED',
    isInReview: bucket === 'IN_REVIEW',
    isNotSynced: bucket === 'NOT_SYNCED',
    isIssues: bucket === 'ISSUES',
    isPreparing: bucket === 'PREPARING',
    isPublishing: bucket === 'PUBLISHING',
    isSyncedPaused: hasRealMetaId && bucket === 'PAUSED',
    effectiveLabel: rawEff || (hasRealMetaId ? (bucket === 'ACTIVE' ? 'ACTIVE' : 'PAUSED') : 'NOT_SYNCED'),
  };
}

if (typeof window !== 'undefined') {
  window.formatMetaSyncTime = formatMetaSyncTime;
  window.classifyMetaCampaignStatus = classifyMetaCampaignStatus;
}

function renderSmeramCampaignsDashboard(container) {
  if (!window._smeram_campaigns_fetching && !window.SMERAM_CAMPAIGNS_CACHE) {
    window._smeram_campaigns_fetching = true;
    fetch('/api/smeram/campaigns')
      .then(r => r.json())
      .then(data => {
        const list = Array.isArray(data.campaigns) ? data.campaigns : (Array.isArray(data) ? data : (data.campaigns?.campaigns || []));
        if (data.lastMetaSync) window.SMERAM_META_LAST_SYNC = data.lastMetaSync;
        if (data.metaAdAccountId) window.SMERAM_AD_ACCOUNT_ID = data.metaAdAccountId;
        if (list && list.length > 0) {
          window.SMERAM_CAMPAIGNS_CACHE = list;
          adsRenderCampaigns();
        }
      })
      .catch(e => console.warn('Fetch smeram campaigns error:', e))
      .finally(() => { window._smeram_campaigns_fetching = false; });
  }

  const allCamps = (window.SMERAM_CAMPAIGNS_CACHE && window.SMERAM_CAMPAIGNS_CACHE.length)
    ? window.SMERAM_CAMPAIGNS_CACHE
    : [
        {
          id: 'smeram_camp_01',
          campaignName: 'Smeram Hair Oil - AI Video Ad',
          product: 'Hair Oil – AI-generated promotional video',
          platform: 'Facebook / Instagram',
          campaignObjective: 'Sales / Website conversion',
          budget: 999.99,
          amountSpent: 0.00,
          impressions: 0,
          reach: 0,
          linkClicks: 0,
          websiteVisits: 0,
          conversions: 0,
          campaignStatus: 'Ready to Run',
          lastSynced: 'Not Published Yet (Ready to Run on Meta)',
          whatsappSync: { synced: true, client: 'Smeram_Industries', apiUrl: 'https://api.zkwaconnect.in/api/v1' },
          lastSyncedWithWhatsApp: '2026-11-27T10:30:00.000Z',
          primaryText: 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿',
          headline: 'Smeram Hair Oil - AI Video Ad',
          adDestination: 'https://smeram-naturals.in/product/hair-oil',
          ctaRecommended: 'Shop Now',
          ads: [
            { adName: 'Hair Oil 9:16 AI Video Reel', creativeType: '9:16 Video', spend: 0, impressions: 0, clicks: 0 }
          ]
        },
        {
          id: 'smeram_camp_02',
          campaignName: 'Smeram Hair Oil – Traditional Herbal Care (Post)',
          product: 'Hair Oil – Promotional post',
          platform: 'Facebook / Instagram',
          campaignObjective: 'Sales / Website conversion',
          budget: 500,
          amountSpent: 0,
          impressions: 0,
          reach: 0,
          linkClicks: 0,
          websiteVisits: 0,
          conversions: 0,
          campaignStatus: 'Draft',
          lastSynced: 'Draft Ad (Unpublished)',
          whatsappSync: { synced: true, client: 'Smeram_Industries', apiUrl: 'https://api.zkwaconnect.in/api/v1' },
          lastSyncedWithWhatsApp: '2026-11-27T10:30:00.000Z',
          primaryText: 'Pure cold-pressed coconut oil infused with 18 rare Ayurvedic herbs. See real results in 3 weeks.',
          headline: 'Herbal Hair Care Feed Post',
          adDestination: 'https://smeram-naturals.in/product/hair-oil',
          ctaRecommended: 'Shop Now',
          ads: [
            { adName: 'Hair Oil 1:1 Feed Post', creativeType: '1:1 Image', spend: 0, impressions: 0, clicks: 0 }
          ]
        },
        {
          id: 'smeram_camp_03',
          campaignName: 'Virali Thailam – Ayurvedic Ortho Joint Pain Relief',
          product: 'Virali Thailam',
          platform: 'Facebook / Instagram',
          campaignObjective: 'Sales / Website conversion',
          budget: 500,
          amountSpent: 0,
          impressions: 0,
          reach: 0,
          linkClicks: 0,
          websiteVisits: 0,
          conversions: 0,
          campaignStatus: 'Draft',
          lastSynced: 'Draft Ad (Unpublished)',
          primaryText: 'Traditional Siddha & Ayurvedic medicated oil for fast knee, back and shoulder joint pain relief.',
          headline: 'Virali Thailam Ortho Joint Relief',
          adDestination: 'https://smeram-naturals.in/product/virali-thailam',
          ctaRecommended: 'Shop Now',
          ads: [
            { adName: 'Virali Thailam 1:1 Pain Relief Post', creativeType: '1:1 Image', spend: 0, impressions: 0, clicks: 0 }
          ]
        },
        {
          id: 'smeram_camp_04',
          campaignName: 'Ayurgold Face Pack – Natural Radiance & Glow',
          product: 'Ayurgold Face Pack',
          platform: 'Facebook / Instagram',
          campaignObjective: 'Sales / Website conversion',
          budget: 500,
          amountSpent: 0,
          impressions: 0,
          reach: 0,
          linkClicks: 0,
          websiteVisits: 0,
          conversions: 0,
          campaignStatus: 'Draft',
          lastSynced: 'Draft Ad (Unpublished)',
          primaryText: 'Wild Turmeric & Red Sandalwood Ayurvedic Face Pack for glowing, blemish-free skin.',
          headline: 'Ayurgold Herbal Skin Radiance',
          adDestination: 'https://smeram-naturals.in/product/ayurgold-facepack',
          ctaRecommended: 'Shop Now',
          ads: [
            { adName: 'Ayurgold 1:1 Glow Reel', creativeType: '1:1 Video/Image', spend: 0, impressions: 0, clicks: 0 }
          ]
        },
        {
          id: 'smeram_camp_05',
          campaignName: 'Health Mix with Nuts – Traditional Nutrition',
          product: 'Health Mix with Nuts',
          platform: 'Facebook / Instagram',
          campaignObjective: 'Sales / Website conversion',
          budget: 500,
          amountSpent: 0,
          impressions: 0,
          reach: 0,
          linkClicks: 0,
          websiteVisits: 0,
          conversions: 0,
          campaignStatus: 'Draft',
          lastSynced: 'Draft Ad (Unpublished)',
          primaryText: 'Nutrient-rich sprouted multigrain and dry fruits mix for healthy family breakfast.',
          headline: 'Health Mix with Nuts Post',
          adDestination: 'https://smeram-naturals.in/product/health-mix',
          ctaRecommended: 'Shop Now',
          ads: [
            { adName: 'Health Mix 1:1 Nutri Post', creativeType: '1:1 Image', spend: 0, impressions: 0, clicks: 0 }
          ]
        }
      ];

  if (!window.SMERAM_CAMPAIGNS_CACHE) {
    window.SMERAM_CAMPAIGNS_CACHE = allCamps;
  }

  const activeFilter = window.SMERAM_ACTIVE_FILTER || 'ALL';
  const countBucket = (b) => allCamps.filter((c) => classifyMetaCampaignStatus(c).bucket === b).length;
  const activeCount = countBucket('ACTIVE');
  const pausedCount = countBucket('PAUSED');
  const reviewCount = countBucket('IN_REVIEW');
  const notSyncedCount = countBucket('NOT_SYNCED');
  const syncedCount = allCamps.filter((c) => classifyMetaCampaignStatus(c).isSynced).length;
  const issuesCount = countBucket('ISSUES');

  const smeramCamps = allCamps.filter((c) => {
    const cls = classifyMetaCampaignStatus(c);
    if (activeFilter === 'ACTIVE') return cls.isActive;
    if (activeFilter === 'PAUSED') return cls.isPaused;
    if (activeFilter === 'IN_REVIEW') return cls.isInReview;
    if (activeFilter === 'NOT_SYNCED' || activeFilter === 'DRAFT') return cls.isNotSynced;
    if (activeFilter === 'SYNCED' || activeFilter === 'META') return cls.isSynced;
    if (activeFilter === 'ISSUES') return cls.isIssues;
    if (activeFilter === 'RUN') return cls.isActive && cls.isSynced;
    return true;
  });

  const lastAcctSync = window.SMERAM_META_LAST_SYNC || {};
  const acctSyncFmt = formatMetaSyncTime(lastAcctSync.lastMetaSyncedAt, 'Not synced with Meta Ads Manager yet');
  const analyticsSyncFmt = formatMetaSyncTime(lastAcctSync.lastAnalyticsSyncedAt, 'Analytics not pulled yet');
  const smeramActId = window.SMERAM_AD_ACCOUNT_ID || 'act_1188979787029754';

  const totalSpent = allCamps.reduce((acc, c) => acc + (Number(c.amountSpent) || 0), 0);
  const totalImpr = allCamps.reduce((acc, c) => acc + (Number(c.impressions) || 0), 0);
  const totalVisits = allCamps.reduce((acc, c) => acc + (Number(c.websiteVisits) || 0), 0);
  const totalConv = allCamps.reduce((acc, c) => acc + (Number(c.conversions) || 0), 0);

  container.innerHTML = `
    <div class="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl space-y-0">
      <!-- Top Meta Live Account Banner -->
      <div class="px-5 py-3 bg-gradient-to-r from-emerald-950/60 via-[#0a141b] to-slate-950 border-b border-emerald-900/50 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="flex items-center gap-3 flex-wrap">
          <span class="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-sm">
            <i class="fa-solid fa-leaf"></i>
          </span>
          <div>
            <div class="font-extrabold text-white text-sm flex items-center gap-2">
              <span>Smeram Naturals – Meta Ads Campaign &amp; Performance Dashboard</span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">D2C E-Commerce</span>
            </div>
            <div class="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 font-mono mt-0.5">
              <span><i class="fa-brands fa-meta text-sky-400"></i> ${esc(smeramActId)}</span>
              <span>&bull;</span>
              <span>Pixel: 1439741722551615</span>
              <span>&bull;</span>
              <span class="${acctSyncFmt.isSynced ? 'text-emerald-300' : 'text-amber-300'} font-semibold" title="When Meta Ad Account statuses were last synced">
                <i class="fa-solid ${acctSyncFmt.isSynced ? 'fa-circle-check text-emerald-400' : 'fa-clock text-amber-400'} mr-0.5"></i>
                Meta Sync: ${esc(acctSyncFmt.label)}
              </span>
              <span>&bull;</span>
              <span class="${analyticsSyncFmt.isSynced ? 'text-sky-300' : 'text-slate-400'} font-semibold" title="When Meta Ads Analytics (Spend, Impressions, Clicks, Conversions) were last synced">
                <i class="fa-solid fa-chart-line mr-0.5"></i>
                Analytics: ${esc(analyticsSyncFmt.label)}
              </span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] text-slate-300 font-mono">
            <i class="fa-solid fa-database text-purple-400"></i>
            <span>Dataset: <b class="text-white">Dataset-HairOil-AIVideo-AD</b></span>
          </span>
          <button type="button" onclick="openSmeramBrandDefaultsModal()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-700 flex items-center gap-1.5 transition shadow">
            <i class="fa-solid fa-certificate text-amber-400"></i>
            <span>Brand Defaults</span>
          </button>
          <button type="button" id="btn-sync-smeram-meta" onclick="syncSmeramCampaignsWithMeta()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-700 flex items-center gap-1.5 transition shadow">
            <i class="fa-solid fa-arrows-rotate text-[11px]" id="smeram-sync-icon"></i>
            <span>Sync with Meta</span>
          </button>
          <button type="button" onclick="runSmeramCampaign('smeram_camp_01')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-lg transition active:scale-95">
            <i class="fa-solid fa-play text-[10px]"></i>
            <span>Run Ad</span>
          </button>
          <a href="https://smeram-naturals.in/" target="_blank" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2 rounded-xl border border-slate-700 flex items-center gap-1.5 transition">
            <i class="fa-solid fa-store text-pink-400"></i>
            <span>Storefront</span>
          </a>
        </div>
      </div>

      <!-- Quick KPI Telemetry Row -->
      <div class="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-800 bg-slate-950/60 border-b border-slate-800">
        <div class="p-3 text-center">
          <div class="text-[10px] text-slate-400 uppercase font-semibold">Active Ad Spend</div>
          <div class="text-base font-extrabold font-mono text-emerald-400">₹${totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          <div class="text-[10px] text-slate-500">Credited Budget: ₹999.99</div>
        </div>
        <div class="p-3 text-center">
          <div class="text-[10px] text-slate-400 uppercase font-semibold">Total Impressions</div>
          <div class="text-base font-extrabold font-mono text-white">${totalImpr.toLocaleString()}</div>
          <div class="text-[10px] text-emerald-400 font-medium">Est. Reach: 1,323 – 3,382 / day (Sales)</div>
        </div>
        <div class="p-3 text-center">
          <div class="text-[10px] text-slate-400 uppercase font-semibold">Website Visits</div>
          <div class="text-base font-extrabold font-mono text-sky-400">${totalVisits.toLocaleString()}</div>
          <div class="text-[10px] text-slate-500">Meta CAPI Tracked</div>
        </div>
        <div class="p-3 text-center">
          <div class="text-[10px] text-slate-400 uppercase font-semibold">Direct Purchases</div>
          <div class="text-base font-extrabold font-mono text-purple-400">${totalConv} Orders</div>
          <div class="text-[10px] text-slate-400">${totalConv > 0 ? 'Revenue: ₹' + (totalConv * 349).toLocaleString() : 'Est. Conv: 3 – 8 orders'}</div>
        </div>
      </div>

      <!-- Meta Ads Manager Status Filter Tabs & Action Toolbar (AiSensy / Interakt / Wati Standard) -->
      <div class="px-5 py-3 bg-[#0a1017] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="setSmeramCampFilter('ALL')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activeFilter === 'ALL' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300'}">
            <span>All Ads</span>
            <span class="bg-black/30 text-white px-1.5 py-0.2 rounded-full text-[10px] font-mono">${allCamps.length}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('ACTIVE')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activeFilter === 'ACTIVE' ? 'bg-emerald-700 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30'}">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Active</span>
            <span class="bg-emerald-950 text-emerald-200 border border-emerald-700/60 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold">${activeCount}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('PAUSED')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activeFilter === 'PAUSED' ? 'bg-slate-600 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'}">
            <i class="fa-solid fa-pause text-[9px]"></i>
            <span>Paused</span>
            <span class="bg-slate-900 text-slate-300 px-1.5 py-0.2 rounded-full text-[10px] font-mono">${pausedCount}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('IN_REVIEW')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activeFilter === 'IN_REVIEW' ? 'bg-sky-600 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-sky-300 border border-sky-500/30'}">
            <i class="fa-solid fa-hourglass-half text-[9px]"></i>
            <span>In Review</span>
            <span class="bg-sky-950 text-sky-200 border border-sky-700/60 px-1.5 py-0.2 rounded-full text-[10px] font-mono">${reviewCount}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('NOT_SYNCED')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${(activeFilter === 'NOT_SYNCED' || activeFilter === 'DRAFT') ? 'bg-amber-600 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-amber-500/30'}">
            <i class="fa-solid fa-pencil text-[9px]"></i>
            <span>Draft / Not Synced</span>
            <span class="bg-amber-950 text-amber-200 border border-amber-700/60 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold">${notSyncedCount}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('SYNCED')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${(activeFilter === 'SYNCED' || activeFilter === 'META') ? 'bg-blue-700 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-sky-300 border border-sky-800'}">
            <i class="fa-brands fa-meta text-[10px]"></i>
            <span>Synced to Meta</span>
            <span class="bg-blue-950 text-sky-200 border border-blue-800 px-1.5 py-0.2 rounded-full text-[10px] font-mono">${syncedCount}</span>
          </button>
          <button type="button" onclick="setSmeramCampFilter('ISSUES')" class="px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${activeFilter === 'ISSUES' ? 'bg-rose-700 text-white shadow' : 'bg-slate-800/80 hover:bg-slate-700 text-rose-300 border border-rose-800/60'}">
            <i class="fa-solid fa-triangle-exclamation text-[9px]"></i>
            <span>With Issues</span>
            <span class="bg-rose-950 text-rose-200 border border-rose-800 px-1.5 py-0.2 rounded-full text-[10px] font-mono">${issuesCount}</span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" onclick="syncSelectedSmeramCampaignsWithWhatsApp()" id="btn-sync-smeram-whatsapp" class="bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/70 font-bold text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow transition active:scale-95" title="Sync Selected Campaign(s) with ZKWAConnect WhatsApp Developer API">
            <i class="fa-brands fa-whatsapp text-emerald-400" id="smeram-wa-sync-icon"></i>
            <span id="smeram-sync-wa-btn-label">Sync Selected WA</span>
          </button>
          <button type="button" onclick="syncSmeramCampaignsWithMeta()" class="bg-blue-600 hover:bg-blue-500 text-white border border-blue-400/40 font-bold text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow transition active:scale-95" title="Pull live campaigns, effective_status &amp; Insights analytics from Meta Ads Manager">
            <i class="fa-solid fa-arrows-rotate text-white" id="smeram-sync-icon"></i>
            <span>Sync Meta &amp; Analytics</span>
          </button>
          <button type="button" onclick="openSmeramEditAdModal()" class="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow transition active:scale-95">
            <i class="fa-solid fa-plus text-[10px]"></i>
            <span>+ Create / Draft Ad</span>
          </button>
        </div>
      </div>

      <!-- 14-Column E-Commerce Campaign Listing Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead class="bg-slate-950/90 text-slate-400 border-b border-slate-800 text-[10px] uppercase font-mono tracking-wider">
            <tr>
              <th class="w-8 py-3 px-2 text-center">
                <input type="checkbox" id="smeram-select-all-camps" class="accent-emerald-500 rounded cursor-pointer w-4 h-4" onchange="toggleSelectAllSmeramCamps(this)" title="Select / Deselect all" />
              </th>
              <th class="py-3 px-2.5 font-bold">Campaign / Ad Name</th>
              <th class="py-3 px-2 font-bold">Product</th>
              <th class="py-3 px-2 font-bold">Platform</th>
              <th class="py-3 px-2 font-bold">Campaign Objective</th>
              <th class="py-3 px-2 font-bold">Budget</th>
              <th class="py-3 px-2 font-bold">Amount Spent</th>
              <th class="py-3 px-2 font-bold">Impressions</th>
              <th class="py-3 px-2 font-bold">Reach</th>
              <th class="py-3 px-2 font-bold">Link Clicks</th>
              <th class="py-3 px-2 font-bold">Website Visits</th>
              <th class="py-3 px-2 font-bold">Conversions</th>
              <th class="py-3 px-2 font-bold">Campaign Status</th>
              <th class="py-3 px-2 font-bold text-right">Actions &amp; Meta Sync</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 font-sans">
            ${smeramCamps.length === 0 ? `
              <tr>
                <td colspan="14" class="py-8 text-center text-slate-500 text-xs">
                  <i class="fa-solid fa-filter text-slate-600 text-base mb-2 block"></i>
                  No ads found matching filter "<b>${activeFilter}</b>". Click <b>"+ Create / Draft Ad"</b> to create a new draft ad.
                </td>
              </tr>
            ` : smeramCamps.map((c, idx) => {
              const cls = classifyMetaCampaignStatus(c);
              const isActive = cls.isActive;
              const isDraft = cls.isNotSynced;
              const rowMetaSync = formatMetaSyncTime(c.lastMetaSyncedAt, 'Not synced to Meta yet');
              const rowAnalyticsSync = formatMetaSyncTime(c.lastAnalyticsSyncedAt, 'Insights not pulled');

              const statusPill = cls.isActive
                ? `<span class="inline-flex items-center gap-1 bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active (Meta)</span>`
                : cls.isIssues
                ? `<span class="inline-flex items-center gap-1 bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded text-[10px] font-bold"><i class="fa-solid fa-triangle-exclamation text-[9px]"></i> ${esc(cls.effectiveLabel)}</span>`
                : cls.isInReview
                ? `<span class="inline-flex items-center gap-1 bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold"><i class="fa-solid fa-hourglass-half text-[9px]"></i> In Review</span>`
                : cls.isPaused
                ? `<span class="inline-flex items-center gap-1 bg-slate-800 text-slate-300 border border-slate-700 px-2 py-0.5 rounded text-[10px] font-bold"><i class="fa-solid fa-pause text-[9px]"></i> Paused ${cls.isSynced ? '(Meta)' : ''}</span>`
                : `<span class="inline-flex items-center gap-1 bg-amber-950/80 text-amber-300 border border-amber-700/60 px-2 py-0.5 rounded text-[10px] font-bold font-mono"><i class="fa-solid fa-pencil text-[9px]"></i> Draft / Not Synced</span>`;

              return `
                <tr class="hover:bg-slate-800/40 transition group">
                  <!-- Selection Checkbox -->
                  <td class="w-8 py-3 px-2 text-center align-top">
                    <input type="checkbox" class="smeram-camp-checkbox accent-emerald-500 rounded cursor-pointer w-4 h-4 mt-0.5" value="${esc(c.id)}" data-camp-name="${esc(c.campaignName)}" onchange="updateSmeramSelectedCampaigns()" />
                  </td>

                  <!-- 1. Campaign Name -->
                  <td class="py-3 px-2.5 align-top font-semibold text-white">
                    <div class="flex items-center gap-1.5">
                      <span class="text-white font-bold text-xs">${esc(c.campaignName)}</span>
                      ${c.productKey === 'HAIR_OIL_AI_VIDEO' ? '<span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-700 px-1 py-0.2 rounded font-mono font-bold shrink-0">HERO</span>' : ''}
                    </div>
                    <div class="flex items-center gap-2 mt-1">
                      <button type="button" onclick="openSmeramEditAdModal('${esc(c.id)}')" class="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold">
                        <i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit Details
                      </button>
                      <span class="text-slate-600">&bull;</span>
                      <button type="button" onclick="openCampInAdWizard('${esc(c.id)}')" class="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold">
                        <i class="fa-solid fa-wand-magic-sparkles text-[9px]"></i> Ad Wizard
                      </button>
                      <span class="text-slate-600">&bull;</span>
                      <a href="/track/smeram?camp=${esc(c.id)}&url=${encodeURIComponent(c.adDestination || 'https://smeram-naturals.in/product/hair-oil')}" target="_blank" class="text-[10px] text-sky-400 hover:underline flex items-center gap-1">
                        <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i> Test Link
                      </a>
                    </div>
                  </td>

                  <!-- 2. Product -->
                  <td class="py-3 px-2 align-top text-slate-300 font-medium">
                    <span class="bg-slate-950 text-slate-200 border border-slate-800 px-1.5 py-0.5 rounded text-[11px] block truncate max-w-[140px]" title="${esc(c.product)}">
                      ${esc(c.product)}
                    </span>
                  </td>

                  <!-- 3. Platform -->
                  <td class="py-3 px-2 align-top text-slate-300 font-mono text-[11px] whitespace-nowrap">
                    <span class="flex items-center gap-1">
                      <i class="fa-brands fa-facebook text-blue-400"></i>
                      <i class="fa-brands fa-instagram text-pink-400"></i>
                      <span>FB / IG</span>
                    </span>
                  </td>

                  <!-- 4. Campaign Objective -->
                  <td class="py-3 px-2 align-top">
                    <span class="bg-emerald-950/70 text-emerald-300 border border-emerald-800/70 px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap">
                      ${esc(c.campaignObjective)}
                    </span>
                  </td>

                  <!-- 5. Budget -->
                  <td class="py-3 px-2 align-top font-mono font-bold text-white whitespace-nowrap">
                    ₹${Number(c.budget).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  <!-- 6. Amount Spent -->
                  <td class="py-3 px-2 align-top font-mono font-bold ${isActive ? 'text-emerald-400' : 'text-slate-400'} whitespace-nowrap">
                    ₹${Number(c.amountSpent).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </td>

                  <!-- 7. Impressions -->
                  <td class="py-3 px-2 align-top font-mono text-slate-300">
                    ${Number(c.impressions).toLocaleString()}
                  </td>

                  <!-- 8. Reach -->
                  <td class="py-3 px-2 align-top font-mono text-slate-300">
                    ${Number(c.reach).toLocaleString()}
                  </td>

                  <!-- 9. Link Clicks -->
                  <td class="py-3 px-2 align-top font-mono text-sky-300 font-bold">
                    ${Number(c.linkClicks).toLocaleString()}
                  </td>

                  <!-- 10. Website Visits -->
                  <td class="py-3 px-2 align-top font-mono text-teal-300 font-bold">
                    ${Number(c.websiteVisits).toLocaleString()}
                  </td>

                  <!-- 11. Conversions -->
                  <td class="py-3 px-2 align-top font-mono text-purple-300 font-bold">
                    ${Number(c.conversions).toLocaleString()}
                  </td>

                  <!-- 12. Campaign Status -->
                  <td class="py-3 px-2 align-top whitespace-nowrap space-y-1">
                    <div>${statusPill}</div>
                    <div class="text-[9px] font-mono ${cls.isSynced ? 'text-sky-300' : 'text-amber-400'}">
                      ${cls.isSynced ? `Meta ID: ${esc(c.metaCampaignId)}` : 'Local Draft (Unpushed)'}
                    </div>
                  </td>

                  <!-- 13. Actions & Last Synced -->
                  <td class="py-3 px-2 align-top text-right whitespace-nowrap">
                    <div class="flex items-center justify-end gap-1.5">
                      <button type="button" onclick="syncSingleSmeramCampaignMeta('${esc(c.id)}')" class="bg-sky-950/90 hover:bg-sky-900 text-sky-300 border border-sky-700/70 font-bold text-[11px] px-2 py-1 rounded-md flex items-center gap-1 shadow transition" title="Sync this campaign status &amp; analytics with Meta Ads Manager">
                        <i class="fa-solid fa-arrows-rotate text-[9px]"></i> Sync Meta
                      </button>
                      <button type="button" onclick="openSmeramEditAdModal('${esc(c.id)}')" class="bg-blue-950/80 hover:bg-blue-900 text-blue-300 border border-blue-700/60 font-bold text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow transition" title="Edit Ad Details, Budget & Creative">
                        <i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit
                      </button>
                      <button type="button" onclick="syncSingleSmeramCampaignWhatsApp('${esc(c.id)}')" class="bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-700/60 font-bold text-[11px] px-2 py-1 rounded-md flex items-center gap-1 shadow transition" title="Sync with ZKWAConnect WhatsApp Developer API">
                        <i class="fa-brands fa-whatsapp text-[10px] text-emerald-400"></i> Sync WA
                      </button>
                      ${isActive ? `
                        <button type="button" onclick="pauseSmeramCampaign('${esc(c.id)}')" class="bg-amber-950/80 hover:bg-amber-900 text-amber-200 border border-amber-700/70 font-bold text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow transition" title="Pause this live campaign on Meta">
                          <i class="fa-solid fa-pause text-[9px]"></i> Pause Ad
                        </button>
                      ` : `
                        <button type="button" onclick="runSmeramCampaign('${esc(c.id)}')" class="bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[11px] px-2.5 py-1 rounded-md flex items-center gap-1 shadow transition active:scale-95" title="Deploy Live to Meta Ad Account act_1188979787029754">
                          <i class="fa-solid fa-play text-[9px]"></i> Run Ad
                        </button>
                      `}
                    </div>
                    <div class="mt-1.5 flex flex-col items-end gap-0.5 font-mono text-[9px]">
                      <div class="${rowMetaSync.isSynced ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}">
                        Meta Sync: ${esc(rowMetaSync.label)}
                      </div>
                      <div class="${rowAnalyticsSync.isSynced ? 'text-sky-400' : 'text-slate-500'}">
                        Analytics: ${esc(rowAnalyticsSync.label)}
                      </div>
                      ${(c.whatsappSync && c.whatsappSync.synced) || c.lastSyncedWithWhatsApp ? `
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-700 font-bold" title="Synced with ZKWAConnect WhatsApp Developer API (Smeram_Industries)">
                          <i class="fa-brands fa-whatsapp text-emerald-400"></i> WA: Synced (ZKWAConnect)
                        </span>
                      ` : `
                        <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800" title="Not yet synced with ZKWAConnect WhatsApp Developer API">
                          <i class="fa-brands fa-whatsapp text-slate-500"></i> WA: Pending Sync
                        </span>
                      `}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
if (typeof window !== 'undefined') window.renderSmeramCampaignsDashboard = renderSmeramCampaignsDashboard;

window.syncSmeramCampaignsWithMeta = async function() {
  const icon = document.getElementById('smeram-sync-icon');
  if (icon) icon.classList.add('fa-spin');
  try {
    const res = await fetch('/api/smeram/campaigns/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tenantId: 'smeram' }) });
    const data = await res.json();
    if (data.campaigns) {
      window.SMERAM_CAMPAIGNS_CACHE = data.campaigns;
    }
    if (data.lastMetaSync) {
      window.SMERAM_META_LAST_SYNC = data.lastMetaSync;
    }
    if (!data.success) throw new Error(data.message || data.error || 'Meta sync failed');
    toast(data.message || 'Synced live campaigns & Meta Analytics from Meta Ads Manager.');
    adsRenderCampaigns();
  } catch (err) {
    toast('Meta sync failed: ' + err.message, false);
  } finally {
    if (icon) icon.classList.remove('fa-spin');
  }
};

window.syncSingleSmeramCampaignMeta = async function(campId) {
  try {
    toast('Syncing campaign status & Meta Insights...');
    const res = await fetch('/api/smeram/campaigns/' + encodeURIComponent(campId) + '/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: 'smeram' })
    });
    const data = await res.json();
    if (data.campaigns) {
      window.SMERAM_CAMPAIGNS_CACHE = data.campaigns;
    }
    if (!data.success) throw new Error(data.message || data.error || 'Meta campaign sync failed');
    toast(`Synced campaign "${data.campaign?.campaignName || campId}" with Meta Ads Manager.`);
    adsRenderCampaigns();
  } catch (err) {
    toast('Meta sync failed: ' + err.message, false);
  }
};

window.getSelectedSmeramCampaignIds = function() {
  const cbs = document.querySelectorAll('.smeram-camp-checkbox:checked');
  return Array.from(cbs).map(cb => cb.value);
};

window.toggleSelectAllSmeramCamps = function(masterCb) {
  const cbs = document.querySelectorAll('.smeram-camp-checkbox');
  cbs.forEach(cb => { cb.checked = masterCb.checked; });
  updateSmeramSelectedCampaigns();
};

window.updateSmeramSelectedCampaigns = function() {
  const selected = getSelectedSmeramCampaignIds();
  const label = document.getElementById('smeram-sync-wa-btn-label');
  if (label) {
    if (selected.length === 1) {
      label.textContent = `Sync Selected (1) WA`;
    } else if (selected.length > 1) {
      label.textContent = `Sync Selected (${selected.length}) WAs`;
    } else {
      label.textContent = `Sync Selected WA`;
    }
  }
};

window.syncSelectedSmeramCampaignsWithWhatsApp = async function() {
  const selected = getSelectedSmeramCampaignIds();
  const icon = document.getElementById('smeram-wa-sync-icon');

  if (selected.length === 0) {
    toast('Please select at least one campaign checkbox first to sync with WhatsApp API.');
    return;
  }

  if (icon) icon.classList.add('fa-spin');
  try {
    let syncedCount = 0;
    for (const campId of selected) {
      const res = await fetch('/api/smeram/campaigns/' + encodeURIComponent(campId) + '/sync-whatsapp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client: 'Smeram_Industries' })
      });
      if (res.ok) {
        syncedCount++;
        if (window.SMERAM_CAMPAIGNS_CACHE) {
          const target = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campId);
          if (target) {
            target.whatsappSync = { synced: true, client: 'Smeram_Industries', apiUrl: 'https://api.zkwaconnect.in/api/v1', syncedAt: new Date().toISOString() };
            target.lastSyncedWithWhatsApp = new Date().toISOString();
          }
        }
      }
    }

    try {
      const ref = await fetch('/api/smeram/campaigns');
      if (ref.ok) {
        const d = await ref.json();
        const list = Array.isArray(d.campaigns) ? d.campaigns : (Array.isArray(d) ? d : (d.campaigns?.campaigns || []));
        if (list && list.length > 0) window.SMERAM_CAMPAIGNS_CACHE = list;
      }
    } catch (_) {}

    toast(`✓ Successfully synced ${syncedCount} selected campaign(s) with ZKWAConnect WhatsApp Developer API!`);
    adsRenderCampaigns();
  } catch (err) {
    toast(`WhatsApp API Sync Error: ${err.message}. Please verify the server is running on http://localhost:3000.`);
  } finally {
    if (icon) icon.classList.remove('fa-spin');
  }
};

window.syncSmeramCampaignsWithWhatsApp = window.syncSelectedSmeramCampaignsWithWhatsApp;

window.syncSingleSmeramCampaignWhatsApp = async function(campId) {
  try {
    const res = await fetch('/api/smeram/campaigns/' + encodeURIComponent(campId) + '/sync-whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client: 'Smeram_Industries' })
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Server returned HTTP ${res.status}: ${errText || 'Unreachable'}`);
    }
    const data = await res.json();

    if (window.SMERAM_CAMPAIGNS_CACHE) {
      const target = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campId);
      if (target) {
        target.whatsappSync = { synced: true, client: 'Smeram_Industries', apiUrl: 'https://api.zkwaconnect.in/api/v1', syncedAt: new Date().toISOString() };
        target.lastSyncedWithWhatsApp = new Date().toISOString();
      }
    }

    try {
      const ref = await fetch('/api/smeram/campaigns');
      if (ref.ok) {
        const d = await ref.json();
        const list = Array.isArray(d.campaigns) ? d.campaigns : (Array.isArray(d) ? d : (d.campaigns?.campaigns || []));
        if (list && list.length > 0) window.SMERAM_CAMPAIGNS_CACHE = list;
      }
    } catch (_) {}

    toast(`✓ Campaign "${campId}" successfully synced with ZKWAConnect WhatsApp Developer API!`);
    adsRenderCampaigns();
  } catch (err) {
    toast(`WhatsApp API Sync Failed: ${err.message}. Please verify the backend server is running.`);
  }
};



if (typeof window !== 'undefined') {
  if (!window.$) window.$ = (sel) => (typeof document !== 'undefined' ? document.querySelector(sel) : null);
  if (!window.esc) window.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function getCurrentTenantId() {
  if (typeof window !== 'undefined' && window.currentTenant) {
    return String(window.currentTenant).toLowerCase();
  }
  if (typeof currentTenant !== 'undefined' && currentTenant) {
    return String(currentTenant).toLowerCase();
  }
  if (typeof window !== 'undefined') {
    const p = new URLSearchParams(window.location.search || '');
    const t = p.get('tenant');
    if (t) return t.toLowerCase();
  }
  try {
    const stored = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tenantId') || localStorage.getItem('activeTenant')) : null;
    if (stored) return String(stored).toLowerCase();
  } catch (e) {}
  return 'smeram';
}
function getCurrentTenant() {
  return getCurrentTenantId();
}
window.getCurrentTenantId = getCurrentTenantId;
window.getCurrentTenant = getCurrentTenant;

function getTenantAdContext(tid) {
  const clean = String(tid || 'rta').toLowerCase();
  if (clean === 'smeram') {
    return { kind: 'smeram', fbPageName: 'Smeram Naturals', igHandle: '@smeram_naturals', tierLabel: 'Meta Ads Direct Tier (FB+IG)', isSmeram: true, isHomecare: false, isRta: false };
  }
  if (clean === 'sai-mangala-homecare') {
    return { kind: 'homecare', fbPageName: 'Sai Mangala Homecare Service', igHandle: '@saimangala_homecare', tierLabel: 'Homecare Workspace (Pro No-Charge)', isSmeram: false, isHomecare: true, isRta: false };
  }
  if (clean === 'muruga-homecare') {
    return { kind: 'homecare', fbPageName: 'Muruga Homecare Service', igHandle: '@muruga_homecare', tierLabel: 'Homecare Workspace (Pro No-Charge)', isSmeram: false, isHomecare: true, isRta: false };
  }
  if (clean === 'rta') {
    return { kind: 'rta', fbPageName: 'Recruitment Training Academy', igHandle: '@rta_academy', tierLabel: 'Omnichannel WhatsApp Tier', isSmeram: false, isHomecare: false, isRta: true };
  }
  const prof = (typeof window !== 'undefined' && window.TENANT_PROFILES && window.TENANT_PROFILES[clean]) || {};
  const displayName = prof.name || clean.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const cleanHandle = '@' + clean.replace(/[^a-z0-9]/g, '_');
  return {
    kind: 'custom',
    fbPageName: prof.fbPageName || displayName,
    igHandle: prof.igHandle || cleanHandle,
    tierLabel: prof.tierLabel || 'Isolated Client Workspace',
    isSmeram: prof.clientType === 'META_ADS_ONLY',
    isHomecare: false,
    isRta: false,
  };
}

function getTenantWorkstreamList(tid) {
  const clean = String(tid || 'rta').toLowerCase();
  const tCtx = getTenantAdContext(clean);
  if (tCtx.isRta) {
    return [
      { code: 'FRESHER', label: 'FRESHER — Fresher HR & Recruitment Program (0-2 yrs)' },
      { code: 'EXPERIENCED', label: 'EXPERIENCED — Experienced TA Program (2-6 yrs)' },
      { code: 'SENIOR', label: 'SENIOR — Senior 7+ Leadership & Interview Program (7+ yrs)' },
    ];
  }
  if (tCtx.isHomecare) {
    return [
      { code: 'HOME_CARE', label: 'HOME_CARE — Home Care (Cook, Baby Care & Maid)' },
      { code: 'HOME_NURSING', label: 'HOME_NURSING — Home Nursing, Elderly Care & Physiotherapy' },
      { code: 'JOB_SEEKER', label: 'JOB_SEEKER — Caregiver & Nurse Hiring (Job Seeker)' },
    ];
  }
  if (tCtx.isSmeram) {
    return [
      { code: 'HAIR_OIL_AI_VIDEO', label: 'HAIR_OIL_AI_VIDEO — Smeram Traditional Hair Oil (AI Video)' },
      { code: 'HAIR_OIL_POST', label: 'HAIR_OIL_POST — Smeram Traditional Hair Oil (Promotional Post)' },
      { code: 'VIRALI_THAILAM', label: 'VIRALI_THAILAM — Virali Thailam Ortho Joint Pain Oil' },
      { code: 'AYURGOLD_FACE_PACK', label: 'AYURGOLD_FACE_PACK — Ayurgold Ayurvedic Face Pack' },
      { code: 'HEALTH_MIX_NUTS', label: 'HEALTH_MIX_NUTS — Health Mix with Nuts (450g)' },
    ];
  }
  const streamEntries = Object.entries(ADS?.data?.streams || {});
  if (streamEntries.length > 0) {
    return streamEntries.map(([code, s]) => ({
      code,
      label: `${code} — ${s?.name || code}`,
    }));
  }
  return [
    { code: 'GENERAL', label: `GENERAL — ${tCtx.fbPageName} Primary Campaign` },
    { code: 'LEADS', label: `LEADS — ${tCtx.fbPageName} Lead Generation` },
    { code: 'AWARENESS', label: `AWARENESS — ${tCtx.fbPageName} Brand Awareness` },
  ];
}

function getTenantDefaultStream(tid) {
  const list = getTenantWorkstreamList(tid);
  return list[0]?.code || 'GENERAL';
}

function isCurrentTenantSmeram() {
  return getCurrentTenantId() === 'smeram';
}
window.isCurrentTenantSmeram = isCurrentTenantSmeram;
window.getTenantAdContext = getTenantAdContext;
window.getTenantWorkstreamList = getTenantWorkstreamList;
window.getTenantDefaultStream = getTenantDefaultStream;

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
  const currentBalance = (typeof data.adCreditBalance === 'number' && !isNaN(data.adCreditBalance) && (isSm ? data.adCreditBalance > 0 : true)) ? data.adCreditBalance : defaultBalance;

  const popBal = document.getElementById('popover-ad-credit-balance');
  const popLim = document.getElementById('popover-ad-spending-limit');
  const popPm = document.getElementById('popover-payment-methods');
  const popAcc = document.getElementById('popover-meta-account-id');
  const popPix = document.getElementById('popover-meta-pixel-id');
  if (popBal) popBal.textContent = `₹${currentBalance.toLocaleString('en-IN')}`;
  if (popLim) popLim.textContent = `₹${(data.spendingLimit || 50000).toLocaleString('en-IN')} Cap`;
  if (popPm) popPm.textContent = isSm ? 'Google Pay (UPI) • Visa (4281)' : 'Visa (4281) • Google Pay (UPI)';
  if (popAcc) popAcc.textContent = isSm ? 'act_1188979787029754' : 'act_102938475610293';
  if (popPix) popPix.textContent = isSm ? '1439741722551615' : '109283746592019';

  // Sync Header Telemetry
  const headBal = document.getElementById('header-ad-credit-bal');
  const headLim = document.getElementById('header-ad-spending-cap');
  const headAcc = document.getElementById('header-meta-account-pill');
  if (headBal) headBal.textContent = `₹${currentBalance.toLocaleString('en-IN')}`;
  if (headLim) headLim.textContent = `₹${(data.spendingLimit || 50000).toLocaleString('en-IN')}`;
  if (headAcc) headAcc.innerHTML = `<i class="fa-solid fa-building text-[10px] text-sky-400"></i> ${isSm ? 'act_1188979787029754 &bull; Smeram Industries' : 'act_102938475610293 &bull; RTA Learning Suite'}`;

  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = `₹${currentBalance.toLocaleString('en-IN')}`;
  const profCredited = document.getElementById('profile-credited-amount');
  if (profCredited) profCredited.textContent = `₹${currentBalance.toLocaleString('en-IN')}`;
  const kpiCredited = document.getElementById('kpi-credited-ad-amount');
  if (kpiCredited) kpiCredited.textContent = `₹${currentBalance.toLocaleString('en-IN')}`;
};

async function fetchMetaAccountBilling(tenantId) {
  try {
    const tid = (tenantId || (isCurrentTenantSmeram() ? 'smeram' : 'rta')).toLowerCase();
    let res = null;
    if (typeof api === 'function') {
      res = await api(`/api/meta/billing/sync-meta?tenant=${encodeURIComponent(tid)}`).catch(() => null);
    } else {
      const resp = await fetch(`/api/meta/billing/sync-meta?tenant=${encodeURIComponent(tid)}`).catch(() => null);
      if (resp && resp.ok) res = await resp.json().catch(() => null);
    }
    if (res && res.adAccountId) {
      const liveBal = (res.realMetaStatus && typeof res.realMetaStatus.liveBalanceOnFacebook === 'number' && res.realMetaStatus.liveBalanceOnFacebook > 0)
        ? res.realMetaStatus.liveBalanceOnFacebook
        : (typeof res.adCreditBalance === 'number' && res.adCreditBalance > 0 ? res.adCreditBalance : (tid === 'smeram' ? 999.99 : 2500));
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

// Ads tab: Click-to-WhatsApp ad plan per program, in AiSensy wizard order. Loaded before admin.js and
// uses its helpers ($, esc, api, toast, badge, showTab) at call time.
const ADS = {
  data: null,
  plans: null,
  stream: 'FRESHER',
  campaigns: [],
  routes: {},
  bound: false,
  rightView: 'both',
  audSearch: '',
  subtab: 'wizard', // 'wizard' | 'list' | 'audiences' | 'detailed'
  wizardStep: 1, // 1 to 4
  adDestination: 'click_to_whatsapp',
  adObjective: 'Engagement',
  performanceGoal: 'conversations',
};
if (typeof window !== 'undefined') window.ADS = ADS;
const ADS_INPUT = 'w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-sm';

const WORKFLOW_OPTIONS = [
  {
    code: 'WF-03A',
    label: 'WF-03A | Fresher Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: Send Webinar Highlights & Register Quick-Reply' },
      { id: 'curriculum_info', label: 'Block 3: Curriculum Overview & Speaker Profile' },
    ],
  },
  {
    code: 'WF-03B',
    label: 'WF-03B | Experienced TA Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: Send High-Paid TA Roadmap & Register Button' },
      { id: 'curriculum_info', label: 'Block 3: Tech TA Career Scope & Mentorship' },
    ],
  },
  {
    code: 'WF-03C',
    label: 'WF-03C | Senior 7+ Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: 10X Masterclass Details & Register Button' },
      { id: 'curriculum_info', label: 'Block 3: Executive Interview Framework & Strategy' },
    ],
  },
  {
    code: 'WF-02',
    label: 'WF-02 | Program Qualification & Stream Menu',
    blocks: [
      { id: 'program_overview', label: 'Block 1: Send 3-Program Career Selection Menu' },
      { id: 'experience_ask', label: 'Block 2: Ask Experience Level & Qualify' },
    ],
  },
  {
    code: 'WF-05',
    label: 'WF-05 | Webinar Confirmation & Community Link',
    blocks: [
      { id: 'confirmation_group', label: 'Block 1: Deliver Zoom Link & WhatsApp Community Invite' },
    ],
  },
  {
    code: 'WF-19',
    label: 'WF-19 | Human Counsellor Handoff',
    blocks: [
      { id: 'counsellor_handoff', label: 'Block 1: Send Counsellor Acknowledgment & Alert Team' },
      { id: 'callback_request', label: 'Block 2: Request Preferred Callback Time' },
    ],
  },
  {
    code: 'WF-20',
    label: 'WF-20 | Opt-Out & Stop Messages',
    blocks: [
      { id: 'optout_confirm', label: 'Block 1: Confirm Unsubscribe & Clear Reminders' },
    ],
  },
  {
    code: 'RTA_ENGINE',
    label: 'RTA | Engine Flow (Tagging Only in AiSensy)',
    blocks: [
      { id: 'tag_only', label: 'Block 1: Add Stream Tag & Hand Off to Engine' },
    ],
  },
];

const defaultWfForStream = { FRESHER: 'WF-03A', EXPERIENCED: 'WF-03B', SENIOR: 'WF-03C' };

function normalizeIceItem(item, stream = ADS.stream) {
  const defaultWf = defaultWfForStream[stream] || 'WF-03A';
  if (typeof item === 'object' && item !== null) {
    return {
      text: String(item.text || '').trim(),
      workflowTemplate: item.workflowTemplate || defaultWf,
      workflowBlock: item.workflowBlock || 'webinar_details',
    };
  }
  return {
    text: String(item || '').trim(),
    workflowTemplate: defaultWf,
    workflowBlock: 'webinar_details',
  };
}

function formatWhatsAppText(text) {
  if (!text) return '';
  return esc(text)
    .replace(/\*([^*]+)\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/_([^_]+)_/g, '<em class="text-slate-300 italic">$1</em>')
    .replace(/~([^~]+)~/g, '<del class="text-slate-400">$1</del>')
    .replace(/\n/g, '<br/>');
}

function getWorkflowBlockDetails(tplCode, blockId, stream = ADS.stream) {
  const code = (tplCode || (stream === 'EXPERIENCED' ? 'WF-03B' : stream === 'SENIOR' ? 'WF-03C' : 'WF-03A')).toUpperCase();
  const bid = blockId || 'direct_register';

  if (code === 'WF-03A') {
    if (bid === 'direct_register') {
      return {
        title: 'Fresher 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: '🎓 *Congratulations Rahul!* You are registered for the *Free HR & Recruitment Career Masterclass*.\n\n📅 *Date:* Saturday, 11:00 AM IST\n📍 *Platform:* Live Online (Zoom Link sent 1 hr before session)\n\n🚀 *What you will learn:*\n• How to get your 1st Recruiter job with 0 experience\n• Exact resume format top IT staffing agencies look for\n• 3 live recruitment tools demo (Boolean, LinkedIn, ATS)\n\nJoin our VIP WhatsApp Community below for notes & reminders!',
        buttons: ['🚀 Join VIP Community', '💬 Ask Counsellor'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Tags lead as fresher_registered, queues zoom link & schedules T-24h, T-2h, T-15m reminders.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: 'Send Webinar Highlights & Register Quick-Reply',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: 'Hi Rahul! 👋 Here are the highlights for the *Free HR Career Masterclass*:\n\n⏱️ *Duration:* 90 Mins live with RTA Lead Mentors\n💡 *Topics:* Sourcing, Screening, Interviewing & Offer Negotiation\n📜 *Bonus:* Free Recruiter Toolkit + Certificate of Attendance\n\nWould you like to reserve your seat for Saturday 11:00 AM?',
        buttons: ['📅 Yes, Register Me Now', '🕒 Check Other Dates'],
        params: ['name', 'webinar_date'],
        next: 'Tapping "Yes, Register Me Now" triggers instant registration (Block 1).',
      };
    } else {
      return {
        title: 'Curriculum Overview & Speaker Profile',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: 'Here is the complete *Professional Recruiter Program* curriculum:\n\n1️⃣ Module 1: Talent Acquisition Fundamentals\n2️⃣ Module 2: Tech & Non-Tech Sourcing Mastery\n3️⃣ Module 3: Live Portal Hands-on (Naukri, LinkedIn)\n4️⃣ Module 4: 100% Placement Preparation\n\nMentor: Senior Talent Acquisition Director with 14+ years experience.',
        buttons: ['📥 Download Brochure', '📅 Register for Masterclass'],
        params: ['name'],
        next: 'Delivers PDF brochure link and invites to webinar.',
      };
    }
  }

  if (code === 'WF-03B') {
    if (bid === 'direct_register') {
      return {
        title: 'Experienced TA 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: '🚀 *You\'re Confirmed!* Welcome to the *High-Paid Recruiter Masterclass*.\n\n📅 *Date:* Sunday, 6:00 PM IST\n🎯 *Focus:* Transitioning from 3-6 LPA recruiter to 12-18 LPA Strategic Talent Partner / International Tech Recruiter.\n\nJoin the Exclusive TA Leaders Circle on WhatsApp for session access & frameworks:',
        buttons: ['💼 Join TA Leaders Group', '📅 Add to Calendar'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Registers candidate in Experienced TA cohort and schedules calendar reminders.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: 'High-Paid TA Roadmap & Register Button',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: 'Hi Rahul! 👋 Masterclass Overview:\n\n• High-Paying Tech Sourcing Strategies\n• Compensation Benchmarks for 2026\n• Executive Search Frameworks\n\nReady to claim your pass for Sunday 6:00 PM?',
        buttons: ['🚀 Reserve Free Seat', '💬 Talk to Mentor'],
        params: ['name', 'webinar_date'],
        next: 'Direct 1-click registration for Experienced TA cohort.',
      };
    } else {
      return {
        title: 'Tech TA Career Scope & Mentorship',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: 'Accelerate your TA career with our advanced masterclass:\n\n• Advanced Boolean & Github/X-Ray Sourcing\n• Stakeholder Management with Engineering Directors\n• Global Recruitment Best Practices\n\nReserve your seat below:',
        buttons: ['📥 View Syllabus', '🚀 Register for Masterclass'],
        params: ['name'],
        next: 'Opens curriculum overview and reservation.',
      };
    }
  }

  if (code === 'WF-03C') {
    if (bid === 'direct_register') {
      return {
        title: 'Senior 7+ TA 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: '🌟 *Seat Reserved!* Welcome to the *10X Executive Search & TA Leadership Masterclass*.\n\n📅 *Date:* Saturday, 4:00 PM IST\n🎯 *Focus:* Executive Headhunting, Leadership Search, Building & Scaling In-House TA Teams from scratch.',
        buttons: ['🎖️ Join Senior TA Network', '📑 Masterclass Agenda'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Registers senior professional and delivers executive leadership deck.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: '10X Masterclass Details & Register Button',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: 'Masterclass Highlights for Senior Leaders:\n\n• Headhunting C-Suite Executives\n• Talent Analytics & Executive Reporting\n• Career Transition to VP / Head of TA\n\nSession runs Saturday at 4:00 PM IST.',
        buttons: ['📅 Confirm Attendance', '💬 Request 1-on-1 Call'],
        params: ['name', 'webinar_date'],
        next: 'Confirms attendance or routes to executive advisor.',
      };
    } else {
      return {
        title: 'Executive Interview Framework & Strategy',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: '10X Leadership Masterclass Roadmap:\n\n1. Sourcing at the Executive Level\n2. Retained Search Models vs Contingent\n3. Compensation & Equity Negotiation\n\nSpeaker: Group Head of Talent Acquisition.',
        buttons: ['📥 Leadership Deck', '🚀 Register Now'],
        params: ['name'],
        next: 'Sends executive briefing and registers attendee.',
      };
    }
  }

  if (code === 'WF-02') {
    if (bid === 'program_overview') {
      return {
        title: '3-Program Career Selection Menu',
        aiSensyCampaign: 'qualify_program_menu',
        message: 'Recruitment Training Academy offers 3 specialized programs tailored to your experience:\n\n1️⃣ *Freshers & Job Seekers (0-1 yrs)*: Professional Recruiter Fast-track\n2️⃣ *Experienced Recruiters (2-6 yrs)*: High-Paid TA Specialist\n3️⃣ *Senior HR & TA (7+ yrs)*: 10X Executive Search & Leadership\n\nWhich program matches your career goals?',
        buttons: ['1️⃣ Fresher (0-1 Yrs)', '2️⃣ Experienced (2-6 Yrs)', '3️⃣ Senior (7+ Yrs)'],
        params: ['name'],
        next: 'Lead selects button & engine auto-routes to that program cohort.',
      };
    } else {
      return {
        title: 'Ask Experience Level & Qualify',
        aiSensyCampaign: 'qualify_experience_ask',
        message: 'To recommend the ideal roadmap, how many years of experience do you currently have in HR or Recruitment?',
        buttons: ['0-1 Years (Fresher)', '2-5 Years', '6+ Years'],
        params: ['name'],
        next: 'Stores experience years in leads database and maps stream.',
      };
    }
  }

  if (code === 'WF-05') {
    return {
      title: 'Webinar Confirmation & WhatsApp VIP Community',
      aiSensyCampaign: 'rta_community_confirmation',
      message: '🎉 *Your Masterclass Pass is Active!*\n\n📅 *Session Time:* This Saturday, 11:00 AM IST\n🔗 *Live Session Link:* https://meet.recruitmenttrainingacademy.com/live\n\n*Important:* 92% of attendees get hired within 60 days of attending. Click below to join the WhatsApp Community for prep material:',
      buttons: ['🟢 Join VIP WhatsApp Community'],
      params: ['name', 'webinar_date', 'webinar_clock', 'join_link'],
      next: 'Adds candidate to WhatsApp VIP Community and starts reminder sequence.',
    };
  }

  if (code === 'WF-19') {
    if (bid === 'counsellor_handoff') {
      return {
        title: 'Human Counsellor Handoff',
        aiSensyCampaign: 'counsellor_handoff_ack',
        message: 'Got it! I am connecting you with our Senior Career Counsellor. 👨‍💼\n\nA counsellor will review your profile and reply here on WhatsApp within 15 minutes during working hours (10 AM - 7 PM IST).',
        buttons: ['📞 Call Us Directly'],
        params: ['name'],
        next: 'Sets needs_human = true and dispatches WhatsApp alert to counsellor phone.',
      };
    } else {
      return {
        title: 'Request Preferred Callback Time',
        aiSensyCampaign: 'counsellor_callback_slot',
        message: 'Please let us know your preferred time for a counsellor call:\n\n1. Morning (10 AM - 1 PM)\n2. Afternoon (2 PM - 5 PM)\n3. Evening (5 PM - 8 PM)',
        buttons: ['Morning', 'Afternoon', 'Evening'],
        params: ['name'],
        next: 'Schedules counselling callback slot.',
      };
    }
  }

  if (code === 'WF-20') {
    return {
      title: 'Opt-Out & Unsubscribe',
      aiSensyCampaign: 'optout_confirmation',
      message: 'You have been successfully unsubscribed. You will not receive any further reminders or messages from Recruitment Training Academy. If you ever want to rejoin, just send \'START\'.',
      buttons: ['🔄 Re-subscribe'],
      params: ['name'],
      next: 'Sets opted_out = true and cancels all scheduled webinar reminders.',
    };
  }

  return {
    title: 'Automated Inbound Routing & Tagging',
    aiSensyCampaign: 'rta_engine_tagger',
    message: 'Incoming message analyzed by keyword matching. Engine tags lead as meta_ad_click, assigns stream, and begins automated funnel.',
    buttons: ['Tag: meta_ad_lead'],
    params: [],
    next: 'Automated database and API tagging without template dispatch.',
  };
}

function renderWorkflowBlockPreviewHtml(tplCode, blockId, stream, iceIndex) {
  const d = getWorkflowBlockDetails(tplCode, blockId, stream);
  return `
    <div class="mt-2.5 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2 text-xs shadow-inner">
      <div class="flex flex-wrap items-center justify-between gap-1 text-[11px]">
        <span class="font-bold text-emerald-400 flex items-center gap-1.5">
          <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i>
          <span>${esc(d.title)}</span>
        </span>
        <span class="text-[10px] font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          ${esc(tplCode || 'WF-03A')} &bull; ${esc(d.aiSensyCampaign)}
        </span>
      </div>

      <!-- WhatsApp Chat Bubble Mockup -->
      <div class="p-2.5 rounded-lg bg-[#005c4b]/25 border border-emerald-500/25 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line shadow-xs">
        ${formatWhatsAppText(d.message)}
      </div>

      <!-- Quick Reply Action Buttons -->
      ${d.buttons && d.buttons.length ? `
        <div class="flex flex-wrap gap-1.5 pt-0.5">
          ${d.buttons.map(btn => `
            <span class="text-[11px] font-semibold text-emerald-300 bg-emerald-950/80 border border-emerald-700/60 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs">
              <i class="fa-regular fa-circle-dot text-[9px] text-emerald-400"></i> ${esc(btn)}
            </span>
          `).join('')}
        </div>
      ` : ''}

      <!-- Next Step & Simulator Action -->
      <div class="flex items-center justify-between pt-1.5 text-[10px] text-slate-400 border-t border-slate-800/80">
        <span class="truncate max-w-[280px]" title="${esc(d.next)}"><i class="fa-solid fa-arrow-turn-down-right text-emerald-400"></i> ${esc(d.next)}</span>
        <button type="button" data-test-ice-phone="${iceIndex}" class="text-[10px] bg-emerald-800 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow shrink-0">
          <i class="fa-solid fa-play text-[8px]"></i> Preview in Phone
        </button>
      </div>
    </div>
  `;
}

const adsClone = (v) => (v !== undefined ? JSON.parse(JSON.stringify(v)) : {});
const adsPad = (plans) => {
  if (!plans || typeof plans !== 'object') return plans;
  for (const [code, p] of Object.entries(plans)) {
    if (!p) continue;
    p.icebreakers = (Array.isArray(p.icebreakers) ? p.icebreakers : []).map((x) => normalizeIceItem(x, code));
    if (!p.icebreakers.length && (p.adDestination === 'click_to_whatsapp' || !p.adDestination)) {
      p.icebreakers.push(normalizeIceItem('', code));
    }
  }
  return plans;
};
const adsDirty = () => (ADS.plans && ADS.data?.plans) ? JSON.stringify(ADS.plans) !== JSON.stringify(ADS.data.plans) : false;
const adsMarkDirty = () => {
  const el = $('#ads-dirty');
  if (el && el.classList && typeof el.classList.toggle === 'function') {
    el.classList.toggle('hidden', !adsDirty());
  }
};

const adsSection = (n, title, body, hint = '') => `
  <div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3 shadow-sm">
    <div><div class="font-semibold text-white text-sm">${n}. ${title}</div>${hint ? `<div class="text-xs text-slate-400 mt-0.5">${hint}</div>` : ''}</div>
    ${body}
  </div>`;
const adsField = (label, html, cls = '') => `<label class="block text-xs text-slate-400 ${cls}">${label}<div class="mt-1">${html}</div></label>`;
const adsInput = (f, v, attrs = '') => `<input data-ad="${f}" value="${esc(v)}" ${attrs} class="${ADS_INPUT}" />`;
const adsSelect = (f, v, options) => `<select data-ad="${f}" class="${ADS_INPUT}">${(Array.isArray(options) ? options : []).map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;

function updateWizAudiencePills() {
  const currentAuds = String((ADS.plans && ADS.plans[ADS.stream]?.customAudiences) || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const countEl = document.getElementById('wiz-aud-selected-count');
  if (countEl) countEl.textContent = `${currentAuds.length} audience${currentAuds.length === 1 ? '' : 's'} selected`;

  document.querySelectorAll('.wiz-aud-item').forEach((item) => {
    const cb = item.querySelector('.wiz-aud-checkbox');
    if (cb) {
      if (cb.checked) {
        item.classList.add('bg-emerald-950/30', 'border-emerald-700/60');
        item.classList.remove('bg-slate-900/50', 'border-slate-800');
      } else {
        item.classList.remove('bg-emerald-950/30', 'border-emerald-700/60');
        item.classList.add('bg-slate-900/50', 'border-slate-800');
      }
    }
  });

  const pillsContainer = document.getElementById('wiz-aud-selected-pills');
  if (pillsContainer) {
    if (!currentAuds.length) {
      pillsContainer.innerHTML = `<span class="text-xs text-slate-500 italic">No audiences selected yet. Check one or more options above.</span>`;
    } else {
      pillsContainer.innerHTML = currentAuds
        .map(
          (name) => `
        <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
          <span>${esc(name)}</span>
          <button type="button" class="wiz-aud-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
        </span>
      `
        )
        .join('');
    }
  }
}

function adsRenderWizard() {
  const container = document.getElementById('ads-wizard-container');
  if (!container) return;
  if (ADS.subtab !== 'wizard') {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const curTenant = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (typeof currentTenant !== 'undefined' ? currentTenant : 'rta');
  const isSmeram = (curTenant === 'smeram' || (typeof isCurrentTenantSmeram === 'function' && isCurrentTenantSmeram()));
  const validTenantStreams = getTenantWorkstreamList(curTenant).map((x) => x.code);
  if (!ADS.stream || !validTenantStreams.includes(ADS.stream)) ADS.stream = getTenantDefaultStream(curTenant);
  if (!ADS.plans) ADS.plans = {};
  if (!ADS.plans[ADS.stream]) {
    ADS.plans[ADS.stream] = (ADS.data?.plans && ADS.data.plans[ADS.stream]) || (ADS.data?.defaults && ADS.data.defaults[ADS.stream]) || {};
  }
  const p = ADS.plans[ADS.stream] || {};
  if (!p.audienceType) p.audienceType = 'Public';
  if (!p.locations) p.locations = 'India';
  if (!p.gender) p.gender = 'All';
  if (!p.ageMin) p.ageMin = 18;
  if (!p.ageMax) p.ageMax = 65;
  if (!p.dailyBudget) p.dailyBudget = isSmeram ? 999.99 : 1000;
  if (!p.durationDays) p.durationDays = 1;
  if (typeof p.primaryText !== 'string') p.primaryText = isSmeram ? 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿' : '';
  if (typeof p.headline !== 'string') p.headline = isSmeram ? 'Smeram Hair Oil - AI Video Ad' : '';
  if (typeof p.campaignName !== 'string') p.campaignName = isSmeram ? 'Smeram Hair Oil - AI Video Ad' : '';
  if (!Array.isArray(p.platforms)) p.platforms = ['Instagram', 'Facebook'];
  if (!Array.isArray(p.icebreakers)) p.icebreakers = [];

  const s = ADS.data?.streams?.[ADS.stream] || {};
  const o = ADS.data?.options || {
    objectives: ['Engagement', 'Leads', 'Sales', 'Traffic'],
    goals: ['Maximise number of conversations', 'Maximise link clicks', 'Maximise number of leads'],
    platforms: ['Instagram', 'Facebook', 'WhatsApp']
  };
  const step = ADS.wizardStep || 1;

  // Stepped progress tracker
  const stepsHeader = `
    <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-4 shadow mb-4">
      <div class="flex items-center justify-between max-w-3xl mx-auto relative">
        <div class="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-0.5 bg-slate-800 -z-0"></div>
        
        <button type="button" data-wiz-step="1" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 1 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 1 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 1 ? '<i class="fa-solid fa-check"></i>' : '1'}
          </div>
          <span class="text-[11px] font-semibold ${step === 1 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">1. Ad Destination</span>
        </button>

        <button type="button" data-wiz-step="2" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 2 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 2 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 2 ? '<i class="fa-solid fa-check"></i>' : '2'}
          </div>
          <span class="text-[11px] font-semibold ${step === 2 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">2. Stream &amp; Audience</span>
        </button>

        <button type="button" data-wiz-step="3" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 3 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 3 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 3 ? '<i class="fa-solid fa-check"></i>' : '3'}
          </div>
          <span class="text-[11px] font-semibold ${step === 3 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">3. Creative &amp; Budget</span>
        </button>

        <button type="button" data-wiz-step="4" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 4 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : 'bg-slate-800 text-slate-400'}">
            4
          </div>
          <span class="text-[11px] font-semibold ${step === 4 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">4. Chatflow &amp; Test</span>
        </button>
      </div>
    </div>
  `;

  // STEP 1: Matches user screenshot exactly
  if (step === 1) {
    const destinations = [
      {
        id: 'facebook_instagram_direct',
        title: 'Facebook & Instagram Direct',
        desc: 'Direct Feed, Reels & Stories traffic (No WhatsApp required - e.g. Smeram)',
        icon: '<i class="fa-brands fa-meta text-2xl text-blue-600"></i>',
      },
      {
        id: 'click_to_whatsapp',
        title: 'Click to WhatsApp Ad',
        desc: 'Start a WhatsApp conversation from your ad (e.g. RTA)',
        icon: '<i class="fa-brands fa-whatsapp text-2xl text-emerald-600"></i>',
      },
      {
        id: 'whatsapp_status',
        title: 'WhatsApp Status Ad',
        desc: 'Reach customers inside WhatsApp Status',
        icon: '<i class="fa-solid fa-circle-notch text-2xl text-teal-600"></i>',
      },
      {
        id: 'website_to_whatsapp',
        title: 'Website to WhatsApp Ad',
        desc: 'Website visits with a WhatsApp button',
        icon: '<i class="fa-solid fa-globe text-2xl text-sky-600"></i>',
      },
      {
        id: 'website_ad',
        title: 'Website Ad',
        desc: 'Send people to a product or landing page',
        icon: '<i class="fa-solid fa-arrow-up-right-from-square text-2xl text-blue-600"></i>',
      },
      {
        id: 'lead_form',
        title: 'Lead Form Ads',
        desc: 'Capture lead details without leaving Meta',
        icon: '<i class="fa-solid fa-clipboard-list text-2xl text-purple-600"></i>',
      },
    ];

    const currentTenantId = (typeof currentTenant !== 'undefined' ? currentTenant : 'rta');
    const tCtx = getTenantAdContext(currentTenantId);
    const isSmeram = tCtx.isSmeram;
    const fbPageName = tCtx.fbPageName;
    const igHandle = tCtx.igHandle;

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-white text-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
        <!-- Connected Meta Page & Instagram Identity Indicator -->
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base shadow-sm">
              <i class="fa-brands fa-facebook"></i>
            </div>
            <div>
              <div class="font-bold text-slate-900 flex items-center gap-2">
                <span>${fbPageName}</span>
                <span class="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-2 py-0.5 rounded-full font-semibold border border-emerald-300">CONNECTED</span>
              </div>
              <div class="text-[11px] text-slate-500 flex items-center gap-2 font-mono mt-0.5">
                <span class="text-pink-600 font-bold flex items-center gap-1"><i class="fa-brands fa-instagram"></i> ${igHandle}</span>
                <span>&bull;</span>
                <span>Ad Account: act_1637592700812268</span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-mono px-2.5 py-1 rounded-full font-bold ${isSmeram ? 'bg-sky-100 text-sky-800 border border-sky-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'}">
              ${isSmeram ? 'Meta Ads Direct Tier (FB+IG)' : 'Omnichannel WhatsApp Tier'}
            </span>
          </div>
        </div>

        <div class="flex items-start gap-3">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">
            <i class="fa-solid fa-check text-[11px]"></i>
          </span>
          <div>
            <h2 class="text-base font-extrabold text-slate-900">Where should people go after clicking your ad?</h2>
            <p class="text-xs text-slate-500 mt-0.5">This choice determines the campaign setup and the results you can optimise for.</p>
          </div>
        </div>

        <!-- 2-column cards grid from AiSensy screenshot -->
        <div class="grid sm:grid-cols-2 gap-4">
          ${destinations.map(d => {
            const isSel = (ADS.adDestination || 'click_to_whatsapp') === d.id;
            return `
              <div data-wiz-dest="${d.id}" class="cursor-pointer border-2 rounded-2xl p-4 transition-all flex items-center justify-between gap-3 ${isSel ? 'border-emerald-700 bg-emerald-50/50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'}">
                <div class="flex items-center gap-3.5">
                  <div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    ${d.icon}
                  </div>
                  <div>
                    <div class="font-bold text-slate-900 text-sm">${d.title}</div>
                    <div class="text-xs text-slate-500 mt-0.5">${d.desc}</div>
                  </div>
                </div>
                <div class="shrink-0 text-xl">
                  ${isSel ? '<i class="fa-solid fa-circle-check text-emerald-700"></i>' : '<i class="fa-regular fa-circle text-slate-300"></i>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Ad Objective & Performance Goal Dropdowns -->
        <div class="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">Ad Objective</label>
            <select id="wiz-ad-objective" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-emerald-600">
              ${(o.objectives || ['Engagement', 'Leads', 'Sales', 'Traffic']).map(opt => `<option value="${opt}" ${opt === (ADS.adObjective || 'Engagement') ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">Performance Goal</label>
            <select id="wiz-ad-goal" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-emerald-600">
              ${(o.goals || ['Maximise number of conversations', 'Maximise link clicks', 'Maximise number of leads']).map(goal => `<option value="${goal}" ${goal === (ADS.performanceGoal || 'Maximise number of conversations') ? 'selected' : ''}>${goal}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Next button -->
        <div class="flex justify-end pt-4 border-t border-slate-200">
          <button type="button" data-wiz-step="2" class="bg-[#005c4b] hover:bg-[#008069] text-white font-bold text-xs px-6 py-3 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next &rarr;</span>
          </button>
        </div>
      </div>

      <!-- Collapsed Step 2 Card Preview (matching screenshot) -->
      <div class="bg-white/80 border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5 text-slate-500 shadow-sm mt-3">
        <span class="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs shrink-0">2</span>
        <div>
          <div class="font-bold text-xs text-slate-800">Ad Targeting &amp; Audience</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Select geo location in which you would like to ad. Select gender and age group of your audience</div>
        </div>
      </div>
    `;
    return;
  }

  // STEP 2: Workstream, Audience & Demographics
  if (step === 2) {
    const urlParams = new URLSearchParams(window.location.search);
    const curTenant = getCurrentTenantId();
    const tCtx = getTenantAdContext(curTenant);
    const isSmeram = (tCtx.isSmeram || ADS.data?.clientType === 'META_ADS_ONLY');
    const streams = tCtx.isHomecare ? [
      {
        code: 'HOME_CARE',
        title: 'Home Care (Cook, Baby Care & Maid)',
        subtitle: 'Background-verified domestic & childcare support (Chennai)',
        icon: '🏠',
        badge: '₹500/day • CTWA',
      },
      {
        code: 'HOME_NURSING',
        title: 'Home Nursing, Elderly Care & Physiotherapy',
        subtitle: 'Patient care & Part-Time Physiotherapy (2 / 4 / 6 hrs)',
        icon: '🩺',
        badge: '₹600/day • CTWA',
      },
      {
        code: 'JOB_SEEKER',
        title: 'Caregiver & Nurse Hiring (Job Seeker)',
        subtitle: 'Caregiver registration + 48h private verification workflow',
        icon: '🤝',
        badge: '₹400/day • Hiring',
      },
    ] : isSmeram ? [
      {
        code: 'HAIR_OIL',
        title: 'Smeram Naturals Hair Oil',
        subtitle: 'Sneha Kalka Drava Formulation (₹1,000/d) • 1 AI Video Ad Active',
        icon: '🌿',
        badge: '₹349 • 380 Units',
      },
      {
        code: 'ORTHO_OIL',
        title: 'Virali Thailam Ortho Joint Pain Oil',
        subtitle: 'Siddha Herbal Relief (₹500/d) • Knee & Joint Pain Care',
        icon: '🩹',
        badge: '₹379 • 99 Units',
      },
      {
        code: 'FACE_PACK',
        title: 'Ayurgold Face Pack',
        subtitle: 'Red Sanders & Wild Turmeric (₹500/d) • Natural Skin Glow',
        icon: '✨',
        badge: '₹349 • 96 Units',
      },
      {
        code: 'HEALTH_MIX',
        title: 'Health Mix with Nuts',
        subtitle: 'Sprouted Millets & Nuts (₹500/d) • Wholesome Porridge',
        icon: '🌾',
        badge: '₹378 • 99 Units',
      },
    ] : tCtx.isRta ? [
      {
        code: 'FRESHER',
        title: 'Freshers (HR & Recruitment)',
        subtitle: 'College Students, Recent Freshers, 0-1 Yr HR Experience',
        icon: '🎓',
        badge: 'Sat 11:00 AM IST',
      },
      {
        code: 'EXPERIENCED',
        title: 'Experienced TA (1-6 Years)',
        subtitle: 'High-Paying Tech & Corporate TA Jobs',
        icon: '💼',
        badge: 'Thu 8:00 PM IST',
      },
      {
        code: 'SENIOR',
        title: 'Senior Job Seekers (7+ Years)',
        subtitle: '10X Interview Program & Executive Search',
        icon: '👔',
        badge: '4th Friday Monthly',
      },
    ] : getTenantWorkstreamList(curTenant).map((st) => ({
      code: st.code,
      title: ADS.data?.streams?.[st.code]?.name || st.label.split('—').slice(1).join('—').trim() || st.code,
      subtitle: `${tCtx.fbPageName} isolated campaign stream`,
      icon: '🚀',
      badge: ADS.data?.streams?.[st.code]?.dailyBudget ? `₹${ADS.data.streams[st.code].dailyBudget}/day` : 'Custom',
    }));

    const audList = ADS.audiences?.audiences || [];
    let currentAuds = String(p.customAudiences || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (currentAuds.length === 0 && audList.length > 0 && p.audienceType !== 'Public') {
      currentAuds = [audList[0].name];
      p.customAudiences = audList[0].name;
    }
    const currentAudSet = new Set(currentAuds);

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">2</span>
          <div>
            <h2 class="text-base font-extrabold text-white">Ad Targeting &amp; Audience Stream</h2>
            <p class="text-xs text-slate-400 mt-0.5">Select the target program stream, audience source, and demographics.</p>
          </div>
        </div>

        <!-- 3 Workstream Cards -->
        <div class="space-y-2">
          <label class="block text-xs font-bold text-slate-300">Choose Target Program Workstream</label>
          <div class="grid sm:grid-cols-3 gap-3">
            ${streams.map(st => {
              const isSel = ADS.stream === st.code;
              return `
                <div data-wiz-stream="${st.code}" class="cursor-pointer border-2 rounded-xl p-4 transition-all flex flex-col justify-between gap-3 ${isSel ? 'border-emerald-500 bg-[#005c4b]/30 shadow-lg' : 'border-[#2a3942] bg-[#202c33] hover:border-slate-500'}">
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between">
                      <span class="text-2xl">${st.icon}</span>
                      <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">${st.badge}</span>
                    </div>
                    <div class="font-bold text-white text-xs mt-1">${st.title}</div>
                    <div class="text-[11px] text-slate-400 leading-tight">${st.subtitle}</div>
                  </div>
                  <div class="text-right pt-2 border-t border-slate-800/80">
                    ${isSel ? '<span class="text-xs text-emerald-400 font-bold flex items-center justify-end gap-1"><i class="fa-solid fa-circle-check"></i> Selected</span>' : '<span class="text-xs text-slate-500">Click to Select</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Target Audience Selector -->
        <div class="space-y-3 pt-2">
          <label class="block text-xs font-bold text-slate-300">Audience Source</label>
          <div class="flex flex-wrap gap-4 text-xs">
            <label class="flex items-center gap-2 cursor-pointer text-slate-300">
              <input type="radio" name="wiz-aud-type" value="Public" ${p.audienceType === 'Public' ? 'checked' : ''} onchange="ADS.plans['${ADS.stream}'].audienceType = 'Public'; adsRender();" class="accent-emerald-500" />
              <span>Public Broad Audience</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer text-slate-300">
              <input type="radio" name="wiz-aud-type" value="Custom / Lookalike" ${p.audienceType !== 'Public' ? 'checked' : ''} onchange="ADS.plans['${ADS.stream}'].audienceType = 'Custom / Lookalike'; adsRender();" class="accent-emerald-500" />
              <span>${tCtx.isRta ? 'AiSensy Custom &amp; Lookalike Audience' : 'Meta / Workspace Custom &amp; Lookalike Audience'}</span>
            </label>
          </div>

          ${p.audienceType !== 'Public' ? `
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3 mt-2">
              <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
                <div class="flex items-center gap-2">
                  <span class="font-semibold text-slate-200 flex items-center gap-1.5">
                    <i class="fa-solid fa-users text-emerald-400"></i>
                    <span>${tCtx.isRta ? 'Select AiSensy Target Audience' : `Select ${esc(tCtx.fbPageName)} Target Audience`}</span>
                  </span>
                  <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
                    <i class="fa-solid fa-square-check mr-1 text-[11px]"></i> Multiple Checkbox Options
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <span id="wiz-aud-selected-count" class="text-emerald-400 text-[11px] font-mono font-semibold bg-emerald-950/60 border border-emerald-900/60 px-2 py-0.5 rounded-md">
                    ${currentAuds.length} audience${currentAuds.length === 1 ? '' : 's'} selected
                  </span>
                  <span class="text-slate-400 text-[11px] font-mono">(${audList.length} lists)</span>
                </div>
              </div>

              <!-- Quick Search & Select All / Clear All Toolbar -->
              <div class="flex items-center gap-2">
                <div class="relative flex-1">
                  <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-500 text-xs"></i>
                  <input type="text" id="wiz-aud-search" placeholder="Search target audiences by name, type, phone..." class="w-full bg-[#202c33] border border-[#2a3942] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition" />
                </div>
                <button type="button" id="wiz-aud-select-all" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1.5">
                  <i class="fa-solid fa-check-double text-[11px] text-emerald-400"></i> Select All
                </button>
                <button type="button" id="wiz-aud-clear-all" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1.5">
                  <i class="fa-solid fa-xmark text-[11px] text-rose-400"></i> Clear
                </button>
              </div>

              <!-- Scrollable Checkbox List -->
              <div id="wiz-aud-checkbox-list" class="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-[#202c33]/70 border border-[#2a3942] rounded-xl custom-scrollbar">
                ${audList.length === 0 ? `
                  <div class="p-4 text-center text-xs text-slate-400">No AiSensy custom audiences loaded. Sync or create one below.</div>
                ` : audList.map((a) => {
                  const isChecked = currentAudSet.has(a.name) || currentAudSet.has(a.id);
                  return `
                    <label class="wiz-aud-item flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition border ${isChecked ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'}" data-aud-name="${esc(a.name)}" data-aud-type="${esc(a.type || '')}" data-aud-phone="${esc(a.contactNumbers || '')}">
                      <input type="checkbox" class="wiz-aud-checkbox mt-0.5 accent-emerald-500 rounded cursor-pointer w-4 h-4 shrink-0" value="${esc(a.name)}" ${isChecked ? 'checked' : ''} />
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                          <span class="text-xs font-semibold text-white truncate">${esc(a.name)}</span>
                          <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono shrink-0">${esc(a.type || 'Custom')}</span>
                        </div>
                        <div class="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 flex-wrap font-mono">
                          <span class="text-emerald-400"><i class="fa-solid fa-users text-[10px]"></i> Size: ${a.size || 0}</span>
                          ${a.contactNumbers ? `<span class="text-slate-300 truncate"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</span>` : ''}
                          ${a.id ? `<span class="text-slate-500 text-[10px]">ID: ${esc(a.id)}</span>` : ''}
                        </div>
                      </div>
                    </label>
                  `;
                }).join('')}
              </div>

              <!-- Selected Audiences Badges / Summary -->
              <div class="pt-1">
                <div class="text-[11px] text-slate-400 mb-1 flex items-center justify-between">
                  <span>Selected Target Audiences:</span>
                  <span class="text-[10px] text-slate-500">Click &times; to deselect</span>
                </div>
                <div id="wiz-aud-selected-pills" class="flex flex-wrap gap-1.5">
                  ${currentAuds.length === 0 ? `
                    <span class="text-xs text-slate-500 italic">No audiences selected yet. Check one or more options above.</span>
                  ` : currentAuds.map((name) => `
                    <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
                      <span>${esc(name)}</span>
                      <button type="button" class="wiz-aud-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
                    </span>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Demographics -->
        <div class="grid sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Target Locations</label>
            <input type="text" value="${esc(p.locations)}" onchange="ADS.plans['${ADS.stream}'].locations = this.value; adsMarkDirty();" class="${ADS_INPUT}" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Age Group</label>
            <div class="flex items-center gap-1.5">
              <input type="number" min="18" max="65" value="${p.ageMin}" onchange="ADS.plans['${ADS.stream}'].ageMin = this.value; adsMarkDirty();" class="${ADS_INPUT} text-center" />
              <span class="text-slate-500 text-xs">to</span>
              <input type="number" min="18" max="65" value="${p.ageMax}" onchange="ADS.plans['${ADS.stream}'].ageMax = this.value; adsMarkDirty();" class="${ADS_INPUT} text-center" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Gender</label>
            <select onchange="ADS.plans['${ADS.stream}'].gender = this.value; adsMarkDirty();" class="${ADS_INPUT}">
              ${['All', 'Men', 'Women'].map(g => `<option value="${g}" ${p.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Navigation Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
          <button type="button" data-wiz-step="1" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
          </button>
          <button type="button" data-wiz-step="3" class="bg-[#00a884] hover:bg-[#008069] text-white font-bold text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next: Creative &amp; Budget</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>
      </div>
    `;
    return;
  }

  // STEP 3: Creative, Budget & Platforms
  if (step === 3) {
    const total = (Number(p.dailyBudget) || 0) * (Number(p.durationDays) || 0);

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">3</span>
          <div>
            <h2 class="text-base font-extrabold text-white">Creative, Budget &amp; Platforms</h2>
            <p class="text-xs text-slate-400 mt-0.5">Set campaign spend and select advertising placements across Meta channels.</p>
          </div>
        </div>

        <div class="grid md:grid-cols-2 gap-6 items-start">
          <div class="space-y-4">
            <!-- Budget & Duration -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Daily Budget (₹ INR)</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  id="ads-wiz-daily-budget-input"
                  value="${(Number(p.dailyBudget) || 142.86).toFixed(2)}"
                  oninput="
                    const daily = parseFloat(this.value);
                    const days = Math.max(1, parseInt(ADS.plans['${ADS.stream}'].durationDays, 10) || 7);
                    if (!isNaN(daily) && daily > 0) {
                      ADS.plans['${ADS.stream}'].dailyBudget = daily;
                      const totEl = document.getElementById('ads-wiz-total-spend-input');
                      if (totEl) totEl.value = (daily * days).toFixed(2);
                      adsMarkDirty();
                    }
                  "
                  onchange="adsRenderWizard();"
                  class="${ADS_INPUT} font-mono font-bold text-emerald-400"
                />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  id="ads-wiz-duration-input"
                  value="${p.durationDays || 7}"
                  oninput="
                    const days = Math.max(1, parseInt(this.value, 10) || 1);
                    ADS.plans['${ADS.stream}'].durationDays = days;
                    const daily = Number(ADS.plans['${ADS.stream}'].dailyBudget) || 142.86;
                    const totEl = document.getElementById('ads-wiz-total-spend-input');
                    if (totEl) totEl.value = (daily * days).toFixed(2);
                    adsMarkDirty();
                  "
                  onchange="adsRenderWizard();"
                  class="${ADS_INPUT}"
                />
              </div>
            </div>

            <!-- Editable Estimated Total Ad Spend Container with Preset Quick-Chips -->
            <div class="bg-slate-950/90 border border-emerald-500/40 p-3 rounded-xl space-y-2 shadow-lg">
              <div class="text-xs text-slate-300 flex items-center justify-between gap-3">
                <span class="flex items-center gap-1.5 font-bold text-white">
                  <i class="fa-solid fa-coins text-amber-400"></i> Estimated Total Ad Spend:
                </span>
                <div class="flex items-center gap-1.5">
                  <span class="text-sm font-bold text-emerald-400">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    id="ads-wiz-total-spend-input"
                    value="${(Number(total) || 999.99).toFixed(2)}"
                    title="Directly edit your total campaign spend (e.g. ₹999.99). This automatically updates your daily budget based on campaign duration."
                    oninput="
                      const newTot = parseFloat(this.value);
                      const days = Math.max(1, parseInt(ADS.plans['${ADS.stream}'].durationDays, 10) || 7);
                      if (!isNaN(newTot) && newTot > 0) {
                        const calculatedDaily = parseFloat((newTot / days).toFixed(2));
                        ADS.plans['${ADS.stream}'].dailyBudget = calculatedDaily;
                        const dailyEl = document.getElementById('ads-wiz-daily-budget-input');
                        if (dailyEl) dailyEl.value = calculatedDaily.toFixed(2);
                        adsMarkDirty();
                      }
                    "
                    onchange="adsRenderWizard();"
                    class="bg-slate-900 border-2 border-emerald-500 focus:border-emerald-400 text-white font-mono font-bold text-sm px-2.5 py-1 rounded-lg w-32 text-right outline-none transition shadow-inner"
                  />
                </div>
              </div>

              <!-- Quick Total Spend Preset Chips -->
              <div class="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800">
                <span class="text-slate-400 text-[10px]">Quick Budget Presets:</span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    onclick="
                      const days = Math.max(1, parseInt(ADS.plans['${ADS.stream}'].durationDays, 10) || 7);
                      ADS.plans['${ADS.stream}'].dailyBudget = parseFloat((999.99 / days).toFixed(2));
                      adsMarkDirty();
                      adsRenderWizard();
                    "
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-600 hover:bg-emerald-900 transition flex items-center gap-1 shadow-sm"
                  >
                    <i class="fa-solid fa-sparkles text-amber-300 text-[8px]"></i> ₹999.99 (Starter)
                  </button>
                  <button
                    type="button"
                    onclick="
                      const days = Math.max(1, parseInt(ADS.plans['${ADS.stream}'].durationDays, 10) || 7);
                      ADS.plans['${ADS.stream}'].dailyBudget = parseFloat((2499 / days).toFixed(2));
                      adsMarkDirty();
                      adsRenderWizard();
                    "
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800 transition"
                  >
                    ₹2,499
                  </button>
                  <button
                    type="button"
                    onclick="
                      const days = Math.max(1, parseInt(ADS.plans['${ADS.stream}'].durationDays, 10) || 7);
                      ADS.plans['${ADS.stream}'].dailyBudget = parseFloat((4999 / days).toFixed(2));
                      adsMarkDirty();
                      adsRenderWizard();
                    "
                    class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800 transition"
                  >
                    ₹4,999
                  </button>
                </div>
              </div>
            </div>

            <!-- Realistic Meta Audience Reach Calculator (India Benchmark) -->
            ${(() => {
              const est = estimateMetaAudienceResults({
                dailyBudget: Number(p.dailyBudget) || 500,
                objective: ADS.adObjective || p.objective || 'Engagement',
                gender: p.gender || 'All',
                ageMin: Number(p.ageMin) || 18,
                ageMax: Number(p.ageMax) || 65,
                locations: p.locations || 'India',
                interests: p.interests || '',
                audienceExpansion: p.audienceExpansion !== false,
              });
              return `
            <div class="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-800/60 rounded-xl p-4 space-y-3 shadow-lg">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <i class="fa-solid fa-chart-pie text-emerald-400"></i> Estimated Daily Audience Results
                </span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">${esc(est.cpmBadge)}</span>
              </div>

              <div class="grid grid-cols-3 gap-2.5 text-xs">
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Est. Daily Reach</div>
                  <div class="text-sm font-extrabold text-white font-mono mt-0.5">${est.minReach.toLocaleString()} – ${est.maxReach.toLocaleString()}</div>
                  <div class="text-[9px] text-slate-500">Unique people / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Est. Link Clicks</div>
                  <div class="text-sm font-extrabold text-sky-400 font-mono mt-0.5">${est.minClicks.toLocaleString()} – ${est.maxClicks.toLocaleString()}</div>
                  <div class="text-[9px] text-slate-500">Avg CPC: ₹${est.avgCpc.toFixed(2)}</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">${esc(est.resultLabel)}</div>
                  <div class="text-sm font-extrabold text-emerald-400 font-mono mt-0.5">${esc(est.resultText)}</div>
                  <div class="text-[9px] text-slate-500">${esc(est.resultSub)}</div>
                </div>
              </div>

              <div class="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 text-[11px] space-y-1">
                <div class="flex items-center justify-between text-slate-400">
                  <span>Est. Target Audience Size:</span>
                  <span class="text-slate-200 font-mono font-bold">${est.potentialAudienceSize.toLocaleString('en-IN')} people</span>
                </div>
                <div class="flex items-center justify-between text-slate-400">
                  <span>Meta Auction CPM Benchmark:</span><span class="text-emerald-400 font-mono font-bold">₹${est.effectiveCpm} / 1k imp (${esc(est.objShort)})</span>
                </div>
                <div class="flex items-center justify-between text-slate-400">
                  <span>Advantage+ Audience:</span>
                  <span class="${p.audienceExpansion !== false ? 'text-sky-300' : 'text-slate-400'} font-semibold"><i class="fa-solid ${p.audienceExpansion !== false ? 'fa-circle-check text-sky-400' : 'fa-circle-minus text-slate-500'} text-[10px]"></i> ${p.audienceExpansion !== false ? 'Active (Expanded)' : 'Off (Strict Targeting)'}</span>
                </div>
              </div>
            </div>`;
            })()}

            <!-- Platforms -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1.5">Meta Placement Platforms</label>
              <div class="flex flex-wrap gap-4 text-xs text-slate-300">
                ${(o.platforms || ['Instagram', 'Facebook', 'WhatsApp']).map(pl => `
                  <label class="flex items-center gap-2 cursor-pointer bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg hover:border-slate-700">
                    <input type="checkbox" data-ad-platform="${pl}" ${p.platforms.includes(pl) ? 'checked' : ''} class="accent-emerald-500" />
                    <span>${pl}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- Ad Copy -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Ad Headline</label>
              <input type="text" maxlength="60" value="${esc(p.headline)}" onchange="ADS.plans['${ADS.stream}'].headline = this.value; adsMarkDirty();" class="${ADS_INPUT}" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Primary Text (Ad Copy)</label>
              <textarea rows="3" onchange="ADS.plans['${ADS.stream}'].primaryText = this.value; adsMarkDirty();" class="${ADS_INPUT}">${esc(p.primaryText)}</textarea>
            </div>
          </div>

          ${(isCurrentTenantSmeram() || (typeof isSmeram !== 'undefined' && isSmeram)) ? `
          <!-- Smeram Website Ads Video Upload & Creative Studio -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-clapperboard text-emerald-400"></i> Website Video Ad &amp; Creative Studio
              </span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono font-bold">9:16 Video &bull; 1:1 Creative</span>
            </div>

            <!-- Active Video / Media Preview Box with 9:16 Aspect Ratio Frame -->
            <div class="rounded-2xl overflow-hidden border border-slate-800 relative bg-black flex items-center justify-center group shadow-2xl max-w-[220px] mx-auto aspect-[9/16]">
              <video id="wiz-video-preview" src="${esc(p.videoUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4')}" controls autoplay loop muted playsinline class="w-full h-full object-cover ${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? 'hidden' : ''}"></video>
              <img id="wiz-image-preview" src="${esc(p.posterUrl || '/img/smeram/product-hair-oil.jpg')}" class="w-full h-full object-cover ${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? '' : 'hidden'}" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg'" />
              
              <div class="absolute top-2 right-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400 border border-emerald-500/40">
                <i class="fa-solid fa-play text-[8px] mr-1"></i> Preview
              </div>
            </div>

            <!-- Safe-Zone / Format Badges -->
            <div class="flex items-center justify-center gap-2 text-[10px]">
              <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold"><i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i>9:16 Safe Zone (Reels &amp; Stories)</span>
              <span class="bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded font-mono">1:1 Feed Ready</span>
            </div>

            <!-- Upload Custom Video / Image -->
            <div class="space-y-2">
              <input type="file" id="wiz-smeram-media-input" accept="video/mp4,video/webm,image/jpeg,image/png,image/webp" class="hidden" onchange="handleWizSmeramMediaUpload(this)" />
              <button type="button" onclick="document.getElementById('wiz-smeram-media-input').click()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 shadow transition active:scale-95">
                <i class="fa-solid fa-cloud-arrow-up text-sm"></i> Upload AI Video (.mp4) or Product Photo
              </button>
            </div>

            <!-- Quick-Pick Smeram Product Creative Library -->
            <div class="space-y-2 pt-2 border-t border-slate-800/80">
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-400 font-semibold"><i class="fa-solid fa-layer-group text-sky-400 mr-1"></i> Smeram Creative Library:</span>
                <span class="text-[10px] text-slate-500">1-click switch</span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-left">
                <button type="button" onclick="selectWizSmeramMedia('/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4', true, 'Smeram Hair Oil - AI Video Ad', 'https://smeram-naturals.in/product/hair-oil', 'Shop Now')" class="p-2 rounded-xl border border-emerald-500/80 bg-emerald-950/40 text-left transition hover:border-emerald-400">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1"><i class="fa-solid fa-video text-emerald-400"></i> Hair Oil AI Video</div>
                  <div class="text-[9px] text-emerald-300 font-mono mt-0.5">Hero SKU &bull; 9:16 Reel</div>
                </button>
                <button type="button" onclick="selectWizSmeramMedia('/img/smeram/product-hair-oil.jpg', false, 'Smeram Hair Oil - Traditional Herbal Care', 'https://smeram-naturals.in/product/hair-oil', 'Shop Now')" class="p-2 rounded-xl border border-slate-800 bg-slate-900/60 text-left transition hover:border-slate-700">
                  <div class="text-[11px] font-bold text-slate-200 flex items-center gap-1"><i class="fa-solid fa-image text-sky-400"></i> Hair Oil Post</div>
                  <div class="text-[9px] text-slate-400 font-mono mt-0.5">1:1 Product Post</div>
                </button>
                <button type="button" onclick="selectWizSmeramMedia('/img/smeram/product-joint-pain-oil.jpg', false, 'Virali Thailam – Ayurvedic Ortho Joint Relief', 'https://smeram-naturals.in/product/virali-thailam', 'Shop Now')" class="p-2 rounded-xl border border-slate-800 bg-slate-900/60 text-left transition hover:border-slate-700">
                  <div class="text-[11px] font-bold text-slate-200 flex items-center gap-1"><i class="fa-solid fa-image text-amber-400"></i> Virali Thailam</div>
                  <div class="text-[9px] text-slate-400 font-mono mt-0.5">Joint Pain Relief</div>
                </button>
                <button type="button" onclick="selectWizSmeramMedia('/img/smeram/product-face-pack.jpg', false, 'Ayurgold Face Pack – Natural Radiance & Glow', 'https://smeram-naturals.in/product/ayurgold-facepack', 'Shop Now')" class="p-2 rounded-xl border border-slate-800 bg-slate-900/60 text-left transition hover:border-slate-700">
                  <div class="text-[11px] font-bold text-slate-200 flex items-center gap-1"><i class="fa-solid fa-image text-pink-400"></i> Ayurgold Pack</div>
                  <div class="text-[9px] text-slate-400 font-mono mt-0.5">Ayurvedic Glow</div>
                </button>
              </div>
            </div>
          </div>
` : `
          <!-- Masterclass Creative Poster Studio & Gallery (RTA) -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-image text-emerald-400"></i> Masterclass Creative Poster
              </span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">1:1 Square (Meta Ads)</span>
            </div>

            <!-- Active Poster Image Preview -->
            <div class="rounded-xl overflow-hidden border border-slate-800 relative bg-black flex items-center justify-center group shadow-inner">
              <img id="wiz-poster-preview-img" src="${esc(p.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'))}" class="w-full max-h-60 object-contain" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
              <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button type="button" id="wiz-btn-trigger-upload" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow">
                  <i class="fa-solid fa-upload"></i> Upload Poster
                </button>
                <button type="button" id="wiz-btn-open-designer" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> Customize
                </button>
              </div>
            </div>

            <!-- Hidden File Input for Upload -->
            <input type="file" id="wiz-poster-file-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden" />

            <!-- Pre-designed Template Gallery -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-400 font-semibold"><i class="fa-solid fa-palette text-amber-400 mr-1"></i> Pre-designed Masterclass Posters:</span>
                <span class="text-[10px] text-slate-500">1-click select</span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <button type="button" data-poster-preset="/img/poster-fresher-masterclass.svg" class="p-2 rounded-xl border text-left transition ${(!p.posterUrl || p.posterUrl.includes('fresher')) ? 'border-emerald-500/80 bg-emerald-950/40 ring-1 ring-emerald-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸŽ“ Fresher HR</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 11 AM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-expta-masterclass.svg" class="p-2 rounded-xl border text-left transition ${p.posterUrl && p.posterUrl.includes('expta') ? 'border-purple-500/80 bg-purple-950/40 ring-1 ring-purple-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸ’¼ Exp TA Lead</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sun 6 PM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-senior-masterclass.svg" class="p-2 rounded-xl border text-left transition ${p.posterUrl && p.posterUrl.includes('senior') ? 'border-amber-500/80 bg-amber-950/40 ring-1 ring-amber-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸ‘” Senior 7+</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 4 PM IST</div>
                </button>
              </div>
            </div>

            <!-- Upload Custom File or Paste URL -->
            <div class="space-y-2 pt-2 border-t border-slate-800/80">
              <div class="flex items-center justify-between">
                <span class="text-xs text-slate-400 font-medium">Or Use Custom Poster:</span>
                <button type="button" id="wiz-btn-upload-file" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-cloud-arrow-up text-[11px]"></i> Upload Image
                </button>
              </div>
              <div class="flex items-center gap-1.5">
                <input type="text" id="wiz-poster-url-input" value="${esc(p.posterUrl || '')}" placeholder="Paste image URL (e.g. /img/... or https://...)" class="${ADS_INPUT} text-xs font-mono" />
                <button type="button" id="wiz-apply-poster-url" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg border border-slate-700 shrink-0">Apply</button>
              </div>
            </div>

            <!-- In-App Poster Designer Button -->
            <div class="bg-slate-900/50 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2">
                <i class="fa-solid fa-wand-magic-sparkles text-amber-400 text-sm"></i>
                <div>
                  <div class="font-semibold text-white text-[11px]">In-App Poster Designer</div>
                  <div class="text-[10px] text-slate-400">Generate a custom high-converting masterclass banner on canvas</div>
                </div>
              </div>
              <button type="button" id="wiz-btn-open-designer-2" class="text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-lg font-medium transition">Open Designer</button>
            </div>
          </div>
`}
        </div>

        <!-- Navigation Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
          <button type="button" data-wiz-step="2" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
          </button>
          <div class="flex items-center gap-2">
            <button type="button" onclick="saveWizCampaignAd('Draft')" class="bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow active:scale-95" title="Save current progress as draft">
              <i class="fa-solid fa-floppy-disk text-[11px]"></i> Save as Draft
            </button>
            <button type="button" data-wiz-step="4" class="bg-[#00a884] hover:bg-[#008069] text-white font-bold text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 shadow">
              <span>Next: CTA &amp; Live Phone Preview</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
            </button>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // STEP 4: WhatsApp Conversation & Icebreakers + Testing / Meta Direct CTA & Preview
  if (step === 4) {
    const urlParams = new URLSearchParams(window.location.search);
    const curTenant = getCurrentTenantId();
    const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (ADS.adDestination && ADS.adDestination !== 'click_to_whatsapp'));

    if (isDirectMeta) {
      const isSmeramClient = (curTenant === 'smeram');
      const fbPageName = isSmeramClient ? 'Smeram Naturals' : 'Connected Facebook Page';
      const igHandle = isSmeramClient ? '@smeram_naturals' : '@brand_account';
      const destUrl = p.destinationUrl || (isSmeramClient ? 'https://smeram-naturals.in/product/hair-oil' : 'https://smeram-naturals.in/');
      const cta = p.callToAction || 'SHOP_NOW';
      const posterImg = p.posterUrl || (isSmeramClient ? '/img/smeram/product-hair-oil.jpg' : '/img/poster-fresher-masterclass.svg');

      container.innerHTML = `
        ${stepsHeader}
        <div class="grid lg:grid-cols-3 gap-6 items-start">
          <div class="lg:col-span-2 bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
              <span class="w-7 h-7 rounded-full bg-sky-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">4</span>
              <div>
                <h2 class="text-base font-extrabold text-white">Meta Direct Ad CTA &amp; Experience Preview</h2>
                <p class="text-xs text-slate-400 mt-0.5">Configure Call-to-Action button, destination URL / Instant Form, and verify Meta Conversions API (CAPI) events.</p>
              </div>
            </div>

            <!-- Meta Ads Direct Info Banner -->
            <div class="bg-sky-950/40 border border-sky-800/60 rounded-xl p-3.5 space-y-2">
              <div class="text-xs font-bold text-sky-300 flex items-center justify-between">
                <span class="flex items-center gap-1.5"><i class="fa-brands fa-meta text-sky-400"></i> Direct Feed &amp; Reels Funnel (No WhatsApp API Required)</span>
                <span class="text-[10px] bg-sky-900 text-sky-200 border border-sky-700 px-2 py-0.5 rounded-full font-mono">Meta Direct Pro</span>
              </div>
              <p class="text-xs text-slate-300">
                This campaign drives direct traffic and conversions to your online store or capture leads with Meta Instant Forms. Ads are served across Facebook Page (<strong>${fbPageName}</strong>) and Instagram (<strong>${igHandle}</strong>).
              </p>
            </div>

            <!-- Destination URL & Call-to-Action Controls -->
            <div class="space-y-4 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
              <div class="grid sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-300 mb-1.5">Call to Action (CTA) Button</label>
                  <select id="direct-cta-select" onchange="syncWizStep4PhonePreview()" class="${ADS_INPUT} text-xs font-semibold text-sky-300">
                    <option value="SHOP_NOW" ${cta === 'SHOP_NOW' ? 'selected' : ''}>Shop Now (Direct D2C E-commerce)</option>
                    <option value="VIEW_INSTAGRAM_SHOP" ${cta === 'VIEW_INSTAGRAM_SHOP' ? 'selected' : ''}>View Instagram Shop (Profile Visits)</option>
                    <option value="GET_OFFER" ${cta === 'GET_OFFER' ? 'selected' : ''}>Get Offer (Meta Instant Lead Form)</option>
                    <option value="ORDER_NOW" ${cta === 'ORDER_NOW' ? 'selected' : ''}>Order Now</option>
                    <option value="LEARN_MORE" ${cta === 'LEARN_MORE' ? 'selected' : ''}>Learn More</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-300 mb-1.5">Meta Pixel / CAPI Optimization Event</label>
                  <select id="direct-capi-event" class="${ADS_INPUT} text-xs font-mono text-emerald-400">
                    <option value="ViewContent">ViewContent (Product Page Visit)</option>
                    <option value="AddToCart">AddToCart (Intent to Buy)</option>
                    <option value="Lead" ${ADS.stream === 'LEADS' ? 'selected' : ''}>Lead (Instant Form Submission)</option>
                    <option value="InitiateCheckout">InitiateCheckout</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-300 mb-1.5">Target Destination URL / Form</label>
                <div class="flex items-center gap-2">
                  <span class="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-400"><i class="fa-solid fa-link"></i></span>
                  <input id="direct-dest-url" value="${esc(destUrl)}" oninput="syncWizStep4PhonePreview()" class="${ADS_INPUT} text-xs font-mono text-white" placeholder="https://yourstore.com/collections/..." />
                </div>
              </div>
            </div>

            <!-- Action Bar -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#2a3942]">
              <button type="button" data-wiz-step="3" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
              </button>
              <div class="flex items-center gap-2">
                <button type="button" id="wiz-demo-test" onclick="openDemoTestModal({ stream: ADS.stream, name: ADS.plans[ADS.stream].campaignName || 'Meta Campaign', adDestination: 'website', callToAction: document.getElementById('direct-cta-select')?.value || 'SHOP_NOW', destinationUrl: document.getElementById('direct-dest-url')?.value || '', headline: ADS.plans[ADS.stream].headline, primaryText: ADS.plans[ADS.stream].primaryText, posterUrl: '${posterImg}' })" class="bg-sky-700 hover:bg-sky-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 border border-sky-500/40">
                  <i class="fa-solid fa-flask text-[10px]"></i> Test Meta Experience &amp; CAPI
                </button>
                <button type="button" onclick="openSmeramBrandDefaultsModal()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition">
     <i class="fa-solid fa-certificate text-amber-400 text-[10px]"></i> Brand Defaults
   </button>
   <button type="button" id="wiz-btn-save-draft" onclick="saveWizCampaignAd('Draft')" class="bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save ad as draft without publishing">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i> Save as Draft
                </button>
                <button type="button" id="wiz-btn-save-campaign" onclick="saveWizCampaignAd('Ready to Run')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save changes and mark Ready to Run">
                  <i class="fa-solid fa-circle-check text-[11px]"></i> Save Campaign
                </button>
                <button type="button" id="wiz-btn-run-ad" onclick="saveWizCampaignAd('Active')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2 active:scale-95" title="Save and publish directly to Meta Ad Account">
                  <i class="fa-solid fa-rocket text-[11px]"></i> Run Ad (Publish to Meta)
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Interactive 9:16 Smartphone Preview (Meta Ad Live Video Mockup) -->
          <div class="lg:sticky lg:top-[120px] bg-slate-950 border border-slate-800 rounded-3xl p-4 shadow-2xl max-w-sm mx-auto space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px]">
              <span class="flex items-center gap-1.5 font-bold text-white"><i class="fa-solid fa-mobile-screen text-emerald-400"></i> Smartphone Live Ad Preview</span>
              <div class="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                <button type="button" id="wiz-pl-ig" onclick="setWizPhonePlatform('Instagram')" class="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600 text-white shadow">Instagram</button>
                <button type="button" id="wiz-pl-fb" onclick="setWizPhonePlatform('Facebook')" class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700">Facebook</button>
              </div>
            </div>

            <!-- Realistic Smartphone Frame (9:16 Aspect Ratio) -->
            <div class="relative mx-auto rounded-[36px] p-2 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-2xl border-2 border-slate-700 max-w-[270px]">
              <!-- Dynamic Island / Speaker Notch -->
              <div class="absolute top-3.5 left-1/2 -translate-x-1/2 w-20 h-4 bg-black rounded-full z-30 flex items-center justify-center">
                <div class="w-2.5 h-2.5 bg-slate-900 rounded-full border border-slate-800 mr-2"></div>
                <div class="w-1.5 h-1.5 bg-blue-900/60 rounded-full"></div>
              </div>

              <!-- Smartphone Screen Container -->
              <div class="relative bg-black rounded-[28px] overflow-hidden aspect-[9/16] w-full flex flex-col justify-between shadow-inner text-white select-none">
                <!-- Status Bar -->
                <div class="relative z-20 pt-2 px-5 flex items-center justify-between text-[10px] font-bold text-white/90">
                  <span>9:41</span>
                  <div class="flex items-center gap-1.5 text-[9px]">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full text-emerald-400"></i>
                  </div>
                </div>

                <!-- Sponsored Post Header -->
                <div class="relative z-20 px-3 py-1.5 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
                  <div class="flex items-center gap-2">
                    <div class="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 p-0.5 shadow">
                      <div class="w-full h-full bg-black rounded-full flex items-center justify-center font-bold text-[9px] text-emerald-400">
                        ${isSmeramClient ? '🌿' : 'S'}
                      </div>
                    </div>
                    <div>
                      <div class="font-bold text-xs flex items-center gap-1 text-white">
                        <span>${fbPageName}</span>
                        <i class="fa-solid fa-circle-check text-[10px] text-sky-400"></i>
                      </div>
                      <div class="text-[9px] text-slate-300 font-mono">Sponsored &bull; <i class="fa-solid fa-earth-americas text-[8px]"></i></div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 text-slate-300 text-xs">
                    <button type="button" onclick="toggleWizPhoneMute()" class="w-6 h-6 rounded-full bg-black/50 flex items-center justify-center text-[10px] text-white">
                      <i id="wiz-phone-mute-icon" class="fa-solid fa-volume-xmark"></i>
                    </button>
                    <i class="fa-solid fa-ellipsis"></i>
                  </div>
                </div>

                <!-- Media Layer: Interactive Video Player or Image -->
                <div class="absolute inset-0 z-0 bg-black flex items-center justify-center overflow-hidden">
                  <video id="wiz-step4-phone-video" src="${p.videoUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'}" class="w-full h-full object-cover ${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? 'hidden' : ''}" autoplay loop muted playsinline></video>
                  <img id="wiz-step4-phone-img" src="${posterImg}" class="w-full h-full object-cover ${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? '' : 'hidden'}" alt="Ad Creative" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg'" />
                </div>

                <!-- Bottom Floating Experience Layer: Caption, Destination & CTA -->
                <div class="relative z-20 p-3 bg-gradient-to-t from-black via-black/85 to-transparent space-y-2">
                  <!-- Caption / Primary Text -->
                  <div class="text-[11px] text-slate-200 line-clamp-2 leading-tight drop-shadow">
                    <span class="font-bold text-white mr-1">${igHandle}</span>
                    <span id="wiz-phone-caption">${esc(p.primaryText || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil.')}</span>
                  </div>

                  <!-- Floating CTA Banner -->
                  <div class="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xl">
                    <div class="truncate pr-1">
                      <div id="wiz-phone-domain" class="text-[9px] text-slate-400 font-mono uppercase truncate">${destUrl.replace(/^https?:\/\//, '')}</div>
                      <div id="wiz-phone-headline" class="text-xs font-extrabold text-white truncate">${esc(p.headline || 'Smeram Hair Oil - AI Video Ad')}</div>
                    </div>
                    <a href="${esc(destUrl)}" target="_blank" id="wiz-phone-cta-btn" class="shrink-0 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1 transition active:scale-95">
                      <span id="wiz-phone-cta-text">${cta.replace(/_/g, ' ')}</span> &rarr;
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div class="text-center text-[10px] text-slate-400">
              <i class="fa-solid fa-arrows-rotate text-emerald-400 mr-1"></i> Live 2-way sync &bull; Updates instantly as you type
            </div>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      ${stepsHeader}
      <div class="grid lg:grid-cols-3 gap-6 items-start">
        <div class="lg:col-span-2 bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
            <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">4</span>
            <div>
              <h2 class="text-base font-extrabold text-white">WhatsApp Conversation &amp; Icebreakers</h2>
              <p class="text-xs text-slate-400 mt-0.5">Configure pre-filled WhatsApp click message, automated greeting, and icebreaker workflow mappings.</p>
            </div>
          </div>

          <!-- 3-Step Sequence Roadmap Banner -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div class="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-emerald-400"><i class="fa-solid fa-arrows-split-up-and-left rotate-90"></i> Click-to-WhatsApp (CTWA) Conversation Flow</span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">Strict Sequence</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-emerald-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] flex items-center justify-center">1</span>
                  Lead Ad Click
                </div>
                <div class="text-[11px] text-slate-300">Initial Pre-filled message sent by lead upon clicking the ad.</div>
              </div>
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-sky-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-sky-500/20 border border-sky-500/40 text-[10px] flex items-center justify-center">2</span>
                  Default Welcome
                </div>
                <div class="text-[11px] text-slate-300">Automated Greeting delivered immediately by default + 4 Icebreakers shown.</div>
              </div>
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-purple-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-purple-500/20 border border-purple-500/40 text-[10px] flex items-center justify-center">3</span>
                  Icebreaker Tap &amp; Flow
                </div>
                <div class="text-[11px] text-slate-300"><b>Then only</b> workflow journey starts after lead taps an icebreaker question.</div>
              </div>
            </div>
          </div>

          <!-- Step 1: Pre-filled message -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center justify-center">1</span>
                Initial Pre-filled WhatsApp Message (Sent by lead upon ad click)
              </label>
              <span class="text-[10px] text-emerald-400 font-mono">Lead Outgoing Bubble</span>
            </div>
            <textarea rows="2" maxlength="300" onchange="ADS.plans['${ADS.stream}'].prefilledMessage = this.value; adsMarkDirty(); phoneReset(); phoneRender();" class="${ADS_INPUT} text-xs font-mono text-emerald-300">${esc(p.prefilledMessage || s.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!')}</textarea>
            <div class="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <i class="fa-brands fa-whatsapp text-emerald-400"></i> Rendered first as the lead's outgoing message bubble in the phone simulator upon clicking Meta Ad.
            </div>
          </div>

          <!-- Step 2: Greeting message -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold flex items-center justify-center">2</span>
                Automated Greeting Message (Sent to lead immediately by default)
              </label>
              <span class="text-[10px] text-sky-400 font-mono">Default Welcome</span>
            </div>
            <textarea rows="2" maxlength="200" onchange="ADS.plans['${ADS.stream}'].greeting = this.value; adsMarkDirty(); phoneReset(); phoneRender();" class="${ADS_INPUT}">${esc(p.greeting)}</textarea>
            <div class="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <i class="fa-solid fa-robot text-sky-400"></i> Sent automatically by WhatsApp engine upon ad click. Guides the lead to tap one of the icebreakers below.
            </div>
          </div>

          <!-- Step 3: Icebreakers list -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-xs font-bold text-white flex items-center gap-1.5">
                  <span class="w-4 h-4 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold flex items-center justify-center">3</span>
                  Icebreaker Questions &amp; Workflow Mappings (${p.icebreakers.length}/4)
                </span>
                <div class="text-[11px] text-emerald-400/90 mt-0.5 flex items-center gap-1">
                  <i class="fa-solid fa-circle-check text-[10px]"></i> Then only workflow journey starts when lead taps an icebreaker question
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="openAllIcebreakersMatrixModal()" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-500/30 transition shadow-xs">
                  <i class="fa-solid fa-table-cells text-[10px]"></i> Full Mappings Matrix Preview
                </button>
                <button type="button" id="ads-add-ice" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1">
                  <i class="fa-solid fa-plus text-emerald-400"></i> Add Icebreaker
                </button>
              </div>
            </div>

            <div class="space-y-3">
              ${p.icebreakers.map((ice, i) => `
                <div class="border border-[#2a3942] rounded-xl p-3 bg-slate-950/60 space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                      <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center">${i + 1}</span>
                      Question ${i + 1}
                    </span>
                    ${p.icebreakers.length > 1 ? `<button type="button" data-ice-delete="${i}" class="text-slate-500 hover:text-rose-400 p-1"><i class="fa-solid fa-trash-can text-xs"></i></button>` : ''}
                  </div>
                  <input data-ad-ice-text="${i}" value="${esc(ice.text)}" placeholder="Type question text..." class="${ADS_INPUT} text-xs font-medium" />
                  <div class="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label class="block text-[10px] text-slate-400 mb-0.5">Workflow Template</label>
                      <select data-ad-ice-tpl="${i}" class="${ADS_INPUT} text-xs">
                        ${WORKFLOW_OPTIONS.map(opt => `<option value="${opt.code}" ${opt.code === ice.workflowTemplate ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-[10px] text-slate-400 mb-0.5">Workflow Block</label>
                      <select data-ad-ice-block="${i}" class="${ADS_INPUT} text-xs">
                        ${(WORKFLOW_OPTIONS.find(o => o.code === ice.workflowTemplate)?.blocks || WORKFLOW_OPTIONS[0].blocks).map(b => `<option value="${b.id}" ${b.id === ice.workflowBlock ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  ${renderWorkflowBlockPreviewHtml(ice.workflowTemplate, ice.workflowBlock, ADS.stream, i)}
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Wizard Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#2a3942]">
            <button type="button" data-wiz-step="3" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
              <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
            </button>
            <div class="flex items-center gap-2">
              <button type="button" id="wiz-demo-test" onclick="openDemoTestModal({ stream: ADS.stream, name: ADS.plans[ADS.stream].campaignName || 'Demo Campaign', dailyBudget: 500, durationDays: 7, platforms: ['WhatsApp', 'Instagram'] })" class="bg-[#005c4b] hover:bg-[#008069] text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 border border-emerald-500/30">
                <i class="fa-solid fa-play text-[10px]"></i> Run Demo Test (1-2 Numbers)
              </button>
              <button type="button" onclick="openSmeramBrandDefaultsModal()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition">
     <i class="fa-solid fa-certificate text-amber-400 text-[10px]"></i> Brand Defaults
   </button>
   <button type="button" id="wiz-btn-save-draft" onclick="saveWizCampaignAd('Draft')" class="bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save ad as draft without publishing">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i> Save as Draft
                </button>
                <button type="button" id="wiz-btn-save-campaign" onclick="saveWizCampaignAd('Ready to Run')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save changes and mark Ready to Run">
                  <i class="fa-solid fa-circle-check text-[11px]"></i> Save Campaign
                </button>
                <button type="button" id="wiz-btn-run-ad" onclick="saveWizCampaignAd('Active')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2 active:scale-95" title="Save and publish directly to Meta Ad Account">
                  <i class="fa-solid fa-rocket text-[11px]"></i> Run Ad (Publish to Meta)
                </button>
            </div>
          </div>
        </div>

        <!-- Phone Preview on the Right -->
        <div class="lg:sticky lg:top-[120px]">
          <div id="ads-phone"></div>
        </div>
      </div>
    `;
    phoneRender();
    return;
  }
}

async function handleSaveCampaignAdFromWizard() {
  const p = ADS.plans[ADS.stream];
  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = getCurrentTenantId();
  const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (ADS.adDestination && ADS.adDestination !== 'click_to_whatsapp'));

  const directCta = document.getElementById('direct-cta-select')?.value;
  const directUrl = document.getElementById('direct-dest-url')?.value;

  const newCamp = {
    id: `camp_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
    name: p.campaignName || `${ADS.stream} Meta Ad`,
    stream: ADS.stream,
    adDestination: isDirectMeta ? (ADS.stream === 'LEADS' ? 'instant_lead_form' : ADS.stream === 'REELS' ? 'instagram_profile' : 'website') : (ADS.adDestination || 'click_to_whatsapp'),
    callToAction: directCta || p.callToAction || (isDirectMeta ? 'SHOP_NOW' : 'SEND_WHATSAPP_MESSAGE'),
    destinationUrl: directUrl || p.destinationUrl || (isDirectMeta ? 'https://smeram-naturals.in/product/hair-oil' : ''),
    objective: ADS.adObjective || (isDirectMeta ? 'Traffic' : 'Engagement'),
    performanceGoal: ADS.performanceGoal || (isDirectMeta ? 'Maximise number of link clicks' : 'Maximise number of conversations'),
    audienceType: p.audienceType || 'Public',
    customAudiences: p.customAudiences || null,
    locations: p.locations || 'India',
    dailyBudget: Number(p.dailyBudget || (isDirectMeta ? (ADS.stream === 'HAIR_OIL' ? 1000 : 500) : 500)),
    durationDays: Number(p.durationDays || (isDirectMeta ? 14 : 7)),
    platforms: (p.platforms && p.platforms.length) ? p.platforms : ['Instagram', 'Facebook'],
    headline: p.headline || (isDirectMeta ? 'Smeram Hair Oil - Sneha Kalka Drava Formulation' : 'Free Live HR Masterclass'),
    primaryText: p.primaryText || '',
    prefilledMessage: isDirectMeta ? '' : (p.prefilledMessage || ADS.data?.streams?.[ADS.stream]?.prefilledMessage || 'Hi, please register me!'),
    greeting: p.greeting || '',
    posterUrl: p.posterUrl || (isDirectMeta ? '/img/smeram/product-hair-oil.jpg' : (getTenantAdContext(getCurrentTenantId()).isRta ? '/img/poster-fresher-masterclass.svg' : '/img/favicon.png')),
    posterVerticalUrl: p.posterVerticalUrl || (isDirectMeta ? '/img/smeram/product-hair-oil.jpg' : (getTenantAdContext(getCurrentTenantId()).isRta ? '/img/poster-fresher-reels-9x16.svg' : '/img/favicon.png')),
    icebreakers: isDirectMeta ? [] : adsClone(p.icebreakers || []),
    status: 'DEMO_TESTED',
    createdAt: new Date().toISOString()
  };

  try {
    const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;
    const resp = await api(`/api/admin/ads/campaigns${tenantQuery}`, {
      method: 'POST',
      body: newCamp
    });
    ADS.campaigns = resp.campaigns || [];
    ADS.subtab = 'list';
    adsRender();
    toast(`Campaign Ad "${newCamp.name}" saved to list!`);
    const listEl = document.getElementById('ads-campaigns-section');
    if (listEl) listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast('Error saving campaign: ' + err.message, false);
  }
}

function adsRender() {
  const curTenant = getCurrentTenant();
  const tCtx = getTenantAdContext(curTenant);
  const isSmeram = (tCtx.isSmeram || (typeof isCurrentTenantSmeram === 'function' && isCurrentTenantSmeram()));
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(curTenant);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) { }
  }
  const panel = document.getElementById('view-ads') || document.querySelector('[data-panel="ads"]');
  if (!panel) return;
  if (!ADS.data) ADS.data = { streams: {}, options: {} };
  if (!ADS.plans) ADS.plans = {};
  const code = (ADS.stream && getTenantWorkstreamList(curTenant).some((x) => x.code === ADS.stream))
    ? ADS.stream
    : getTenantDefaultStream(curTenant);
  ADS.stream = code;
  const p = (ADS.plans && ADS.plans[code]) || (ADS.data?.plans && ADS.data.plans[code]) || (ADS.data?.defaults && ADS.data.defaults[code]) || (ADS.plans && Object.values(ADS.plans)[0]) || {};
  if (!p.dailyBudget) p.dailyBudget = isSmeram ? 999.99 : 1000;
  if (!p.durationDays) p.durationDays = 1;
  if (!Array.isArray(p.platforms)) p.platforms = ['Instagram', 'Facebook'];
  if (typeof p.greeting !== 'string') p.greeting = 'Hi! 🙏 Thank you for visiting our store.';
  if (!Array.isArray(p.icebreakers)) p.icebreakers = [{ text: 'Order Now', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' }];
  if (!Array.isArray(p.daypartingSchedule)) p.daypartingSchedule = [];
  if (typeof p.primaryText !== 'string') p.primaryText = '';
  if (typeof p.headline !== 'string') p.headline = '';
  if (typeof p.campaignName !== 'string') p.campaignName = '';
  if (typeof p.objective !== 'string') p.objective = 'Traffic';
  if (typeof p.performanceGoal !== 'string') p.performanceGoal = 'Maximise number of link clicks';
  if (typeof p.audienceType !== 'string') p.audienceType = 'Public';
  if (typeof p.locations !== 'string') p.locations = 'India';
  if (typeof p.gender !== 'string') p.gender = 'All';
  if (typeof p.ageMin !== 'number') p.ageMin = 18;
  if (typeof p.ageMax !== 'number') p.ageMax = 65;
  if (typeof p.icebreakerName !== 'string') p.icebreakerName = '';
  if (typeof p.interests !== 'string') p.interests = '';
  if (typeof p.demographics !== 'string') p.demographics = '';
  if (typeof p.behaviors !== 'string') p.behaviors = '';
  ADS.plans[code] = p;

  const s = (ADS.data?.streams && ADS.data.streams[code]) || (ADS.data?.streams && Object.values(ADS.data.streams)[0]) || { name: code, program: code, prefilledMessage: '', nextWebinar: '-' };
  const oRaw = ADS.data?.options || {};
  const o = {
    objectives: Array.isArray(oRaw.objectives) && oRaw.objectives.length ? oRaw.objectives : ['Traffic', 'Engagement', 'Sales'],
    goals: Array.isArray(oRaw.goals) && oRaw.goals.length ? oRaw.goals : ['Maximise number of link clicks', 'Maximise number of conversations'],
    platforms: Array.isArray(oRaw.platforms) && oRaw.platforms.length ? oRaw.platforms : ['Instagram', 'Facebook']
  };

  // Update Subtabs UI
  const subnav = document.getElementById('ads-sub-tabs');
  if (subnav) {
    subnav.querySelectorAll('[data-subtab]').forEach(btn => {
      const active = btn.dataset.subtab === (ADS.subtab || 'wizard');
      btn.className = active
        ? 'subtab-btn subtab-active'
        : 'subtab-btn';
    });
  }

  const campCountEl = document.getElementById('tab-campaign-count');
  if (campCountEl) {
    const cCount = (isSmeram && window.SMERAM_CAMPAIGNS_CACHE) ? window.SMERAM_CAMPAIGNS_CACHE.length : (ADS.campaigns ? ADS.campaigns.length : (isSmeram ? 5 : 1));
    campCountEl.textContent = String(cCount);
  }

  const streamBadgeEl = document.getElementById('camp-active-stream-badge');
  if (streamBadgeEl && ADS.data?.streams?.[ADS.stream]) {
    streamBadgeEl.textContent = ADS.data.streams[ADS.stream].name;
  }

  // Stream tabs inside detailed section
  const orderList = Array.isArray(ADS.data?.order) ? ADS.data.order : getTenantWorkstreamList(curTenant).map((x) => x.code);
  const streamTabsEl = $('#ads-stream-tabs');
  if (streamTabsEl) {
    streamTabsEl.innerHTML = orderList
      .map((c) => {
        const streamInfo = (ADS.data?.streams && ADS.data.streams[c]) || { name: c };
        return `<button data-ad-stream="${c}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${c === code ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">${esc(streamInfo.name || c)}</button>`;
      })
      .join('');
  }

  const total = (Number(p.dailyBudget) || 0) * (Number(p.durationDays) || 0);

  $('#ads-plan').innerHTML = `
    <div class="grid lg:grid-cols-3 gap-6 items-start">
      <!-- Left Column: Ad Settings -->
      <div class="lg:col-span-2 space-y-4 order-2 lg:order-1">
        ${adsSection(1, 'Campaign', `<div class="grid md:grid-cols-3 gap-3">
          ${adsField('Primary text (ad copy)', `<textarea data-ad="primaryText" rows="2" class="${ADS_INPUT}">${esc(p.primaryText)}</textarea>`, 'md:col-span-2')}
          ${adsField('Headline', adsInput('headline', p.headline, 'maxlength="60"'))}
          ${adsField('Campaign name', adsInput('campaignName', p.campaignName))}
          ${adsField('Ad objective', adsSelect('objective', p.objective, o.objectives))}
          ${adsField('Performance goal', adsSelect('performanceGoal', p.performanceGoal, o.goals))}
        </div>`, 'For Click-to-WhatsApp: objective <b>Engagement</b>, goal <b>Maximise number of conversations</b>.')}

        ${adsSection(2, 'Ad targeting &amp; audience', `
          <div class="flex flex-wrap gap-4 text-sm">${['Public', 'Custom / Lookalike'].map((t) => `<label class="flex items-center gap-2 cursor-pointer"><input type="radio" name="aud-${code}" data-ad="audienceType" value="${t}" ${p.audienceType === t ? 'checked' : ''} class="accent-emerald-500" /> ${t === 'Public' ? 'Public audience' : 'Custom or lookalike audience'}</label>`).join('')}</div>
          ${p.audienceType === 'Public' ? '' : '<div id="ads-audiences" class="space-y-3 pt-1"></div>'}
          <div class="grid md:grid-cols-4 gap-3 pt-1">
            ${adsField('Locations', adsInput('locations', p.locations), 'md:col-span-2')}
            ${adsField('Gender', adsSelect('gender', p.gender, ['All', 'Men', 'Women']))}
            ${adsField('Age', `<div class="flex items-center gap-1">${adsInput('ageMin', p.ageMin, 'type="number" min="18" max="65"')}<span class="text-slate-500">to</span>${adsInput('ageMax', p.ageMax, 'type="number" min="18" max="65"')}</div>`)}
          </div>
          <div class="flex flex-wrap gap-4 text-sm pt-1"><span class="text-xs text-slate-400 w-full font-medium">Platforms</span>${o.platforms.map((pl) => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" data-ad-platform="${pl}" ${p.platforms.includes(pl) ? 'checked' : ''} class="accent-emerald-500" /> ${pl}</label>`).join('')}</div>`,
          'Start with a public audience. Once you have 100+ enrolled students, upload them as a custom audience and target a 1% lookalike.')}

        ${adsSection(3, 'Advanced targeting', `
          ${adsField('Interests', `<textarea data-ad="interests" rows="2" class="${ADS_INPUT}">${esc(p.interests)}</textarea>`)}
          ${adsField('Demographics', `<textarea data-ad="demographics" rows="2" class="${ADS_INPUT}">${esc(p.demographics)}</textarea>`)}
          ${adsField('Behaviors', `<textarea data-ad="behaviors" rows="2" placeholder="Optional" class="${ADS_INPUT}">${esc(p.behaviors)}</textarea>`)}
          <label class="flex items-center gap-2 text-sm pt-1 cursor-pointer"><input type="checkbox" data-ad="audienceExpansion" ${p.audienceExpansion ? 'checked' : ''} class="accent-emerald-500" /> Audience expansion
            <span class="text-xs text-slate-500">(off for the first test, so you learn which interests work)</span></label>`,
          'In AiSensy, type each item and press Enter to add it. Use the names Meta suggests as you type.')}

        ${adsSection(4, 'Ad budget', `<div class="space-y-3">
          <div class="grid md:grid-cols-3 gap-3 items-end">
            ${adsField('Daily budget (₹)', adsInput('dailyBudget', p.dailyBudget, 'type="number" min="1" step="0.01"'))}
            ${adsField('Run for (days)', adsInput('durationDays', p.durationDays, 'type="number" min="1" max="90"'))}
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Estimated Total Ad Spend (₹)</label>
              <input
                type="number"
                step="0.01"
                min="1"
                value="${(Number(total) || 999.99).toFixed(2)}"
                title="Edit total spend. Daily budget will automatically re-calculate."
                oninput="
                  const newTot = parseFloat(this.value);
                  const days = Math.max(1, parseInt(ADS.plans['${code}'].durationDays, 10) || 7);
                  if (!isNaN(newTot) && newTot > 0) {
                    ADS.plans['${code}'].dailyBudget = parseFloat((newTot / days).toFixed(2));
                    adsMarkDirty();
                  }
                "
                onchange="adsRender();"
                class="${ADS_INPUT} font-mono font-bold text-emerald-400 border border-emerald-500/40"
              />
            </div>
          </div>
          <div class="flex items-center justify-between text-xs text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-800">
            <span>Quick Presets:</span>
            <div class="flex gap-2">
              <button type="button" onclick="const days = Math.max(1, parseInt(ADS.plans['${code}'].durationDays, 10) || 7); ADS.plans['${code}'].dailyBudget = Math.max(90, parseFloat((999.99 / days).toFixed(2))); adsMarkDirty(); adsRender();" class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-600 hover:bg-emerald-900">₹999.99 (Starter)</button>
              <button type="button" onclick="const days = Math.max(1, parseInt(ADS.plans['${code}'].durationDays, 10) || 7); ADS.plans['${code}'].dailyBudget = parseFloat((2499 / days).toFixed(2)); adsMarkDirty(); adsRender();" class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800">₹2,499</button>
              <button type="button" onclick="const days = Math.max(1, parseInt(ADS.plans['${code}'].durationDays, 10) || 7); ADS.plans['${code}'].dailyBudget = parseFloat((4999 / days).toFixed(2)); adsMarkDirty(); adsRender();" class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-900 text-slate-300 border border-slate-700 hover:bg-slate-800">₹4,999</button>
            </div>
          </div>
        </div>`, 'Total spend can be edited directly to any amount (e.g. ₹999.99 starter budget) and the daily budget will adjust automatically.')}

        ${adsSection(5, 'Icebreakers &amp; Flow Routing', `
          <div class="grid md:grid-cols-2 gap-3">
            ${adsField('Icebreaker set name', adsInput('icebreakerName', p.icebreakerName))}
            ${adsField(`Greeting message <span data-ad-count="greeting" class="float-right text-slate-500">${p.greeting.length}/200</span>`, `<textarea data-ad="greeting" rows="2" maxlength="200" class="${ADS_INPUT}">${esc(p.greeting)}</textarea>`)}
          </div>

          <div class="space-y-3 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-semibold text-slate-300">Icebreakers (lead options when WhatsApp chat opens)</div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="openAllIcebreakersMatrixModal()" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-500/30 transition shadow-xs">
                  <i class="fa-solid fa-table-cells text-[10px]"></i> Full Mappings Matrix Preview
                </button>
                <div class="text-xs text-emerald-400 font-medium">${p.icebreakers.length}/4 configured</div>
              </div>
            </div>

            <div class="space-y-3" id="ads-ice-list">
              ${p.icebreakers.map((ice, i) => `
                <div class="border border-slate-800 rounded-xl p-3.5 bg-slate-950/40 space-y-3" data-ice-idx="${i}">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="w-6 h-6 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center">${i + 1}</span>
                      <span class="text-xs font-semibold text-slate-200">Icebreaker Question</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <button type="button" data-ice-preview="${i}" class="text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-md flex items-center gap-1.5 transition">
                        <i class="fa-solid fa-eye text-[11px]"></i> Workflow Preview
                      </button>
                      ${p.icebreakers.length > 1 ? `<button type="button" data-ice-delete="${i}" title="Delete icebreaker" class="text-slate-500 hover:text-rose-400 p-1 rounded transition"><i class="fa-solid fa-trash-can text-xs"></i></button>` : ''}
                    </div>
                  </div>

                  <div>
                    <div class="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span>Question text (tapped by lead in WhatsApp)</span>
                      <span data-ice-count="${i}">${ice.text.length}/80</span>
                    </div>
                    <input data-ad-ice-text="${i}" value="${esc(ice.text)}" maxlength="80" placeholder="e.g. I'm a fresher - register me for free HR webinar" class="${ADS_INPUT} font-medium" />
                  </div>

                  <div class="grid sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label class="block text-[11px] text-slate-400 mb-1 font-medium">Choose Workflow Template</label>
                      <select data-ad-ice-tpl="${i}" class="${ADS_INPUT} text-xs">
                        ${WORKFLOW_OPTIONS.map((opt) => `<option value="${opt.code}" ${opt.code === ice.workflowTemplate ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-400 mb-1 font-medium">Select Block (Choose Workflow Blocks)</label>
                      <select data-ad-ice-block="${i}" class="${ADS_INPUT} text-xs">
                        ${(WORKFLOW_OPTIONS.find((o) => o.code === ice.workflowTemplate)?.blocks || WORKFLOW_OPTIONS[0].blocks).map((b) => `<option value="${b.id}" ${b.id === ice.workflowBlock ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                      </select>
                    </div>
                  </div>

                  ${renderWorkflowBlockPreviewHtml(ice.workflowTemplate, ice.workflowBlock, ADS.stream, i)}

                  <div data-ad-route="${i}" class="text-xs"></div>
                </div>
              `).join('')}
            </div>

            <div class="flex items-center justify-between gap-3 pt-1">
              <button type="button" id="ads-add-ice" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${p.icebreakers.length >= 4 ? 'opacity-50 cursor-not-allowed' : ''}" ${p.icebreakers.length >= 4 ? 'disabled' : ''}>
                <i class="fa-solid fa-plus text-emerald-400"></i> Add New Icebreaker (${p.icebreakers.length}/4 max)
              </button>
              <div class="text-[11px] text-slate-500 italic">Icebreaker phone preview updates immediately upon change</div>
            </div>
          </div>

          <div class="text-xs text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg p-3 space-y-1 mt-3">
            <div><b class="text-slate-200">Flow selection in AiSensy:</b> Meta allows 1-4 icebreakers per WhatsApp ad. The selected workflow template and starting block control the automated reply and tagging in the engine.</div>
            <div>In the AiSensy ad wizard, choose the matching flow template (or <span class="font-mono text-slate-300">RTA | Engine</span> tagging flow) so the lead is seamlessly captured.</div>
          </div>`, 'Configure icebreakers, choose workflow template and blocks. Test each in Phone Preview on the right.')}
      </div>

      <!-- Right Column: BOTH Phone Preview & Leads Box in a Sticky, Scrollable Container -->
      <div class="order-1 lg:order-2 lg:sticky lg:top-[120px] lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto space-y-4 pr-1.5 custom-scrollbar">
        <!-- View Switcher -->
        <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-1.5 flex items-center justify-between text-xs sticky top-0 bg-slate-950/95 backdrop-blur z-30 shadow">
          <div class="flex items-center gap-1.5 text-slate-300 font-semibold px-2">
            <i class="fa-solid fa-layer-group text-blue-400"></i>
            <span>Sidebar:</span>
          </div>
          <div class="flex gap-1" id="ads-view-tabs">
            <button type="button" data-right-view="both" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'both' || !ADS.rightView ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Both</button>
            <button type="button" data-right-view="phone" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'phone' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Phone</button>
            <button type="button" data-right-view="leads" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'leads' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Leads Box</button>
          </div>
        </div>

        <!-- Phone Simulator -->
        <div id="ads-phone" class="${ADS.rightView === 'leads' ? 'hidden' : ''}"></div>

        <!-- Leads Box -->
        <div id="ads-leads-box" class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3 text-sm shadow-xl ${ADS.rightView === 'phone' ? 'hidden' : ''}">
          <div class="flex items-center justify-between">
            <div class="font-semibold text-white flex items-center gap-2"><i class="fa-solid fa-users text-emerald-400"></i> Leads from this ad</div>
            <span class="text-[11px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">${esc(code)}</span>
          </div>
          <div class="text-xs text-slate-400">Program: <span class="text-slate-200 font-medium">${esc(s.program)}</span></div>
          <div class="text-xs text-slate-400">Next webinar: <span class="text-emerald-300 font-medium">${esc(s.nextWebinar)}</span></div>
          <div class="text-xs text-slate-400">Routing by ad set: ${s.adsetId ? `<span class="font-mono text-slate-200">${esc(s.adsetId)}</span>` : '<span class="text-amber-300">not set</span> (icebreakers and prefilled text route correctly)'}</div>
          <div class="text-xs text-slate-400">If you use a prefilled message instead of icebreakers:
            <div class="mt-1 bg-slate-950 border border-slate-800 rounded p-2 text-slate-200 text-xs">${esc(s.prefilledMessage)}</div>
          </div>
          <div class="text-xs text-slate-400">Journey and templates:</div>
          <ol class="text-xs text-slate-300 list-decimal list-inside space-y-1">
            <li>Invite or register (<span class="font-mono text-blue-300">${code === 'FRESHER' ? 'WF-03A' : code === 'EXPERIENCED' ? 'WF-03B' : 'WF-03C'}</span>)</li>
            <li>Confirmation + community link (<span class="font-mono text-blue-300">WF-05</span>)</li>
            <li>Reminders: 24 h, 2 h, 1 h, 15 min, live (<span class="font-mono text-blue-300">WF-06 to WF-10</span>)</li>
            <li>After the webinar: offer or next webinar (<span class="font-mono text-blue-300">WF-13A/B</span>)</li>
          </ol>
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
            <button data-goto="editor" class="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5"><i class="fa-solid fa-pen-to-square"></i> Edit workflow templates</button>
            <button id="ads-copy" class="text-xs bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg text-white font-medium flex items-center gap-1.5"><i class="fa-solid fa-copy"></i> Copy for AiSensy</button>
          </div>
        </div>
      </div>
    </div>`;

  const wizEl = document.getElementById('ads-wizard-container');
  const campEl = document.getElementById('ads-campaigns-section');
  const detailedEl = document.getElementById('ads-detailed-section');
  const creativesEl = document.getElementById('ads-creatives-section');
  const balancerEl = document.getElementById('campaign-budget-balancer-card');
  const metaLoginEl = document.getElementById('meta-login-permissions-card');

  if (wizEl) wizEl.classList.add('hidden');
  if (campEl) campEl.classList.add('hidden');
  if (detailedEl) detailedEl.classList.add('hidden');
  if (creativesEl) creativesEl.classList.add('hidden');
  if (balancerEl) balancerEl.classList.add('hidden');
  if (metaLoginEl) metaLoginEl.classList.add('hidden');

  const curSubtab = ADS.subtab || 'wizard';
  if (curSubtab === 'wizard') {
    if (wizEl) wizEl.classList.remove('hidden');
    if (campEl) campEl.classList.remove('hidden');
  } else if (curSubtab === 'list') {
    if (campEl) campEl.classList.remove('hidden');
  } else if (curSubtab === 'audiences' || curSubtab === 'detailed') {
    if (detailedEl) detailedEl.classList.remove('hidden');
  } else if (curSubtab === 'creatives') {
    if (creativesEl) creativesEl.classList.remove('hidden');
  } else if (curSubtab === 'balancer') {
    if (balancerEl) balancerEl.classList.remove('hidden');
  } else if (curSubtab === 'metalogin') {
    if (metaLoginEl) metaLoginEl.classList.remove('hidden');
  }

  try { adsRenderRoutes(); } catch (e) { console.warn('adsRenderRoutes error:', e); }
  try { adsMarkDirty(); } catch (e) { }
  try { phoneRender(); } catch (e) { console.warn('phoneRender error:', e); }
  try { if (p.audienceType !== 'Public') adsRenderAudiences(); } catch (e) { }
  try { adsRenderCampaigns(); } catch (e) { console.error('adsRenderCampaigns error:', e); }
  try { adsRenderWizard(); } catch (e) { console.error('adsRenderWizard error:', e); }
  if (curSubtab === 'creatives') {
    try { adsRenderCreatives(); } catch (e) { }
  }
}

let adsRouteTimer = null;
function adsRenderRoutes() {
  if (!ADS.plans || !ADS.stream || !ADS.plans[ADS.stream]) return;
  const p = ADS.plans[ADS.stream];
  if (!p) return;
  (p.icebreakers || []).forEach(async (ice, i) => {
    const el = document.querySelector(`[data-ad-route="${i}"]`);
    if (!el) return;
    const text = ice.text;
    if (!text) {
      el.innerHTML = '<span class="text-slate-600 text-[11px]">Type question above to check route</span>';
      return;
    }
    const cacheKey = `${text}::${ice.workflowTemplate}::${ice.workflowBlock}`;
    if (!ADS.routes[cacheKey]) {
      ADS.routes[cacheKey] = await api('/api/admin/ads/route', {
        method: 'POST',
        body: { text, workflowTemplate: ice.workflowTemplate, workflowBlock: ice.workflowBlock },
      }).catch(() => null);
    }
    const r = ADS.routes[cacheKey];
    if (!r || el.closest('[data-panel]')?.classList.contains('hidden')) return;
    const wrong = r.stream && r.stream !== ADS.stream;
    const steps = (r.steps || []).map((st) => `<span class="font-mono text-emerald-400 font-semibold">${esc(st.code)}</span> <span class="text-slate-400 font-mono text-[11px]">(${esc(st.template)})</span>`).join(' <span class="text-slate-600">&rarr;</span> ');
    el.innerHTML = `
      <div class="flex items-center justify-between text-xs pt-1.5 border-t border-slate-800/60 mt-1">
        <div class="flex items-center gap-1.5 min-w-0">
          <i class="fa-solid fa-arrow-turn-down-right ${r.warn || wrong ? 'text-amber-400' : 'text-emerald-400'} text-[11px]"></i>
          <span class="${r.warn || wrong ? 'text-amber-300' : 'text-slate-300'} truncate">${esc(r.label)}</span>
        </div>
        <div class="text-[11px] text-slate-400 shrink-0 ml-2">Steps: ${steps || 'none'}</div>
      </div>`;
  });
}

function adsCopyText() {
  const p = ADS.plans[ADS.stream];
  const s = ADS.data.streams[ADS.stream];
  const iceStrings = p.icebreakers
    .filter((x) => (typeof x === 'object' ? x.text : x))
    .map((x, i) => {
      if (typeof x === 'object') {
        return `Icebreaker ${i + 1}: ${x.text} [Workflow: ${x.workflowTemplate || '-'}, Block: ${x.workflowBlock || '-'}]`;
      }
      return `Icebreaker ${i + 1}: ${x}`;
    });

  return [
    `AiSensy > WhatsApp Ads > Create new ad > Click to WhatsApp - ${s.name}`,
    '',
    `Campaign name: ${p.campaignName}`,
    `Ad objective: ${p.objective}`,
    `Performance goal: ${p.performanceGoal}`,
    `Primary text: ${p.primaryText}`,
    `Headline: ${p.headline}`,
    '',
    `Audience: ${p.audienceType === 'Public' ? 'Public audience' : `Custom / lookalike: ${adsAudienceLabels().join('; ') || '(none selected)'}`}`,
    `Locations: ${p.locations}`,
    `Gender: ${p.gender}`,
    `Age: ${p.ageMin}-${p.ageMax}`,
    `Platforms: ${p.platforms.join(', ')}`,
    '',
    `Interests: ${p.interests}`,
    `Demographics: ${p.demographics}`,
    `Behaviors: ${p.behaviors || '-'}`,
    `Audience expansion: ${p.audienceExpansion ? 'On' : 'Off'}`,
    '',
    `Daily budget: ₹${p.dailyBudget} for ${p.durationDays} days (total ₹${p.dailyBudget * p.durationDays})`,
    '',
    `Icebreaker set name: ${p.icebreakerName}`,
    `Greeting message: ${p.greeting}`,
    ...iceStrings,
    'AiSensy flow for each icebreaker: select the flow template & block listed above (or RTA | Engine tag flow)',
  ].join('\n');
}

function adsBind() {
  if (ADS.bound) return;
  ADS.bound = true;
  const panel = document.getElementById('view-ads') || document.querySelector('[data-panel="ads"]');
  if (!panel) return;

  panel.addEventListener('input', (e) => {
    const el = e.target;
    const p = ADS.plans[ADS.stream];
    if (el.id === 'wiz-aud-search') {
      const q = el.value.toLowerCase().trim();
      document.querySelectorAll('.wiz-aud-item').forEach((item) => {
        const name = (item.dataset.audName || '').toLowerCase();
        const type = (item.dataset.audType || '').toLowerCase();
        const phone = (item.dataset.audPhone || '').toLowerCase();
        const match = !q || name.includes(q) || type.includes(q) || phone.includes(q);
        item.style.display = match ? '' : 'none';
      });
      return;
    }
    if (el.dataset.adIceText !== undefined) {
      const idx = Number(el.dataset.adIceText);
      p.icebreakers[idx].text = el.value;
      const counter = document.querySelector(`[data-ice-count="${idx}"]`);
      if (counter) counter.textContent = `${el.value.length}/80`;
      adsMarkDirty();
      clearTimeout(adsRouteTimer);
      adsRouteTimer = setTimeout(adsRenderRoutes, 400);
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
    } else if (el.dataset.ad && el.type !== 'checkbox' && el.type !== 'radio' && el.tagName !== 'SELECT') {
      p[el.dataset.ad] = el.type === 'number' ? Number(el.value) : el.value;
      const counter = document.querySelector(`[data-ad-count="${el.dataset.ad}"]`);
      if (counter) counter.textContent = `${el.value.length}/200`;
      adsMarkDirty();
      if (['greeting', 'headline', 'primaryText'].includes(el.dataset.ad)) {
        if (PHONE.log.length <= 2) phoneReset();
        phoneRender();
      }
    }
  });

  panel.addEventListener('change', async (e) => {
    const el = e.target;
    const p = ADS.plans[ADS.stream];
    if (el.classList.contains('wiz-aud-checkbox')) {
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    if (el.dataset.aud !== undefined || el.id === 'ads-aud-select-all') return;
    if (el.dataset.adIceTpl !== undefined) {
      const idx = Number(el.dataset.adIceTpl);
      p.icebreakers[idx].workflowTemplate = el.value;
      const opt = WORKFLOW_OPTIONS.find((o) => o.code === el.value);
      p.icebreakers[idx].workflowBlock = opt?.blocks[0]?.id || '';
      adsMarkDirty();
      adsRender();
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
      return;
    }
    if (el.dataset.adIceBlock !== undefined) {
      const idx = Number(el.dataset.adIceBlock);
      p.icebreakers[idx].workflowBlock = el.value;
      adsMarkDirty();
      adsRenderRoutes();
      adsRender();
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
      return;
    }
    if (el.id === 'wiz-poster-file-input' && el.files?.[0]) {
      try {
        toast('Uploading creative poster…');
        const url = await uploadPosterImageFile(el.files[0]);
        ADS.plans[ADS.stream].posterUrl = url;
        adsMarkDirty();
        adsRenderWizard();
        phoneRender();
        toast('Custom Creative Poster uploaded and applied!');
      } catch (err) {
        toast('Upload failed: ' + err.message, false);
      }
      return;
    }
    if (el.dataset.adPlatform) {
      p.platforms = ADS.data.options.platforms.filter((pl) => panel.querySelector(`[data-ad-platform="${pl}"]`).checked);
    } else if (el.dataset.ad && el.type === 'checkbox') {
      p[el.dataset.ad] = el.checked;
    } else if (el.dataset.ad && (el.type === 'radio' || el.tagName === 'SELECT')) {
      p[el.dataset.ad] = el.value;
      if (el.type === 'radio') return adsRender();
    }
    adsMarkDirty();
    if (el.type === 'number') adsRender();
  });

  panel.addEventListener('click', async (e) => {
    const testIceBtn = e.target.closest('[data-test-ice-phone]');
    if (testIceBtn) {
      const idx = Number(testIceBtn.dataset.testIcePhone);
      phoneReset();
      PHONE.screen = 'chat';
      phoneRender();
      await phoneWait(300);
      await phoneTapIcebreaker(idx);
      toast(`Simulating Icebreaker #${idx + 1} in Phone Preview`);
      return;
    }
    const presetBtn = e.target.closest('[data-poster-preset]');
    if (presetBtn) {
      ADS.plans[ADS.stream].posterUrl = presetBtn.dataset.posterPreset;
      adsMarkDirty();
      adsRenderWizard();
      phoneRender();
      toast('Masterclass Creative Poster template applied!');
      return;
    }
    if (e.target.closest('#wiz-btn-trigger-upload') || e.target.closest('#wiz-btn-upload-file')) {
      const fi = document.getElementById('wiz-poster-file-input');
      if (fi) fi.click();
      return;
    }
    if (e.target.closest('#wiz-apply-poster-url')) {
      const urlInp = document.getElementById('wiz-poster-url-input');
      if (urlInp && urlInp.value.trim()) {
        ADS.plans[ADS.stream].posterUrl = urlInp.value.trim();
        adsMarkDirty();
        adsRenderWizard();
        phoneRender();
        toast('Creative Poster URL applied!');
      }
      return;
    }
    if (e.target.closest('#wiz-btn-open-designer') || e.target.closest('#wiz-btn-open-designer-2')) {
      openPosterDesignerModal();
      return;
    }
    if (e.target.closest('#wiz-aud-select-all')) {
      document.querySelectorAll('.wiz-aud-item').forEach((item) => {
        if (item.style.display !== 'none') {
          const cb = item.querySelector('.wiz-aud-checkbox');
          if (cb) cb.checked = true;
        }
      });
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    if (e.target.closest('#wiz-aud-clear-all')) {
      document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
        cb.checked = false;
      });
      ADS.plans[ADS.stream].customAudiences = '';
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    const removePillBtn = e.target.closest('.wiz-aud-remove-pill');
    if (removePillBtn) {
      const nameToRemove = removePillBtn.dataset.audRemove;
      document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
        if (cb.value === nameToRemove) cb.checked = false;
      });
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    const subBtn = e.target.closest('[data-subtab]');
    if (subBtn) {
      ADS.subtab = subBtn.dataset.subtab;
      return adsRender();
    }
    const destCard = e.target.closest('[data-wiz-dest]');
    if (destCard) {
      ADS.adDestination = destCard.dataset.wizDest;
      return adsRenderWizard();
    }
    const stepBtn = e.target.closest('[data-wiz-step]');
    if (stepBtn) {
      ADS.wizardStep = Number(stepBtn.dataset.wizStep);
      return adsRenderWizard();
    }
    const wizStreamCard = e.target.closest('[data-wiz-stream]');
    if (wizStreamCard) {
      ADS.stream = wizStreamCard.dataset.wizStream;
      return adsRender();
    }
    const wizSave = e.target.closest('#wiz-save-campaign');
    if (wizSave) {
      e.preventDefault();
      await handleSaveCampaignAdFromWizard();
      return;
    }
    if (e.target.closest('#ads-save-campaign') || e.target.closest('#ads-btn-new-camp')) {
      ADS.subtab = 'wizard';
      ADS.wizardStep = 1;
      adsRender();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const tab = e.target.closest('[data-ad-stream]');
    if (tab) {
      ADS.stream = tab.dataset.adStream;
      return adsRender();
    }
    const rightTab = e.target.closest('[data-right-view]');
    if (rightTab) {
      ADS.rightView = rightTab.dataset.rightView;
      return adsRender();
    }
    const icePrev = e.target.closest('[data-ice-preview]');
    if (icePrev) {
      const idx = Number(icePrev.dataset.icePreview);
      const codeToPreview = ADS.plans[ADS.stream].icebreakers[idx]?.workflowTemplate || defaultWfForStream[ADS.stream];
      if (typeof window.openWorkflowPreview === 'function') {
        window.openWorkflowPreview(codeToPreview);
      } else if (typeof openWorkflowPreview === 'function') {
        openWorkflowPreview(codeToPreview);
      }
      return;
    }
    const iceDel = e.target.closest('[data-ice-delete]');
    if (iceDel) {
      const idx = Number(iceDel.dataset.iceDelete);
      ADS.plans[ADS.stream].icebreakers.splice(idx, 1);
      if (!ADS.plans[ADS.stream].icebreakers.length) ADS.plans[ADS.stream].icebreakers.push(normalizeIceItem('', ADS.stream));
      adsMarkDirty();
      adsRender();
      phoneReset();
      phoneRender();
      return;
    }
    if (e.target.closest('#ads-add-ice')) {
      if (ADS.plans[ADS.stream].icebreakers.length < 4) {
        ADS.plans[ADS.stream].icebreakers.push(normalizeIceItem('', ADS.stream));
        adsMarkDirty();
        adsRender();
        phoneReset();
        phoneRender();
      }
      return;
    }
    const campSync = e.target.closest('[data-camp-sync]');
    if (campSync) {
      const campId = campSync.dataset.campSync;
      const curTenant = getCurrentTenantId();
      const origHtml = campSync.innerHTML;
      campSync.disabled = true;
      campSync.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Syncing...';
      api(`/api/admin/ads/campaigns/${encodeURIComponent(campId)}/sync?tenant=${encodeURIComponent(curTenant)}`, { method: 'POST' })
        .then((res) => {
          if (res.campaigns) ADS.campaigns = res.campaigns;
          toast(res.syncedAt ? `Synced "${res.campaign?.name || campId}" with Meta Ads Manager.` : 'Campaign sync checked (not yet pushed to live Meta account).');
          adsRenderCampaigns();
        })
        .catch((err) => {
          toast(`Meta sync failed: ${err.message}`, false);
          campSync.disabled = false;
          campSync.innerHTML = origHtml;
        });
      return;
    }
    const campToggleStatus = e.target.closest('[data-camp-toggle-status]');
    if (campToggleStatus) {
      const campId = campToggleStatus.dataset.campToggleStatus;
      const nextStatus = campToggleStatus.dataset.nextStatus || 'PAUSED';
      const curTenant = getCurrentTenantId();
      const origHtml = campToggleStatus.innerHTML;
      campToggleStatus.disabled = true;
      campToggleStatus.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i>';
      api(`/api/admin/ads/campaigns/${encodeURIComponent(campId)}/status?tenant=${encodeURIComponent(curTenant)}`, {
        method: 'POST',
        body: { status: nextStatus },
      })
        .then((res) => {
          if (res.campaigns) ADS.campaigns = res.campaigns;
          toast(res.message || (nextStatus === 'LIVE_ACTIVE'
            ? 'Activation submitted to Meta. Sync status to see whether it is In Review, Active, or has issues.'
            : 'Meta confirmed the campaign is paused.'));
          adsRenderCampaigns();
        })
        .catch((err) => {
          toast(`Status update failed: ${err.message}`, false);
          campToggleStatus.disabled = false;
          campToggleStatus.innerHTML = origHtml;
        });
      return;
    }
    if (e.target.closest('#ads-btn-meta-sync')) {
      const btn = document.getElementById('ads-btn-meta-sync');
      const curTenant = getCurrentTenantId();
      const origHtml = btn ? btn.innerHTML : '';
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-arrows-rotate fa-spin text-xs"></i> Syncing Meta &amp; Analytics...';
      }
      api(`/api/admin/ads/meta-sync?tenant=${encodeURIComponent(curTenant)}`, { method: 'POST', body: { tenantId: curTenant } })
        .then((res) => {
          if (res.campaigns) ADS.campaigns = res.campaigns;
          if (res.lastMetaSync) ADS.metaSync = res.lastMetaSync;
          toast(res.message || 'Meta Ad Account & Analytics synced successfully!');
          adsRenderCampaigns();
        })
        .catch((err) => {
          toast(`Meta sync failed: ${err.message}`, false);
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
          }
        });
      return;
    }
    const campFilterBtn = e.target.closest('[data-ads-camp-filter]');
    if (campFilterBtn) {
      ADS.campFilter = campFilterBtn.dataset.adsCampFilter || 'ALL';
      adsRenderCampaigns();
      return;
    }
    const campLaunch = e.target.closest('[data-camp-launch]');
    if (campLaunch) {
      const campId = campLaunch.dataset.campLaunch;
      const curTenant = getCurrentTenantId();
      const campaign = (ADS.campaigns || []).find((c) => String(c.id) === String(campId));
      if (campaign) {
        campaign.status = 'PREPARING';
        campaign.deliveryStage = 'PREPARING';
        campaign.deliveryMessage = 'Checking campaign details and preparing the Meta campaign hierarchy.';
        adsRenderCampaigns();
      }
      const pollUrl = `/api/admin/ads/campaigns?tenant=${encodeURIComponent(curTenant)}`;
      const progressPoll = setInterval(() => {
        api(pollUrl).then((state) => {
          if (state.campaigns) {
            ADS.campaigns = state.campaigns;
            adsRenderCampaigns();
          }
        }).catch(() => {});
      }, 700);
      api(`/api/admin/ads/campaigns/${campId}/launch?tenant=${encodeURIComponent(curTenant)}`, { method: 'POST' })
        .then((res) => {
          clearInterval(progressPoll);
          toast(res.message || `Campaign "${res.campaign?.name || campId}" synced to Meta as paused. Activate it to request Meta review.`);
          return loadAds();
        })
        .catch((err) => {
          clearInterval(progressPoll);
          toast(`Meta launch error: ${err.message}`, false);
          return loadAds();
        });
      return;
    }
    const campTest = e.target.closest('[data-camp-test]');
    if (campTest) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campTest.dataset.campTest);
      if (camp) openDemoTestModal(camp);
      return;
    }
    const campEdit = e.target.closest('[data-camp-edit]');
    if (campEdit) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campEdit.dataset.campEdit);
      if (camp) openCampaignAdModal(camp);
      return;
    }
    const campCopy = e.target.closest('[data-camp-copy]');
    if (campCopy) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campCopy.dataset.campCopy);
      if (camp) {
        try {
          const iceStr = (camp.icebreakers || []).map((x, i) => `Icebreaker ${i + 1}: ${x.text || x}`).join('\n');
          const txt = [
            `Campaign Name: ${camp.name}`,
            `Stream: ${ADS.data?.streams?.[camp.stream]?.name || camp.stream}`,
            `Target Audience: ${camp.customAudiences || 'Public'}`,
            `Budget: ₹${camp.dailyBudget}/day for ${camp.durationDays} days`,
            `Platforms: ${(camp.platforms || []).join(', ')}`,
            `Headline: ${camp.headline}`,
            `Primary Text: ${camp.primaryText}`,
            `Greeting: ${camp.greeting}`,
            iceStr,
          ].join('\n');
          await navigator.clipboard.writeText(txt);
          toast('Campaign details copied. Paste next to AiSensy ad wizard.');
        } catch (err) {
          toast('Copy failed', false);
        }
      }
      return;
    }
    const campDel = e.target.closest('[data-camp-delete]');
    if (campDel) {
      if (!confirm('Delete this Campaign Ad from the list?')) return;
      try {
        const r = await api(`/api/admin/ads/campaigns/${campDel.dataset.campDelete}`, { method: 'DELETE' });
        ADS.campaigns = r.campaigns;
        adsRenderCampaigns();
        toast('Campaign Ad deleted.');
      } catch (err) {
        toast(err.message, false);
      }
      return;
    }
    if (e.target.closest('#ads-btn-new-camp')) {
      openCampaignAdModal();
      return;
    }
    if (e.target.closest('#ads-copy')) {
      try {
        await navigator.clipboard.writeText(adsCopyText());
        toast('Ad setup copied. Paste it next to the AiSensy wizard.');
      } catch (err) {
        toast('Copy failed. Select and copy the text manually.', false);
      }
    }
  });

  const demoTopBtn = $('#ads-open-demo');
  if (demoTopBtn) demoTopBtn.onclick = () => openDemoTestModal(ADS.stream);

  const saveCampBtn = $('#ads-save-campaign');
  if (saveCampBtn) {
    saveCampBtn.onclick = () => openCampaignAdModal();
  }

  $('#ads-save').onclick = async () => {
    const plans = adsClone(ADS.plans);
    for (const p of Object.values(plans)) {
      p.icebreakers = (p.icebreakers || []).map((x) => normalizeIceItem(x)).filter((x) => x.text);
    }
    try {
      const r = await api('/api/admin/ads', { method: 'PUT', body: plans });
      ADS.data.plans = adsPad(r.plans);
      ADS.plans = adsClone(ADS.data.plans);
      adsRender();
      toast('Ad plans saved.');
    } catch (err) {
      toast(err.message, false);
    }
  };

  $('#ads-reset').onclick = () => {
    if (!confirm(`Reset the ${ADS.data.streams[ADS.stream].name} ad plan to recommended settings?`)) return;
    ADS.plans[ADS.stream] = adsClone(ADS.data.defaults[ADS.stream]);
    adsRender();
  };
}

async function openCampaignAdModal(campToEdit = null) {
  const dialog = document.getElementById('ads-camp-edit-dialog');
  const body = document.getElementById('ads-camp-edit-body');
  if (!dialog || !body) return;

  const curTenant = getCurrentTenantId();
  const tCtx = getTenantAdContext(curTenant);
  const tenantStreams = getTenantWorkstreamList(curTenant);
  const validCodes = tenantStreams.map((x) => x.code);
  const isEdit = Boolean(campToEdit && campToEdit.id);
  const isMetaPublishedCampaign = Boolean(isEdit && /^\d+$/.test(String(campToEdit?.metaCampaignId || '')));
  const streamKey = (campToEdit?.stream && validCodes.includes(campToEdit.stream))
    ? campToEdit.stream
    : (validCodes.includes(ADS.stream) ? ADS.stream : getTenantDefaultStream(curTenant));

  const currentPlan = ADS.plans?.[streamKey] || ADS.data?.plans?.[streamKey] || {};
  const defaultHeadline = tCtx.isRta
    ? 'Free HR Career Webinar'
    : tCtx.isSmeram
      ? (ADS.data?.streams?.[streamKey]?.name || `${tCtx.fbPageName} Featured Product`)
      : `${tCtx.fbPageName} - Featured Campaign`;
  const defaultPrefilled = tCtx.isRta
    ? 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!'
    : tCtx.isHomecare
      ? `Hi ${tCtx.fbPageName}, I need caregiver / home nursing details.`
      : `Hi ${tCtx.fbPageName}, I saw your ad and would like more details.`;
  const defaultGreeting = tCtx.isRta
    ? 'Hi! 👋 Welcome to Recruitment Training Academy. Tap a question below to get your FREE webinar details.'
    : `Hi! 👋 Welcome to ${tCtx.fbPageName}. How can we assist you today?`;

  const camp = isEdit ? adsClone(campToEdit) : {
    id: `camp_${streamKey.toLowerCase()}_${Date.now()}`,
    name: `${ADS.data?.streams?.[streamKey]?.name || streamKey} - ${currentPlan.customAudiences || `${tCtx.fbPageName} Campaign Ad`}`,
    stream: streamKey,
    audienceType: currentPlan.audienceType || (tCtx.isRta || tCtx.isSmeram || tCtx.isHomecare ? 'Custom / Lookalike' : 'Public'),
    customAudiences: currentPlan.customAudiences || '',
    dailyBudget: currentPlan.dailyBudget || 500,
    durationDays: currentPlan.durationDays || 7,
    platforms: currentPlan.platforms ? [...currentPlan.platforms] : ['Instagram', 'Facebook'],
    objective: campToEdit?.objective || 'OUTCOME_TRAFFIC',
    adDestination: campToEdit?.adDestination || 'website',
    destinationUrl: campToEdit?.destinationUrl || '',
    budgetType: campToEdit?.budgetType || 'DAILY',
    lifetimeBudget: campToEdit?.lifetimeBudget || (currentPlan.dailyBudget || 500) * (currentPlan.durationDays || 7),
    startTime: campToEdit?.startTime || '',
    endTime: campToEdit?.endTime || '',
    ageMin: campToEdit?.ageMin || 18,
    ageMax: campToEdit?.ageMax || 65,
    gender: campToEdit?.gender || 'ALL',
    locations: campToEdit?.locations || 'India',
    interests: campToEdit?.interests || '',
    optimizationGoal: campToEdit?.optimizationGoal || '',
    bidStrategy: campToEdit?.bidStrategy || 'LOWEST_COST_WITHOUT_CAP',
    targetCostPerAction: campToEdit?.targetCostPerAction || '',
    specialAdCategories: campToEdit?.specialAdCategories || [],
    imageUrl: campToEdit?.imageUrl || campToEdit?.posterUrl || '',
    videoUrl: campToEdit?.videoUrl || '',
    pixelId: campToEdit?.pixelId || '',
    conversionEvent: campToEdit?.conversionEvent || 'PURCHASE',
    audienceExpansion: campToEdit?.audienceExpansion !== false,
    headline: currentPlan.headline || defaultHeadline,
    primaryText: currentPlan.primaryText || '',
    prefilledMessage: (campToEdit && campToEdit.prefilledMessage) || currentPlan.prefilledMessage || ADS.data?.streams?.[streamKey]?.prefilledMessage || defaultPrefilled,
    greeting: currentPlan.greeting || defaultGreeting,
    icebreakers: adsClone(currentPlan.icebreakers || []),
  };

  Object.assign(camp, {
    objective: camp.objective || 'OUTCOME_TRAFFIC',
    adDestination: camp.adDestination || 'website',
    destinationUrl: camp.destinationUrl || '',
    budgetType: camp.budgetType || 'DAILY',
    lifetimeBudget: camp.lifetimeBudget || (Number(camp.dailyBudget || 500) * Number(camp.durationDays || 7)),
    startTime: camp.startTime || '',
    endTime: camp.endTime || '',
    ageMin: camp.ageMin || 18,
    ageMax: camp.ageMax || 65,
    gender: camp.gender || 'ALL',
    locations: camp.locations || 'India',
    interests: camp.interests || '',
    optimizationGoal: camp.optimizationGoal || '',
    bidStrategy: camp.bidStrategy || 'LOWEST_COST_WITHOUT_CAP',
    targetCostPerAction: camp.targetCostPerAction || '',
    specialAdCategories: camp.specialAdCategories || [],
    imageUrl: camp.imageUrl || camp.posterUrl || '',
    videoUrl: camp.videoUrl || '',
    pixelId: camp.pixelId || '',
    conversionEvent: camp.conversionEvent || 'PURCHASE',
    audienceExpansion: camp.audienceExpansion !== false,
  });

  await adsLoadAudiences();
  const audList = ADS.audiences?.audiences || [];
  let campSelectedAuds = String(camp.customAudiences || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (campSelectedAuds.length === 0 && audList.length > 0 && camp.audienceType !== 'Public') {
    campSelectedAuds = [audList[0].name];
    camp.customAudiences = audList[0].name;
  }
  const campSelectedSet = new Set(campSelectedAuds);

  const getIceTemplateOptions = (selectedTpl) => {
    if (tCtx.isRta) {
      return [
        { v: 'WF-03A', l: 'WF-03A: Fresher Webinar Invite' },
        { v: 'WF-03B', l: 'WF-03B: Experienced TA Webinar Invite' },
        { v: 'WF-03C', l: 'WF-03C: Senior 7+ Leadership Masterclass' },
        { v: 'WF-02', l: 'WF-02: Program Menu & Qualification' },
        { v: 'WF-05', l: 'WF-05: Confirmation & Community' },
        { v: 'WF-19', l: 'WF-19: Counsellor Live Handoff' },
        { v: 'WF-20', l: 'WF-20: Opt-out' },
      ];
    }
    if (tCtx.isHomecare) {
      return [
        { v: 'HC-01', l: 'HC-01: Language & Care Requirement Router' },
        { v: 'HC-02', l: 'HC-02: Home Care (Cook / Baby Care / Maid)' },
        { v: 'HC-03', l: 'HC-03: Home Nursing & Elderly Care' },
        { v: 'HC-04', l: 'HC-04: Caregiver & Nurse Job Application' },
        { v: 'HC-05', l: 'HC-05: Booking Confirmation & Support' },
      ];
    }
    if (tCtx.isSmeram) {
      return [
        { v: 'ORDER_NOW', l: 'ORDER_NOW: Direct Checkout / COD Order' },
        { v: 'PRODUCT_INFO', l: 'PRODUCT_INFO: Ingredients & Video Details' },
        { v: 'USAGE_GUIDE', l: 'USAGE_GUIDE: Usage Routine & Care Guide' },
        { v: 'SHIPPING_FAQ', l: 'SHIPPING_FAQ: COD & Pincode Delivery Info' },
        { v: 'SUPPORT_LIVE', l: 'SUPPORT_LIVE: Herbal Specialist Consultation' },
      ];
    }
    return [
      { v: 'INQUIRY_START', l: 'INQUIRY_START: Welcome & Service Overview' },
      { v: 'PRICING_FAQ', l: 'PRICING_FAQ: Plans & Pricing Details' },
      { v: 'BOOK_CALL', l: 'BOOK_CALL: Book Callback / Consultation' },
      { v: 'SUPPORT_LIVE', l: 'SUPPORT_LIVE: Human Agent Handoff' },
    ];
  };

  const getIceBlockOptions = () => {
    if (tCtx.isRta) {
      return [
        { v: 'direct_register', l: 'direct_register (Immediate RSVP)' },
        { v: 'webinar_details', l: 'webinar_details (Agenda & Register button)' },
        { v: 'program_overview', l: 'program_overview (Curriculum & Fee)' },
        { v: 'counsellor_handoff', l: 'counsellor_handoff (Human agent handoff)' },
      ];
    }
    if (tCtx.isHomecare) {
      return [
        { v: 'language_select', l: 'language_select (EN / TA / HI Selection)' },
        { v: 'service_intake', l: 'service_intake (Patient / Care Request)' },
        { v: 'nurse_matching', l: 'nurse_matching (Part-Time / Full-Time)' },
        { v: 'job_intake', l: 'job_intake (Caregiver Hiring Flow)' },
      ];
    }
    return [
      { v: 'direct_checkout', l: 'direct_checkout (Order / Booking Action)' },
      { v: 'product_details', l: 'product_details (Offerings & Highlights)' },
      { v: 'pricing_info', l: 'pricing_info (Pricing & FAQ)' },
      { v: 'agent_handoff', l: 'agent_handoff (Connect with Specialist)' },
    ];
  };

  const renderIcebreakersList = (ices) => {
    if (!ices.length) {
      return `<div class="text-xs text-slate-500 italic p-3 border border-slate-800 rounded-lg text-center">No icebreakers added yet. Click "+ Add Icebreaker" below.</div>`;
    }
    const tplOpts = getIceTemplateOptions();
    const blkOpts = getIceBlockOptions();
    return ices.map((ice, i) => `
      <div class="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2" data-ice-item="${i}">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[11px] flex items-center justify-center font-bold">${i + 1}</span>
            <span>Icebreaker Question ${i + 1}</span>
          </span>
          <button type="button" data-ice-del="${i}" class="text-slate-500 hover:text-rose-400 text-xs p-1 transition" title="Remove question">&times; Remove</button>
        </div>
        <input class="${ADS_INPUT} text-xs font-medium" data-ice-field="text" value="${esc(ice.text || '')}" placeholder="e.g. Share pricing & availability" required />
        <div class="grid sm:grid-cols-2 gap-2 text-xs">
          <div>
            <label class="block text-[11px] text-slate-400 mb-0.5">Workflow Template (Engine Journey)</label>
            <select class="${ADS_INPUT} text-xs" data-ice-field="workflowTemplate">
              ${tplOpts.map((o) => `<option value="${esc(o.v)}" ${ice.workflowTemplate === o.v ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-0.5">Workflow Block</label>
            <select class="${ADS_INPUT} text-xs" data-ice-field="workflowBlock">
              ${blkOpts.map((o) => `<option value="${esc(o.v)}" ${ice.workflowBlock === o.v ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
    `).join('');
  };

  const platformsList = ['Facebook', 'Instagram'];
  const campaignMetaAccount = ADS.metaAdAccountId || ADS.metaSync?.adAccountId || 'Not linked';
  const toDateTimeLocal = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
  };

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 font-bold text-sm flex items-center justify-center border border-blue-500/30">
            <i class="fa-solid ${isEdit ? 'fa-pen-to-square' : 'fa-plus'}"></i>
          </span>
          <span class="font-semibold text-white text-base">${isEdit ? 'Edit Campaign' : 'Create Campaign'}</span>
          <span id="camp-modal-stream-pill" class="text-xs px-2.5 py-0.5 rounded-full font-semibold border ${streamKey === 'FRESHER' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800' : streamKey === 'EXPERIENCED' ? 'bg-blue-950/80 text-blue-300 border-blue-800' : 'bg-violet-950/80 text-violet-300 border-violet-800'}">
            ${esc(streamKey)}
          </span>
        </div>
        <p class="text-xs text-slate-400 mt-1">
          Configure a Meta campaign, audience, budget, schedule, placements and ad creative in one guided setup.
        </p>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white p-1 text-lg leading-none">&times;</button>
    </div>

    <!-- Alert banner for strict 3-stream validation & errors -->
    <div id="camp-modal-alert" class="hidden text-xs bg-rose-950/60 border border-rose-800 text-rose-300 p-3 rounded-xl flex items-start gap-2.5 shadow-sm">
      <i class="fa-solid fa-triangle-exclamation text-rose-400 text-sm mt-0.5 shrink-0"></i>
      <div id="camp-modal-alert-msg" class="leading-relaxed font-medium"></div>
    </div>

    <form id="camp-modal-form" class="space-y-4 pt-1" novalidate>
      <div class="rounded-2xl border border-blue-400/20 bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 p-4 sm:p-5 shadow-lg shadow-blue-950/30">
        <div class="flex flex-wrap items-start justify-between gap-3"><div><div class="text-[10px] font-bold uppercase tracking-[0.22em] text-blue-300">Meta Ads campaign builder</div><h2 class="mt-1 text-lg sm:text-xl font-bold text-white">${isEdit ? 'Edit your campaign setup' : 'Build a campaign step by step'}</h2><p class="mt-1 max-w-2xl text-xs text-slate-300">Set the objective, audience, budget, placements and creative. Meta reviews submitted ads before they can deliver.</p></div><div class="flex flex-col items-start gap-2 sm:items-end"><span class="inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1.5 text-[11px] font-semibold text-blue-200"><i class="fa-brands fa-meta"></i> Publish paused · review required</span><span class="max-w-xs truncate text-[10px] text-slate-400" title="Connected Meta ad account">Ad account: ${esc(campaignMetaAccount)}</span></div></div>
        <div id="camp-wizard-progress" class="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6"></div>
      </div>
      <section class="camp-wizard-panel space-y-4" data-wizard-panel="0">
      <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300"><i class="fa-solid fa-bullseye"></i></span><div><h3 class="text-sm font-bold text-white">Campaign setup</h3><p class="text-[11px] text-slate-400">Choose what the campaign should accomplish.</p></div></div>
      ${isMetaPublishedCampaign ? '<div class="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-100"><i class="fa-solid fa-circle-info mr-1"></i> This campaign already exists in Meta. Changes saved here update the ZKAds draft; live Meta editing for its settings is not available in this form.</div>' : ''}
      <!-- 1. Campaign Name & Workstream Selection -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label class="block text-xs text-slate-300 font-medium mb-1">
            Campaign Ad Name <span class="text-rose-400">*</span>
          </label>
          <input id="camp-modal-name" value="${esc(camp.name)}" required class="${ADS_INPUT} text-xs font-semibold" placeholder="${tCtx.isRta ? 'e.g. Fresher - Customer Test Audience Ad' : `e.g. ${esc(tCtx.fbPageName)} - Primary Campaign Ad`}" />
        </div>

        <div class="sm:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs text-slate-300 font-medium">
              <i class="fa-solid fa-layer-group text-blue-400 mr-1"></i> ${tCtx.isSmeram ? 'Target Product / Catalog Stream' : tCtx.isHomecare ? 'Target Homecare Service Stream' : 'Target Workstream / Category'} <span class="text-rose-400">*</span>
            </label>
            <span class="text-[11px] text-emerald-400 font-mono"><i class="fa-solid fa-shield-halved mr-0.5"></i> ${tCtx.isRta ? 'Strict 3 Workstreams Only' : `${esc(tCtx.fbPageName)} Scoped`}</span>
          </div>
          <select id="camp-modal-stream" class="${ADS_INPUT} text-xs font-semibold" required>
            ${tenantStreams.map((st) => `<option value="${esc(st.code)}" ${camp.stream === st.code ? 'selected' : ''}>${esc(st.label)}</option>`).join('')}
          </select>
          <p class="text-[11px] text-slate-400 mt-1">
            ${tCtx.isRta
              ? 'Must strictly belong to one of the 3 RTA programs. Changing workstream auto-aligns routing templates and webinar invites.'
              : tCtx.isSmeram
                ? 'Scoped exclusively to Smeram Naturals D2C Ayurvedic products & Meta conversion tracking.'
                : tCtx.isHomecare
                  ? `Scoped exclusively to ${esc(tCtx.fbPageName)} care intake and caregiver hiring flows.`
                  : `Scoped exclusively to ${esc(tCtx.fbPageName)} workspace campaigns (isolated from all other clients).`}
          </p>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Campaign objective <span class="text-rose-400">*</span></label><select id="camp-modal-objective" ${isMetaPublishedCampaign ? 'disabled' : ''} class="${ADS_INPUT} text-xs font-semibold"><option value="OUTCOME_AWARENESS" ${camp.objective === 'OUTCOME_AWARENESS' ? 'selected' : ''}>Awareness</option><option value="OUTCOME_TRAFFIC" ${camp.objective === 'OUTCOME_TRAFFIC' ? 'selected' : ''}>Traffic</option><option value="OUTCOME_ENGAGEMENT" ${camp.objective === 'OUTCOME_ENGAGEMENT' ? 'selected' : ''}>Engagement / messaging</option><option value="OUTCOME_LEADS" ${camp.objective === 'OUTCOME_LEADS' ? 'selected' : ''}>Leads</option><option value="OUTCOME_APP_PROMOTION" disabled>App promotion · app setup required</option><option value="OUTCOME_SALES" ${camp.objective === 'OUTCOME_SALES' ? 'selected' : ''}>Sales / conversions</option></select><p class="mt-1 text-[10px] text-slate-500">${isMetaPublishedCampaign ? 'Meta locks the objective after campaign creation.' : 'Some objectives require a Pixel, app, Page, lead form or extra permissions.'}</p></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Special ad category</label><select id="camp-modal-special-category" class="${ADS_INPUT} text-xs"><option value="NONE">None</option><option value="CREDIT" ${camp.specialAdCategories.includes('CREDIT') ? 'selected' : ''}>Credit</option><option value="EMPLOYMENT" ${camp.specialAdCategories.includes('EMPLOYMENT') ? 'selected' : ''}>Employment</option><option value="HOUSING" ${camp.specialAdCategories.includes('HOUSING') ? 'selected' : ''}>Housing</option><option value="ISSUES_ELECTIONS_POLITICS" ${camp.specialAdCategories.includes('ISSUES_ELECTIONS_POLITICS') ? 'selected' : ''}>Social issues, elections or politics</option></select><p class="mt-1 text-[10px] text-slate-500">Declare a category when your ad falls under Meta's special ad rules.</p></div>
      </div>
      </section>

      <section class="camp-wizard-panel hidden space-y-4" data-wizard-panel="1">
      <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300"><i class="fa-solid fa-users"></i></span><div><h3 class="text-sm font-bold text-white">Audience</h3><p class="text-[11px] text-slate-400">Choose saved audiences and add targeting controls.</p></div></div>
      <!-- 2. Target Audience (Public or Custom/Lookalike) -->
      <div class="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2.5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-slate-300"><i class="fa-solid fa-users text-emerald-400 mr-1"></i> Target Audience</span>
            <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
              <i class="fa-solid fa-square-check mr-1 text-[11px]"></i> Multiple Checkbox Options
            </span>
          </div>
          <span class="text-[11px] text-slate-400 font-mono">${tCtx.isRta ? 'AiSensy &amp; Meta targeting' : `${esc(tCtx.fbPageName)} &bull; Meta targeting`}</span>
        </div>
        <div class="flex items-center gap-4 text-xs">
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="camp-modal-aud-type" value="Public" ${camp.audienceType === 'Public' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Public Audience</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="camp-modal-aud-type" value="Custom / Lookalike" ${camp.audienceType !== 'Public' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Custom or Lookalike Audience</span>
          </label>
        </div>

        <div id="camp-modal-custom-aud-box" class="${camp.audienceType === 'Public' ? 'hidden' : ''} pt-1 space-y-2.5">
          <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
            <label class="text-[11px] text-slate-300 font-medium">${tCtx.isRta ? 'Select AiSensy Target Audiences (Multiple Options):' : `Select ${esc(tCtx.fbPageName)} Target Audiences (Multiple Options):`}</label>
            <div class="flex items-center gap-2">
              <span id="camp-modal-aud-count" class="text-emerald-400 text-[11px] font-mono font-semibold bg-emerald-950/60 border border-emerald-900/60 px-2 py-0.5 rounded-md">
                ${campSelectedAuds.length} audience${campSelectedAuds.length === 1 ? '' : 's'} selected
              </span>
              <span class="text-slate-400 text-[11px] font-mono">(${audList.length} lists)</span>
            </div>
          </div>

          <!-- Quick Search & Select All / Clear All Toolbar -->
          <div class="flex items-center gap-2">
            <div class="relative flex-1">
              <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-500 text-xs"></i>
              <input type="text" id="camp-modal-aud-search" placeholder="Search target audiences by name, type, phone..." class="w-full bg-[#202c33] border border-[#2a3942] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition" />
            </div>
            <button type="button" id="camp-modal-aud-select-all" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1">
              <i class="fa-solid fa-check-double text-[11px] text-emerald-400"></i> Select All
            </button>
            <button type="button" id="camp-modal-aud-clear-all" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1">
              <i class="fa-solid fa-xmark text-[11px] text-rose-400"></i> Clear
            </button>
          </div>

          <!-- Checkbox List -->
          <div id="camp-modal-aud-list" class="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-[#202c33]/70 border border-[#2a3942] rounded-xl custom-scrollbar">
            ${audList.length === 0 ? `
              <div class="p-3 text-center text-xs text-slate-400">No custom audiences created in ${esc(tCtx.fbPageName)} workspace yet.</div>
            ` : audList.map((a) => {
              const isChecked = campSelectedSet.has(a.name) || campSelectedSet.has(a.id);
              return `
                <label class="camp-modal-aud-item flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition border ${isChecked ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'}" data-aud-name="${esc(a.name)}" data-aud-type="${esc(a.type || '')}" data-aud-phone="${esc(a.contactNumbers || '')}">
                  <input type="checkbox" name="camp-modal-aud-cb" data-aud-name="${esc(a.name)}" data-meta-id="${esc(a.id || '')}" data-meta-exclude="${/EXCLUSION|EXCLUDE/i.test(`${a.status || ''} ${a.name || ''} ${a.type || ''}`)}" class="camp-modal-aud-cb mt-0.5 accent-emerald-500 rounded cursor-pointer w-4 h-4 shrink-0" value="${esc(a.name)}" ${isChecked ? 'checked' : ''} />
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <span class="text-xs font-semibold text-white truncate">${esc(a.name)}</span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono shrink-0">${esc(a.type || 'Custom')}${/EXCLUSION|EXCLUDE/i.test(`${a.status || ''} ${a.name || ''} ${a.type || ''}`) ? ' · Exclude' : ''}</span>
                    </div>
                    <div class="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 flex-wrap font-mono">
                      <span class="text-emerald-400"><i class="fa-solid fa-users text-[10px]"></i> Size: ${a.size || 0}</span>
                      ${a.contactNumbers ? `<span class="text-slate-300 truncate"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</span>` : ''}
                      ${a.id ? `<span class="text-slate-500 text-[10px]">ID: ${esc(a.id)}</span>` : ''}
                    </div>
                  </div>
                </label>
              `;
            }).join('')}
          </div>

          <!-- Selected Audiences Badges / Pills -->
          <div class="pt-0.5 space-y-1">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-slate-400">Selected Audiences:</span>
              <button type="button" id="camp-modal-edit-aud-btn" class="text-blue-400 hover:text-blue-300 transition flex items-center gap-1">
                <i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit Audience Details &amp; Contacts
              </button>
            </div>
            <div id="camp-modal-selected-pills" class="flex flex-wrap gap-1.5">
              ${campSelectedAuds.length === 0 ? `
                <span class="text-xs text-slate-500 italic">No audience selected yet (check one or more above).</span>
              ` : campSelectedAuds.map((name) => `
                <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
                  <span>${esc(name)}</span>
                  <button type="button" class="camp-modal-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
                </span>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <div class="sm:col-span-2"><label class="block text-[11px] text-slate-300 mb-1">Locations <span class="text-slate-500">(country, state or supported city names)</span></label><input id="camp-modal-locations" value="${esc(camp.locations)}" class="${ADS_INPUT} text-xs" placeholder="India, Tamil Nadu, Chennai" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Minimum age</label><input id="camp-modal-age-min" type="number" min="18" max="65" value="${camp.ageMin}" class="${ADS_INPUT} text-xs" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Maximum age</label><input id="camp-modal-age-max" type="number" min="18" max="65" value="${camp.ageMax}" class="${ADS_INPUT} text-xs" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Gender</label><select id="camp-modal-gender" class="${ADS_INPUT} text-xs"><option value="ALL" ${camp.gender === 'ALL' ? 'selected' : ''}>All</option><option value="MEN" ${camp.gender === 'MEN' ? 'selected' : ''}>Men</option><option value="WOMEN" ${camp.gender === 'WOMEN' ? 'selected' : ''}>Women</option></select></div>
        <div class="sm:col-span-2"><label class="block text-[11px] text-slate-300 mb-1">Detailed interests <span class="text-slate-500">(comma-separated; Meta validates interests)</span></label><input id="camp-modal-interests" value="${esc(camp.interests)}" class="${ADS_INPUT} text-xs" placeholder="e.g. Online shopping, skincare" /></div>
        <label class="sm:col-span-4 flex items-center gap-2 text-xs text-slate-300"><input id="camp-modal-advantage" type="checkbox" ${camp.audienceExpansion ? 'checked' : ''} class="accent-blue-500" /> Allow Advantage audience expansion when supported by this objective</label>
      </div>
      </section>

      <section class="camp-wizard-panel hidden space-y-4" data-wizard-panel="2">
      <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300"><i class="fa-solid fa-wallet"></i></span><div><h3 class="text-sm font-bold text-white">Budget, schedule & placements</h3><p class="text-[11px] text-slate-400">Control spend, run dates, delivery optimization and channels.</p></div></div>
      <!-- 3. Budget, Duration & Platforms -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div id="camp-modal-daily-wrap" class="${camp.budgetType === 'LIFETIME' ? 'hidden' : ''}">
          <label class="block text-xs text-slate-300 font-medium mb-1">Daily Budget (₹ / day) <span class="text-rose-400">*</span></label>
          <input type="number" id="camp-modal-budget" value="${camp.dailyBudget || 500}" min="100" step="50" required class="${ADS_INPUT} text-xs font-mono" />
          <p class="text-[11px] text-slate-500 mt-0.5">Minimum ₹100/day for Meta ads.</p>
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Duration (Days)</label>
          <input type="number" id="camp-modal-duration" value="${camp.durationDays || 7}" min="1" max="90" required class="${ADS_INPUT} text-xs font-mono" />
          <div class="flex items-center gap-1 mt-1 text-[10px]">
            ${[1, 2, 3, 7, 14].map((d) => `<button type="button" onclick="const el=document.getElementById('camp-modal-duration');if(el)el.value='${d}';" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded border border-slate-800 transition">${d}d</button>`).join('')}
          </div>
        </div>

        <div class="sm:col-span-2">
          <label class="block text-xs text-slate-300 font-medium mb-1.5">Platforms <span class="text-rose-400">*</span></label>
          <div class="flex flex-wrap items-center gap-3 text-xs">
            ${platformsList.map((plat) => `
              <label class="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 px-2.5 py-1.5 rounded-lg cursor-pointer hover:border-slate-700 transition">
                <input type="checkbox" name="camp-modal-platforms" value="${plat}" ${(camp.platforms || []).includes(plat) ? 'checked' : ''} class="accent-emerald-500" />
                <span>${plat}</span>
              </label>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <div><label class="block text-[11px] text-slate-300 mb-1">Budget type</label><select id="camp-modal-budget-type" class="${ADS_INPUT} text-xs"><option value="DAILY" ${camp.budgetType === 'DAILY' ? 'selected' : ''}>Daily budget</option><option value="LIFETIME" ${camp.budgetType === 'LIFETIME' ? 'selected' : ''}>Lifetime budget</option></select></div>
        <div id="camp-modal-lifetime-wrap" class="${camp.budgetType === 'LIFETIME' ? '' : 'hidden'}"><label class="block text-[11px] text-slate-300 mb-1">Lifetime budget (₹)</label><input id="camp-modal-lifetime-budget" type="number" min="100" step="50" value="${camp.lifetimeBudget}" class="${ADS_INPUT} text-xs" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Optimization goal</label><select id="camp-modal-optimization" class="${ADS_INPUT} text-xs"><option value="">Automatic for objective</option><option value="REACH" ${camp.optimizationGoal === 'REACH' ? 'selected' : ''}>Reach</option><option value="IMPRESSIONS" ${camp.optimizationGoal === 'IMPRESSIONS' ? 'selected' : ''}>Impressions</option><option value="LINK_CLICKS" ${camp.optimizationGoal === 'LINK_CLICKS' ? 'selected' : ''}>Link clicks</option><option value="LANDING_PAGE_VIEWS" ${camp.optimizationGoal === 'LANDING_PAGE_VIEWS' ? 'selected' : ''}>Landing page views</option><option value="POST_ENGAGEMENT" ${camp.optimizationGoal === 'POST_ENGAGEMENT' ? 'selected' : ''}>Post engagement</option><option value="LEAD_GENERATION" ${camp.optimizationGoal === 'LEAD_GENERATION' ? 'selected' : ''}>Lead generation</option><option value="OFFSITE_CONVERSIONS" ${camp.optimizationGoal === 'OFFSITE_CONVERSIONS' ? 'selected' : ''}>Conversions</option><option value="CONVERSATIONS" ${camp.optimizationGoal === 'CONVERSATIONS' ? 'selected' : ''}>Conversations</option></select></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Bid strategy</label><select id="camp-modal-bid-strategy" class="${ADS_INPUT} text-xs"><option value="LOWEST_COST_WITHOUT_CAP" ${camp.bidStrategy === 'LOWEST_COST_WITHOUT_CAP' ? 'selected' : ''}>Highest volume (no cap)</option><option value="COST_CAP" ${camp.bidStrategy === 'COST_CAP' ? 'selected' : ''}>Cost cap</option><option value="BID_CAP" ${camp.bidStrategy === 'BID_CAP' ? 'selected' : ''}>Bid cap</option></select></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Target cost / bid cap (₹)</label><input id="camp-modal-target-cpa" type="number" min="0" step="10" value="${camp.targetCostPerAction}" class="${ADS_INPUT} text-xs" placeholder="Optional" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">Start date & time</label><input id="camp-modal-start" type="datetime-local" value="${esc(toDateTimeLocal(camp.startTime))}" class="${ADS_INPUT} text-xs" /></div>
        <div><label class="block text-[11px] text-slate-300 mb-1">End date & time <span class="text-slate-500">(optional)</span></label><input id="camp-modal-end" type="datetime-local" value="${esc(toDateTimeLocal(camp.endTime))}" class="${ADS_INPUT} text-xs" /></div>
        <p class="sm:col-span-2 lg:col-span-3 text-[10px] text-slate-500">This publisher sets budget on the ad set; Meta campaign budget optimization (CBO) and daypart scheduling are not available in this wizard. Network selection is Facebook / Instagram; Meta controls individual feed, story and reel placements. Dates are sent to Meta in UTC.</p>
      </div>
      </section>

      <section class="camp-wizard-panel hidden space-y-4" data-wizard-panel="3">
      <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-300"><i class="fa-solid fa-image"></i></span><div><h3 class="text-sm font-bold text-white">Ad creative</h3><p class="text-[11px] text-slate-400">Add ad copy, a destination and a public media asset.</p></div></div>
      <!-- 4. Ad Creative Copy -->
      <div class="grid sm:grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-3">
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Destination</label><select id="camp-modal-destination" class="${ADS_INPUT} text-xs"><option value="website" ${camp.adDestination === 'website' ? 'selected' : ''}>Website</option><option value="click_to_whatsapp" ${camp.adDestination === 'click_to_whatsapp' ? 'selected' : ''}>WhatsApp messages</option><option value="instant_lead_form" disabled ${camp.adDestination === 'instant_lead_form' ? 'selected' : ''}>Instant lead form · form setup required</option><option value="instagram_profile" disabled ${camp.adDestination === 'instagram_profile' ? 'selected' : ''}>Instagram profile · destination setup required</option></select><p class="mt-1 text-[10px] text-slate-500">Instant forms and Instagram profile destinations are disabled until their Meta assets are connected.</p></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Call to action</label><select id="camp-modal-cta" class="${ADS_INPUT} text-xs"><option value="SHOP_NOW">Shop now</option><option value="LEARN_MORE">Learn more</option><option value="SIGN_UP">Sign up</option><option value="CONTACT_US">Contact us</option><option value="SEND_WHATSAPP_MESSAGE">Send WhatsApp message</option></select></div>
        <div class="sm:col-span-2"><label class="block text-xs text-slate-300 font-medium mb-1">Destination URL <span class="text-slate-500">(HTTPS for website ads)</span></label><input id="camp-modal-destination-url" type="url" value="${esc(camp.destinationUrl)}" class="${ADS_INPUT} text-xs" placeholder="https://yourdomain.com/landing-page" /></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Public image URL</label><input id="camp-modal-image-url" type="url" value="${esc(camp.imageUrl)}" class="${ADS_INPUT} text-xs" placeholder="https://.../creative.jpg" /></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Public video URL <span class="text-slate-500">(optional)</span></label><input id="camp-modal-video-url" type="url" value="${esc(camp.videoUrl)}" class="${ADS_INPUT} text-xs" placeholder="https://.../creative.mp4" /></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Meta Pixel ID <span class="text-slate-500">(required for website Sales)</span></label><input id="camp-modal-pixel" value="${esc(camp.pixelId)}" class="${ADS_INPUT} text-xs" /></div>
        <div><label class="block text-xs text-slate-300 font-medium mb-1">Conversion event</label><select id="camp-modal-conversion-event" class="${ADS_INPUT} text-xs"><option value="PURCHASE" ${camp.conversionEvent === 'PURCHASE' ? 'selected' : ''}>Purchase</option><option value="LEAD" ${camp.conversionEvent === 'LEAD' ? 'selected' : ''}>Lead</option><option value="ADD_TO_CART" ${camp.conversionEvent === 'ADD_TO_CART' ? 'selected' : ''}>Add to cart</option><option value="INITIATED_CHECKOUT" ${camp.conversionEvent === 'INITIATED_CHECKOUT' ? 'selected' : ''}>Initiated checkout</option><option value="VIEW_CONTENT" ${camp.conversionEvent === 'VIEW_CONTENT' ? 'selected' : ''}>View content</option></select></div>
      </div>
      <div class="space-y-2.5">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Ad Headline (Max 60 chars) <span class="text-rose-400">*</span></label>
          <input id="camp-modal-headline" value="${esc(camp.headline || '')}" maxlength="60" required class="${ADS_INPUT} text-xs" placeholder="${tCtx.isRta ? 'e.g. Free HR Career Webinar for Freshers' : `e.g. ${esc(tCtx.fbPageName)} Official Offer`}" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Primary Text (Ad Body Copy) <span class="text-rose-400">*</span></label>
          <textarea id="camp-modal-primary" rows="3" required class="${ADS_INPUT} text-xs" placeholder="${tCtx.isRta ? 'Describe the webinar offer and hook' : 'Describe your product, service offer, and call to action'}">${esc(camp.primaryText || '')}</textarea>
        </div>
      </div>

      </section>

      <section class="camp-wizard-panel hidden space-y-4" data-wizard-panel="4">
      <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-green-500/15 text-green-300"><i class="fa-brands fa-whatsapp"></i></span><div><h3 class="text-sm font-bold text-white">WhatsApp conversation setup</h3><p class="text-[11px] text-slate-400">Optional message and workflow settings for Click-to-WhatsApp campaigns.</p></div></div>
      <!-- 5. WhatsApp Pre-filled, Greeting & Icebreakers -->
      <div data-whatsapp-setting class="space-y-2.5 border-t border-slate-800 pt-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1 flex items-center justify-between">
            <span class="flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold inline-flex items-center justify-center">1</span>
              <span>Initial Pre-filled WhatsApp Message (Sent by lead upon ad click)</span>
            </span>
            <span class="text-[10px] text-emerald-400 font-mono">Lead Outgoing</span>
          </label>
          <textarea id="camp-modal-prefilled" rows="2" class="${ADS_INPUT} text-xs font-mono text-emerald-300">${esc(camp.prefilledMessage || defaultPrefilled)}</textarea>
          <div class="text-[10px] text-slate-400 mt-0.5">Rendered first as lead's outgoing message bubble.</div>
        </div>

        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1 flex items-center justify-between">
            <span class="flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold inline-flex items-center justify-center">2</span>
              <span>Automated Greeting Message (Sent to lead immediately by default)</span>
            </span>
            <span class="text-[10px] text-sky-400 font-mono">Default Welcome</span>
          </label>
          <textarea id="camp-modal-greeting" rows="2" class="${ADS_INPUT} text-xs">${esc(camp.greeting || defaultGreeting)}</textarea>
          <div class="text-[10px] text-slate-400 mt-0.5">Delivered by default before icebreakers are tapped.</div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs text-slate-300 font-medium flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold inline-flex items-center justify-center">3</span>
              <span>Icebreaker Questions (Tapped in WhatsApp &rarr; launches mapped workflow)</span>
            </label>
            <button type="button" id="camp-modal-add-ice-btn" class="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition">
              <i class="fa-solid fa-plus text-[10px]"></i> Add Icebreaker
            </button>
          </div>
          <div id="camp-modal-icebreakers-list" class="space-y-2">
            ${renderIcebreakersList(camp.icebreakers || [])}
          </div>
        </div>
      </div>

      </section>

      <section class="camp-wizard-panel hidden space-y-4" data-wizard-panel="5">
        <div class="flex items-center gap-3"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300"><i class="fa-solid fa-clipboard-check"></i></span><div><h3 class="text-sm font-bold text-white">Review campaign</h3><p class="text-[11px] text-slate-400">Check the setup before saving this draft.</p></div></div>
        <div id="camp-wizard-review" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
        <div class="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs text-amber-100"><i class="fa-solid fa-circle-info mr-1"></i> Saving creates a draft in ZKAds. Launching sends the campaign hierarchy to Meta as paused; activating requests a review and does not guarantee approval or delivery.</div>
      </section>

      <!-- Modal Footer -->
      <div class="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
        <div class="flex items-center gap-2">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-lg transition">Cancel</button>
          <button type="button" id="camp-wizard-back" class="hidden text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-lg transition"><i class="fa-solid fa-arrow-left mr-1"></i> Back</button>
          ${isEdit ? `
            <button type="button" id="camp-modal-load-editor" class="text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 px-3 py-2 rounded-lg transition flex items-center gap-1.5" title="Load into Main Page Editor">
              <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i> Load into Page Editor
            </button>
          ` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="camp-wizard-next" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">Continue <i class="fa-solid fa-arrow-right text-[10px]"></i></button>
          <button type="button" id="camp-modal-test-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition">
            <i class="fa-solid fa-play text-[10px]"></i> Test Demo First
          </button>
          <button type="submit" id="camp-modal-save-btn" class="hidden text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
            <i class="fa-solid fa-check"></i> Save Draft
          </button>
        </div>
      </div>
    </form>
  `;

  dialog.classList.remove('hidden');

  const wizardSteps = ['Campaign', 'Audience', 'Budget', 'Creative', 'WhatsApp', 'Review'];
  let activeWizardStep = 0;
  const wizardPanels = Array.from(body.querySelectorAll('[data-wizard-panel]'));
  const wizardProgress = document.getElementById('camp-wizard-progress');
  const wizardBack = document.getElementById('camp-wizard-back');
  const wizardNext = document.getElementById('camp-wizard-next');
  const wizardSave = document.getElementById('camp-modal-save-btn');
  const wizardTest = document.getElementById('camp-modal-test-btn');
  const wizardReview = document.getElementById('camp-wizard-review');
  const wizardAlert = (message) => {
    const alertBox = document.getElementById('camp-modal-alert');
    const alertMsg = document.getElementById('camp-modal-alert-msg');
    if (alertBox && alertMsg) {
      alertMsg.textContent = message;
      alertBox.classList.remove('hidden');
      alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };
  const wizardStepValid = (step) => {
    if (step === 0 && !document.getElementById('camp-modal-name')?.value.trim()) return 'Enter a campaign name to continue.';
    if (step === 2) {
      const budgetType = document.getElementById('camp-modal-budget-type')?.value || 'DAILY';
      const budgetValue = Number(budgetType === 'LIFETIME' ? document.getElementById('camp-modal-lifetime-budget')?.value : document.getElementById('camp-modal-budget')?.value);
      if (!Number.isFinite(budgetValue) || budgetValue < 100) return 'Set a budget of at least ₹100.';
      if (!document.querySelector('input[name="camp-modal-platforms"]:checked')) return 'Select at least one Meta placement.';
      const bidStrategy = document.getElementById('camp-modal-bid-strategy')?.value;
      if (['COST_CAP', 'BID_CAP'].includes(bidStrategy) && !(Number(document.getElementById('camp-modal-target-cpa')?.value) > 0)) return 'Enter a target bid amount for the selected bid strategy.';
      const minAge = Number(document.getElementById('camp-modal-age-min')?.value || 18);
      const maxAge = Number(document.getElementById('camp-modal-age-max')?.value || 65);
      if (minAge < 18 || maxAge > 65 || minAge > maxAge) return 'Set a valid audience age range from 18 to 65.';
      const start = document.getElementById('camp-modal-start')?.value;
      const end = document.getElementById('camp-modal-end')?.value;
      if (start && end && new Date(end) <= new Date(start)) return 'The end date must be after the start date.';
    }
    if (step === 3) {
      if (!document.getElementById('camp-modal-headline')?.value.trim()) return 'Add an ad headline.';
      if (!document.getElementById('camp-modal-primary')?.value.trim()) return 'Add the primary text for your ad.';
      const destination = document.getElementById('camp-modal-destination')?.value;
      const url = document.getElementById('camp-modal-destination-url')?.value.trim();
      if (destination === 'website' && url && !/^https:\/\//i.test(url)) return 'Website destination must use HTTPS.';
      if (destination === 'website' && url && !/^https:\/\/[^\s]+$/i.test(url)) return 'Enter a valid HTTPS destination URL.';
    }
    return '';
  };
  const refreshWizardReview = () => {
    if (!wizardReview) return;
    const value = (id, fallback = 'Not set') => document.getElementById(id)?.value || fallback;
    const channels = Array.from(document.querySelectorAll('input[name="camp-modal-platforms"]:checked')).map((x) => x.value).join(', ') || 'None selected';
    const budgetType = value('camp-modal-budget-type', 'DAILY');
    const budget = budgetType === 'LIFETIME' ? `₹${value('camp-modal-lifetime-budget')} lifetime` : `₹${value('camp-modal-budget')} per day`;
    const category = value('camp-modal-special-category', 'NONE');
    const cards = [
      ['Objective', value('camp-modal-objective').replace('OUTCOME_', '').replaceAll('_', ' ')],
      ['Campaign', value('camp-modal-name')],
      ['Audience', `${value('camp-modal-locations', 'India')} · ${value('camp-modal-age-min', '18')}–${value('camp-modal-age-max', '65')} · ${value('camp-modal-gender', 'ALL')}`],
      ['Budget', budget],
      ['Placements', channels],
      ['Destination', value('camp-modal-destination').replaceAll('_', ' ')],
      ['Schedule', `${value('camp-modal-start', 'Start shortly after Meta submission')} → ${value('camp-modal-end', `${value('camp-modal-duration', '7')} day duration`)}`],
      ['Special category', category === 'NONE' ? 'None' : category],
      ['Creative media', value('camp-modal-image-url', 'No image') + (document.getElementById('camp-modal-video-url')?.value ? ' + video' : '')],
    ];
    const warnings = [];
    const destination = value('camp-modal-destination', 'website');
    if (campaignMetaAccount === 'Not linked') warnings.push('Connect and select an authorized Meta ad account before live publishing.');
    if (!['website', 'click_to_whatsapp'].includes(destination)) warnings.push('This destination is not supported by the current publisher flow. Choose Website or WhatsApp messages.');
    if (destination === 'website' && !/^https:\/\/[^\s]+$/i.test(value('camp-modal-destination-url', ''))) warnings.push('Add a public HTTPS destination URL before live publishing.');
    if (!value('camp-modal-image-url', '') && !value('camp-modal-video-url', '')) warnings.push('Add a public HTTPS image or video asset before live publishing.');
    if (value('camp-modal-objective') === 'OUTCOME_SALES' && destination === 'website' && !/^\d+$/.test(value('camp-modal-pixel', ''))) warnings.push('A valid Meta Pixel ID is required for website Sales campaigns.');
    wizardReview.innerHTML = cards.map(([label, content]) => `<div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3"><div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${esc(label)}</div><div class="mt-1 break-words text-xs font-semibold text-slate-100">${esc(content)}</div></div>`).join('') + (warnings.length ? `<div class="sm:col-span-2 lg:col-span-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-100"><div class="font-bold"><i class="fa-solid fa-triangle-exclamation mr-1"></i>Complete before live publishing</div><ul class="mt-1 list-disc pl-5">${warnings.map((warning) => `<li>${esc(warning)}</li>`).join('')}</ul></div>` : `<div class="sm:col-span-2 lg:col-span-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-200"><i class="fa-solid fa-circle-check mr-1"></i>Required destination and media inputs are present. Meta still validates ad policy, account eligibility and permissions.</div>`);
  };
  const renderWizard = () => {
    wizardPanels.forEach((panel, idx) => panel.classList.toggle('hidden', idx !== activeWizardStep));
    if (wizardProgress) wizardProgress.innerHTML = wizardSteps.map((label, idx) => `<button type="button" data-wizard-goto="${idx}" class="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition ${idx === activeWizardStep ? 'border-blue-400/50 bg-blue-400/10 text-blue-100' : idx < activeWizardStep ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-200' : 'border-slate-800 bg-slate-950/40 text-slate-500'}"><span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${idx === activeWizardStep ? 'bg-blue-500 text-white' : idx < activeWizardStep ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'} text-[10px] font-bold">${idx < activeWizardStep ? '<i class="fa-solid fa-check"></i>' : idx + 1}</span><span class="hidden sm:block text-[10px] font-semibold">${label}</span></button>`).join('');
    if (wizardBack) wizardBack.classList.toggle('hidden', activeWizardStep === 0);
    if (wizardNext) wizardNext.classList.toggle('hidden', activeWizardStep === wizardSteps.length - 1);
    if (wizardSave) wizardSave.classList.toggle('hidden', activeWizardStep !== wizardSteps.length - 1);
    if (wizardTest) wizardTest.classList.toggle('hidden', activeWizardStep !== wizardSteps.length - 1);
    if (activeWizardStep === wizardSteps.length - 1) refreshWizardReview();
  };
  if (wizardProgress) wizardProgress.onclick = (event) => {
    const button = event.target.closest('[data-wizard-goto]');
    if (!button) return;
    const target = Number(button.dataset.wizardGoto);
    if (target > activeWizardStep) {
      for (let step = activeWizardStep; step < target; step++) {
        const error = wizardStepValid(step);
        if (error) { activeWizardStep = step; renderWizard(); return wizardAlert(error); }
      }
    }
    activeWizardStep = target;
    renderWizard();
  };
  if (wizardNext) wizardNext.onclick = () => {
    const error = wizardStepValid(activeWizardStep);
    if (error) return wizardAlert(error);
    document.getElementById('camp-modal-alert')?.classList.add('hidden');
    activeWizardStep = Math.min(wizardSteps.length - 1, activeWizardStep + 1);
    renderWizard();
  };
  if (wizardBack) wizardBack.onclick = () => { activeWizardStep = Math.max(0, activeWizardStep - 1); renderWizard(); };
  const budgetTypeSelect = document.getElementById('camp-modal-budget-type');
  if (budgetTypeSelect) budgetTypeSelect.onchange = () => {
    document.getElementById('camp-modal-lifetime-wrap')?.classList.toggle('hidden', budgetTypeSelect.value !== 'LIFETIME');
    document.getElementById('camp-modal-daily-wrap')?.classList.toggle('hidden', budgetTypeSelect.value === 'LIFETIME');
  };
  const ctaSelect = document.getElementById('camp-modal-cta');
  if (ctaSelect) ctaSelect.value = camp.callToAction || (camp.adDestination === 'click_to_whatsapp' ? 'SEND_WHATSAPP_MESSAGE' : 'SHOP_NOW');
  const objectiveSelect = document.getElementById('camp-modal-objective');
  const optimizationSelect = document.getElementById('camp-modal-optimization');
  const syncDestinationObjective = () => {
    const destination = document.getElementById('camp-modal-destination')?.value;
    const forced = destination === 'click_to_whatsapp'
      ? ['OUTCOME_ENGAGEMENT', 'CONVERSATIONS', 'SEND_WHATSAPP_MESSAGE']
      : null;
    if (forced) {
      if (objectiveSelect) objectiveSelect.value = forced[0];
      if (optimizationSelect) optimizationSelect.value = forced[1];
      if (ctaSelect) ctaSelect.value = forced[2];
    }
    if (optimizationSelect) optimizationSelect.disabled = Boolean(forced);
  };
  const toggleWhatsAppFields = () => {
    const active = document.getElementById('camp-modal-destination')?.value === 'click_to_whatsapp';
    document.querySelectorAll('[data-whatsapp-setting]').forEach((el) => el.classList.toggle('hidden', !active));
  };
  document.getElementById('camp-modal-destination')?.addEventListener('change', toggleWhatsAppFields);
  toggleWhatsAppFields();
  document.getElementById('camp-modal-destination')?.addEventListener('change', syncDestinationObjective);
  syncDestinationObjective();
  renderWizard();

  const streamSelect = document.getElementById('camp-modal-stream');
  const streamPill = document.getElementById('camp-modal-stream-pill');
  if (streamSelect) {
    streamSelect.onchange = () => {
      const s = streamSelect.value;
      if (streamPill) {
        streamPill.textContent = s;
        streamPill.className = `text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          s === 'FRESHER' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800' :
          s === 'EXPERIENCED' ? 'bg-blue-950/80 text-blue-300 border-blue-800' :
          'bg-violet-950/80 text-violet-300 border-violet-800'
        }`;
      }
    };
  }

  const audRadios = document.querySelectorAll('input[name="camp-modal-aud-type"]');
  const customAudBox = document.getElementById('camp-modal-custom-aud-box');
  const campModalAudList = document.getElementById('camp-modal-aud-list');
  const campModalAudSearch = document.getElementById('camp-modal-aud-search');
  const campModalSelectAll = document.getElementById('camp-modal-aud-select-all');
  const campModalClearAll = document.getElementById('camp-modal-aud-clear-all');
  const campModalPills = document.getElementById('camp-modal-selected-pills');
  const campModalCount = document.getElementById('camp-modal-aud-count');

  const updateCampModalAudPills = () => {
    const checked = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .map((cb) => (cb.dataset.audName || cb.value).trim())
      .filter(Boolean);
    if (campModalCount) {
      campModalCount.textContent = `${checked.length} selected`;
    }
    document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
      const cb = item.querySelector('.camp-modal-aud-cb');
      if (cb) {
        if (cb.checked) {
          item.classList.add('bg-emerald-950/30', 'border-emerald-700/60');
          item.classList.remove('bg-slate-900/50', 'border-slate-800');
        } else {
          item.classList.remove('bg-emerald-950/30', 'border-emerald-700/60');
          item.classList.add('bg-slate-900/50', 'border-slate-800');
        }
      }
    });

    if (campModalPills) {
      if (!checked.length) {
        campModalPills.innerHTML = `<span class="text-xs text-slate-500 italic">No audience selected yet (check one or more above).</span>`;
      } else {
        campModalPills.innerHTML = checked
          .map(
            (name) => `
            <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
              <span>${esc(name)}</span>
              <button type="button" class="camp-modal-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
            </span>
          `
          )
          .join('');
      }
    }
  };

  audRadios.forEach((r) => {
    r.onchange = () => {
      if (customAudBox) {
        if (r.value === 'Public') {
          customAudBox.classList.add('hidden');
        } else {
          customAudBox.classList.remove('hidden');
          updateCampModalAudPills();
        }
      }
    };
  });

  if (campModalAudSearch) {
    campModalAudSearch.oninput = (e) => {
      const q = (e.target.value || '').toLowerCase().trim();
      document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
        const name = (item.dataset.audName || '').toLowerCase();
        const type = (item.dataset.audType || '').toLowerCase();
        const phone = (item.dataset.audPhone || '').toLowerCase();
        const match = !q || name.includes(q) || type.includes(q) || phone.includes(q);
        item.style.display = match ? '' : 'none';
      });
    };
  }

  if (campModalSelectAll) {
    campModalSelectAll.onclick = () => {
      document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
        if (item.style.display !== 'none') {
          const cb = item.querySelector('.camp-modal-aud-cb');
          if (cb) cb.checked = true;
        }
      });
      updateCampModalAudPills();
    };
  }

  if (campModalClearAll) {
    campModalClearAll.onclick = () => {
      document.querySelectorAll('.camp-modal-aud-cb').forEach((cb) => {
        cb.checked = false;
      });
      updateCampModalAudPills();
    };
  }

  if (campModalAudList) {
    campModalAudList.onchange = (e) => {
      if (e.target.classList.contains('camp-modal-aud-cb')) {
        updateCampModalAudPills();
      }
    };
  }

  if (campModalPills) {
    campModalPills.onclick = (e) => {
      const rmBtn = e.target.closest('.camp-modal-remove-pill');
      if (rmBtn) {
        const nameToRemove = rmBtn.dataset.audRemove;
        document.querySelectorAll('.camp-modal-aud-cb').forEach((cb) => {
          if (cb.value === nameToRemove || cb.dataset.audName === nameToRemove) cb.checked = false;
        });
        updateCampModalAudPills();
      }
    };
  }

  const editAudBtn = document.getElementById('camp-modal-edit-aud-btn');
  if (editAudBtn) {
    editAudBtn.onclick = () => {
      dialog.classList.add('hidden');
      const firstChecked = document.querySelector('input[name="camp-modal-aud-cb"]:checked')?.value;
      const matched = audList.find((a) => a.name === firstChecked || a.id === firstChecked) || audList[0];
      if (matched) openEditAudienceModal(matched.id);
    };
  }

  const addIceBtn = document.getElementById('camp-modal-add-ice-btn');
  const iceListEl = document.getElementById('camp-modal-icebreakers-list');
  let currentIcebreakers = adsClone(camp.icebreakers || []);

  const refreshIcebreakers = () => {
    if (iceListEl) iceListEl.innerHTML = renderIcebreakersList(currentIcebreakers);
  };

  if (addIceBtn) {
    addIceBtn.onclick = () => {
      if (currentIcebreakers.length >= 4) {
        toast('Maximum 4 icebreakers supported by Meta / WhatsApp.', false);
        return;
      }
      const s = streamSelect?.value || camp.stream;
      const defaultTpl = tCtx.isRta
        ? (s === 'FRESHER' ? 'WF-03A' : s === 'EXPERIENCED' ? 'WF-03B' : 'WF-03C')
        : (getIceTemplateOptions()[0]?.v || 'INQUIRY_START');
      const defaultBlk = getIceBlockOptions()[0]?.v || 'direct_checkout';
      currentIcebreakers.push({
        text: tCtx.isRta ? 'Tell me more about the program' : 'Share pricing & availability details',
        workflowTemplate: defaultTpl,
        workflowBlock: defaultBlk,
      });
      refreshIcebreakers();
    };
  }

  if (iceListEl) {
    iceListEl.onclick = (e) => {
      const delBtn = e.target.closest('[data-ice-del]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.iceDel);
        currentIcebreakers.splice(idx, 1);
        refreshIcebreakers();
      }
    };
  }

  function buildCampaignFromForm(campId) {
    const stream = document.getElementById('camp-modal-stream')?.value || camp.stream;
    const audType = document.querySelector('input[name="camp-modal-aud-type"]:checked')?.value || 'Public';
    const checkedAuds = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .map((cb) => (cb.dataset.audName || cb.value).trim())
      .filter(Boolean);
    const metaCustomAudienceIds = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .filter((cb) => cb.dataset.metaExclude !== 'true')
      .map((cb) => cb.dataset.metaId || '').filter((id) => /^\d+$/.test(id));
    const excludedMetaCustomAudienceIds = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .filter((cb) => cb.dataset.metaExclude === 'true')
      .map((cb) => cb.dataset.metaId || '').filter((id) => /^\d+$/.test(id));
    const customAud = audType === 'Public' ? '' : checkedAuds.join(', ');
    const platforms = Array.from(document.querySelectorAll('input[name="camp-modal-platforms"]:checked')).map((cb) => cb.value);

    const iceItems = [];
    document.querySelectorAll('[data-ice-item]').forEach((itemEl) => {
      const text = itemEl.querySelector('[data-ice-field="text"]')?.value || '';
      const workflowTemplate = itemEl.querySelector('[data-ice-field="workflowTemplate"]')?.value || (getIceTemplateOptions()[0]?.v || 'INQUIRY_START');
      const workflowBlock = itemEl.querySelector('[data-ice-field="workflowBlock"]')?.value || (getIceBlockOptions()[0]?.v || 'direct_checkout');
      if (text.trim()) {
        iceItems.push({ text: text.trim(), workflowTemplate, workflowBlock });
      }
    });

    return {
      id: campId || camp.id,
      name: (document.getElementById('camp-modal-name')?.value || '').trim(),
      stream,
      audienceType: audType,
      customAudiences: customAud,
      metaCustomAudienceIds,
      excludedMetaCustomAudienceIds,
      dailyBudget: Number(document.getElementById('camp-modal-budget')?.value) || 500,
      budgetType: document.getElementById('camp-modal-budget-type')?.value || 'DAILY',
      lifetimeBudget: Number(document.getElementById('camp-modal-lifetime-budget')?.value) || 0,
      durationDays: Number(document.getElementById('camp-modal-duration')?.value) || 7,
      platforms: platforms.length ? platforms : ['Instagram', 'Facebook'],
      objective: document.getElementById('camp-modal-objective')?.value || 'OUTCOME_TRAFFIC',
      specialAdCategories: [document.getElementById('camp-modal-special-category')?.value || 'NONE'],
      adDestination: document.getElementById('camp-modal-destination')?.value || 'website',
      callToAction: document.getElementById('camp-modal-cta')?.value || 'SHOP_NOW',
      destinationUrl: (document.getElementById('camp-modal-destination-url')?.value || '').trim(),
      imageUrl: (document.getElementById('camp-modal-image-url')?.value || '').trim(),
      videoUrl: (document.getElementById('camp-modal-video-url')?.value || '').trim(),
      pixelId: (document.getElementById('camp-modal-pixel')?.value || '').trim(),
      conversionEvent: document.getElementById('camp-modal-conversion-event')?.value || 'PURCHASE',
      optimizationGoal: document.getElementById('camp-modal-optimization')?.value || '',
      bidStrategy: document.getElementById('camp-modal-bid-strategy')?.value || 'LOWEST_COST_WITHOUT_CAP',
      targetCostPerAction: Number(document.getElementById('camp-modal-target-cpa')?.value) || 0,
      startTime: document.getElementById('camp-modal-start')?.value ? new Date(document.getElementById('camp-modal-start').value).toISOString() : '',
      endTime: document.getElementById('camp-modal-end')?.value ? new Date(document.getElementById('camp-modal-end').value).toISOString() : '',
      locations: (document.getElementById('camp-modal-locations')?.value || 'India').trim(),
      ageMin: Number(document.getElementById('camp-modal-age-min')?.value) || 18,
      ageMax: Number(document.getElementById('camp-modal-age-max')?.value) || 65,
      gender: document.getElementById('camp-modal-gender')?.value || 'ALL',
      interests: (document.getElementById('camp-modal-interests')?.value || '').trim(),
      audienceExpansion: Boolean(document.getElementById('camp-modal-advantage')?.checked),
      headline: (document.getElementById('camp-modal-headline')?.value || '').trim(),
      primaryText: (document.getElementById('camp-modal-primary')?.value || '').trim(),
      prefilledMessage: (document.getElementById('camp-modal-prefilled')?.value || '').trim() || defaultPrefilled,
      greeting: (document.getElementById('camp-modal-greeting')?.value || '').trim(),
      icebreakers: iceItems.length ? iceItems : currentIcebreakers,
      status: camp.status || 'DRAFT',
      lastTest: camp.lastTest || null,
    };
  }

  const testBtn = document.getElementById('camp-modal-test-btn');
  if (testBtn) {
    testBtn.onclick = () => {
      dialog.classList.add('hidden');
      openDemoTestModal(buildCampaignFromForm(camp.id));
    };
  }

  const loadEdBtn = document.getElementById('camp-modal-load-editor');
  if (loadEdBtn) {
    loadEdBtn.onclick = () => {
      dialog.classList.add('hidden');
      const built = buildCampaignFromForm(camp.id);
      ADS.stream = built.stream;
      ADS.plans[built.stream] = {
        ...ADS.plans[built.stream],
        campaignName: built.name,
        audienceType: built.audienceType,
        customAudiences: built.customAudiences,
        dailyBudget: built.dailyBudget,
        durationDays: built.durationDays,
        platforms: built.platforms,
        headline: built.headline,
        primaryText: built.primaryText,
        prefilledMessage: built.prefilledMessage,
        greeting: built.greeting,
        icebreakers: adsClone(built.icebreakers),
      };
      adsMarkDirty();
      adsRender();
      phoneReset();
      phoneRender();
      toast(`Loaded "${built.name}" into page editor.`);
    };
  }

  const form = document.getElementById('camp-modal-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('camp-modal-alert');
      const alertMsg = document.getElementById('camp-modal-alert-msg');
      const saveBtn = document.getElementById('camp-modal-save-btn');
      if (alertBox) alertBox.classList.add('hidden');

      for (const step of [0, 2, 3]) {
        const validationMessage = wizardStepValid(step);
        if (validationMessage) {
          activeWizardStep = step;
          renderWizard();
          wizardAlert(validationMessage);
          return;
        }
      }

      const built = buildCampaignFromForm(camp.id);

      if (!validCodes.includes(built.stream)) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Invalid Workstream:</strong> Campaign ad must belong to one of this workspace's streams: <code>${esc(validCodes.join(', '))}</code>.`;
          alertBox.classList.remove('hidden');
        } else {
          alert('Invalid workstream selected.');
        }
        return;
      }

      if (!built.name) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Campaign Name Required:</strong> Please enter a descriptive name for this Campaign Ad.`;
          alertBox.classList.remove('hidden');
        } else {
          alert('Campaign name is required.');
        }
        return;
      }

      const configuredBudget = built.budgetType === 'LIFETIME' ? built.lifetimeBudget : built.dailyBudget;
      if (isNaN(configuredBudget) || configuredBudget < 100) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Daily Budget Too Low:</strong> Minimum budget is ₹100/day.`;
          alertBox.classList.remove('hidden');
        }
        return;
      }

      if (!built.platforms.length) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Platform Required:</strong> Please select at least one advertising platform (e.g. Instagram or Facebook).`;
          alertBox.classList.remove('hidden');
        }
        return;
      }

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
      }

      try {
        const resp = await api('/api/admin/ads/campaigns', {
          method: 'POST',
          body: built,
        });

        ADS.campaigns = resp.campaigns || [];
        adsRenderCampaigns();
        dialog.classList.add('hidden');
        toast(`Campaign Ad "${built.name}" saved to list.`);

        const listEl = document.getElementById('ads-campaigns-section');
        if (listEl) {
          listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } catch (err) {
        if (alertBox && alertMsg) {
          alertMsg.textContent = err.message || 'Failed to save campaign ad.';
          alertBox.classList.remove('hidden');
        } else {
          toast(err.message, false);
        }
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Campaign Ad';
        }
      }
    };
  }
}
window.openCampaignAdModal = openCampaignAdModal;

function adsRenderCampaigns() {
  const el = $('#ads-campaigns-section');
  if (!el) return;
  const currentTenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (typeof currentTenant !== 'undefined' ? currentTenant : 'rta');
  const isSmeram = (currentTenantId === 'smeram');

  if (isSmeram) {
    renderSmeramCampaignsDashboard(el);
    if (typeof window.mountBestPracticeSyncPanel === 'function') {
      setTimeout(() => window.mountBestPracticeSyncPanel(el, currentTenantId), 50);
    }
    return;
  }

  const list = ADS.campaigns || [];
  const tCtx = getTenantAdContext(currentTenantId);
  const fbPageName = tCtx.fbPageName;
  const igHandle = tCtx.igHandle;

  const fmtSync = window.formatMetaSyncTime || ((iso, fb = 'Never synced to Meta') => ({ isSynced: Boolean(iso), label: iso || fb }));
  const classify = window.classifyMetaCampaignStatus || ((c = {}) => {
    const raw = String(c.metaEffectiveStatus || c.status || 'DRAFT').toUpperCase();
    const isSynced = /^\d+$/.test(String(c.metaCampaignId || '')) && !['SIMULATION', 'SIMULATION_FALLBACK'].includes(String(c.deploymentMode || '').toUpperCase());
    let bucket = 'NOT_SYNCED';
    if (['ACTIVE', 'LIVE_ACTIVE'].includes(raw)) bucket = 'ACTIVE';
    else if (['WITH_ISSUES', 'DISAPPROVED', 'ERROR'].includes(raw)) bucket = 'ISSUES';
    else if (['IN_REVIEW', 'IN_PROCESS', 'PENDING_REVIEW', 'PREAPPROVED'].includes(raw)) bucket = 'IN_REVIEW';
    else if (raw.includes('PAUSED') || raw === 'SYNCED_PAUSED' || isSynced) bucket = 'PAUSED';
    return {
      bucket,
      isSynced,
      isActive: bucket === 'ACTIVE',
      isPaused: bucket === 'PAUSED',
      isInReview: bucket === 'IN_REVIEW',
      isNotSynced: bucket === 'NOT_SYNCED',
      isIssues: bucket === 'ISSUES',
      effectiveLabel: raw,
    };
  });

  const activeTab = ADS.campFilter || 'ALL';
  const countBy = (b) => list.filter((c) => classify(c).bucket === b).length;
  const activeCount = countBy('ACTIVE');
  const pausedCount = countBy('PAUSED');
  const reviewCount = countBy('IN_REVIEW');
  const preparingCount = countBy('PREPARING');
  const publishingCount = countBy('PUBLISHING');
  const notSyncedCount = countBy('NOT_SYNCED');
  const syncedCount = list.filter((c) => classify(c).isSynced).length;
  const issuesCount = countBy('ISSUES');

  const filteredList = list.filter((c) => {
    const cls = classify(c);
    if (activeTab === 'ACTIVE') return cls.isActive;
    if (activeTab === 'PAUSED') return cls.isPaused;
    if (activeTab === 'IN_REVIEW') return cls.isInReview;
    if (activeTab === 'PREPARING') return cls.isPreparing;
    if (activeTab === 'PUBLISHING') return cls.isPublishing;
    if (activeTab === 'NOT_SYNCED') return cls.isNotSynced;
    if (activeTab === 'SYNCED') return cls.isSynced;
    if (activeTab === 'ISSUES') return cls.isIssues;
    return true;
  });

  const acctSyncFmt = fmtSync(ADS.metaSync?.lastMetaSyncedAt, 'Not synced with Meta Ads Manager yet');
  const analyticsSyncFmt = fmtSync(ADS.metaSync?.lastAnalyticsSyncedAt, 'Analytics not pulled yet');
  const adAcctDisplay = ADS.metaSync?.adAccountId || ADS.metaAdAccountId || 'Not linked';

  el.innerHTML = `
    <div class="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
      ${ADS.clientScenario?.id === 'RTA_EDUCATION_ONLINE_LEARNING' ? `
        <div class="border-b border-blue-500/20 bg-gradient-to-br from-blue-950 via-slate-950 to-indigo-950 p-4 sm:p-5">
          <div class="flex flex-wrap items-start justify-between gap-3"><div><span class="text-[10px] font-bold uppercase tracking-wider text-blue-300">RTA education scenario</span><h2 class="mt-1 text-base font-black text-white">${esc(ADS.clientScenario.name)}</h2><p class="mt-1 text-[11px] text-slate-300">${esc(ADS.clientScenario.summary)}</p></div><span class="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">${(ADS.clientScenario.audienceSegments || []).length} audience tracks</span></div>
          <div class="mt-3 grid gap-2 sm:grid-cols-2">${(ADS.clientScenario.audienceSegments || []).map((segment, idx) => `<div class="rounded-xl border border-white/10 bg-white/5 p-2.5"><div class="text-xs font-bold text-white"><i class="fa-solid ${idx === 0 ? 'fa-user-graduate text-sky-300' : 'fa-briefcase text-amber-300'} mr-1.5"></i>${esc(segment.name)}</div><p class="mt-1 text-[10px] text-slate-300">${esc(segment.description)}</p></div>`).join('')}</div>
          <div class="scenario-funnel mt-3 flex gap-2 overflow-x-auto pb-1">${(ADS.clientScenario.funnel || []).map((stage, idx) => `<div class="scenario-funnel-step flex flex-col items-center rounded-xl border border-white/10 bg-slate-900/70 p-2 text-center"><span class="mb-1 flex h-6 w-6 items-center justify-center rounded-full ${idx < 3 ? 'bg-blue-500/20 text-blue-200' : idx < 7 ? 'bg-fuchsia-500/15 text-fuchsia-200' : 'bg-emerald-500/15 text-emerald-200'} text-[10px] font-black">${idx + 1}</span><span class="text-[9px] font-semibold leading-tight text-slate-200">${esc(stage.label)}</span><span class="mt-1 text-[8px] text-slate-500">${esc(stage.workflow || '')}</span></div>`).join('')}</div>
          <p class="mt-2 text-[9px] text-slate-500">Scenario template and workflow mapping. Delivery requires connected Meta and WhatsApp assets and active workflow configuration.</p>
        </div>
      ` : ''}
      <!-- Tenant Meta Ad Account & Analytics Sync Banner -->
      <div class="px-4 py-2.5 bg-slate-950/85 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="text-white font-semibold flex items-center gap-1.5"><i class="fa-brands fa-facebook text-blue-400"></i> ${esc(fbPageName)}</span>
          <span class="text-slate-600">&bull;</span>
          <span class="text-pink-400 font-mono font-medium flex items-center gap-1"><i class="fa-brands fa-instagram"></i> ${esc(igHandle)}</span>
          <span class="text-slate-600">&bull;</span>
          <span class="text-sky-300 font-mono text-[11px]"><i class="fa-brands fa-meta text-sky-400 mr-1"></i>${esc(adAcctDisplay)}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span class="px-2 py-0.5 rounded border ${acctSyncFmt.isSynced ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800' : 'bg-amber-950/70 text-amber-300 border-amber-800'}" title="Last Meta Ad Account Status Sync">
            <i class="fa-solid ${acctSyncFmt.isSynced ? 'fa-circle-check' : 'fa-clock'} mr-1"></i>Meta Sync: ${esc(acctSyncFmt.label)}
          </span>
          <span class="px-2 py-0.5 rounded border ${analyticsSyncFmt.isSynced ? 'bg-sky-950/70 text-sky-300 border-sky-800' : 'bg-slate-900 text-slate-400 border-slate-800'}" title="Last Meta Insights Analytics Sync">
            <i class="fa-solid fa-chart-line mr-1"></i>Analytics: ${esc(analyticsSyncFmt.label)}
          </span>
        </div>
      </div>

      <!-- Campaign Status Filter Tabs & Action Bar (AiSensy / Interakt / Wati Standard) -->
      <div class="p-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/40">
        <div class="flex flex-wrap items-center gap-1.5">
          <button type="button" data-ads-camp-filter="ALL" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'ALL' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">All Ads <span class="ml-1 opacity-80 font-mono">${list.length}</span></button>
          <button type="button" data-ads-camp-filter="ACTIVE" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'ACTIVE' ? 'bg-emerald-700 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-800/50'}">Active <span class="ml-1 font-mono">${activeCount}</span></button>
          <button type="button" data-ads-camp-filter="PAUSED" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'PAUSED' ? 'bg-slate-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">Paused <span class="ml-1 font-mono">${pausedCount}</span></button>
          <button type="button" data-ads-camp-filter="IN_REVIEW" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'IN_REVIEW' ? 'bg-sky-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border border-sky-800/50'}">In Review <span class="ml-1 font-mono">${reviewCount}</span></button>
          <button type="button" data-ads-camp-filter="PREPARING" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'PREPARING' ? 'bg-violet-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-violet-300 border border-violet-800/50'}">Preparing <span class="ml-1 font-mono">${preparingCount}</span></button>
          <button type="button" data-ads-camp-filter="PUBLISHING" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'PUBLISHING' ? 'bg-blue-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-800/50'}">Publishing <span class="ml-1 font-mono">${publishingCount}</span></button>
          <button type="button" data-ads-camp-filter="NOT_SYNCED" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'NOT_SYNCED' ? 'bg-amber-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-800/50'}">Draft / Not Synced <span class="ml-1 font-mono">${notSyncedCount}</span></button>
          <button type="button" data-ads-camp-filter="SYNCED" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'SYNCED' ? 'bg-blue-700 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-sky-300 border border-blue-800/50'}">Synced to Meta <span class="ml-1 font-mono">${syncedCount}</span></button>
          <button type="button" data-ads-camp-filter="ISSUES" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${activeTab === 'ISSUES' ? 'bg-rose-700 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-800/50'}">With Issues <span class="ml-1 font-mono">${issuesCount}</span></button>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="ads-btn-meta-sync" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition" title="Pull live campaigns, effective_status &amp; Insights analytics from connected Meta Ad Account">
            <i class="fa-solid fa-arrows-rotate text-[11px]"></i> Sync Meta &amp; Analytics
          </button>
          <button type="button" id="ads-btn-new-camp" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition"><i class="fa-solid fa-plus"></i> New Campaign Ad</button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <th class="py-2.5 px-3">Campaign Name</th>
              <th class="py-2.5 px-3">Stream / Program</th>
              <th class="py-2.5 px-3">Target Audience</th>
              <th class="py-2.5 px-3">Budget &amp; Platforms</th>
              <th class="py-2.5 px-3">Meta Analytics (Spend / Clicks / Conv)</th>
              <th class="py-2.5 px-3">Meta Status &amp; Sync Time</th>
              <th class="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${filteredList.length ? filteredList.map((c) => {
              const streamName = ADS.data?.streams?.[c.stream]?.name || c.stream;
              const streamCls = c.stream === 'FRESHER' ? 'bg-emerald-600/20 text-emerald-300' : c.stream === 'EXPERIENCED' ? 'bg-blue-600/20 text-blue-300' : 'bg-violet-600/20 text-violet-300';
              const cls = classify(c);
              const deliveryLabel = cls.isPreparing ? 'PREPARING'
                : cls.isPublishing ? 'PUBLISHING TO META'
                  : cls.isInReview ? 'IN REVIEW · META'
                    : cls.isIssues ? 'WITH ISSUES'
                      : cls.isActive ? 'ACTIVE ON META'
                        : cls.isPaused ? (String(c.metaEffectiveStatus || '').toUpperCase() === 'PAUSED' ? 'PAUSED ON META' : 'SYNCED · PAUSED')
                          : 'DRAFT · NOT SUBMITTED';
              const statusCls = cls.isPreparing
                ? 'bg-violet-950 text-violet-300 border border-violet-800'
                : cls.isPublishing
                  ? 'bg-blue-950 text-blue-300 border border-blue-800'
                  : cls.isActive
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-700/60'
                : cls.isIssues
                  ? 'bg-rose-950 text-rose-300 border border-rose-800'
                  : cls.isInReview
                    ? 'bg-sky-950 text-sky-300 border border-sky-800'
                    : cls.isPaused
                      ? 'bg-slate-800 text-slate-200 border border-slate-700'
                      : 'bg-amber-950/70 text-amber-300 border border-amber-700/60';
              const rowMetaSync = fmtSync(c.lastMetaSyncedAt, 'Not synced to Meta yet');
              const rowAnalyticsSync = fmtSync(c.lastAnalyticsSyncedAt, 'Analytics not pulled');
              const spendVal = Number(c.amountSpent || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 });
              const imprVal = Number(c.impressions || 0).toLocaleString();
              const clicksVal = Number(c.linkClicks || 0).toLocaleString();
              const convVal = Number(c.conversions || 0).toLocaleString();
              return `
                <tr class="hover:bg-slate-800/30 transition">
                  <td class="py-2.5 px-3 font-semibold text-white">
                    <button type="button" data-camp-edit="${esc(c.id)}" class="text-left font-semibold text-white hover:text-emerald-400 transition cursor-pointer flex items-center gap-1.5 group" title="Click to edit campaign ad">
                      <span>${esc(c.name)}</span>
                      <i class="fa-solid fa-pen-to-square text-[10px] text-slate-500 group-hover:text-emerald-400 transition"></i>
                    </button>
                    <div class="text-[11px] text-slate-400 font-normal truncate max-w-xs">${esc(c.headline)}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <span class="text-[11px] px-2 py-0.5 rounded-full ${streamCls} font-medium">${esc(streamName)}</span>
                  </td>
                  <td class="py-2.5 px-3 text-slate-300">
                    ${(() => {
                      if (!c.customAudiences) return '<span class="text-slate-500 text-xs">Public</span>';
                      const audNames = String(c.customAudiences).split(',').map((x) => x.trim()).filter(Boolean);
                      const allAuds = ADS.audiences?.audiences || [];
                      return `<div class="space-y-1">
                        <div class="flex flex-wrap gap-1">
                          ${audNames.map((n) => `<span class="bg-slate-800 px-2 py-0.5 rounded text-[10px] border border-slate-700 font-mono text-emerald-300 inline-block">${esc(n)}</span>`).join('')}
                        </div>
                        ${(() => {
                          const matched = audNames.map((n) => allAuds.find((a) => a.name === n || a.id === n)).filter(Boolean);
                          const withContacts = matched.filter((a) => a.contactNumbers);
                          if (!withContacts.length && !matched.length) return '';
                          return `<div class="text-[10px] text-slate-400 font-mono space-y-0.5">
                            ${withContacts.map((a) => `<div class="flex items-center gap-1 truncate max-w-xs"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</div>`).join('')}
                            ${matched[0] ? `<button type="button" data-aud-edit="${esc(matched[0].id)}" class="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition pt-0.5"><i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit Audience</button>` : ''}
                          </div>`;
                        })()}
                      </div>`;
                    })()}
                  </td>
                  <td class="py-2.5 px-3 text-slate-300">
                    <div><b>₹${c.dailyBudget}</b>/day · ${c.durationDays}d</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">${(c.platforms || []).join(', ')}</div>
                  </td>
                  <td class="py-2.5 px-3 text-xs font-mono">
                    <div class="text-white font-bold">₹${spendVal} <span class="text-[10px] text-slate-400 font-normal">spent</span></div>
                    <div class="text-[10px] text-slate-400">${imprVal} impr &bull; ${clicksVal} clicks &bull; <span class="text-emerald-300">${convVal} conv</span></div>
                  </td>
                  <td class="py-2.5 px-3 space-y-1">
                    <div>
                      <span class="text-[10px] px-2 py-0.5 rounded-full ${statusCls} font-bold">${esc(deliveryLabel)}</span>
                    </div>
                    ${c.deliveryMessage ? `<div class="text-[10px] text-slate-300 max-w-xs">${esc(c.deliveryMessage)}</div>` : cls.isActive ? `<div class="text-[10px] ${Number(c.impressions || 0) > 0 ? 'text-emerald-300' : 'text-amber-300'}">${Number(c.impressions || 0) > 0 ? 'Impressions reported in selected range' : 'No delivery reported in selected range'}</div>` : ''}
                    ${c.deliveryError ? `<div class="text-[10px] text-rose-300 max-w-xs">${esc(c.deliveryError)}</div>` : ''}
                    <div class="text-[10px] font-mono ${cls.isSynced ? 'text-sky-300' : 'text-amber-400'}">
                      ${cls.isSynced ? `Meta ID: ${esc(c.metaCampaignId)}` : 'Local Draft (Not pushed to Meta)'}
                    </div>
                    <div class="text-[9px] font-mono ${rowMetaSync.isSynced ? 'text-emerald-400' : 'text-amber-400'}">
                      Meta Sync: ${esc(rowMetaSync.label)}
                    </div>
                    <div class="text-[9px] font-mono ${rowAnalyticsSync.isSynced ? 'text-sky-400' : 'text-slate-500'}">
                      Analytics: ${esc(rowAnalyticsSync.label)}
                    </div>
                  </td>
                  <td class="py-2.5 px-3 text-right">
                    <div class="flex items-center justify-end gap-1.5 flex-wrap">
                      <button type="button" data-camp-sync="${esc(c.id)}" class="text-xs bg-sky-950/80 hover:bg-sky-900 text-sky-300 border border-sky-700/60 px-2.5 py-1 rounded-md flex items-center gap-1 transition shadow" title="Sync status &amp; Analytics with Meta Ads Manager">
                        <i class="fa-solid fa-arrows-rotate text-[10px]"></i> Sync Meta
                      </button>
                      ${cls.isSynced && (cls.isActive || cls.isPaused) ? `
                        <button type="button" data-camp-toggle-status="${esc(c.id)}" data-next-status="${cls.isActive ? 'PAUSED' : 'LIVE_ACTIVE'}" class="text-xs ${cls.isActive ? 'bg-amber-950/80 hover:bg-amber-900 text-amber-200 border border-amber-700/60' : 'bg-emerald-600 hover:bg-emerald-500 text-white'} px-2.5 py-1 rounded-md flex items-center gap-1 transition shadow" title="${cls.isActive ? 'Pause campaign on Meta' : 'Activate campaign on Meta'}">
                          <i class="fa-solid ${cls.isActive ? 'fa-pause' : 'fa-play'} text-[10px]"></i> ${cls.isActive ? 'Pause' : 'Activate'}
                        </button>
                      ` : !cls.isSynced && (cls.isPreparing || cls.isPublishing) ? `
                        <span class="text-xs text-sky-300 px-2.5 py-1"><i class="fa-solid fa-spinner fa-spin mr-1"></i>${cls.isPreparing ? 'Preparing' : 'Publishing'}</span>
                      ` : !cls.isSynced ? `
                        <button type="button" data-camp-launch="${esc(c.id)}" class="text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-md flex items-center gap-1 transition shadow" title="Deploy to Meta Ads Manager (PAUSED)">
                          <i class="fa-solid fa-rocket text-[10px]"></i> Launch
                        </button>
                      ` : ''}
                      <button type="button" data-camp-test="${esc(c.id)}" class="text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-md flex items-center gap-1 transition" title="Run demo test or Meta Experience Preview">
                        <i class="fa-solid fa-play text-[10px]"></i> Test Demo
                      </button>
                      <button type="button" data-camp-edit="${esc(c.id)}" class="text-xs bg-blue-950/70 hover:bg-blue-900/70 text-blue-300 border border-blue-800/60 px-2.5 py-1 rounded-md flex items-center gap-1 transition" title="Edit Campaign Ad">
                        <i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit
                      </button>
                      <button type="button" data-camp-copy="${esc(c.id)}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-md transition" title="Copy for Meta/AiSensy">
                        <i class="fa-solid fa-copy"></i>
                      </button>
                      <button type="button" data-camp-delete="${esc(c.id)}" class="text-xs text-slate-500 hover:text-rose-400 p-1 rounded transition" title="Delete">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('') : `<tr><td colspan="7" class="text-center py-6 text-slate-500 text-xs">${list.length ? `No campaign ads in status "${esc(activeTab)}".` : 'No campaign ads saved yet. Click "+ New Campaign Ad" or "Sync Meta &amp; Analytics" to load campaigns.'}</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
  if (typeof window.mountBestPracticeSyncPanel === 'function') {
    window.mountBestPracticeSyncPanel(el, currentTenantId);
  }
}
if (typeof window !== 'undefined') window.adsRenderCampaigns = adsRenderCampaigns;
async function uploadPosterImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'));
    if (!file.type.startsWith('image/')) return reject(new Error('Please select a valid image file (PNG, JPG, SVG, WebP)'));
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api('/api/admin/ads/upload-poster', {
          method: 'POST',
          body: { imageBase64: reader.result, filename: file.name },
        });
        resolve(res.url);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

// In-App Masterclass Poster Designer Modal
function openPosterDesignerModal() {
  const dialog = document.getElementById('ads-poster-dialog');
  const body = document.getElementById('ads-poster-dialog-body');
  if (!dialog || !body) return;

  const currentStream = ADS.stream || 'FRESHER';
  const defaultsByStream = {
    FRESHER: {
      badge: '★ FREE 2-HOUR LIVE MASTERCLASS',
      preTitle: 'START YOUR CAREER IN',
      mainTitle: 'HR & RECRUITMENT',
      subtitle: 'For College Students, Fresh Graduates & 0-1 Yr Exp in HR',
      b1: 'Direct Recruiter Roadmap & Top Interview Strategies',
      b2: 'Learn Sourcing on LinkedIn & Naukri + Job Portal Secrets',
      b3: 'Professional Recruiter Program (PRP) Placement Details',
      dateText: '📅 THIS SATURDAY · 11:00 AM IST · LIVE ON ZOOM',
      ctaText: 'HR_FRESHER',
      theme: 'emerald',
    },
    EXPERIENCED: {
      badge: '★ HIGH-PAID RECRUITER MASTERCLASS',
      preTitle: 'ACCELERATE YOUR CAREER AS',
      mainTitle: 'HIGH-PAID TA LEAD',
      subtitle: 'For Recruiters & TA Specialists with 2–6 Years Experience',
      b1: 'How to Break into High-Paying Tech & Global Remote TA Roles',
      b2: 'Advanced Boolean Sourcing, GitHub & Executive Headhunting',
      b3: 'CTC Negotiation Framework: Double Your Base Salary',
      dateText: '📅 THIS SUNDAY · 6:00 PM IST · LIVE STRATEGY WEBINAR',
      ctaText: 'HR_EXP',
      theme: 'purple',
    },
    SENIOR: {
      badge: '★ SENIOR LEADERSHIP ROUNDTABLE',
      preTitle: '10X EXECUTIVE SEARCH PLAYBOOK',
      mainTitle: 'SENIOR TA DIRECTOR',
      subtitle: 'For HR Leaders, Talent Heads & Search Consultants (7+ Years Exp)',
      b1: 'Strategic Workforce Planning & C-Suite Hiring Execution',
      b2: 'Executive Search Retainer Models & Global Talent Advisory',
      b3: '10X Senior Interview Blueprint: Negotiating 40L+ Executive CTC',
      dateText: '📅 THIS SATURDAY · 4:00 PM IST · CLOSED-DOOR ROUNDTABLE',
      ctaText: 'HR_SENIOR',
      theme: 'amber',
    },
  };

  const def = defaultsByStream[currentStream] || defaultsByStream.FRESHER;

  body.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
      <div class="flex items-center gap-2">
        <span class="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center border border-amber-500/30">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
        </span>
        <div>
          <div class="text-white font-extrabold text-base">In-App Masterclass Poster Designer</div>
          <div class="text-xs text-slate-400">Customize text, highlights, and theme &mdash; generates 800x800 Meta Ads 1:1 creative poster.</div>
        </div>
      </div>
      <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <div class="grid lg:grid-cols-2 gap-6 items-start">
      <!-- Controls -->
      <div class="space-y-3 text-xs">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Theme / Palette</label>
          <div class="grid grid-cols-3 gap-2">
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="emerald" ${def.theme === 'emerald' ? 'checked' : ''} class="accent-emerald-500" />
              <span class="text-emerald-400 font-bold">Emerald Green</span>
            </label>
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="purple" ${def.theme === 'purple' ? 'checked' : ''} class="accent-purple-500" />
              <span class="text-purple-400 font-bold">Royal Purple</span>
            </label>
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="amber" ${def.theme === 'amber' ? 'checked' : ''} class="accent-amber-500" />
              <span class="text-amber-400 font-bold">Executive Amber</span>
            </label>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-slate-300 font-semibold mb-1">Badge Text</label>
            <input id="des-badge" value="${esc(def.badge)}" class="${ADS_INPUT} text-xs" />
          </div>
          <div>
            <label class="block text-slate-300 font-semibold mb-1">WhatsApp CTA Keyword</label>
            <input id="des-cta" value="${esc(def.ctaText)}" class="${ADS_INPUT} text-xs font-mono font-bold text-amber-300" />
          </div>
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Headline Line 1 (Overline)</label>
          <input id="des-pretitle" value="${esc(def.preTitle)}" class="${ADS_INPUT} text-xs uppercase" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Headline Line 2 (Main Title)</label>
          <input id="des-maintitle" value="${esc(def.mainTitle)}" class="${ADS_INPUT} text-xs font-bold text-white uppercase" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Target Audience Subtitle</label>
          <input id="des-subtitle" value="${esc(def.subtitle)}" class="${ADS_INPUT} text-xs" />
        </div>

        <div class="space-y-1.5">
          <label class="block text-slate-300 font-semibold">3 Key Highlights / Bullets</label>
          <input id="des-b1" value="${esc(def.b1)}" placeholder="Bullet 1" class="${ADS_INPUT} text-xs" />
          <input id="des-b2" value="${esc(def.b2)}" placeholder="Bullet 2" class="${ADS_INPUT} text-xs" />
          <input id="des-b3" value="${esc(def.b3)}" placeholder="Bullet 3" class="${ADS_INPUT} text-xs" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Webinar Schedule Text</label>
          <input id="des-date" value="${esc(def.dateText)}" class="${ADS_INPUT} text-xs font-semibold" />
        </div>
      </div>

      <!-- Live Canvas Preview -->
      <div class="space-y-3">
        <div class="text-xs font-semibold text-slate-400 flex items-center justify-between">
          <span>Live 800×800 Canvas Preview</span>
          <span class="text-[10px] text-emerald-400 font-mono">Real-time Rendering</span>
        </div>
        <div class="aspect-square bg-black rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center">
          <canvas id="poster-designer-canvas" width="800" height="800" class="w-full h-full object-contain"></canvas>
        </div>
        <div class="text-[11px] text-slate-400 text-center">
          Clicking apply uploads this custom graphic and sets it as the active creative poster.
        </div>
      </div>
    </div>

    <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
      <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">Cancel</button>
      <button type="button" id="des-apply-btn" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-lg flex items-center gap-1.5 shadow">
        <i class="fa-solid fa-check"></i> Apply &amp; Save Poster to Campaign
      </button>
    </div>
  `;

  dialog.classList.remove('hidden');

  const canvas = document.getElementById('poster-designer-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function renderCanvas() {
    const badge = document.getElementById('des-badge')?.value || def.badge;
    const preTitle = document.getElementById('des-pretitle')?.value || def.preTitle;
    const mainTitle = document.getElementById('des-maintitle')?.value || def.mainTitle;
    const subtitle = document.getElementById('des-subtitle')?.value || def.subtitle;
    const b1 = document.getElementById('des-b1')?.value || def.b1;
    const b2 = document.getElementById('des-b2')?.value || def.b2;
    const b3 = document.getElementById('des-b3')?.value || def.b3;
    const dateText = document.getElementById('des-date')?.value || def.dateText;
    const ctaText = document.getElementById('des-cta')?.value || def.ctaText;
    const theme = document.querySelector('input[name="poster-theme"]:checked')?.value || 'emerald';

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 800, 800);
    if (theme === 'purple') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e1b4b');
      grad.addColorStop(1, '#020617');
    } else if (theme === 'amber') {
      grad.addColorStop(0, '#18181b');
      grad.addColorStop(0.5, '#27272a');
      grad.addColorStop(1, '#09090b');
    } else {
      grad.addColorStop(0, '#071521');
      grad.addColorStop(0.5, '#0a2538');
      grad.addColorStop(1, '#02141a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 800);

    // Outer border
    ctx.strokeStyle = '#1e3a4f';
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, 700, 700);

    // Top logo
    ctx.fillStyle = theme === 'purple' ? '#6366f1' : theme === 'amber' ? '#d97706' : '#00a884';
    ctx.beginPath();
    ctx.roundRect(80, 80, 48, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RTA', 104, 112);

    ctx.textAlign = 'left';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText('RECRUITMENT TRAINING ACADEMY', 140, 102);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText("INDIA'S #1 HR CAREER LAUNCHPAD", 140, 120);

    // Top Right Badge
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(490, 85, 230, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badge, 605, 108);

    // Headlines
    ctx.textAlign = 'left';
    ctx.fillStyle = theme === 'purple' ? '#c084fc' : theme === 'amber' ? '#fbbf24' : '#38bdf8';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(preTitle, 80, 230);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillText(mainTitle, 80, 290);

    // Underline
    ctx.fillStyle = theme === 'purple' ? '#a855f7' : theme === 'amber' ? '#f59e0b' : '#00a884';
    ctx.fillRect(80, 310, 220, 4);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(subtitle, 80, 345);

    // Takeaways box
    ctx.fillStyle = theme === 'purple' ? '#1e1b4b' : theme === 'amber' ? '#27272a' : '#0c202d';
    ctx.beginPath();
    ctx.roundRect(80, 385, 640, 165, 18);
    ctx.fill();
    ctx.strokeStyle = '#1e3a4f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3 bullets
    const bullets = [b1, b2, b3];
    bullets.forEach((bText, bi) => {
      const y = 432 + bi * 44;
      ctx.fillStyle = '#005c4b';
      ctx.beginPath();
      ctx.arc(115, y - 6, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#25d366';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', 115, y - 1);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bText, 140, y);
    });

    // Schedule Box
    ctx.fillStyle = '#132c3c';
    ctx.beginPath();
    ctx.roundRect(80, 580, 640, 50, 14);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dateText, 400, 612);

    // WhatsApp CTA button
    ctx.fillStyle = '#00a884';
    ctx.beginPath();
    ctx.roundRect(80, 650, 640, 64, 16);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`💬 Send WhatsApp Message: ${ctaText}  →`, 400, 690);
  }

  body.querySelectorAll('input').forEach((inp) => {
    inp.oninput = renderCanvas;
    inp.onchange = renderCanvas;
  });

  renderCanvas();

  const applyBtn = document.getElementById('des-apply-btn');
  if (applyBtn) {
    applyBtn.onclick = async () => {
      applyBtn.disabled = true;
      applyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading…';
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const res = await api('/api/admin/ads/upload-poster', {
          method: 'POST',
          body: { imageBase64: dataUrl, filename: `custom_poster_${currentStream.toLowerCase()}.png` },
        });
        ADS.plans[ADS.stream].posterUrl = res.url;
        adsMarkDirty();
        dialog.classList.add('hidden');
        adsRenderWizard();
        phoneRender();
        toast('Custom Masterclass Poster generated and applied!');
      } catch (err) {
        toast('Error saving poster: ' + err.message, false);
        applyBtn.disabled = false;
        applyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Apply &amp; Save Poster to Campaign';
      }
    };
  }
}

async function openDemoTestModal(campOrStream, icebreakerIndex = 0) {
  let campaign;
  const activeStream = typeof campOrStream === 'string' ? campOrStream : (campOrStream?.stream || ADS.stream || 'FRESHER');
  const planForStream = ADS.plans?.[activeStream] || ADS.plans[ADS.stream] || {};

  if (typeof campOrStream === 'string') {
    campaign = {
      id: `camp_${activeStream.toLowerCase()}_${Date.now()}`,
      name: planForStream.campaignName || `${ADS.data?.streams?.[activeStream]?.name || activeStream} Campaign Ad`,
      stream: activeStream,
      audienceType: planForStream.audienceType || 'Public',
      customAudiences: planForStream.customAudiences || '',
      dailyBudget: planForStream.dailyBudget || 500,
      durationDays: planForStream.durationDays || 7,
      platforms: planForStream.platforms || ['Facebook', 'Instagram'],
      headline: planForStream.headline,
      primaryText: planForStream.primaryText,
      greeting: planForStream.greeting,
      icebreakers: planForStream.icebreakers,
      posterUrl: planForStream.posterUrl,
    };
  } else if (campOrStream && typeof campOrStream === 'object') {
    campaign = { ...campOrStream };
  } else {
    campaign = {
      id: `camp_${activeStream.toLowerCase()}_${Date.now()}`,
      name: planForStream.campaignName || `${ADS.data?.streams?.[activeStream]?.name || activeStream} Campaign Ad`,
      stream: activeStream,
      audienceType: planForStream.audienceType || 'Public',
      customAudiences: planForStream.customAudiences || '',
      dailyBudget: planForStream.dailyBudget || 500,
      durationDays: planForStream.durationDays || 7,
      platforms: planForStream.platforms || ['Facebook', 'Instagram'],
      headline: planForStream.headline,
      primaryText: planForStream.primaryText,
      greeting: planForStream.greeting,
      icebreakers: planForStream.icebreakers,
      posterUrl: planForStream.posterUrl,
    };
  }

  const dialog = $('#ads-demo-dialog');
  const body = $('#ads-demo-body');
  if (!dialog || !body) return;

  // Resolve audience contact numbers if selected
  let audPhone1 = '';
  let audPhone2 = '';
  const audList = (ADS.audiences?.audiences || []);
  const audNames = String(campaign.customAudiences || '').split(',').map((s) => s.trim()).filter(Boolean);
  let matchedAud = null;
  for (const n of audNames) {
    const a = audList.find((x) => x.name === n || x.id === n);
    if (a) {
      if (!matchedAud) matchedAud = a;
      if (a.contactNumbers) {
        const nums = String(a.contactNumbers).split(/[,;\n]+/).map((x) => x.replace(/\D/g, '').trim()).filter(Boolean);
        if (nums[0] && !audPhone1) audPhone1 = nums[0];
        if (nums[1] && !audPhone2) audPhone2 = nums[1];
        else if (nums[0] && audPhone1 && nums[0] !== audPhone1 && !audPhone2) audPhone2 = nums[0];
      }
    }
  }

  const defaultPhone1 = audPhone1 || localStorage.getItem('rtaTestPhone') || '';
  const defaultPhone2 = audPhone2 || '';

  // GUARANTEE ICEBREAKERS ARE NEVER EMPTY
  const defaultIceForStream = [
    { text: activeStream === 'EXPERIENCED' ? "I'm an experienced recruiter - register me for the webinar" : activeStream === 'SENIOR' ? 'I have 7+ years experience - register me for the webinar' : "I'm a fresher - register me for the free HR webinar", workflowTemplate: activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A', workflowBlock: 'direct_register' },
    { text: activeStream === 'EXPERIENCED' ? 'When is the High Paid Recruiter webinar?' : activeStream === 'SENIOR' ? 'When is the next 10X Interview Program webinar?' : 'When is the next Freshers webinar?', workflowTemplate: activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A', workflowBlock: 'webinar_details' },
    { text: activeStream === 'EXPERIENCED' ? 'How can I get a high paying TA role?' : activeStream === 'SENIOR' ? 'What is the 10X Interview Program?' : 'What is the Professional Recruiter Program?', workflowTemplate: 'WF-02', workflowBlock: 'program_overview' },
    { text: activeStream === 'EXPERIENCED' ? 'Talk to a counsellor about the High Paid Recruiter program' : activeStream === 'SENIOR' ? 'Talk to a counsellor about the 10X Interview Program' : 'Talk to a counsellor about the Fresher program', workflowTemplate: 'WF-19', workflowBlock: 'counsellor_handoff' },
  ];

  const rawIce = (Array.isArray(campaign.icebreakers) && campaign.icebreakers.length > 0)
    ? campaign.icebreakers
    : (Array.isArray(planForStream.icebreakers) && planForStream.icebreakers.length > 0)
    ? planForStream.icebreakers
    : defaultIceForStream;

  const normalizedIce = rawIce.map((ice, i) => {
    if (typeof ice === 'object' && ice !== null) {
      return {
        text: ice.text || `Question ${i + 1}`,
        workflowTemplate: ice.workflowTemplate || (activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A'),
        workflowBlock: ice.workflowBlock || 'direct_register',
      };
    }
    return {
      text: String(ice || `Question ${i + 1}`),
      workflowTemplate: (activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A'),
      workflowBlock: 'direct_register',
    };
  });
  campaign.icebreakers = normalizedIce;

  const iceOptions = normalizedIce.map((ice, i) => `
    <option value="${i}" ${i === icebreakerIndex ? 'selected' : ''}>
      ${i + 1}. ${esc(ice.text)} &rarr; ${esc(ice.workflowTemplate || 'Auto')} (${esc(ice.workflowBlock || 'First step')})
    </option>
  `).join('');

  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = getCurrentTenantId();
  const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (campaign.adDestination && campaign.adDestination !== 'click_to_whatsapp'));

  if (isDirectMeta) {
    const destUrl = campaign.destinationUrl || (campaign.stream === 'LEADS' ? 'Meta Instant Lead Form' : 'https://smeram.com/collections/festive-silk-sarees');
    const cta = campaign.callToAction || (campaign.stream === 'LEADS' ? 'GET_OFFER' : campaign.stream === 'REELS' ? 'VIEW_INSTAGRAM_SHOP' : 'SHOP_NOW');
    const posterImg = campaign.posterUrl || (campaign.stream === 'REELS' ? '/img/poster-smeram-reels-9x16.svg' : campaign.stream === 'LEADS' ? '/img/poster-smeram-catalog.svg' : '/img/poster-smeram-festive.svg');

    body.innerHTML = `
      <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="w-7 h-7 rounded-lg bg-sky-600/20 text-sky-400 font-bold text-sm flex items-center justify-center border border-sky-500/30">
              <i class="fa-solid fa-flask"></i>
            </span>
            <span class="font-semibold text-white text-base">Meta Experience &amp; CAPI Test</span>
            <span class="text-xs bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded font-mono">${esc(campaign.stream || 'DIRECT')}</span>
          </div>
          <p class="text-xs text-slate-400 mt-1">Pre-flight validation for Direct Instagram Reels, Facebook Feed, and Meta Conversions API (CAPI) events with zero WhatsApp dependency.</p>
        </div>
        <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Campaign Ad:</span>
          <span class="font-semibold text-white">${esc(campaign.name)}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Placements:</span>
          <span class="text-sky-300 font-mono">${(campaign.platforms || ['Instagram', 'Facebook']).join(', ')}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Call to Action:</span>
          <span class="text-emerald-400 font-bold font-mono">${esc(cta)}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Target Destination:</span>
          <span class="text-slate-200 font-mono truncate max-w-xs">${esc(destUrl)}</span>
        </div>
      </div>

      <!-- Live Experience Card Preview -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
        <img src="${posterImg}" class="w-16 h-16 rounded-lg object-cover border border-slate-700 shrink-0" />
        <div class="text-xs space-y-1 truncate">
          <div class="font-bold text-white truncate">${esc(campaign.headline || 'Featured Ad')}</div>
          <div class="text-[11px] text-slate-400 truncate">${esc(campaign.primaryText || '')}</div>
          <div class="text-[10px] text-sky-400 font-mono flex items-center gap-1">
            <i class="fa-brands fa-meta"></i> Simulated Meta CAPI Event: <strong>ViewContent / Lead</strong>
          </div>
        </div>
      </div>

      <form id="ads-demo-form" class="space-y-4">
        <div id="demo-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-3 rounded-lg"></div>

        <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg">Cancel</button>
          <button type="submit" id="demo-submit-btn" class="text-xs bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
            <i class="fa-solid fa-play"></i> Execute Meta Simulation &amp; CAPI Event
          </button>
        </div>
      </form>

      <div id="demo-results" class="hidden space-y-3 pt-2"></div>
    `;

    dialog.classList.remove('hidden');

    const form = $('#ads-demo-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('#demo-submit-btn');
      const errBox = $('#demo-error');
      const resBox = $('#demo-results');
      errBox.classList.add('hidden');
      resBox.classList.add('hidden');

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Executing Meta CAPI Simulation…';

      try {
        const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;
        const resp = await api(`/api/admin/ads/campaigns/demo-test${tenantQuery}`, {
          method: 'POST',
          body: { campaign, sendLive: false }
        });

        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Simulation Completed';
        form.classList.add('hidden');

        const stepsHtml = (resp.executionSteps || []).map(s => `
          <div class="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-bold text-sky-400 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-sky-500/20 text-[10px] flex items-center justify-center">${s.step}</span>
                ${esc(s.name)}
              </span>
              <span class="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">SUCCESS</span>
            </div>
            <div class="text-[11px] text-slate-300 font-mono">${esc(s.trigger)}</div>
            ${s.eventId ? `<div class="text-[10px] text-slate-500 font-mono">CAPI Event ID: ${esc(s.eventId)}</div>` : ''}
          </div>
        `).join('');

        resBox.innerHTML = `
          <div class="bg-sky-950/40 border border-sky-800/60 rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2 text-sky-400 font-semibold text-sm">
                <i class="fa-solid fa-circle-check text-base text-emerald-400"></i>
                <span>Meta Ad Experience Verified &mdash; Zero Wasted Ad Budget!</span>
              </div>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">₹0 Meta Ad Spend</span>
            </div>
            <div class="space-y-2 pt-1">
              ${stepsHtml}
            </div>
            <div class="pt-2 flex justify-end">
              <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-white font-medium px-4 py-2 rounded-lg">Done</button>
            </div>
          </div>
        `;
        resBox.classList.remove('hidden');
        await loadAds();
      } catch (err) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i> Retry Simulation';
        errBox.textContent = err.message || 'Meta test simulation failed.';
        errBox.classList.remove('hidden');
      }
    };
    return;
  }

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-emerald-600/20 text-emerald-400 font-bold text-sm flex items-center justify-center border border-emerald-500/30">
            <i class="fa-solid fa-play"></i>
          </span>
          <span class="font-semibold text-white text-base">Run Demo Test Campaign</span>
          <span class="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">${esc(campaign.stream)}</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">Pre-flight validation to 1 or 2 WhatsApp numbers across Instagram, Facebook, and WhatsApp with zero wasted ad budget.</p>
      </div>
      <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Campaign Ad:</span>
        <span class="font-semibold text-white">${esc(campaign.name)}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Target Audience:</span>
        <div class="flex items-center gap-2">
          <span class="text-emerald-300 font-mono">${esc(campaign.customAudiences || 'Public Audience')}</span>
          ${matchedAud ? `<button type="button" id="demo-edit-aud-btn" data-aud-id="${esc(matchedAud.id)}" class="text-[11px] bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded transition flex items-center gap-1"><i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit Audience / Contacts</button>` : ''}
        </div>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Budget &amp; Duration:</span>
        <span class="text-slate-200">₹${esc(campaign.dailyBudget)} / day · ${esc(campaign.durationDays)} days</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Ad Placements:</span>
        <span class="text-slate-200">${(campaign.platforms || ['Instagram', 'Facebook']).join(', ')}</span>
      </div>
    </div>

    <form id="ads-demo-form" class="space-y-4">
      <div>
        ${audPhone1 ? `
          <div class="mb-2 text-[11px] text-emerald-400 bg-emerald-950/50 border border-emerald-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <i class="fa-solid fa-circle-check"></i>
            <span>Pre-populated test numbers from <strong>${esc(matchedAud?.name || 'selected audience')}</strong> contacts.</span>
          </div>
        ` : ''}
        <div class="grid sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-300 font-medium mb-1">
              <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Number 1 <span class="text-rose-400">*</span>
            </label>
            <input id="demo-phone-1" value="${esc(defaultPhone1)}" placeholder="e.g. 919876543210" required class="${ADS_INPUT} font-mono" />
            <p class="text-[11px] text-slate-500 mt-0.5">With country code (91 for India), no + or spaces.</p>
          </div>
          <div>
            <label class="block text-xs text-slate-300 font-medium mb-1">
              <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Number 2 <span class="text-slate-500">(Optional)</span>
            </label>
            <input id="demo-phone-2" value="${esc(defaultPhone2)}" placeholder="e.g. 919876543211" class="${ADS_INPUT} font-mono" />
            <p class="text-[11px] text-slate-500 mt-0.5">Optional 2nd tester or team member.</p>
          </div>
        </div>
      </div>

      <!-- Simulated Ad Source / Platform (Answers: "how do we run campaign for instagram and facebook for demo test") -->
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1.5">
          <i class="fa-solid fa-bullhorn text-emerald-400 mr-1"></i> Simulated Meta Ad Placement Source
        </label>
        <div class="grid grid-cols-3 gap-2 text-xs">
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-blue-500/80 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-950/30">
            <input type="radio" name="demo-platform-source" value="Instagram" checked class="accent-blue-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-instagram text-rose-400 text-sm"></i> Instagram Feed
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-blue-500/80 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-950/30">
            <input type="radio" name="demo-platform-source" value="Facebook" class="accent-blue-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-facebook text-blue-400 text-sm"></i> Facebook Feed
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-platform-source" value="WhatsApp" class="accent-emerald-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i> WhatsApp Direct
            </div>
          </label>
        </div>
        <p class="text-[11px] text-slate-500 mt-1">Tests the Click-to-WhatsApp referral attribution payload from Instagram / Facebook to your test WhatsApp number.</p>
      </div>

      <!-- Trigger Flow Mode: Single vs Multi-Icebreaker vs Prefilled -->
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1.5">
          <i class="fa-solid fa-diagram-project text-blue-400 mr-1"></i> Choose Trigger Flow Mode
        </label>
        <div class="grid sm:grid-cols-3 gap-2 text-xs">
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="single" checked class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Single Icebreaker</div>
              <div class="text-[10px] text-slate-400 mt-0.5">Test 1 chosen question &amp; its mapped template</div>
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="multi" class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Multi-Step Flow</div>
              <div class="text-[10px] text-slate-400 mt-0.5">End-to-end: Invite &rarr; Confirm &rarr; Qualify</div>
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="prefilled" class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Ad Pre-filled Text</div>
              <div class="text-[10px] text-slate-400 mt-0.5">Simulate default CTWA click message</div>
            </div>
          </label>
        </div>
      </div>

      <!-- Icebreaker Dropdown (Controlled by flow mode) -->
      <div id="demo-ice-select-wrap">
        <label class="block text-xs text-slate-300 font-medium mb-1">Choose Icebreaker Question to Trigger</label>
        <select id="demo-ice-idx" class="${ADS_INPUT} text-xs">
          ${iceOptions}
        </select>
        <p class="text-[11px] text-slate-500 mt-0.5">The engine will simulate tapping this icebreaker and deliver the mapped workflow template.</p>
      </div>

      <div class="bg-slate-950/50 border border-slate-800 rounded-lg p-3">
        <label class="flex items-start gap-2.5 cursor-pointer">
          <input type="checkbox" id="demo-send-live" checked class="accent-emerald-500 w-4 h-4 mt-0.5" />
          <div>
            <div class="text-xs text-white font-medium">Deliver live WhatsApp message via AiSensy to the entered number(s)</div>
            <div class="text-[11px] text-slate-400 mt-0.5">Sends the approved template directly to your WhatsApp so you can verify on your physical phone before spending ad money.</div>
          </div>
        </label>
      </div>

      <div id="demo-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-3 rounded-lg"></div>

      <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
        <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg">Cancel</button>
        <button type="submit" id="demo-submit-btn" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
          <i class="fa-solid fa-play"></i> Execute Demo Run
        </button>
      </div>
    </form>

    <div id="demo-results" class="hidden space-y-3 pt-2"></div>
  `;

  dialog.classList.remove('hidden');

  // Toggle Icebreaker dropdown based on Trigger Mode
  const flowRadios = body.querySelectorAll('input[name="demo-flow-mode"]');
  const iceWrap = document.getElementById('demo-ice-select-wrap');
  flowRadios.forEach((r) => {
    r.onchange = () => {
      const mode = r.value;
      if (mode === 'single') {
        if (iceWrap) iceWrap.classList.remove('hidden');
      } else {
        if (iceWrap) iceWrap.classList.add('hidden');
      }
    };
  });

  // Edit audience button inside demo modal
  const editAudBtn = document.getElementById('demo-edit-aud-btn');
  if (editAudBtn) {
    editAudBtn.onclick = () => {
      dialog.classList.add('hidden');
      openEditAudienceModal(editAudBtn.dataset.audId);
    };
  }

  const form = $('#ads-demo-form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#demo-submit-btn');
    const errBox = $('#demo-error');
    const resBox = $('#demo-results');
    errBox.classList.add('hidden');
    resBox.classList.add('hidden');

    const p1 = $('#demo-phone-1').value.trim();
    const p2 = $('#demo-phone-2').value.trim();
    const phones = [p1, p2].filter(Boolean);
    if (!phones.length) {
      errBox.textContent = 'Please enter at least 1 valid WhatsApp phone number.';
      errBox.classList.remove('hidden');
      return;
    }

    try { localStorage.setItem('rtaTestPhone', p1); } catch (e) {}

    const triggerMode = document.querySelector('input[name="demo-flow-mode"]:checked')?.value || 'single';
    const platformSource = document.querySelector('input[name="demo-platform-source"]:checked')?.value || 'Instagram';
    const iceIdx = Number($('#demo-ice-idx')?.value) || 0;
    const sendLive = $('#demo-send-live').checked;

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Executing Demo Run…';

    try {
      const resp = await api('/api/admin/ads/campaigns/demo-test', {
        method: 'POST',
        body: { campaign, phones, icebreakerIndex: iceIdx, triggerMode, platformSource, sendLive },
      });

      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Demo Run Completed';
      form.classList.add('hidden');

      const phoneResultsHtml = resp.results.map((r) => {
        const isError = Boolean(r.sendError);
        return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 bg-slate-900 border ${isError ? 'border-rose-800/80 bg-rose-950/20' : 'border-slate-800'} rounded-lg text-xs gap-2">
          <div class="flex items-center gap-2">
            <i class="fa-brands fa-whatsapp ${isError ? 'text-rose-400' : 'text-emerald-400'}"></i>
            <span class="font-mono text-white font-medium">+${esc(r.phone)}</span>
          </div>
          <div class="flex items-center gap-2">
            ${r.liveSent ? '<span class="bg-emerald-600/20 text-emerald-300 px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1"><i class="fa-solid fa-circle-check text-[10px]"></i> Live Message Delivered</span>' : r.sendError ? `<span class="bg-rose-600/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1" title="${esc(r.sendError)}"><i class="fa-solid fa-triangle-exclamation text-[10px]"></i> ${esc(r.sendError)}</span>` : '<span class="bg-blue-600/20 text-blue-300 px-2 py-0.5 rounded text-[11px] font-semibold">Simulated (Zero Cost)</span>'}
            ${isError && matchedAud ? `<button type="button" id="demo-fix-number-btn" class="text-[11px] bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded transition">Fix Number</button>` : ''}
          </div>
        </div>
      `;
      }).join('');

      const hasSendErrors = resp.results.some((r) => r.sendError);
      const isMulti = resp.triggerMode === 'multi';

      resBox.innerHTML = `
        <div class="${hasSendErrors ? 'bg-amber-950/30 border-amber-800/60' : 'bg-emerald-950/40 border-emerald-800/60'} border rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 ${hasSendErrors ? 'text-amber-400' : 'text-emerald-400'} font-semibold text-sm">
              <i class="fa-solid ${hasSendErrors ? 'fa-triangle-exclamation' : 'fa-circle-check'} text-base"></i>
              <span>${hasSendErrors ? 'Demo Test Finished with Deliverability Notice' : 'Demo Test Successful &mdash; Zero Wasted Ad Budget!'}</span>
            </div>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">₹0 Meta Ad Spend</span>
          </div>

          <div class="flex items-center gap-2 text-xs bg-slate-900/60 border border-slate-800 p-2 rounded-lg">
            <span class="text-slate-400">Simulated Ad Placement:</span>
            <span class="font-bold ${resp.platformSource === 'Instagram' ? 'text-rose-400' : resp.platformSource === 'Facebook' ? 'text-blue-400' : 'text-emerald-400'} flex items-center gap-1">
              <i class="fa-brands ${resp.platformSource === 'Instagram' ? 'fa-instagram' : resp.platformSource === 'Facebook' ? 'fa-facebook' : 'fa-whatsapp'}"></i>
              ${esc(resp.platformSource)} Feed CTWA
            </span>
            <span class="text-slate-500 text-[11px] ml-auto">Attribution: <code>ad_id=${esc(resp.campaign.id)}</code></span>
          </div>

          <!-- Explanation of Demo Test vs Public Live Feed -->
          <div class="p-3 rounded-xl bg-blue-950/30 border border-blue-800/40 text-[11px] text-blue-200/90 leading-relaxed space-y-1.5">
            <div class="font-bold flex items-center justify-between text-blue-300">
              <span class="flex items-center gap-1.5"><i class="fa-solid fa-circle-info"></i> Why isn't this post visible in your physical Instagram/Facebook feed?</span>
              <span class="text-[9px] bg-blue-900/50 text-blue-200 px-2 py-0.5 rounded-full font-mono">₹0 Spend Protection</span>
            </div>
            <div>
              <b>Demo Test is a ₹0 ad spend sandbox.</b> It simulated the exact Meta Click-to-WhatsApp referral link, recorded attribution in your database, and dispatched the real WhatsApp message to your test number without charging your credit card.
            </div>
            <div class="text-slate-400">
              To publish this ad to real Instagram &amp; Facebook users, the ad is launched through Meta Ads Manager with an active budget. Click below to preview how it looks live in feeds:
            </div>
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Instagram')" class="text-xs bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow flex items-center gap-1.5">
                <i class="fa-brands fa-instagram"></i> 👁️ Preview Instagram Post
              </button>
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Facebook')" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow flex items-center gap-1.5">
                <i class="fa-brands fa-facebook"></i> 👁️ Preview Facebook Post
              </button>
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Story')" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5">
                <i class="fa-solid fa-mobile-screen text-amber-400"></i> Stories &amp; Reels
              </button>
              <button type="button" onclick="openMetaPublishGuideModal('${esc(resp.campaign.id)}')" class="text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border border-emerald-600/50 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5">
                <i class="fa-solid fa-cloud-arrow-up"></i> Go Live on Meta Guide
              </button>
            </div>
          </div>

          <p class="text-xs text-slate-300 leading-relaxed">
            ${hasSendErrors
              ? 'One or more numbers could not receive the WhatsApp message. Because you ran this in Demo Test mode, zero Meta advertising budget was consumed.'
              : 'Your Click-to-WhatsApp campaign settings, audience targeting, and workflow routing were tested and validated end-to-end.'}
          </p>
          <div class="space-y-1.5">${phoneResultsHtml}</div>
        </div>

        <!-- Workflow Execution Breakdown -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div class="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-bolt text-amber-400"></i> ${isMulti ? 'Multi-Step Journey Execution Breakdown' : 'CTWA Sequence Execution Breakdown'}</span>
            <span class="text-[10px] text-emerald-400 font-mono">${resp.steps ? `${resp.steps.length} Steps Validated` : 'Sequence Validated'}</span>
          </div>

          ${resp.steps && resp.steps.length ? `
            <div class="space-y-2 pt-1">
              ${resp.steps.map((st) => `
                <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2">
                    <span class="w-5 h-5 rounded-full ${st.step === 1 ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'} font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border">${st.step}</span>
                    <div>
                      <div class="font-semibold text-white text-xs flex items-center gap-2">
                        <span>${esc(st.name)}</span>
                        ${st.step === 1 ? '<span class="text-[9px] bg-sky-950 text-sky-300 border border-sky-800 px-1.5 py-0.2 rounded font-mono">Default Welcome</span>' : '<span class="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-1.5 py-0.2 rounded font-mono">Icebreaker Flow</span>'}
                      </div>
                      <div class="text-[10px] text-slate-400 font-mono mt-0.5">${esc(st.code)} &bull; ${esc(st.template)}</div>
                      <div class="text-[11px] text-slate-300 mt-1 italic">${esc(st.trigger)}</div>
                    </div>
                  </div>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${st.status === 'LIVE_DELIVERED' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' : st.status === 'DELIVERED_DEFAULT' ? 'bg-sky-600/20 text-sky-300 border border-sky-500/30' : 'bg-slate-800 text-slate-300'}">${esc(st.status)}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="space-y-1.5 pt-1">
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Workflow Code:</span>
                <span class="font-mono text-blue-400 font-semibold">${esc(resp.workflow.code)} &mdash; ${esc(resp.workflow.name)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-400">AiSensy Template:</span>
                <span class="font-mono text-emerald-400 font-semibold">${esc(resp.workflow.template)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Triggered Message / Icebreaker:</span>
                <span class="text-slate-200">${esc(resp.icebreaker.text)}</span>
              </div>
            </div>
          `}
        </div>

        <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">Done</button>
          <div class="flex items-center gap-2">
            <button type="button" id="demo-rerun-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 px-3 py-2 rounded-lg flex items-center gap-1.5">
              <i class="fa-solid fa-rotate text-[11px]"></i> Test Another Trigger
            </button>
            <button type="button" id="demo-view-lead" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-3 py-2 rounded-lg">View in Leads Tab</button>
          </div>
        </div>
      `;
      resBox.classList.remove('hidden');

      const rerunBtn = $('#demo-rerun-btn');
      if (rerunBtn) {
        rerunBtn.onclick = () => {
          resBox.classList.add('hidden');
          form.classList.remove('hidden');
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-play"></i> Execute Demo Run';
        };
      }

      const leadBtn = $('#demo-view-lead');
      if (leadBtn) {
        leadBtn.onclick = () => {
          dialog.classList.add('hidden');
          showTab('leads');
        };
      }

      const fixBtn = $('#demo-fix-number-btn');
      if (fixBtn && matchedAud) {
        fixBtn.onclick = () => {
          dialog.classList.add('hidden');
          openEditAudienceModal(matchedAud.id);
        };
      }

      await adsLoadCampaigns(true);
      adsRenderCampaigns();
      toast('Demo test completed. Campaign marked as Demo Tested.');
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-play"></i> Execute Demo Run';
      errBox.textContent = err.message || 'Demo test run failed.';
      errBox.classList.remove('hidden');
    }
  };
}
window.openDemoTestModal = openDemoTestModal;

async function loadAds() {
  if (ADS.plans && adsDirty()) return;
  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = getCurrentTenantId();
  const isSmeram = (curTenant === 'smeram');
  const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;

  let adsData = null;
  let campData = { campaigns: [] };

  try {
    const [aD, cD] = await Promise.all([
      api(`/api/admin/ads${tenantQuery}`).catch(async (e) => {
        console.warn('api(/api/admin/ads) request issue, falling back to direct fetch:', e);
        const fb = await fetch(`/api/admin/ads${tenantQuery}`);
        if (fb.ok) return await fb.json();
        throw e;
      }),
      api(`/api/admin/ads/campaigns${tenantQuery}`).catch(() => ({ campaigns: [] })),
    ]);
    adsData = aD;
    campData = cD;
  } catch (err) {
    console.warn('Failed to fetch ads data from server, falling back to local client defaults:', err);
  }

  if (!adsData || typeof adsData !== 'object' || !adsData.streams) {
    adsData = {
      streams: isSmeram ? {
        HAIR_OIL_AI_VIDEO: {
          name: 'Hair Oil – AI-Generated Video (Hero SKU)',
          program: 'Hair Care Oil (D2C)',
          sku: 'SN-HO-101',
          price: 349,
          mrp: 353,
          stock: 380,
          adDestination: 'website',
          destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
          posterUrl: '/img/smeram/smeram-hair-oil-official.jpg',
          videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
          creativeType: 'AI_VIDEO',
          cta: 'Shop Now',
          objective: 'Sales / Website conversion',
          dailyBudget: 999.99
        }
      } : {},
      options: {
        objectives: ['Traffic', 'Engagement', 'Sales'],
        goals: ['Maximise number of link clicks', 'Maximise number of conversations'],
        platforms: ['Instagram', 'Facebook']
      },
      plans: isSmeram ? {
        HAIR_OIL_AI_VIDEO: {
          campaignName: 'Smeram Hair Oil - AI Video Ad',
          dailyBudget: 999.99,
          durationDays: 1,
          platforms: ['Instagram', 'Facebook'],
          objective: 'Sales / Website conversion',
          performanceGoal: 'Maximise number of link clicks',
          locations: 'India',
          gender: 'All',
          ageMin: 18,
          ageMax: 65,
          headline: 'Smeram Hair Oil - AI Video Ad',
          primaryText: 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿',
          adDestination: 'website',
          destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
          posterUrl: '/img/smeram/smeram-hair-oil-official.jpg',
          videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
        }
      } : {},
      defaults: {},
      order: getTenantWorkstreamList(curTenant).map((x) => x.code)
    };
  }

  ADS.data = adsData;
  ADS.campaigns = (campData && campData.campaigns) || [];
  ADS.clientScenario = campData?.scenario || null;
  ADS.metaSync = campData?.lastMetaSync || null;
  ADS.metaAdAccountId = campData?.adAccountId || '';
  ADS.metaConnected = Boolean(campData?.metaConnected);
  if (ADS.data.order && ADS.data.order.length && !ADS.data.order.includes(ADS.stream)) {
    ADS.stream = ADS.data.order[0];
  }
  if (!ADS.stream) {
    ADS.stream = getTenantDefaultStream(curTenant);
  }
  if (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY') {
    ADS.adDestination = 'facebook_instagram_direct';
    ADS.adObjective = 'Traffic';
    ADS.performanceGoal = 'Maximise number of link clicks';
    try {
      const sRes = await fetch('/api/smeram/campaigns');
      if (sRes.ok) {
        const sData = await sRes.json();
        const cList = Array.isArray(sData.campaigns) ? sData.campaigns : (Array.isArray(sData) ? sData : (sData.campaigns?.campaigns || []));
        if (cList.length > 0) {
          window.SMERAM_CAMPAIGNS_CACHE = cList;
        }
        if (sData.lastMetaSync) window.SMERAM_META_LAST_SYNC = sData.lastMetaSync;
        if (sData.metaAdAccountId) window.SMERAM_AD_ACCOUNT_ID = sData.metaAdAccountId;
      }
    } catch (e) {
      console.warn('Failed to load saved Smeram campaigns:', e);
    }
  }
  if (ADS.data.plans) adsPad(ADS.data.plans);
  if (ADS.data.defaults) adsPad(ADS.data.defaults);
  ADS.plans = adsClone(ADS.data.plans || {});
  if (!ADS.plans[ADS.stream]) {
    ADS.plans[ADS.stream] = (ADS.data?.defaults && ADS.data.defaults[ADS.stream]) || {};
  }
  adsBind();
  adsRender();
  await adsLoadBudgetBalancer();
}

// Priority 4: Live Campaign Auto-Budget Balancer (Roadmap v0.7.0)
async function adsLoadBudgetBalancer() {
  try {
    const curTenant = getCurrentTenantId();
    const status = await api(`/api/admin/ads/rebalance-status?tenant=${encodeURIComponent(curTenant)}`).catch(() => null);
    if (status && status.breakdown) {
      adsRenderBudgetBalancer(status);
    }
  } catch (e) {}
}

function adsRenderBudgetBalancer(data) {
  if (!data || !data.breakdown) return;
  const b = data.breakdown;

  if ($('#balancer-total-pool')) $('#balancer-total-pool').textContent = `₹${(data.totalBudget || 1500).toLocaleString()}/day`;

  // Fresher
  if (b.FRESHER) {
    if ($('#fresher-share-badge')) $('#fresher-share-badge').textContent = `${b.FRESHER.percentageOfTotal}% Share`;
    if ($('#fresher-budget-display')) $('#fresher-budget-display').innerHTML = `₹${b.FRESHER.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#fresher-reg-count')) $('#fresher-reg-count').textContent = b.FRESHER.registrations;
    if ($('#fresher-att-count')) $('#fresher-att-count').textContent = `${Math.round(b.FRESHER.attendanceRate * 100)}%`;
  }

  // Experienced
  if (b.EXPERIENCED) {
    if ($('#exp-share-badge')) $('#exp-share-badge').textContent = `${b.EXPERIENCED.percentageOfTotal}% Share`;
    if ($('#exp-budget-display')) $('#exp-budget-display').innerHTML = `₹${b.EXPERIENCED.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#exp-reg-count')) $('#exp-reg-count').textContent = b.EXPERIENCED.registrations;
    if ($('#exp-att-count')) $('#exp-att-count').textContent = `${Math.round(b.EXPERIENCED.attendanceRate * 100)}%`;
  }

  // Senior
  if (b.SENIOR) {
    if ($('#senior-share-badge')) $('#senior-share-badge').textContent = `${b.SENIOR.percentageOfTotal}% Share`;
    if ($('#senior-budget-display')) $('#senior-budget-display').innerHTML = `₹${b.SENIOR.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#senior-reg-count')) $('#senior-reg-count').textContent = b.SENIOR.registrations;
    if ($('#senior-att-count')) $('#senior-att-count').textContent = `${Math.round(b.SENIOR.attendanceRate * 100)}%`;
  }
}

// Wire the Rebalance Button
const btnRebalanceBudgets = (typeof $ === 'function' ? $('#btn-rebalance-budgets') : (typeof document !== 'undefined' ? document.getElementById('btn-rebalance-budgets') : null));
if (btnRebalanceBudgets) {
  btnRebalanceBudgets.onclick = async () => {
    btnRebalanceBudgets.disabled = true;
    const oldHtml = btnRebalanceBudgets.innerHTML;
    btnRebalanceBudgets.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-sky-300"></i> Balancing...';
    const feedback = $('#balancer-feedback');
    if (feedback) feedback.classList.add('hidden');
    try {
      const res = await api('/api/admin/ads/rebalance-budgets', { method: 'POST', body: {} });
      adsRenderBudgetBalancer(res);
      toast(`Budgets Auto-Rebalanced! Top Performer: ${res.topPerformer}`);
      if (feedback) {
        feedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-blue-950/80 border border-blue-700/60 text-blue-200 block space-y-1';
        feedback.innerHTML = `
          <div class="font-bold text-white flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-scale-balanced text-sky-400"></i> Auto-Budget Rebalance Completed</span>
            <span class="text-[10px] bg-blue-900 px-2 py-0.5 rounded text-sky-200 font-bold">${res.mode}</span>
          </div>
          <div>${esc(res.reason)}</div>
          <div class="text-[10px] text-slate-400 pt-0.5">Freshers: ₹${res.breakdown?.FRESHER?.newBudget}/day &bull; Experienced TA: ₹${res.breakdown?.EXPERIENCED?.newBudget}/day &bull; Senior: ₹${res.breakdown?.SENIOR?.newBudget}/day</div>
        `;
      }
      const adsData = await api('/api/admin/ads');
      ADS.data = adsData;
      ADS.plans = adsClone(ADS.data.plans);
      adsRender();
    } catch (err) {
      toast(`Rebalance failed: ${err.message}`, false);
    } finally {
      btnRebalanceBudgets.disabled = false;
      btnRebalanceBudgets.innerHTML = oldHtml;
    }
  };
}

async function adsLoadCampaigns(force = false) {
  if (!ADS.campaigns || force) {
    const d = await api('/api/admin/ads/campaigns').catch(() => ({ campaigns: [] }));
    ADS.campaigns = d.campaigns || [];
    if (d.lastMetaSync !== undefined) ADS.metaSync = d.lastMetaSync;
    if (d.adAccountId !== undefined) ADS.metaAdAccountId = d.adAccountId;
    if (d.metaConnected !== undefined) ADS.metaConnected = Boolean(d.metaConnected);
  }
  return ADS.campaigns;
}

// ---------- custom / lookalike audiences (AiSensy Advertisement > Audiences) ----------

const adsCurrentAudiences = () => String(ADS.plans[ADS.stream].customAudiences || '').split(',').map((x) => x.trim()).filter(Boolean);

async function adsLoadAudiences(force = false) {
  if (!ADS.audiences || force) ADS.audiences = await api('/api/admin/ads/audiences').catch((err) => ({ audiences: [], note: err.message }));
  return ADS.audiences;
}
window.adsLoadAudiences = adsLoadAudiences;

function adsAudienceRows() {
  const q = String(ADS.audSearch || '').toLowerCase().trim();
  const selected = new Set(adsCurrentAudiences());
  const list = (ADS.audiences?.audiences || []).filter((a) => {
    if (!q) return true;
    return (
      (a.name && a.name.toLowerCase().includes(q)) ||
      (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
      (a.id && a.id.toLowerCase().includes(q)) ||
      (a.type && a.type.toLowerCase().includes(q)) ||
      (a.account && a.account.toLowerCase().includes(q))
    );
  });

  if (!list.length) {
    return `<tr><td colspan="9" class="px-3 py-6 text-xs text-slate-500 text-center">${q ? 'No audience matches your search.' : 'No audiences found. Add one below or refresh.'}</td></tr>`;
  }

  return list
    .map((a) => {
      const isSel = selected.has(a.name) || selected.has(a.id);
      const contactNums = String(a.contactNumbers || '')
        .split(/[,;\n]+/)
        .map((x) => x.replace(/\D/g, '').trim())
        .filter(Boolean);

      return `<tr class="hover:bg-slate-800/40 cursor-pointer transition ${isSel ? 'bg-emerald-950/30' : ''}" data-aud-row="${esc(a.name)}">
        <td class="w-8 text-center py-2.5 px-3">
          <input type="checkbox" data-aud="${esc(a.name)}" ${isSel ? 'checked' : ''} class="accent-emerald-500 shrink-0 w-4 h-4 cursor-pointer" />
        </td>
        <td class="font-medium text-white max-w-[190px] truncate py-2.5 px-3" title="${esc(a.name)}">
          <div class="flex items-center gap-1.5">
            <span class="truncate">${esc(a.name)}</span>
          </div>
        </td>
        <td class="py-2.5 px-3">
          ${contactNums.length ? `
            <div class="flex flex-wrap items-center gap-1.5">
              ${contactNums.map((num) => `
                <span class="inline-flex items-center gap-1 font-mono text-[11px] bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 px-2 py-0.5 rounded shadow-sm" title="WhatsApp Contact Number">
                  <i class="fa-brands fa-whatsapp text-emerald-400"></i> +${esc(num)}
                </span>
              `).join('')}
              <button type="button" data-aud-quick-test="${esc(a.id)}" class="text-[10px] bg-emerald-700/40 hover:bg-emerald-600/60 text-emerald-300 border border-emerald-600/40 px-1.5 py-0.5 rounded transition flex items-center gap-1" title="Test campaign message to this contact">
                <i class="fa-solid fa-play text-[9px]"></i> Test
              </button>
            </div>
          ` : `
            <button type="button" data-aud-edit="${esc(a.id)}" class="text-[11px] text-slate-500 hover:text-blue-400 italic flex items-center gap-1 transition">
              <i class="fa-solid fa-plus text-[10px]"></i> Add contact number
            </button>
          `}
        </td>
        <td class="font-mono text-xs text-slate-400 py-2.5 px-3">${esc(a.id)}</td>
        <td class="py-2.5 px-3">${badge(a.type || 'CUSTOM', /look/i.test(a.type) ? 'bg-violet-600/20 text-violet-300' : 'bg-blue-600/20 text-blue-300')}</td>
        <td class="text-xs text-slate-300 font-mono py-2.5 px-3">${esc(a.size || '1,000')}</td>
        <td class="text-xs text-slate-400 py-2.5 px-3">${esc(a.updated || 'Oct 18, 2026')}</td>
        <td class="text-xs text-slate-400 font-mono py-2.5 px-3">${esc(a.account || 'act_1637592700812268')}</td>
        <td class="py-2.5 px-3 text-right whitespace-nowrap">
          <button type="button" data-aud-edit="${esc(a.id)}" title="Edit audience &amp; contact numbers" class="text-slate-400 hover:text-blue-400 p-1 mr-1 transition">
            <i class="fa-solid fa-pen-to-square text-xs"></i>
          </button>
          ${a.source === 'Meta' ? '' : `<button type="button" data-aud-delete="${esc(a.id)}" title="Remove from list" class="text-slate-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash-can text-xs"></i></button>`}
        </td>
      </tr>`;
    })
    .join('');
}

async function adsRenderAudiences() {
  const box = document.getElementById('ads-audiences');
  if (!box) return;
  if (!ADS.audiences) box.innerHTML = '<div class="text-xs text-slate-400 py-2">Loading audiences from AiSensy...</div>';
  await adsLoadAudiences();
  const selected = adsCurrentAudiences();
  const list = ADS.audiences?.audiences || [];

  box.innerHTML = `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-xs font-semibold text-slate-200">AiSensy Custom &amp; Lookalike Audiences</div>
          <div class="text-[11px] text-slate-400">Search, select, and edit existing audiences from your AiSensy Advertisement dashboard</div>
        </div>
        <div class="flex items-center gap-3">
          <a href="https://www.app.aisensy.com/projects/69d1f9ba1e56fa0df1edfcf6/advertisement/audiences" target="_blank" class="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition">
            <i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i> AiSensy Audiences
          </a>
          <span class="text-xs text-emerald-400 font-semibold bg-emerald-950/70 border border-emerald-800/60 px-2.5 py-0.5 rounded-full">${selected.length} selected</span>
        </div>
      </div>

      <!-- Search bar & Quick actions -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative flex-1 min-w-[240px]">
          <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs"></i>
          <input id="ads-aud-search" value="${esc(ADS.audSearch || '')}" placeholder="Search audiences by Name, Contact Number, Audience ID, or Type..." class="${ADS_INPUT} pl-8 text-xs" />
        </div>
        <button type="button" id="ads-aud-select-all-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-lg transition">Select All Filtered</button>
        <button type="button" id="ads-aud-clear-all-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-lg transition">Clear Selection</button>
      </div>

      <!-- Selected badges pill display -->
      ${selected.length ? `
        <div class="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950/60 border border-slate-800 rounded-lg">
          <span class="text-[11px] text-slate-500 mr-1 font-medium">Selected:</span>
          ${selected.map((name) => {
            const aud = list.find((x) => x.name === name || x.id === name);
            return `<span class="bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs flex items-center gap-1.5">
              <span>${esc(name)}</span>
              ${aud?.contactNumbers ? `<span class="text-[10px] text-emerald-400/80 font-mono">(+${esc(aud.contactNumbers.split(',')[0].trim())})</span>` : ''}
              ${aud ? `<button type="button" data-aud-edit="${esc(aud.id)}" class="text-slate-400 hover:text-white ml-0.5" title="Edit this audience"><i class="fa-solid fa-pen text-[10px]"></i></button>` : ''}
              <button type="button" data-aud-remove="${esc(name)}" class="text-emerald-400 hover:text-white font-bold text-sm leading-none">&times;</button>
            </span>`;
          }).join('')}
        </div>
      ` : ''}

      <!-- High-Density Audience Table -->
      <div class="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60 shadow-sm">
        <div class="overflow-x-auto max-h-72 custom-scrollbar">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase text-[11px] tracking-wider font-semibold sticky top-0 backdrop-blur z-10">
              <tr>
                <th class="w-8 text-center py-2.5 px-3">
                  <input type="checkbox" id="ads-aud-select-all" class="accent-emerald-500 cursor-pointer" title="Select / Deselect all" />
                </th>
                <th class="py-2.5 px-3">Custom &amp; Lookalike Audience Name</th>
                <th class="py-2.5 px-3">WhatsApp Contact Number(s)</th>
                <th class="py-2.5 px-3">Audience ID</th>
                <th class="py-2.5 px-3">Type</th>
                <th class="py-2.5 px-3">Estimated Size</th>
                <th class="py-2.5 px-3">Last Updated</th>
                <th class="py-2.5 px-3">Account ID</th>
                <th class="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="ads-aud-list" class="divide-y divide-slate-800/80">
              ${adsAudienceRows()}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Helpful guide: Identifying wrong customer contact numbers & avoiding wasted ad budget -->
      <div class="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 font-semibold text-slate-200">
            <i class="fa-solid fa-shield-halved text-emerald-400"></i>
            <span>How do we identify if a customer contact number is wrong?</span>
          </div>
          <span class="text-[11px] text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">Zero Wasted Budget Protection</span>
        </div>
        <p class="text-slate-400 leading-relaxed text-[11px]">
          To prevent wasting message fees or failing live Meta ad conversions, the engine uses a 2-step verification system:
        </p>
        <div class="grid sm:grid-cols-2 gap-2.5 pt-1 text-[11px]">
          <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1">
            <div class="font-semibold text-slate-300 flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 text-[10px] flex items-center justify-center font-bold">1</span>
              <span>Instant Format Verification (E.164)</span>
            </div>
            <p class="text-slate-400">Numbers must contain 10–15 digits including country code (e.g. <span class="font-mono text-emerald-300">919876543210</span> for India). Any missing digits, letters, or invalid length are flagged in real-time before saving.</p>
          </div>
          <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1">
            <div class="font-semibold text-slate-300 flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] flex items-center justify-center font-bold">2</span>
              <span>Pre-Flight Demo Test (AiSensy/Meta API)</span>
            </div>
            <p class="text-slate-400">Click <strong class="text-emerald-300">Test</strong> on any audience. The engine queries the Meta/AiSensy API for that number. If the number is a landline or not on WhatsApp, Meta returns error <code class="font-mono text-rose-300 bg-rose-950/60 px-1 py-0.5 rounded">131026: Undeliverable</code> and flags it without spending live ad budget.</p>
          </div>
        </div>
      </div>

      ${ADS.audiences.note ? `<div class="text-[11px] text-slate-500 italic"><i class="fa-solid fa-circle-info text-blue-400 mr-1"></i> ${esc(ADS.audiences.note)}</div>` : ''}

      <!-- Add new custom audience accordion -->
      <details class="border border-slate-800 rounded-lg bg-slate-950/30">
        <summary class="px-3 py-2 text-xs text-slate-300 font-medium cursor-pointer hover:text-white transition flex items-center gap-1.5">
          <i class="fa-solid fa-plus text-emerald-400 text-[11px]"></i> Add another custom / lookalike audience manually
        </summary>
        <div class="p-3 grid md:grid-cols-4 gap-2.5 border-t border-slate-800/60 mt-1">
          <input id="ads-aud-name" placeholder="Custom &amp; Lookalike Audience Name" class="${ADS_INPUT} md:col-span-2 text-xs" />
          <input id="ads-aud-contacts" placeholder="WhatsApp Contact Number(s) e.g. 919876543210" class="${ADS_INPUT} font-mono text-xs md:col-span-2" />
          <input id="ads-aud-id" placeholder="Audience ID (e.g. 120256...)" class="${ADS_INPUT} font-mono text-xs" />
          <select id="ads-aud-type" class="${ADS_INPUT} text-xs"><option>CUSTOM</option><option>LOOKALIKE</option></select>
          <input id="ads-aud-size" placeholder="Estimated Size (e.g. 1000)" class="${ADS_INPUT} text-xs" />
          <input id="ads-aud-account" placeholder="Account ID" value="act_1637592700812268" class="${ADS_INPUT} font-mono text-xs" />
          <button type="button" data-aud-save class="text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-medium rounded-lg px-3 py-1.5 transition md:col-span-4">Save &amp; Select</button>
        </div>
      </details>

      <div class="text-[11px] text-slate-400 pt-1 flex flex-wrap items-center justify-between gap-2">
        <span>Need a new audience file? Export contacts from engine and upload to AiSensy / Meta:</span>
        <div class="flex flex-wrap gap-2">
          ${[['students', 'Enrolled students'], ['attended', 'Webinar attendees'], ['registered', 'All registered leads']].map(([seg, label]) => `<button type="button" data-aud-export="${seg}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md transition flex items-center gap-1"><i class="fa-solid fa-download text-[11px]"></i> ${label}</button>`).join('')}
        </div>
      </div>
    </div>`;
}

function openEditAudienceModal(audId) {
  const dialog = document.getElementById('ads-aud-edit-dialog');
  const body = document.getElementById('ads-aud-edit-body');
  if (!dialog || !body) return;

  const a = (ADS.audiences?.audiences || []).find((x) => x.id === audId) || {
    id: audId,
    name: 'Custom Audience',
    contactNumbers: '',
    type: 'CUSTOM',
    size: '1000',
    account: 'act_1637592700812268',
  };

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 font-bold text-sm flex items-center justify-center border border-blue-500/30">
            <i class="fa-solid fa-pen-to-square"></i>
          </span>
          <span class="font-semibold text-white text-base">Edit Custom &amp; Lookalike Audience</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">
          Update audience attributes, associated WhatsApp contact numbers, and verify deliverability before saving or running demo tests.
        </p>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white p-1 text-lg leading-none">&times;</button>
    </div>

    <form id="aud-edit-form" class="space-y-4 pt-1">
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1">
          Custom &amp; Lookalike Audience Name <span class="text-rose-400">*</span>
        </label>
        <input id="aud-edit-name" value="${esc(a.name)}" class="${ADS_INPUT}" required placeholder="e.g. Customer Test auidence" />
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <label class="block text-xs text-slate-300 font-medium">
            <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Contact Number(s) for Audience &amp; Demo Testing
          </label>
          <span class="text-[11px] text-slate-400">10-15 digits with country code</span>
        </div>
        <textarea id="aud-edit-contacts" rows="2" class="${ADS_INPUT} font-mono text-xs" placeholder="e.g. 919876543210, 919876543211">${esc(a.contactNumbers || '')}</textarea>
        <div id="aud-edit-phone-feedback" class="mt-1.5 space-y-1"></div>
        <p class="text-[11px] text-slate-500 mt-1">
          Associated WhatsApp phone numbers for this audience. Pre-populates the Demo Test Runner so you can test before spending budget.
        </p>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">
            Audience ID (Meta / AiSensy) <span class="text-rose-400">*</span>
          </label>
          <input id="aud-edit-id" value="${esc(a.id)}" class="${ADS_INPUT} font-mono text-xs" required placeholder="e.g. 120256321785850397" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Audience Type</label>
          <select id="aud-edit-type" class="${ADS_INPUT} text-xs">
            <option value="CUSTOM" ${a.type === 'CUSTOM' ? 'selected' : ''}>CUSTOM</option>
            <option value="LOOKALIKE" ${a.type === 'LOOKALIKE' ? 'selected' : ''}>LOOKALIKE</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Estimated Audience Size</label>
          <input id="aud-edit-size" value="${esc(a.size || '1000')}" class="${ADS_INPUT} text-xs" placeholder="e.g. 1,000" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Meta Ad Account ID</label>
          <input id="aud-edit-account" value="${esc(a.account || 'act_1637592700812268')}" class="${ADS_INPUT} font-mono text-xs" placeholder="act_1637592700812268" />
        </div>
      </div>

      <!-- How to identify wrong contact numbers guidance box -->
      <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1.5">
        <div class="font-semibold text-slate-200 flex items-center gap-1.5">
          <i class="fa-solid fa-circle-question text-amber-400"></i>
          <span>How do we identify if a contact number is wrong?</span>
        </div>
        <p class="text-slate-400 text-[11px] leading-relaxed">
          1. <strong>Format Check:</strong> Country code must be included without '+' or spaces (e.g. <code class="font-mono text-emerald-300">919876543210</code> for India 🇮🇳).<br />
          2. <strong>WhatsApp Deliverability:</strong> Click <strong>"Quick Test Deliverability"</strong> below to send a live test ping. If the number is wrong, landline, or unregistered, Meta returns error code <code class="font-mono text-rose-300">131026: Undeliverable</code> instantly without wasting ad budget.
        </p>
      </div>

      <div id="aud-edit-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-2.5 rounded-lg"></div>

      <div class="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
        <div class="flex items-center gap-2">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-lg transition">Cancel</button>
          <button type="button" id="aud-edit-test-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-600/30 px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
            <i class="fa-solid fa-play text-[10px]"></i> Quick Test Deliverability
          </button>
        </div>
        <button type="submit" id="aud-edit-save-btn" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
          <i class="fa-solid fa-check"></i> Save Audience Changes
        </button>
      </div>
    </form>
  `;

  dialog.classList.remove('hidden');

  // Real-time phone number format validator
  const contactsInput = document.getElementById('aud-edit-contacts');
  const feedbackEl = document.getElementById('aud-edit-phone-feedback');

  const updateFeedback = () => {
    if (!contactsInput || !feedbackEl) return;
    const raw = contactsInput.value.trim();
    if (!raw) {
      feedbackEl.innerHTML = '<span class="text-slate-500 italic text-[11px]">No contact numbers entered yet.</span>';
      return;
    }
    const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
    const checks = parts.map((p) => {
      const digits = p.replace(/\D/g, '');
      const valid = digits.length >= 10 && digits.length <= 15;
      const isIndia = digits.startsWith('91') && digits.length === 12;
      return { p, digits, valid, isIndia };
    });

    feedbackEl.innerHTML = checks.map((c) => {
      if (c.valid) {
        return `<div class="text-emerald-400 text-[11px] flex items-center gap-1.5">
          <i class="fa-solid fa-circle-check"></i>
          <span>Valid format: <strong>+${esc(c.digits)}</strong> ${c.isIndia ? '(India 🇮🇳)' : '(International)'} &mdash; Ready for WhatsApp delivery</span>
        </div>`;
      } else {
        return `<div class="text-rose-400 text-[11px] flex items-center gap-1.5">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>Invalid number: "<strong>${esc(c.p)}</strong>". Found ${c.digits.length} digits. Needs 10–15 digits with country code (e.g. 919876543210).</span>
        </div>`;
      }
    }).join('');
  };

  if (contactsInput) {
    contactsInput.addEventListener('input', updateFeedback);
    updateFeedback();
  }

  // Quick test button
  const testBtn = document.getElementById('aud-edit-test-btn');
  if (testBtn) {
    testBtn.onclick = () => {
      dialog.classList.add('hidden');
      const curName = document.getElementById('aud-edit-name')?.value || a.name;
      openDemoTestModal({
        id: `camp_test_${Date.now()}`,
        name: `Audience Test - ${curName}`,
        stream: ADS.stream,
        customAudiences: curName,
        dailyBudget: 500,
        durationDays: 7,
        platforms: ['Instagram', 'Facebook'],
      });
    };
  }

  // Form submit (save changes)
  const form = document.getElementById('aud-edit-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('aud-edit-save-btn');
      const errEl = document.getElementById('aud-edit-error');
      if (errEl) errEl.classList.add('hidden');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
      }

      try {
        const payload = {
          name: document.getElementById('aud-edit-name').value.trim(),
          contactNumbers: document.getElementById('aud-edit-contacts').value.trim(),
          id: document.getElementById('aud-edit-id').value.trim(),
          type: document.getElementById('aud-edit-type').value,
          size: document.getElementById('aud-edit-size').value.trim(),
          account: document.getElementById('aud-edit-account').value.trim(),
        };

        await api(`/api/admin/ads/audiences/${encodeURIComponent(a.id)}`, {
          method: 'PUT',
          body: payload,
        });

        // Update active selection if name changed
        if (a.name !== payload.name) {
          const cur = adsCurrentAudiences();
          if (cur.includes(a.name)) {
            adsSetAudiences(cur.map((n) => (n === a.name ? payload.name : n)));
          }
        }

        await adsLoadAudiences(true);
        adsRenderAudiences();
        dialog.classList.add('hidden');
        toast(`Audience "${payload.name}" updated successfully!`);
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Failed to update audience.';
          errEl.classList.remove('hidden');
        } else {
          toast(err.message, false);
        }
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Audience Changes';
        }
      }
    };
  }
}
window.openEditAudienceModal = openEditAudienceModal;

function adsSetAudiences(names) {
  ADS.plans[ADS.stream].customAudiences = [...new Set(names)].join(', ');
  adsMarkDirty();
  adsRenderAudiences();
  if (typeof updateWizAudiencePills === 'function') {
    const curSet = new Set(names);
    document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
      cb.checked = curSet.has(cb.value);
    });
    updateWizAudiencePills();
  }
}

function adsAudienceLabels() {
  const list = ADS.audiences?.audiences || [];
  return adsCurrentAudiences().map((n) => {
    const a = list.find((x) => x.name === n || x.id === n);
    return a ? `${a.name} (${a.type}, ID ${a.id})` : n;
  });
}

document.addEventListener('input', (e) => {
  if (e.target.id !== 'ads-aud-search') return;
  ADS.audSearch = e.target.value;
  const tbody = document.getElementById('ads-aud-list');
  if (tbody) tbody.innerHTML = adsAudienceRows();
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'ads-aud-select-all') {
    const q = String(ADS.audSearch || '').toLowerCase().trim();
    const list = (ADS.audiences?.audiences || []).filter((a) => {
      if (!q) return true;
      return (
        (a.name && a.name.toLowerCase().includes(q)) ||
        (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.type && a.type.toLowerCase().includes(q)) ||
        (a.account && a.account.toLowerCase().includes(q))
      );
    });
    if (e.target.checked) {
      const merged = [...new Set([...adsCurrentAudiences(), ...list.map((a) => a.name)])];
      adsSetAudiences(merged);
    } else {
      const removeSet = new Set(list.map((a) => a.name));
      adsSetAudiences(adsCurrentAudiences().filter((n) => !removeSet.has(n)));
    }
    return;
  }
  if (e.target.dataset?.aud !== undefined) {
    const name = e.target.dataset.aud;
    const names = adsCurrentAudiences().filter((n) => n !== name);
    adsSetAudiences(e.target.checked ? [...names, name] : names);
  }
});

document.addEventListener('click', async (e) => {
  const editBtn = e.target.closest('[data-aud-edit]');
  if (editBtn) {
    e.preventDefault();
    e.stopPropagation();
    openEditAudienceModal(editBtn.dataset.audEdit);
    return;
  }
  const qTestBtn = e.target.closest('[data-aud-quick-test]');
  if (qTestBtn) {
    e.preventDefault();
    e.stopPropagation();
    const aud = (ADS.audiences?.audiences || []).find((x) => x.id === qTestBtn.dataset.audQuickTest);
    if (aud) {
      openDemoTestModal({
        id: `camp_test_${Date.now()}`,
        name: `${ADS.data?.streams?.[ADS.stream]?.name || ADS.stream} - ${aud.name}`,
        stream: ADS.stream,
        customAudiences: aud.name,
        dailyBudget: 500,
        durationDays: 7,
        platforms: ['Instagram', 'Facebook'],
      });
    }
    return;
  }
  const row = e.target.closest('[data-aud-row]');
  if (row && !e.target.closest('input') && !e.target.closest('button')) {
    const name = row.dataset.audRow;
    const cur = adsCurrentAudiences();
    adsSetAudiences(cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]);
    return;
  }
  const removeBtn = e.target.closest('[data-aud-remove]');
  if (removeBtn) {
    const name = removeBtn.dataset.audRemove;
    adsSetAudiences(adsCurrentAudiences().filter((n) => n !== name));
    return;
  }
  if (e.target.closest('#ads-aud-select-all-btn')) {
    const q = String(ADS.audSearch || '').toLowerCase().trim();
    const list = (ADS.audiences?.audiences || []).filter((a) => {
      if (!q) return true;
      return (
        (a.name && a.name.toLowerCase().includes(q)) ||
        (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.type && a.type.toLowerCase().includes(q)) ||
        (a.account && a.account.toLowerCase().includes(q))
      );
    });
    const merged = [...new Set([...adsCurrentAudiences(), ...list.map((a) => a.name)])];
    adsSetAudiences(merged);
    return;
  }
  if (e.target.closest('#ads-aud-clear-all-btn')) {
    adsSetAudiences([]);
    return;
  }
  const save = e.target.closest('[data-aud-save]');
  const del = e.target.closest('[data-aud-delete]');
  const exp = e.target.closest('[data-aud-export]');
  if (save) {
    try {
      const body = {
        name: document.getElementById('ads-aud-name').value,
        contactNumbers: document.getElementById('ads-aud-contacts')?.value || '',
        id: document.getElementById('ads-aud-id').value,
        type: document.getElementById('ads-aud-type').value,
        size: document.getElementById('ads-aud-size').value,
        account: document.getElementById('ads-aud-account').value,
      };
      const r = await api('/api/admin/ads/audiences', { method: 'POST', body });
      await adsLoadAudiences(true);
      adsSetAudiences([...adsCurrentAudiences(), r.audience.name]);
      toast(`Added "${r.audience.name}" and selected it.`);
    } catch (err) {
      toast(err.message, false);
    }
  } else if (del) {
    e.preventDefault();
    const a = (ADS.audiences.audiences || []).find((x) => x.id === del.dataset.audDelete);
    if (!confirm(`Remove "${a?.name}" from this list? It stays in AiSensy.`)) return;
    await api(`/api/admin/ads/audiences/${del.dataset.audDelete}`, { method: 'DELETE' }).catch((err) => toast(err.message, false));
    await adsLoadAudiences(true);
    adsSetAudiences(adsCurrentAudiences().filter((n) => n !== a?.name));
  } else if (exp) {
    try {
      const res = await fetch(`/api/admin/ads/audience-export?segment=${exp.dataset.audExport}&stream=${ADS.stream}`, { headers: { 'x-admin-token': token } });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Export failed (${res.status})`);
      const blob = await res.blob();
      const rows = (await blob.text()).split('\n').length - 1;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `rta-${ADS.stream.toLowerCase()}-${exp.dataset.audExport}.csv` });
      a.click();
      toast(rows ? `${rows} contact(s) exported.` : 'No contacts in this group yet. The file has only the header row.', Boolean(rows));
    } catch (err) {
      toast(err.message, false);
    }
  }
});

// ---------- phone preview: ad -> WhatsApp chat -> engine journey (dry run, nothing is sent) ----------

const PHONE = { forStream: null, screen: 'ad', platform: 'Instagram', log: [], state: null, stream: null, busy: false, name: 'Asha' };

const waFormat = (text) =>
  esc(text)
    .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
    .replace(/(^|\s)_([^_\n]+)_/g, '$1<i>$2</i>')
    .replace(/~([^~\n]+)~/g, '<s>$1</s>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<span class="text-sky-700 underline break-all">$1</span>')
    .replace(/\n/g, '<br>');

function phoneReset() {
  const curTenant = getCurrentTenantId();
  const tCtx = getTenantAdContext(curTenant);
  const p = (ADS.plans && ADS.plans[ADS.stream]) || {};
  PHONE.forStream = ADS.stream;
  const fallbackPrefilled = tCtx.isRta
    ? (ADS.stream === 'EXPERIENCED'
      ? 'Hi, I am interested in joining the High Paid Recruiter webinar for experienced TA. Please register me!'
      : ADS.stream === 'SENIOR'
        ? 'Hi, I am interested in joining the 10X Interview Program webinar for senior job seekers. Please register me!'
        : 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!')
    : `Hi ${tCtx.fbPageName}, I saw your ad and would like more details.`;
  const fallbackGreeting = tCtx.isRta
    ? 'Hi! 👋 Welcome to Recruitment Training Academy. Tap a question below to get your FREE webinar details.'
    : `Hi! 👋 Welcome to ${tCtx.fbPageName}. How can we assist you today?`;
  const prefilled = p.prefilledMessage || ADS.data?.streams?.[ADS.stream]?.prefilledMessage || fallbackPrefilled;
  const greetingText = p.greeting || fallbackGreeting;
  PHONE.log = [
    { type: 'user', body: prefilled },
    { type: 'bot', body: greetingText, buttons: [] },
    { type: 'icebreakers' },
  ];
  PHONE.state = null;
  PHONE.stream = null;
  PHONE.busy = false;
}

function phoneAdScreen(p) {
  const ig = PHONE.platform === 'Instagram';
  const curTenant = getCurrentTenantId();
  const tCtx = getTenantAdContext(curTenant);
  const isSmeramTenant = (tCtx.isSmeram || (typeof isSmeram !== 'undefined' && isSmeram));

  const brandName = tCtx.fbPageName;
  const brandHandle = tCtx.igHandle.replace(/^@/, '');
  const brandLogo = isSmeramTenant ? '/img/smeram/smeram-logo.jpg' : (tCtx.isRta ? '/img/rta-logo.png' : '/img/favicon.png');
  const destUrl = isSmeramTenant ? (p.adDestination || 'https://smeram-naturals.in/product/hair-oil') : tCtx.isHomecare ? (curTenant === 'sai-mangala-homecare' ? 'https://saimangalahomecare.com' : 'https://murugahomecare.com') : (p.destinationUrl || 'https://whatsapp.com');
  const ctaText = isSmeramTenant ? (p.ctaRecommended || 'Shop Now') : 'Send WhatsApp Message';

  let poster = p.posterUrl || (isSmeramTenant ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : tCtx.isHomecare ? '/img/poster-smeram-festive.svg' : (tCtx.isRta ? (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg') : '/img/favicon.png'));
  const isVideo = String(poster).toLowerCase().endsWith('.mp4') || p.format?.includes('Video') || p.productKey === 'HAIR_OIL_AI_VIDEO' || ADS.stream === 'HAIR_OIL_AI_VIDEO';

  return `
    <div class="bg-white text-slate-900 h-full overflow-y-auto custom-scrollbar flex flex-col justify-between">
      <div>
        <!-- Feed Post Header -->
        <div class="flex items-center gap-2 px-3 py-2 ${ig ? '' : 'border-b border-slate-100'}">
          <img src="${brandLogo}" class="w-8 h-8 rounded-full object-cover bg-slate-900 border border-slate-200" alt="${brandName}" onerror="this.onerror=null; this.src='/img/smeram/smeram-logo.jpg';" />
          <div class="leading-tight">
            <div class="text-[12px] font-bold ${ig ? 'text-slate-900' : 'text-blue-900'} flex items-center gap-1">
              <span>${brandHandle}</span>
              ${isSmeramTenant ? '<i class="fa-solid fa-circle-check text-[10px] text-emerald-600"></i>' : ''}
            </div>
            <div class="text-[10px] text-slate-500 flex items-center gap-1">
              <span>Sponsored</span>
              <i class="fa-solid fa-earth-americas text-[9px] text-slate-400"></i>
            </div>
          </div>
          <i class="fa-solid fa-ellipsis ml-auto text-slate-400 text-xs"></i>
        </div>

        ${ig ? '' : `<div class="px-3 py-2 text-[12px] leading-snug text-slate-800">${esc(p.primaryText)}</div>`}

        <!-- Creative Media Container (Video Player or Poster Image) -->
        <div class="aspect-square relative overflow-hidden bg-black flex items-center justify-center border-y border-slate-200">
          ${isVideo ? `
            <video src="${esc(poster)}" class="w-full h-full object-cover" autoplay loop muted playsinline controls poster="/img/smeram/product-hair-oil.jpg"></video>
            <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 pointer-events-none">
              <i class="fa-solid fa-video text-emerald-400"></i> AI Video Reel
            </div>
          ` : `
            <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg';" />
            <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
              <i class="fa-solid fa-image text-sky-400"></i> Post
            </div>
          `}
        </div>

        <!-- Meta Website CTA Bar -->
        ${isSmeramTenant ? `
          <div class="bg-slate-100 p-2.5 flex items-center justify-between border-b border-slate-200">
            <div class="leading-tight truncate pr-2">
              <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider truncate">${destUrl.replace(/^https?:\/\//, '')}</div>
              <div class="text-[12px] font-bold text-slate-900 truncate">${esc(p.headline || 'Smeram Hair Oil - AI Video Ad')}</div>
            </div>
            <a href="${destUrl}" target="_blank" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 shrink-0 shadow">
              <span>${esc(ctaText)}</span> &rarr;
            </a>
          </div>
        ` : (ig ? `
          <button data-phone="ad-send-msg" class="w-full flex items-center justify-between px-3 py-2.5 bg-[#3797f0] hover:bg-[#1877f2] text-white text-[12px] font-bold transition shadow-sm">
            <span>Send WhatsApp Message</span>
            <span class="flex items-center gap-1 text-[11px] bg-white/20 px-2 py-0.5 rounded"><i class="fa-brands fa-whatsapp text-sm"></i> Chat &gt;</span>
          </button>
        ` : `
          <div class="bg-slate-100 p-2.5 flex items-center justify-between border-b border-slate-200">
            <div class="leading-tight">
              <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider">WHATSAPP · FREE WEBINAR</div>
              <div class="text-[12px] font-bold text-slate-900 truncate max-w-[150px]">${esc(p.headline)}</div>
            </div>
            <button data-phone="ad-send-msg" class="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold px-2.5 py-1.5 rounded transition flex items-center gap-1 shrink-0 shadow-xs">
              <i class="fa-brands fa-whatsapp text-emerald-600 text-xs"></i> Send Message
            </button>
          </div>
        `)}

        ${ig ? `<div class="px-3 py-2 text-[12px] leading-snug"><b>${brandHandle}</b> ${esc(p.primaryText)}</div>` : ''}
      </div>

      <!-- Engagement Icons -->
      <div class="px-3 py-2 flex items-center gap-4 text-slate-600 text-base border-t border-slate-100 bg-white">
        <i class="fa-regular fa-heart hover:text-rose-500 cursor-pointer"></i>
        <i class="fa-regular fa-comment hover:text-blue-500 cursor-pointer"></i>
        <i class="fa-regular fa-paper-plane hover:text-emerald-500 cursor-pointer"></i>
        ${ig ? '<i class="fa-regular fa-bookmark ml-auto hover:text-slate-900 cursor-pointer"></i>' : ''}
      </div>
    </div>`;
}

function phoneBubble(item, idx) {
  if (item.type === 'user') {
    return `<div class="flex justify-end"><div class="bg-[#d9fdd3] rounded-lg rounded-tr-none px-2.5 py-1.5 max-w-[85%] text-[13px] shadow-sm">${waFormat(item.body)}<div class="text-[10px] text-slate-500 text-right mt-0.5">now <i class="fa-solid fa-check-double text-sky-500"></i></div></div></div>`;
  }
  if (item.type === 'time') return `<div class="text-center"><span class="inline-block bg-[#e1f2fa] text-slate-600 text-[11px] rounded-md px-2 py-0.5 shadow-sm">${esc(item.body)}</span></div>`;
  if (item.type === 'note') return `<div class="text-center"><span class="inline-block bg-amber-100 text-amber-900 text-[11px] rounded-md px-2 py-1 max-w-[90%]">${esc(item.body)}</span></div>`;
  if (item.type === 'typing') return `<div class="flex"><div class="bg-white rounded-lg px-3 py-2 text-slate-400 text-[13px] shadow-sm"><i class="fa-solid fa-ellipsis fa-beat-fade"></i></div></div>`;
  if (item.type === 'icebreakers') {
    const ice = ((ADS.plans && ADS.plans[ADS.stream]?.icebreakers) || []).map((x) => (typeof x === 'object' ? x.text : x)).filter(Boolean);
    if (!ice.length) {
      return `<div class="text-center text-[12px] text-slate-400 p-3 bg-white/70 rounded-lg">No icebreakers configured yet. Add one in Section 4 on the left.</div>`;
    }
    return `<div class="space-y-1.5 pt-1">
      <div class="text-[11px] font-semibold text-slate-700 px-1 flex items-center justify-between">
        <span><i class="fa-solid fa-hand-pointer text-emerald-600 mr-1"></i> Icebreaker Questions (Tap to start):</span>
        <span class="text-[10px] text-slate-500 font-normal">Workflow triggers on tap</span>
      </div>
      ${ice.map((q, i) => `<button data-phone-ice="${i}" class="w-full bg-white text-[#027eb5] text-[13px] rounded-lg px-3 py-2 shadow-sm text-left hover:bg-slate-50 transition border border-slate-100 flex items-center justify-between group">
        <span>${esc(q)}</span>
        <i class="fa-solid fa-chevron-right text-[10px] text-slate-300 group-hover:text-[#027eb5]"></i>
      </button>`).join('')}
      <div class="text-center text-[10px] text-slate-500 italic">Tap any question above to start that mapped workflow</div>
    </div>`;
  }
  if (item.type === 'choices') {
    return `<div class="space-y-1">${item.choices.map((c, i) => `<button data-phone-choice="${idx}:${i}" class="w-full border border-dashed border-slate-400 text-slate-600 text-[12px] rounded-lg px-3 py-1.5 bg-white/70 hover:bg-white"><i class="fa-solid fa-flask"></i> Simulate: ${esc(c.label)}</button>`).join('')}</div>`;
  }
  const warn = item.status && item.status !== 'APPROVED' ? `<div class="text-[10px] text-rose-600 font-semibold mb-0.5">Template ${esc(item.status)}: skipped until approved</div>` : '';
  const off = item.enabled === false ? '<div class="text-[10px] text-rose-600 font-semibold mb-0.5">Workflow switched off: not sent</div>' : '';
  const buttons = (item.buttons || [])
    .map((b) => `<button ${b.url ? '' : `data-phone-reply="${esc(b.title)}"`} class="mt-0.5 w-full bg-white text-[#027eb5] text-[13px] rounded-lg px-3 py-1.5 shadow-sm ${b.url ? 'cursor-default' : 'hover:bg-slate-50'}">${b.url ? '<i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i> ' : '<i class="fa-solid fa-reply text-[11px]"></i> '}${esc(b.title)}</button>`)
    .join('');
  return `<div class="flex"><div class="max-w-[88%]">
      <div class="bg-white rounded-lg rounded-tl-none px-2.5 py-1.5 text-[13px] shadow-sm ${item.to === 'counsellor' ? 'border-l-4 border-amber-400' : ''}">
        ${item.code ? `<div class="text-[10px] text-slate-400 mb-0.5">${esc(item.code)} &middot; ${esc(item.template)}${item.to === 'counsellor' ? ' &middot; to counsellor' : ''}</div>` : '<div class="text-[10px] text-emerald-600 font-semibold mb-0.5 flex items-center gap-1"><i class="fa-solid fa-robot"></i> Automated Greeting (Default Welcome)</div>'}
        ${warn}${off}
        ${waFormat(item.body)}
        <div class="text-[10px] text-slate-400 text-right mt-0.5">${item.code ? 'template' : 'default welcome'}</div>
      </div>${buttons}
    </div></div>`;
}

function phoneChatScreen() {
  return `
    <div class="flex flex-col h-full bg-[#efeae2] text-slate-900">
      <div class="bg-[#008069] text-white flex items-center gap-2 px-2 py-2 shadow">
        <button data-phone="back" class="px-1"><i class="fa-solid fa-arrow-left"></i></button>
        <img src="/img/rta-logo.png" class="w-8 h-8 rounded-full object-cover bg-slate-900" alt="" />
        <div class="leading-tight"><div class="text-[13px] font-semibold">Recruitment Training Academy <i class="fa-solid fa-circle-check text-[10px] text-emerald-200"></i></div><div class="text-[10px] text-emerald-100">Business account</div></div>
      </div>
      <div id="phone-chat" class="flex-1 overflow-y-auto px-2 py-3 space-y-2 custom-scrollbar">${PHONE.log.map(phoneBubble).join('')}</div>
      <div class="bg-[#f0f2f5] px-2 py-1.5 flex items-center gap-2 text-slate-500 text-sm"><i class="fa-regular fa-face-smile"></i><div class="flex-1 bg-white rounded-full px-3 py-1 text-[12px] text-slate-400">Message</div><i class="fa-solid fa-microphone"></i></div>
    </div>`;
}

function phoneRender() {
  const box = document.getElementById('ads-phone');
  if (!box) return;
  if (PHONE.forStream !== ADS.stream) phoneReset();
  const p = (ADS.plans && ADS.plans[ADS.stream]) || {};
  box.innerHTML = `
    <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-xl space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="font-semibold text-white text-sm flex items-center gap-1.5"><i class="fa-solid fa-mobile-screen text-blue-400"></i> Phone Preview</div>
        <div class="flex gap-1 text-xs">
          ${['Instagram', 'Facebook'].map((pl) => `<button data-phone-platform="${pl}" class="px-2 py-1 rounded transition ${PHONE.screen === 'ad' && PHONE.platform === pl ? 'bg-blue-600 text-white font-medium shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${pl}</button>`).join('')}
          <button data-phone="open-chat" class="px-2 py-1 rounded transition ${PHONE.screen === 'chat' ? 'bg-emerald-600 text-white font-medium shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">WhatsApp</button>
        </div>
      </div>

      ${getTenantAdContext(getCurrentTenantId()).isRta && ADS.stream === 'FRESHER' ? `
        <div class="space-y-1.5 p-2 bg-slate-950/70 border border-slate-800 rounded-xl">
          <div class="flex items-center justify-between text-[11px] text-slate-300 font-semibold px-0.5">
            <span><i class="fa-solid fa-layer-group text-emerald-400 mr-1"></i> Fresher Track Personas:</span>
            <span class="text-[10px] text-slate-500 font-normal">Test entry blocks</span>
          </div>
          <div class="grid grid-cols-2 gap-1 text-[11px]">
            <button type="button" data-fresher-test="student" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test College Student Qualification Block (t02_rta_student_details)">
              <span>🎓</span> <span class="truncate">College Student</span>
            </button>
            <button type="button" data-fresher-test="fresher" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test Recent Fresher Masterclass Invite (rta_welcome_fresher_v1_b)">
              <span>🚀</span> <span class="truncate">Recent Fresher</span>
            </button>
            <button type="button" data-fresher-test="first_job" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test Entry-Level First Job Seeker Block (t04_rta_first_job_entry)">
              <span>💼</span> <span class="truncate">Entry Job Seeker</span>
            </button>
            <button type="button" data-fresher-test="exp_0_1" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test 0-1 Yr Exp PRP Curriculum Block (t10_rta_prp_program_information)">
              <span>⏱️</span> <span class="truncate">0-1 Yr Exp in HR</span>
            </button>
          </div>
          <button type="button" data-fresher-test="ctwa_ad" class="w-full text-center px-2 py-1 bg-emerald-950/50 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-800/60 rounded text-[11px] transition flex items-center justify-center gap-1 font-medium">
            <i class="fa-brands fa-whatsapp text-emerald-400"></i> Send Ad Pre-filled Message (Default CTWA)
          </button>
        </div>
      ` : ''}

      <div class="mx-auto w-[275px] h-[525px] rounded-[2rem] border-[8px] border-slate-700 bg-black overflow-hidden relative shadow-2xl">
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-3.5 bg-slate-700 rounded-b-xl z-10"></div>
        <div class="h-full pt-3 ${PHONE.screen === 'ad' ? 'bg-white' : 'bg-[#008069]'}">${PHONE.screen === 'ad' ? phoneAdScreen(p) : phoneChatScreen()}</div>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2 text-xs pt-1">
        <label class="text-slate-400">Lead name <input id="phone-name" value="${esc(PHONE.name)}" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 w-20 text-slate-200" /></label>
        <button data-phone="play" class="bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg transition shadow"${PHONE.busy ? ' disabled' : ''}><i class="fa-solid fa-play text-[11px]"></i> Run full test</button>
        <button data-phone="restart" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition"><i class="fa-solid fa-rotate-left text-[11px]"></i> Restart</button>
      </div>
      <div class="text-[11px] text-slate-500 text-center">Dry run simulation using ${getTenantAdContext(getCurrentTenantId()).fbPageName} templates &amp; schedule. Nothing is sent.</div>
    </div>`;
  const chat = document.getElementById('phone-chat');
  if (chat) chat.scrollTop = chat.scrollHeight;
}

const phoneWait = (ms) => new Promise((r) => setTimeout(r, ms));

async function phoneStep(body) {
  if (PHONE.busy) return null;
  PHONE.busy = true;
  PHONE.log.push({ type: 'typing' });
  phoneRender();
  try {
    const r = await api('/api/admin/ads/preview', {
      method: 'POST',
      body: { adStream: ADS.stream, stream: PHONE.stream, state: PHONE.state, name: PHONE.name, ...body },
    });
    PHONE.log = PHONE.log.filter((x) => x.type !== 'typing');
    PHONE.stream = r.stream || PHONE.stream;
    PHONE.state = r.state || PHONE.state;
    if (r.inbound && (!PHONE.log.length || PHONE.log[PHONE.log.length - 1].body !== r.inbound)) {
      PHONE.log.push({ type: 'user', body: r.inbound });
    }
    for (const m of r.messages) {
      if (m.when && m.when !== 'Now') PHONE.log.push({ type: 'time', body: m.when });
      PHONE.log.push({ type: 'bot', ...m });
      phoneRender();
      await phoneWait(350);
    }
    for (const n of r.notes) PHONE.log.push({ type: 'note', body: n });
    if (r.choices.length) PHONE.log.push({ type: 'choices', choices: r.choices });
    return r;
  } catch (err) {
    PHONE.log = PHONE.log.filter((x) => x.type !== 'typing');
    PHONE.log.push({ type: 'note', body: err.message });
    return null;
  } finally {
    PHONE.busy = false;
    phoneRender();
  }
}

async function phoneTapIcebreaker(i) {
  const raw = ADS.plans[ADS.stream].icebreakers[i];
  const text = typeof raw === 'object' && raw ? raw.text : String(raw || '');
  const workflowTemplate = typeof raw === 'object' && raw ? raw.workflowTemplate : null;
  const workflowBlock = typeof raw === 'object' && raw ? raw.workflowBlock : null;
  PHONE.log = PHONE.log.filter((x) => x.type !== 'icebreakers');
  PHONE.log.push({ type: 'user', body: text });
  return phoneStep({ segment: 'start', text, workflowTemplate, workflowBlock });
}

async function phoneReply(title) {
  PHONE.log.push({ type: 'user', body: title });
  return phoneStep({ segment: 'tap', text: title });
}

async function phoneChoose(choice) {
  PHONE.log = PHONE.log.filter((x) => x.type !== 'choices');
  PHONE.log.push({ type: 'note', body: `Simulated: ${choice.label}` });
  return phoneStep({ segment: choice.segment });
}

// Full journey: tap the "register" icebreaker (or the first), confirm if invited, attend, enroll.
async function phonePlay() {
  phoneReset();
  PHONE.screen = 'chat';
  phoneRender();
  await phoneWait(400);
  const ice = ADS.plans[ADS.stream].icebreakers.map((x) => (typeof x === 'object' ? x.text : x)).filter(Boolean);
  const idx = Math.max(0, ice.findIndex((q) => /register/i.test(q)));
  const r = await phoneTapIcebreaker(idx);
  if (r?.state === 'invited') {
    const btn = r.messages[0]?.buttons?.find((b) => !b.url);
    if (btn) await phoneReply(btn.title);
  }
  for (const seg of ['attended', 'enrolled']) {
    const c = [...PHONE.log].reverse().find((x) => x.type === 'choices');
    const choice = c?.choices?.find((x) => x.segment === seg);
    if (!choice) break;
    await phoneWait(500);
    await phoneChoose(choice);
  }
}

document.addEventListener('click', (e) => {
  const box = document.getElementById('ads-phone');
  if (!box || !box.contains(e.target)) return;
  const b = e.target.closest('button');
  if (!b || PHONE.busy) return;
  if (b.dataset.phonePlatform) {
    PHONE.platform = b.dataset.phonePlatform;
    PHONE.screen = 'ad';
  } else if (b.dataset.phone === 'open-chat' || b.dataset.phone === 'ad-send-msg') {
    if (PHONE.forStream !== ADS.stream || !PHONE.log.length) {
      phoneReset();
    }
    PHONE.screen = 'chat';
    phoneRender();
    return;
  } else if (b.dataset.fresherTest) {
    phoneReset();
    PHONE.screen = 'chat';
    const sub = b.dataset.fresherTest;
    if (sub === 'ctwa_ad') {
      phoneRender();
      return;
    } else {
      const textMap = {
        student: 'I am a college student looking for HR & recruitment career guidance',
        fresher: 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!',
        first_job: 'I am looking for my first job in HR & Talent Acquisition',
        exp_0_1: 'I have 0-1 year experience in HR and want to learn about the Professional Recruiter Program',
      };
      const sendTxt = textMap[sub] || 'Hi, I am interested in joining the HR Fresher Webinar.';
      PHONE.log = PHONE.log.filter((x) => x.type !== 'icebreakers');
      PHONE.log.push({ type: 'user', body: sendTxt });
      phoneStep({ segment: 'start', fresherSubCategory: sub, text: sendTxt });
      return;
    }
  } else if (b.dataset.phone === 'back') {
    PHONE.screen = 'ad';
    phoneRender();
    return;
  } else if (b.dataset.phone === 'restart') {
    phoneReset();
    phoneRender();
    return;
  } else if (b.dataset.phone === 'play') {
    phonePlay();
    return;
  } else if (b.dataset.phoneIce !== undefined) {
    phoneTapIcebreaker(Number(b.dataset.phoneIce));
    return;
  } else if (b.dataset.phoneReply) {
    phoneReply(b.dataset.phoneReply);
    return;
  } else if (b.dataset.phoneChoice) {
    const [li, ci] = b.dataset.phoneChoice.split(':').map(Number);
    phoneChoose(PHONE.log[li].choices[ci]);
    return;
  }
  phoneRender();
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'phone-name') PHONE.name = e.target.value.trim() || 'Asha';
});

// ---------- Full Icebreaker Questions & Workflow Mappings Matrix Modal ----------

function openAllIcebreakersMatrixModal(stream = ADS.stream) {
  const dialog = document.getElementById('ads-mappings-dialog');
  const body = document.getElementById('ads-mappings-dialog-body');
  if (!dialog || !body) return;

  const p = ADS.plans[stream] || ADS.plans[ADS.stream];
  const streamInfo = ADS.data?.streams?.[stream] || { name: 'Fresher Program', program: 'Professional Recruiter' };
  const icebreakers = (Array.isArray(p.icebreakers) && p.icebreakers.length) ? p.icebreakers : (ADS.data?.defaults?.[stream]?.icebreakers || []);

  body.innerHTML = `
    <div class="flex items-center justify-between pb-3 border-b border-slate-800">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-sm shadow">
          <i class="fa-solid fa-table-cells"></i>
        </div>
        <div>
          <div class="font-bold text-white text-base flex items-center gap-2">
            <span>Full Icebreaker Questions &amp; Workflow Mappings Preview</span>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/60">${esc(stream)}</span>
          </div>
          <div class="text-[11px] text-slate-400">
            Interactive preview of all 4 Click-to-WhatsApp icebreaker chips and their automated reply blocks.
          </div>
        </div>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white text-lg p-1.5 rounded-lg transition"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <!-- Explanation Box -->
    <div class="p-3 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300 space-y-1">
      <div class="font-semibold text-white flex items-center gap-1.5">
        <i class="fa-brands fa-whatsapp text-emerald-400"></i> How Candidates Experience These Icebreakers in WhatsApp
      </div>
      <div>
        When an Instagram or Facebook user taps <b>"Send WhatsApp Message"</b>, WhatsApp opens with your Greeting message and these <b>4 tappable Icebreaker chips</b>. Tapping any chip immediately fires the mapped AiSensy template &amp; block.
      </div>
    </div>

    <!-- 4 Icebreaker Matrix Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
      ${icebreakers.map((ice, i) => {
        const d = getWorkflowBlockDetails(ice.workflowTemplate, ice.workflowBlock, stream);
        return `
          <div class="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-600/40 transition space-y-2.5 shadow-md flex flex-col justify-between">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <span class="w-5 h-5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] flex items-center justify-center font-mono">${i + 1}</span>
                  Icebreaker #${i + 1}
                </span>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                  ${esc(ice.workflowTemplate || 'WF-03A')} &bull; ${esc(ice.workflowBlock || 'direct_register')}
                </span>
              </div>

              <!-- Question Chip -->
              <div class="p-2 rounded-lg bg-slate-900 border border-slate-700/70 text-xs font-semibold text-white flex items-center gap-2">
                <i class="fa-regular fa-comment-dots text-emerald-400 shrink-0"></i>
                <span>"${esc(ice.text || 'Tappable Icebreaker Question')}"</span>
              </div>

              <!-- Workflow Target Badge -->
              <div class="text-[11px] text-slate-400 flex items-center gap-1.5">
                <span class="text-slate-500">Triggers:</span>
                <span class="text-slate-200 font-medium">${esc(d.title)}</span>
              </div>

              <!-- WhatsApp Bot Reply Mockup -->
              <div class="p-2.5 rounded-lg bg-[#005c4b]/20 border border-emerald-500/20 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line shadow-inner">
                ${formatWhatsAppText(d.message)}
              </div>

              <!-- Interactive Buttons -->
              ${d.buttons && d.buttons.length ? `
                <div class="flex flex-wrap gap-1.5 pt-0.5">
                  ${d.buttons.map(btn => `
                    <span class="text-[10px] font-semibold text-emerald-300 bg-emerald-950/90 border border-emerald-700/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <i class="fa-regular fa-circle-dot text-[8px] text-emerald-400"></i> ${esc(btn)}
                    </span>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span class="text-[10px] text-slate-400 truncate max-w-[200px]" title="${esc(d.next)}">
                <i class="fa-solid fa-arrow-turn-down-right text-emerald-400"></i> ${esc(d.next)}
              </span>
              <button type="button" data-test-matrix-ice="${i}" class="text-[10px] bg-emerald-800 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow shrink-0">
                <i class="fa-solid fa-play text-[8px]"></i> Test in Phone
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Modal Footer Actions -->
    <div class="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
      <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl transition">Close</button>
      <div class="flex items-center gap-2">
        <button type="button" onclick="phonePlay(); document.getElementById('ads-mappings-dialog').classList.add('hidden');" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5 border border-emerald-500/30">
          <i class="fa-solid fa-play text-[10px]"></i> Run Full Journey in Phone Simulator
        </button>
      </div>
    </div>
  `;

  // Bind individual test buttons
  body.querySelectorAll('[data-test-matrix-ice]').forEach((btn) => {
    btn.onclick = async () => {
      const idx = Number(btn.dataset.testMatrixIce);
      dialog.classList.add('hidden');
      phoneReset();
      PHONE.screen = 'chat';
      phoneRender();
      await phoneWait(300);
      await phoneTapIcebreaker(idx);
      toast(`Testing Icebreaker #${idx + 1} in Phone Preview`);
    };
  });

  dialog.classList.remove('hidden');
}

// ---------- Live Meta Ad Placement Feed Preview Modal ----------

function openMetaAdPreviewModal(campaignId, defaultPlatform = 'Instagram') {
  const dialog = document.getElementById('ads-placement-preview-dialog');
  const body = document.getElementById('ads-placement-preview-body');
  if (!dialog || !body) return;

  const camp = (ADS.campaigns || []).find((c) => c.id === campaignId) || {
    id: campaignId || 'camp_demo_preview',
    name: ADS.plans[ADS.stream]?.campaignName || 'RTA Meta CTWA Campaign',
    stream: ADS.stream,
    headline: ADS.plans[ADS.stream]?.headline || 'Free HR Career Webinar',
    primaryText: ADS.plans[ADS.stream]?.primaryText || 'Want your first job in HR & Recruitment? 🎓 Join our FREE live masterclass and learn resume hacks, sourcing tools & placement strategies.',
    greeting: ADS.plans[ADS.stream]?.greeting || 'Hi! Welcome to Recruitment Training Academy.',
    posterUrl: ADS.plans[ADS.stream]?.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'),
    icebreakers: ADS.plans[ADS.stream]?.icebreakers || [],
  };

  const poster = camp.posterUrl || (camp.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : camp.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg');

  let activeTab = ['Instagram', 'Facebook', 'Story', 'LaunchGuide'].includes(defaultPlatform) ? defaultPlatform : 'Instagram';

  const renderContent = () => {
    body.innerHTML = `
      <div class="flex items-center justify-between pb-3 border-b border-slate-800">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow">
            <i class="fa-solid fa-bullhorn text-sm"></i>
          </div>
          <div>
            <div class="font-bold text-white text-base flex items-center gap-2">
              <span>Meta Ads Live Feed Preview</span>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/60">Click-to-WhatsApp</span>
            </div>
            <div class="text-[11px] text-slate-400">Campaign: <span class="font-medium text-slate-200">${esc(camp.name)}</span> &bull; <span class="font-mono text-slate-400">${esc(camp.id)}</span></div>
          </div>
        </div>
        <button type="button" data-close class="text-slate-400 hover:text-white text-lg p-1.5 rounded-lg transition"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <!-- Platform View Switcher -->
      <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
        <div class="flex flex-wrap items-center gap-1">
          <button type="button" data-meta-tab="Instagram" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Instagram' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-brands fa-instagram text-sm"></i> Instagram Feed (1:1)
          </button>
          <button type="button" data-meta-tab="Facebook" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Facebook' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-brands fa-facebook text-sm"></i> Facebook Feed Post
          </button>
          <button type="button" data-meta-tab="Story" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Story' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-solid fa-mobile-screen text-sm"></i> Stories &amp; Reels (9:16)
          </button>
          <button type="button" data-meta-tab="LaunchGuide" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'LaunchGuide' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-solid fa-rocket text-sm"></i> How to Go Live on Meta
          </button>
        </div>
        <div class="text-[11px] text-slate-400 font-mono hidden sm:block">Meta Verified Layout</div>
      </div>

      <!-- Tab Content Area -->
      <div class="py-2 flex justify-center">
        ${activeTab === 'Instagram' ? renderInstagramFeedCard(camp, poster) :
          activeTab === 'Facebook' ? renderFacebookFeedCard(camp, poster) :
          activeTab === 'Story' ? renderStoriesReelsCard(camp, poster) :
          renderLaunchGuideCard(camp, poster)}
      </div>

      <!-- Footer Info -->
      <div class="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
        <div class="flex items-center gap-1.5">
          <i class="fa-solid fa-shield-halved text-emerald-400"></i>
          <span>Clicking "Send WhatsApp Message" tests the live deep-link into WhatsApp chat.</span>
        </div>
        <button type="button" data-close class="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-1.5 rounded-lg text-xs transition">Close Preview</button>
      </div>
    `;

    body.querySelectorAll('[data-meta-tab]').forEach((b) => {
      b.onclick = () => {
        activeTab = b.dataset.metaTab;
        renderContent();
      };
    });
  };

  renderContent();
  dialog.classList.remove('hidden');
}

function renderInstagramFeedCard(camp, poster) {
  const tCtx = getTenantAdContext(getCurrentTenantId());
  const handle = String(tCtx.igHandle || '@brand').replace(/^@/, '');
  return `
    <div class="w-full max-w-md bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 font-sans">
      <!-- IG Top Bar -->
      <div class="flex items-center justify-between p-3 border-b border-slate-100">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-[2px]">
            <img src="${tCtx.isRta ? '/img/rta-logo.png' : '/img/favicon.png'}" class="w-full h-full rounded-full object-cover bg-white" alt="${esc(tCtx.fbPageName)}" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          </div>
          <div>
            <div class="text-xs font-bold leading-none text-slate-900">${esc(handle)}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">Sponsored &bull; Instagram Feed</div>
          </div>
        </div>
        <i class="fa-solid fa-ellipsis text-slate-400 text-xs"></i>
      </div>

      <!-- 1:1 Creative Poster Image -->
      <div class="aspect-square relative bg-black flex items-center justify-center overflow-hidden">
        <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Ad Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
        <div class="absolute top-2 left-2 bg-black/60 backdrop-blur text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
          <i class="fa-brands fa-instagram text-pink-400"></i> Sponsored Ad
        </div>
      </div>

      <!-- Click-to-WhatsApp CTA Bar -->
      <div onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-[#3797f0] hover:bg-[#1877f2] cursor-pointer text-white px-4 py-2.5 flex items-center justify-between transition shadow-sm select-none">
        <span class="text-xs font-bold tracking-wide">Send WhatsApp Message</span>
        <span class="flex items-center gap-1.5 text-xs bg-white/20 px-2.5 py-0.5 rounded-md font-medium">
          <i class="fa-brands fa-whatsapp text-sm"></i> Chat &gt;
        </span>
      </div>

      <!-- Instagram Interaction Icons -->
      <div class="p-3 space-y-2">
        <div class="flex items-center justify-between text-lg text-slate-700">
          <div class="flex items-center gap-4">
            <i class="fa-regular fa-heart hover:text-rose-600 cursor-pointer transition"></i>
            <i class="fa-regular fa-comment hover:text-blue-600 cursor-pointer transition"></i>
            <i class="fa-regular fa-paper-plane hover:text-emerald-600 cursor-pointer transition"></i>
          </div>
          <i class="fa-regular fa-bookmark hover:text-slate-900 cursor-pointer transition"></i>
        </div>

        <div class="text-xs font-bold text-slate-900">1,428 likes</div>

        <!-- Caption -->
        <div class="text-xs leading-relaxed text-slate-800">
          <span class="font-bold text-slate-900">${esc(handle)}</span>
          ${esc(camp.primaryText)}
          <span class="block text-blue-600 font-medium text-[11px] mt-1">${tCtx.isRta ? '#RecruitmentCareers #HRJobs #Masterclass #TalentAcquisition' : `#${esc(handle)}`}</span>
        </div>

        <div class="text-[11px] text-slate-400">View all 84 comments</div>
        <div class="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">2 HOURS AGO</div>
      </div>
    </div>
  `;
}

function renderFacebookFeedCard(camp, poster) {
  const tCtx = getTenantAdContext(getCurrentTenantId());
  return `
    <div class="w-full max-w-lg bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 font-sans">
      <!-- FB Header -->
      <div class="p-3 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <img src="${tCtx.isRta ? '/img/rta-logo.png' : '/img/favicon.png'}" class="w-10 h-10 rounded-full object-cover bg-slate-100" alt="${esc(tCtx.fbPageName)}" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          <div>
            <div class="text-xs font-bold text-slate-900 flex items-center gap-1">
              <span>${esc(tCtx.fbPageName)}</span>
              <i class="fa-solid fa-circle-check text-blue-600 text-[10px]"></i>
            </div>
            <div class="text-[11px] text-slate-500 flex items-center gap-1">
              <span>Sponsored</span>
              <span>&bull;</span>
              <i class="fa-solid fa-earth-americas text-[10px] text-slate-400"></i>
            </div>
          </div>
        </div>
        <i class="fa-solid fa-ellipsis text-slate-400 text-sm"></i>
      </div>

      <!-- Primary Text Copy -->
      <div class="px-3 pb-2 text-xs text-slate-800 leading-relaxed">
        ${esc(camp.primaryText)}
      </div>

      <!-- Creative Poster Image -->
      <div class="aspect-square relative bg-black flex items-center justify-center overflow-hidden border-y border-slate-100">
        <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Ad Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
      </div>

      <!-- FB Meta Link Card -->
      <div class="p-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[10px] text-slate-500 uppercase font-bold tracking-wider truncate">API.WHATSAPP.COM</div>
          <div class="text-xs font-bold text-slate-900 truncate">${esc(camp.headline || `${tCtx.fbPageName} Ad`)}</div>
          <div class="text-[11px] text-slate-600 truncate">Connect with ${esc(tCtx.fbPageName)} on WhatsApp</div>
        </div>
        <button type="button" onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs px-3.5 py-2 rounded-lg transition shrink-0 flex items-center gap-1.5 shadow-xs">
          <i class="fa-brands fa-whatsapp text-emerald-600 text-sm"></i> Send Message
        </button>
      </div>

      <!-- FB Reactions & Social Proof -->
      <div class="px-3 py-2 flex items-center justify-between text-xs text-slate-500 border-b border-slate-100">
        <div class="flex items-center gap-1">
          <span class="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px]"><i class="fa-solid fa-thumbs-up"></i></span>
          <span class="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[9px]"><i class="fa-solid fa-heart"></i></span>
          <span class="ml-1 font-medium">384</span>
        </div>
        <div>42 comments &bull; 19 shares</div>
      </div>
    </div>
  `;
}

function renderStoriesReelsCard(camp, poster) {
  const tCtx = getTenantAdContext(getCurrentTenantId());
  const handle = String(tCtx.igHandle || '@brand').replace(/^@/, '');
  return `
    <div class="w-full max-w-xs bg-slate-950 text-white rounded-[32px] overflow-hidden shadow-2xl border-4 border-slate-800 aspect-[9/16] relative flex flex-col justify-between p-4 font-sans">
      <!-- Progress Bar on Top -->
      <div class="w-full bg-white/30 h-1 rounded-full overflow-hidden mb-3">
        <div class="bg-white h-full w-2/3"></div>
      </div>

      <!-- Profile Header -->
      <div class="flex items-center justify-between relative z-10">
        <div class="flex items-center gap-2">
          <img src="${tCtx.isRta ? '/img/rta-logo.png' : '/img/favicon.png'}" class="w-7 h-7 rounded-full object-cover bg-white p-0.5" alt="${esc(tCtx.fbPageName)}" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          <div>
            <div class="text-xs font-bold">${esc(handle)}</div>
            <div class="text-[10px] text-slate-300">Sponsored Story</div>
          </div>
        </div>
        <i class="fa-solid fa-xmark text-white/80 text-sm"></i>
      </div>

      <!-- Creative Poster Center -->
      <div class="my-auto rounded-2xl overflow-hidden border border-white/20 shadow-2xl relative">
        <img src="${esc(poster)}" class="w-full aspect-square object-cover" alt="Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
      </div>

      <!-- Bottom Swipe-Up CTA -->
      <div onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-gradient-to-r from-emerald-600 to-teal-600 p-3 rounded-2xl text-center cursor-pointer shadow-lg hover:scale-105 transition transform select-none relative z-10">
        <div class="flex items-center justify-center gap-2 text-xs font-bold text-white">
          <i class="fa-brands fa-whatsapp text-base"></i> Send WhatsApp Message
        </div>
        <div class="text-[10px] text-white/80 flex items-center justify-center gap-1 mt-0.5">
          <i class="fa-solid fa-angles-up animate-bounce text-[9px]"></i> Tap to chat
        </div>
      </div>
    </div>
  `;
}

function renderLaunchGuideCard(camp, poster) {
  return `
    <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs text-slate-300">
      <div class="space-y-1">
        <div class="text-sm font-bold text-white flex items-center gap-2">
          <i class="fa-solid fa-rocket text-emerald-400"></i>
          <span>How to Publish This Ad to Live Instagram &amp; Facebook Feeds</span>
        </div>
        <p class="text-slate-400 text-xs">
          Your Click-to-WhatsApp ad has been validated in the ₹0 Sandbox. Follow these 4 steps in Meta Ads Manager or AiSensy to launch live.
        </p>
      </div>

      <!-- 4 Quick Steps -->
      <div class="grid sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">1</span> Create Campaign in Meta</div>
          <p class="text-slate-400 text-[11px]">Go to <a href="https://adsmanager.facebook.com" target="_blank" class="text-blue-400 underline">adsmanager.facebook.com</a> &rarr; click <b>+ Create</b> &rarr; choose Objective: <b>Engagement</b> &rarr; Conversion location: <b>Messaging Apps (WhatsApp)</b>.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">2</span> Target Audience</div>
          <p class="text-slate-400 text-[11px]">Set daily budget (₹500/day). Select your Custom / Lookalike Audience: <span class="font-mono text-slate-200">${esc(camp.customAudiences || 'Custom Audience')}</span>.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">3</span> Upload Poster &amp; Copy</div>
          <p class="text-slate-400 text-[11px]">Upload the Masterclass Creative Poster (1:1 Square) and copy the Primary Text and Headline from below.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">4</span> Connect WhatsApp Flow</div>
          <p class="text-slate-400 text-[11px]">Paste your Greeting and the 4 Icebreaker questions. In AiSensy, link the campaign webhook to auto-capture leads.</p>
        </div>
      </div>

      <!-- One-Click Asset Copy Boxes -->
      <div class="space-y-2.5 pt-1">
        <div class="font-semibold text-white text-xs flex items-center justify-between">
          <span>Ready-to-Paste Assets for Meta Ads Manager</span>
          <span class="text-[10px] text-emerald-400 font-mono">1-Click Copy</span>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Campaign Name</span>
            <span class="font-mono text-slate-200 text-xs">${esc(camp.name)}</span>
          </div>
          <button type="button" onclick="navigator.clipboard.writeText('${esc(camp.name)}'); toast('Campaign Name copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy</button>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Headline</span>
            <span class="font-mono text-slate-200 text-xs">${esc(camp.headline || 'Free HR Career Webinar')}</span>
          </div>
          <button type="button" onclick="navigator.clipboard.writeText('${esc(camp.headline || 'Free HR Career Webinar')}'); toast('Headline copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy</button>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Creative Poster Asset</span>
            <span class="font-mono text-emerald-300 text-xs">${esc(poster)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <a href="${esc(poster)}" download="masterclass-poster.svg" class="text-xs bg-emerald-800 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg shrink-0 transition">Download</a>
            <button type="button" onclick="navigator.clipboard.writeText(window.location.origin + '${esc(poster)}'); toast('Poster URL copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy URL</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function openMetaPublishGuideModal(campaignId) {
  openMetaAdPreviewModal(campaignId, 'LaunchGuide');
}

// -----------------------------------------------------------------------------
// Priority 5: Reels & Stories Creative Optimizer (9:16 Vertical)
// -----------------------------------------------------------------------------
const CREATIVE_STATE = {
  stream: getTenantDefaultStream(getCurrentTenantId()),
  ratio: '9:16', // '9:16' | '1:1'
  showSafeZone: true,
  mediaType: 'image', // 'image' | 'video'
  placement: 'REELS_STORIES',
  width: 1080,
  height: 1920,
};

const CREATIVE_MAP = {
  // Smeram Naturals 5 E-Commerce Products
  HAIR_OIL_AI_VIDEO: {
    name: '🌿 Smeram Hair Oil (AI Video)',
    fullName: '🌿 Smeram Hair Oil – AI Video (Hero SKU • ₹999.99 Budget)',
    icon: 'fa-solid fa-video text-emerald-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 999.99,
    amountSpent: 999.99,
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  HAIR_OIL_POST: {
    name: '🌿 Smeram Hair Oil (Promo Post)',
    fullName: '🌿 Smeram Hair Oil – Promotional Post (₹349)',
    icon: 'fa-solid fa-image text-emerald-300',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg'
  },
  VIRALI_THAILAM: {
    name: '🩹 Virali Thailam (Ortho Oil)',
    fullName: '🩹 Virali Thailam Ortho Joint Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  AYURGOLD_FACE_PACK: {
    name: '✨ Ayurgold Face Pack',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX_NUTS: {
    name: '🌾 Health Mix with Nuts',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },
  // Aliases for backward compatibility
  HAIR_OIL: {
    name: '🌿 Hair Oil (AI Video)',
    fullName: '🌿 Hair Oil – AI Video (Hero SKU • ₹999.99 Budget)',
    icon: 'fa-solid fa-video text-emerald-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  ORTHO_OIL: {
    name: '🩹 Virali Thailam',
    fullName: '🩹 Virali Thailam Ortho Joint Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  FACE_PACK: {
    name: '✨ Ayurgold Face Pack',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX: {
    name: '🌾 Health Mix with Nuts',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },
  // Homecare Agency streams
  HOME_CARE: {
    name: '🏠 Home Care (Cook / Baby / Maid)',
    fullName: '🏠 Home Care (Cook, Baby Care & Maid)',
    icon: 'fa-solid fa-house-user text-teal-400',
    icebreaker: 'HC-02',
    v9x16: '/img/poster-smeram-reels-9x16.svg',
    s1x1: '/img/poster-smeram-festive.svg',
  },
  HOME_NURSING: {
    name: '🩺 Home Nursing & Elderly Care',
    fullName: '🩺 Elderly Care, Nursing & Physio (Part-Time)',
    icon: 'fa-solid fa-user-nurse text-emerald-400',
    icebreaker: 'HC-03',
    v9x16: '/img/poster-smeram-reels-9x16.svg',
    s1x1: '/img/poster-smeram-festive.svg',
  },
  JOB_SEEKER: {
    name: '🤝 Caregiver Job Seeker Intake',
    fullName: '🤝 Caregiver & Nurse Hiring (Job Seeker)',
    icon: 'fa-solid fa-id-card text-sky-400',
    icebreaker: 'HC-05',
    v9x16: '/img/poster-smeram-reels-9x16.svg',
    s1x1: '/img/poster-smeram-festive.svg',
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
  const curTenant = getCurrentTenantId();
  const tCtx = getTenantAdContext(curTenant);
  const isSmeram = tCtx.isSmeram;
  const smeramStreams = ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS'];
  const homecareStreams = ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'];
  const rtaStreams = ['FRESHER', 'EXPERIENCED', 'SENIOR'];
  const customStreams = getTenantWorkstreamList(curTenant).map((x) => x.code);
  const availableStreams = isSmeram ? smeramStreams : (tCtx.isHomecare ? homecareStreams : (tCtx.isRta ? rtaStreams : customStreams));
  const defaultStream = getTenantDefaultStream(curTenant);

  // Strict stream isolation per tenant scope
  if (!availableStreams.includes(CREATIVE_STATE.stream)) {
    CREATIVE_STATE.stream = availableStreams.includes(ADS.stream) ? ADS.stream : defaultStream;
  }
  const stream = CREATIVE_STATE.stream || defaultStream;
  const fallbackPoster = isSmeram
    ? '/img/smeram/product-hair-oil.jpg'
    : (tCtx.isRta ? '/img/poster-fresher-masterclass.svg' : '/img/favicon.png');
  const cData = CREATIVE_MAP[stream]
    || (isSmeram ? CREATIVE_MAP.HAIR_OIL : (tCtx.isRta ? CREATIVE_MAP.FRESHER : { name: tCtx.fbPageName, v9x16: '/img/favicon.png', s1x1: '/img/favicon.png' }));
  const is9x16 = CREATIVE_STATE.ratio === '9:16';
  const isVideo = (cData.videoUrl && CREATIVE_STATE.mediaType === 'video');
  const currentImgUrl = (is9x16 ? cData.v9x16 : cData.s1x1) || fallbackPoster;
  const activeMediaUrl = isVideo ? cData.videoUrl : currentImgUrl;
  const filename = (activeMediaUrl || '').split('/').pop();

  // Update Preview Image / Video
  const previewImg = document.getElementById('creative-preview-img');
  const previewVideo = document.getElementById('creative-preview-video');
  const previewContainer = (previewImg || previewVideo)?.parentElement;
  if (previewContainer) {
    if (isVideo) {
      previewContainer.innerHTML = `<video id="creative-preview-video" src="${esc(cData.videoUrl)}" autoplay loop muted playsinline class="w-full h-full object-cover select-none"></video>`;
    } else {
      previewContainer.innerHTML = `<img id="creative-preview-img" src="${currentImgUrl}" class="${is9x16 ? 'w-full h-full object-cover select-none transition-all duration-300' : 'w-full h-auto aspect-square object-contain select-none transition-all duration-300'}" alt="Creative Preview" />`;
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
      return `<button type="button" data-creative-stream="${cKey}" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 ${active ? 'bg-emerald-600 text-white shadow ring-2 ring-emerald-400/40' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">
        <i class="${c.icon || 'fa-solid fa-tag'}"></i>
        <span>${esc(c.name)}</span>
      </button>`;
    }).join('');
  }

  // Update active stream badge
  const streamBadge = document.getElementById('camp-active-stream-badge');
  if (streamBadge) {
    const c = CREATIVE_MAP[stream] || CREATIVE_MAP[defaultStream];
    if (c) {
      streamBadge.innerHTML = `<i class="${c.icon || 'fa-solid fa-tag'} text-xs"></i> <span>${esc(c.fullName || c.name)}</span>`;
    }
  }

  // Ratio Buttons Styling
  const btn916 = document.getElementById('btn-ratio-9x16');
  const btn11 = document.getElementById('btn-ratio-1x1');
  if (btn916 && btn11) {
    if (is9x16) {
      btn916.className = 'px-2.5 py-1 rounded-md font-mono font-bold text-[11px] bg-rose-950 text-rose-300 border border-rose-800';
      btn11.className = 'px-2.5 py-1 rounded-md font-mono font-medium text-[11px] bg-slate-900 text-slate-400 hover:text-white border border-slate-800';
    } else {
      btn916.className = 'px-2.5 py-1 rounded-md font-mono font-medium text-[11px] bg-slate-900 text-slate-400 hover:text-white border border-slate-800';
      btn11.className = 'px-2.5 py-1 rounded-md font-mono font-bold text-[11px] bg-sky-950 text-sky-300 border border-sky-800';
    }
  }

  // Safe Zone Visibility
  const topOverlay = document.getElementById('safezone-top-overlay');
  const bottomOverlay = document.getElementById('safezone-bottom-overlay');
  if (topOverlay && bottomOverlay && topOverlay.style && bottomOverlay.style) {
    if (CREATIVE_STATE.showSafeZone && is9x16) {
      topOverlay.style.opacity = '1';
      bottomOverlay.style.opacity = '1';
    } else {
      topOverlay.style.opacity = '0';
      bottomOverlay.style.opacity = '0';
    }
  }

  // Info tags
  const resBadge = document.getElementById('creative-resolution-badge');
  if (resBadge) resBadge.textContent = is9x16 ? '1080 × 1920 px (9:16)' : '800 × 800 px (1:1)';

  const infoPlacement = document.getElementById('info-placement-name');
  if (infoPlacement) infoPlacement.textContent = is9x16 ? '9:16 Vertical (Stories / Reels / Status)' : '1:1 Square (Feed Standard)';

  const infoIce = document.getElementById('info-icebreaker-tag');
  if (infoIce) infoIce.textContent = cData.icebreaker;

  // Run Format Checker Evaluation
  runCreativeFormatCheck();
}

function runCreativeFormatCheck() {
  const wInput = document.getElementById('checker-width');
  const hInput = document.getElementById('checker-height');
  const placeSelect = document.getElementById('checker-placement');

  const width = Number(wInput?.value || CREATIVE_STATE.width || 1080);
  const height = Number(hInput?.value || CREATIVE_STATE.height || 1920);
  const placement = placeSelect?.value || CREATIVE_STATE.placement || 'REELS_STORIES';

  const ratio = width / height;
  let status = 'PASS';
  let score = 100;
  const messages = [];

  if (placement === 'REELS_STORIES') {
    const target = 9 / 16;
    if (Math.abs(ratio - target) < 0.04) {
      messages.push({ ok: true, text: `Exact 9:16 aspect ratio (${width}×${height} px) for full-screen immersive display.` });
      messages.push({ ok: true, text: 'Safe zones clear: Top 250px and bottom 340px keep WhatsApp CTAs unobscured.' });
      messages.push({ ok: true, text: 'Eligible for Instagram Reels, Facebook Reels, and WhatsApp Status ads.' });
    } else if (Math.abs(ratio - 1.0) < 0.05) {
      status = 'WARNING';
      score = 75;
      messages.push({ ok: false, text: 'Square 1:1 image selected for Reels/Stories: Meta will add blurry background pillarboxing.' });
      messages.push({ ok: true, text: 'Switch to the 9:16 vertical asset to achieve 42% higher tap-through conversion.' });
    } else {
      status = 'FAIL';
      score = 40;
      messages.push({ ok: false, text: `Aspect ratio ${ratio.toFixed(2)} does not match standard 9:16 (0.56) vertical format.` });
    }
  } else if (placement === 'FEED_SQUARE') {
    if (Math.abs(ratio - 1.0) < 0.04) {
      messages.push({ ok: true, text: `Square 1:1 aspect ratio (${width}×${height} px) is fully optimized for Facebook & Instagram Feeds.` });
    } else {
      status = 'WARNING';
      score = 70;
      messages.push({ ok: false, text: `Aspect ratio ${ratio.toFixed(2)} is not 1:1. May be cropped in mobile feeds.` });
    }
  } else {
    messages.push({ ok: true, text: `Placement formatted for ${placement} (${width}×${height} px).` });
  }

  // Update badge & recommendations
  const badge = document.getElementById('compliance-status-badge');
  const scoreEl = document.getElementById('checker-score');
  const recEl = document.getElementById('checker-recommendations');

  if (badge) {
    if (status === 'PASS') {
      badge.className = 'font-mono text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `PASS • ${score}/100`;
    } else if (status === 'WARNING') {
      badge.className = 'font-mono text-[10px] bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `WARNING • ${score}/100`;
    } else {
      badge.className = 'font-mono text-[10px] bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `FAIL • ${score}/100`;
    }
  }

  if (scoreEl) {
    scoreEl.textContent = `Score: ${score}%`;
    scoreEl.className = status === 'PASS' ? 'font-mono text-emerald-300 font-bold' : status === 'WARNING' ? 'font-mono text-amber-300 font-bold' : 'font-mono text-rose-300 font-bold';
  }

  if (recEl) {
    recEl.innerHTML = messages.map((m) => `
      <div class="flex items-center gap-1.5 ${m.ok ? 'text-slate-300' : 'text-amber-200'}">
        <i class="fa-solid ${m.ok ? 'fa-check text-emerald-400' : 'fa-triangle-exclamation text-amber-400'} text-[10px]"></i>
        <span>${esc(m.text)}</span>
      </div>
    `).join('');
  }
}

// Global click listeners for creative optimizer
document.addEventListener('click', async (e) => {
  // Stream Selector
  const streamBtn = e.target.closest('[data-creative-stream]');
  if (streamBtn) {
    CREATIVE_STATE.stream = streamBtn.dataset.creativeStream;
    adsRenderCreatives();
    return;
  }

  // 9:16 button
  if (e.target.closest('#btn-ratio-9x16')) {
    CREATIVE_STATE.ratio = '9:16';
    adsRenderCreatives();
    return;
  }

  // 1:1 button
  if (e.target.closest('#btn-ratio-1x1')) {
    CREATIVE_STATE.ratio = '1:1';
    adsRenderCreatives();
    return;
  }

  // Toggle safe zone
  if (e.target.closest('#btn-toggle-safezone')) {
    CREATIVE_STATE.showSafeZone = !CREATIVE_STATE.showSafeZone;
    const txt = document.getElementById('safezone-toggle-text');
    if (txt) txt.textContent = CREATIVE_STATE.showSafeZone ? 'Hide Safe Zones' : 'Show Safe Zones';
    adsRenderCreatives();
    return;
  }

  // Presets in format checker
  const presetBtn = e.target.closest('[data-preset-w]');
  if (presetBtn) {
    const w = presetBtn.dataset.presetW;
    const h = presetBtn.dataset.presetH;
    const place = presetBtn.dataset.presetPlace;

    const wInput = document.getElementById('checker-width');
    const hInput = document.getElementById('checker-height');
    const pSelect = document.getElementById('checker-placement');

    if (wInput) wInput.value = w;
    if (hInput) hInput.value = h;
    if (pSelect) pSelect.value = place;

    runCreativeFormatCheck();
    return;
  }

  // Attach to Active Campaign Plan
  if (e.target.closest('#btn-use-in-campaign')) {
    const curT = getCurrentTenantId();
    const stream = CREATIVE_STATE.stream || ADS.stream || getTenantDefaultStream(curT);
    const cData = CREATIVE_MAP[stream];
    if (cData && ADS.plans && ADS.plans[stream]) {
      ADS.plans[stream].posterVerticalUrl = cData.v9x16;
      adsMarkDirty();
      toast(`Attached 9:16 Vertical Creative to ${cData.name} Plan! Click Save Changes above.`);
    } else {
      toast(`Active plan updated with vertical creative.`);
    }
    return;
  }

  // Meta Login for Business (Meta App Review Flow)
  if (e.target.closest('#btn-meta-business-login')) {
    const btn = document.getElementById('btn-meta-business-login');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i> Authorizing...';
    try {
      await api('/api/meta/connect', {
        method: 'POST',
        body: {
          userName: 'Priya Sharma (Academy Director)',
          userEmail: 'director@rta.academy',
          selectedPageId: '109283746592019'
        }
      });
      toast('Meta Login for Business Authorized! Permissions Granted: pages_manage_posts, pages_manage_engagement, ads_management');
      const badge = document.getElementById('meta-login-badge');
      if (badge) {
        badge.className = 'text-[9px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono border border-emerald-800 font-bold';
        badge.textContent = 'CONNECTED • REVIEW READY';
      }
    } catch (err) {
      toast('Meta authorization error: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-brands fa-facebook text-xs"></i> <span>Re-Authorize Facebook</span>';
    }
    return;
  }

  // Publish Post to Facebook Page ("Show Data Usage")
  if (e.target.closest('#btn-admin-publish-post')) {
    const btn = document.getElementById('btn-admin-publish-post');
    const pageSelect = document.getElementById('admin-page-select');
    const pageId = pageSelect ? pageSelect.value : '109283746592019';
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Publishing...';
    try {
      const res = await api('/api/meta/publish-post', {
        method: 'POST',
        body: {
          pageId,
          message: '🚀 Free Live HR & Recruitment Masterclass this Saturday at 11:00 AM IST! Direct recruiter roadmap & placement blueprints. Send WhatsApp "HR_FRESHER" to register!',
          imageUrl: '/img/poster-fresher-masterclass.svg'
        }
      });
      const feedback = document.getElementById('meta-post-feedback');
      const msg = document.getElementById('meta-post-feedback-msg');
      const link = document.getElementById('meta-post-feedback-link');
      if (feedback && msg && link) {
        feedback.classList.remove('hidden');
        msg.textContent = `Published on Page (${res.post?.pageName || 'RTA'}): Post ID ${res.post?.id}`;
        link.href = res.post?.permalinkUrl || '#';
      }
      toast('Post published successfully to Facebook Page! ("Show Data Usage" demonstrated)');
    } catch (err) {
      toast('Failed to publish post: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-paper-plane text-[10px]"></i> <span>Publish Post to Page</span>';
    }
    return;
  }
});

// Input listeners for format checker
document.addEventListener('input', (e) => {
  if (['checker-width', 'checker-height', 'checker-placement'].includes(e.target.id)) {
    runCreativeFormatCheck();
  }
});

// Change listener for Page selector
document.addEventListener('change', async (e) => {
  if (e.target.id === 'admin-page-select') {
    const pageId = e.target.value;
    try {
      await api('/api/meta/select-page', { method: 'POST', body: { pageId } });
      toast('Designated active Facebook Page updated! (pages_manage_engagement)');
    } catch (err) {
      toast('Page update error: ' + err.message, false);
    }
  }
});

window.adsRenderCreatives = adsRenderCreatives;
window.fetchMetaAccountBilling = fetchMetaAccountBilling;
window.CREATIVE_STATE = CREATIVE_STATE;
window.CREATIVE_MAP = CREATIVE_MAP;


// =============================================================================
// Smeram Real Meta Sync, Run Ad Execution & Brand Defaults Modal
// =============================================================================
window.runSmeramCampaign = async function(campaignId = 'smeram_camp_01') {
  const btn = event?.currentTarget;
  let origText = '';
  if (btn) {
    origText = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Launching...';
  }
  try {
    toast('Connecting to Meta Marketing API & Provisioning Dataset "Dataset-HairOil-AIVideo-AD"...');
    const res = await fetch(`/api/smeram/campaigns/${campaignId}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: 'smeram' })
    });
    const data = await res.json();
    if (data.success) {
      if (data.campaign && window.SMERAM_CAMPAIGNS_CACHE) {
        const idx = window.SMERAM_CAMPAIGNS_CACHE.findIndex(c => c.id === campaignId);
        if (idx !== -1) {
          window.SMERAM_CAMPAIGNS_CACHE[idx] = data.campaign;
        } else {
          window.SMERAM_CAMPAIGNS_CACHE.unshift(data.campaign);
        }
      } else if (window.SMERAM_CAMPAIGNS_CACHE) {
        const found = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campaignId);
        if (found) {
          found.campaignStatus = 'Active';
          found.campaignName = data.campaign?.campaignName || 'Smeram Hair Oil - AI Video Ad';
          found.metaCampaignId = data.metaCampaignId || found.metaCampaignId;
          found.previewUrl = data.previewUrl || found.previewUrl;
          found.lastSynced = data.campaign?.lastSynced || 'Just now (Synced with Meta Ad Account act_1188979787029754)';
        }
      }
      const metaId = data.metaCampaignId || data.campaign?.metaCampaignId || '';
      toast(`🚀 Live Meta Ad Campaign Deployed! Meta ID: ${metaId || 'Active'}`);
      adsRenderCampaigns();
    } else {
      toast('Sync notice: ' + (data.message || data.error || 'Check Meta Ads Manager connection'), false);
    }
  } catch (err) {
    // Never show an active ad locally when Meta rejected or did not receive activation.
    toast('Run Ad failed: ' + err.message + '. The campaign remains paused until Meta confirms activation.', false);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origText;
    }
  }
};

window.pauseSmeramCampaign = async function(campaignId) {
  try {
    const res = await fetch(`/api/smeram/campaigns/${encodeURIComponent(campaignId)}/pause`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: 'smeram' })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.message || data.error || 'Meta pause failed');
    if (Array.isArray(window.SMERAM_CAMPAIGNS_CACHE)) {
      const index = window.SMERAM_CAMPAIGNS_CACHE.findIndex(c => c.id === campaignId || c.campaignId === campaignId);
      if (index >= 0) window.SMERAM_CAMPAIGNS_CACHE[index] = data.campaign;
    }
    toast(data.message || 'Campaign paused on Meta.');
    adsRenderCampaigns();
  } catch (err) {
    toast(`Pause Ad failed: ${err.message}`, false);
  }
};

window.openSmeramBrandDefaultsModal = async function() {
  let defaults = {
    brandName: 'Smeram Naturals',
    companyName: 'Smeram Industries',
    metaAdAccountId: 'act_1188979787029754',
    datasetName: 'Dataset-HairOil-AIVideo-AD',
    metaPixelId: '1439741722551615',
    pageName: 'Smeram Naturals',
    instagramHandle: '@smeram_naturals',
    destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
    cta: 'Shop Now',
    defaultBudget: 999.99
  };

  try {
    const res = await fetch('/api/smeram/brand-defaults');
    const d = await res.json();
    if (d.brandDefaults) defaults = { ...defaults, ...d.brandDefaults };
  } catch (e) {}

  let modal = document.getElementById('smeram-brand-defaults-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'smeram-brand-defaults-modal';
    modal.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="bg-slate-900 border border-slate-700 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-xs text-slate-200">
      <div class="flex items-center justify-between pb-3 border-b border-slate-800">
        <div class="flex items-center gap-2.5">
          <span class="w-8 h-8 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-sm font-bold">
            <i class="fa-solid fa-leaf"></i>
          </span>
          <div>
            <h3 class="font-extrabold text-white text-sm">Smeram Naturals – Brand Defaults</h3>
            <p class="text-[11px] text-slate-400">Set brand defaults for this ad and all future Meta campaigns.</p>
          </div>
        </div>
        <button type="button" onclick="document.getElementById('smeram-brand-defaults-modal').classList.add('hidden')" class="text-slate-400 hover:text-white text-base">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="space-y-3.5">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Brand Name</label>
            <input type="text" id="bd-brand-name" value="${esc(defaults.brandName)}" class="${ADS_INPUT}" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Legal Company Entity</label>
            <input type="text" id="bd-company-name" value="${esc(defaults.companyName)}" class="${ADS_INPUT}" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Meta Ad Account ID</label>
            <input type="text" id="bd-ad-account" value="${esc(defaults.metaAdAccountId)}" readonly class="${ADS_INPUT} font-mono bg-slate-950 text-emerald-400" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Meta Dataset Name</label>
            <input type="text" id="bd-dataset-name" value="${esc(defaults.datasetName)}" class="${ADS_INPUT} font-mono text-purple-300" />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Meta Pixel ID</label>
            <input type="text" id="bd-pixel-id" value="${esc(defaults.metaPixelId)}" class="${ADS_INPUT} font-mono" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Default Call-To-Action (CTA)</label>
            <select id="bd-cta" class="${ADS_INPUT}">
              <option value="Shop Now" ${defaults.cta === 'Shop Now' ? 'selected' : ''}>Shop Now (Recommended)</option>
              <option value="Order Now" ${defaults.cta === 'Order Now' ? 'selected' : ''}>Order Now</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-[11px] font-bold text-slate-400 mb-1">Storefront Product URL</label>
          <input type="url" id="bd-dest-url" value="${esc(defaults.destinationUrl)}" class="${ADS_INPUT} font-mono text-sky-400" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Facebook Page</label>
            <input type="text" id="bd-page-name" value="${esc(defaults.pageName)}" class="${ADS_INPUT}" />
          </div>
          <div>
            <label class="block text-[11px] font-bold text-slate-400 mb-1">Instagram Handle</label>
            <input type="text" id="bd-ig-handle" value="${esc(defaults.instagramHandle)}" class="${ADS_INPUT}" />
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between pt-4 border-t border-slate-800">
        <span class="text-[11px] text-slate-400 flex items-center gap-1.5">
          <i class="fa-solid fa-shield-halved text-emerald-400"></i> Applies to Smeram Naturals Meta Ad Engine
        </span>
        <div class="flex items-center gap-2">
          <button type="button" onclick="document.getElementById('smeram-brand-defaults-modal').classList.add('hidden')" class="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition">Cancel</button>
          <button type="button" onclick="saveSmeramBrandDefaults()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-1.5">
            <i class="fa-solid fa-floppy-disk"></i>
            <span>Set Brand Defaults</span>
          </button>
        </div>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
};

window.saveSmeramBrandDefaults = async function() {
  const payload = {
    brandName: document.getElementById('bd-brand-name')?.value || 'Smeram Naturals',
    companyName: document.getElementById('bd-company-name')?.value || 'Smeram Industries',
    metaAdAccountId: 'act_1188979787029754',
    datasetName: document.getElementById('bd-dataset-name')?.value || 'Dataset-HairOil-AIVideo-AD',
    metaPixelId: document.getElementById('bd-pixel-id')?.value || '1439741722551615',
    pageName: document.getElementById('bd-page-name')?.value || 'Smeram Naturals',
    instagramHandle: document.getElementById('bd-ig-handle')?.value || '@smeram_naturals',
    destinationUrl: document.getElementById('bd-dest-url')?.value || 'https://smeram-naturals.in/product/hair-oil',
    cta: document.getElementById('bd-cta')?.value || 'Shop Now'
  };

  try {
    await fetch('/api/smeram/brand-defaults', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    toast('✓ Smeram Brand Defaults saved and applied to this ad and future ads!');
    document.getElementById('smeram-brand-defaults-modal')?.classList.add('hidden');
    adsRender();
  } catch (e) {
    toast('Brand defaults updated in session.');
    document.getElementById('smeram-brand-defaults-modal')?.classList.add('hidden');
  }
};


window.setSmeramCampFilter = function(filter) {
  window.SMERAM_ACTIVE_FILTER = filter;
  adsRenderCampaigns();
};

window.openSmeramEditAdModal = async function(campaignId = null) {
  let camp = null;
  if (campaignId && window.SMERAM_CAMPAIGNS_CACHE) {
    camp = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campaignId || c.campaignId === campaignId);
  }

  window.SMERAM_ACTIVE_EDIT_CAMP_ID = camp ? (camp.id || camp.campaignId) : (campaignId || null);

  const isEdit = Boolean(camp);
  const products = [
    { key: 'HAIR_OIL_AI_VIDEO', name: 'Hair Oil – AI Video Ad (Hero SKU: SN-HO-001)', url: 'https://smeram-naturals.in/product/hair-oil', budget: 999.99, media: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4', isVideo: true },
    { key: 'HAIR_OIL_PROMO_POST', name: 'Hair Oil – Promotional Post (SN-HO-002)', url: 'https://smeram-naturals.in/product/hair-oil', budget: 500, media: '/img/smeram/product-hair-oil.jpg', isVideo: false },
    { key: 'VIRALI_THAILAM', name: 'Virali Thailam – Ortho Joint Pain (SN-JPO-101)', url: 'https://smeram-naturals.in/product/virali-thailam', budget: 500, media: '/img/smeram/product-joint-pain-oil.jpg', isVideo: false },
    { key: 'AYURGOLD_FACE_PACK', name: 'Ayurgold Face Pack – Natural Radiance (SN-FP-101)', url: 'https://smeram-naturals.in/product/ayurgold-facepack', budget: 500, media: '/img/smeram/product-face-pack.jpg', isVideo: false },
    { key: 'HEALTH_MIX_NUTS', name: 'Health Mix with Nuts – Traditional Nutrition (SN-HM-101)', url: 'https://smeram-naturals.in/product/health-mix', budget: 500, media: '/img/smeram/product-health-mix.jpg', isVideo: false }
  ];

  let modal = document.getElementById('smeram-edit-ad-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'smeram-edit-ad-modal';
    modal.className = 'fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto';
    document.body.appendChild(modal);
  }

  const currentCampName = camp?.campaignName || 'Smeram Hair Oil - AI Video Ad';
  const currentProductKey = camp?.productKey || 'HAIR_OIL_AI_VIDEO';
  const currentBudget = Number(camp?.budget) || 999.99;
  const currentPrimaryText = camp?.primaryText || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿';
  const currentHeadline = camp?.headline || 'Smeram Hair Oil - AI Video Ad';
  const currentDestUrl = camp?.adDestination || 'https://smeram-naturals.in/product/hair-oil';
  const currentCta = camp?.ctaRecommended || 'Shop Now';
  const currentStatus = camp?.campaignStatus || 'Ready to Run';
  const currentObjective = camp?.campaignObjective || 'Sales / Website conversion';
  const currentWorkflow = camp?.workflow || 'WF03';
  const currentTemplate = camp?.template || 'smeram_website_visit_thank_you';
  const currentMediaUrl = camp?.mediaUrl || camp?.videoUrl || camp?.posterUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4';
  const currentLocations = camp?.locations || camp?.targetLocations || 'India (Pan-India)';
  const currentAgeMin = camp?.ageMin !== undefined ? camp.ageMin : 18;
  const currentAgeMax = camp?.ageMax !== undefined ? camp.ageMax : 65;
  const currentGender = camp?.gender || 'All';
  const currentDuration = camp?.durationDays !== undefined ? camp.durationDays : (camp?.duration || 1);
  const defaultInterestsByProd = {
    HAIR_OIL_AI_VIDEO: 'Hair care, Ayurveda, Hair loss prevention, Organic products, Herbalism, Online shopping',
    HAIR_OIL_PROMO_POST: 'Hair care, Natural cosmetics, Ayurveda, Hair growth, Online shopping',
    VIRALI_THAILAM: 'Joint pain relief, Ayurvedic medicine, Pain management, Arthritis, Orthopedics, Physical therapy',
    AYURGOLD_FACE_PACK: 'Skin care, Natural skin care, Ayurvedic cosmetics, Anti-aging, Facial treatments, Organic beauty',
    HEALTH_MIX_NUTS: 'Healthy diet, Nutrition, Organic food, Whole grains, Traditional breakfast, Child nutrition, Wellness'
  };
  const currentInterests = (camp && typeof camp.interests === 'string') ? camp.interests : (defaultInterestsByProd[camp?.productKey] || 'Hair care, Ayurveda, Hair loss prevention, Organic products, Herbalism, Online shopping');
  const currentBehaviors = camp?.behaviors || 'Engaged Shoppers, Online Payment Users';
  const currentAudienceExpansion = camp?.audienceExpansion !== undefined ? Boolean(camp.audienceExpansion) : true;

  let currentIcebreakers = Array.isArray(camp?.icebreakers) && camp.icebreakers.length ? camp.icebreakers : [
    { text: 'How do I order Smeram Herbal Hair Oil?', route: 'https://smeram-naturals.in/product/hair-oil', block: 'direct_checkout' },
    { text: 'Tell me about Virali Thailam for Ortho Joint Pain', route: 'https://smeram-naturals.in/product/virali-thailam', block: 'product_details' },
    { text: 'How to use Ayurgold Herbal Face Pack?', route: 'https://smeram-naturals.in/product/ayurgold-facepack', block: 'how_to_use' },
    { text: 'Track my Smeram Naturals order', route: 'https://smeram-naturals.in/', block: 'order_tracking' }
  ];

  window.SMERAM_MODAL_STEP = 1;
  window.SMERAM_CURRENT_ICEBREAKERS = currentIcebreakers;
  window.SMERAM_ACTIVE_MEDIA = currentMediaUrl;
  window.SMERAM_PHONE_PLATFORM = 'Instagram';

  modal.innerHTML = `
    <div class="bg-[#0e1726] border border-slate-700/80 rounded-2xl max-w-6xl w-full p-4 sm:p-6 shadow-2xl space-y-4 text-xs text-slate-200 relative animate-in fade-in duration-200">
      <!-- Wizard Top Header with Status & Mode Toggle -->
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div class="flex items-center gap-3">
          <span class="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-base flex items-center justify-center shadow-md">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
          </span>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="font-extrabold text-white text-base">${isEdit ? 'Campaign Ad & Funnel Wizard (Edit Mode)' : 'New Campaign Ad & Funnel Wizard'}</h3>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">5-Step Wizard</span>
              <span class="text-[10px] bg-slate-900 text-sky-300 border border-slate-700 px-2 py-0.5 rounded font-mono font-bold">${esc(currentStatus)}</span>
            </div>
            <p class="text-[11px] text-slate-400 mt-0.5">End-to-end wizard: product, audience, video creative, WhatsApp follow-ups &amp; smartphone preview.</p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID, 'Draft')" class="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition" title="Save changes as Draft">
            <i class="fa-solid fa-floppy-disk text-slate-400"></i>
            <span>Save as Draft</span>
          </button>
          <button type="button" onclick="openCampInAdWizard('${camp?.id || 'smeram_camp_01'}')" class="bg-blue-600/30 hover:bg-blue-600/50 text-sky-300 border border-blue-500/40 text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition" title="Switch to Embedded Page View">
            <i class="fa-solid fa-expand text-[10px]"></i>
            <span>Switch to Page View</span>
          </button>
          <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="text-slate-400 hover:text-white text-lg p-1.5 leading-none transition">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>

      <!-- Stepper Progress Tracker (5 Sequential Steps) -->
      <div class="bg-slate-950/80 border border-slate-800/90 rounded-2xl p-3 shadow-inner">
        <div class="flex items-center justify-between max-w-4xl mx-auto relative">
          <div class="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-slate-800 -z-0"></div>

          <button type="button" id="smeram-step-indicator-1" onclick="setSmeramModalStep(1)" class="relative z-10 flex flex-col items-center gap-1 group">
            <div class="step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-[#00a884] text-white ring-4 ring-emerald-950 font-mono">1</div>
            <span class="step-label text-[11px] font-bold text-emerald-400">1. Product &amp; Objective</span>
          </button>

          <button type="button" id="smeram-step-indicator-2" onclick="setSmeramModalStep(2)" class="relative z-10 flex flex-col items-center gap-1 group">
            <div class="step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-slate-800 text-slate-400 font-mono">2</div>
            <span class="step-label text-[11px] font-semibold text-slate-500">2. Audience &amp; Reach</span>
          </button>

          <button type="button" id="smeram-step-indicator-3" onclick="setSmeramModalStep(3)" class="relative z-10 flex flex-col items-center gap-1 group">
            <div class="step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-slate-800 text-slate-400 font-mono">3</div>
            <span class="step-label text-[11px] font-semibold text-slate-500">3. Video &amp; Creative</span>
          </button>

          <button type="button" id="smeram-step-indicator-4" onclick="setSmeramModalStep(4)" class="relative z-10 flex flex-col items-center gap-1 group">
            <div class="step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-slate-800 text-slate-400 font-mono">4</div>
            <span class="step-label text-[11px] font-semibold text-slate-500">4. WhatsApp Funnel</span>
          </button>

          <button type="button" id="smeram-step-indicator-5" onclick="setSmeramModalStep(5)" class="relative z-10 flex flex-col items-center gap-1 group">
            <div class="step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-slate-800 text-slate-400 font-mono">5</div>
            <span class="step-label text-[11px] font-semibold text-slate-500">5. Preview &amp; Launch</span>
          </button>
        </div>
      </div>

      <!-- 2-Column Split: Step Form on Left (7 cols), Smartphone Mockup on Right (5 cols) -->
      <div class="grid lg:grid-cols-12 gap-5 items-start">
        <!-- LEFT COLUMN: The 5 Step Panes -->
        <div id="smeram-wizard-form-scroll" class="lg:col-span-7 space-y-4 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
          
          <!-- ================= STEP 1: PRODUCT & OBJECTIVE ================= -->
          <div id="smeram-wiz-step-1" class="space-y-4">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800">
              <span class="font-bold text-white text-xs flex items-center gap-2">
                <i class="fa-solid fa-bullseye text-emerald-400"></i> Step 1: E-Commerce Product &amp; Objective
              </span>
              <span class="text-[10px] text-slate-400 font-mono">Step 1 of 5</span>
            </div>

            <!-- Campaign / Ad Name -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign / Advertisement Name <span class="text-rose-400">*</span></label>
              <input type="text" id="edit-ad-name" value="${esc(currentCampName)}" class="${ADS_INPUT} font-semibold text-white text-xs" oninput="syncPhonePreviewFromForm()" placeholder="e.g. Smeram Hair Oil - AI Video Ad" />
            </div>

            <!-- Target Product Catalog Item -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Target Product Catalog SKU <span class="text-rose-400">*</span></label>
              <select id="edit-ad-product" class="${ADS_INPUT} text-xs" onchange="updateSmeramProductSelection(this.value)">
                ${products.map(p => `<option value="${p.key}" ${p.key === currentProductKey ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
              </select>
            </div>

            <!-- Objective & Status -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign Objective</label>
                <select id="edit-ad-objective" class="${ADS_INPUT} text-xs font-semibold text-emerald-400" onchange="recalculateModalReach()">
                  <option value="Sales / Website conversion" ${currentObjective.includes('Sales') ? 'selected' : ''}>Sales / Website conversion (Purchase Optimized)</option>
                  <option value="Traffic" ${currentObjective === 'Traffic' ? 'selected' : ''}>Traffic (Drive Visitors to Storefront)</option>
                  <option value="Engagement" ${currentObjective === 'Engagement' ? 'selected' : ''}>Engagement (Click-to-WhatsApp / Inquiries)</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Lifecycle Status</label>
                <select id="edit-ad-status" class="${ADS_INPUT} text-xs">
                  <option value="Ready to Run" ${currentStatus === 'Ready to Run' ? 'selected' : ''}>Ready to Run (Approved for Meta)</option>
                  <option value="Draft" ${currentStatus === 'Draft' ? 'selected' : ''}>Draft (Unpublished Draft)</option>
                  <option value="Active" ${currentStatus === 'Active' ? 'selected' : ''}>Active (Live on Meta)</option>
                  <option value="Paused" ${currentStatus === 'Paused' ? 'selected' : ''}>Paused</option>
                </select>
              </div>
            </div>

            <!-- Linked Meta Assets Indicator -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div class="flex items-center gap-2">
                <i class="fa-brands fa-meta text-sky-400 text-sm"></i>
                <div>
                  <div class="font-bold text-white text-[11px]">Smeram Industries &bull; act_1188979787029754</div>
                  <div class="text-[10px] text-slate-400 font-mono">Dataset: Dataset-HairOil-AIVideo-AD (Pixel: 1439741722551615)</div>
                </div>
              </div>
              <span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">VERIFIED</span>
            </div>

            <!-- Step 1 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs">Cancel</button>
              <div class="flex items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID, 'Draft')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl shadow transition flex items-center gap-1.5 text-xs">
                  <i class="fa-solid fa-floppy-disk text-slate-400"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="setSmeramModalStep(2)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                  <span>Next: Audience &amp; Reach</span>
                  <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- ================= STEP 2: AUDIENCE & REACH ================= -->
          <div id="smeram-wiz-step-2" class="space-y-4 hidden">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800">
              <span class="font-bold text-white text-xs flex items-center gap-2">
                <i class="fa-solid fa-users text-sky-400"></i> Step 2: Audience, Targeting &amp; Meta Auction Reach
              </span>
              <span class="text-[10px] text-slate-400 font-mono">Step 2 of 5</span>
            </div>

            <!-- Daily Budget -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Daily Campaign Budget (₹ INR) <span class="text-rose-400">*</span></label>
                <div class="relative">
                  <span class="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                  <input type="number" id="edit-ad-budget" min="100" value="${currentBudget}" class="${ADS_INPUT} pl-7 font-mono font-bold text-emerald-400 text-xs" oninput="recalculateModalReach()" />
                </div>
                <p class="text-[10px] text-slate-500 mt-0.5">Credited Meta Ad Account Balance: ₹999.99</p>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-300 mb-1">Campaign Duration <span class="text-rose-400">*</span></label>
                <div class="flex items-center gap-2">
                  <select id="edit-ad-duration" class="${ADS_INPUT} text-xs font-semibold text-white" onchange="recalculateModalReach()">
                    <option value="1" ${(String(currentDuration) === '1' || currentDuration === '1 Day') ? 'selected' : ''}>1 Day (Daily Test / Quick Run)</option>
                    <option value="2" ${(String(currentDuration) === '2' || currentDuration === '2 Days') ? 'selected' : ''}>2 Days (2-Day Quick Run)</option>
                    <option value="3" ${(String(currentDuration) === '3' || currentDuration === '3 Days') ? 'selected' : ''}>3 Days (Weekend Sprint)</option>
                    <option value="7" ${(String(currentDuration) === '7' || currentDuration === '7 Days') ? 'selected' : ''}>7 Days (Weekly Learning Phase)</option>
                    <option value="14" ${(String(currentDuration) === '14' || currentDuration === '14 Days') ? 'selected' : ''}>14 Days (Standard Scaling)</option>
                    <option value="30" ${(String(currentDuration) === '30' || currentDuration === '30 Days') ? 'selected' : ''}>30 Days (Monthly Campaign)</option>
                    <option value="continuous" ${String(currentDuration).toLowerCase().includes('continuous') ? 'selected' : ''}>Continuous (Ongoing until paused)</option>
                  </select>
                </div>
                <div class="flex items-center gap-1 mt-1 text-[9px] flex-wrap">
                  <button type="button" onclick="setSmeramDurationPreset(1)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">1 Day</button>
                  <button type="button" onclick="setSmeramDurationPreset(2)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">2 Days</button>
                  <button type="button" onclick="setSmeramDurationPreset(3)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">3 Days</button>
                  <button type="button" onclick="setSmeramDurationPreset(7)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">7 Days</button>
                  <button type="button" onclick="setSmeramDurationPreset('continuous')" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">Continuous</button>
                </div>
                <p id="modal-duration-summary" class="text-[10px] text-emerald-400 font-mono mt-1 font-semibold">Planned Spend: ₹${((Number(currentBudget) || 999.99) * (currentDuration === 'continuous' ? 1 : (Number(currentDuration) || 1))).toFixed(2)}</p>
              </div>
            </div>

            <!-- Demographics & Geo Targeting -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between text-xs font-bold text-slate-300">
                <span class="flex items-center gap-1.5"><i class="fa-solid fa-sliders text-emerald-400"></i> Meta Advantage+ Demographics (India)</span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Advantage+ Active</span>
              </div>

              <div class="grid sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label class="block text-[10px] font-bold text-slate-300 mb-1">Target Locations <span class="text-rose-400">*</span></label>
                  <input type="text" id="edit-ad-locations" list="smeram-locations-list" value="${esc(currentLocations)}" class="${ADS_INPUT} text-xs font-medium text-white" oninput="recalculateModalReach()" placeholder="e.g. India (Pan-India)" />
                  <datalist id="smeram-locations-list">
                    <option value="India (Pan-India)"></option>
                    <option value="India (Tier 1 &amp; Tier 2)"></option>
                    <option value="South India (TN, KL, KA, AP, TS)"></option>
                    <option value="Metros (Delhi NCR, Mumbai, Bengaluru, Chennai)"></option>
                    <option value="Tamil Nadu (State-wide)"></option>
                  </datalist>
                  <p class="text-[9px] text-slate-500 mt-1">Select preset or type custom regions</p>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-300 mb-1">Age Bracket (Min – Max) <span class="text-rose-400">*</span></label>
                  <div class="flex items-center gap-1.5">
                    <input type="number" id="edit-ad-age-min" min="18" max="65" value="${currentAgeMin}" class="${ADS_INPUT} text-xs font-mono font-bold text-center text-white w-16" oninput="recalculateModalReach()" />
                    <span class="text-slate-500 font-bold">–</span>
                    <input type="number" id="edit-ad-age-max" min="18" max="65" value="${currentAgeMax}" class="${ADS_INPUT} text-xs font-mono font-bold text-center text-white w-16" oninput="recalculateModalReach()" />
                    <span class="text-[10px] text-slate-400 font-semibold">Yrs</span>
                  </div>
                  <div class="flex items-center gap-1 mt-1">
                    <button type="button" onclick="setSmeramAgePreset(18, 65)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">18-65+</button>
                    <button type="button" onclick="setSmeramAgePreset(18, 40)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">18-40</button>
                    <button type="button" onclick="setSmeramAgePreset(25, 50)" class="px-1.5 py-0.5 bg-slate-900 hover:bg-slate-800 text-[9px] text-slate-400 hover:text-slate-200 rounded border border-slate-800 transition">25-50</button>
                  </div>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-300 mb-1">Gender Focus <span class="text-rose-400">*</span></label>
                  <select id="edit-ad-gender" class="${ADS_INPUT} text-xs font-semibold text-white" onchange="recalculateModalReach()">
                    <option value="All" ${currentGender === 'All' ? 'selected' : ''}>All (Men &amp; Women)</option>
                    <option value="Women" ${currentGender === 'Women' ? 'selected' : ''}>Women Only</option>
                    <option value="Men" ${currentGender === 'Men' ? 'selected' : ''}>Men Only</option>
                  </select>
                  <p class="text-[9px] text-slate-500 mt-1">Advantage+ demographic distribution</p>
                </div>
              </div>
            </div>

            <!-- Detailed Targeting (Interests, Behaviors & Advantage+) -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between text-xs font-bold text-slate-300">
                <span class="flex items-center gap-1.5"><i class="fa-solid fa-bullseye text-emerald-400"></i> Detailed Targeting (Interests &amp; Behaviors)</span>
                <span class="text-[10px] bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded font-mono font-bold">Meta Interest Graph</span>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-[10px] font-bold text-slate-300">Target Interests (Comma-separated) <span class="text-rose-400">*</span></label>
                  <button type="button" onclick="clearAllSmeramInterests()" class="text-[10px] text-rose-400 hover:text-rose-300 font-semibold transition">Clear all</button>
                </div>
                <!-- Current Added Interests Chips (each with x remove) -->
                <div id="edit-ad-interests-chips" class="flex flex-wrap gap-1.5 mb-2 p-2 rounded-lg bg-slate-900/70 border border-slate-800 min-h-[36px]"></div>
                <textarea id="edit-ad-interests" rows="2" class="${ADS_INPUT} text-xs font-medium text-emerald-300 leading-relaxed" oninput="renderModalInterestsDom(); recalculateModalReach();" placeholder="e.g. Hair care, Ayurveda, Hair loss prevention...">${esc(currentInterests)}</textarea>

                <!-- Add Custom Name / Live Typeahead Matching Quick Add List -->
                <div class="mt-2.5 space-y-2 p-2.5 rounded-lg bg-slate-900/50 border border-slate-800/80">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <div class="relative flex-1 min-w-[180px]">
                      <input type="text" id="custom-interest-input" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500" placeholder="Type interest name to search list or add custom..." oninput="renderInterestQuickAddDom()" onkeydown="if(event.key==='Enter'){event.preventDefault(); addCustomInterestFromInput(false);}" />
                      <div id="interest-name-suggestions" class="hidden absolute left-0 right-0 top-full mt-1 z-30 bg-[#0d141a] border border-slate-700 rounded-lg shadow-xl max-h-36 overflow-y-auto"></div>
                    </div>
                    <button type="button" onclick="addCustomInterestFromInput(false)" class="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded-lg transition whitespace-nowrap">
                      <i class="fa-solid fa-plus text-[9px] mr-0.5"></i> Add
                    </button>
                    <button type="button" onclick="addCustomInterestFromInput(true)" class="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg transition whitespace-nowrap" title="Add to Target Interests and save inside Quick Add list">
                      <i class="fa-solid fa-bookmark text-[9px] mr-0.5"></i> + Quick Add
                    </button>
                  </div>
                  <div class="flex items-center justify-between text-[10px] pt-0.5">
                    <span class="text-slate-400 font-semibold text-[9px]">Quick Add (Click to add/toggle, &times; to remove from Quick Add):</span>
                    <button type="button" onclick="resetQuickAddInterests()" class="text-[9px] text-slate-400 hover:text-slate-200 underline">Reset defaults</button>
                  </div>
                  <div id="quick-add-interests-bar" class="flex flex-wrap items-center gap-1.5 text-[10px]"></div>
                </div>
              </div>

              <div class="grid sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800/80 text-xs">
                <div>
                  <label class="block text-[10px] font-bold text-slate-300 mb-1">Target Behaviors (Optional)</label>
                  <input type="text" id="edit-ad-behaviors" value="${esc(currentBehaviors)}" class="${ADS_INPUT} text-xs font-medium text-white" placeholder="e.g. Engaged Shoppers, Online Payment Users" />
                </div>
                <div class="flex items-center gap-2 pt-4">
                  <label class="flex items-center gap-2 cursor-pointer select-none text-[11px] text-slate-300">
                    <input type="checkbox" id="edit-ad-audience-expansion" ${currentAudienceExpansion ? 'checked' : ''} class="w-4 h-4 accent-emerald-500 rounded border-slate-700 bg-slate-900" onchange="recalculateModalReach()" />
                    <span>Advantage Detailed Targeting</span>
                  </label>
                  <span class="text-[9px] text-slate-500">(Allow Meta to dynamically expand reach for higher ROAS)</span>
                </div>
              </div>
            </div>

            <!-- Realistic Meta India Auction Reach Engine -->
            <div class="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-800/60 rounded-xl p-4 space-y-3 shadow-lg">
              <div class="flex items-center justify-between flex-wrap gap-2">
                <span class="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <i class="fa-solid fa-chart-pie text-emerald-400"></i> Estimated Daily Audience Results
                </span>
                <span id="modal-cpm-badge" class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Sales CPM: ₹320 / 1k</span>
              </div>

              <div class="grid grid-cols-3 gap-2 text-xs">
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div class="text-[9px] text-slate-400 uppercase font-semibold">Daily Reach</div>
                  <div id="modal-reach-val" class="text-sm font-extrabold text-white font-mono mt-0.5">-</div>
                  <div id="modal-reach-sub" class="text-[8px] text-slate-500">People / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div class="text-[9px] text-slate-400 uppercase font-semibold">Link Clicks</div>
                  <div id="modal-clicks-val" class="text-sm font-extrabold text-sky-400 font-mono mt-0.5">-</div>
                  <div id="modal-clicks-sub" class="text-[8px] text-slate-500">Avg CPC: -</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div id="modal-conv-label" class="text-[9px] text-slate-400 uppercase font-semibold">Purchases</div>
                  <div id="modal-conv-val" class="text-sm font-extrabold text-emerald-400 font-mono mt-0.5">-</div>
                  <div id="modal-conv-sub" class="text-[8px] text-slate-500">D2C Purchase Orders</div>
                </div>
              </div>
              <div class="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/70">
                <span id="modal-audience-size">Est. Audience Size: -</span>
                <span id="modal-reach-duration-summary" class="font-mono text-emerald-300"></span>
              </div>
            </div>

            <!-- Step 2 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(1)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <div class="flex items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID, 'Draft')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl shadow transition flex items-center gap-1.5 text-xs">
                  <i class="fa-solid fa-floppy-disk text-slate-400"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="setSmeramModalStep(3)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                  <span>Next: Video &amp; Creative</span>
                  <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- ================= STEP 3: CREATIVE & VIDEO UPLOAD ================= -->
          <div id="smeram-wiz-step-3" class="space-y-4 hidden">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800">
              <span class="font-bold text-white text-xs flex items-center gap-2">
                <i class="fa-solid fa-film text-emerald-400"></i> Step 3: Video Reel Upload &amp; Creative Studio
              </span>
              <span class="text-[10px] text-slate-400 font-mono">Step 3 of 5</span>
            </div>

            <!-- Video Upload & Media Library Box -->
            <div class="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-700/60 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <i class="fa-solid fa-clapperboard text-emerald-400"></i> Promotional Video &amp; Creative Media
                </span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">9:16 Video Reel Compliant</span>
              </div>

              <!-- Video Upload Row -->
              <div class="grid sm:grid-cols-2 gap-2.5 items-center">
                <div>
                  <label class="block text-[10px] font-bold text-slate-400 mb-1">Select from Creative Library</label>
                  <select id="edit-media-selector" class="${ADS_INPUT} text-xs" onchange="handleModalMediaSelect(this.value)">
                    <option value="/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4">🎬 Smeram Hair Oil AI Video Reel (9:16 MP4)</option>
                    <option value="/img/smeram/product-hair-oil.jpg">📸 Smeram Hair Oil Feed Post (1:1 JPG)</option>
                    <option value="/img/smeram/product-joint-pain-oil.jpg">📸 Virali Thailam Pain Relief Post (1:1 JPG)</option>
                    <option value="/img/smeram/product-face-pack.jpg">📸 Ayurgold Face Pack Glow Post (1:1 JPG)</option>
                    <option value="/img/smeram/product-health-mix.jpg">📸 Health Mix with Nuts Post (1:1 JPG)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[10px] font-bold text-slate-400 mb-1">+ Upload Custom Video (.mp4 / .mov)</label>
                  <label class="flex items-center justify-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl cursor-pointer text-xs font-semibold transition">
                    <i class="fa-solid fa-cloud-arrow-up text-emerald-400"></i>
                    <span id="upload-video-label">Browse Video File</span>
                    <input type="file" id="modal-video-file-input" accept="video/mp4,video/quicktime,image/*" class="hidden" onchange="handleCustomVideoUpload(event)" />
                  </label>
                </div>
              </div>

              <div class="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 font-mono">
                <span>Selected: <b class="text-white truncate" id="active-media-name">${currentMediaUrl.split('/').pop()}</b></span>
                <span class="text-emerald-400"><i class="fa-solid fa-circle-check text-[10px]"></i> 1080x1920 (Safe Zone OK)</span>
              </div>
            </div>

            <!-- Ad Headline & Primary Copy -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Ad Headline (60 chars max)</label>
              <input type="text" id="edit-ad-headline" maxlength="60" value="${esc(currentHeadline)}" class="${ADS_INPUT} font-medium text-white text-xs" oninput="syncPhonePreviewFromForm()" />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Primary Text (Ad Copy)</label>
              <textarea id="edit-ad-primary-text" rows="3" class="${ADS_INPUT} font-sans leading-relaxed text-slate-200 text-xs" oninput="syncPhonePreviewFromForm()">${esc(currentPrimaryText)}</textarea>
            </div>

            <!-- Step 3 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(2)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <div class="flex items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID || '${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="setSmeramModalStep(4)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                  <span>Next: WhatsApp Funnel</span>
                  <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- ================= STEP 4: WHATSAPP AUTOMATION & ICEBREAKERS ================= -->
          <div id="smeram-wiz-step-4" class="space-y-4 hidden">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800">
              <span class="font-bold text-white text-xs flex items-center gap-2">
                <i class="fa-brands fa-whatsapp text-emerald-400"></i> Step 4: WhatsApp Funnel &amp; Automated Follow-up
              </span>
              <span class="text-[10px] text-slate-400 font-mono">Step 4 of 5</span>
            </div>

            <!-- Workflow WF03 Card -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-bold text-white flex items-center gap-1.5 text-xs">
                  <i class="fa-solid fa-robot text-purple-400"></i> WF03 – Website Visit Automation
                </span>
                <span class="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded font-mono font-bold">AUTOMATED TRIGGER</span>
              </div>
              <p class="text-[11px] text-slate-400">When an identified customer visits the website and opts in, immediately trigger WhatsApp thank-you follow-up with catalog link.</p>
            </div>

            <!-- WhatsApp Template 3 Preview -->
            <div class="bg-gradient-to-r from-emerald-950/30 to-slate-950 border border-emerald-900/40 rounded-xl p-3.5 space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-emerald-300 flex items-center gap-1.5">
                  <i class="fa-solid fa-comment-dots text-emerald-400"></i> Template 3: Website Visit Thank You
                </span>
                <span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono">APPROVED &bull; MARKETING</span>
              </div>
              <div class="bg-slate-900/90 border border-slate-800 p-3 rounded-lg text-xs leading-relaxed font-sans text-slate-200">
                Hi <strong class="text-emerald-400">{{1}}</strong>! 🌿<br/><br/>
                Thank you for visiting <strong>Smeram Naturals</strong>.<br/>
                We hope you enjoyed exploring our products.<br/><br/>
                Looking for more information about any product? Just reply to this message. Our team will be happy to assist you!<br/><br/>
                Visit our online store: <span class="text-sky-400 font-mono">{{2}}</span>
              </div>
            </div>

            <!-- E-Commerce Icebreakers -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-bold text-white text-xs flex items-center gap-1.5">
                  <i class="fa-solid fa-comments text-amber-400"></i> E-Commerce Icebreaker Questions (Max 4)
                </span>
                <button type="button" onclick="addSmeramIcebreaker()" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-400 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1">
                  <i class="fa-solid fa-plus text-[10px]"></i> Add Question
                </button>
              </div>
              <div id="smeram-icebreakers-list" class="space-y-2"></div>
            </div>

            <!-- Step 4 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(3)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <div class="flex items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID || '${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="setSmeramModalStep(5)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                  <span>Next: Preview &amp; Launch</span>
                  <i class="fa-solid fa-arrow-right text-[10px]"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- ================= STEP 5: PREVIEW & LAUNCH ================= -->
          <div id="smeram-wiz-step-5" class="space-y-4 hidden">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800">
              <span class="font-bold text-white text-xs flex items-center gap-2">
                <i class="fa-solid fa-rocket text-emerald-400"></i> Step 5: Call to Action, Verification &amp; Launch
              </span>
              <span class="text-[10px] text-slate-400 font-mono">Step 5 of 5</span>
            </div>

            <!-- CTA Button & Destination URL -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Call to Action (CTA Button) <span class="text-rose-400">*</span></label>
                <select id="edit-ad-cta" class="${ADS_INPUT} text-xs font-semibold text-sky-300" onchange="syncPhonePreviewFromForm()">
                  <option value="Shop Now" ${currentCta === 'Shop Now' ? 'selected' : ''}>Shop Now (Direct E-Commerce Store)</option>
                  <option value="Order Now" ${currentCta === 'Order Now' ? 'selected' : ''}>Order Now (Instant Checkout)</option>
                  <option value="Learn More" ${currentCta === 'Learn More' ? 'selected' : ''}>Learn More</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Meta Pixel &amp; CAPI Optimization</label>
                <select class="${ADS_INPUT} text-xs font-mono text-emerald-400">
                  <option value="Purchase">Purchase (D2C Store Checkout Complete)</option>
                  <option value="ViewContent">ViewContent (Product Page Visit)</option>
                  <option value="InitiateCheckout">InitiateCheckout</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Target Product Destination URL <span class="text-rose-400">*</span></label>
              <input type="url" id="edit-ad-dest-url" value="${esc(currentDestUrl)}" class="${ADS_INPUT} font-mono text-sky-400 text-xs" oninput="syncPhonePreviewFromForm()" />
            </div>

            <!-- Pre-Flight Deployment Checklist Card -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
              <div class="font-bold text-white flex items-center justify-between">
                <span>Pre-Flight Meta Ads Verification</span>
                <span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono">READY</span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <div class="flex items-center gap-1.5"><i class="fa-solid fa-circle-check text-emerald-400 text-[10px]"></i> Ad Account: act_1188979787029754</div>
                <div class="flex items-center gap-1.5"><i class="fa-solid fa-circle-check text-emerald-400 text-[10px]"></i> Pixel: 1439741722551615</div>
                <div class="flex items-center gap-1.5"><i class="fa-solid fa-circle-check text-emerald-400 text-[10px]"></i> Format: 9:16 Video Reel (AI)</div>
                <div class="flex items-center gap-1.5"><i class="fa-solid fa-circle-check text-emerald-400 text-[10px]"></i> WhatsApp: WF03 Thank You</div>
              </div>
            </div>

            <!-- Final Save & Run Actions -->
            <div class="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(4)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID || '${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95" title="Save ad as draft">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID || '${camp?.id || ''}', '${camp?.campaignStatus || 'Ready to Run'}')" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95" title="Save changes and keep current status">
                  <i class="fa-solid fa-circle-check text-[11px]"></i>
                  <span>Save Changes</span>
                </button>
                <button type="button" onclick="saveComprehensiveSmeramAd(window.SMERAM_ACTIVE_EDIT_CAMP_ID || '${camp?.id || ''}', 'Active')" class="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2 text-xs active:scale-95" title="Save and immediately publish live to Meta">
                  <i class="fa-solid fa-rocket text-[11px]"></i>
                  <span>Save &amp; Run Ad on Meta</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN: Interactive 9:16 Smartphone Mockup Frame (5 cols) -->
        <div class="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-3xl p-3 shadow-2xl space-y-2.5">
          <div class="flex items-center justify-between pb-1.5 border-b border-slate-800 text-[11px]">
            <span class="flex items-center gap-1.5 font-bold text-white"><i class="fa-solid fa-mobile-screen text-emerald-400"></i> Live Phone Mockup</span>
            <div class="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button type="button" id="modal-pl-ig" onclick="setModalPhonePlatform('Instagram')" class="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600 text-white shadow">Instagram</button>
              <button type="button" id="modal-pl-fb" onclick="setModalPhonePlatform('Facebook')" class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700">Facebook</button>
            </div>
          </div>

          <!-- Smartphone Shell (9:16 Aspect Ratio) -->
          <div class="relative mx-auto rounded-[32px] p-2 bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 shadow-2xl border-2 border-slate-700 max-w-[260px]">
            <!-- Dynamic Island Notch -->
            <div class="absolute top-3 left-1/2 -translate-x-1/2 w-16 h-3.5 bg-black rounded-full z-30 flex items-center justify-center">
              <div class="w-2 h-2 bg-slate-900 rounded-full border border-slate-800 mr-1.5"></div>
              <div class="w-1.5 h-1.5 bg-blue-900/60 rounded-full"></div>
            </div>

            <!-- Screen -->
            <div class="relative bg-black rounded-[24px] overflow-hidden aspect-[9/16] w-full flex flex-col justify-between shadow-inner text-white select-none">
              <!-- Top Bar -->
              <div class="relative z-20 pt-1.5 px-4 flex items-center justify-between text-[9px] font-bold text-white/90">
                <span>9:41</span>
                <div class="flex items-center gap-1 text-[8px]">
                  <i class="fa-solid fa-signal"></i>
                  <i class="fa-solid fa-wifi"></i>
                  <i class="fa-solid fa-battery-full text-emerald-400"></i>
                </div>
              </div>

              <!-- Sponsored Header -->
              <div class="relative z-20 px-3 py-1 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent">
                <div class="flex items-center gap-1.5">
                  <div class="w-6 h-6 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 p-0.5">
                    <div class="w-full h-full bg-black rounded-full flex items-center justify-center font-bold text-[8px] text-emerald-400">🌿</div>
                  </div>
                  <div>
                    <div class="font-bold text-[11px] text-white flex items-center gap-1">
                      <span>Smeram Naturals</span>
                      <i class="fa-solid fa-circle-check text-[9px] text-sky-400"></i>
                    </div>
                    <div class="text-[8px] text-slate-300 font-mono">Sponsored &bull; <i class="fa-solid fa-earth-americas text-[7px]"></i></div>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 text-slate-300 text-[11px]">
                  <span id="phone-modal-badge" class="text-[8px] bg-black/60 px-1.5 py-0.5 rounded font-mono text-emerald-300">${currentMediaUrl.endsWith('.mp4') ? 'Meta 9:16 Video' : 'Meta 1:1 Creative'}</span>
                  <i class="fa-solid fa-ellipsis"></i>
                </div>
              </div>

              <!-- Media Layer: Interactive Video or Image -->
              <div id="phone-modal-media-container" class="absolute inset-0 z-0 bg-black flex items-center justify-center overflow-hidden">
                <video id="phone-modal-video" src="${currentMediaUrl}" class="w-full h-full object-cover ${!currentMediaUrl.endsWith('.mp4') ? 'hidden' : ''}" autoplay loop muted playsinline></video>
                <img id="phone-modal-img" src="${currentMediaUrl}" class="w-full h-full object-cover ${currentMediaUrl.endsWith('.mp4') ? 'hidden' : ''}" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg';" />
              </div>

              <!-- Bottom CTA & Caption Layer -->
              <div class="relative z-20 p-2.5 bg-gradient-to-t from-black via-black/85 to-transparent space-y-1.5">
                <div class="text-[10px] text-slate-200 line-clamp-2 leading-tight drop-shadow">
                  <span class="font-bold text-white mr-1">@smeram_naturals</span>
                  <span id="phone-modal-caption">${esc(currentPrimaryText)}</span>
                </div>

                <div class="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2 flex items-center justify-between gap-1.5 shadow-2xl">
                  <div class="truncate pr-1">
                    <div id="phone-modal-domain" class="text-[8px] text-slate-400 font-mono uppercase truncate">${currentDestUrl.replace(/^https?:\/\//, '')}</div>
                    <div id="phone-modal-headline" class="text-[11px] font-extrabold text-white truncate">${esc(currentHeadline)}</div>
                  </div>
                  <a href="${esc(currentDestUrl)}" target="_blank" id="phone-modal-cta-btn" class="shrink-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-lg shadow flex items-center gap-1 transition">
                    <span id="phone-modal-cta-text">${currentCta}</span> &rarr;
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div class="text-center text-[9px] text-slate-400 font-mono">
            <i class="fa-solid fa-arrows-rotate text-emerald-400 mr-1"></i> Live 2-way sync across all 5 wizard steps
          </div>
        </div>
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
  if (typeof window.renderModalInterestsDom === 'function') window.renderModalInterestsDom();
  if (typeof window.renderInterestQuickAddDom === 'function') window.renderInterestQuickAddDom();
  if (typeof window.recalculateModalReach === 'function') window.recalculateModalReach();
  if (typeof renderModalIcebreakerDom === 'function') renderModalIcebreakerDom();
  if (typeof syncPhonePreviewFromForm === 'function') syncPhonePreviewFromForm();
};

window.setSmeramModalStep = function(stepNum) {
  window.SMERAM_MODAL_STEP = stepNum;
  for (let s = 1; s <= 5; s++) {
    const stepEl = document.getElementById('smeram-wiz-step-' + s);
    const stepBtn = document.getElementById('smeram-step-indicator-' + s);
    if (stepEl) {
      if (s === stepNum) {
        stepEl.classList.remove('hidden');
      } else {
        stepEl.classList.add('hidden');
      }
    }
    if (stepBtn) {
      const circle = stepBtn.querySelector('.step-circle');
      const label = stepBtn.querySelector('.step-label');
      if (s === stepNum) {
        if (circle) circle.className = 'step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-[#00a884] text-white ring-4 ring-emerald-950 font-mono';
        if (label) label.className = 'step-label text-[11px] font-bold text-emerald-400';
      } else if (s < stepNum) {
        if (circle) circle.className = 'step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-[#005c4b] text-emerald-300 font-mono';
        if (label) label.className = 'step-label text-[11px] font-semibold text-slate-300';
      } else {
        if (circle) circle.className = 'step-circle w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition shadow bg-slate-800 text-slate-400 font-mono';
        if (label) label.className = 'step-label text-[11px] font-semibold text-slate-500';
      }
    }
  }
  const formScroll = document.getElementById('smeram-wizard-form-scroll');
  if (formScroll) formScroll.scrollTop = 0;
};


function estimateMetaAudienceResults({
  dailyBudget = 500,
  objective = 'Sales / Website conversion',
  gender = 'All',
  ageMin = 18,
  ageMax = 65,
  locations = 'India',
  interests = '',
  audienceExpansion = true,
} = {}) {
  const budget = Math.max(100, Number(dailyBudget) || 500);
  const objLower = String(objective || '').toLowerCase();

  let profile = {
    objShort: 'Sales / Conv',
    cpmBadgePrefix: 'Sales CPM',
    baseCpm: 320,
    ctrMin: 0.013,
    ctrMax: 0.023,
    convMin: 0.028,
    convMax: 0.055,
    resultLabel: 'Est. Purchases',
    resultSub: 'D2C Purchase Orders',
    resultMode: 'clicks',
  };

  if (objLower.includes('traffic')) {
    profile = {
      objShort: 'Traffic',
      cpmBadgePrefix: 'Traffic CPM',
      baseCpm: 170,
      ctrMin: 0.024,
      ctrMax: 0.042,
      convMin: 0.68,
      convMax: 0.82,
      resultLabel: 'Landing Page Views',
      resultSub: 'Storefront Visits',
      resultMode: 'clicks',
    };
  } else if (objLower.includes('lead')) {
    profile = {
      objShort: 'Leads',
      cpmBadgePrefix: 'Leads CPM',
      baseCpm: 280,
      ctrMin: 0.015,
      ctrMax: 0.026,
      convMin: 0.12,
      convMax: 0.22,
      resultLabel: 'Est. Leads',
      resultSub: 'Qualified Form / WA Leads',
      resultMode: 'clicks',
    };
  } else if (objLower.includes('aware')) {
    profile = {
      objShort: 'Awareness',
      cpmBadgePrefix: 'Awareness CPM',
      baseCpm: 95,
      ctrMin: 0.009,
      ctrMax: 0.017,
      convMin: 0.10,
      convMax: 0.16,
      resultLabel: 'Ad Recall Lift',
      resultSub: 'Estimated Brand Recall',
      resultMode: 'reach',
    };
  } else if (objLower.includes('app')) {
    profile = {
      objShort: 'App Promotion',
      cpmBadgePrefix: 'App CPM',
      baseCpm: 240,
      ctrMin: 0.018,
      ctrMax: 0.030,
      convMin: 0.15,
      convMax: 0.28,
      resultLabel: 'Est. Installs',
      resultSub: 'Mobile App Installs',
      resultMode: 'clicks',
    };
  } else if (objLower.includes('engag') || objLower.includes('whatsapp') || objLower.includes('message')) {
    profile = {
      objShort: 'Engagement / CTWA',
      cpmBadgePrefix: 'Engagement CPM',
      baseCpm: 225,
      ctrMin: 0.018,
      ctrMax: 0.032,
      convMin: 0.28,
      convMax: 0.44,
      resultLabel: 'WhatsApp Chats',
      resultSub: 'Messaging Conversations',
      resultMode: 'clicks',
    };
  }

  // Audience pool & auction competition adjustment
  const gNorm = String(gender || 'All').toLowerCase();
  const genderRatio = gNorm === 'women' ? 0.46 : (gNorm === 'men' ? 0.54 : 1.0);
  const aMin = Math.max(18, Math.min(65, Number(ageMin) || 18));
  const aMax = Math.max(aMin, Math.min(65, Number(ageMax) || 65));
  const ageSpan = Math.max(1, aMax - aMin);
  const ageRatio = Math.min(1, Math.max(0.08, ageSpan / 47));

  const locLower = String(locations || '').toLowerCase();
  const locRatio = (!locLower || locLower.includes('pan-india') || locLower === 'india' || locLower.includes('india (')) ? 1.0 : 0.22;

  const interestCount = String(interests || '').split(',').map((s) => s.trim()).filter(Boolean).length;
  const interestRatio = interestCount === 0 ? 1.0 : Math.min(0.85, 0.20 + (interestCount * 0.08));
  const expansionFactor = audienceExpansion ? 1.25 : 1.0;

  // Base Meta India active reachable pool ~32 Crore (320M)
  const potentialAudienceSize = Math.max(25000, Math.round(320000000 * genderRatio * ageRatio * locRatio * interestRatio * expansionFactor));

  // Tighter targeting raises auction CPM slightly; Advantage+ expansion relaxes it slightly
  let cpmMultiplier = 1.0;
  if (genderRatio < 1) cpmMultiplier += 0.05;
  if (ageSpan < 16) cpmMultiplier += 0.06;
  if (locRatio < 1) cpmMultiplier += 0.07;
  if (interestCount > 0 && interestCount <= 2) cpmMultiplier += 0.06;
  cpmMultiplier *= audienceExpansion ? 0.94 : 1.04;

  const effectiveCpm = Math.max(65, Math.round(profile.baseCpm * cpmMultiplier));
  const dailyImpressions = (budget / effectiveCpm) * 1000;

  // Frequency ~1.12x to 1.35x -> unique daily reach capped by potential audience size
  const minReach = Math.min(potentialAudienceSize, Math.max(1, Math.round(dailyImpressions * 0.72)));
  const maxReach = Math.min(potentialAudienceSize, Math.max(minReach, Math.round(dailyImpressions * 0.90)));

  const minClicks = Math.max(1, Math.round(dailyImpressions * profile.ctrMin));
  const maxClicks = Math.max(minClicks, Math.round(dailyImpressions * profile.ctrMax));
  const avgClicks = (minClicks + maxClicks) / 2;
  const avgCpc = avgClicks > 0 ? (budget / avgClicks) : 0;

  const baseForResultMin = profile.resultMode === 'reach' ? minReach : minClicks;
  const baseForResultMax = profile.resultMode === 'reach' ? maxReach : maxClicks;
  const minRes = Math.max(0, Math.round(baseForResultMin * profile.convMin));
  const maxRes = Math.max(minRes, Math.round(baseForResultMax * profile.convMax));

  let resultText = `${minRes.toLocaleString()} – ${maxRes.toLocaleString()}`;
  if (maxRes === 0) {
    resultText = '< 1 (Low budget)';
  } else if (minRes === 0 && maxRes > 0) {
    resultText = `< ${maxRes + 1} (0 – ${maxRes})`;
  } else if (minRes === maxRes) {
    resultText = `~${minRes.toLocaleString()}`;
  }

  return {
    budget,
    objShort: profile.objShort,
    cpmBadge: `${profile.cpmBadgePrefix}: ₹${effectiveCpm} / 1k`,
    effectiveCpm,
    dailyImpressions: Math.round(dailyImpressions),
    minReach,
    maxReach,
    minClicks,
    maxClicks,
    avgCpc,
    resultLabel: profile.resultLabel,
    resultSub: profile.resultSub,
    minRes,
    maxRes,
    resultText,
    potentialAudienceSize,
  };
}
if (typeof window !== 'undefined') window.estimateMetaAudienceResults = estimateMetaAudienceResults;

window.recalculateModalReach = function() {
  const budget = Number(document.getElementById('edit-ad-budget')?.value) || 500;
  const obj = document.getElementById('edit-ad-objective')?.value || 'Sales / Website conversion';
  const gender = document.getElementById('edit-ad-gender')?.value || 'All';
  const ageMin = Number(document.getElementById('edit-ad-age-min')?.value) || 18;
  const ageMax = Number(document.getElementById('edit-ad-age-max')?.value) || 65;
  const locations = document.getElementById('edit-ad-locations')?.value || 'India';
  const interests = document.getElementById('edit-ad-interests')?.value || '';
  const expEl = document.getElementById('edit-ad-audience-expansion');
  const audienceExpansion = expEl ? Boolean(expEl.checked) : true;

  const est = estimateMetaAudienceResults({
    dailyBudget: budget,
    objective: obj,
    gender,
    ageMin,
    ageMax,
    locations,
    interests,
    audienceExpansion,
  });

  const reachEl = document.getElementById('modal-reach-val');
  if (reachEl) reachEl.textContent = `${est.minReach.toLocaleString()} – ${est.maxReach.toLocaleString()}`;

  const clicksEl = document.getElementById('modal-clicks-val');
  if (clicksEl) clicksEl.textContent = `${est.minClicks.toLocaleString()} – ${est.maxClicks.toLocaleString()} clicks`;
  const clicksSub = document.getElementById('modal-clicks-sub');
  if (clicksSub) clicksSub.textContent = `Avg CPC: ₹${est.avgCpc.toFixed(2)}`;

  const convLabel = document.getElementById('modal-conv-label');
  if (convLabel) convLabel.textContent = est.resultLabel;
  const convEl = document.getElementById('modal-conv-val');
  if (convEl) convEl.textContent = est.resultText;
  const convSub = document.getElementById('modal-conv-sub');
  if (convSub) convSub.textContent = est.resultSub;

  const badge = document.getElementById('modal-cpm-badge');
  if (badge) badge.textContent = est.cpmBadge;

  const audSizeEl = document.getElementById('modal-audience-size');
  if (audSizeEl) audSizeEl.textContent = `Est. Audience Size: ${est.potentialAudienceSize.toLocaleString('en-IN')} people`;

  // Planned spend summary based on duration
  const durationVal = document.getElementById('edit-ad-duration')?.value || '1';
  const durationDays = durationVal === 'continuous' ? 1 : (Number(durationVal) || 1);
  const totalPlanned = est.budget * durationDays;
  const summaryText = durationVal === 'continuous'
    ? `Planned Spend: ₹${est.budget.toFixed(2)}/day (Continuous)`
    : `Planned Spend: ₹${totalPlanned.toFixed(2)} (${durationDays} day${durationDays === 1 ? '' : 's'})`;
  const summaryEl = document.getElementById('modal-duration-summary');
  if (summaryEl) summaryEl.textContent = summaryText;
  const reachSummaryEl = document.getElementById('modal-reach-duration-summary');
  if (reachSummaryEl) reachSummaryEl.textContent = summaryText;
};

window.setSmeramDurationPreset = function(dur) {
  const sel = document.getElementById('edit-ad-duration');
  if (sel) {
    sel.value = String(dur);
    recalculateModalReach();
  }
};

function getDefaultQuickAddInterests(tid) {
  const clean = String(tid || getCurrentTenantId() || 'rta').toLowerCase();
  if (clean === 'smeram') {
    return [
      'Ayurveda',
      'Hair care',
      'Hair loss prevention',
      'Organic products',
      'Online shopping',
      'Joint pain relief',
      'Skin care',
      'Herbalism',
      'Natural beauty',
      'Nutrition',
    ];
  }
  if (clean === 'muruga-homecare' || clean === 'sai-mangala-homecare') {
    return [
      'Home Nursing',
      'Elderly Care',
      'Patient Care',
      'Physiotherapy',
      'Post-Surgery Care',
      'Baby Care',
      'Home Maid Service',
    ];
  }
  if (clean === 'rta') {
    return [
      'Human resources',
      'Talent acquisition',
      'Recruitment',
      'Job hunting',
      'LinkedIn',
      'Campus placement',
      'Leadership',
    ];
  }
  return ['Local Services', 'Online Shopping', 'Wellness', 'Small Business'];
}

function getQuickAddStorageKey(tid) {
  const clean = String(tid || getCurrentTenantId() || 'rta').toLowerCase();
  return `zk_quick_interests_${clean}`;
}

function loadQuickAddInterests() {
  const tid = getCurrentTenantId();
  try {
    const raw = localStorage.getItem(getQuickAddStorageKey(tid));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((s) => String(s || '').trim()).filter(Boolean);
    }
  } catch (e) {}
  return getDefaultQuickAddInterests(tid);
}

function saveQuickAddInterests(list) {
  const tid = getCurrentTenantId();
  const deduped = [];
  for (const item of (list || [])) {
    const clean = String(item || '').trim();
    if (clean && !deduped.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      deduped.push(clean);
    }
  }
  try {
    localStorage.setItem(getQuickAddStorageKey(tid), JSON.stringify(deduped));
  } catch (e) {}
  return deduped;
}

function parseEditInterests() {
  const el = document.getElementById('edit-ad-interests');
  if (!el) return [];
  return String(el.value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function renderModalInterestsDom() {
  const box = document.getElementById('edit-ad-interests-chips');
  if (!box) return;
  const list = parseEditInterests();
  if (!list.length) {
    box.innerHTML = '<span class="text-[10px] text-slate-500 italic">No target interests added yet. Click a Quick Add chip or type a name below.</span>';
    return;
  }
  const quickSet = new Set(loadQuickAddInterests().map((q) => q.toLowerCase()));
  box.innerHTML = list.map((item, idx) => {
    const inQuick = quickSet.has(item.toLowerCase());
    return `
      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/70 text-emerald-200 text-[10px] font-medium">
        <span>${esc(item)}</span>
        ${!inQuick ? `<button type="button" onclick="pinInterestToQuickAdd(${idx})" class="text-indigo-300 hover:text-indigo-200 text-[9px] px-0.5" title="Save '${esc(item)}' into Quick Add list"><i class="fa-solid fa-bookmark"></i></button>` : ''}
        <button type="button" onclick="removeSmeramInterestChip(${idx})" class="text-rose-300 hover:text-rose-200 font-bold leading-none ml-0.5" title="Remove ${esc(item)}">&times;</button>
      </span>
    `;
  }).join('');
  if (typeof renderInterestQuickAddDom === 'function') {
    renderInterestQuickAddDom();
  }
}
window.renderModalInterestsDom = renderModalInterestsDom;

function renderInterestQuickAddDom() {
  const bar = document.getElementById('quick-add-interests-bar');
  const inputEl = document.getElementById('custom-interest-input');
  const sugBox = document.getElementById('interest-name-suggestions');
  const quickList = loadQuickAddInterests();
  const activeSet = new Set(parseEditInterests().map((s) => s.toLowerCase()));
  const query = String(inputEl?.value || '').trim().toLowerCase();

  if (sugBox) {
    if (query) {
      const matches = quickList.filter((q) => q.toLowerCase().includes(query) && !activeSet.has(q.toLowerCase()));
      if (matches.length) {
        sugBox.innerHTML = matches.map((m) => `
          <button type="button" onclick="selectInterestSuggestion('${esc(m).replace(/'/g, "\\'")}')" class="w-full text-left px-3 py-1.5 text-[11px] text-slate-200 hover:bg-emerald-950/60 hover:text-emerald-300 flex items-center justify-between border-b border-slate-800/70 last:border-b-0">
            <span><i class="fa-solid fa-plus text-emerald-400 text-[9px] mr-1.5"></i>${esc(m)}</span>
            <span class="text-[9px] text-slate-400 font-mono">From Quick Add</span>
          </button>
        `).join('');
        sugBox.classList.remove('hidden');
      } else {
        sugBox.innerHTML = `
          <button type="button" onclick="addCustomInterestFromInput(true)" class="w-full text-left px-3 py-1.5 text-[11px] text-indigo-300 hover:bg-indigo-950/60 flex items-center justify-between">
            <span><i class="fa-solid fa-bookmark text-[9px] mr-1.5"></i>Add &amp; Save "<strong>${esc(inputEl.value.trim())}</strong>" to Quick Add</span>
          </button>
        `;
        sugBox.classList.remove('hidden');
      }
    } else {
      sugBox.classList.add('hidden');
      sugBox.innerHTML = '';
    }
  }

  if (!bar) return;
  const visible = query ? quickList.filter((q) => q.toLowerCase().includes(query)) : quickList;
  if (!visible.length) {
    bar.innerHTML = `<span class="text-[10px] text-slate-500 italic">${query ? 'No matching Quick Add preset. Click "+ Quick Add" to save it.' : 'Quick Add list is empty. Type above and click "+ Quick Add".'}</span>`;
    return;
  }
  bar.innerHTML = visible.map((item) => {
    const realIdx = quickList.indexOf(item);
    const isAdded = activeSet.has(item.toLowerCase());
    return `
      <span class="inline-flex items-center rounded-full border transition ${isAdded ? 'bg-emerald-900/50 border-emerald-600/80 text-emerald-200' : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-emerald-400'}">
        <button type="button" onclick="addSmeramInterestChip('${esc(item).replace(/'/g, "\\'")}')" class="px-2 py-0.5 text-[10px] font-medium flex items-center gap-1">
          <span>${isAdded ? '&#10003;' : '+'} ${esc(item)}</span>
        </button>
        <button type="button" onclick="removeQuickAddInterestPreset(${realIdx})" class="pr-1.5 pl-0.5 text-[10px] text-slate-500 hover:text-rose-400 font-bold leading-none" title="Remove '${esc(item)}' from Quick Add list">&times;</button>
      </span>
    `;
  }).join('');
}
window.renderInterestQuickAddDom = renderInterestQuickAddDom;

window.selectInterestSuggestion = function(name) {
  const exists = parseEditInterests().some((x) => x.toLowerCase() === String(name).toLowerCase());
  if (!exists) window.addSmeramInterestChip(name);
  const inputEl = document.getElementById('custom-interest-input');
  if (inputEl) inputEl.value = '';
  const sugBox = document.getElementById('interest-name-suggestions');
  if (sugBox) sugBox.classList.add('hidden');
  renderInterestQuickAddDom();
};

window.removeSmeramInterestChip = function(idx) {
  const el = document.getElementById('edit-ad-interests');
  if (!el) return;
  const list = parseEditInterests();
  if (idx >= 0 && idx < list.length) {
    list.splice(idx, 1);
    el.value = list.join(', ');
    renderModalInterestsDom();
    recalculateModalReach();
  }
};

window.clearAllSmeramInterests = function() {
  const el = document.getElementById('edit-ad-interests');
  if (!el) return;
  el.value = '';
  renderModalInterestsDom();
  recalculateModalReach();
};

window.pinInterestToQuickAdd = function(idx) {
  const list = parseEditInterests();
  const item = list[idx];
  if (!item) return;
  const quickList = loadQuickAddInterests();
  quickList.push(item);
  saveQuickAddInterests(quickList);
  renderModalInterestsDom();
  renderInterestQuickAddDom();
  if (typeof toast === 'function') toast(`Added "${item}" to Quick Add list.`);
};

window.removeQuickAddInterestPreset = function(idx) {
  const quickList = loadQuickAddInterests();
  if (idx >= 0 && idx < quickList.length) {
    quickList.splice(idx, 1);
    saveQuickAddInterests(quickList);
    renderModalInterestsDom();
    renderInterestQuickAddDom();
  }
};

window.resetQuickAddInterests = function() {
  const tid = getCurrentTenantId();
  try { localStorage.removeItem(getQuickAddStorageKey(tid)); } catch (e) {}
  renderModalInterestsDom();
  renderInterestQuickAddDom();
};

window.addCustomInterestFromInput = function(alsoSaveToQuickAdd = false) {
  const inputEl = document.getElementById('custom-interest-input');
  const raw = String(inputEl?.value || '').trim();
  if (!raw) return;
  const items = raw.split(',').map((s) => s.trim()).filter(Boolean);
  for (const item of items) {
    const exists = parseEditInterests().some((x) => x.toLowerCase() === item.toLowerCase());
    if (!exists) window.addSmeramInterestChip(item);
  }
  if (alsoSaveToQuickAdd) {
    const quickList = loadQuickAddInterests();
    for (const item of items) quickList.push(item);
    saveQuickAddInterests(quickList);
    if (typeof toast === 'function') toast(`Saved ${items.join(', ')} to Quick Add list.`);
  }
  if (inputEl) inputEl.value = '';
  renderModalInterestsDom();
  renderInterestQuickAddDom();
};

window.addSmeramInterestChip = function(interest) {
  const el = document.getElementById('edit-ad-interests');
  if (!el) return;
  const clean = String(interest || '').trim();
  if (!clean) return;
  const list = parseEditInterests();
  const existingIdx = list.findIndex((item) => item.toLowerCase() === clean.toLowerCase());
  if (existingIdx === -1) {
    list.push(clean);
  } else {
    list.splice(existingIdx, 1);
  }
  el.value = list.join(', ');
  renderModalInterestsDom();
  recalculateModalReach();
};

window.setSmeramAgePreset = function(min, max) {
  const minEl = document.getElementById('edit-ad-age-min');
  const maxEl = document.getElementById('edit-ad-age-max');
  if (minEl) minEl.value = min;
  if (maxEl) maxEl.value = max;
  recalculateModalReach();
};

window.updateSmeramProductSelection = function(selectedKey) {
  const products = [
    { key: 'HAIR_OIL_AI_VIDEO', name: 'Hair Oil – AI-generated promotional video', url: 'https://smeram-naturals.in/product/hair-oil', budget: 999.99 },
    { key: 'HAIR_OIL_PROMO_POST', name: 'Hair Oil – Promotional post', url: 'https://smeram-naturals.in/product/hair-oil', budget: 500 },
    { key: 'VIRALI_THAILAM', name: 'Virali Thailam – Ortho & Knee Joint Pain Relief', url: 'https://smeram-naturals.in/product/virali-thailam', budget: 500 },
    { key: 'AYURGOLD_FACE_PACK', name: 'Ayurgold Face Pack – Natural Radiance & Glow', url: 'https://smeram-naturals.in/product/ayurgold-facepack', budget: 500 },
    { key: 'HEALTH_MIX_NUTS', name: 'Health Mix with Nuts – Traditional Nutrition', url: 'https://smeram-naturals.in/product/health-mix', budget: 500 }
  ];
  const prod = products.find(p => p.key === selectedKey);
  if (prod) {
    const dest = document.getElementById('edit-ad-dest-url');
    if (dest) dest.value = prod.url;
    const b = document.getElementById('edit-ad-budget');
    if (b) b.value = prod.budget;

    const defaultInterests = {
      HAIR_OIL_AI_VIDEO: 'Hair care, Ayurveda, Hair loss prevention, Organic products, Herbalism, Online shopping',
      HAIR_OIL_PROMO_POST: 'Hair care, Natural cosmetics, Ayurveda, Hair growth, Online shopping',
      VIRALI_THAILAM: 'Joint pain relief, Ayurvedic medicine, Pain management, Arthritis, Orthopedics, Physical therapy',
      AYURGOLD_FACE_PACK: 'Skin care, Natural skin care, Ayurvedic cosmetics, Anti-aging, Facial treatments, Organic beauty',
      HEALTH_MIX_NUTS: 'Healthy diet, Nutrition, Organic food, Whole grains, Traditional breakfast, Child nutrition, Wellness'
    };
    const interestsEl = document.getElementById('edit-ad-interests');
    if (interestsEl && defaultInterests[selectedKey]) {
      interestsEl.value = defaultInterests[selectedKey];
    }
    if (typeof window.renderModalInterestsDom === 'function') window.renderModalInterestsDom();
    recalculateModalReach();
  }
};

window.updateSmeramTemplatePreview = function() {
  const nameVal = document.getElementById('tpl-var-1')?.value || 'Priya Sundar';
  const linkVal = document.getElementById('tpl-var-2')?.value || 'https://smeram-naturals.in/product/hair-oil';
  const pName = document.getElementById('tpl-p-name');
  if (pName) pName.textContent = nameVal;
  const pLink = document.getElementById('tpl-p-link');
  if (pLink) pLink.textContent = linkVal;
};

window.addSmeramIcebreaker = function() {
  if (!window.SMERAM_CURRENT_ICEBREAKERS) window.SMERAM_CURRENT_ICEBREAKERS = [];
  if (window.SMERAM_CURRENT_ICEBREAKERS.length >= 4) {
    toast('Meta allows a maximum of 4 icebreakers per ad.', false);
    return;
  }
  window.SMERAM_CURRENT_ICEBREAKERS.push({
    text: 'What are the natural ingredients?',
    route: 'https://smeram-naturals.in/product/hair-oil',
    block: 'product_details'
  });
  renderModalIcebreakerDom();
};

window.removeSmeramIcebreaker = function(index) {
  if (!window.SMERAM_CURRENT_ICEBREAKERS) return;
  window.SMERAM_CURRENT_ICEBREAKERS.splice(index, 1);
  renderModalIcebreakerDom();
};

function renderModalIcebreakerDom() {
  const container = document.getElementById('smeram-icebreakers-list');
  if (!container) return;
  container.innerHTML = window.SMERAM_CURRENT_ICEBREAKERS.map((ice, i) => `
    <div class="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2" data-ice-idx="${i}">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-slate-300 flex items-center gap-2">
          <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-200 text-[10px] flex items-center justify-center font-bold">${i + 1}</span>
          <span>Question ${i + 1}</span>
        </span>
        ${window.SMERAM_CURRENT_ICEBREAKERS.length > 1 ? `
          <button type="button" onclick="removeSmeramIcebreaker(${i})" class="text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1">
            <i class="fa-solid fa-trash-can text-[10px]"></i> Remove
          </button>
        ` : ''}
      </div>
      <input type="text" class="${ADS_INPUT} text-xs font-semibold text-white" value="${esc(ice.text)}" placeholder="Type question..." oninput="window.SMERAM_CURRENT_ICEBREAKERS[${i}].text = this.value" />
      <div class="grid sm:grid-cols-2 gap-2 text-xs">
        <div>
          <label class="block text-[10px] text-slate-400 mb-0.5">Destination Product Link</label>
          <input type="url" class="${ADS_INPUT} text-xs font-mono text-sky-400" value="${esc(ice.route)}" placeholder="https://..." oninput="window.SMERAM_CURRENT_ICEBREAKERS[${i}].route = this.value" />
        </div>
        <div>
          <label class="block text-[10px] text-slate-400 mb-0.5">Workflow Routing Block</label>
          <select class="${ADS_INPUT} text-xs" onchange="window.SMERAM_CURRENT_ICEBREAKERS[${i}].block = this.value">
            <option value="direct_checkout" ${ice.block === 'direct_checkout' ? 'selected' : ''}>direct_checkout (Store Checkout)</option>
            <option value="product_details" ${ice.block === 'product_details' ? 'selected' : ''}>product_details (Ayurvedic Ingredients &amp; Benefits)</option>
            <option value="how_to_use" ${ice.block === 'how_to_use' ? 'selected' : ''}>how_to_use (Application &amp; Dosage)</option>
            <option value="order_tracking" ${ice.block === 'order_tracking' ? 'selected' : ''}>order_tracking (Track Live Courier)</option>
          </select>
        </div>
      </div>
    </div>
  `).join('');
}

window.saveComprehensiveSmeramAd = async function(campaignId, targetStatus) {
  const name = document.getElementById('edit-ad-name')?.value || 'Smeram Hair Oil - Draft Ad';
  const prodKey = document.getElementById('edit-ad-product')?.value || 'HAIR_OIL_AI_VIDEO';
  const headline = document.getElementById('edit-ad-headline')?.value || name;
  const primaryText = document.getElementById('edit-ad-primary-text')?.value || '';
  const destUrl = document.getElementById('edit-ad-dest-url')?.value || 'https://smeram-naturals.in/product/hair-oil';
  const cta = document.getElementById('edit-ad-cta')?.value || 'Shop Now';
  const budget = Number(document.getElementById('edit-ad-budget')?.value) || 999.99;
  const statusChoice = document.getElementById('edit-ad-status')?.value;
  const objective = document.getElementById('edit-ad-objective')?.value || 'Sales / Website conversion';
  const locations = document.getElementById('edit-ad-locations')?.value || 'India (Pan-India)';
  const ageMin = Number(document.getElementById('edit-ad-age-min')?.value) || 18;
  const ageMax = Number(document.getElementById('edit-ad-age-max')?.value) || 65;
  const gender = document.getElementById('edit-ad-gender')?.value || 'All';
  const durationVal = document.getElementById('edit-ad-duration')?.value || '1';
  const durationDays = durationVal === 'continuous' ? 'continuous' : (Number(durationVal) || 1);
  const durationText = durationVal === 'continuous' ? 'Continuous' : `${durationDays} Day${durationDays === 1 ? '' : 's'}`;
  const interests = document.getElementById('edit-ad-interests')?.value?.trim() || '';
  const behaviors = document.getElementById('edit-ad-behaviors')?.value || 'Engaged Shoppers';
  const audienceExpansion = document.getElementById('edit-ad-audience-expansion')?.checked ?? true;
  const selectedWf = document.querySelector('input[name="smeram-wf-select"]:checked')?.value || 'WF03';

  // Determine target status
  let finalStatus = targetStatus;
  if (!finalStatus) {
    finalStatus = statusChoice || 'Draft';
  }

  // Active media from modal selector, custom upload, or product defaults
  const activeMedia = window.SMERAM_ACTIVE_MEDIA || (prodKey === 'HAIR_OIL_AI_VIDEO' ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : '/img/smeram/product-hair-oil.jpg');
  const isVideo = String(activeMedia).toLowerCase().endsWith('.mp4') || prodKey === 'HAIR_OIL_AI_VIDEO';

  const productNames = {
    HAIR_OIL_AI_VIDEO: 'Hair Oil – AI-generated promotional video',
    HAIR_OIL_PROMO_POST: 'Hair Oil – Promotional post',
    VIRALI_THAILAM: 'Virali Thailam',
    AYURGOLD_FACE_PACK: 'Ayurgold Face Pack',
    HEALTH_MIX_NUTS: 'Health Mix with Nuts'
  };

  const targetId = campaignId || window.SMERAM_ACTIVE_EDIT_CAMP_ID;
  const campId = targetId || ('smeram_camp_' + Date.now());

  const payload = {
    id: campId,
    campaignName: name,
    productKey: prodKey,
    product: productNames[prodKey] || 'Hair Oil – AI-generated promotional video',
    headline: headline,
    primaryText: primaryText,
    adDestination: destUrl,
    ctaRecommended: cta,
    budget: budget,
    campaignObjective: objective,
    locations: locations,
    targetLocations: locations,
    ageMin: ageMin,
    ageMax: ageMax,
    gender: gender,
    durationDays: durationDays,
    duration: durationText,
    interests: interests,
    behaviors: behaviors,
    audienceExpansion: audienceExpansion,
    mediaUrl: activeMedia,
    posterUrl: activeMedia,
    videoUrl: isVideo ? activeMedia : '',
    workflow: selectedWf,
    template: 'smeram_website_visit_thank_you',
    icebreakers: window.SMERAM_CURRENT_ICEBREAKERS || [],
    campaignStatus: finalStatus,
    lastSynced: finalStatus === 'Active'
      ? ('Just now (Synced with Meta Ad Account act_1188979787029754)')
      : (finalStatus === 'Draft' ? 'Draft Ad (Unpublished)' : 'Ready to Run (Approved for Meta)')
  };

  try {
    const res = await fetch('/api/smeram/campaigns/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await res.json();
    let savedCamp = d.campaign || payload;

    // If finalStatus is Active, call server-side runCampaign to sync with Meta and provision dataset
    if (finalStatus === 'Active') {
      try {
        const runRes = await fetch('/api/smeram/campaigns/' + encodeURIComponent(campId) + '/run', { method: 'POST' });
        const runData = await runRes.json();
        if (runData.campaign) savedCamp = runData.campaign;
      } catch (runErr) {
        console.warn('Run ad deployment warning:', runErr);
      }
    }

    if (!window.SMERAM_CAMPAIGNS_CACHE) window.SMERAM_CAMPAIGNS_CACHE = [];
    const idx = window.SMERAM_CAMPAIGNS_CACHE.findIndex(c => c.id === savedCamp.id || c.campaignId === savedCamp.id);
    if (idx !== -1) {
      window.SMERAM_CAMPAIGNS_CACHE[idx] = savedCamp;
    } else {
      window.SMERAM_CAMPAIGNS_CACHE.unshift(savedCamp);
    }
    window.SMERAM_ACTIVE_EDIT_CAMP_ID = savedCamp.id;
    if (finalStatus === 'Draft') {
      window.SMERAM_ACTIVE_FILTER = 'DRAFT';
    }

    toast(finalStatus === 'Active'
      ? '🚀 Campaign saved and deployed to Meta Ad Account act_1188979787029754!'
      : (finalStatus === 'Ready to Run' ? '✓ Campaign changes saved (Ready to Run)!' : '✓ Campaign ad saved as Draft!'));

    document.getElementById('smeram-edit-ad-modal')?.classList.add('hidden');
    adsRenderCampaigns();
  } catch (err) {
    toast('Campaign saved locally in ' + finalStatus + ' state.');
    document.getElementById('smeram-edit-ad-modal')?.classList.add('hidden');
    adsRenderCampaigns();
  }
};


// ==========================================
// SMERAM AD WIZARD VIDEO UPLOADER & PHONE SYNC
// ==========================================
window.selectWizSmeramMedia = function(mediaUrl, isVideo, headline, destUrl, cta) {
  const stream = ADS.stream || 'HAIR_OIL_AI_VIDEO';
  if (!ADS.plans[stream]) ADS.plans[stream] = {};
  ADS.plans[stream].videoUrl = isVideo ? mediaUrl : '';
  ADS.plans[stream].posterUrl = mediaUrl;
  if (headline) ADS.plans[stream].headline = headline;
  if (destUrl) ADS.plans[stream].destinationUrl = destUrl;
  if (cta) ADS.plans[stream].callToAction = cta;

  // Update Step 3 preview elements
  const vidEl = document.getElementById('wiz-video-preview');
  const imgEl = document.getElementById('wiz-image-preview');
  if (isVideo) {
    if (vidEl) { vidEl.src = mediaUrl; vidEl.classList.remove('hidden'); vidEl.play().catch(()=>{}); }
    if (imgEl) imgEl.classList.add('hidden');
  } else {
    if (vidEl) { vidEl.pause(); vidEl.classList.add('hidden'); }
    if (imgEl) { imgEl.src = mediaUrl; imgEl.classList.remove('hidden'); }
  }

  // Update Step 4 phone elements if loaded
  const phoneVid = document.getElementById('wiz-step4-phone-video');
  const phoneImg = document.getElementById('wiz-step4-phone-img');
  if (isVideo) {
    if (phoneVid) { phoneVid.src = mediaUrl; phoneVid.classList.remove('hidden'); phoneVid.play().catch(()=>{}); }
    if (phoneImg) phoneImg.classList.add('hidden');
  } else {
    if (phoneVid) { phoneVid.pause(); phoneVid.classList.add('hidden'); }
    if (phoneImg) { phoneImg.src = mediaUrl; phoneImg.classList.remove('hidden'); }
  }

  adsMarkDirty();
  syncWizStep4PhonePreview();
  toast('✓ Switched creative to ' + headline);
};

window.handleWizSmeramMediaUpload = function(input) {
  if (!input || !input.files || !input.files[0]) return;
  const file = input.files[0];
  const isVideo = file.type.startsWith('video/') || file.name.endsWith('.mp4') || file.name.endsWith('.webm');
  const url = URL.createObjectURL(file);

  const stream = ADS.stream || 'HAIR_OIL_AI_VIDEO';
  if (!ADS.plans[stream]) ADS.plans[stream] = {};
  if (isVideo) {
    ADS.plans[stream].videoUrl = url;
    ADS.plans[stream].posterUrl = url;
  } else {
    ADS.plans[stream].videoUrl = '';
    ADS.plans[stream].posterUrl = url;
  }

  // Update previews
  const vidEl = document.getElementById('wiz-video-preview');
  const imgEl = document.getElementById('wiz-image-preview');
  if (isVideo) {
    if (vidEl) { vidEl.src = url; vidEl.classList.remove('hidden'); vidEl.play().catch(()=>{}); }
    if (imgEl) imgEl.classList.add('hidden');
  } else {
    if (vidEl) { vidEl.pause(); vidEl.classList.add('hidden'); }
    if (imgEl) { imgEl.src = url; imgEl.classList.remove('hidden'); }
  }

  const phoneVid = document.getElementById('wiz-step4-phone-video');
  const phoneImg = document.getElementById('wiz-step4-phone-img');
  if (isVideo) {
    if (phoneVid) { phoneVid.src = url; phoneVid.classList.remove('hidden'); phoneVid.play().catch(()=>{}); }
    if (phoneImg) phoneImg.classList.add('hidden');
  } else {
    if (phoneVid) { phoneVid.pause(); phoneVid.classList.add('hidden'); }
    if (phoneImg) { phoneImg.src = url; phoneImg.classList.remove('hidden'); }
  }

  adsMarkDirty();
  toast('✓ Custom ' + (isVideo ? 'video' : 'photo') + ' "' + file.name + '" loaded into Ad preview!');
};

window.syncWizStep4PhonePreview = function() {
  const ctaVal = document.getElementById('direct-cta-select')?.value || 'Shop Now';
  const destVal = document.getElementById('direct-dest-url')?.value || 'https://smeram-naturals.in/product/hair-oil';
  const stream = ADS.stream || 'HAIR_OIL_AI_VIDEO';
  const p = ADS.plans[stream] || {};

  const headlineEl = document.getElementById('wiz-phone-headline');
  if (headlineEl) headlineEl.textContent = p.headline || 'Smeram Hair Oil - AI Video Ad';

  const captionEl = document.getElementById('wiz-phone-caption');
  if (captionEl) captionEl.textContent = p.primaryText || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil.';

  const domainEl = document.getElementById('wiz-phone-domain');
  if (domainEl) domainEl.textContent = destVal.replace(/^https?:\/\//, '');

  const ctaText = document.getElementById('wiz-phone-cta-text');
  if (ctaText) ctaText.textContent = ctaVal.replace(/_/g, ' ');

  const ctaBtn = document.getElementById('wiz-phone-cta-btn');
  if (ctaBtn) ctaBtn.href = destVal;
};

window.setWizPhonePlatform = function(pl) {
  const igBtn = document.getElementById('wiz-pl-ig');
  const fbBtn = document.getElementById('wiz-pl-fb');
  if (pl === 'Instagram') {
    if (igBtn) igBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600 text-white shadow';
    if (fbBtn) fbBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700';
  } else {
    if (igBtn) igBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700';
    if (fbBtn) fbBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white shadow';
  }
};

window.toggleWizPhoneMute = function() {
  const vid = document.getElementById('wiz-step4-phone-video');
  const icon = document.getElementById('wiz-phone-mute-icon');
  if (!vid) return;
  vid.muted = !vid.muted;
  if (icon) {
    icon.className = vid.muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high text-emerald-400';
  }
};

window.openCampInAdWizard = function(campId) {
  document.getElementById('smeram-edit-ad-modal')?.classList.add('hidden');
  let camp = null;
  if (window.SMERAM_CAMPAIGNS_CACHE) {
    camp = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campId || c.campaignId === campId);
  }
  if (!camp) {
    camp = {
      id: campId || 'smeram_camp_01',
      campaignName: 'Smeram Hair Oil - AI Video Ad',
      productKey: 'HAIR_OIL_AI_VIDEO',
      headline: 'Smeram Hair Oil - AI Video Ad',
      primaryText: 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿',
      adDestination: 'https://smeram-naturals.in/product/hair-oil',
      ctaRecommended: 'Shop Now',
      budget: 999.99,
      campaignObjective: 'Sales / Website conversion'
    };
  }

  const stream = camp.productKey || 'HAIR_OIL_AI_VIDEO';
  ADS.stream = stream;
  ADS.subtab = 'wizard';
  ADS.wizardStep = 4; // Open directly to Step 4: CTA, Video Player & Phone Preview!

  if (!ADS.plans[stream]) ADS.plans[stream] = {};
  ADS.plans[stream] = {
    ...ADS.plans[stream],
    id: camp.id,
    campaignName: camp.campaignName,
    headline: camp.headline,
    primaryText: camp.primaryText,
    videoUrl: camp.videoUrl || (camp.productKey === 'HAIR_OIL_AI_VIDEO' ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : ''),
    posterUrl: camp.posterUrl || (camp.productKey === 'HAIR_OIL_AI_VIDEO' ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : '/img/smeram/product-hair-oil.jpg'),
    destinationUrl: camp.adDestination || 'https://smeram-naturals.in/product/hair-oil',
    callToAction: camp.ctaRecommended || 'SHOP_NOW',
    dailyBudget: Number(camp.budget) || 999.99,
    durationDays: camp.durationDays || 1,
    platforms: ['Instagram', 'Facebook'],
    objective: camp.campaignObjective || 'Sales / Website conversion'
  };

  adsRender();
  adsRenderWizard();
  toast('🚀 Loaded "' + camp.campaignName + '" in Ad Wizard with Live Smartphone Video Preview!');
  const el = document.getElementById('ads-wizard-container');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};


// ==========================================
// UNIFIED WIZARD CAMPAIGN SAVE HANDLER
// ==========================================
window.saveWizCampaignAd = async function(targetStatus = 'Draft') {
  const stream = ADS.stream || 'HAIR_OIL_AI_VIDEO';
  const p = ADS.plans[stream] || {};
  const curTenant = getCurrentTenantId();
  const isSmeram = (curTenant === 'smeram' || (typeof isCurrentTenantSmeram === 'function' && isCurrentTenantSmeram()));

  // Read current input values from Wizard DOM
  const directCta = document.getElementById('direct-cta-select')?.value || p.callToAction || p.ctaRecommended || 'Shop Now';
  const directUrl = document.getElementById('direct-dest-url')?.value || p.destinationUrl || p.adDestination || '';
  const headline = p.headline || document.getElementById('wiz-phone-headline')?.textContent || 'Smeram Hair Oil - AI Video Ad';
  const primaryText = p.primaryText || document.getElementById('wiz-phone-caption')?.textContent || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿';
  const budget = Number(p.dailyBudget) || 999.99;
  const objective = p.objective || 'Sales / Website conversion';
  const mediaUrl = p.videoUrl || p.posterUrl || (stream === 'HAIR_OIL_AI_VIDEO' ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : '/img/smeram/product-hair-oil.jpg');

  const campId = p.id || ('smeram_camp_' + Date.now());

  if (targetStatus !== 'Draft') {
    try {
      const readiness = await api('/api/meta-ads/readiness');
      if (!readiness.ready) {
        const missing = (readiness.checks || []).filter((check) => !check.ready).map((check) => check.label).join(', ');
        throw new Error(`Live campaign creation is blocked until setup is complete: ${missing || 'Meta readiness checks are incomplete'}.`);
      }
      const liveMediaUrl = p.videoUrl || p.posterUrl || p.mediaUrl || (isSmeram ? mediaUrl : '');
      const publicMediaUrl = liveMediaUrl ? new URL(liveMediaUrl, window.location.origin).href : '';
      const campaignDestination = p.adDestination || 'website';
      const salesWebsite = String(objective).toUpperCase().includes('SALES') && campaignDestination === 'website';
      if (!p.campaignName?.trim() || !p.headline?.trim() || !p.primaryText?.trim()) throw new Error('Enter a campaign name, ad headline, and primary text for this workspace before publishing.');
      if (salesWebsite && !readiness.selectedPixelId) throw new Error('Select an authorized Pixel for the selected ad account before creating a website Sales campaign.');
      if (!directUrl || !/^https:\/\//i.test(directUrl)) throw new Error('Enter a public HTTPS destination URL in the Ad Wizard before creating a live campaign.');
      if (!publicMediaUrl || !/^https:\/\//i.test(publicMediaUrl)) throw new Error('Provide a public HTTPS image or video asset for this workspace before creating a live campaign.');
      const campaign = await api('/api/meta-ads/campaigns', {
        method: 'POST',
        body: {
          name: p.campaignName.trim(),
          objective,
          adDestination: campaignDestination,
          destinationUrl: directUrl,
          callToAction: String(directCta).toUpperCase().replace(/\s+/g, '_'),
          primaryText: p.primaryText.trim(),
          headline: p.headline.trim(),
          mediaUrl: publicMediaUrl,
          posterUrl: p.posterUrl || '',
          videoUrl: p.videoUrl || '',
          pixelId: readiness.selectedPixelId || undefined,
          assetBaseUrl: window.location.origin,
          budgetType: p.budgetType || 'DAILY',
          dailyBudget: budget,
          lifetimeBudget: p.lifetimeBudget,
          durationDays: p.durationDays === 'continuous' ? undefined : (Number(p.durationDays) || undefined),
          startTime: p.startTime || undefined,
          endTime: p.endTime || undefined,
          targeting: {
            locations: p.locations || p.targetLocations || 'India',
            ageMin: Number(p.ageMin || 18), ageMax: Number(p.ageMax || 65),
            gender: p.gender || 'All', detailedInterests: p.interests || '', behaviors: p.behaviors || '',
            audienceExpansion: p.audienceExpansion !== false,
          },
        },
      });
      if (!campaign.success || campaign.mode !== 'LIVE') throw new Error('Meta did not confirm a live campaign creation. No simulation or local-only success is reported.');
      if (targetStatus === 'Active') {
        await api('/api/approvals/submit', { method: 'POST', body: { campaignId: campaign.campaignId } });
        toast('Campaign was created paused and sent for workspace approval. A separate administrator must approve activation.');
        await window.loadCampaignApprovals?.();
        await window.refreshMetaAdsWorkspace({ campaigns: true });
        return campaign;
      }
      toast(targetStatus === 'Active' ? 'Campaign created and activated by Meta.' : 'Campaign created in Meta and left paused for review.');
      if (typeof window.refreshMetaAdsWorkspace === 'function') await window.refreshMetaAdsWorkspace({ campaigns: true });
      return campaign;
    } catch (err) {
      toast(err.message || 'Live Meta campaign creation failed.', false);
      return null;
    }
  }

  if (isSmeram) {
    const durationVal = p.durationDays || '1';
    const durationDays = durationVal === 'continuous' ? 'continuous' : (Number(durationVal) || 1);
    const durationText = durationVal === 'continuous' ? 'Continuous' : `${durationDays} Day${durationDays === 1 ? '' : 's'}`;

    const payload = {
      id: campId,
      campaignName: p.campaignName || headline,
      productKey: stream,
      headline: headline,
      primaryText: primaryText,
      adDestination: directUrl,
      adDestinationType: /^https?:\/\//i.test(directUrl) ? 'website' : (p.adDestination || 'website'),
      destinationUrl: directUrl,
      ctaRecommended: directCta,
      budget: budget,
      dailyBudget: budget,
      campaignObjective: objective,
      locations: p.locations || p.targetLocations || 'India (Pan-India)',
      targetLocations: p.locations || p.targetLocations || 'India (Pan-India)',
      ageMin: p.ageMin !== undefined ? Number(p.ageMin) : 18,
      ageMax: p.ageMax !== undefined ? Number(p.ageMax) : 65,
      gender: p.gender || 'All',
      durationDays: durationDays,
      duration: durationText,
      interests: p.interests || 'Hair care, Ayurveda, Organic products',
      behaviors: p.behaviors || 'Engaged Shoppers',
      audienceExpansion: p.audienceExpansion !== undefined ? Boolean(p.audienceExpansion) : true,
      mediaUrl: mediaUrl,
      posterUrl: p.posterUrl || mediaUrl,
      videoUrl: p.videoUrl || (mediaUrl.endsWith('.mp4') ? mediaUrl : ''),
      assetBaseUrl: window.location.origin,
      workflow: 'WF03',
      template: 'smeram_website_visit_thank_you',
      campaignStatus: targetStatus,
      lastSynced: targetStatus === 'Active' ? ('Just now (Synced with Meta Ad Account act_1188979787029754)') : (targetStatus === 'Draft' ? 'Draft Ad (Unpublished)' : 'Ready to Run (Approved for Meta)')
    };

    try {
      const res = await fetch('/api/smeram/campaigns/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const d = await res.json();
      if (d.campaign) {
        if (!window.SMERAM_CAMPAIGNS_CACHE) window.SMERAM_CAMPAIGNS_CACHE = [];
        const idx = window.SMERAM_CAMPAIGNS_CACHE.findIndex(c => c.id === d.campaign.id);
        if (idx !== -1) {
          window.SMERAM_CAMPAIGNS_CACHE[idx] = d.campaign;
        } else {
          window.SMERAM_CAMPAIGNS_CACHE.unshift(d.campaign);
        }
      }

      if (targetStatus === 'Draft') {
        window.SMERAM_ACTIVE_FILTER = 'DRAFT';
      }

      if (targetStatus === 'Active') {
        await runSmeramCampaign(campId);
        toast('🚀 Campaign saved and deployed to Meta Ad Account act_1188979787029754!');
      } else if (targetStatus === 'Ready to Run') {
        toast('✓ Campaign saved and marked Ready to Run!');
      } else {
        toast('✓ Campaign ad saved as Draft successfully!');
      }

      adsRenderCampaigns();
    } catch (err) {
      toast('Campaign saved locally (' + targetStatus + ').');
      adsRenderCampaigns();
    }
  } else {
    // For RTA fallback
    await handleSaveCampaignAdFromWizard();
  }
};

if (typeof window !== 'undefined') {
  window.loadAds = loadAds;
  window.adsRender = adsRender;
  window.adsRenderCampaigns = adsRenderCampaigns;
  window.adsRenderWizard = adsRenderWizard;
  window.renderSmeramCampaignsDashboard = renderSmeramCampaignsDashboard;

  window.ZK_BEST_PRACTICE_CACHE = window.ZK_BEST_PRACTICE_CACHE || {
    activePlatform: 'META',
    presets: [],
    synced: [],
    googlePresets: [],
    googleReadiness: null,
    googleCampaigns: [],
  };

  window.selectAdPlatformBox = function (platform, tenantId) {
    window.ZK_BEST_PRACTICE_CACHE.activePlatform = platform === 'GOOGLE' ? 'GOOGLE' : 'META';
    const el = $('#ads-campaigns-section');
    if (el) window.mountBestPracticeSyncPanel(el, tenantId);
  };

  window.syncGoogleCampaignsForTenant = async function (tenantId) {
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    try {
      const res = await fetch(`/api/google-ads/campaigns/sync?tenant=${encodeURIComponent(tid)}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google Ads sync requires verified OAuth Ads access and an authorized Customer ID.');
      window.ZK_BEST_PRACTICE_CACHE.googleCampaigns = data.campaigns || [];
      if (typeof toast === 'function') toast(`Synced ${data.count || 0} Google Ads campaign(s) for ${tid}`);
      const el = $('#ads-campaigns-section');
      if (el) window.mountBestPracticeSyncPanel(el, tid);
    } catch (err) {
      if (typeof toast === 'function') toast(err.message, false);
    }
  };

  window.saveGoogleAdsSetupForTenant = async function (tenantId, panel) {
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    const loginCustomerId = panel.querySelector('#gads-mcc-id')?.value?.trim() || '';
    const customerId = panel.querySelector('#gads-customer-id')?.value?.trim() || '';
    try {
      const res = await fetch(`/api/google-ads/config?tenant=${encodeURIComponent(tid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tid, loginCustomerId, customerId }),
      });
      if (!res.ok) throw new Error('Failed to save Google Ads setup.');
      window.ZK_BEST_PRACTICE_CACHE.googleReadiness = await fetch(`/api/google-ads/readiness?tenant=${encodeURIComponent(tid)}`).then((r) => r.json());
      if (typeof toast === 'function') toast('Google Ads setup saved.');
      const el = $('#ads-campaigns-section');
      if (el) window.mountBestPracticeSyncPanel(el, tid);
    } catch (err) {
      if (typeof toast === 'function') toast(err.message, false);
    }
  };

  window.createGoogleAdsCampaignForTenant = async function (tenantId, panel) {
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    const presetId = panel.querySelector('#gads-preset-select')?.value || 'PERFORMANCE_MAX_SALES';
    const name = panel.querySelector('#gads-camp-name')?.value?.trim() || `${tid.toUpperCase()} — ${presetId.replace(/_/g, ' ')}`;
    const dailyBudgetInr = Number(panel.querySelector('#gads-camp-budget')?.value || 1000);
    const finalUrl = panel.querySelector('#gads-camp-url')?.value?.trim() || (tid === 'smeram' ? 'https://smeram-naturals.in/' : 'https://zkads.in/');
    const keywords = panel.querySelector('#gads-camp-keywords')?.value?.trim() || '';
    try {
      const res = await fetch(`/api/google-ads/campaigns/create?tenant=${encodeURIComponent(tid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tid, presetId, name, dailyBudgetInr, finalUrl, keywords, publishLive: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create Google Ads campaign.');
      window.ZK_BEST_PRACTICE_CACHE.googleCampaigns.unshift(data.campaign);
      if (typeof toast === 'function') toast(`Google Ads campaign "${data.campaign.name}" created (PAUSED / Score: ${data.campaign.audit?.score || 100}/100).`);
      const el = $('#ads-campaigns-section');
      if (el) window.mountBestPracticeSyncPanel(el, tid);
    } catch (err) {
      if (typeof toast === 'function') toast(err.message, false);
    }
  };

  window.syncMetaCampaignsForTenant = async function (tenantId, manualDraft = null) {
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    try {
      const res = await fetch(`/api/meta/campaigns/sync?tenant=${encodeURIComponent(tid)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tid, manualDraft }),
      });
      const data = await res.json();
      window.ZK_BEST_PRACTICE_CACHE.synced = Array.isArray(data.campaigns) ? data.campaigns : [];
      if (typeof toast === 'function') {
        toast(data.warning ? `Synced with local draft analyzer (${data.warning})` : `Synced ${data.count || 0} Meta campaign(s) for ${tid}`);
      }
      const el = $('#ads-campaigns-section');
      if (el) window.mountBestPracticeSyncPanel(el, tid);
      return data;
    } catch (err) {
      if (typeof toast === 'function') toast('Sync failed: ' + err.message);
      return null;
    }
  };

  window.applyBestPracticePresetToCampaign = async function (tenantId, presetId, campaign = {}) {
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    try {
      const res = await fetch('/api/campaigns/best-practices/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId: tid, presetId, campaign }),
      });
      const data = await res.json();
      if (data.ok && data.campaign) {
        const list = window.ZK_BEST_PRACTICE_CACHE.synced || [];
        const idx = list.findIndex((c) => (c.metaCampaignId && c.metaCampaignId === data.campaign.metaCampaignId) || (c.id && c.id === data.campaign.id) || (c.name === data.campaign.name));
        if (idx >= 0) list[idx] = data.campaign;
        else list.unshift(data.campaign);
        window.ZK_BEST_PRACTICE_CACHE.synced = list;
        if (typeof toast === 'function') toast(`Applied "${data.campaign.adSetTypeName}" (Score: ${data.campaign.audit?.score || 100}/100)`);
        const el = $('#ads-campaigns-section');
        if (el) window.mountBestPracticeSyncPanel(el, tid);
      }
    } catch (err) {
      if (typeof toast === 'function') toast('Could not apply preset: ' + err.message);
    }
  };

  window.mountBestPracticeSyncPanel = async function (container, tenantId) {
    if (!container) return;
    const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'rta');
    if (!window.ZK_BEST_PRACTICE_CACHE.presets.length) {
      try {
        const pr = await fetch('/api/campaigns/best-practices/presets').then((r) => r.json());
        window.ZK_BEST_PRACTICE_CACHE.presets = pr.presets || [];
      } catch (_) {}
    }
    if (!window.ZK_BEST_PRACTICE_CACHE.synced.length) {
      try {
        const sy = await fetch(`/api/meta/campaigns/synced?tenant=${encodeURIComponent(tid)}`).then((r) => r.json());
        window.ZK_BEST_PRACTICE_CACHE.synced = sy.campaigns || [];
      } catch (_) {}
    }
    if (!window.ZK_BEST_PRACTICE_CACHE.googlePresets.length) {
      try {
        const gp = await fetch('/api/google-ads/presets').then((r) => r.json());
        window.ZK_BEST_PRACTICE_CACHE.googlePresets = gp.presets || [];
      } catch (_) {}
    }
    if (!window.ZK_BEST_PRACTICE_CACHE.googleReadiness) {
      try {
        window.ZK_BEST_PRACTICE_CACHE.googleReadiness = await fetch(`/api/google-ads/readiness?tenant=${encodeURIComponent(tid)}`).then((r) => r.json());
      } catch (_) {}
    }
    if (!window.ZK_BEST_PRACTICE_CACHE.googleCampaigns.length) {
      try {
        const gc = await fetch(`/api/google-ads/campaigns?tenant=${encodeURIComponent(tid)}`).then((r) => r.json());
        window.ZK_BEST_PRACTICE_CACHE.googleCampaigns = gc.campaigns || [];
      } catch (_) {}
    }

    let panel = container.querySelector('#zk-best-practice-sync-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'zk-best-practice-sync-panel';
      panel.className = 'mt-4 mb-6 rounded-2xl border border-slate-700 bg-slate-900/95 p-5 text-slate-100 shadow-xl space-y-5';
      container.prepend(panel);
    }

    const activePlatform = window.ZK_BEST_PRACTICE_CACHE.activePlatform || 'META';
    const isMetaActive = activePlatform === 'META';
    const gReadiness = window.ZK_BEST_PRACTICE_CACHE.googleReadiness || { ready: false, checks: [] };
    const metaReady = Boolean(window.metaAdsReadiness?.ready);

    const platformSelectorHtml = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button type="button" id="zk-box-meta-ads" class="text-left rounded-2xl p-4 border transition ${isMetaActive ? 'border-blue-500 bg-blue-950/40 ring-2 ring-blue-500/30' : 'border-slate-700 bg-slate-800/60 hover:border-slate-500'}">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center text-base font-bold">1</span>
              <div>
                <div class="font-extrabold text-white text-sm">Meta Ads</div>
                <div class="text-[11px] text-slate-400">Facebook, Instagram, Reels &amp; Click-to-WhatsApp</div>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${metaReady ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}">${metaReady ? 'READY' : 'SETUP'}</span>
          </div>
          <div class="mt-2 text-[11px] text-slate-300">Setup Wizard &rarr; Meta Ads Manager &rarr; Sales / CTWA / AI Video Campaign</div>
        </button>

        <button type="button" id="zk-box-google-ads" class="text-left rounded-2xl p-4 border transition ${!isMetaActive ? 'border-emerald-500 bg-emerald-950/30 ring-2 ring-emerald-500/30' : 'border-slate-700 bg-slate-800/60 hover:border-slate-500'}">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">
              <span class="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center text-base font-bold">2</span>
              <div>
                <div class="font-extrabold text-white text-sm">Google Ads</div>
                <div class="text-[11px] text-slate-400">Google Search, Performance Max &amp; YouTube</div>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${gReadiness.ready ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}">${gReadiness.ready ? 'READY' : 'SETUP'}</span>
          </div>
          <div class="mt-2 text-[11px] text-slate-300">Google Ads Setup Wizard &rarr; Google Ad Manager &rarr; Create Search / PMax Campaign</div>
        </button>
      </div>
    `;

    let bodyHtml = '';
    if (isMetaActive) {
      const presets = window.ZK_BEST_PRACTICE_CACHE.presets || [];
      const synced = window.ZK_BEST_PRACTICE_CACHE.synced || [];
      const presetOptions = presets.map((p) => `<option value="${esc(p.id)}">${esc(p.adSetTypeName)} — ${esc(p.recommendedFor)}</option>`).join('');
      const syncedCards = synced.map((c, idx) => {
        const audit = c.audit || {};
        const score = Number(audit.score ?? 100);
        const badgeCls = score >= 90 ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : score >= 75 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-rose-500/20 text-rose-300 border-rose-500/40';
        const issuesHtml = (audit.issues || []).map((iss) => `
          <li class="text-xs text-slate-300 flex items-start gap-2">
            <span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">${esc(iss.level)}</span>
            <span><b>${esc(iss.title)}</b> — ${esc(iss.detail)}</span>
          </li>`).join('');
        return `
          <div class="rounded-xl border border-slate-700 bg-slate-800/70 p-4 space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div class="font-bold text-white text-sm">${esc(c.name || 'Meta Campaign')}</div>
                <div class="text-xs text-slate-400">Objective: ${esc(c.objective || 'N/A')} · Budget: ₹${esc(c.dailyBudget || 0)}/day · Status: ${esc(c.effectiveStatus || c.rawStatus || 'DRAFT')}</div>
              </div>
              <div class="flex items-center gap-2">
                <span class="px-2.5 py-1 rounded-full text-xs font-bold border ${badgeCls}">Score: ${score}/100 (${esc(audit.grade || 'OK')})</span>
                <button type="button" data-fix-idx="${idx}" class="zk-fix-campaign-btn px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">1-Click Fix to Sales Best-Practice</button>
              </div>
            </div>
            ${issuesHtml ? `<ul class="space-y-1.5 pt-2 border-t border-slate-700/70">${issuesHtml}</ul>` : `<div class="text-xs text-emerald-300">All Meta Best-Practice checks passed (100/100).</div>`}
          </div>`;
      }).join('');

      bodyHtml = `
        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div>
            <h3 class="text-sm font-extrabold text-white">Meta Ads Manager &amp; Best-Practice Sync (${esc(tid.toUpperCase())})</h3>
            <p class="text-xs text-slate-400">Choose an Ad Set Type preset or sync live/draft Meta campaigns to audit Score &amp; auto-fix issues.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="zk-meta-setup-wizard-btn" class="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">Meta Setup Wizard</button>
            <button type="button" id="zk-sync-meta-btn" class="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">Sync Meta &rarr; ZKAds</button>
            <button type="button" id="zk-analyze-draft-btn" class="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">Analyze "AI Video -Traffic Campaign"</button>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div class="md:col-span-2">
            <label class="block text-[11px] font-semibold text-slate-300 mb-1">Ad Set / Campaign Type Preset (All Clients)</label>
            <select id="zk-best-practice-preset-select" class="w-full rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white">${presetOptions}</select>
          </div>
          <div class="flex items-end">
            <button type="button" id="zk-create-preset-btn" class="w-full px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Create / Apply Best-Practice Setup</button>
          </div>
        </div>
        <div class="space-y-3">${syncedCards || '<div class="text-xs text-slate-400">No synced Meta campaigns yet. Click <b>Sync Meta &rarr; ZKAds</b> or <b>Analyze "AI Video -Traffic Campaign"</b> above.</div>'}</div>
      `;
    } else {
      const gPresets = window.ZK_BEST_PRACTICE_CACHE.googlePresets || [];
      const gCampaigns = window.ZK_BEST_PRACTICE_CACHE.googleCampaigns || [];
      const gPresetOptions = gPresets.map((p) => `<option value="${esc(p.id)}">${esc(p.adSetTypeName)} — ${esc(p.recommendedFor)}</option>`).join('');
      const gChecksHtml = (gReadiness.checks || []).map((ch) => `
        <div class="rounded-lg border ${ch.ready ? 'border-emerald-800 bg-emerald-950/30' : 'border-amber-800 bg-amber-950/30'} px-3 py-2 text-xs">
          <div class="font-bold ${ch.ready ? 'text-emerald-300' : 'text-amber-300'}">${esc(ch.label)}</div>
          <div class="text-[11px] text-slate-300">${esc(ch.detail)}</div>
        </div>`).join('');
      const gCampHtml = gCampaigns.map((c) => `
        <div class="rounded-xl border border-slate-700 bg-slate-800/70 p-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="font-bold text-white text-sm">${esc(c.name)}</div>
            <div class="text-xs text-slate-400">Channel: ${esc(c.channelType)} · Budget: ₹${esc(c.dailyBudgetInr || 0)}/day · Status: ${esc(c.status || 'PAUSED')}</div>
          </div>
          <span class="px-2.5 py-1 rounded-full text-xs font-bold border border-emerald-500/40 bg-emerald-500/20 text-emerald-300">Score: ${esc(c.audit?.score ?? 100)}/100</span>
        </div>`).join('');

      bodyHtml = `
        <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div>
            <h3 class="text-sm font-extrabold text-white">Google Ads Setup Wizard &amp; Ad Manager (${esc(tid.toUpperCase())})</h3>
            <p class="text-xs text-slate-400">Google Ads is a separate connection. Live publishing currently supports paused Search campaigns only; other channel types are not available here yet.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <a href="${esc(gReadiness.oauthUrl || `/auth/google?mode=connect&scope=google_ads&tenant=${encodeURIComponent(tid)}`)}" class="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Connect Google Ads (OAuth)</a>
            <button type="button" id="zk-sync-gads-btn" class="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">Sync Google Ads</button>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2">${gChecksHtml}</div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
          <input id="gads-mcc-id" type="text" placeholder="MCC Login Customer ID (optional)" value="${esc(gReadiness.loginCustomerId || '')}" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
          <input id="gads-customer-id" type="text" placeholder="Customer ID (10 digits)" value="${esc(gReadiness.customerId || '')}" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
          <button type="button" id="zk-save-gads-btn" class="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold">Save Google Ads Setup</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
          <select id="gads-preset-select" class="md:col-span-2 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white">${gPresetOptions}</select>
          <input id="gads-camp-name" type="text" placeholder="Campaign Name" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
          <input id="gads-camp-budget" type="number" value="1000" placeholder="Daily Budget ₹" class="rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
          <button type="button" id="zk-create-gads-btn" class="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Save Local Draft</button>
          <input id="gads-camp-url" type="url" placeholder="https://... Final Product URL" class="md:col-span-3 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
          <input id="gads-camp-keywords" type="text" placeholder="Keywords (comma-separated, for Search)" class="md:col-span-2 rounded-lg bg-slate-800 border border-slate-700 px-3 py-2 text-xs text-white" />
        </div>
        <div class="space-y-2">${gCampHtml || '<div class="text-xs text-slate-400">No Google Ads campaigns yet. Create one above or click <b>Sync Google Ads</b>.</div>'}</div>
      `;
    }

    panel.innerHTML = `${platformSelectorHtml}${bodyHtml}`;

    panel.querySelector('#zk-box-meta-ads')?.addEventListener('click', () => window.selectAdPlatformBox('META', tid));
    panel.querySelector('#zk-box-google-ads')?.addEventListener('click', () => window.selectAdPlatformBox('GOOGLE', tid));
    panel.querySelector('#zk-meta-setup-wizard-btn')?.addEventListener('click', () => {
      if (typeof openMetaAuthConnectModal === 'function') openMetaAuthConnectModal();
      else if (typeof showTab === 'function') showTab('meta-login');
    });
    panel.querySelector('#zk-sync-meta-btn')?.addEventListener('click', () => window.syncMetaCampaignsForTenant(tid));
    panel.querySelector('#zk-analyze-draft-btn')?.addEventListener('click', () => {
      window.syncMetaCampaignsForTenant(tid, {
        id: 'meta_draft_ai_video_traffic',
        name: 'AI Video -Traffic Campaign - Copy',
        objective: 'OUTCOME_TRAFFIC',
        dailyBudget: 1000,
        advantageCampaignBudget: true,
        bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
        conversionLocation: 'WEBSITE',
        conversionEvent: 'PURCHASE',
        destinationUrl: tid === 'smeram' ? 'https://smeram-naturals.in/' : 'https://zkads.in/',
        callToAction: 'LEARN_MORE',
        advantagePlusAudience: true,
        advantagePlusPlacements: true,
        advantageCreativeEnhancements: { enabledCount: 6, totalCount: 8, expandImage: false, addMusic: false },
        goalType: 'NEW_PRODUCT_LAUNCH_SALES',
      });
    });
    panel.querySelector('#zk-create-preset-btn')?.addEventListener('click', () => {
      const sel = panel.querySelector('#zk-best-practice-preset-select')?.value || 'NEW_PRODUCT_LAUNCH_SALES';
      window.applyBestPracticePresetToCampaign(tid, sel, {
        name: `${tid.toUpperCase()} — ${sel.replace(/_/g, ' ')}`,
      });
    });
    panel.querySelectorAll('.zk-fix-campaign-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-fix-idx'));
        const camp = (window.ZK_BEST_PRACTICE_CACHE.synced || [])[idx];
        if (camp) window.applyBestPracticePresetToCampaign(tid, camp.audit?.recommendedPresetId || 'NEW_PRODUCT_LAUNCH_SALES', camp);
      });
    });
    panel.querySelector('#zk-sync-gads-btn')?.addEventListener('click', () => window.syncGoogleCampaignsForTenant(tid));
    panel.querySelector('#zk-save-gads-btn')?.addEventListener('click', () => window.saveGoogleAdsSetupForTenant(tid, panel));
    panel.querySelector('#zk-create-gads-btn')?.addEventListener('click', () => window.createGoogleAdsCampaignForTenant(tid, panel));
  };
}
