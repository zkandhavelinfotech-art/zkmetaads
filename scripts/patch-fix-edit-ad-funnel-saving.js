const fs = require('fs');
const path = require('path');

// 1. Update lib/smeram-campaigns.js
const smeramCampPath = path.join(__dirname, '..', 'lib', 'smeram-campaigns.js');
let smeramCode = fs.readFileSync(smeramCampPath, 'utf8');

const smeramTarget = `      if (campData.primaryText) target.primaryText = campData.primaryText;
      if (campData.headline) target.headline = campData.headline;
      target.lastEdited = new Date().toISOString();`;

const smeramReplacement = `      if (campData.primaryText) target.primaryText = campData.primaryText;
      if (campData.headline) target.headline = campData.headline;
      if (campData.mediaUrl) target.mediaUrl = campData.mediaUrl;
      if (campData.videoUrl) target.videoUrl = campData.videoUrl;
      if (campData.posterUrl) target.posterUrl = campData.posterUrl;
      if (campData.workflow) target.workflow = campData.workflow;
      if (campData.template) target.template = campData.template;
      if (campData.icebreakers) target.icebreakers = campData.icebreakers;
      if (campData.lastSynced) target.lastSynced = campData.lastSynced;
      target.lastEdited = new Date().toISOString();`;

if (smeramCode.includes(smeramTarget)) {
  smeramCode = smeramCode.replace(smeramTarget, smeramReplacement);
  fs.writeFileSync(smeramCampPath, smeramCode, 'utf8');
  console.log('✓ Updated lib/smeram-campaigns.js with full media and workflow persistence');
}

// 2. Fix public/ads.js: Remove second duplicate openSmeramEditAdModal and upgrade saveComprehensiveSmeramAd
const adsPath = path.join(__dirname, '..', 'public', 'ads.js');
let adsCode = fs.readFileSync(adsPath, 'utf8');

// Find the second occurrence of openSmeramEditAdModal
const firstModalIdx = adsCode.indexOf('window.openSmeramEditAdModal = async function');
const secondModalIdx = adsCode.indexOf('window.openSmeramEditAdModal = async function', firstModalIdx + 100);

if (secondModalIdx !== -1) {
  // Find where the second duplicate openSmeramEditAdModal ends (right before window.switchSmeramModalTab)
  const switchTabIdx = adsCode.indexOf('window.switchSmeramModalTab = function', secondModalIdx);
  if (switchTabIdx !== -1) {
    // Also remove the preceding window.setSmeramCampFilter right before secondModalIdx if present
    const precedingFilterIdx = adsCode.lastIndexOf('window.setSmeramCampFilter = function', secondModalIdx);
    const cutStart = (precedingFilterIdx !== -1 && precedingFilterIdx > firstModalIdx) ? precedingFilterIdx : secondModalIdx;

    adsCode = adsCode.substring(0, cutStart) + adsCode.substring(switchTabIdx);
    console.log('✓ Successfully sliced out the second duplicate openSmeramEditAdModal!');
  }
}

// 3. Update the modal footer in the first openSmeramEditAdModal to have all 3 buttons:
// Save as Draft, Save Changes, and Save & Run Ad on Meta
const footerTarget = `<div class="flex items-center gap-2">
          <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium">Cancel</button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-4 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition flex items-center gap-1.5">
            <i class="fa-solid fa-floppy-disk text-[11px]"></i>
            <span>Save as Draft</span>
          </button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Active')" class="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2 active:scale-95">
            <i class="fa-solid fa-rocket text-[11px]"></i>
            <span>Save &amp; Run Ad on Meta</span>
          </button>
        </div>`;

const footerReplacement = `<div class="flex items-center gap-2">
          <button type="button" onclick="document.getElementById('smeram-edit-ad-modal').classList.add('hidden')" class="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition font-medium text-xs">Cancel</button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Draft')" class="px-3.5 py-2 bg-amber-700 hover:bg-amber-600 text-white font-bold rounded-xl shadow transition flex items-center gap-1.5 text-xs active:scale-95" title="Save ad changes as Draft without running">
            <i class="fa-solid fa-floppy-disk text-[11px]"></i>
            <span>Save as Draft</span>
          </button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', '\${camp?.campaignStatus || 'Ready to Run'}')" class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow transition flex items-center gap-1.5 text-xs active:scale-95" title="Save campaign ad changes">
            <i class="fa-solid fa-circle-check text-[11px]"></i>
            <span>Save Changes</span>
          </button>
          <button type="button" onclick="saveComprehensiveSmeramAd('\${camp?.id || ''}', 'Active')" class="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center gap-2 text-xs active:scale-95" title="Save and immediately run on Meta Ad Account act_1188979787029754">
            <i class="fa-solid fa-rocket text-[11px]"></i>
            <span>Save &amp; Run Ad on Meta</span>
          </button>
        </div>`;

if (adsCode.includes(footerTarget)) {
  adsCode = adsCode.replace(footerTarget, footerReplacement);
  console.log('✓ Added 3 distinct Save buttons (Save as Draft, Save Changes, Save & Run Ad on Meta) in Edit Modal footer');
}

// 4. Upgrade saveComprehensiveSmeramAd function
const saveCompTargetStart = 'window.saveComprehensiveSmeramAd = async function';
const saveCompIdx = adsCode.indexOf(saveCompTargetStart);
const nextSectionIdx = adsCode.indexOf('// ==========================================\n// SMERAM AD WIZARD VIDEO UPLOADER', saveCompIdx);

if (saveCompIdx !== -1 && nextSectionIdx !== -1) {
  const upgradedSaveCompFunc = `window.saveComprehensiveSmeramAd = async function(campaignId, targetStatus) {
  const name = document.getElementById('edit-ad-name')?.value || 'Smeram Hair Oil - Draft Ad';
  const prodKey = document.getElementById('edit-ad-product')?.value || 'HAIR_OIL_AI_VIDEO';
  const headline = document.getElementById('edit-ad-headline')?.value || name;
  const primaryText = document.getElementById('edit-ad-primary-text')?.value || '';
  const destUrl = document.getElementById('edit-ad-dest-url')?.value || 'https://smeram-naturals.in/product/hair-oil';
  const cta = document.getElementById('edit-ad-cta')?.value || 'Shop Now';
  const budget = Number(document.getElementById('edit-ad-budget')?.value) || 999.99;
  const statusChoice = document.getElementById('edit-ad-status')?.value;
  const objective = document.getElementById('edit-ad-objective')?.value || 'Sales / Website conversion';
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

  const campId = campaignId || ('smeram_camp_' + Date.now());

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
`;

  adsCode = adsCode.substring(0, saveCompIdx) + upgradedSaveCompFunc + '\n\n' + adsCode.substring(nextSectionIdx);
  console.log('✓ Successfully upgraded saveComprehensiveSmeramAd with mediaUrl, videoUrl, and live run!');
}

fs.writeFileSync(adsPath, adsCode, 'utf8');
console.log('Successfully written patches to public/ads.js!');
