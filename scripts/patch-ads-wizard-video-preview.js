const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let code = fs.readFileSync(adsPath, 'utf8');

// 1. Ensure adsRender has isSmeram defined
const adsRenderTarget = `function adsRender() {
  const curTenant = getCurrentTenant();
  if (typeof syncTenantPopoverBilling === 'function') {`;

const adsRenderReplacement = `function adsRender() {
  const curTenant = getCurrentTenant();
  const isSmeram = (curTenant === 'smeram' || (typeof isCurrentTenantSmeram === 'function' && isCurrentTenantSmeram()));
  if (typeof syncTenantPopoverBilling === 'function') {`;

if (code.includes(adsRenderTarget)) {
  code = code.replace(adsRenderTarget, adsRenderReplacement);
  console.log('Fixed adsRender isSmeram variable definition.');
} else {
  console.log('adsRender already had isSmeram or target not matched.');
}

// 2. In adsRenderWizard Step 3:
// Replace the hardcoded RTA Masterclass Poster Studio with a dynamic block that checks isSmeram
const step3Target = `          <!-- Masterclass Creative Poster Studio & Gallery -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-image text-emerald-400"></i> Masterclass Creative Poster
              </span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">1:1 Square (Meta Ads)</span>
            </div>

            <!-- Active Poster Image Preview -->
            <div class="rounded-xl overflow-hidden border border-slate-800 relative bg-black flex items-center justify-center group shadow-inner">
              <img id="wiz-poster-preview-img" src="\${esc(p.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'))}" class="w-full max-h-60 object-contain" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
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
                <button type="button" data-poster-preset="/img/poster-fresher-masterclass.svg" class="p-2 rounded-xl border text-left transition \${(!p.posterUrl || p.posterUrl.includes('fresher')) ? 'border-emerald-500/80 bg-emerald-950/40 ring-1 ring-emerald-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸŽ“ Fresher HR</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 11 AM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-expta-masterclass.svg" class="p-2 rounded-xl border text-left transition \${p.posterUrl && p.posterUrl.includes('expta') ? 'border-purple-500/80 bg-purple-950/40 ring-1 ring-purple-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸ’¼ Exp TA Lead</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sun 6 PM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-senior-masterclass.svg" class="p-2 rounded-xl border text-left transition \${p.posterUrl && p.posterUrl.includes('senior') ? 'border-amber-500/80 bg-amber-950/40 ring-1 ring-amber-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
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
                <input type="text" id="wiz-poster-url-input" value="\${esc(p.posterUrl || '')}" placeholder="Paste image URL (e.g. /img/... or https://...)" class="\${ADS_INPUT} text-xs font-mono" />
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
          </div>`;

const step3Replacement = `\${(isCurrentTenantSmeram() || (typeof isSmeram !== 'undefined' && isSmeram)) ? \`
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
              <video id="wiz-video-preview" src="\${esc(p.videoUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4')}" controls autoplay loop muted playsinline class="w-full h-full object-cover \${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? 'hidden' : ''}"></video>
              <img id="wiz-image-preview" src="\${esc(p.posterUrl || '/img/smeram/product-hair-oil.jpg')}" class="w-full h-full object-cover \${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? '' : 'hidden'}" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg'" />
              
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
\` : \`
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
              <img id="wiz-poster-preview-img" src="\${esc(p.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'))}" class="w-full max-h-60 object-contain" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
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
                <button type="button" data-poster-preset="/img/poster-fresher-masterclass.svg" class="p-2 rounded-xl border text-left transition \${(!p.posterUrl || p.posterUrl.includes('fresher')) ? 'border-emerald-500/80 bg-emerald-950/40 ring-1 ring-emerald-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸŽ“ Fresher HR</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 11 AM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-expta-masterclass.svg" class="p-2 rounded-xl border text-left transition \${p.posterUrl && p.posterUrl.includes('expta') ? 'border-purple-500/80 bg-purple-950/40 ring-1 ring-purple-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">ðŸ’¼ Exp TA Lead</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sun 6 PM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-senior-masterclass.svg" class="p-2 rounded-xl border text-left transition \${p.posterUrl && p.posterUrl.includes('senior') ? 'border-amber-500/80 bg-amber-950/40 ring-1 ring-amber-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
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
                <input type="text" id="wiz-poster-url-input" value="\${esc(p.posterUrl || '')}" placeholder="Paste image URL (e.g. /img/... or https://...)" class="\${ADS_INPUT} text-xs font-mono" />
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
\`}`;

if (code.includes(step3Target)) {
  code = code.replace(step3Target, step3Replacement);
  console.log('Replaced Step 3 with Smeram Video Upload & Creative Studio.');
} else {
  console.log('Step 3 target block not matched directly.');
}

// 3. In Step 4 (for isDirectMeta):
// Replace the flat static card with the Smartphone Device Preview Shell (9:16 Mobile Mockup) with Video player and sync
const step4Target = `          <!-- Right: Interactive Mobile Device Preview Card -->
          <div class="lg:sticky lg:top-[120px] bg-slate-950 border border-slate-800 rounded-3xl p-4 shadow-2xl max-w-sm mx-auto space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
              <span class="flex items-center gap-1.5 font-bold text-white"><i class="fa-brands fa-instagram text-pink-500 text-sm"></i> Meta Ad Preview</span>
              <span class="bg-slate-800 px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400">Feed &amp; Reels</span>
            </div>

            <!-- Ad Card Mockup -->
            <div class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow">
              <!-- Post Header -->
              <div class="p-3 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white font-bold text-[10px]">
                    S
                  </div>
                  <div>
                    <div class="font-bold text-xs text-white leading-none">\${fbPageName}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Sponsored &bull; <i class="fa-solid fa-earth-americas text-[9px]"></i></div>
                  </div>
                </div>
                <i class="fa-solid fa-ellipsis text-slate-400 text-xs"></i>
              </div>

              <!-- Creative Poster -->
              <div class="relative bg-black flex items-center justify-center overflow-hidden">
                <img src="\${posterImg}" alt="Creative Poster" class="w-full max-h-72 object-cover" />
              </div>

              <!-- CTA Bar -->
              <div class="p-2.5 bg-slate-800 flex items-center justify-between border-t border-slate-700">
                <div class="truncate pr-2">
                  <div class="text-[10px] text-slate-400 font-mono uppercase truncate">\${destUrl.replace(/^https?:\\/\\//, '')}</div>
                  <div class="text-xs font-bold text-white truncate">\${p.headline || 'Smeram Hair Oil - Sneha Kalka Drava Formulation'}</div>
                </div>
                <button type="button" class="shrink-0 bg-white text-slate-900 font-bold text-xs px-3 py-1.5 rounded-lg shadow hover:bg-slate-100 transition">
                  \${cta.replace(/_/g, ' ')} &rarr;
                </button>
              </div>

              <!-- Primary Text -->
              <div class="p-3 text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80">
                <span class="font-bold text-white mr-1">\${igHandle}</span>
                \${p.primaryText || 'Explore authentic festive fashion crafted by master artisans.'}
              </div>
            </div>
          </div>`;

const step4Replacement = `          <!-- Right: Interactive 9:16 Smartphone Preview (Meta Ad Live Video Mockup) -->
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
                        \${isSmeramClient ? '🌿' : 'S'}
                      </div>
                    </div>
                    <div>
                      <div class="font-bold text-xs flex items-center gap-1 text-white">
                        <span>\${fbPageName}</span>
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
                  <video id="wiz-step4-phone-video" src="\${p.videoUrl || '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'}" class="w-full h-full object-cover \${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? 'hidden' : ''}" autoplay loop muted playsinline></video>
                  <img id="wiz-step4-phone-img" src="\${posterImg}" class="w-full h-full object-cover \${(!p.videoUrl && p.posterUrl && !p.posterUrl.endsWith('.mp4')) ? '' : 'hidden'}" alt="Ad Creative" onerror="this.onerror=null; this.src='/img/smeram/product-hair-oil.jpg'" />
                </div>

                <!-- Bottom Floating Experience Layer: Caption, Destination & CTA -->
                <div class="relative z-20 p-3 bg-gradient-to-t from-black via-black/85 to-transparent space-y-2">
                  <!-- Caption / Primary Text -->
                  <div class="text-[11px] text-slate-200 line-clamp-2 leading-tight drop-shadow">
                    <span class="font-bold text-white mr-1">\${igHandle}</span>
                    <span id="wiz-phone-caption">\${esc(p.primaryText || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil.')}</span>
                  </div>

                  <!-- Floating CTA Banner -->
                  <div class="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between gap-2 shadow-2xl">
                    <div class="truncate pr-1">
                      <div id="wiz-phone-domain" class="text-[9px] text-slate-400 font-mono uppercase truncate">\${destUrl.replace(/^https?:\\/\\//, '')}</div>
                      <div id="wiz-phone-headline" class="text-xs font-extrabold text-white truncate">\${esc(p.headline || 'Smeram Hair Oil - AI Video Ad')}</div>
                    </div>
                    <a href="\${esc(destUrl)}" target="_blank" id="wiz-phone-cta-btn" class="shrink-0 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg shadow-lg flex items-center gap-1 transition active:scale-95">
                      <span id="wiz-phone-cta-text">\${cta.replace(/_/g, ' ')}</span> &rarr;
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div class="text-center text-[10px] text-slate-400">
              <i class="fa-solid fa-arrows-rotate text-emerald-400 mr-1"></i> Live 2-way sync &bull; Updates instantly as you type
            </div>
          </div>`;

if (code.includes(step4Target)) {
  code = code.replace(step4Target, step4Replacement);
  console.log('Replaced Step 4 with Smartphone 9:16 Video Player Mockup.');
} else {
  console.log('Step 4 target block not matched directly.');
}

// 4. In Step 4 form inputs, bind oninput to real-time sync
const ctaSelectTarget = `<select id="direct-cta-select" class="\${ADS_INPUT} text-xs font-semibold text-sky-300">`;
const ctaSelectReplacement = `<select id="direct-cta-select" onchange="syncWizStep4PhonePreview()" class="\${ADS_INPUT} text-xs font-semibold text-sky-300">`;
if (code.includes(ctaSelectTarget)) {
  code = code.replace(ctaSelectTarget, ctaSelectReplacement);
}

const destUrlTarget = `<input id="direct-dest-url" value="\${esc(destUrl)}" class="\${ADS_INPUT} text-xs font-mono text-white" placeholder="https://yourstore.com/collections/..." />`;
const destUrlReplacement = `<input id="direct-dest-url" value="\${esc(destUrl)}" oninput="syncWizStep4PhonePreview()" class="\${ADS_INPUT} text-xs font-mono text-white" placeholder="https://yourstore.com/collections/..." />`;
if (code.includes(destUrlTarget)) {
  code = code.replace(destUrlTarget, destUrlReplacement);
}

// 5. Add Helper Functions for Smeram Video Upload & Phone Sync
const helperFunctions = `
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
  if (domainEl) domainEl.textContent = destVal.replace(/^https?:\\/\\//, '');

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
    durationDays: 14,
    platforms: ['Instagram', 'Facebook'],
    objective: camp.campaignObjective || 'Sales / Website conversion'
  };

  adsRender();
  adsRenderWizard();
  toast('🚀 Loaded "' + camp.campaignName + '" in Ad Wizard with Live Smartphone Video Preview!');
  const el = document.getElementById('ads-wizard-container');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
`;

// Append helper functions before the end of the file if not present
if (!code.includes('window.openCampInAdWizard')) {
  code += '\n' + helperFunctions;
  console.log('Appended helper functions (openCampInAdWizard, selectWizSmeramMedia, syncWizStep4PhonePreview).');
}

// 6. In the Campaign Table row, add a button "Open in Ad Wizard"
const editRowTarget = `<button type="button" onclick="openSmeramEditAdModal('\${esc(c.id)}')" class="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold">
                        <i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit Ad Details
                      </button>`;
const editRowReplacement = `<button type="button" onclick="openSmeramEditAdModal('\${esc(c.id)}')" class="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold">
                        <i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit Details
                      </button>
                      <span class="text-slate-600">&bull;</span>
                      <button type="button" onclick="openCampInAdWizard('\${esc(c.id)}')" class="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold">
                        <i class="fa-solid fa-wand-magic-sparkles text-[9px]"></i> Ad Wizard
                      </button>`;
if (code.includes(editRowTarget)) {
  code = code.replace(editRowTarget, editRowReplacement);
  console.log('Added "Ad Wizard" button to campaign row in table.');
}

// 7. In openSmeramEditAdModal header, add "Open in Full Ad Wizard" button
const modalHeaderTarget = `<h2 class="text-base font-extrabold text-white flex items-center gap-2">
            <i class="fa-solid fa-wand-magic-sparkles text-emerald-400"></i>
            <span>\${isEdit ? 'Edit Campaign Ad & Funnel' : 'Create / Draft New Meta Ad'}</span>
          </h2>`;
const modalHeaderReplacement = `<div class="flex items-center gap-3">
            <h2 class="text-base font-extrabold text-white flex items-center gap-2">
              <i class="fa-solid fa-wand-magic-sparkles text-emerald-400"></i>
              <span>\${isEdit ? 'Edit Campaign Ad & Funnel' : 'Create / Draft New Meta Ad'}</span>
            </h2>
            <button type="button" onclick="openCampInAdWizard('\${camp?.id || 'smeram_camp_01'}')" class="bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow transition">
              <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i> Open in Ad Wizard
            </button>
          </div>`;
if (code.includes(modalHeaderTarget)) {
  code = code.replace(modalHeaderTarget, modalHeaderReplacement);
  console.log('Added "Open in Ad Wizard" button in modal header.');
}

fs.writeFileSync(adsPath, code, 'utf8');
console.log('Successfully patched public/ads.js!');
