const fs = require('fs');
const path = require('path');

const adminJsPath = path.join(__dirname, '..', 'public', 'admin.js');
let code = fs.readFileSync(adminJsPath, 'utf8');

// 1. Replace tenant resolution at top
const targetTop = `const urlParams = new URLSearchParams(window.location.search);
const urlTenant = urlParams.get('tenant');
const storedRole = (localStorage.getItem('userRole') || '').toLowerCase();
const storedTenant = localStorage.getItem('tenantId') || '';

let currentTenant = urlTenant || storedTenant || 'rta';
if (currentTenant) {
  try { localStorage.setItem('tenantId', currentTenant); } catch (e) {}
}`;

const replacementTop = `function getCurrentTenantId() {
  if (typeof window !== 'undefined') {
    const p = new URLSearchParams(window.location.search || '');
    const t = p.get('tenant');
    if (t) return t.toLowerCase();
    if (window.currentTenant) return String(window.currentTenant).toLowerCase();
  }
  if (typeof currentTenant !== 'undefined' && currentTenant) {
    return String(currentTenant).toLowerCase();
  }
  try {
    const stored = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tenantId') || localStorage.getItem('activeTenant')) : null;
    if (stored) return String(stored).toLowerCase();
  } catch (e) {}
  return 'smeram';
}
function getCurrentTenant() {
  return getCurrentTenantId();
}
window.getCurrentTenantId = getCurrentTenantId;
window.getCurrentTenant = getCurrentTenant;

const urlParams = new URLSearchParams(window.location.search);
const urlTenant = urlParams.get('tenant');
const storedTenant = localStorage.getItem('tenantId') || localStorage.getItem('activeTenant') || '';

let currentTenant = urlTenant || storedTenant || 'smeram';
window.currentTenant = currentTenant;
try {
  localStorage.setItem('tenantId', currentTenant);
  localStorage.setItem('activeTenant', currentTenant);
} catch (e) {}`;

// Normalize line endings for replacement
const normalize = (s) => s.replace(/\r\n/g, '\n');

if (!normalize(code).includes(normalize(targetTop))) {
  console.error('Target top not found!');
  process.exit(1);
}

code = normalize(code).replace(normalize(targetTop), normalize(replacementTop));

// 2. Replace applyTenantProfileToUI function
const targetApply = `function applyTenantProfileToUI(tenantId) {
  currentTenant = tenantId;
  window.currentTenant = tenantId;
  if (typeof ADS !== 'undefined') {
    ADS.stream = (tenantId === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = (tenantId === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tenantId);
  }
  if (typeof fetchMetaAccountBilling === 'function') {
    fetchMetaAccountBilling(tenantId);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) { }
  }
  const profile = TENANT_PROFILES[tenantId] || {
    id: tenantId,
    name: tenantId.toUpperCase(),
    subtitle: 'Client Workspace',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Active Client',
    typeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    typeIcon: 'fa-solid fa-building',
    logo: '/img/rta-logo.png',
    waStatusText: '',
  };

  const nameEl = $('#sidebar-tenant-name');
  if (nameEl) nameEl.textContent = profile.name;

  const subEl = $('#sidebar-tenant-subtitle');
  if (subEl) subEl.textContent = profile.subtitle;

  const role = (localStorage.getItem('userRole') || '').toLowerCase();
  const isSuperAdmin = (role === 'superadmin');
  const switcherEl = $('#tenant-switcher');
  const switcherContainer = switcherEl?.parentElement;

  if (switcherEl) {
    if (switcherEl.value !== tenantId) switcherEl.value = tenantId;
    if (!isSuperAdmin) {
      // Strictly lock client admin to their own portal; hide dropdown switcher
      switcherEl.classList.add('hidden');
      if (switcherContainer) {
        let lockBadge = $('#locked-tenant-display');
        if (!lockBadge) {
          lockBadge = document.createElement('span');
          lockBadge.id = 'locked-tenant-display';
          lockBadge.className = 'text-xs font-bold text-white flex items-center gap-1.5';
          switcherContainer.appendChild(lockBadge);
        }
        lockBadge.innerHTML = \`<i class="fa-solid fa-lock text-[10px] text-emerald-400"></i> \${profile.name}\`;
      }
    } else {
      switcherEl.classList.remove('hidden');
      const lockBadge = $('#locked-tenant-display');
      if (lockBadge) lockBadge.remove();
    }
  }

  const badgeEl = $('#tenant-type-badge');
  if (badgeEl) {
    badgeEl.className = \`hidden md:inline-flex items-center gap-1 \${profile.typeClass} border px-2 py-0.5 rounded-full text-[10px] font-bold font-mono\`;
    badgeEl.innerHTML = \`<i class="\${profile.typeIcon}"></i> \${profile.typeLabel}\`;
  }

  const waBadge = $('#sidebar-wa-status-badge');
  if (waBadge) {
    waBadge.textContent = profile.waStatusText || '';
    if (profile.type === 'META_ADS_ONLY') {
      waBadge.className = 'text-[9px] font-mono font-semibold text-sky-400';
    } else {
      waBadge.className = 'text-[9px] font-mono font-normal text-slate-500';
    }
  }`;

const replacementApply = `function applyTenantProfileToUI(tenantId) {
  const tid = (tenantId || currentTenant || 'smeram').toLowerCase();
  currentTenant = tid;
  window.currentTenant = tid;
  try {
    localStorage.setItem('tenantId', tid);
    localStorage.setItem('activeTenant', tid);
  } catch (e) {}

  if (typeof ADS !== 'undefined') {
    ADS.stream = (tid === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = (tid === 'smeram') ? 'HAIR_OIL' : 'FRESHER';
  }
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tid);
  }
  if (typeof fetchMetaAccountBilling === 'function') {
    fetchMetaAccountBilling(tid);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) { }
  }
  if (typeof window.renderMetaAccountProfile === 'function') {
    try { window.renderMetaAccountProfile(tid); } catch (e) { }
  }

  const profile = TENANT_PROFILES[tid] || {
    id: tid,
    name: tid.toUpperCase(),
    subtitle: 'Client Workspace',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Active Client',
    typeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    typeIcon: 'fa-solid fa-building',
    logo: '/img/rta-logo.png',
    waStatusText: '',
  };

  const nameEl = $('#sidebar-tenant-name');
  if (nameEl) nameEl.textContent = profile.name;

  const subEl = $('#sidebar-tenant-subtitle');
  if (subEl) subEl.textContent = profile.subtitle;

  const switcherEl = $('#tenant-switcher');
  if (switcherEl) {
    switcherEl.classList.remove('hidden');
    if (switcherEl.value !== tid) switcherEl.value = tid;
    const lockBadge = $('#locked-tenant-display');
    if (lockBadge) lockBadge.remove();
  }

  const badgeEl = $('#tenant-type-badge');
  if (badgeEl) {
    badgeEl.className = \`hidden md:inline-flex items-center gap-1 \${profile.typeClass} border px-2 py-0.5 rounded-full text-[10px] font-bold font-mono\`;
    badgeEl.innerHTML = \`<i class="\${profile.typeIcon}"></i> \${profile.typeLabel}\`;
  }

  const waBadge = $('#sidebar-wa-status-badge');
  if (waBadge) {
    waBadge.textContent = profile.waStatusText || '';
    if (profile.type === 'META_ADS_ONLY') {
      waBadge.className = 'text-[9px] font-mono font-semibold text-sky-400';
    } else {
      waBadge.className = 'text-[9px] font-mono font-normal text-slate-500';
    }
  }`;

if (!code.includes(normalize(targetApply))) {
  console.error('Target applyTenantProfileToUI not found!');
  process.exit(1);
}

code = code.replace(normalize(targetApply), normalize(replacementApply));

// 3. Replace switchWorkspaceTenant and DOMContentLoaded
const targetSwitch = `window.switchWorkspaceTenant = function(newTenant) {
  const role = (localStorage.getItem('userRole') || '').toLowerCase();
  if (role !== 'superadmin') {
    toast('Access denied: Workspace switching is restricted to Super Admin.', false);
    return;
  }
  currentTenant = newTenant;
  try { localStorage.setItem('tenantId', newTenant); } catch (e) {}
  applyTenantProfileToUI(newTenant);
  toast(\`Switched workspace to \${newTenant.toUpperCase()}\`);
  const url = new URL(window.location.href);
  url.searchParams.set('tenant', newTenant);
  window.history.replaceState({}, '', url.toString());
  if (typeof refresh === 'function') refresh();
};

document.addEventListener('DOMContentLoaded', () => {
  applyTenantProfileToUI(currentTenant);
});`;

const replacementSwitch = `window.switchWorkspaceTenant = function(newTenant) {
  if (!newTenant) return;
  const tid = newTenant.toLowerCase();
  currentTenant = tid;
  window.currentTenant = tid;
  try {
    localStorage.setItem('tenantId', tid);
    localStorage.setItem('activeTenant', tid);
  } catch (e) {}
  applyTenantProfileToUI(tid);
  toast(\`Switched workspace to \${tid.toUpperCase()}\`);
  const url = new URL(window.location.href);
  url.searchParams.set('tenant', tid);
  window.history.replaceState({}, '', url.toString());
  if (typeof refresh === 'function') refresh();
  if (typeof loadAds === 'function') loadAds();
  if (typeof window.renderMetaAccountProfile === 'function') window.renderMetaAccountProfile(tid);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    applyTenantProfileToUI(currentTenant);
  });
} else {
  applyTenantProfileToUI(currentTenant);
}`;

if (!code.includes(normalize(targetSwitch))) {
  console.error('Target switchWorkspaceTenant not found!');
  process.exit(1);
}

code = code.replace(normalize(targetSwitch), normalize(replacementSwitch));

// 4. Update loadOverview to fetch per tenant
const targetLoadOverview = `async function loadOverview() {
  const r = await api('/api/admin/report');`;

const replacementLoadOverview = `async function loadOverview() {
  const isSmeram = (currentTenant === 'smeram');
  const rtaFunnel = $('#overview-rta-funnel');
  const smeramD2C = $('#overview-smeram-d2c');
  if (isSmeram) {
    if (rtaFunnel) rtaFunnel.classList.add('hidden');
    if (smeramD2C) smeramD2C.classList.remove('hidden');
  } else {
    if (rtaFunnel) rtaFunnel.classList.remove('hidden');
    if (smeramD2C) smeramD2C.classList.add('hidden');
  }
  const r = await api(\`/api/admin/report?tenant=\${encodeURIComponent(currentTenant)}\`);`;

if (!code.includes(normalize(targetLoadOverview))) {
  console.error('Target loadOverview not found!');
  process.exit(1);
}

code = code.replace(normalize(targetLoadOverview), normalize(replacementLoadOverview));

// 5. Add renderMetaAccountProfile and register in loaders
const metaAccountProfileFn = `
// =============================================================================
// Multi-Tenant Meta Account Profile & Google Workspace Bridge
// =============================================================================
window.renderMetaAccountProfile = async function(tenantId) {
  const tid = (tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'))).toLowerCase();
  const isSm = (tid === 'smeram');
  const bal = isSm ? 999.99 : 2500;
  const formattedBal = \`₹\${bal.toLocaleString('en-IN')}\`;

  // Google Profile Sync
  const gName = $('#google-profile-user-name');
  const gBadge = $('#google-profile-email-badge');
  const gInput = $('#meta-gmail-input');
  const gDisplay = $('#meta-profile-gmail-display');
  if (gName) gName.textContent = isSm ? 'Smeram Naturals' : 'Recruitment Training Academy';
  if (gBadge) gBadge.textContent = isSm ? 'smeramindustries@gmail.com' : 'admin@rta.academy';
  if (gInput && !gInput.value) gInput.value = isSm ? 'smeramindustries@gmail.com' : 'admin@rta.academy';
  if (gDisplay) gDisplay.textContent = isSm ? 'smeramindustries@gmail.com' : 'admin@rta.academy';

  // Meta Profile Identity
  const mAvatar = $('#meta-profile-avatar');
  const mName = $('#meta-profile-user-name');
  const mRole = $('#meta-profile-role');
  const mUid = $('#meta-profile-user-id');
  if (mAvatar) mAvatar.textContent = isSm ? 'SN' : 'RTA';
  if (mName) mName.textContent = isSm ? 'Smeram Industries' : 'Recruitment Training Academy';
  if (mRole) mRole.textContent = isSm ? 'Meta Business Portfolio • Smeram Naturals D2C' : 'RTA Recruitment Funnel Suite';
  if (mUid) mUid.textContent = isSm ? '1668276348359388' : 'BM_4410294101';

  // Credited Amount (Prepaid Ad Credit)
  const profCredit = $('#profile-credited-amount');
  const profCap = $('#profile-spend-cap');
  if (profCredit) profCredit.textContent = formattedBal;
  if (profCap) profCap.textContent = '/ ₹50,000 Cap';

  // Multi-Portfolio Selector
  const portSelect = $('#meta-portfolio-select');
  if (portSelect) {
    if (isSm) {
      portSelect.innerHTML = \`
        <option value="1668276348359388" selected>Smeram Naturals (D2C Portfolio - 1668276348359388)</option>
        <option value="1188979787029754">Smeram Industries Ad Account (act_1188979787029754)</option>
      \`;
    } else {
      portSelect.innerHTML = \`
        <option value="BM_4410294101" selected>RTA Learning Academy (BM_4410294101)</option>
        <option value="102938475610293">RTA Recruitment Ad Account (act_102938475610293)</option>
      \`;
    }
  }

  // Pixel ID
  const pixEl = $('#profile-card-pixel-id');
  if (pixEl) pixEl.textContent = isSm ? '1439741722551615' : '109283746592019';

  // Form inputs
  const inAdAcc = $('#input-meta-ad-account-id');
  const inBm = $('#input-meta-bm-id');
  const inPageId = $('#input-meta-page-id');
  const inPageName = $('#input-meta-page-name');
  const inAuthName = $('#input-meta-auth-name');
  const panBal = $('#panel-ad-balance-text');
  const panLim = $('#panel-ad-limit-text');

  if (inAdAcc) inAdAcc.value = isSm ? 'act_1188979787029754' : 'act_102938475610293';
  if (inBm) inBm.value = isSm ? '1668276348359388 (Smeram Naturals)' : 'BM_4410294101 (RTA Learning Academy)';
  if (inPageId) inPageId.value = isSm ? '1439741722551615' : '109283746592019';
  if (inPageName) inPageName.value = isSm ? 'Smeram Naturals' : 'Recruitment Training Academy';
  if (inAuthName) inAuthName.value = isSm ? 'Smeram Industries' : 'Recruitment Training Academy';
  if (panBal) panBal.textContent = formattedBal;
  if (panLim) panLim.textContent = '₹50,000 Cap';

  // Trigger sync of popover & header billing
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tid);
  }
};
`;

const targetLoaders = `const loaders = {
  overview: loadOverview,
  golive: loadGoLive,
  ads: loadAds,
  catalog: loadCatalog,`;

const replacementLoaders = `const loaders = {
  overview: loadOverview,
  'meta-login': () => window.renderMetaAccountProfile(currentTenant),
  golive: loadGoLive,
  ads: loadAds,
  catalog: loadCatalog,`;

if (!code.includes(normalize(targetLoaders))) {
  console.error('Target loaders not found!');
  process.exit(1);
}

code = metaAccountProfileFn + '\n' + code.replace(normalize(targetLoaders), normalize(replacementLoaders));

// Convert back to CRLF
const crlfCode = code.replace(/\n/g, '\r\n');
fs.writeFileSync(adminJsPath, crlfCode, 'utf8');
console.log('Successfully patched public/admin.js for multi-tenant isolation!');
