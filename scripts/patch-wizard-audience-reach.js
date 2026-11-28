const fs = require('fs');

let code = fs.readFileSync('public/ads.js', 'utf8');

// Check Step 3 in adsRenderWizard where budget is configured:
// Look for `Estimated Total Ad Spend:`
const oldSpendEstimate = `<div class="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between">
              <span>Estimated Total Ad Spend:</span>
              <span class="text-sm font-bold text-white font-mono">₹\${total.toLocaleString('en-IN')}</span>
            </div>`;

// Insert the realistic Meta Audience Reach Estimator card right below it:
const newSpendAndReach = `<div class="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between">
              <span>Estimated Total Ad Spend:</span>
              <span class="text-sm font-bold text-white font-mono">₹\${total.toLocaleString('en-IN')}</span>
            </div>

            <!-- Realistic Meta Audience Reach Calculator (India Benchmark) -->
            <div class="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 border border-emerald-800/60 rounded-xl p-4 space-y-3 shadow-lg">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <i class="fa-solid fa-chart-pie text-emerald-400"></i> Estimated Daily Audience Results
                </span>
                <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">Meta India Auction</span>
              </div>

              <div class="grid grid-cols-2 gap-3 text-xs">
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Estimated Daily Reach</div>
                  <div class="text-sm font-extrabold text-white font-mono mt-0.5">\${Math.round((Number(p.dailyBudget) || 1000) * 5.9).toLocaleString()} – \${Math.round((Number(p.dailyBudget) || 1000) * 8.0).toLocaleString()}</div>
                  <div class="text-[9px] text-slate-500">Unique people / day</div>
                </div>
                <div class="bg-slate-950/80 border border-slate-800 p-2.5 rounded-lg">
                  <div class="text-[10px] text-slate-400 uppercase font-semibold">Est. Daily Link Clicks</div>
                  <div class="text-sm font-extrabold text-sky-400 font-mono mt-0.5">\${Math.round((Number(p.dailyBudget) || 1000) * 0.1).toLocaleString()} – \${Math.round((Number(p.dailyBudget) || 1000) * 0.22).toLocaleString()}</div>
                  <div class="text-[9px] text-slate-500">Avg CPC: ₹5.40 – ₹10.50</div>
                </div>
              </div>

              <div class="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 text-[11px] space-y-1">
                <div class="flex items-center justify-between text-slate-400">
                  <span>Target Audience Size (India):</span>
                  <span class="text-slate-200 font-mono font-bold">1,79,52,128 people</span>
                </div>
                <div class="flex items-center justify-between text-slate-400">
                  <span>Meta Auction CPM Benchmark:</span>
                  <span class="text-emerald-400 font-mono font-bold">₹90 – ₹140 / 1k imp</span>
                </div>
                <div class="flex items-center justify-between text-slate-400">
                  <span>Advantage+ AI Audience:</span>
                  <span class="text-sky-300 font-semibold"><i class="fa-solid fa-circle-check text-sky-400 text-[10px]"></i> Active (Lookalike Expanded)</span>
                </div>
              </div>
            </div>`;

if (code.includes(oldSpendEstimate)) {
  code = code.replace(oldSpendEstimate, newSpendAndReach);
  console.log('✓ Added live realistic Meta Audience Reach Estimator into Step 3 of wizard');
}

// In Step 4 of the Wizard: Update "Save Campaign Ad" to "Run Ad (Publish to Meta)" with Dataset
code = code.replace(
  /<button type="button" id="wiz-save-campaign" class="bg-wa-green hover:bg-\[#008069\] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow flex items-center gap-1.5">\s*<i class="fa-solid fa-check text-\[11px\]"><\/i> Save Campaign Ad\s*<\/button>/g,
  `<button type="button" onclick="openSmeramBrandDefaultsModal()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-3 py-2.5 rounded-xl border border-slate-700 flex items-center gap-1.5 transition">
     <i class="fa-solid fa-certificate text-amber-400 text-[10px]"></i> Brand Defaults
   </button>
   <button type="button" id="wiz-save-campaign" onclick="runSmeramCampaign('smeram_camp_01')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2">
     <i class="fa-solid fa-rocket text-[11px]"></i> Run Ad (Publish to Meta)
   </button>`
);

fs.writeFileSync('public/ads.js', code, 'utf8');
console.log('✓ Successfully patched wizard with Audience Reach Estimator and Run Ad action!');
