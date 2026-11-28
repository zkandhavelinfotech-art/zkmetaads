const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let adsCode = fs.readFileSync(adsPath, 'utf8');

// The new, complete, redesigned 5-Step Campaign Ad & Funnel Wizard
const newWizardModalCode = `window.openSmeramEditAdModal = async function(campaignId = null) {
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
  const currentStatus = camp?.campaignStatus || 'Ready to Run';
  const currentObjective = camp?.campaignObjective || 'Sales / Website conversion';
  const currentWorkflow = camp?.workflow || 'WF03';
  const currentTemplate = camp?.template || 'smeram_website_visit_thank_you';
  const currentMediaUrl = camp?.mediaUrl || camp?.videoUrl || camp?.posterUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4';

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

  modal.innerHTML = \`
    <div class="bg-[#0e1726] border border-slate-700/80 rounded-2xl max-w-6xl w-full p-4 sm:p-6 shadow-2xl space-y-4 text-xs text-slate-200 relative animate-in fade-in duration-200">
      <!-- Wizard Top Header with Status & Mode Toggle -->
      <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div class="flex items-center gap-3">
          <span class="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold text-base flex items-center justify-center shadow-md">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
          </span>
          <div>
            <div class="flex items-center gap-2">
              <h3 class="font-extrabold text-white text-base">\${isEdit ? 'Campaign Ad & Funnel Wizard (Edit Mode)' : 'New Campaign Ad & Funnel Wizard'}</h3>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">5-Step Wizard</span>
              <span class="text-[10px] bg-slate-900 text-sky-300 border border-slate-700 px-2 py-0.5 rounded font-mono font-bold">\${esc(currentStatus)}</span>
            </div>
            <p class="text-[11px] text-slate-400 mt-0.5">End-to-end wizard: product, audience, video creative, WhatsApp follow-ups &amp; smartphone preview.</p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" onclick="openCampInAdWizard('\${camp?.id || 'smeram_camp_01'}')" class="bg-blue-600/30 hover:bg-blue-600/50 text-sky-300 border border-blue-500/40 text-[11px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition" title="Switch to Embedded Page View">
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
              <input type="text" id="edit-ad-name" value="\${esc(currentCampName)}" class="\${ADS_INPUT} font-semibold text-white text-xs" oninput="syncPhonePreviewFromForm()" placeholder="e.g. Smeram Hair Oil - AI Video Ad" />
            </div>

            <!-- Target Product Catalog Item -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Target Product Catalog SKU <span class="text-rose-400">*</span></label>
              <select id="edit-ad-product" class="\${ADS_INPUT} text-xs" onchange="updateSmeramProductSelection(this.value)">
                \${products.map(p => \`<option value="\${p.key}" \${p.key === currentProductKey ? 'selected' : ''}>\${esc(p.name)}</option>\`).join('')}
              </select>
            </div>

            <!-- Objective & Status -->
            <div class="grid sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign Objective</label>
                <select id="edit-ad-objective" class="\${ADS_INPUT} text-xs font-semibold text-emerald-400" onchange="recalculateModalReach()">
                  <option value="Sales / Website conversion" \${currentObjective.includes('Sales') ? 'selected' : ''}>Sales / Website conversion (Purchase Optimized)</option>
                  <option value="Traffic" \${currentObjective === 'Traffic' ? 'selected' : ''}>Traffic (Drive Visitors to Storefront)</option>
                  <option value="Engagement" \${currentObjective === 'Engagement' ? 'selected' : ''}>Engagement (Click-to-WhatsApp / Inquiries)</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Lifecycle Status</label>
                <select id="edit-ad-status" class="\${ADS_INPUT} text-xs">
                  <option value="Ready to Run" \${currentStatus === 'Ready to Run' ? 'selected' : ''}>Ready to Run (Approved for Meta)</option>
                  <option value="Draft" \${currentStatus === 'Draft' ? 'selected' : ''}>Draft (Unpublished Draft)</option>
                  <option value="Active" \${currentStatus === 'Active' ? 'selected' : ''}>Active (Live on Meta)</option>
                  <option value="Paused" \${currentStatus === 'Paused' ? 'selected' : ''}>Paused</option>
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
              <button type="button" onclick="setSmeramModalStep(2)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                <span>Next: Audience &amp; Reach</span>
                <i class="fa-solid fa-arrow-right text-[10px]"></i>
              </button>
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
                  <input type="number" id="edit-ad-budget" min="100" value="\${currentBudget}" class="\${ADS_INPUT} pl-7 font-mono font-bold text-emerald-400 text-xs" oninput="recalculateModalReach()" />
                </div>
                <p class="text-[10px] text-slate-500 mt-0.5">Credited Meta Ad Account Balance: ₹999.99</p>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Campaign Duration</label>
                <input type="text" readonly value="Continuous / 14 Days (Auto-Optimized)" class="\${ADS_INPUT} font-medium text-slate-300 text-xs bg-slate-950" />
              </div>
            </div>

            <!-- Demographics & Geo Targeting -->
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div class="flex items-center justify-between text-xs font-bold text-slate-300">
                <span class="flex items-center gap-1.5"><i class="fa-solid fa-sliders text-emerald-400"></i> Meta Advantage+ Demographics (India)</span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Advantage+ Active</span>
              </div>

              <div class="grid sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label class="block text-[10px] text-slate-400 mb-1">Target Locations</label>
                  <input type="text" readonly value="India (Tier 1 &amp; Tier 2)" class="\${ADS_INPUT} text-xs font-medium text-slate-200 bg-slate-900" />
                </div>
                <div>
                  <label class="block text-[10px] text-slate-400 mb-1">Age Bracket</label>
                  <input type="text" readonly value="18 – 65+ Years" class="\${ADS_INPUT} text-xs font-medium text-slate-200 bg-slate-900" />
                </div>
                <div>
                  <label class="block text-[10px] text-slate-400 mb-1">Gender Focus</label>
                  <input type="text" readonly value="All (Men &amp; Women)" class="\${ADS_INPUT} text-xs font-medium text-slate-200 bg-slate-900" />
                </div>
              </div>
            </div>

            <!-- Realistic Meta India Auction Reach Engine -->
            <div class="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-800/60 rounded-xl p-4 space-y-3 shadow-lg">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <i class="fa-solid fa-chart-pie text-emerald-400"></i> Estimated Daily Audience Results
                </span>
                <span id="modal-cpm-badge" class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Sales CPM: ₹340 / 1k</span>
              </div>

              <div class="grid grid-cols-3 gap-2 text-xs">
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div class="text-[9px] text-slate-400 uppercase font-semibold">Daily Reach</div>
                  <div id="modal-reach-val" class="text-sm font-extrabold text-white font-mono mt-0.5">1,323 – 3,382</div>
                  <div class="text-[8px] text-slate-500">People / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div class="text-[9px] text-slate-400 uppercase font-semibold">Link Clicks</div>
                  <div id="modal-clicks-val" class="text-sm font-extrabold text-sky-400 font-mono mt-0.5">35 – 71 clicks</div>
                  <div class="text-[8px] text-slate-500">Avg CPC: ₹14.00</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg text-center">
                  <div class="text-[9px] text-slate-400 uppercase font-semibold">Purchases</div>
                  <div id="modal-conv-val" class="text-sm font-extrabold text-emerald-400 font-mono mt-0.5">&lt; 10 (2 – 5)</div>
                  <div class="text-[8px] text-slate-500">D2C Purchase Orders</div>
                </div>
              </div>
            </div>

            <!-- Step 2 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(1)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <button type="button" onclick="setSmeramModalStep(3)" class="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition flex items-center gap-2 text-xs active:scale-95">
                <span>Next: Video &amp; Creative</span>
                <i class="fa-solid fa-arrow-right text-[10px]"></i>
              </button>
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
                <span>Selected: <b class="text-white truncate" id="active-media-name">\${currentMediaUrl.split('/').pop()}</b></span>
                <span class="text-emerald-400"><i class="fa-solid fa-circle-check text-[10px]"></i> 1080x1920 (Safe Zone OK)</span>
              </div>
            </div>

            <!-- Ad Headline & Primary Copy -->
            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Ad Headline (60 chars max)</label>
              <input type="text" id="edit-ad-headline" maxlength="60" value="\${esc(currentHeadline)}" class="\${ADS_INPUT} font-medium text-white text-xs" oninput="syncPhonePreviewFromForm()" />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Primary Text (Ad Copy)</label>
              <textarea id="edit-ad-primary-text" rows="3" class="\${ADS_INPUT} font-sans leading-relaxed text-slate-200 text-xs" oninput="syncPhonePreviewFromForm()">\${esc(currentPrimaryText)}</textarea>
            </div>

            <!-- Step 3 Navigation -->
            <div class="flex items-center justify-between pt-4 border-t border-slate-800">
              <button type="button" onclick="setSmeramModalStep(2)" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i>
                <span>Back</span>
              </button>
              <div class="flex items-center gap-2">
                <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95">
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
                <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95">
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
                <select id="edit-ad-cta" class="\${ADS_INPUT} text-xs font-semibold text-sky-300" onchange="syncPhonePreviewFromForm()">
                  <option value="Shop Now" \${currentCta === 'Shop Now' ? 'selected' : ''}>Shop Now (Direct E-Commerce Store)</option>
                  <option value="Order Now" \${currentCta === 'Order Now' ? 'selected' : ''}>Order Now (Instant Checkout)</option>
                  <option value="Learn More" \${currentCta === 'Learn More' ? 'selected' : ''}>Learn More</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-400 mb-1">Meta Pixel &amp; CAPI Optimization</label>
                <select class="\${ADS_INPUT} text-xs font-mono text-emerald-400">
                  <option value="Purchase">Purchase (D2C Store Checkout Complete)</option>
                  <option value="ViewContent">ViewContent (Product Page Visit)</option>
                  <option value="InitiateCheckout">InitiateCheckout</option>
                </select>
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-400 mb-1">Target Product Destination URL <span class="text-rose-400">*</span></label>
              <input type="url" id="edit-ad-dest-url" value="\${esc(currentDestUrl)}" class="\${ADS_INPUT} font-mono text-sky-400 text-xs" oninput="syncPhonePreviewFromForm()" />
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
                <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95" title="Save ad as draft">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i>
                  <span>Save as Draft</span>
                </button>
                <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', '\${camp?.campaignStatus || 'Ready to Run'}')" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow transition text-xs flex items-center gap-1.5 active:scale-95" title="Save changes and keep current status">
                  <i class="fa-solid fa-circle-check text-[11px]"></i>
                  <span>Save Changes</span>
                </button>
                <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Active')" class="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2 text-xs active:scale-95" title="Save and immediately publish live to Meta">
                  <i class="fa-solid fa-rocket text-[11px]"></i>
                  <span>Run Ad (Publish to Meta)</span>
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
                  <span id="phone-modal-badge" class="text-[8px] bg-black/60 px-1.5 py-0.5 rounded font-mono text-emerald-300">\${currentMediaUrl.endsWith('.mp4') ? 'Meta 9:16 Video' : 'Meta 1:1 Creative'}</span>
                  <i class="fa-solid fa-ellipsis"></i>
                </div>
              </div>

              <!-- Media Layer: Interactive Video or Image -->
              <div id="phone-modal-media-container" class="absolute inset-0 z-0 bg-black flex items-center justify-center overflow-hidden">
                <video id="phone-modal-video" src="\${currentMediaUrl}" class="w-full h-full object-cover \${!currentMediaUrl.endsWith('.mp4') ? 'hidden' : ''}" autoplay loop muted playsinline></video>
                <img id="phone-modal-img" src="\${currentMediaUrl}" class="w-full h-full object-cover \${currentMediaUrl.endsWith('.mp4') ? 'hidden' : ''}" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg';" />
              </div>

              <!-- Bottom CTA & Caption Layer -->
              <div class="relative z-20 p-2.5 bg-gradient-to-t from-black via-black/85 to-transparent space-y-1.5">
                <div class="text-[10px] text-slate-200 line-clamp-2 leading-tight drop-shadow">
                  <span class="font-bold text-white mr-1">@smeram_naturals</span>
                  <span id="phone-modal-caption">\${esc(currentPrimaryText)}</span>
                </div>

                <div class="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2 flex items-center justify-between gap-1.5 shadow-2xl">
                  <div class="truncate pr-1">
                    <div id="phone-modal-domain" class="text-[8px] text-slate-400 font-mono uppercase truncate">\${currentDestUrl.replace(/^https?:\\/\\//, '')}</div>
                    <div id="phone-modal-headline" class="text-[11px] font-extrabold text-white truncate">\${esc(currentHeadline)}</div>
                  </div>
                  <a href="\${esc(currentDestUrl)}" target="_blank" id="phone-modal-cta-btn" class="shrink-0 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-extrabold text-[10px] px-2.5 py-1 rounded-lg shadow flex items-center gap-1 transition">
                    <span id="phone-modal-cta-text">\${currentCta}</span> &rarr;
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
  \`;
  modal.classList.remove('hidden');
  renderModalIcebreakerDom();
  syncPhonePreviewFromForm();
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
`;

// Replace old openSmeramEditAdModal through window.switchSmeramModalTab
const modalStart = 'window.openSmeramEditAdModal = async function';
const modalEnd = 'window.switchSmeramModalTab = function';

const startIdx = adsCode.indexOf(modalStart);
const endIdx = adsCode.indexOf(modalEnd);

if (startIdx !== -1 && endIdx !== -1) {
  // Find where switchSmeramModalTab finishes so we can replace it cleanly with setSmeramModalStep
  const nextFunc = 'window.recalculateModalReach = function';
  const nextFuncIdx = adsCode.indexOf(nextFunc, endIdx);
  if (nextFuncIdx !== -1) {
    adsCode = adsCode.substring(0, startIdx) + newWizardModalCode + '\n\n' + adsCode.substring(nextFuncIdx);
    console.log('✓ Successfully replaced openSmeramEditAdModal with 5-Step Campaign Ad & Funnel Wizard!');
    fs.writeFileSync(adsPath, adsCode, 'utf8');
  }
} else {
  console.log('Markers for modal not found: startIdx=' + startIdx + ', endIdx=' + endIdx);
}
