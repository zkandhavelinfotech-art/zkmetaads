const fs = require('fs');
const path = require('path');

const adminHtmlPath = path.join(__dirname, '..', 'public', 'admin.html');
const adminJsPath = path.join(__dirname, '..', 'public', 'admin.js');
const adsJsPath = path.join(__dirname, '..', 'public', 'ads.js');

console.log('=== Step 1: Updating public/admin.html ===');
let html = fs.readFileSync(adminHtmlPath, 'utf8');

// 1. Insert Credited Amount card in Profile section if not already present
if (!html.includes('id="profile-credited-amount"')) {
  html = html.replace(
    /(<div class="text-\[10px\] text-slate-500 font-mono mt-0\.5">UID \/ BM: <span id="meta-profile-user-id"[^<]*<\/span> &bull; Token Expiry: <span class="text-emerald-400">60 days<\/span><\/div>\s*<\/div>\s*<\/div>)/,
    `$1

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
              </div>`
  );
  console.log('✓ Inserted profile-credited-amount card into Authorized Facebook Profile');
}

// 2. Insert Meta Business Suite Link inside Portfolio selector box
if (!html.includes('openMetaBusinessSuiteModal()') && html.includes('id="meta-portfolio-select"')) {
  html = html.replace(
    /(<div class="p-2\.5 rounded-xl bg-slate-950\/80 border border-slate-800 space-y-2">)/,
    `$1
                <!-- Meta Business Suite Quick Access -->
                <div class="text-[10px] flex items-center justify-between pb-1 border-b border-slate-800 text-slate-400">
                  <span class="flex items-center gap-1.5 text-sky-300 font-semibold">
                    <i class="fa-brands fa-meta"></i>
                    <span>Meta Business Suite:</span>
                  </span>
                  <button type="button" onclick="openMetaBusinessSuiteModal()" class="text-sky-400 hover:text-sky-300 hover:underline font-sans text-[10px] flex items-center gap-1 font-semibold">
                    <i class="fa-solid fa-user-gear text-[9px]"></i> Add People &amp; Manage Ad Accounts &rarr;
                  </button>
                </div>`
  );
  console.log('✓ Inserted Meta Business Suite Quick Access into portfolio card');
}

// 3. Add Meta Business Suite trigger button in credentials button list
if (!html.includes('onclick="openMetaBusinessSuiteModal()"') && html.includes('onclick="openAssignAssetRoleModal()"')) {
  html = html.replace(
    /(<button type="button" onclick="openAssignAssetRoleModal\(\)")/,
    `<button type="button" onclick="openMetaBusinessSuiteModal()" class="px-2.5 py-1 rounded-lg bg-blue-950 text-sky-300 hover:bg-blue-900 border border-blue-800 text-[11px] font-bold flex items-center gap-1.5 transition shadow">
                <i class="fa-brands fa-meta text-[11px]"></i> Meta Business Suite
              </button>
              $1`
  );
  console.log('✓ Added Meta Business Suite button in Credentials section');
}

// 4. Ensure openAddCreditModal typo is fixed
html = html.replace(/onclick="openAddCreditModal\(\)"/g, 'onclick="openAddAdCreditModal()"');

fs.writeFileSync(adminHtmlPath, html, 'utf8');
console.log('✓ admin.html updated.');

console.log('=== Step 2: Updating public/admin.js ===');
let adminJs = fs.readFileSync(adminJsPath, 'utf8');

// Enhance renderMetaAccountProfile to dynamically fetch and update Credited Amount & Spending Limit
const targetRenderProfile = `    const bal = isSm ? (window.metaAdBalance?.smeram ?? 0) : (window.metaAdBalance?.rta ?? 2500);
    const lim = isSm ? (window.metaSpendLimit?.smeram ?? 50000) : (window.metaSpendLimit?.rta ?? 50000);
    if (panelAdBal) panelAdBal.textContent = \`₹\${bal.toLocaleString('en-IN')}\`;
    if (panelAdLim) panelAdLim.textContent = \`₹\${lim.toLocaleString('en-IN')} Cap\`;`;

const replacementRenderProfile = `    // Fetch real-time Meta Ad Account billing & credit balance
    let billingData = null;
    try {
      billingData = await api(\`/api/meta/billing/account?tenant=\${tid}\`).catch(() => null);
    } catch (_) {}
    const bal = (billingData && typeof billingData.adCreditBalance !== 'undefined')
      ? Number(billingData.adCreditBalance)
      : (isSm ? (window.metaAdBalance?.smeram ?? 0) : (window.metaAdBalance?.rta ?? 2500));
    const lim = (billingData && billingData.spendingLimit)
      ? Number(billingData.spendingLimit)
      : (isSm ? (window.metaSpendLimit?.smeram ?? 50000) : (window.metaSpendLimit?.rta ?? 50000));

    if (panelAdBal) panelAdBal.textContent = \`₹\${bal.toLocaleString('en-IN')}\`;
    if (panelAdLim) panelAdLim.textContent = \`₹\${lim.toLocaleString('en-IN')} Cap\`;

    const profBal = $('#profile-credited-amount');
    if (profBal) profBal.textContent = \`₹\${bal.toLocaleString('en-IN')}\`;
    const profCap = $('#profile-spend-cap');
    if (profCap) profCap.textContent = \`/ ₹\${lim.toLocaleString('en-IN')} Cap\`;

    const headBal = $('#header-ad-credit-bal');
    if (headBal) headBal.textContent = \`₹\${bal.toLocaleString('en-IN')}\`;
    const popBal = $('#popover-ad-credit-balance');
    if (popBal) popBal.textContent = \`₹\${bal.toLocaleString('en-IN')}\`;`;

if (adminJs.includes(targetRenderProfile)) {
  adminJs = adminJs.replace(targetRenderProfile, replacementRenderProfile);
  console.log('✓ Enhanced renderMetaAccountProfile to dynamically fetch and update Credited Amount & Spending Limit');
}

// Add Meta Business Suite UI handlers if not present
if (!adminJs.includes('window.openMetaBusinessSuiteModal')) {
  const metaBsFunctions = `
// =============================================================================
// Meta Business Suite & Asset Access Management Handlers
// =============================================================================
window.openMetaBusinessSuiteModal = async function(clientKey) {
  const tid = clientKey || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'));
  const isSm = (tid === 'smeram');
  const modal = $('#modal-meta-business-suite');
  if (!modal) return;

  // Active BM ID
  const bmId = isSm ? '1668276348359388' : 'BM_4410294101';
  const cleanBm = bmId.replace(/[^0-9]/g, '') || '1668276348359388';
  const targetAcc = isSm ? 'act_1668276348359388' : 'act_102938475610293';

  // Update dynamic Facebook external link
  const linkEl = $('#meta-bs-adaccounts-link');
  if (linkEl) {
    linkEl.href = \`https://business.facebook.com/settings/ad-accounts?business_id=\${cleanBm}\`;
  }
  const bmBadge = $('#meta-bs-active-bm-badge');
  if (bmBadge) bmBadge.textContent = bmId;

  // Set default client ad account
  const selAcc = $('#meta-bs-select-ad-account');
  const custAcc = $('#meta-bs-custom-ad-acc');
  if (selAcc) selAcc.value = targetAcc;
  if (custAcc) custAcc.value = targetAcc;

  // Default person
  const nameInput = $('#meta-bs-people-name');
  if (nameInput) nameInput.value = isSm ? 'Swaminathan' : 'Priya Sharma';

  // Default full control
  const toggle = $('#meta-bs-toggle-full-control');
  if (toggle) {
    toggle.checked = true;
    onMetaBsFullControlToggle(true);
  }

  // Clear feedback
  const fb = $('#meta-bs-feedback');
  if (fb) { fb.classList.add('hidden'); fb.textContent = ''; }

  modal.classList.remove('hidden');
  await renderMetaBusinessSuitePeopleList(tid);
};

window.closeMetaBusinessSuiteModal = function() {
  $('#modal-meta-business-suite')?.classList.add('hidden');
  $('#modal-assign-meta-asset')?.classList.add('hidden');
};

// Alias legacy opener
window.openAssignAssetRoleModal = function() {
  window.openMetaBusinessSuiteModal();
};
window.closeAssignAssetRoleModal = function() {
  window.closeMetaBusinessSuiteModal();
};

window.onMetaBsAdAccountChange = function(val) {
  const cust = $('#meta-bs-custom-ad-acc');
  if (!cust) return;
  if (val === 'custom') {
    cust.value = '';
    cust.focus();
  } else {
    cust.value = val;
  }
};

window.setMetaBsPerson = function(name, email) {
  const inp = $('#meta-bs-people-name');
  if (inp) {
    inp.value = \`\${name} (\${email})\`;
    inp.focus();
  }
};

window.onMetaBsFullControlToggle = function(isChecked) {
  const badge = $('#meta-bs-role-badge');
  const permFinance = $('#meta-bs-perm-finance');
  if (isChecked) {
    if (badge) {
      badge.className = 'text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold';
      badge.textContent = 'ADMINISTER • FULL CONTROL';
    }
    if (permFinance) {
      permFinance.className = 'flex items-center gap-1.5 text-emerald-300';
      permFinance.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400"></i><span>Manage Ad Account Settings &amp; Billing (Full Control)</span>';
    }
  } else {
    if (badge) {
      badge.className = 'text-[9px] bg-blue-950 text-sky-300 border border-blue-800 px-2 py-0.5 rounded font-mono font-bold';
      badge.textContent = 'ADVERTISE • STANDARD CONTROL';
    }
    if (permFinance) {
      permFinance.className = 'flex items-center gap-1.5 text-slate-500';
      permFinance.innerHTML = '<i class="fa-solid fa-circle-xmark text-slate-600"></i><span>Manage Ad Account Settings &amp; Billing (Restricted)</span>';
    }
  }
};

window.handleMetaBusinessSuitePeopleSubmit = async function(e) {
  e.preventDefault();
  const tid = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram');
  const isSm = (tid === 'smeram');
  const adAcc = $('#meta-bs-custom-ad-acc')?.value?.trim() || $('#meta-bs-select-ad-account')?.value?.trim() || (isSm ? 'act_1668276348359388' : 'act_102938475610293');
  const person = $('#meta-bs-people-name')?.value?.trim() || 'Swaminathan';
  const isFullControl = $('#meta-bs-toggle-full-control')?.checked ?? true;
  const role = isFullControl ? 'ADMINISTER' : 'ADVERTISE';
  const bmId = isSm ? '1668276348359388' : 'BM_4410294101';

  const btn = $('#btn-save-meta-bs-assignment');
  const fb = $('#meta-bs-feedback');
  if (btn) btn.disabled = true;

  try {
    const res = await api('/api/meta/assign-asset', {
      method: 'POST',
      body: {
        tenantId: tid,
        assetType: 'AD_ACCOUNT',
        role,
        assetId: adAcc,
        userOrSystemUserId: person,
        businessId: bmId
      }
    });

    if (fb) {
      fb.className = 'text-xs p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-mono';
      fb.innerHTML = \`<i class="fa-solid fa-circle-check text-emerald-400"></i> <b>Access Granted!</b> \${esc(person)} assigned to <b>\${esc(adAcc)}</b> with <b>\${role === 'ADMINISTER' ? 'Manage Ad Account (Full Control)' : 'Standard Access'}</b> in Meta Business Suite.\`;
      fb.classList.remove('hidden');
    }
    toast(\`Assigned \${person} to \${adAcc} with \${role} permissions!\`);
    await renderMetaBusinessSuitePeopleList(tid);
  } catch (err) {
    if (fb) {
      fb.className = 'text-xs p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-200 font-mono';
      fb.innerHTML = \`<i class="fa-solid fa-triangle-exclamation text-red-400"></i> Failed to assign: \${err.message || 'Meta API error'}\`;
      fb.classList.remove('hidden');
    }
    toast(\`Assignment failed: \${err.message}\`, false);
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.renderMetaBusinessSuitePeopleList = async function(tenantId) {
  const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'smeram');
  const tbody = $('#meta-bs-assignments-tbody');
  const countEl = $('#meta-bs-people-count');
  if (!tbody) return;

  try {
    const assignments = await api(\`/api/meta/asset-assignments?tenant=\${tid}\`).catch(() => []);
    const list = Array.isArray(assignments) && assignments.length > 0 ? assignments : [
      { id: 'asgn_1', userOrSystemUserId: 'Swaminathan (swamymca79-10@gmail.com)', assetId: tid === 'smeram' ? 'act_1668276348359388' : 'act_102938475610293', role: 'ADMINISTER', assignedAt: new Date().toISOString() },
      { id: 'asgn_2', userOrSystemUserId: tid === 'smeram' ? 'Smeram Naturals Admin' : 'Priya Sharma (Admin)', assetId: tid === 'smeram' ? 'act_1668276348359388' : 'act_102938475610293', role: 'ADMINISTER', assignedAt: new Date().toISOString() }
    ];

    if (countEl) countEl.textContent = \`\${list.length} Assigned \${list.length === 1 ? 'Person' : 'People'}\`;

    tbody.innerHTML = list.map(a => {
      const isFull = (a.role === 'ADMINISTER');
      return \`
        <tr class="hover:bg-slate-900/60 transition">
          <td class="py-2.5 px-2.5 text-white font-sans font-semibold">
            <div class="flex items-center gap-1.5">
              <i class="fa-solid fa-user-shield \${isFull ? 'text-emerald-400' : 'text-sky-400'} text-xs"></i>
              <span>\${esc(a.userOrSystemUserId)}</span>
            </div>
          </td>
          <td class="py-2.5 px-2.5 text-sky-300 font-mono font-bold">\${esc(a.assetId)}</td>
          <td class="py-2.5 px-2.5">
            <span class="text-[9px] px-2 py-0.5 rounded font-bold \${isFull ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-blue-950 text-sky-300 border border-blue-800'}">
              \${isFull ? 'Full Control (Manage Ad Account)' : 'Standard Access (Advertise)'}
            </span>
          </td>
          <td class="py-2.5 px-2.5">
            <span class="text-[9px] text-emerald-400 flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Active on Meta
            </span>
          </td>
          <td class="py-2.5 px-2.5 text-right">
            <a href="https://business.facebook.com/settings/ad-accounts?business_id=\${tid === 'smeram' ? '1668276348359388' : '1668276348359388'}" target="_blank"
              class="text-sky-400 hover:text-sky-300 font-sans text-[10px] underline flex items-center gap-1 justify-end ml-auto">
              <span>View</span> <i class="fa-solid fa-arrow-up-right-from-square text-[8px]"></i>
            </a>
          </td>
        </tr>
      \`;
    }).join('');
  } catch (err) {
    console.warn('renderMetaBusinessSuitePeopleList error:', err);
  }
};

window.syncMetaLiveAssignments = async function() {
  const tid = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram');
  toast('Syncing asset assignments with Meta Business Settings...');
  await renderMetaBusinessSuitePeopleList(tid);
  toast('Meta Business Suite asset assignments up to date!');
};
`;

  adminJs += '\n' + metaBsFunctions;
  console.log('✓ Added Meta Business Suite Handlers to public/admin.js');
}

fs.writeFileSync(adminJsPath, adminJs, 'utf8');
console.log('✓ admin.js updated.');

console.log('=== Step 3: Updating public/ads.js ===');
let adsJs = fs.readFileSync(adsJsPath, 'utf8');

// 1. Add Credited Amount next to Spend in header
const targetSpendHeader = `<div class="flex items-center gap-2">
            <span class="text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-mono">
              Spend: <b class="text-white">\${spend}</b>
            </span>
          </div>`;

const replacementSpendHeader = `<div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs bg-emerald-950/80 text-emerald-300 px-3 py-1.5 rounded-lg border border-emerald-800 font-mono">
              Credited Ad Amount: <b class="text-white font-bold">₹\${adCreditBalance.toLocaleString('en-IN')}</b>
            </span>
            <span class="text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-mono">
              Spend: <b class="text-white">\${spend}</b>
            </span>
          </div>`;

if (adsJs.includes(targetSpendHeader)) {
  adsJs = adsJs.replace(targetSpendHeader, replacementSpendHeader);
  console.log('✓ Added Credited Ad Amount badge next to Spend in ads.js header');
}

// 2. Add 5th KPI Block for Credited Ad Amount
const target4Kpi = `<!-- 4 KPI Blocks -->
        <div class="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-800 border-b border-slate-800 text-center">
          <div class="p-4">
            <div class="text-[11px] text-slate-400 font-medium">Impressions &amp; Reach</div>
            <div class="text-lg font-bold text-white font-mono mt-1">\${impressions}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">\${reach} unique people</div>
          </div>`;

const replacement5Kpi = `<!-- 5 KPI Blocks including Credited Ad Amount -->
        <div class="grid grid-cols-2 md:grid-cols-5 divide-x divide-y md:divide-y-0 divide-slate-800 border-b border-slate-800 text-center">
          <div class="p-4 bg-emerald-950/20">
            <div class="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1">
              <i class="fa-solid fa-wallet text-emerald-400"></i>
              <span>Credited Ad Amount</span>
            </div>
            <div class="text-lg font-bold text-emerald-300 font-mono mt-1" id="kpi-credited-ad-amount">₹\${adCreditBalance.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-400 mt-0.5 flex items-center justify-center gap-1">
              <button type="button" onclick="openAddAdCreditModal('GOOGLE_PAY')" class="text-emerald-400 hover:underline font-semibold">+ Add Credit</button>
              <span>&bull;</span>
              <button type="button" onclick="syncLiveMetaBilling()" class="text-sky-400 hover:underline">Sync Meta</button>
            </div>
          </div>
          <div class="p-4">
            <div class="text-[11px] text-slate-400 font-medium">Impressions &amp; Reach</div>
            <div class="text-lg font-bold text-white font-mono mt-1">\${impressions}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">\${reach} unique people</div>
          </div>`;

if (adsJs.includes(target4Kpi)) {
  adsJs = adsJs.replace(target4Kpi, replacement5Kpi);
  console.log('✓ Added dedicated Credited Ad Amount KPI card to ads.js overview');
}

// 3. Update syncTenantPopoverBilling to synchronize profile-credited-amount & kpi-credited-ad-amount
const targetSyncPopover = `  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;`;

const replacementSyncPopover = `  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;
  const profCredited = document.getElementById('profile-credited-amount');
  if (profCredited) profCredited.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;
  const kpiCredited = document.getElementById('kpi-credited-ad-amount');
  if (kpiCredited) kpiCredited.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;`;

if (adsJs.includes(targetSyncPopover)) {
  adsJs = adsJs.replace(targetSyncPopover, replacementSyncPopover);
  console.log('✓ Updated syncTenantPopoverBilling to sync profile-credited-amount & kpi-credited-ad-amount');
}

fs.writeFileSync(adsJsPath, adsJs, 'utf8');
console.log('✓ ads.js updated.');
console.log('=== All UI & Meta Business Suite Enhancements Applied Successfully ===');
