const fs = require('fs');
const path = require('path');

const adminHtmlPath = path.join(__dirname, '..', 'public', 'admin.html');
const adminJsPath = path.join(__dirname, '..', 'public', 'admin.js');
const adsJsPath = path.join(__dirname, '..', 'public', 'ads.js');

console.log('--- Applying UI & Meta Business Suite Enhancements ---');

// 1. Patch admin.html
let html = fs.readFileSync(adminHtmlPath, 'utf8');

// A. Improve scrollbar visibility
html = html.replace(
  /\.custom-scrollbar::-webkit-scrollbar\s*\{[^}]*\}\s*\.custom-scrollbar::-webkit-scrollbar-track\s*\{[^}]*\}\s*\.custom-scrollbar::-webkit-scrollbar-thumb\s*\{[^}]*\}\s*\.custom-scrollbar::-webkit-scrollbar-thumb:hover\s*\{[^}]*\}/g,
  `.custom-scrollbar {
      scrollbar-width: thin;
      scrollbar-color: #00a884 #030608;
    }
    .custom-scrollbar::-webkit-scrollbar {
      width: 7px;
      height: 7px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: #030608;
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: #008069;
      border-radius: 4px;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: #00a884;
    }`
);

// B. Add Credited Amount card to Authorized Facebook Profile
const targetProfileHeader = `<div id="meta-profile-avatar" class="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-sm shrink-0">
                  SN
                </div>
                <div class="min-w-0 flex-1">
                  <div id="meta-profile-user-name" class="font-bold text-white text-xs truncate">Smeram Naturals</div>
                  <div id="meta-profile-role" class="text-[11px] text-slate-400 truncate">Meta Business Portfolio &bull; Nature's Goodness, Tradition's Touch</div>
                  <div class="text-[10px] text-slate-500 font-mono mt-0.5">UID / BM: <span id="meta-profile-user-id" class="text-slate-300">1668276348359388</span> &bull; Token Expiry: <span class="text-emerald-400">60 days</span></div>
                </div>
              </div>`;

const replacementProfileHeader = `<div id="meta-profile-avatar" class="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center font-bold text-sm shrink-0">
                  SN
                </div>
                <div class="min-w-0 flex-1">
                  <div id="meta-profile-user-name" class="font-bold text-white text-xs truncate">Smeram Naturals</div>
                  <div id="meta-profile-role" class="text-[11px] text-slate-400 truncate">Meta Business Portfolio &bull; Nature's Goodness, Tradition's Touch</div>
                  <div class="text-[10px] text-slate-500 font-mono mt-0.5">UID / BM: <span id="meta-profile-user-id" class="text-slate-300">1668276348359388</span> &bull; Token Expiry: <span class="text-emerald-400">60 days</span></div>
                </div>
              </div>

              <!-- Credited Amount (Prepaid Ad Credit Balance) Card -->
              <div class="p-3 rounded-xl bg-gradient-to-r from-emerald-950/70 via-slate-950 to-slate-950 border border-emerald-800/80 flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                  <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm border border-emerald-500/30 shadow">
                    <i class="fa-solid fa-wallet"></i>
                  </div>
                  <div>
                    <div class="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Credited Amount (Prepaid Ad Credit)</div>
                    <div class="flex items-baseline gap-2">
                      <span id="profile-credited-amount" class="text-base font-extrabold text-emerald-300 font-mono">₹0</span>
                      <span id="profile-spend-cap" class="text-[10px] text-slate-400 font-mono">/ ₹50,000 Cap</span>
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-1.5">
                  <button type="button" onclick="openAddAdCreditModal()" class="text-[10px] bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-1.5 rounded-lg shadow transition flex items-center gap-1">
                    <i class="fa-solid fa-plus text-[9px]"></i> Add Credit
                  </button>
                  <button type="button" onclick="syncLiveMetaBilling()" class="text-[10px] bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 px-2 py-1.5 rounded-lg transition" title="Sync live balance from Meta">
                    <i class="fa-solid fa-arrows-rotate"></i>
                  </button>
                </div>
              </div>`;

if (html.includes(targetProfileHeader)) {
  html = html.replace(targetProfileHeader, replacementProfileHeader);
  console.log('✓ Added Credited Amount card to Authorized Facebook Profile');
}

// C. Add Meta Business Suite Link inside Portfolio Card
const targetPortfolioBottom = `<!-- Real-Time Meta Leadgen Webhook Status -->`;
const replacementPortfolioBottom = `<!-- Meta Business Suite Quick Access -->
                <div class="text-[10px] flex items-center justify-between pt-1 border-t border-slate-800 text-slate-400">
                  <span class="flex items-center gap-1.5 text-sky-300 font-semibold">
                    <i class="fa-brands fa-meta"></i>
                    <span>Meta Business Suite:</span>
                  </span>
                  <button type="button" onclick="openMetaBusinessSuiteModal()" class="text-sky-400 hover:text-sky-300 hover:underline font-sans text-[10px] flex items-center gap-1 font-semibold">
                    <i class="fa-solid fa-user-gear text-[9px]"></i> Add People &amp; Manage Ad Accounts &rarr;
                  </button>
                </div>

                <!-- Real-Time Meta Leadgen Webhook Status -->`;

if (html.includes(targetPortfolioBottom) && !html.includes('Meta Business Suite:')) {
  html = html.replace(targetPortfolioBottom, replacementPortfolioBottom);
  console.log('✓ Added Meta Business Suite Quick Access inside portfolio card');
}

// D. Add Meta Business Suite button in Credentials section
const targetAssignBtn = `<button type="button" onclick="openAssignAssetRoleModal()" class="px-2.5 py-1 rounded-lg bg-purple-950 text-purple-300 hover:bg-purple-900 border border-purple-800 text-[11px] font-bold flex items-center gap-1.5 transition">
                <i class="fa-solid fa-user-shield text-[10px]"></i> Assign Roles
              </button>`;

const replacementAssignBtn = `<button type="button" onclick="openMetaBusinessSuiteModal()" class="px-2.5 py-1 rounded-lg bg-blue-950 text-sky-300 hover:bg-blue-900 border border-blue-800 text-[11px] font-bold flex items-center gap-1.5 transition shadow">
                <i class="fa-brands fa-meta text-[11px]"></i> Meta Business Suite
              </button>
              <button type="button" onclick="openAssignAssetRoleModal()" class="px-2.5 py-1 rounded-lg bg-purple-950 text-purple-300 hover:bg-purple-900 border border-purple-800 text-[11px] font-bold flex items-center gap-1.5 transition">
                <i class="fa-solid fa-user-shield text-[10px]"></i> Assign Roles
              </button>`;

if (html.includes(targetAssignBtn) && !html.includes('onclick="openMetaBusinessSuiteModal()"')) {
  html = html.replace(targetAssignBtn, replacementAssignBtn);
  console.log('✓ Added Meta Business Suite button in Credentials section');
}

// E. Fix openAddCreditModal() typo
html = html.replace(/onclick="openAddCreditModal\(\)"/g, 'onclick="openAddAdCreditModal()"');

// F. Fix ad-credit-modal scrolling, height & add visible action buttons
html = html.replace(
  'class="bg-[#111b21] border border-[#2a3942] rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[88vh] flex flex-col shadow-2xl relative overflow-hidden"',
  'class="bg-[#111b21] border border-[#2a3942] rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-2xl relative overflow-hidden my-auto"'
);
html = html.replace(
  'class="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 custom-scrollbar"',
  'class="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 min-h-0 custom-scrollbar"'
);

// Add direct submit button in GPay section
const targetGpayDetailsEnd = `<a id="btn-gpay-upi-intent" href="#" class="inline-flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold underline pt-0.5">
                          <i class="fa-solid fa-mobile-screen"></i> Open UPI App on Mobile
                        </a>
                      </div>
                    </div>
                  </div>`;

const replacementGpayDetailsEnd = `<a id="btn-gpay-upi-intent" href="#" class="inline-flex items-center gap-1 text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold underline pt-0.5">
                          <i class="fa-solid fa-mobile-screen"></i> Open UPI App on Mobile
                        </a>
                      </div>
                    </div>
                    <button type="button" onclick="confirmGpayPaidNow()" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 px-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition">
                      <i class="fa-brands fa-google-pay text-lg"></i>
                      <span>I've Paid ₹1,000 via Google Pay &bull; Confirm &amp; Credit Now</span>
                    </button>
                  </div>`;

if (html.includes(targetGpayDetailsEnd)) {
  html = html.replace(targetGpayDetailsEnd, replacementGpayDetailsEnd);
  console.log('✓ Added direct Google Pay confirmation button');
}

// Add in-form action buttons right below calculation projection
const targetCalcProjEnd = `<div class="flex justify-between text-slate-200 font-bold pt-1 border-t border-slate-800 text-xs">
              <span>= New Available Ad Credit:</span>
              <span id="summary-new-balance" class="font-mono text-emerald-300 font-extrabold text-sm">₹1,000.00</span>
            </div>
          </div>
        </div>`;

const replacementCalcProjEnd = `<div class="flex justify-between text-slate-200 font-bold pt-1 border-t border-slate-800 text-xs">
              <span>= New Available Ad Credit:</span>
              <span id="summary-new-balance" class="font-mono text-emerald-300 font-extrabold text-sm">₹1,000.00</span>
            </div>
          </div>

          <!-- In-Form Action Buttons (Always directly visible inside form) -->
          <div class="pt-2 flex flex-col sm:flex-row gap-2">
            <button type="button" onclick="confirmGpayPaidNow()" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950 transition">
              <i class="fa-solid fa-circle-check"></i>
              <span>Confirm &amp; Add Ad Credit (₹1,000)</span>
            </button>
            <button type="button" onclick="openMetaOfficialBillingHub()" class="bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow transition">
              <i class="fa-brands fa-meta"></i>
              <span>Pay on Meta Gateway</span>
              <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
            </button>
          </div>
        </div>`;

if (html.includes(targetCalcProjEnd)) {
  html = html.replace(targetCalcProjEnd, replacementCalcProjEnd);
  console.log('✓ Added in-form action buttons below calculation projection');
}

// G. Upgrade Modal 3 to the full Meta Business Suite UI
const oldModalAssignTarget = `  <!-- Modal 3: Assign Meta Assets & Roles Permission -->
  <div id="modal-assign-meta-asset" class="fixed inset-0 z-50 hidden bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
    <div class="bg-[#111b21] border border-[#2a3942] rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
      <button type="button" onclick="closeAssignAssetRoleModal()" class="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition">
        <i class="fa-solid fa-xmark text-sm"></i>
      </button>
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-bold text-lg">
          <i class="fa-solid fa-user-shield"></i>
        </div>
        <div>
          <h3 class="font-extrabold text-white text-base">Assign Meta Assets &amp; Roles Permission</h3>
          <p class="text-xs text-slate-400">Assign Ad Accounts, Pages, Catalogs &amp; Pixels to Users</p>
        </div>
      </div>
      <form id="form-assign-asset-role" onsubmit="handleAssignAssetRoleSubmit(event)" class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Asset Type</label>
            <select id="assign-asset-type" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs">
              <option value="AD_ACCOUNT">Meta Ad Account</option>
              <option value="PAGE">Facebook Page</option>
              <option value="CATALOG">Product Catalog</option>
              <option value="PIXEL">Meta Pixel &amp; CAPI</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Role Permission</label>
            <select id="assign-asset-role" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs">
              <option value="ADMINISTER">ADMINISTER (Full Control)</option>
              <option value="MANAGE">MANAGE (Content &amp; Community)</option>
              <option value="ADVERTISE" selected>ADVERTISE (Create &amp; Run Ads)</option>
              <option value="ANALYZE">ANALYZE (Performance Reporting)</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">Target Asset ID</label>
          <input type="text" id="assign-asset-id" required value="act_1668276348359388" placeholder="e.g. act_1668276348359388" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1">User or System User</label>
          <input type="text" id="assign-asset-user" required value="Smeram Naturals Admin" placeholder="e.g. Smeram Naturals Admin" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs" />
        </div>
        <div id="assign-asset-feedback" class="hidden text-xs p-2.5 rounded-xl font-mono"></div>
        <div class="flex items-center justify-end gap-2 pt-2">
          <button type="button" onclick="closeAssignAssetRoleModal()" class="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold">Cancel</button>
          <button type="submit" id="btn-submit-assign-role" class="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg">Save Assignment</button>
        </div>
      </form>
      <!-- Current Live Assignments List -->
      <div class="pt-2 border-t border-slate-800 space-y-1.5">
        <div class="text-[11px] font-bold text-slate-400">Current Assigned Assets in Business Portfolio:</div>
        <div id="meta-asset-assignments-list" class="space-y-1 max-h-36 overflow-y-auto text-xs">
          <!-- Populated dynamically -->
        </div>
      </div>
    </div>
  </div>`;

const newMetaBusinessSuiteModal = `  <!-- Modal 3: Meta Business Suite & Ad Account People Management -->
  <div id="modal-meta-business-suite" class="fixed inset-0 z-50 hidden bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4">
    <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl relative overflow-hidden my-auto">
      <!-- Fixed Header -->
      <div class="px-5 py-3.5 border-b border-slate-800/80 flex items-center justify-between shrink-0 bg-[#111b21]">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-[#1877F2]/20 text-[#1877F2] border border-[#1877F2]/40 flex items-center justify-center text-lg">
            <i class="fa-brands fa-meta"></i>
          </div>
          <div>
            <h3 class="font-extrabold text-white text-sm sm:text-base flex items-center gap-2">
              <span>Meta Business Suite &bull; Ad Accounts &amp; People</span>
              <span class="text-[9px] bg-blue-950 text-sky-300 border border-blue-700 px-2 py-0.5 rounded font-mono font-bold">BUSINESS SETTINGS</span>
            </h3>
            <p class="text-[11px] text-slate-400">Add People, toggle Manage Ad Account (Full Control), and manage Business Manager assets.</p>
          </div>
        </div>
        <button type="button" onclick="closeMetaBusinessSuiteModal()" class="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition">
          <i class="fa-solid fa-xmark text-sm"></i>
        </button>
      </div>

      <!-- Scrollable Body -->
      <div class="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0 custom-scrollbar">
        <!-- Direct External Link Banner to Official Facebook Business Settings -->
        <div class="bg-gradient-to-r from-blue-950/80 via-slate-900 to-indigo-950/80 border-2 border-blue-600/80 rounded-2xl p-3.5 space-y-2.5 shadow-lg">
          <div class="flex items-center justify-between flex-wrap gap-2">
            <div class="flex items-center gap-2">
              <i class="fa-brands fa-facebook text-[#1877F2] text-lg"></i>
              <span class="font-bold text-white text-xs sm:text-sm">Meta Business Settings &mdash; Ad Accounts</span>
            </div>
            <span class="text-[9px] font-mono bg-blue-900 text-sky-200 border border-blue-600 px-2 py-0.5 rounded font-bold">PORTFOLIO: <span id="meta-bs-active-bm-badge">1668276348359388</span></span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            Direct link to official Facebook Business Manager for this portfolio. You can manage assets directly on Facebook or use the workflow below to assign people and permissions in-engine.
          </p>
          <div class="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <a id="meta-bs-adaccounts-link" href="https://business.facebook.com/settings/ad-accounts?business_id=1668276348359388" target="_blank" rel="noopener noreferrer"
              class="flex-1 bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow transition">
              <i class="fa-brands fa-meta text-sm"></i>
              <span>Open Meta Business Settings &mdash; Ad Accounts</span>
              <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
            </a>
            <button type="button" onclick="syncMetaLiveAssignments()" class="bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 border border-slate-700 transition">
              <i class="fa-solid fa-arrows-rotate text-[10px]"></i>
              <span>Sync Assignments</span>
            </button>
          </div>
        </div>

        <!-- Add People & Assign Asset Access Workflow Form -->
        <div class="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3.5">
          <div class="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
            <div class="font-bold text-white text-xs flex items-center gap-2">
              <i class="fa-solid fa-user-plus text-sky-400"></i>
              <span>Add People &bull; Assign Ad Account Access</span>
            </div>
            <span class="text-[10px] text-slate-400">Step-by-Step Meta Flow</span>
          </div>

          <form id="form-meta-bs-assign" onsubmit="handleMetaBusinessSuitePeopleSubmit(event)" class="space-y-3">
            <!-- Step 1: Select Client / Ad Account -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">
                <span class="text-sky-400 font-bold">1.</span> Select Client or Target Ad Account:
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select id="meta-bs-select-ad-account" onchange="onMetaBsAdAccountChange(this.value)"
                  class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs font-mono focus:border-sky-500 focus:outline-none">
                  <option value="act_1668276348359388" selected>Smeram Naturals (act_1668276348359388)</option>
                  <option value="act_102938475610293">RTA Learning (act_102938475610293)</option>
                  <option value="custom">+ Enter Custom Ad Account ID</option>
                </select>
                <input type="text" id="meta-bs-custom-ad-acc" placeholder="e.g. act_1668276348359388"
                  value="act_1668276348359388"
                  class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-sky-500 focus:outline-none" />
              </div>
            </div>

            <!-- Step 2: Add People (Select people name or email ID) -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">
                <span class="text-sky-400 font-bold">2.</span> Add People &mdash; Select People Name or Email ID:
              </label>
              <input type="text" id="meta-bs-people-name" required value="Swaminathan" placeholder="e.g. Swaminathan or swamymca79-10@gmail.com"
                class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:border-sky-500 focus:outline-none" />
              <!-- Quick Select Suggestions -->
              <div class="flex items-center gap-1.5 flex-wrap pt-1.5 text-[11px]">
                <span class="text-slate-400 text-[10px]">Quick Suggestions:</span>
                <button type="button" onclick="setMetaBsPerson('Swaminathan', 'swamymca79-10@gmail.com')" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[10px] font-mono transition">
                  Swaminathan (Admin)
                </button>
                <button type="button" onclick="setMetaBsPerson('Smeram Naturals Admin', 'info@smeramnaturals.com')" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 text-[10px] font-mono transition">
                  Smeram Naturals Admin
                </button>
                <button type="button" onclick="setMetaBsPerson('Priya Sharma', 'priya.sharma@rta.in')" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 text-[10px] font-mono transition">
                  Priya Sharma (RTA)
                </button>
              </div>
            </div>

            <!-- Step 3: Toggle on Manage Ad Account (Full Control) -->
            <div class="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div class="flex items-center justify-between">
                <div>
                  <div class="text-xs font-bold text-white flex items-center gap-2">
                    <span class="text-sky-400 font-bold">3.</span>
                    <span>Manage Ad Account (Full Control)</span>
                    <span id="meta-bs-role-badge" class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold">
                      ADMINISTER &bull; FULL CONTROL
                    </span>
                  </div>
                  <p class="text-[11px] text-slate-400 mt-0.5">
                    Toggle on to grant full administrative control over campaigns, billing, creative hub, and partner assignments.
                  </p>
                </div>
                <!-- Interactive Toggle Switch -->
                <label class="relative inline-flex items-center cursor-pointer ml-3 shrink-0">
                  <input type="checkbox" id="meta-bs-toggle-full-control" checked onchange="onMetaBsFullControlToggle(this.checked)" class="sr-only peer" />
                  <div class="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              <!-- Permission Capabilities Matrix -->
              <div id="meta-bs-permissions-box" class="pt-2 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[10px] font-mono">
                <div class="flex items-center gap-1.5 text-emerald-300">
                  <i class="fa-solid fa-circle-check text-emerald-400"></i>
                  <span>Manage Campaigns (Create/Edit)</span>
                </div>
                <div class="flex items-center gap-1.5 text-emerald-300">
                  <i class="fa-solid fa-circle-check text-emerald-400"></i>
                  <span>View Performance &amp; Attribution</span>
                </div>
                <div class="flex items-center gap-1.5 text-emerald-300">
                  <i class="fa-solid fa-circle-check text-emerald-400"></i>
                  <span>Manage Creative Mockups &amp; Hub</span>
                </div>
                <div id="meta-bs-perm-finance" class="flex items-center gap-1.5 text-emerald-300">
                  <i class="fa-solid fa-circle-check text-emerald-400"></i>
                  <span>Manage Ad Account Settings &amp; Billing</span>
                </div>
              </div>
            </div>

            <!-- Feedback Msg -->
            <div id="meta-bs-feedback" class="hidden text-xs p-2.5 rounded-xl font-mono"></div>

            <!-- Step 4: Save Button -->
            <div class="flex items-center justify-between pt-1">
              <span class="text-[11px] text-slate-400 flex items-center gap-1">
                <i class="fa-solid fa-shield-halved text-emerald-400"></i>
                <span>Synchronized with Meta Graph API v23.0</span>
              </span>
              <div class="flex items-center gap-2">
                <button type="button" onclick="closeMetaBusinessSuiteModal()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition">
                  Cancel
                </button>
                <button type="submit" id="btn-save-meta-bs-assignment"
                  class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-950/60 flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-floppy-disk"></i>
                  <span>Save &amp; Assign Access</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <!-- Current Live Assigned People & Assets Table -->
        <div class="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="font-bold text-white text-xs flex items-center gap-2">
              <i class="fa-solid fa-users text-sky-400"></i>
              <span>Assigned People &amp; Roles in Business Portfolio</span>
            </div>
            <span id="meta-bs-people-count" class="text-[10px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded border border-slate-800 font-mono">
              3 Active People
            </span>
          </div>

          <div class="overflow-x-auto custom-scrollbar">
            <table class="w-full text-left border-collapse text-xs">
              <thead>
                <tr class="border-b border-slate-800 text-slate-400 text-[10px] uppercase tracking-wider font-semibold">
                  <th class="py-2 px-2.5">Person / Email</th>
                  <th class="py-2 px-2.5">Assigned Ad Account</th>
                  <th class="py-2 px-2.5">Role Permission</th>
                  <th class="py-2 px-2.5">Status</th>
                  <th class="py-2 px-2.5 text-right">Meta Settings</th>
                </tr>
              </thead>
              <tbody id="meta-bs-assignments-tbody" class="divide-y divide-slate-800/60 text-[11px] font-mono">
                <!-- Populated dynamically via renderMetaBusinessSuitePeopleList() -->
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- Backward Compatibility Alias: Modal 3 -->
  <div id="modal-assign-meta-asset" class="hidden"></div>`;

if (html.includes(oldModalAssignTarget)) {
  html = html.replace(oldModalAssignTarget, newMetaBusinessSuiteModal);
  console.log('✓ Upgraded Modal 3 to Meta Business Suite & Ad Account People Management');
} else {
  console.log('Note: oldModalAssignTarget exact match not found, looking for substring');
  if (html.includes('id="modal-assign-meta-asset"')) {
    const startIndex = html.indexOf('<!-- Modal 3: Assign Meta Assets & Roles Permission -->');
    const endIndex = html.indexOf('<!-- Modal 4: ZKCommerce Product Catalog Sync');
    if (startIndex !== -1 && endIndex !== -1) {
      html = html.slice(0, startIndex) + newMetaBusinessSuiteModal + '\n\n  ' + html.slice(endIndex);
      console.log('✓ Replaced Modal 3 range with newMetaBusinessSuiteModal');
    }
  }
}

fs.writeFileSync(adminHtmlPath, html, 'utf8');
console.log('✓ admin.html successfully updated.');
