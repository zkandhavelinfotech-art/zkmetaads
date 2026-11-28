const fs = require('fs');

console.log('=== Adding Video Upload & Interactive Smartphone Mockup to public/ads.js ===\n');

let code = fs.readFileSync('public/ads.js', 'utf8');

// 1. Update phoneAdScreen to dynamically render Smeram Naturals video ads
const oldPhoneAdScreenIdx = code.indexOf('function phoneAdScreen(p) {');
const oldPhoneAdScreenEndIdx = code.indexOf('function phoneBubble(item, idx) {');

if (oldPhoneAdScreenIdx !== -1 && oldPhoneAdScreenEndIdx !== -1) {
  const updatedPhoneAdScreen = `function phoneAdScreen(p) {
  const ig = PHONE.platform === 'Instagram';
  const curTenant = getCurrentTenantId();
  const isSmeramTenant = (curTenant === 'smeram' || (typeof isSmeram !== 'undefined' && isSmeram));

  const brandName = isSmeramTenant ? 'Smeram Naturals' : 'Recruitment Training Academy';
  const brandHandle = isSmeramTenant ? 'smeram_naturals' : 'recruitmenttrainingacademy';
  const brandLogo = isSmeramTenant ? '/img/smeram/smeram-logo.jpg' : '/img/rta-logo.png';
  const destUrl = isSmeramTenant ? (p.adDestination || 'https://smeram-naturals.in/product/hair-oil') : 'https://smeram-naturals.in/';
  const ctaText = isSmeramTenant ? (p.ctaRecommended || 'Shop Now') : 'Send WhatsApp Message';

  let poster = p.posterUrl || (isSmeramTenant ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'));
  const isVideo = String(poster).toLowerCase().endsWith('.mp4') || p.format?.includes('Video') || p.productKey === 'HAIR_OIL_AI_VIDEO' || ADS.stream === 'HAIR_OIL_AI_VIDEO';

  return \`
    <div class="bg-white text-slate-900 h-full overflow-y-auto custom-scrollbar flex flex-col justify-between">
      <div>
        <!-- Feed Post Header -->
        <div class="flex items-center gap-2 px-3 py-2 \${ig ? '' : 'border-b border-slate-100'}">
          <img src="\${brandLogo}" class="w-8 h-8 rounded-full object-cover bg-slate-900 border border-slate-200" alt="\${brandName}" onerror="this.onerror=null; this.src='/img/smeram/smeram-logo.jpg';" />
          <div class="leading-tight">
            <div class="text-[12px] font-bold \${ig ? 'text-slate-900' : 'text-blue-900'} flex items-center gap-1">
              <span>\${brandHandle}</span>
              \${isSmeramTenant ? '<i class="fa-solid fa-circle-check text-[10px] text-emerald-600"></i>' : ''}
            </div>
            <div class="text-[10px] text-slate-500 flex items-center gap-1">
              <span>Sponsored</span>
              <i class="fa-solid fa-earth-americas text-[9px] text-slate-400"></i>
            </div>
          </div>
          <i class="fa-solid fa-ellipsis ml-auto text-slate-400 text-xs"></i>
        </div>

        \${ig ? '' : \`<div class="px-3 py-2 text-[12px] leading-snug text-slate-800">\${esc(p.primaryText)}</div>\`}

        <!-- Creative Media Container (Video Player or Poster Image) -->
        <div class="aspect-square relative overflow-hidden bg-black flex items-center justify-center border-y border-slate-200">
          \${isVideo ? \`
            <video src="\${esc(poster)}" class="w-full h-full object-cover" autoplay loop muted playsinline controls poster="/img/smeram/product-hair-oil.jpg"></video>
            <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 pointer-events-none">
              <i class="fa-solid fa-video text-emerald-400"></i> AI Video Reel
            </div>
          \` : \`
            <img src="\${esc(poster)}" class="w-full h-full object-cover" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg';" />
            <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
              <i class="fa-solid fa-image text-sky-400"></i> Post
            </div>
          \`}
        </div>

        <!-- Meta Website CTA Bar -->
        \${isSmeramTenant ? \`
          <div class="bg-slate-100 p-2.5 flex items-center justify-between border-b border-slate-200">
            <div class="leading-tight truncate pr-2">
              <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider truncate">\${destUrl.replace(/^https?:\\/\\//, '')}</div>
              <div class="text-[12px] font-bold text-slate-900 truncate">\${esc(p.headline || 'Smeram Hair Oil - AI Video Ad')}</div>
            </div>
            <a href="\${destUrl}" target="_blank" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg transition flex items-center gap-1 shrink-0 shadow">
              <span>\${esc(ctaText)}</span> &rarr;
            </a>
          </div>
        \` : (ig ? \`
          <button data-phone="ad-send-msg" class="w-full flex items-center justify-between px-3 py-2.5 bg-[#3797f0] hover:bg-[#1877f2] text-white text-[12px] font-bold transition shadow-sm">
            <span>Send WhatsApp Message</span>
            <span class="flex items-center gap-1 text-[11px] bg-white/20 px-2 py-0.5 rounded"><i class="fa-brands fa-whatsapp text-sm"></i> Chat &gt;</span>
          </button>
        \` : \`
          <div class="bg-slate-100 p-2.5 flex items-center justify-between border-b border-slate-200">
            <div class="leading-tight">
              <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider">WHATSAPP · FREE WEBINAR</div>
              <div class="text-[12px] font-bold text-slate-900 truncate max-w-[150px]">\${esc(p.headline)}</div>
            </div>
            <button data-phone="ad-send-msg" class="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold px-2.5 py-1.5 rounded transition flex items-center gap-1 shrink-0 shadow-xs">
              <i class="fa-brands fa-whatsapp text-emerald-600 text-xs"></i> Send Message
            </button>
          </div>
        \`)}

        \${ig ? \`<div class="px-3 py-2 text-[12px] leading-snug"><b>\${brandHandle}</b> \${esc(p.primaryText)}</div>\` : ''}
      </div>

      <!-- Engagement Icons -->
      <div class="px-3 py-2 flex items-center gap-4 text-slate-600 text-base border-t border-slate-100 bg-white">
        <i class="fa-regular fa-heart hover:text-rose-500 cursor-pointer"></i>
        <i class="fa-regular fa-comment hover:text-blue-500 cursor-pointer"></i>
        <i class="fa-regular fa-paper-plane hover:text-emerald-500 cursor-pointer"></i>
        \${ig ? '<i class="fa-regular fa-bookmark ml-auto hover:text-slate-900 cursor-pointer"></i>' : ''}
      </div>
    </div>\`;
}
`;

  code = code.substring(0, oldPhoneAdScreenIdx) + updatedPhoneAdScreen + '\n' + code.substring(oldPhoneAdScreenEndIdx);
  console.log('✓ Successfully upgraded phoneAdScreen with Smeram video player and D2C CTA.');
}

// 2. Now let's upgrade openSmeramEditAdModal to have:
// A) Video Upload & Library Selector Box in Tab 1
// B) Real-time side-by-side Mobile Phone Mockup (9:16 vertical smartphone frame with live video playback!)
const oldModalFuncIdx = code.indexOf('window.openSmeramEditAdModal = async function');
const nextFuncIdx = code.indexOf('window.setSmeramCampFilter = function');

if (oldModalFuncIdx !== -1 && nextFuncIdx !== -1) {
  const upgradedModalCode = `window.openSmeramEditAdModal = async function(campaignId = null) {
  let camp = null;
  if (campaignId && window.SMERAM_CAMPAIGNS_CACHE) {
    camp = window.SMERAM_CAMPAIGNS_CACHE.find(c => c.id === campaignId || c.campaignId === campaignId);
  }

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
  const currentStatus = camp?.campaignStatus || 'Draft';
  const currentObjective = camp?.campaignObjective || 'Sales / Website conversion';
  const currentWorkflow = camp?.workflow || 'WF03';
  const currentTemplate = camp?.template || 'smeram_website_visit_thank_you';
  const currentMediaUrl = camp?.mediaUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4';

  let currentIcebreakers = Array.isArray(camp?.icebreakers) && camp.icebreakers.length ? camp.icebreakers : [
    { text: 'How do I order Smeram Herbal Hair Oil?', route: 'https://smeram-naturals.in/product/hair-oil', block: 'direct_checkout' },
    { text: 'Tell me about Virali Thailam for Ortho Joint Pain', route: 'https://smeram-naturals.in/product/virali-thailam', block: 'product_details' },
    { text: 'How to use Ayurgold Herbal Face Pack?', route: 'https://smeram-naturals.in/product/ayurgold-facepack', block: 'how_to_use' },
    { text: 'Track my Smeram Naturals order', route: 'https://smeram-naturals.in/', block: 'order_tracking' }
  ];

  window.SMERAM_MODAL_ACTIVE_TAB = 'creative';
  window.SMERAM_CURRENT_ICEBREAKERS = currentIcebreakers;
  window.SMERAM_ACTIVE_MEDIA = currentMediaUrl;
  window.SMERAM_PHONE_PLATFORM = 'Instagram';

  modal.innerHTML = \`
    <div class="bg-[#0e1726] border border-slate-700/80 rounded-2xl max-w-6xl w-full p-4 sm:p-6 shadow-2xl space-y-4 text-xs text-slate-200 relative">
      <!-- Header -->
      <div class="flex items-center justify-between pb-3 border-b border-slate-800">
        <div class="flex items-center gap-3">
          <span class="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-base flex items-center justify-center shadow-md">
            <i class="fa-solid \${isEdit ? 'fa-pen-to-square' : 'fa-wand-magic-sparkles'}"></i>
          </span>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="font-extrabold text-white text-base">\${isEdit ? 'Edit Website Ad &amp; Video Funnel' : 'Create New Website Ad &amp; Video Funnel'}</h3>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Meta D2C E-Commerce</span>
            </div>
            <p class="text-[11px] text-slate-400 mt-0.5">Upload AI promotional video, configure audience reach, WhatsApp workflows &amp; test with real phone preview.</p>
          </div>
        </div>
        <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="text-slate-400 hover:text-white text-lg p-1.5 leading-none transition">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- 2-Column Split: Form on Left, Smartphone Preview on Right -->
      <div class="grid lg:grid-cols-12 gap-5 items-start">
        <!-- LEFT COLUMN: 5 Configuration Tabs (7 cols) -->
        <div class="lg:col-span-7 space-y-4">
          <!-- Navigation Tabs -->
          <div class="flex items-center gap-1.5 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-semibold custom-scrollbar">
            <button type="button" onclick="switchSmeramModalTab('creative')" id="mtab-btn-creative" class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-emerald-600 text-white shadow font-bold">
              <i class="fa-solid fa-video text-[11px]"></i>
              <span>1. Creative &amp; Video</span>
            </button>
            <button type="button" onclick="switchSmeramModalTab('audience')" id="mtab-btn-audience" class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
              <i class="fa-solid fa-users text-[11px] text-sky-400"></i>
              <span>2. Audience &amp; Reach</span>
            </button>
            <button type="button" onclick="switchSmeramModalTab('workflows')" id="mtab-btn-workflows" class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
              <i class="fa-solid fa-diagram-project text-[11px] text-purple-400"></i>
              <span>3. Workflows</span>
            </button>
            <button type="button" onclick="switchSmeramModalTab('templates')" id="mtab-btn-templates" class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
              <i class="fa-brands fa-whatsapp text-[11px] text-emerald-400"></i>
              <span>4. Templates</span>
            </button>
            <button type="button" onclick="switchSmeramModalTab('icebreakers')" id="mtab-btn-icebreakers" class="px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">
              <i class="fa-solid fa-comments text-[11px] text-amber-400"></i>
              <span>5. Icebreakers</span>
            </button>
          </div>

          <!-- Tab 1: Creative & Video -->
          <div id="mtab-content-creative" class="space-y-3.5 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
            <!-- Campaign Name & Product -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign / Ad Name <span class="text-rose-400">*</span></label>
                <input type="text" id="edit-ad-name" value="\${esc(currentCampName)}" class="\${ADS_INPUT} font-semibold text-white" oninput="syncPhonePreviewFromForm()" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Target Product Catalog Item <span class="text-rose-400">*</span></label>
                <select id="edit-ad-product" class="\${ADS_INPUT}" onchange="updateSmeramProductSelection(this.value)">
                  \${products.map(p => \`<option value="\${p.key}" \${p.key === currentProductKey ? 'selected' : ''}>\${esc(p.name)}</option>\`).join('')}
                </select>
              </div>
            </div>

            <!-- Video Upload & Media Library Box -->
            <div class="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-700/60 rounded-xl p-3.5 space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <i class="fa-solid fa-film text-emerald-400"></i> Promotional Video &amp; Creative Media
                </span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">9:16 Video Reel Compliant</span>
              </div>

              <!-- Video Upload Row -->
              <div class="grid sm:grid-cols-2 gap-2.5 items-center">
                <div>
                  <label class="block text-[10px] font-bold text-slate-400 mb-1">Select from Creative Library</label>
                  <select id="edit-media-selector" class="\${ADS_INPUT} text-xs" onchange="handleModalMediaSelect(this.value)">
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
                <span>Selected: <b class="text-white truncate" id="active-media-name">AI_Marketing_Video_-_Hair_Oil.mp4</b></span>
                <span class="text-emerald-400"><i class="fa-solid fa-circle-check text-[10px]"></i> 1080x1920 (Safe Zone OK)</span>
              </div>
            </div>

            <!-- Headline & Ad Copy -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Ad Headline (60 chars max)</label>
              <input type="text" id="edit-ad-headline" maxlength="60" value="\${esc(currentHeadline)}" class="\${ADS_INPUT} font-medium text-white" oninput="syncPhonePreviewFromForm()" />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Primary Text (Ad Copy)</label>
              <textarea id="edit-ad-primary-text" rows="3" class="\${ADS_INPUT} font-sans leading-relaxed text-slate-200" oninput="syncPhonePreviewFromForm()">\${esc(currentPrimaryText)}</textarea>
            </div>

            <!-- Destination URL & CTA -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Storefront Destination URL</label>
                <input type="url" id="edit-ad-dest-url" value="\${esc(currentDestUrl)}" class="\${ADS_INPUT} font-mono text-sky-400" oninput="syncPhonePreviewFromForm()" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Call-To-Action (CTA) Button</label>
                <select id="edit-ad-cta" class="\${ADS_INPUT}" onchange="syncPhonePreviewFromForm()">
                  <option value="Shop Now" \${currentCta === 'Shop Now' ? 'selected' : ''}>Shop Now (Direct E-Commerce)</option>
                  <option value="Order Now" \${currentCta === 'Order Now' ? 'selected' : ''}>Order Now (Instant Checkout)</option>
                </select>
              </div>
            </div>

            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Lifecycle Status</label>
                <select id="edit-ad-status" class="\${ADS_INPUT}">
                  <option value="Draft" \${currentStatus === 'Draft' ? 'selected' : ''}>Draft (Unpublished Draft Ad)</option>
                  <option value="Ready to Run" \${currentStatus === 'Ready to Run' ? 'selected' : ''}>Ready to Run (Approved for Meta)</option>
                  <option value="Active" \${currentStatus === 'Active' ? 'selected' : ''}>Active (Live on Meta)</option>
                  <option value="Paused" \${currentStatus === 'Paused' ? 'selected' : ''}>Paused</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Tracking Dataset</label>
                <input type="text" readonly value="Dataset-HairOil-AIVideo-AD (Pixel: 1439741722551615)" class="\${ADS_INPUT} font-mono bg-slate-950 text-purple-300" />
              </div>
            </div>
          </div>

          <!-- Tab 2: Audience & Reach -->
          <div id="mtab-content-audience" class="hidden space-y-4 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign Objective</label>
                <select id="edit-ad-objective" class="\${ADS_INPUT}" onchange="recalculateModalReach()">
                  <option value="Sales / Website conversion" \${currentObjective.includes('Sales') ? 'selected' : ''}>Sales / Website conversion (Purchase Optimization)</option>
                  <option value="Traffic" \${currentObjective === 'Traffic' ? 'selected' : ''}>Traffic (Link Clicks to Storefront)</option>
                  <option value="Engagement" \${currentObjective === 'Engagement' ? 'selected' : ''}>Engagement (Click to WhatsApp / DMs)</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Daily Budget (₹ INR)</label>
                <input type="number" id="edit-ad-budget" min="100" value="\${currentBudget}" class="\${ADS_INPUT} font-mono font-bold text-emerald-400" oninput="recalculateModalReach()" />
              </div>
            </div>

            <!-- Real Meta Ads Manager India Auction Reach Card -->
            <div class="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-800/70 rounded-xl p-4 space-y-3 shadow-lg">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <i class="fa-solid fa-chart-pie text-emerald-400"></i> Meta Ads Manager – Estimated Daily Results (India Auction)
                </span>
                <span id="modal-cpm-badge" class="text-[10px] bg-slate-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono">Sales CPM: ₹340 / 1k</span>
              </div>

              <div class="grid grid-cols-3 gap-3 text-center">
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Estimated Daily Reach</div>
                  <div id="modal-reach-val" class="text-sm font-extrabold text-white font-mono mt-0.5">1,323 – 3,382</div>
                  <div class="text-[9px] text-slate-500">People / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Est. Purchases / Conv</div>
                  <div id="modal-conv-val" class="text-sm font-extrabold text-purple-400 font-mono mt-0.5">&lt; 10 (2 – 5)</div>
                  <div class="text-[9px] text-slate-500">Purchases / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Est. Link Clicks</div>
                  <div id="modal-clicks-val" class="text-sm font-extrabold text-sky-400 font-mono mt-0.5">35 – 75 clicks</div>
                  <div class="text-[9px] text-slate-500">Avg CPC ₹13 – ₹28</div>
                </div>
              </div>

              <div class="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2 font-mono">
                <span>Addressable Audience (India): <b class="text-slate-200">2.58 Crore (25.8M)</b></span>
                <span class="text-emerald-400 font-semibold"><i class="fa-solid fa-circle-check text-[10px]"></i> Advantage+ Lookalike Active</span>
              </div>
            </div>

            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div class="text-[11px] font-bold text-slate-300">Audience Targeting Demographics</div>
              <div class="grid sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <span class="text-[10px] text-slate-500 block">Locations:</span>
                  <span class="text-slate-300 font-medium">Pan-India (Metros &amp; Tier 1/2)</span>
                </div>
                <div>
                  <span class="text-[10px] text-slate-500 block">Age Group:</span>
                  <span class="text-slate-300 font-medium">18 – 45 years</span>
                </div>
                <div>
                  <span class="text-[10px] text-slate-500 block">Gender:</span>
                  <span class="text-slate-300 font-medium">All (Men &amp; Women)</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Tab 3: Workflows -->
          <div id="mtab-content-workflows" class="hidden space-y-3 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
            <div class="bg-purple-950/30 border border-purple-800/50 rounded-xl p-3 text-xs text-purple-200 space-y-1">
              <div class="font-bold flex items-center gap-1.5"><i class="fa-solid fa-diagram-project text-purple-400"></i> Connected E-Commerce WhatsApp Workflows</div>
              <p class="text-[11px] text-purple-300/80">Select customer journey for lead capture and post-click interaction.</p>
            </div>

            <div class="space-y-2">
              <label class="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition">
                <input type="radio" name="smeram-wf-select" value="WF03" checked class="mt-1 accent-emerald-500" />
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-white text-xs">WF03 – Website Visit Follow-up (Recommended)</span>
                    <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">PRIMARY</span>
                  </div>
                  <div class="text-[11px] text-slate-400 mt-1">
                    <b>Trigger:</b> Identified and opted-in visitor visits product page via Meta Ad.<br/>
                    <b>Action:</b> Send thank-you message (Template 3) with direct store link &amp; WhatsApp support.<br/>
                    <b>Tag Applied:</b> <span class="font-mono text-emerald-400">SMN_WEBSITE_VISITOR</span>
                  </div>
                </div>
              </label>

              <label class="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition">
                <input type="radio" name="smeram-wf-select" value="WF01" class="mt-1 accent-emerald-500" />
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-white text-xs">WF01 – Click-to-WhatsApp Product Consultation</span>
                    <span class="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">CTWA</span>
                  </div>
                  <div class="text-[11px] text-slate-400 mt-1">
                    <b>Trigger:</b> Customer taps CTWA ad in Instagram/Facebook Feed.<br/>
                    <b>Action:</b> Instant ayurvedic consultation bot replies with customized dosage &amp; checkout link.
                  </div>
                </div>
              </label>

              <label class="flex items-start gap-3 p-3 bg-slate-950/60 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition">
                <input type="radio" name="smeram-wf-select" value="WF04" class="mt-1 accent-emerald-500" />
                <div class="flex-1">
                  <div class="flex items-center justify-between">
                    <span class="font-bold text-white text-xs">WF04 – Abandoned Cart &amp; Checkout Recovery</span>
                    <span class="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">RECOVERY</span>
                  </div>
                  <div class="text-[11px] text-slate-400 mt-1">
                    <b>Trigger:</b> Visitor adds to cart but leaves without purchasing within 60 mins.<br/>
                    <b>Action:</b> Automated WhatsApp recovery reminder with 10% instant checkout coupon.
                  </div>
                </div>
              </label>
            </div>
          </div>

          <!-- Tab 4: Templates -->
          <div id="mtab-content-templates" class="hidden space-y-4 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
            <div class="bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-3 text-xs text-emerald-200">
              <div class="font-bold flex items-center gap-1.5"><i class="fa-brands fa-whatsapp text-emerald-400"></i> Approved WhatsApp Message Template</div>
              <p class="text-[11px] text-emerald-300/80">Meta-approved template for customer engagement upon visiting storefront.</p>
            </div>

            <div class="space-y-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Approved Template Name</label>
                <input type="text" readonly value="smeram_website_visit_thank_you" class="\${ADS_INPUT} font-mono text-emerald-400 bg-slate-950" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Variable {{1}} (Customer Name)</label>
                <input type="text" id="tpl-var-1" value="Priya Sundar" class="\${ADS_INPUT} text-xs font-medium" oninput="updateSmeramTemplatePreview()" />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Variable {{2}} (Online Store Link)</label>
                <input type="text" id="tpl-var-2" value="https://smeram-naturals.in/product/hair-oil" class="\${ADS_INPUT} text-xs font-mono text-sky-400" oninput="updateSmeramTemplatePreview()" />
              </div>
            </div>
          </div>

          <!-- Tab 5: Icebreakers -->
          <div id="mtab-content-icebreakers" class="hidden space-y-3 max-h-[58vh] overflow-y-auto pr-1 custom-scrollbar">
            <div class="flex items-center justify-between bg-amber-950/30 border border-amber-800/50 rounded-xl p-3 text-xs text-amber-200">
              <div>
                <div class="font-bold flex items-center gap-1.5"><i class="fa-solid fa-comments text-amber-400"></i> Meta Ad Icebreakers (1-4 FAQs)</div>
                <p class="text-[11px] text-amber-300/80">Tappable questions when customers open chat or visit storefront.</p>
              </div>
              <button type="button" onclick="addSmeramIcebreaker()" class="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 shadow transition">
                <i class="fa-solid fa-plus text-[10px]"></i> Add
              </button>
            </div>

            <div id="smeram-icebreakers-list" class="space-y-2">
              \${currentIcebreakers.map((ice, i) => \`
                <div class="p-3 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2" data-ice-idx="\${i}">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-slate-300 flex items-center gap-2">
                      <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-200 text-[10px] flex items-center justify-center font-bold">\${i + 1}</span>
                      <span>Question \${i + 1}</span>
                    </span>
                    \${currentIcebreakers.length > 1 ? \`
                      <button type="button" onclick="removeSmeramIcebreaker(\${i})" class="text-rose-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1">
                        <i class="fa-solid fa-trash-can text-[10px]"></i> Remove
                      </button>
                    \` : ''}
                  </div>
                  <input type="text" class="\${ADS_INPUT} text-xs font-semibold text-white" value="\${esc(ice.text)}" placeholder="Type question..." oninput="window.SMERAM_CURRENT_ICEBREAKERS[\${i}].text = this.value" />
                  <div class="grid sm:grid-cols-2 gap-2 text-xs">
                    <div>
                      <input type="url" class="\${ADS_INPUT} text-xs font-mono text-sky-400" value="\${esc(ice.route)}" placeholder="https://..." oninput="window.SMERAM_CURRENT_ICEBREAKERS[\${i}].route = this.value" />
                    </div>
                    <div>
                      <select class="\${ADS_INPUT} text-xs" onchange="window.SMERAM_CURRENT_ICEBREAKERS[\${i}].block = this.value">
                        <option value="direct_checkout" \${ice.block === 'direct_checkout' ? 'selected' : ''}>direct_checkout (Store)</option>
                        <option value="product_details" \${ice.block === 'product_details' ? 'selected' : ''}>product_details (Benefits)</option>
                        <option value="how_to_use" \${ice.block === 'how_to_use' ? 'selected' : ''}>how_to_use (Dosage)</option>
                        <option value="order_tracking" \${ice.block === 'order_tracking' ? 'selected' : ''}>order_tracking (Courier)</option>
                      </select>
                    </div>
                  </div>
                </div>
              \`).join('')}
            </div>
          </div>
        </div>

        <!-- RIGHT COLUMN: Interactive Smartphone Frame (Phone Mockup) (5 cols) -->
        <div class="lg:col-span-5 bg-slate-950/80 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3 flex flex-col items-center">
          <div class="w-full flex items-center justify-between pb-2 border-b border-slate-800 text-xs">
            <span class="font-bold text-white flex items-center gap-1.5">
              <i class="fa-solid fa-mobile-screen text-emerald-400"></i> Live Phone Mockup
            </span>
            <div class="flex items-center gap-1">
              <button type="button" onclick="setModalPhonePlatform('Instagram')" id="modal-pl-ig" class="px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600 text-white shadow">
                <i class="fa-brands fa-instagram"></i> Instagram
              </button>
              <button type="button" onclick="setModalPhonePlatform('Facebook')" id="modal-pl-fb" class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700">
                <i class="fa-brands fa-facebook"></i> Facebook
              </button>
            </div>
          </div>

          <!-- Smartphone Shell (300px wide, 570px tall, 9:16 aspect) -->
          <div class="w-[280px] h-[540px] rounded-[2.2rem] border-[7px] border-slate-700 bg-black overflow-hidden relative shadow-2xl flex flex-col justify-between">
            <!-- Camera Speaker Notch -->
            <div class="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-4 bg-slate-700 rounded-b-xl z-20 flex items-center justify-center">
              <div class="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-600"></div>
            </div>

            <!-- Phone Screen Content -->
            <div class="h-full pt-4 flex flex-col justify-between bg-white text-slate-900 overflow-hidden relative">
              <!-- Post Header -->
              <div class="flex items-center gap-2 px-3 py-1.5 border-b border-slate-100 bg-white z-10 shrink-0">
                <img src="/img/smeram/smeram-logo.jpg" class="w-7 h-7 rounded-full object-cover border border-slate-200" alt="Smeram" onerror="this.onerror=null; this.src='/img/smeram/smeram-logo.jpg';" />
                <div class="leading-tight truncate">
                  <div class="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                    <span>smeram_naturals</span>
                    <i class="fa-solid fa-circle-check text-[9px] text-emerald-600"></i>
                  </div>
                  <div class="text-[9px] text-slate-400 flex items-center gap-1">
                    <span>Sponsored</span> &bull; <i class="fa-solid fa-earth-americas text-[8px]"></i>
                  </div>
                </div>
                <i class="fa-solid fa-ellipsis ml-auto text-slate-400 text-xs"></i>
              </div>

              <!-- Media Display (Live Video Player or Poster) -->
              <div class="flex-1 relative overflow-hidden bg-black flex items-center justify-center" id="phone-modal-media-container">
                <video id="phone-modal-video" src="/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4" class="w-full h-full object-cover" autoplay loop muted playsinline controls></video>
                <img id="phone-modal-img" src="/img/smeram/product-hair-oil.jpg" class="w-full h-full object-cover hidden" alt="Creative Poster" />
                <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[8px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 pointer-events-none">
                  <i class="fa-solid fa-bolt text-amber-400"></i> <span id="phone-modal-badge">Meta 9:16 Video Reel</span>
                </div>
              </div>

              <!-- Meta D2C Website CTA Bar -->
              <div class="bg-slate-100 p-2 flex items-center justify-between border-t border-slate-200 shrink-0">
                <div class="leading-tight truncate pr-2">
                  <div class="text-[8px] text-slate-500 uppercase font-bold tracking-wider truncate" id="phone-modal-domain">smeram-naturals.in/product/hair-oil</div>
                  <div class="text-[11px] font-bold text-slate-900 truncate" id="phone-modal-headline">Smeram Hair Oil - AI Video Ad</div>
                </div>
                <a href="https://smeram-naturals.in/product/hair-oil" target="_blank" id="phone-modal-cta-btn" class="bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-md flex items-center gap-1 shrink-0 shadow">
                  <span id="phone-modal-cta-text">Shop Now</span> &rarr;
                </a>
              </div>

              <!-- Post Caption & Engagement -->
              <div class="px-2.5 py-1.5 bg-white text-[10px] leading-tight border-t border-slate-100 shrink-0">
                <div class="flex items-center gap-3 text-slate-600 text-xs mb-1">
                  <i class="fa-regular fa-heart"></i>
                  <i class="fa-regular fa-comment"></i>
                  <i class="fa-regular fa-paper-plane"></i>
                  <i class="fa-regular fa-bookmark ml-auto"></i>
                </div>
                <div class="line-clamp-2 text-slate-800">
                  <b class="text-slate-900">smeram_naturals</b> <span id="phone-modal-caption">Stop hair fall &amp; stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿</span>
                </div>
              </div>
            </div>
          </div>

          <div class="text-[10px] text-slate-400 text-center font-mono">
            <i class="fa-solid fa-eye text-emerald-400"></i> Real-time 60fps smartphone preview
          </div>
        </div>
      </div>

      <!-- Footer Action Controls -->
      <div class="flex items-center justify-between pt-3 border-t border-slate-800">
        <div>
          \${isEdit && (camp.campaignStatus === 'Draft' || camp.campaignStatus === 'Ready to Run') ? \`
            <button type="button" onclick="deleteSmeramDraftAd('\${esc(camp.id)}')" class="px-3.5 py-2 bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800/60 rounded-xl transition text-xs font-semibold flex items-center gap-1.5 shadow">
              <i class="fa-solid fa-trash-can text-[10px]"></i> Delete Draft
            </button>
          \` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium">Cancel</button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-4 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition flex items-center gap-1.5">
            <i class="fa-solid fa-floppy-disk text-[11px]"></i>
            <span>Save as Draft</span>
          </button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Active')" class="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95">
            <i class="fa-solid fa-rocket text-[11px]"></i>
            <span>Save &amp; Run Ad on Meta</span>
          </button>
        </div>
      </div>
    </div>
  \`;
  modal.classList.remove('hidden');
  syncPhonePreviewFromForm();
};

window.handleModalMediaSelect = function(url) {
  window.SMERAM_ACTIVE_MEDIA = url;
  const isVid = String(url).toLowerCase().endsWith('.mp4');
  const vidEl = document.getElementById('phone-modal-video');
  const imgEl = document.getElementById('phone-modal-img');
  const badgeEl = document.getElementById('phone-modal-badge');
  const nameEl = document.getElementById('active-media-name');

  if (nameEl) nameEl.textContent = url.split('/').pop();

  if (isVid) {
    if (vidEl) {
      vidEl.src = url;
      vidEl.classList.remove('hidden');
      vidEl.play().catch(() => {});
    }
    if (imgEl) imgEl.classList.add('hidden');
    if (badgeEl) badgeEl.textContent = 'Meta 9:16 Video Reel';
  } else {
    if (vidEl) {
      vidEl.pause();
      vidEl.classList.add('hidden');
    }
    if (imgEl) {
      imgEl.src = url;
      imgEl.classList.remove('hidden');
    }
    if (badgeEl) badgeEl.textContent = 'Meta 1:1 Feed Post';
  }
};

window.handleCustomVideoUpload = function(event) {
  const file = event.target?.files?.[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  const nameLabel = document.getElementById('upload-video-label');
  if (nameLabel) nameLabel.textContent = file.name;
  const activeMediaName = document.getElementById('active-media-name');
  if (activeMediaName) activeMediaName.textContent = file.name + ' (' + (file.size / (1024*1024)).toFixed(1) + ' MB)';

  window.SMERAM_ACTIVE_MEDIA = url;
  const vidEl = document.getElementById('phone-modal-video');
  const imgEl = document.getElementById('phone-modal-img');
  const badgeEl = document.getElementById('phone-modal-badge');

  if (file.type.startsWith('video/')) {
    if (vidEl) {
      vidEl.src = url;
      vidEl.classList.remove('hidden');
      vidEl.play().catch(() => {});
    }
    if (imgEl) imgEl.classList.add('hidden');
    if (badgeEl) badgeEl.textContent = 'Custom Uploaded Video';
  } else {
    if (vidEl) {
      vidEl.pause();
      vidEl.classList.add('hidden');
    }
    if (imgEl) {
      imgEl.src = url;
      imgEl.classList.remove('hidden');
    }
    if (badgeEl) badgeEl.textContent = 'Custom Uploaded Image';
  }
  toast('✓ Video file "' + file.name + '" loaded into smartphone preview!');
};

window.syncPhonePreviewFromForm = function() {
  const headline = document.getElementById('edit-ad-headline')?.value || 'Smeram Hair Oil - AI Video Ad';
  const primaryText = document.getElementById('edit-ad-primary-text')?.value || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿';
  const destUrl = document.getElementById('edit-ad-dest-url')?.value || 'https://smeram-naturals.in/product/hair-oil';
  const cta = document.getElementById('edit-ad-cta')?.value || 'Shop Now';

  const phoneHeadline = document.getElementById('phone-modal-headline');
  if (phoneHeadline) phoneHeadline.textContent = headline;

  const phoneCaption = document.getElementById('phone-modal-caption');
  if (phoneCaption) phoneCaption.textContent = primaryText;

  const phoneDomain = document.getElementById('phone-modal-domain');
  if (phoneDomain) phoneDomain.textContent = destUrl.replace(/^https?:\\/\\//, '');

  const phoneCtaText = document.getElementById('phone-modal-cta-text');
  if (phoneCtaText) phoneCtaText.textContent = cta;

  const phoneCtaBtn = document.getElementById('phone-modal-cta-btn');
  if (phoneCtaBtn) phoneCtaBtn.href = destUrl;
};

window.setModalPhonePlatform = function(pl) {
  window.SMERAM_PHONE_PLATFORM = pl;
  const igBtn = document.getElementById('modal-pl-ig');
  const fbBtn = document.getElementById('modal-pl-fb');
  if (pl === 'Instagram') {
    if (igBtn) igBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-pink-600 text-white shadow';
    if (fbBtn) fbBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700';
  } else {
    if (igBtn) igBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-300 hover:bg-slate-700';
    if (fbBtn) fbBtn.className = 'px-2 py-0.5 rounded text-[10px] font-bold bg-blue-600 text-white shadow';
  }
};
`;

  code = code.substring(0, oldModalFuncIdx) + upgradedModalCode + '\n' + code.substring(nextFuncIdx);
  console.log('✓ Successfully replaced openSmeramEditAdModal with 2-column smartphone mockup & video uploader!');
}

fs.writeFileSync('public/ads.js', code, 'utf8');
console.log('✓ Patches to public/ads.js written successfully!');
