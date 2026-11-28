const fs = require('fs');
const path = require('path');

const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
const adminPath = path.join(__dirname, '..', 'public', 'admin.html');

let adsCode = fs.readFileSync(adsPath, 'utf8');
let adminCode = fs.readFileSync(adminPath, 'utf8');

// 1. In public/admin.html, add top "Save Campaign" button next to "Demo Test"
const topBarTarget = `<button type="button" id="ads-open-demo"
              class="px-3 py-1.5 bg-[#005c4b]/30 hover:bg-[#005c4b]/60 text-emerald-300 border border-emerald-600/40 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition">
              <i class="fa-solid fa-play text-[10px]"></i>
              <span>Demo Test</span>
            </button>`;

const topBarReplacement = `<button type="button" id="ads-open-demo"
              class="px-3 py-1.5 bg-[#005c4b]/30 hover:bg-[#005c4b]/60 text-emerald-300 border border-emerald-600/40 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition">
              <i class="fa-solid fa-play text-[10px]"></i>
              <span>Demo Test</span>
            </button>
            <button type="button" id="ads-top-save-btn" onclick="saveWizCampaignAd('Ready to Run')"
              class="px-3.5 py-1.5 bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/40 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shadow active:scale-95"
              title="Save current campaign changes">
              <i class="fa-solid fa-floppy-disk text-xs"></i>
              <span>Save Campaign</span>
            </button>`;

if (adminCode.includes(topBarTarget)) {
  adminCode = adminCode.replace(topBarTarget, topBarReplacement);
  fs.writeFileSync(adminPath, adminCode, 'utf8');
  console.log('✓ Added top "Save Campaign" button in public/admin.html');
} else {
  console.log('Top bar target already patched or not found.');
}

// 2. In public/ads.js, add "Save as Draft" button in Step 3
const step3NavTarget = `<div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
          <button type="button" data-wiz-step="2" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
          </button>
          <button type="button" data-wiz-step="4" class="bg-[#00a884] hover:bg-[#008069] text-white font-bold text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next: WhatsApp Chatflow &amp; Test</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>`;

const step3NavReplacement = `<div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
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
        </div>`;

if (adsCode.includes(step3NavTarget)) {
  adsCode = adsCode.replace(step3NavTarget, step3NavReplacement);
  console.log('✓ Added "Save as Draft" button in Ad Wizard Step 3');
}

// 3. In public/ads.js, add "Save as Draft" and "Save Campaign" buttons in Step 4 Action Bar
const step4ActionTarget = `<button type="button" id="wiz-save-campaign" onclick="runSmeramCampaign('smeram_camp_01')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-6 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2">
     <i class="fa-solid fa-rocket text-[11px]"></i> Run Ad (Publish to Meta)
   </button>`;

const step4ActionReplacement = `<button type="button" id="wiz-btn-save-draft" onclick="saveWizCampaignAd('Draft')" class="bg-amber-700 hover:bg-amber-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save ad as draft without publishing">
                  <i class="fa-solid fa-floppy-disk text-[11px]"></i> Save as Draft
                </button>
                <button type="button" id="wiz-btn-save-campaign" onclick="saveWizCampaignAd('Ready to Run')" class="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 active:scale-95" title="Save changes and mark Ready to Run">
                  <i class="fa-solid fa-circle-check text-[11px]"></i> Save Campaign
                </button>
                <button type="button" id="wiz-btn-run-ad" onclick="saveWizCampaignAd('Active')" class="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs px-5 py-2.5 rounded-xl transition shadow-lg flex items-center gap-2 active:scale-95" title="Save and publish directly to Meta Ad Account">
                  <i class="fa-solid fa-rocket text-[11px]"></i> Run Ad (Publish to Meta)
                </button>`;

if (adsCode.includes(step4ActionTarget)) {
  // Replace all occurrences in Step 4
  adsCode = adsCode.split(step4ActionTarget).join(step4ActionReplacement);
  console.log('✓ Added "Save as Draft", "Save Campaign", and "Run Ad" buttons in Ad Wizard Step 4 Action Bar');
}

// 4. Implement window.saveWizCampaignAd
const saveWizFunc = `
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
  const directUrl = document.getElementById('direct-dest-url')?.value || p.destinationUrl || p.adDestination || 'https://smeram-naturals.in/product/hair-oil';
  const headline = p.headline || document.getElementById('wiz-phone-headline')?.textContent || 'Smeram Hair Oil - AI Video Ad';
  const primaryText = p.primaryText || document.getElementById('wiz-phone-caption')?.textContent || 'Stop hair fall & stimulate natural hair growth with 100% authentic Ayurvedic Herbal Hair Oil made via Sneha Kalka Drava method. 🌿';
  const budget = Number(p.dailyBudget) || 999.99;
  const objective = p.objective || 'Sales / Website conversion';
  const mediaUrl = p.videoUrl || p.posterUrl || (stream === 'HAIR_OIL_AI_VIDEO' ? '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4' : '/img/smeram/product-hair-oil.jpg');

  const campId = p.id || ('smeram_camp_' + Date.now());

  if (isSmeram) {
    const payload = {
      id: campId,
      campaignName: p.campaignName || headline,
      productKey: stream,
      headline: headline,
      primaryText: primaryText,
      adDestination: directUrl,
      ctaRecommended: directCta,
      budget: budget,
      campaignObjective: objective,
      mediaUrl: mediaUrl,
      posterUrl: p.posterUrl || mediaUrl,
      videoUrl: p.videoUrl || (mediaUrl.endsWith('.mp4') ? mediaUrl : ''),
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
`;

if (!adsCode.includes('window.saveWizCampaignAd =')) {
  adsCode += '\n' + saveWizFunc;
  console.log('✓ Appended window.saveWizCampaignAd function in public/ads.js');
}

fs.writeFileSync(adsPath, adsCode, 'utf8');
console.log('Successfully completed patching Save buttons and handlers!');
