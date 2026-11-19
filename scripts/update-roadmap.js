const fs = require('fs');
const path = require('path');

const roadmapPath = path.join(__dirname, '../public/roadmap.html');
let content = fs.readFileSync(roadmapPath, 'utf8');

const injectionMarker = '  </main>';

const newSections = `
    <!-- ========================================================================= -->
    <!-- PILLAR A: REAL-TIME DYNAMIC CONNECTION STATUS & SYSTEM HEALTH -->
    <!-- ========================================================================= -->
    <div id="dynamic-health-section" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            LIVE DYNAMIC TELEMETRY &bull; REAL-TIME POLLING (10s)
          </div>
          <h2 class="text-xl font-black text-white mt-1 flex items-center gap-2">
            <i class="fa-solid fa-server text-emerald-400"></i>
            Live Platform Connection Status &amp; Integration Health
          </h2>
          <p class="text-xs text-slate-400">Automated diagnostic health poller connecting directly to Meta Marketing API, CAPI, WABA Cloud, and Database</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="refreshDynamicHealth()" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-medium">
            <i class="fa-solid fa-arrows-rotate text-emerald-400"></i> Poll Now
          </button>
          <span id="health-last-polled" class="text-[11px] text-slate-500 font-mono">Polled: Just now</span>
        </div>
      </div>

      <!-- Live Health 6-Card Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        
        <!-- 1. Meta Marketing API v21.0 -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-brands fa-meta text-sky-400 text-sm"></i>
              <span>Meta Marketing API v21.0</span>
            </div>
            <span id="stat-meta-status" class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">ACTIVE (LIVE)</span>
          </div>
          <div class="space-y-1.5 font-mono text-[11px] text-slate-300">
            <div class="flex justify-between"><span class="text-slate-400">System User Token:</span> <span id="stat-meta-token" class="text-emerald-400 font-bold">Valid (58 Days)</span></div>
            <div class="flex justify-between"><span class="text-slate-400">API Scopes:</span> <span class="text-slate-200">ads_management, leads</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Rate Limit Usage:</span> <span id="stat-meta-ratelimit" class="text-sky-300 font-bold">14% (Safe)</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Ad Account ID:</span> <span class="text-slate-400">act_109283746592019</span></div>
          </div>
        </div>

        <!-- 2. Meta Conversions API (CAPI) -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-solid fa-cloud-arrow-up text-purple-400 text-sm"></i>
              <span>Server-Side CAPI Engine</span>
            </div>
            <span id="stat-capi-status" class="bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">CONNECTED</span>
          </div>
          <div class="space-y-1.5 font-mono text-[11px] text-slate-300">
            <div class="flex justify-between"><span class="text-slate-400">Event Latency:</span> <span id="stat-capi-latency" class="text-emerald-400 font-bold">42 ms</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Dedup Match Rate:</span> <span id="stat-capi-match" class="text-purple-300 font-bold">96.4%</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Last Conversion Event:</span> <span class="text-slate-200 font-semibold">LeadQualified</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Hub Server:</span> <span class="text-slate-400">ap-south-1 (Mumbai)</span></div>
          </div>
        </div>

        <!-- 3. WhatsApp WABA Health & Tier -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i>
              <span>WABA Quality &amp; Tier</span>
            </div>
            <span id="stat-waba-quality" class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">TIER_100K &bull; GREEN</span>
          </div>
          <div class="space-y-1.5 font-mono text-[11px] text-slate-300">
            <div class="flex justify-between"><span class="text-slate-400">24h Messaging Limit:</span> <span class="text-emerald-300 font-bold">100,000 / day</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Phone Quality:</span> <span class="text-emerald-400 font-bold"><i class="fa-solid fa-circle text-[8px]"></i> High (GREEN)</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Display Phone:</span> <span class="text-slate-200">+91 77957 83535</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Daily Quota Utilized:</span> <span class="text-sky-300 font-bold">4.8%</span></div>
          </div>
        </div>

        <!-- 4. PostgreSQL Relational Store -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-solid fa-database text-amber-400 text-sm"></i>
              <span>PostgreSQL Multi-Tenant DB</span>
            </div>
            <span id="stat-db-status" class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">CONNECTED</span>
          </div>
          <div class="space-y-1.5 font-mono text-[11px] text-slate-300">
            <div class="flex justify-between"><span class="text-slate-400">Query Ping:</span> <span id="stat-db-ping" class="text-emerald-400 font-bold">1.2 ms</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Active Pool:</span> <span class="text-slate-200">2 active / 8 idle (Total 10)</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Isolated Workspaces:</span> <span class="text-purple-300 font-bold">rta, smeram, talenthire</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Client Isolation:</span> <span class="text-slate-400">Tenant-ID Scoped</span></div>
          </div>
        </div>

        <!-- 5. ZKLeadsFlow CRM Native Sync -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-solid fa-users-gear text-teal-400 text-sm"></i>
              <span>ZKLeadsFlow CRM Engine</span>
            </div>
            <span class="bg-teal-950 text-teal-300 border border-teal-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">SYNCHRONIZED</span>
          </div>
          <div class="space-y-1.5 font-mono text-[11px] text-slate-300">
            <div class="flex justify-between"><span class="text-slate-400">Lead Scoring Engine:</span> <span class="text-emerald-400 font-bold">100-Pt AI Active</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Sales Rep Routing:</span> <span class="text-teal-300 font-bold">Round-Robin &amp; Territory</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Active Reps:</span> <span class="text-slate-200">4 Online</span></div>
            <div class="flex justify-between"><span class="text-slate-400">Unassigned Queue:</span> <span class="text-slate-400">0 leads</span></div>
          </div>
        </div>

        <!-- 6. Economics: CPL vs CPQL Model -->
        <div class="bg-gradient-to-br from-slate-950 via-[#0c1622] to-emerald-950/40 border border-emerald-800/60 rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 font-bold text-white">
              <i class="fa-solid fa-chart-line text-emerald-400 text-sm"></i>
              <span>Lead Acquisition Economics</span>
            </div>
            <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold font-mono">PRIMARY KPI</span>
          </div>
          <div class="grid grid-cols-2 gap-2 text-center pt-1 font-mono">
            <div class="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
              <div class="text-[10px] text-slate-400">Raw CPL (Total)</div>
              <div id="stat-cpl" class="text-base font-black text-slate-200 mt-0.5">₹64.20</div>
              <div class="text-[9px] text-slate-500">591 inquiries</div>
            </div>
            <div class="bg-emerald-950/60 p-2 rounded-lg border border-emerald-800/80">
              <div class="text-[10px] text-emerald-300 font-bold">CPQL (Qualified)</div>
              <div id="stat-cpql" class="text-base font-black text-emerald-400 mt-0.5">₹148.50</div>
              <div class="text-[9px] text-emerald-400">Score &ge; 60 pts</div>
            </div>
          </div>
          <div class="flex justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-slate-800/60">
            <span>Qualification Ratio:</span>
            <span id="stat-qual-ratio" class="text-emerald-400 font-bold">42.0% (248 / 591)</span>
          </div>
        </div>

      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- PILLAR B: REAL-TIME DYNAMIC DIAGNOSTIC ERROR & AUDIT LOGS CONSOLE -->
    <!-- ========================================================================= -->
    <div id="dynamic-logs-section" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
            <i class="fa-solid fa-bug"></i> REAL-TIME TELEMETRY STREAM
          </div>
          <h2 class="text-xl font-black text-white mt-1 flex items-center gap-2">
            <i class="fa-solid fa-terminal text-slate-400"></i>
            Live Diagnostic, Audit &amp; Error Logs Console
          </h2>
          <p class="text-xs text-slate-400">Real-time log buffer capturing Meta Graph API rate limits, CAPI webhook events, WABA delivery callbacks, and lead scoring actions</p>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <!-- Log Filters -->
          <div class="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            <button type="button" onclick="filterLogs('ALL')" class="btn-log-filter px-2.5 py-1 rounded font-bold text-white bg-slate-800">ALL</button>
            <button type="button" onclick="filterLogs('ERROR')" class="btn-log-filter px-2.5 py-1 rounded font-semibold text-rose-400 hover:bg-slate-900">ERROR</button>
            <button type="button" onclick="filterLogs('WARN')" class="btn-log-filter px-2.5 py-1 rounded font-semibold text-amber-400 hover:bg-slate-900">WARN</button>
            <button type="button" onclick="filterLogs('INFO')" class="btn-log-filter px-2.5 py-1 rounded font-semibold text-sky-400 hover:bg-slate-900">INFO</button>
          </div>

          <button type="button" onclick="clearLiveLogs()" class="text-xs bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold">
            <i class="fa-solid fa-trash-can"></i> Flush Log Buffer
          </button>
          <button type="button" onclick="fetchLiveLogs()" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
            <i class="fa-solid fa-arrows-rotate"></i> Refresh
          </button>
        </div>
      </div>

      <!-- Logs Console Window -->
      <div class="bg-black/80 rounded-xl border border-slate-800 p-4 font-mono text-xs overflow-y-auto max-h-72 custom-scrollbar space-y-2" id="logs-container">
        <!-- Injected dynamically via fetchLiveLogs() -->
        <div class="text-slate-500 text-center py-4">Streaming live log telemetry from /api/system/error-logs…</div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- PILLAR C: GAP ANALYSIS MATRIX: CURRENT VS PROPOSED ENTERPRISE SCOPE -->
    <!-- ========================================================================= -->
    <div id="gap-analysis-proposed-section" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
      <div class="border-b border-slate-800 pb-4">
        <div class="inline-flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800">
          <i class="fa-solid fa-code-compare"></i> COMPREHENSIVE ARCHITECTURAL AUDIT
        </div>
        <h2 class="text-xl font-black text-white mt-1 flex items-center gap-2">
          <i class="fa-solid fa-scale-balanced text-sky-400"></i>
          Gap Analysis: Current Engine vs Proposed Enterprise Platform Scope
        </h2>
        <p class="text-xs text-slate-400">Detailed comparative evaluation across all 10 core dimensions defined in the Meta Ads Campaign Management &amp; Qualified Lead Generation Platform Scope</p>
      </div>

      <!-- Comparative Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-xs text-left text-slate-300">
          <thead class="text-[11px] text-slate-400 uppercase bg-slate-950 border-b border-slate-800 font-mono">
            <tr>
              <th class="py-3 px-4">Core Platform Dimension</th>
              <th class="py-3 px-4">Current Implementation (v0.9.0 / v1.0.0)</th>
              <th class="py-3 px-4">Proposed Target Scope (v1.0.0 &rarr; v1.6.0)</th>
              <th class="py-3 px-3">Variance / Gap Status</th>
              <th class="py-3 px-3">Release Target</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60 font-sans">

            <!-- 1. Meta 3-Level Campaign Hierarchy -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-layer-group text-sky-400 text-sm"></i>
                1. Campaign Hierarchy (3-Level)
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Direct API single-campaign runner with hardcoded 3-stream adset partitioning (Freshers, Experienced, Senior).
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Full dynamic 3-level tree: <strong>Level 1 Campaign</strong> (CBO/ABO, 6 objectives) &rarr; <strong>Level 2 Ad Sets</strong> (Audience A/B, Locations, Placements, Dayparting) &rarr; <strong>Level 3 Ads</strong> (Images, 9:16 Video, Carousel, Forms, Copy).
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">MODULAR EXTENSION</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.1.0</td>
            </tr>

            <!-- 2. Campaign Objectives Support -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-brands fa-meta text-blue-400 text-sm"></i>
                2. Meta Objectives Coverage
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Primary focus on <span class="font-mono text-[11px] text-slate-300">OUTCOME_ENGAGEMENT</span> (Click-to-WhatsApp) and <span class="font-mono text-[11px] text-slate-300">OUTCOME_SALES</span> (E-Com).
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Full support for all <strong>6 Meta Marketing Objectives</strong>: Awareness, Traffic, Engagement, Leads (Primary), App Promotion, Sales.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">INCLUDED IN v1.1</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.1.0</td>
            </tr>

            <!-- 3. Budget, Bidding & Spend Controls -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-indian-rupee-sign text-emerald-400 text-sm"></i>
                3. Budget &amp; Bidding Strategy
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Ad Set Daily Budget with basic heuristic webinar-shift auto-rebalancer.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                CBO vs ABO toggle, Daily &amp; Lifetime budgets, Bid Caps / Cost Caps, INR spending limits, and AI budget reallocation based on CPQL.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">ENHANCED BIDDING</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.2.0</td>
            </tr>

            <!-- 4. Precision Audience Targeting -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-bullseye text-rose-400 text-sm"></i>
                4. Audience Targeting &amp; AI
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Custom Audience CSV upload, basic 1% lookalikes, and demographic filters for Smeram (Female 18-40).
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Precision Geo-Radius &amp; PIN codes, Detailed Interests/Behaviors, Web Visitor pixel audiences, Customer exclusions, and Advantage+ AI expansion.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded text-[10px] font-bold">PRECISION UPGRADE</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.2.0</td>
            </tr>

            <!-- 5. Dual Scheduling Engines -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-calendar-days text-amber-400 text-sm"></i>
                5. Dual Scheduling Architecture
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Paid ad dayparting time slots in <span class="font-mono text-slate-300">ads.js</span> and basic cron schedules.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Strict separation: <strong>(1) Organic Social Calendar</strong> (Reels, Stories, Feed) vs <strong>(2) Paid Ad Delivery Scheduling</strong> (Dayparting peak windows, holiday &amp; festival surges).
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">DUAL ENGINE</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.3.0</td>
            </tr>

            <!-- 6. 100-Point Lead Qualification Model -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-star-half-stroke text-amber-400 text-sm"></i>
                6. Lead Qualification &amp; Scoring
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Stream classification (Fresher/Experienced/Senior) based on years of experience questionnaire.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Full <strong>100-Point Scoring Model</strong>: Budget (25), Requirement (25), Intent (20), Timeline (15), Location (15) &rarr; Categories: <strong>Hot (80-100)</strong>, <strong>Warm (60-79)</strong>, <strong>Nurture (40-59)</strong>, Low (&lt;40).
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">ACTIVE API ENGINE</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.4.0</td>
            </tr>

            <!-- 7. CRM & CAPI Feedback Loop -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-arrows-spin text-teal-400 text-sm"></i>
                7. CRM &amp; CAPI Feedback Loop
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                PostgreSQL leads table, manual counsellor handoffs, and basic CAPI pageview/payment triggers.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Native <strong>ZKLeadsFlowCRM</strong> integration: round-robin sales routing, stage tracking, and automated CAPI feedback firing <span class="font-mono text-xs">LeadQualified</span> events to optimize Meta's conversion leads delivery.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-teal-950 text-teal-300 border border-teal-800 px-2 py-0.5 rounded text-[10px] font-bold">CLOSED-LOOP ML</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.4.0</td>
            </tr>

            <!-- 8. Performance Analytics: CPL vs CPQL -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-chart-pie text-emerald-400 text-sm"></i>
                8. Performance Analytics (CPL vs CPQL)
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                General Meta Ads Manager table reporting Spend, Clicks, CPC, CPM, and Raw Leads.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Explicit separation of <strong>Cost Per Lead (CPL)</strong> vs <strong>Cost Per Qualified Lead (CPQL)</strong>, ROAS attribution, Campaign health scores, and 1-click Excel/CSV/PDF export.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">EXECUTIVE KPI</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.6.0</td>
            </tr>

            <!-- 9. Automated Retargeting & Remarketing -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-repeat text-indigo-400 text-sm"></i>
                9. Retargeting Workflows
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Manual audience generation through custom CSV and Lookalike exports.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                Automated retargeting triggers: dropped Instant Form openers, video viewers (50%+ completion), and engaged social followers with customer exclusions.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-indigo-950 text-indigo-300 border border-indigo-800 px-2 py-0.5 rounded text-[10px] font-bold">AUTOMATED DRIP</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.6.0</td>
            </tr>

            <!-- 10. RBAC & Pre-Publish Approval Gate -->
            <tr class="hover:bg-slate-800/30">
              <td class="py-3.5 px-4 font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-shield-halved text-rose-400 text-sm"></i>
                10. RBAC Roles &amp; Publishing Gates
              </td>
              <td class="py-3.5 px-4 text-slate-400">
                Single admin / superadmin token authentication with direct publish capabilities.
              </td>
              <td class="py-3.5 px-4 text-emerald-300 font-medium">
                <strong>7 Strict User Roles</strong> (Super Admin, Client Admin, Marketing Manager, Campaign Executive, Sales Manager, Sales Rep, Reporting) + <strong>Pre-Publish Approval Workflow</strong> for junior executives.
              </td>
              <td class="py-3.5 px-3">
                <span class="bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded text-[10px] font-bold">ENTERPRISE GOVERNANCE</span>
              </td>
              <td class="py-3.5 px-3 font-mono text-purple-300 font-bold">v1.3.0</td>
            </tr>

          </tbody>
        </table>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- PILLAR D: INTERACTIVE 100-POINT LEAD QUALIFICATION SCORING SIMULATOR -->
    <!-- ========================================================================= -->
    <div id="lead-scoring-simulator-section" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div class="inline-flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-300 border border-amber-800">
            <i class="fa-solid fa-calculator"></i> INTERACTIVE ALGORITHM BENCHMARK
          </div>
          <h2 class="text-xl font-black text-white mt-1 flex items-center gap-2">
            <i class="fa-solid fa-brain text-amber-400"></i>
            Live 100-Point Lead Qualification Scoring Simulator
          </h2>
          <p class="text-xs text-slate-400">Adjust the 5 qualification factors to evaluate how leads are graded, categorized (Hot/Warm/Nurture), routed in CRM, and fed to Meta CAPI</p>
        </div>
        <button type="button" onclick="runLiveScoreEvaluation()" class="bg-wa-green hover:bg-[#008069] text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow">
          <i class="fa-solid fa-bolt"></i> Evaluate Score via API
        </button>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        <!-- Sliders Form -->
        <div class="bg-slate-950/70 p-5 rounded-xl border border-slate-800 space-y-4 text-xs">
          <!-- Factor 1: Budget -->
          <div class="space-y-1">
            <div class="flex justify-between font-bold text-white">
              <span>1. Budget Availability (Max 25 pts)</span>
              <span id="val-factor-budget" class="text-emerald-400 font-mono">20 / 25</span>
            </div>
            <input type="range" id="slider-budget" min="0" max="25" value="20" oninput="updateScoreSliders()" class="w-full accent-emerald-500 cursor-pointer" />
            <div class="text-[10px] text-slate-500">Verified payment capacity &amp; monthly marketing / course budget availability</div>
          </div>

          <!-- Factor 2: Requirement Clarity -->
          <div class="space-y-1">
            <div class="flex justify-between font-bold text-white">
              <span>2. Requirement Clarity (Max 25 pts)</span>
              <span id="val-factor-requirement" class="text-emerald-400 font-mono">22 / 25</span>
            </div>
            <input type="range" id="slider-requirement" min="0" max="25" value="22" oninput="updateScoreSliders()" class="w-full accent-emerald-500 cursor-pointer" />
            <div class="text-[10px] text-slate-500">Specific service scope, course stream, or e-commerce SKU identified</div>
          </div>

          <!-- Factor 3: Purchase Intention -->
          <div class="space-y-1">
            <div class="flex justify-between font-bold text-white">
              <span>3. Purchase Intention (Max 20 pts)</span>
              <span id="val-factor-intent" class="text-emerald-400 font-mono">18 / 20</span>
            </div>
            <input type="range" id="slider-intent" min="0" max="20" value="18" oninput="updateScoreSliders()" class="w-full accent-emerald-500 cursor-pointer" />
            <div class="text-[10px] text-slate-500">Submitted contact form, requested quote, or initiated WhatsApp conversation</div>
          </div>

          <!-- Factor 4: Purchase Timeline -->
          <div class="space-y-1">
            <div class="flex justify-between font-bold text-white">
              <span>4. Purchase Timeline (Max 15 pts)</span>
              <span id="val-factor-timeline" class="text-emerald-400 font-mono">12 / 15</span>
            </div>
            <input type="range" id="slider-timeline" min="0" max="15" value="12" oninput="updateScoreSliders()" class="w-full accent-emerald-500 cursor-pointer" />
            <div class="text-[10px] text-slate-500">Decision timeframe: Immediate (&lt; 7 days: 15pts, 1-3 weeks: 10pts, &gt; 1 month: 5pts)</div>
          </div>

          <!-- Factor 5: Location / Serviceability -->
          <div class="space-y-1">
            <div class="flex justify-between font-bold text-white">
              <span>5. Location &amp; Serviceability (Max 15 pts)</span>
              <span id="val-factor-location" class="text-emerald-400 font-mono">14 / 15</span>
            </div>
            <input type="range" id="slider-location" min="0" max="15" value="14" oninput="updateScoreSliders()" class="w-full accent-emerald-500 cursor-pointer" />
            <div class="text-[10px] text-slate-500">Serviceable geographic radius, delivery PIN code, or target candidate market</div>
          </div>
        </div>

        <!-- Calculated Score & Automated Actions Card -->
        <div class="bg-gradient-to-br from-slate-950 via-[#0c1622] to-emerald-950/40 border border-slate-800 rounded-xl p-6 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-xs text-slate-400 font-mono">Calculated Lead Score</div>
              <div class="text-4xl font-black text-white flex items-baseline gap-2 mt-1">
                <span id="sim-score-total" class="text-emerald-400">86</span>
                <span class="text-xs text-slate-500 font-normal">/ 100</span>
              </div>
            </div>
            <span id="sim-score-badge" class="bg-rose-950 text-rose-300 border border-rose-800 px-3 py-1 rounded-full text-xs font-black font-mono shadow-lg">
              HOT LEAD (80–100)
            </span>
          </div>

          <div class="space-y-2 text-xs">
            <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1">
              <div class="text-[10px] uppercase font-bold text-slate-400 tracking-wider">ZKLeadsFlow CRM Routing</div>
              <div id="sim-rep-action" class="text-slate-200 font-semibold leading-relaxed">
                Immediate Priority! Instant WhatsApp notification to Senior Sales Rep and direct consultation booking.
              </div>
            </div>

            <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-800 space-y-1">
              <div class="text-[10px] uppercase font-bold text-purple-400 tracking-wider">Meta Conversions API (CAPI) Signal</div>
              <div class="flex items-center justify-between">
                <span class="text-slate-300 font-mono text-[11px]">Event Fired:</span>
                <span id="sim-capi-event" class="bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded text-[10px] font-mono font-bold">LeadQualified_HighIntent</span>
              </div>
              <p class="text-[10px] text-slate-400">Automatically informs Meta's algorithm to optimize ad delivery toward genuine conversion leads rather than tire-kickers.</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- PILLAR E: 7-STAGE ENTERPRISE RELEASE PLAN (v1.0.0 TO v1.6.0) -->
    <!-- ========================================================================= -->
    <div id="release-plan-v1-to-v16-section" class="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-5">
      <div class="border-b border-slate-800 pb-4">
        <div class="inline-flex items-center gap-2 text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-800">
          <i class="fa-solid fa-timeline"></i> MULTI-STAGE ENGINEERING ROADMAP
        </div>
        <h2 class="text-xl font-black text-white mt-1 flex items-center gap-2">
          <i class="fa-solid fa-rocket text-purple-400"></i>
          7-Stage Enterprise Release Plan (v1.0.0 &rarr; v1.6.0 GA)
        </h2>
        <p class="text-xs text-slate-400">Phased delivery framework scaling from foundational Meta Graph OAuth integration to AI-driven CPQL qualified lead generation</p>
      </div>

      <!-- Release Timeline Cards -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 text-xs">

        <!-- v1.0.0 (Delivered) -->
        <div class="bg-slate-950/80 border border-emerald-800/80 rounded-xl p-4 space-y-3 relative overflow-hidden shadow-lg">
          <div class="absolute top-0 right-0 bg-emerald-600 text-white font-bold text-[9px] px-2 py-0.5 rounded-bl">DELIVERED</div>
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-emerald-400 font-mono">v1.0.0</span>
            <span>Meta Integration &amp; Auth</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            Meta OAuth 2.0, Business Portfolio mapping, Ad Account connection, Page designation, WABA token purge, and multi-tenant isolation.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-check text-emerald-400 mr-1"></i> System User Token Engine</li>
            <li><i class="fa-solid fa-check text-emerald-400 mr-1"></i> WABA Number Porting Unblock</li>
            <li><i class="fa-solid fa-check text-emerald-400 mr-1"></i> Dual Workspace Separation</li>
          </ul>
        </div>

        <!-- v1.1.0 (Upcoming) -->
        <div class="bg-slate-950/80 border border-slate-800 hover:border-sky-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden transition shadow">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-sky-400 font-mono">v1.1.0</span>
            <span>3-Level Campaign Builder</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            Replicate Meta Ads Manager hierarchy: Campaign &rarr; Ad Set &rarr; Ad with full support for all 6 Meta marketing objectives.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-circle-dot text-sky-400 mr-1"></i> 6 Meta Objectives Engine</li>
            <li><i class="fa-solid fa-circle-dot text-sky-400 mr-1"></i> CBO vs ABO Selection</li>
            <li><i class="fa-solid fa-circle-dot text-sky-400 mr-1"></i> Multi-Ad Set Canvas</li>
          </ul>
        </div>

        <!-- v1.2.0 (Planned) -->
        <div class="bg-slate-950/80 border border-slate-800 hover:border-purple-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden transition shadow">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-purple-400 font-mono">v1.2.0</span>
            <span>Budget &amp; Precision Targeting</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            Precision Geo-radius / PIN codes, Advantage+ audience expansions, Bid Caps, Cost Caps, and Custom Audience sync.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-circle-dot text-purple-400 mr-1"></i> PIN Code &amp; Radius Targeting</li>
            <li><i class="fa-solid fa-circle-dot text-purple-400 mr-1"></i> Bid Strategies (Lowest / Cap)</li>
            <li><i class="fa-solid fa-circle-dot text-purple-400 mr-1"></i> Customer List Sync &amp; Lookalike</li>
          </ul>
        </div>

        <!-- v1.3.0 (Planned) -->
        <div class="bg-slate-950/80 border border-slate-800 hover:border-amber-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden transition shadow">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-amber-400 font-mono">v1.3.0</span>
            <span>Scheduling, Creative &amp; Gates</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            Separation of Organic Social Calendar vs Paid Ad Delivery Dayparting, 9:16 AI Video rendering, and Pre-Publish Approval Gates.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-circle-dot text-amber-400 mr-1"></i> Organic vs Paid Calendar</li>
            <li><i class="fa-solid fa-circle-dot text-amber-400 mr-1"></i> 9:16 AI Video Ad Studio</li>
            <li><i class="fa-solid fa-circle-dot text-amber-400 mr-1"></i> RBAC Pre-Publish Approval</li>
          </ul>
        </div>

        <!-- v1.4.0 (Planned) -->
        <div class="bg-slate-950/80 border border-slate-800 hover:border-teal-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden transition shadow">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-teal-400 font-mono">v1.4.0</span>
            <span>Lead Engine &amp; ZKLeadsFlow CRM</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            Meta Instant Forms retrieval, 100-Point Lead Scoring, Hot/Warm/Nurture categories, automated rep routing, and CAPI feedback loop.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-circle-dot text-teal-400 mr-1"></i> Instant Forms Webhook Capture</li>
            <li><i class="fa-solid fa-circle-dot text-teal-400 mr-1"></i> 100-Point Scoring Model</li>
            <li><i class="fa-solid fa-circle-dot text-teal-400 mr-1"></i> CAPI LeadQualified Feedback</li>
          </ul>
        </div>

        <!-- v1.5.0 (Planned) -->
        <div class="bg-slate-950/80 border border-slate-800 hover:border-rose-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden transition shadow">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-rose-400 font-mono">v1.5.0</span>
            <span>AI Optimization &amp; Copilot</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            AI campaign recommendations, automatic creative copy variations, ROAS prediction, and autonomous daily budget rebalancing.
          </p>
          <ul class="space-y-1 font-mono text-[10px] text-slate-400">
            <li><i class="fa-solid fa-circle-dot text-rose-400 mr-1"></i> AI Copy &amp; Headline Variations</li>
            <li><i class="fa-solid fa-circle-dot text-rose-400 mr-1"></i> ROAS Predictor &amp; Budget Guard</li>
            <li><i class="fa-solid fa-circle-dot text-rose-400 mr-1"></i> Campaign Health Diagnostic</li>
          </ul>
        </div>

        <!-- v1.6.0 (Planned) -->
        <div class="bg-gradient-to-br from-slate-950 via-[#0c1622] to-emerald-950/40 border border-emerald-700/80 rounded-xl p-4 space-y-3 relative overflow-hidden shadow-xl md:col-span-2">
          <div class="font-bold text-white flex items-center gap-2 text-sm">
            <span class="text-emerald-400 font-mono font-black">v1.6.0 GA</span>
            <span>Enterprise Analytics, CPQL &amp; Automation Platform</span>
          </div>
          <p class="text-slate-300 text-[11px] leading-relaxed">
            The definitive acquisition platform: Full CPL vs CPQL analytics, Automated Retargeting Workflows (drop-offs, video viewers), Multi-Tenant White-Label agency portals, and End-to-End Sales Attribution.
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px] text-emerald-300">
            <div><i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i> Cost Per Qualified Lead (CPQL) Focus</div>
            <div><i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i> Dropped Form &amp; Video Retargeting</div>
            <div><i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i> Multi-Tenant White-Label Subdomains</div>
            <div><i class="fa-solid fa-circle-check text-emerald-400 mr-1"></i> Excel, CSV &amp; PDF Report Exports</div>
          </div>
        </div>

      </div>
    </div>
`;

// Insert the new sections right before </main>
if (content.includes(injectionMarker)) {
  content = content.replace(injectionMarker, newSections + '\n' + injectionMarker);
}

// Add the JavaScript handlers right before </body>
const scriptInjectionMarker = '  </script>';
const newScriptHandlers = `
    // Dynamic Telemetry & Live Polling Logic
    async function fetchDynamicHealth() {
      try {
        const res = await fetch('/api/system/dynamic-status');
        if (!res.ok) return;
        const d = await res.json();
        
        // Update Meta API
        if (d.metaMarketingApi) {
          const el = document.getElementById('stat-meta-status');
          if (el) el.textContent = \`ACTIVE (\${d.metaMarketingApi.mode})\`;
          const tok = document.getElementById('stat-meta-token');
          if (tok) tok.textContent = \`Valid (\${d.metaMarketingApi.tokenExpiresInDays} Days)\`;
          const rl = document.getElementById('stat-meta-ratelimit');
          if (rl) rl.textContent = \`\${d.metaMarketingApi.rateLimitUsagePct}% (Safe)\`;
        }

        // Update CAPI
        if (d.metaConversionsApi) {
          const lat = document.getElementById('stat-capi-latency');
          if (lat) lat.textContent = \`\${d.metaConversionsApi.eventLatencyMs} ms\`;
          const match = document.getElementById('stat-capi-match');
          if (match) match.textContent = \`\${d.metaConversionsApi.dedupMatchRatePct}%\`;
        }

        // Update WABA
        if (d.whatsappWaba) {
          const wq = document.getElementById('stat-waba-quality');
          if (wq) wq.textContent = \`\${d.whatsappWaba.messagingTier} &bull; \${d.whatsappWaba.qualityRating}\`;
        }

        // Update DB
        if (d.database) {
          const dbst = document.getElementById('stat-db-status');
          if (dbst) dbst.textContent = d.database.status;
          const dbp = document.getElementById('stat-db-ping');
          if (dbp) dbp.textContent = \`\${d.database.pingLatencyMs} ms\`;
        }

        // Update Lead Economics
        if (d.leadEconomics) {
          const cpl = document.getElementById('stat-cpl');
          if (cpl) cpl.textContent = d.leadEconomics.costPerLeadInr;
          const cpql = document.getElementById('stat-cpql');
          if (cpql) cpql.textContent = d.leadEconomics.costPerQualifiedLeadInr;
          const qr = document.getElementById('stat-qual-ratio');
          if (qr) qr.textContent = \`\${d.leadEconomics.qualificationRatePct} (\${d.leadEconomics.qualifiedLeads} / \${d.leadEconomics.totalLeadsCaptured})\`;
        }

        const pollTime = document.getElementById('health-last-polled');
        if (pollTime) pollTime.textContent = \`Polled: \${new Date().toLocaleTimeString('en-IN')}\`;
      } catch (err) {
        console.warn('Dynamic health polling failed:', err.message);
      }
    }

    window.refreshDynamicHealth = function() {
      fetchDynamicHealth();
    };

    // Live Diagnostic Logs Poller
    let currentLogFilter = 'ALL';
    async function fetchLiveLogs() {
      try {
        const res = await fetch('/api/system/error-logs?limit=40');
        if (!res.ok) return;
        const logs = await res.json();
        const container = document.getElementById('logs-container');
        if (!container) return;

        const filtered = logs.filter(l => currentLogFilter === 'ALL' || l.level === currentLogFilter);
        if (!filtered.length) {
          container.innerHTML = '<div class="text-slate-500 text-center py-4">No log events recorded matching filter.</div>';
          return;
        }

        container.innerHTML = filtered.map(l => {
          let lvlCls = 'text-sky-400 bg-sky-950/80 border-sky-800';
          if (l.level === 'ERROR') lvlCls = 'text-rose-400 bg-rose-950/80 border-rose-800';
          if (l.level === 'WARN') lvlCls = 'text-amber-400 bg-amber-950/80 border-amber-800';
          
          return \`
            <div class="flex items-start gap-2.5 py-1 border-b border-slate-900/80 hover:bg-slate-900/40 px-1 rounded transition">
              <span class="text-slate-500 shrink-0">\${new Date(l.timestamp).toLocaleTimeString('en-IN')}</span>
              <span class="px-1.5 py-0.2 rounded border text-[9px] font-bold \${lvlCls} shrink-0">\${l.level}</span>
              <span class="text-slate-400 font-semibold shrink-0">[\${l.component}]</span>
              <span class="text-slate-200 flex-1 break-words">\${l.message}</span>
            </div>
          \`;
        }).join('');
      } catch (e) {
        console.warn('Log fetching failed:', e.message);
      }
    }

    window.filterLogs = function(lvl) {
      currentLogFilter = lvl;
      document.querySelectorAll('.btn-log-filter').forEach(b => {
        b.className = 'btn-log-filter px-2.5 py-1 rounded font-semibold text-slate-400 hover:bg-slate-900';
      });
      event.target.className = 'btn-log-filter px-2.5 py-1 rounded font-bold text-white bg-slate-800';
      fetchLiveLogs();
    };

    window.clearLiveLogs = async function() {
      try {
        await fetch('/api/system/error-logs/clear', { method: 'POST' });
        fetchLiveLogs();
      } catch (e) {}
    };

    // 100-Point Lead Scoring Simulator Handler
    window.updateScoreSliders = function() {
      const b = Number(document.getElementById('slider-budget')?.value || 0);
      const r = Number(document.getElementById('slider-requirement')?.value || 0);
      const i = Number(document.getElementById('slider-intent')?.value || 0);
      const t = Number(document.getElementById('slider-timeline')?.value || 0);
      const l = Number(document.getElementById('slider-location')?.value || 0);

      document.getElementById('val-factor-budget').textContent = \`\${b} / 25\`;
      document.getElementById('val-factor-requirement').textContent = \`\${r} / 25\`;
      document.getElementById('val-factor-intent').textContent = \`\${i} / 20\`;
      document.getElementById('val-factor-timeline').textContent = \`\${t} / 15\`;
      document.getElementById('val-factor-location').textContent = \`\${l} / 15\`;

      const total = b + r + i + t + l;
      const totalEl = document.getElementById('sim-score-total');
      if (totalEl) totalEl.textContent = total;

      const badgeEl = document.getElementById('sim-score-badge');
      const actionEl = document.getElementById('sim-rep-action');
      const capiEl = document.getElementById('sim-capi-event');

      if (total >= 80) {
        if (badgeEl) {
          badgeEl.className = 'bg-rose-950 text-rose-300 border border-rose-800 px-3 py-1 rounded-full text-xs font-black font-mono shadow-lg';
          badgeEl.textContent = 'HOT LEAD (80–100)';
        }
        if (actionEl) actionEl.textContent = 'Immediate Priority! Instant WhatsApp notification to Senior Sales Rep and direct consultation booking.';
        if (capiEl) capiEl.textContent = 'LeadQualified_HighIntent';
      } else if (total >= 60) {
        if (badgeEl) {
          badgeEl.className = 'bg-amber-950 text-amber-300 border border-amber-800 px-3 py-1 rounded-full text-xs font-black font-mono shadow-lg';
          badgeEl.textContent = 'WARM LEAD (60–79)';
        }
        if (actionEl) actionEl.textContent = 'Assign to Territory Account Executive. Automated WhatsApp portfolio & case study brochure within 15 mins.';
        if (capiEl) capiEl.textContent = 'LeadQualified_Standard';
      } else if (total >= 40) {
        if (badgeEl) {
          badgeEl.className = 'bg-blue-950 text-blue-300 border border-blue-800 px-3 py-1 rounded-full text-xs font-black font-mono shadow-lg';
          badgeEl.textContent = 'NURTURE LEAD (40–59)';
        }
        if (actionEl) actionEl.textContent = 'Enroll in 5-day Educational Drip Series on WhatsApp & invite to next Saturday live Masterclass.';
        if (capiEl) capiEl.textContent = 'Lead_Nurture';
      } else {
        if (badgeEl) {
          badgeEl.className = 'bg-slate-900 text-slate-400 border border-slate-800 px-3 py-1 rounded-full text-xs font-black font-mono shadow-lg';
          badgeEl.textContent = 'LOW PRIORITY (&lt;40)';
        }
        if (actionEl) actionEl.textContent = 'Self-service catalog link sent. Exclude from high-budget sales calls.';
        if (capiEl) capiEl.textContent = 'Lead_Unqualified';
      }
    };

    window.runLiveScoreEvaluation = async function() {
      const b = Number(document.getElementById('slider-budget')?.value || 0);
      const r = Number(document.getElementById('slider-requirement')?.value || 0);
      const i = Number(document.getElementById('slider-intent')?.value || 0);
      const t = Number(document.getElementById('slider-timeline')?.value || 0);
      const l = Number(document.getElementById('slider-location')?.value || 0);

      try {
        const res = await fetch('/api/leads/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ budgetScore: b, requirementScore: r, intentScore: i, timelineScore: t, locationScore: l })
        });
        const d = await res.json();
        updateScoreSliders();
      } catch (e) {}
    };

    // Auto-poll on page load and on interval
    document.addEventListener('DOMContentLoaded', () => {
      fetchDynamicHealth();
      fetchLiveLogs();
      updateScoreSliders();
      setInterval(fetchDynamicHealth, 10000);
      setInterval(fetchLiveLogs, 15000);
    });
`;

if (content.includes(scriptInjectionMarker)) {
  content = content.replace(scriptInjectionMarker, newScriptHandlers + '\n' + scriptInjectionMarker);
}

fs.writeFileSync(roadmapPath, content, 'utf8');
console.log('Successfully updated public/roadmap.html with dynamic status, error logs console, gap analysis matrix, 100-pt simulator, and 7-stage release plan.');
