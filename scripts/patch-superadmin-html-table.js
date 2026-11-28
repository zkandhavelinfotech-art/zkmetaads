const fs = require('fs');
let html = fs.readFileSync('public/superadmin.html', 'utf8');

const oldBlock = `      <div class="rounded-xl border border-wa/60 bg-slate-950/40 overflow-hidden shadow-inner">
        <div class="overflow-x-auto">
          <table class="w-full text-xs border-collapse">
            <thead class="text-slate-400 bg-slate-900/80 border-b border-wa text-[11px] uppercase tracking-wider">
              <tr>
                <th class="py-3 px-3.5 text-left font-bold w-[24%]">Client Workspace &amp; Tier</th>
                <th class="py-3 px-3.5 text-left font-bold w-[36%]">
                  <span class="text-sky-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-network-wired text-sky-400"></i> Assigned Gateways &amp; API Tokens
                  </span>
                </th>
                <th class="py-3 px-3.5 text-left font-bold w-[18%]">Plan &amp; Ad Budget</th>
                <th class="py-3 px-3.5 text-left font-bold w-[13%]">Primary Contact</th>
                <th class="py-3 px-3.5 text-right font-bold w-[9%]">Actions</th>
              </tr>
            </thead>
            <tbody id="clients-table-body" class="divide-y divide-wa/40">
              <tr><td colspan="5" class="text-center py-6 text-slate-500">Loading clients...</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;

const newBlock = `      <div class="rounded-xl border border-wa/60 bg-slate-950/40 overflow-hidden shadow-inner">
        <div class="w-full">
          <table class="w-full table-fixed text-xs border-collapse">
            <thead class="text-slate-400 bg-slate-900/80 border-b border-wa text-[11px] uppercase tracking-wider">
              <tr>
                <th class="py-2.5 px-3 text-left font-bold w-[22%]">Client Workspace &amp; Tier</th>
                <th class="py-2.5 px-3 text-left font-bold w-[34%]">
                  <span class="text-sky-300 flex items-center gap-1.5">
                    <i class="fa-solid fa-network-wired text-sky-400"></i> Assigned Meta Ad Account &amp; Page
                  </span>
                </th>
                <th class="py-2.5 px-3 text-left font-bold w-[18%]">Plan &amp; Ad Budget</th>
                <th class="py-2.5 px-3 text-left font-bold w-[14%]">Primary Contact</th>
                <th class="py-2.5 px-3 text-right font-bold w-[12%]">Actions</th>
              </tr>
            </thead>
            <tbody id="clients-table-body" class="divide-y divide-wa/40">
              <tr><td colspan="5" class="text-center py-6 text-slate-500">Loading clients...</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;

const normOld = oldBlock.replace(/\r\n/g, '\n');
const normHtml = html.replace(/\r\n/g, '\n');
if (normHtml.includes(normOld)) {
  html = normHtml.replace(normOld, newBlock.replace(/\r\n/g, '\n'));
  fs.writeFileSync('public/superadmin.html', html, 'utf8');
  console.log('Successfully updated table structure in superadmin.html');
} else {
  console.log('Old table block not found');
}
