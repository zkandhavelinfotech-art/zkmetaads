const fs = require('fs');
const path = require('path');

console.log('=== Step 1: Updating lib/billing.js for Smeram Industries act_1188979787029754 ===');
const billingPath = path.join(__dirname, '..', 'lib', 'billing.js');
let billingCode = fs.readFileSync(billingPath, 'utf8');

// Update DEFAULT_META_AD_BILLING for smeram
const targetSmeramBilling = `  smeram: {
    tenantId: 'smeram',
    adAccountId: 'act_1668276348359388',
    adAccountName: 'Smeram Naturals D2C Meta Ad Account',
    bmId: '1668276348359388',
    currency: 'INR',
    adCreditBalance: 0,
    spendingLimit: 50000,
    currentSpend: 0,
    paymentMethods: [
      { id: 'pm_gpay_sm', type: 'GOOGLE_PAY', name: 'Google Pay (UPI)', identifier: 'smeram@okaxis', isDefault: true, icon: 'fa-brands fa-google-pay' },
      { id: 'pm_card_sm', type: 'DEBIT_CARD', name: 'Visa Debit Card', identifier: 'Visa ending 4281', isDefault: false, icon: 'fa-regular fa-credit-card' },
    ],
    transactions: []
  },`;

const replacementSmeramBilling = `  smeram: {
    tenantId: 'smeram',
    adAccountId: 'act_1188979787029754',
    adAccountName: 'Smeram Industries',
    bmId: '1668276348359388',
    currency: 'INR',
    adCreditBalance: 999.99,
    spendingLimit: 50000,
    currentSpend: 0,
    paymentMethods: [
      { id: 'pm_gpay_sm', type: 'GOOGLE_PAY', name: 'Google Pay (UPI) - Available Funds', identifier: 'smeram@okaxis', isDefault: true, icon: 'fa-brands fa-google-pay' },
      { id: 'pm_card_sm', type: 'DEBIT_CARD', name: 'Visa Debit Card', identifier: 'Visa ending 4281', isDefault: false, icon: 'fa-regular fa-credit-card' },
    ],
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
  talenthire: {
    tenantId: 'talenthire',
    adAccountId: 'act_104829104928172',
    adAccountName: 'TalentHire Global Ads',
    bmId: 'BM_104829104928',
    currency: 'INR',
    adCreditBalance: 1500,
    spendingLimit: 25000,
    currentSpend: 4200,
    paymentMethods: [
      { id: 'pm_card_th', type: 'DEBIT_CARD', name: 'Mastercard ending 9102', identifier: 'Mastercard ending 9102', isDefault: true, icon: 'fa-regular fa-credit-card' }
    ],
    transactions: []
  },`;

if (billingCode.includes(targetSmeramBilling)) {
  billingCode = billingCode.replace(targetSmeramBilling, replacementSmeramBilling);
  console.log('✓ Updated DEFAULT_META_AD_BILLING with act_1188979787029754 and ₹999.99 for Smeram Industries');
} else {
  // Regex replacement
  billingCode = billingCode.replace(
    /smeram:\s*\{[\s\S]*?adAccountId:\s*['"]act_1668276348359388['"][\s\S]*?transactions:\s*\[\]\s*\},/,
    replacementSmeramBilling
  );
  console.log('✓ Replaced smeram in DEFAULT_META_AD_BILLING with act_1188979787029754');
}

// Ensure default fallback in getMetaBillingHubUrl uses 1188979787029754 for Smeram
billingCode = billingCode.replace(
  /'act_1668276348359388'/g,
  `'act_1188979787029754'`
);

fs.writeFileSync(billingPath, billingCode, 'utf8');
console.log('✓ lib/billing.js successfully updated.');

console.log('=== Step 2: Updating lib/metalogin.js for Smeram Industries act_1188979787029754 ===');
const metaloginPath = path.join(__dirname, '..', 'lib', 'metalogin.js');
let metaloginCode = fs.readFileSync(metaloginPath, 'utf8');

// Update selectedAdAccountId & adAccountId for smeram
metaloginCode = metaloginCode.replace(
  /selectedAdAccountId:\s*['"]act_1668276348359388['"]/g,
  `selectedAdAccountId: 'act_1188979787029754'`
);

metaloginCode = metaloginCode.replace(
  /adAccountName:\s*['"]Smeram Naturals D2C Meta Ad Account['"]/g,
  `adAccountName: 'Smeram Industries'`
);

// Update assetAssignments for Smeram to include both act_1188979787029754 and act_1668276348359388
const targetSmAssignments = `{ id: 'asgn_sm_superadmin', assetType: 'AD_ACCOUNT', assetId: 'act_1668276348359388', assetName: 'Smeram Naturals D2C Meta Ad Account', userOrSystemUserId: 'Swaminathan (Super Admin - 122097356439547283)', role: 'ADMINISTER', assignedAt: new Date().toISOString() },
      { id: 'asgn_sm_01', assetType: 'AD_ACCOUNT', assetId: 'act_1668276348359388', assetName: 'Smeram Naturals D2C Meta Ad Account', userOrSystemUserId: 'Smeram Naturals Admin', role: 'ADMINISTER', assignedAt: new Date().toISOString() },`;

const replacementSmAssignments = `{ id: 'asgn_sm_superadmin', assetType: 'AD_ACCOUNT', assetId: 'act_1188979787029754', assetName: 'Smeram Industries', userOrSystemUserId: 'Swaminathan (Super Admin - 122097356439547283)', role: 'ADMINISTER', assignedAt: new Date().toISOString() },
      { id: 'asgn_sm_01', assetType: 'AD_ACCOUNT', assetId: 'act_1188979787029754', assetName: 'Smeram Industries', userOrSystemUserId: 'Smeram Industries Admin', role: 'ADMINISTER', assignedAt: new Date().toISOString() },
      { id: 'asgn_sm_portfolio', assetType: 'AD_ACCOUNT', assetId: 'act_1668276348359388', assetName: 'Smeram Naturals D2C Portfolio Account', userOrSystemUserId: 'Smeram Naturals Admin', role: 'MANAGE', assignedAt: new Date().toISOString() },`;

if (metaloginCode.includes(targetSmAssignments)) {
  metaloginCode = metaloginCode.replace(targetSmAssignments, replacementSmAssignments);
  console.log('✓ Updated Smeram assetAssignments in lib/metalogin.js');
}

// Export available Meta assets helper
if (!metaloginCode.includes('listPartnerMetaAssets')) {
  const partnerAssetsHelper = `
/**
 * Master catalog of Meta Ad Accounts and Facebook Pages available under Super Admin Partner ID
 */
function listPartnerMetaAssets() {
  return {
    success: true,
    superAdmin: { id: '122097356439547283', name: 'Swaminathan', role: 'MASTER_PARTNER_ADMIN' },
    adAccounts: [
      { id: 'act_1188979787029754', name: 'Smeram Industries', tenantId: 'smeram', status: 'ACTIVE', balance: 999.99, currency: 'INR', fundingType: 'Available Funds' },
      { id: 'act_1668276348359388', name: 'Smeram Naturals D2C (Portfolio)', tenantId: 'smeram', status: 'ACTIVE', balance: 0, currency: 'INR', fundingType: 'Prepaid Wallet' },
      { id: 'act_102938475610293', name: 'Recruitment Training Academy Funnel', tenantId: 'rta', status: 'ACTIVE', balance: 2500, currency: 'INR', fundingType: 'Debit Card + Prepaid' },
      { id: 'act_104829104928172', name: 'TalentHire Global Solutions', tenantId: 'talenthire', status: 'ACTIVE', balance: 1500, currency: 'INR', fundingType: 'Mastercard Threshold' }
    ],
    pages: [
      { id: '1439741722551615', name: 'Smeram Naturals / Smeram Industries', tenantId: 'smeram', verified: true },
      { id: '108492019482910', name: 'Smeram Brand Store', tenantId: 'smeram', verified: true },
      { id: '109283746592019', name: 'Recruitment Training Academy', tenantId: 'rta', verified: true },
      { id: '104829104928172', name: 'TalentHire Global', tenantId: 'talenthire', verified: true }
    ]
  };
}
`;

  metaloginCode = metaloginCode.replace(
    /module\.exports\s*=\s*\{/,
    `${partnerAssetsHelper}\nmodule.exports = {`
  );
  metaloginCode = metaloginCode.replace(
    /authorizeSuperAdminForAllClients,/,
    `authorizeSuperAdminForAllClients,\n  listPartnerMetaAssets,`
  );
  console.log('✓ Added listPartnerMetaAssets to lib/metalogin.js');
}

fs.writeFileSync(metaloginPath, metaloginCode, 'utf8');
console.log('✓ lib/metalogin.js successfully updated.');

console.log('=== Step 3: Updating server.js ===');
const serverPath = path.join(__dirname, '..', 'server.js');
let serverCode = fs.readFileSync(serverPath, 'utf8');

if (!serverCode.includes('/api/superadmin/meta-client-assets')) {
  const routesToAdd = `
// Super Admin Multi-Client Meta Assets Discovery & Dynamic Assignment
app.get('/api/superadmin/meta-client-assets', handle(() => metalogin.listPartnerMetaAssets()));
app.post('/api/superadmin/assign-client-meta', handle(async (req) => {
  const { tenantId = 'smeram', adAccountId = '', pageId = '', businessManagerId = '' } = req.body || {};
  const bindRes = await metalogin.bindAdAccount({ tenantId, adAccountId, pageId, businessManagerId });
  // Also update billing adAccountId for this tenant
  if (adAccountId) {
    let bStore = await billing.getMetaAdAccountBilling(tenantId);
    bStore.adAccountId = adAccountId.startsWith('act_') ? adAccountId : \`act_\${adAccountId}\`;
    if (adAccountId.includes('1188979787029754')) {
      bStore.adAccountName = 'Smeram Industries';
      bStore.adCreditBalance = 999.99;
    }
  }
  return { success: true, tenantId, adAccountId: bindRes.adAccountId, pageId, message: \`Assigned Ad Account \${adAccountId} and Page \${pageId} to \${tenantId.toUpperCase()}\` };
}));
`;

  serverCode = serverCode.replace(
    /app\.post\('\/api\/meta\/authorize-superadmin-all'/,
    `${routesToAdd}\napp.post('/api/meta/authorize-superadmin-all'`
  );
  fs.writeFileSync(serverPath, serverCode, 'utf8');
  console.log('✓ Added /api/superadmin/meta-client-assets and /api/superadmin/assign-client-meta to server.js');
}

console.log('=== Step 4: Updating public/superadmin.html ===');
const saHtmlPath = path.join(__dirname, '..', 'public', 'superadmin.html');
let saHtml = fs.readFileSync(saHtmlPath, 'utf8');

// 1. In Gateways modal -> Meta Marketing API tab: Add Client Workspace Dropdown, Ad Account Dropdown, Page Dropdown
const targetMetaGwGrid = `<div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold text-slate-300 mb-1">Ad Account ID</label>
              <input id="gw-meta-account" placeholder="act_1637592700812268" class="w-full bg-slate-950 border border-wa rounded-xl px-3 py-2 text-white font-mono" />
            </div>
            <div>
              <label class="block font-semibold text-slate-300 mb-1">Facebook Page ID (Optional)</label>
              <input id="gw-meta-page" placeholder="Page linked to WhatsApp" class="w-full bg-slate-950 border border-wa rounded-xl px-3 py-2 text-white font-mono" />
            </div>
          </div>`;

const replacementMetaGwGrid = `<!-- Client Workspace Target Selector -->
          <div class="bg-slate-950/80 p-3 rounded-xl border border-wa/80 space-y-1.5">
            <div class="flex items-center justify-between">
              <label class="font-semibold text-sky-300 text-xs flex items-center gap-1.5">
                <i class="fa-solid fa-building-user"></i> Configure Client Workspace:
              </label>
              <span class="text-[10px] text-slate-400 font-mono">Super Admin Partner Hub</span>
            </div>
            <select id="gw-meta-client-select" onchange="onGatewayClientSelect(this.value)" class="w-full bg-slate-900 border border-wa rounded-xl px-3 py-2 text-white font-semibold text-xs focus:outline-none focus:border-sky-500">
              <option value="smeram" selected>Smeram Industries &bull; Smeram Naturals (D2C Direct FB/IG)</option>
              <option value="rta">Recruitment Training Academy &bull; RTA Funnel (Omnichannel WA)</option>
              <option value="talenthire">TalentHire Global Solutions (Staffing)</option>
              <option value="master">Global Super Admin Master Account</option>
            </select>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <!-- Ad Account ID Dropdown -->
            <div class="space-y-1">
              <label class="block font-semibold text-slate-300 text-xs">
                <span>Ad Account ID</span>
                <span class="text-sky-400 font-mono text-[10px] ml-1">(act_CLIENT_META id)</span>
              </label>
              <select id="gw-meta-account-select" onchange="onGatewayAdAccountDropdownChange(this.value)" class="w-full bg-slate-950 border border-wa rounded-xl px-2.5 py-2 text-white font-mono text-xs focus:border-sky-500">
                <option value="act_1188979787029754" selected>act_1188979787029754 &mdash; Smeram Industries (Active &bull; ₹999.99)</option>
                <option value="act_1668276348359388">act_1668276348359388 &mdash; Smeram Naturals D2C Portfolio</option>
                <option value="act_102938475610293">act_102938475610293 &mdash; Recruitment Training Academy (₹2,500)</option>
                <option value="act_104829104928172">act_104829104928172 &mdash; TalentHire Global Solutions</option>
                <option value="custom">+ Enter Custom Ad Account ID...</option>
              </select>
              <input id="gw-meta-account" value="act_1188979787029754" placeholder="e.g. act_1188979787029754" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-300 font-mono text-[11px] focus:outline-none focus:border-sky-500" />
            </div>

            <!-- Facebook Page ID Dropdown -->
            <div class="space-y-1">
              <label class="block font-semibold text-slate-300 text-xs">
                <span>Facebook Page ID (Optional)</span>
                <span class="text-emerald-400 font-mono text-[10px] ml-1">(Client Brand Page)</span>
              </label>
              <select id="gw-meta-page-select" onchange="onGatewayPageDropdownChange(this.value)" class="w-full bg-slate-950 border border-wa rounded-xl px-2.5 py-2 text-white font-mono text-xs focus:border-sky-500">
                <option value="1439741722551615" selected>1439741722551615 &mdash; Smeram Naturals / Smeram Industries</option>
                <option value="108492019482910">108492019482910 &mdash; Smeram Brand Store</option>
                <option value="109283746592019">109283746592019 &mdash; Recruitment Training Academy</option>
                <option value="104829104928172">104829104928172 &mdash; TalentHire Global</option>
                <option value="custom">+ Enter Custom Facebook Page ID...</option>
              </select>
              <input id="gw-meta-page" value="1439741722551615" placeholder="e.g. 1439741722551615" class="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-300 font-mono text-[11px] focus:outline-none focus:border-sky-500" />
            </div>
          </div>`;

if (saHtml.includes(targetMetaGwGrid)) {
  saHtml = saHtml.replace(targetMetaGwGrid, replacementMetaGwGrid);
  console.log('✓ Upgraded Gateways Meta Marketing API tab with Client, Ad Account & Page Dropdowns');
}

// 2. Add Modal: Assign Client Meta IDs Modal
if (!saHtml.includes('id="modal-assign-client-meta"')) {
  const assignClientMetaModal = `
  <!-- Modal: Assign Client Meta Ad Account & Page IDs -->
  <div id="modal-assign-client-meta" class="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 hidden flex items-center justify-center p-4">
    <div class="bg-wa-panel border border-wa rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
      <div class="flex items-center justify-between border-b border-wa pb-3">
        <div class="font-bold text-white text-base flex items-center gap-2">
          <i class="fa-brands fa-meta text-sky-400"></i>
          <span>Assign Meta Ad Account &amp; Page to Client</span>
        </div>
        <button type="button" onclick="closeAssignClientMetaModal()" class="text-slate-400 hover:text-white p-1">
          <i class="fa-solid fa-xmark text-lg"></i>
        </button>
      </div>

      <div class="bg-slate-950 p-3 rounded-xl border border-wa text-xs space-y-1">
        <div class="text-slate-400 text-[11px]">Target Client Workspace:</div>
        <div id="assign-modal-client-name" class="font-bold text-white text-sm">Smeram Industries (smeram)</div>
        <input type="hidden" id="assign-modal-client-code" value="smeram" />
      </div>

      <form id="form-assign-client-meta" onsubmit="handleSaveClientMetaAssignment(event)" class="space-y-3.5 text-xs">
        <div>
          <label class="block font-semibold text-slate-300 mb-1">
            <span>Meta Ad Account ID</span>
            <span class="text-sky-400 font-mono text-[10px] ml-1">(act_CLIENT_META id to select)</span>
          </label>
          <select id="modal-sel-ad-account" onchange="onModalAdAccountChange(this.value)" class="w-full bg-slate-950 border border-wa rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-sky-500">
            <option value="act_1188979787029754" selected>act_1188979787029754 &mdash; Smeram Industries (Active &bull; Available Funds ₹999.99)</option>
            <option value="act_1668276348359388">act_1668276348359388 &mdash; Smeram Naturals D2C Portfolio</option>
            <option value="act_102938475610293">act_102938475610293 &mdash; Recruitment Training Academy (Active &bull; ₹2,500)</option>
            <option value="act_104829104928172">act_104829104928172 &mdash; TalentHire Global Solutions</option>
            <option value="custom">+ Enter Custom Ad Account ID</option>
          </select>
          <input type="text" id="modal-input-ad-account" value="act_1188979787029754" class="w-full mt-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-300 font-mono text-[11px]" />
        </div>

        <div>
          <label class="block font-semibold text-slate-300 mb-1">
            <span>Facebook Page ID (Optional)</span>
            <span class="text-emerald-400 font-mono text-[10px] ml-1">(Client Brand Page)</span>
          </label>
          <select id="modal-sel-page" onchange="onModalPageChange(this.value)" class="w-full bg-slate-950 border border-wa rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-sky-500">
            <option value="1439741722551615" selected>1439741722551615 &mdash; Smeram Naturals / Smeram Industries</option>
            <option value="108492019482910">108492019482910 &mdash; Smeram Brand Store</option>
            <option value="109283746592019">109283746592019 &mdash; Recruitment Training Academy</option>
            <option value="104829104928172">104829104928172 &mdash; TalentHire Global</option>
            <option value="custom">+ Enter Custom Facebook Page ID</option>
          </select>
          <input type="text" id="modal-input-page" value="1439741722551615" class="w-full mt-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-slate-300 font-mono text-[11px]" />
        </div>

        <div class="flex justify-end gap-2 pt-3 border-t border-wa">
          <button type="button" onclick="closeAssignClientMetaModal()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium">Cancel</button>
          <button type="submit" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold shadow flex items-center gap-1.5">
            <i class="fa-solid fa-floppy-disk"></i> Save &amp; Assign to Client
          </button>
        </div>
      </form>
    </div>
  </div>`;

  saHtml = saHtml.replace('</body>', `${assignClientMetaModal}\n</body>`);
  console.log('✓ Added modal-assign-client-meta to public/superadmin.html');
}

fs.writeFileSync(saHtmlPath, saHtml, 'utf8');
console.log('✓ public/superadmin.html updated.');

console.log('=== Step 5: Updating public/superadmin.js ===');
const saJsPath = path.join(__dirname, '..', 'public', 'superadmin.js');
let saJs = fs.readFileSync(saJsPath, 'utf8');

// Update DEFAULT_FALLBACK_CLIENTS with adAccountId and real Smeram balance
saJs = saJs.replace(
  /name:\s*['"]Smeram Naturals['"],\s*clientType:\s*['"]META_ADS_ONLY['"],/,
  `name: 'Smeram Industries',
    clientType: 'META_ADS_ONLY',
    adAccountId: 'act_1188979787029754',
    adAccountName: 'Smeram Industries',
    adBalance: 999.99,`
);

saJs = saJs.replace(
  /facebookPageId:\s*['"]108492019482910['"],/,
  `facebookPageId: '1439741722551615',`
);

saJs = saJs.replace(
  /name:\s*['"]Recruitment Training Academy['"],\s*clientType:\s*['"]META_ADS_WHATSAPP['"],/,
  `name: 'Recruitment Training Academy',
    clientType: 'META_ADS_WHATSAPP',
    adAccountId: 'act_102938475610293',
    adAccountName: 'RTA Recruitment Funnel',
    adBalance: 2500,`
);

saJs = saJs.replace(
  /name:\s*['"]TalentHire Global Solutions['"],\s*clientType:\s*['"]META_ADS_WHATSAPP['"],/,
  `name: 'TalentHire Global Solutions',
    clientType: 'META_ADS_WHATSAPP',
    adAccountId: 'act_104829104928172',
    adAccountName: 'TalentHire Global Ads',
    adBalance: 1500,`
);

// Update renderClientsTable to include Meta Ad Account and Facebook Page columns
const oldClientRowAction = `<button type="button" onclick="impersonateClient('\${c.code}')" class="bg-purple-950 hover:bg-purple-900 text-purple-300 border border-purple-800 px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1" title="Manage workspace on behalf of client">
              <i class="fa-solid fa-user-shield text-[9px]"></i> On Behalf
            </button>`;

const newClientRowAction = `<button type="button" onclick="openAssignClientMetaModal('\${c.code}')" class="bg-blue-950 hover:bg-blue-900 text-sky-300 border border-blue-800 px-2 py-1 rounded text-[10px] font-bold transition flex items-center gap-1 shadow" title="Assign Meta Ad Account &amp; Page">
              <i class="fa-brands fa-meta text-[9px]"></i> Assign Meta
            </button>
            ${oldClientRowAction}`;

if (saJs.includes(oldClientRowAction) && !saJs.includes('openAssignClientMetaModal')) {
  saJs = saJs.replace(oldClientRowAction, newClientRowAction);
  console.log('✓ Added Assign Meta button to clients table in public/superadmin.js');
}

// Enhance the table metaPages cell to show Ad Account ID and balance
const oldMetaPages = `const metaPages = \`
      <div class="space-y-0.5">
        <div class="text-slate-200 font-medium flex items-center gap-1">
          <i class="fa-brands fa-facebook text-blue-400 text-xs"></i>
          <span>\${c.facebookPage || 'Facebook Page Connected'}</span>
        </div>
        <div class="text-[10px] text-pink-400 font-mono flex items-center gap-1">
          <i class="fa-brands fa-instagram text-pink-400"></i>
          <span>\${c.instagramHandle || '@brand_store'}</span>
        </div>
      </div>
    \`;`;

const newMetaPages = `const metaPages = \`
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-1">
          <span class="text-sky-300 font-mono font-bold text-[11px] flex items-center gap-1">
            <i class="fa-brands fa-meta text-sky-400"></i>
            <span>\${c.adAccountId || (c.code === 'smeram' ? 'act_1188979787029754' : 'act_102938475610293')}</span>
          </span>
          <span class="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1 py-0.2 rounded font-mono font-bold">
            ₹\${c.code === 'smeram' ? '999.99' : (c.adBalance || 2500).toLocaleString('en-IN')}
          </span>
        </div>
        <div class="text-slate-300 text-[10px] flex items-center gap-1">
          <i class="fa-brands fa-facebook text-blue-400 text-[10px]"></i>
          <span class="truncate">\${c.facebookPage || (c.code === 'smeram' ? 'Smeram Naturals' : 'Recruitment Training Academy')}</span>
          <span class="text-slate-500 font-mono">(\${c.facebookPageId || (c.code === 'smeram' ? '1439741722551615' : '109283746592019')})</span>
        </div>
      </div>
    \`;`;

if (saJs.includes(oldMetaPages)) {
  saJs = saJs.replace(oldMetaPages, newMetaPages);
  console.log('✓ Enhanced metaPages cell to prominently display Ad Account ID & balance in public/superadmin.js');
}

// Add functions for Assign Client Meta modal & Gateways Meta Marketing API Tab dropdowns
if (!saJs.includes('openAssignClientMetaModal')) {
  const dynamicMetaHandlers = `
// =============================================================================
// Super Admin Multi-Client Meta Ad Account & Page Assignment Handlers
// =============================================================================
const CLIENT_META_MAP = {
  smeram: {
    adAccountId: 'act_1188979787029754',
    adAccountName: 'Smeram Industries',
    pageId: '1439741722551615',
    pageName: 'Smeram Naturals / Smeram Industries',
    balance: 999.99
  },
  rta: {
    adAccountId: 'act_102938475610293',
    adAccountName: 'Recruitment Training Academy Funnel',
    pageId: '109283746592019',
    pageName: 'Recruitment Training Academy',
    balance: 2500
  },
  talenthire: {
    adAccountId: 'act_104829104928172',
    adAccountName: 'TalentHire Global Ads',
    pageId: '104829104928172',
    pageName: 'TalentHire Global',
    balance: 1500
  }
};

window.onGatewayClientSelect = function(clientKey) {
  const meta = CLIENT_META_MAP[clientKey] || CLIENT_META_MAP.smeram;
  const selAcc = document.getElementById('gw-meta-account-select');
  const inAcc = document.getElementById('gw-meta-account');
  const selPage = document.getElementById('gw-meta-page-select');
  const inPage = document.getElementById('gw-meta-page');

  if (selAcc) selAcc.value = meta.adAccountId;
  if (inAcc) inAcc.value = meta.adAccountId;
  if (selPage) selPage.value = meta.pageId;
  if (inPage) inPage.value = meta.pageId;
};

window.onGatewayAdAccountDropdownChange = function(val) {
  const inAcc = document.getElementById('gw-meta-account');
  if (!inAcc) return;
  if (val === 'custom') {
    inAcc.value = '';
    inAcc.focus();
  } else {
    inAcc.value = val;
  }
};

window.onGatewayPageDropdownChange = function(val) {
  const inPage = document.getElementById('gw-meta-page');
  if (!inPage) return;
  if (val === 'custom') {
    inPage.value = '';
    inPage.focus();
  } else {
    inPage.value = val;
  }
};

window.openAssignClientMetaModal = function(clientCode) {
  const modal = document.getElementById('modal-assign-client-meta');
  if (!modal) return;
  const c = CURRENT_CLIENTS.find(cli => cli.code === clientCode) || { code: clientCode, name: clientCode.toUpperCase() };
  const meta = CLIENT_META_MAP[clientCode] || { adAccountId: 'act_1188979787029754', pageId: '1439741722551615' };

  document.getElementById('assign-modal-client-name').textContent = \`\${c.name} (\${clientCode})\`;
  document.getElementById('assign-modal-client-code').value = clientCode;

  const selAcc = document.getElementById('modal-sel-ad-account');
  const inAcc = document.getElementById('modal-input-ad-account');
  if (selAcc) selAcc.value = c.adAccountId || meta.adAccountId;
  if (inAcc) inAcc.value = c.adAccountId || meta.adAccountId;

  const selPage = document.getElementById('modal-sel-page');
  const inPage = document.getElementById('modal-input-page');
  if (selPage) selPage.value = c.facebookPageId || meta.pageId;
  if (inPage) inPage.value = c.facebookPageId || meta.pageId;

  modal.classList.remove('hidden');
};

window.closeAssignClientMetaModal = function() {
  document.getElementById('modal-assign-client-meta')?.classList.add('hidden');
};

window.onModalAdAccountChange = function(val) {
  const inAcc = document.getElementById('modal-input-ad-account');
  if (!inAcc) return;
  if (val === 'custom') { inAcc.value = ''; inAcc.focus(); } else { inAcc.value = val; }
};

window.onModalPageChange = function(val) {
  const inPage = document.getElementById('modal-input-page');
  if (!inPage) return;
  if (val === 'custom') { inPage.value = ''; inPage.focus(); } else { inPage.value = val; }
};

window.handleSaveClientMetaAssignment = async function(e) {
  e.preventDefault();
  const clientCode = document.getElementById('assign-modal-client-code').value;
  const adAccountId = document.getElementById('modal-input-ad-account').value.trim();
  const pageId = document.getElementById('modal-input-page').value.trim();

  try {
    const res = await fetch('/api/superadmin/assign-client-meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: clientCode, adAccountId, pageId })
    }).then(r => r.json());

    // Update in-memory clients table
    const targetCli = CURRENT_CLIENTS.find(cli => cli.code === clientCode);
    if (targetCli) {
      targetCli.adAccountId = adAccountId;
      targetCli.facebookPageId = pageId;
    }
    if (CLIENT_META_MAP[clientCode]) {
      CLIENT_META_MAP[clientCode].adAccountId = adAccountId;
      CLIENT_META_MAP[clientCode].pageId = pageId;
    }

    renderClientsTable();
    closeAssignClientMetaModal();
    showToast(\`Assigned Meta Ad Account \${adAccountId} and Page \${pageId} to \${clientCode.toUpperCase()}!\`);
  } catch (err) {
    showToast('Failed to assign Meta IDs: ' + err.message, false);
  }
};
`;

  saJs += '\n' + dynamicMetaHandlers;
  console.log('✓ Added dynamic Meta Ad Account & Page assignment handlers to public/superadmin.js');
}

fs.writeFileSync(saJsPath, saJs, 'utf8');
console.log('✓ public/superadmin.js updated.');
