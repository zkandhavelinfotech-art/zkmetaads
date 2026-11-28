const fs = require('fs');
const path = require('path');

const adminPath = path.join(__dirname, '..', 'public', 'admin.html');
let adminCode = fs.readFileSync(adminPath, 'utf8');

const target = `            <button type="button" id="ads-open-demo"
              class="px-3 py-1.5 bg-[#005c4b]/30 hover:bg-[#005c4b]/60 text-emerald-300 border border-emerald-600/40 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition">
              <i class="fa-solid fa-play text-[10px]"></i>
              <span>Demo Test</span>
            </button>`;

const replacement = `            <button type="button" id="ads-open-demo"
              class="px-3 py-1.5 bg-[#005c4b]/30 hover:bg-[#005c4b]/60 text-emerald-300 border border-emerald-600/40 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition">
              <i class="fa-solid fa-play text-[10px]"></i>
              <span>Demo Test</span>
            </button>
            <button type="button" id="ads-top-save-btn" onclick="saveWizCampaignAd('Ready to Run')"
              class="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white border border-emerald-500/50 text-xs font-bold rounded-xl flex items-center gap-1.5 transition shadow active:scale-95"
              title="Save current campaign changes">
              <i class="fa-solid fa-floppy-disk text-xs text-emerald-300"></i>
              <span>Save Campaign</span>
            </button>`;

if (adminCode.includes(target)) {
  adminCode = adminCode.replace(target, replacement);
  fs.writeFileSync(adminPath, adminCode, 'utf8');
  console.log('✓ Successfully inserted top Save Campaign button into admin.html!');
} else {
  // Try CRLF / LF normalization
  const normTarget = target.replace(/\r?\n/g, '\n');
  const normAdmin = adminCode.replace(/\r?\n/g, '\n');
  if (normAdmin.includes(normTarget)) {
    const updated = normAdmin.replace(normTarget, replacement.replace(/\r?\n/g, '\n'));
    fs.writeFileSync(adminPath, updated, 'utf8');
    console.log('✓ Successfully inserted top Save Campaign button (normalized) into admin.html!');
  } else {
    console.log('Target still not matched.');
  }
}
