const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let code = fs.readFileSync(adsPath, 'utf8');

const startMarker = '<!-- Masterclass Creative Poster Studio & Gallery -->';
const endMarker = '<!-- Navigation Buttons -->';

const startIndex = code.indexOf(startMarker);
const endIndex = code.indexOf(endMarker, startIndex);

if (startIndex !== -1 && endIndex !== -1) {
  const replacement = `\${(isCurrentTenantSmeram() || (typeof isSmeram !== 'undefined' && isSmeram)) ? \`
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
\`}\n        </div>\n\n        `;
  
  code = code.substring(0, startIndex) + replacement + code.substring(endIndex);
  console.log('Successfully replaced Step 3 with Smeram Video Upload & Creative Studio!');
  fs.writeFileSync(adsPath, code, 'utf8');
} else {
  console.log('Indices for markers not found: startIndex=' + startIndex + ', endIndex=' + endIndex);
}
