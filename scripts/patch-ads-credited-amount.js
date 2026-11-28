const fs = require('fs');
const path = require('path');

const adsJsPath = path.join(__dirname, '..', 'public', 'ads.js');
let adsJs = fs.readFileSync(adsJsPath, 'utf8');

// 1. Add Credited Ad Amount next to Spend in header
const oldHeader = `<div class="flex items-center gap-2">
            <span class="text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-mono">
              Spend: <b class="text-white">\${spend}</b>
            </span>
          </div>`;

const newHeader = `<div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs bg-emerald-950/80 text-emerald-300 px-3 py-1.5 rounded-lg border border-emerald-800 font-mono">
              Credited Ad Amount: <b class="text-white font-bold">₹\${adCreditBalance.toLocaleString('en-IN')}</b>
            </span>
            <span class="text-xs bg-slate-900 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-800 font-mono">
              Spend: <b class="text-white">\${spend}</b>
            </span>
          </div>`;

// 2. Add 5th KPI Block for Credited Ad Amount
const old4Kpi = `<!-- 4 KPI Blocks -->
        <div class="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-800 border-b border-slate-800 text-center">
          <div class="p-4">
            <div class="text-[11px] text-slate-400 font-medium">Impressions &amp; Reach</div>
            <div class="text-lg font-bold text-white font-mono mt-1">\${impressions}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">\${reach} unique people</div>
          </div>`;

const new5Kpi = `<!-- 5 KPI Blocks including Credited Ad Amount -->
        <div class="grid grid-cols-2 md:grid-cols-5 divide-x divide-y md:divide-y-0 divide-slate-800 border-b border-slate-800 text-center">
          <div class="p-4 bg-emerald-950/20">
            <div class="text-[11px] text-slate-400 font-medium flex items-center justify-center gap-1">
              <i class="fa-solid fa-wallet text-emerald-400"></i>
              <span>Credited Ad Amount</span>
            </div>
            <div class="text-lg font-bold text-emerald-300 font-mono mt-1" id="kpi-credited-ad-amount">₹\${adCreditBalance.toLocaleString('en-IN')}</div>
            <div class="text-[10px] text-slate-400 mt-0.5 flex items-center justify-center gap-1">
              <button type="button" onclick="openAddAdCreditModal('GOOGLE_PAY')" class="text-emerald-400 hover:underline font-semibold">+ Add Funds</button>
              <span>&bull;</span>
              <button type="button" onclick="syncLiveMetaBilling()" class="text-sky-400 hover:underline">Sync Meta</button>
            </div>
          </div>
          <div class="p-4">
            <div class="text-[11px] text-slate-400 font-medium">Impressions &amp; Reach</div>
            <div class="text-lg font-bold text-white font-mono mt-1">\${impressions}</div>
            <div class="text-[10px] text-slate-500 mt-0.5">\${reach} unique people</div>
          </div>`;

// 3. Update syncTenantPopoverBilling
const oldSync = `  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;`;

const newSync = `  // Sync Meta Account Profile panel balance
  const panelAdBal = document.getElementById('panel-ad-balance-text');
  if (panelAdBal) panelAdBal.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;
  const profCredited = document.getElementById('profile-credited-amount');
  if (profCredited) profCredited.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;
  const kpiCredited = document.getElementById('kpi-credited-ad-amount');
  if (kpiCredited) kpiCredited.textContent = \`₹\${(data.adCreditBalance || 0).toLocaleString('en-IN')}\`;`;

// Using regex or exact LF normalization
adsJs = adsJs.replace(
  /<div class="flex items-center gap-2">\s*<span class="text-xs bg-slate-900 text-slate-300 px-3 py-1\.5 rounded-lg border border-slate-800 font-mono">\s*Spend: <b class="text-white">\$\{spend\}<\/b>\s*<\/span>\s*<\/div>/,
  newHeader
);

adsJs = adsJs.replace(
  /<!-- 4 KPI Blocks -->\s*<div class="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-800 border-b border-slate-800 text-center">\s*<div class="p-4">\s*<div class="text-\[11px\] text-slate-400 font-medium">Impressions &amp; Reach<\/div>\s*<div class="text-lg font-bold text-white font-mono mt-1">\$\{impressions\}<\/div>\s*<div class="text-\[10px\] text-slate-500 mt-0\.5">\$\{reach\} unique people<\/div>\s*<\/div>/,
  new5Kpi
);

adsJs = adsJs.replace(
  /\/\/ Sync Meta Account Profile panel balance\s*const panelAdBal = document\.getElementById\('panel-ad-balance-text'\);\s*if \(panelAdBal\) panelAdBal\.textContent = `₹\$\{\(data\.adCreditBalance \|\| 0\)\.toLocaleString\('en-IN'\)\}`;/,
  newSync
);

fs.writeFileSync(adsJsPath, adsJs, 'utf8');
console.log('✓ Successfully patched ads.js with 5 KPI blocks and Credited Ad Amount header!');
