// Ads tab: Click-to-WhatsApp ad plan per program, in AiSensy wizard order. Loaded before admin.js and
// uses its helpers ($, esc, api, toast, badge, showTab) at call time.
const ADS = {
  data: null,
  plans: null,
  stream: 'FRESHER',
  campaigns: [],
  routes: {},
  bound: false,
  rightView: 'both',
  audSearch: '',
  subtab: 'wizard', // 'wizard' | 'list' | 'audiences' | 'detailed'
  wizardStep: 1, // 1 to 4
  adDestination: 'click_to_whatsapp',
  adObjective: 'Engagement',
  performanceGoal: 'conversations',
};
const ADS_INPUT = 'w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-sm';

const WORKFLOW_OPTIONS = [
  {
    code: 'WF-03A',
    label: 'WF-03A | Fresher Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: Send Webinar Highlights & Register Quick-Reply' },
      { id: 'curriculum_info', label: 'Block 3: Curriculum Overview & Speaker Profile' },
    ],
  },
  {
    code: 'WF-03B',
    label: 'WF-03B | Experienced TA Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: Send High-Paid TA Roadmap & Register Button' },
      { id: 'curriculum_info', label: 'Block 3: Tech TA Career Scope & Mentorship' },
    ],
  },
  {
    code: 'WF-03C',
    label: 'WF-03C | Senior 7+ Webinar Invite & Registration',
    blocks: [
      { id: 'direct_register', label: 'Block 1: Direct 1-Click Registration & Confirmation' },
      { id: 'webinar_details', label: 'Block 2: 10X Masterclass Details & Register Button' },
      { id: 'curriculum_info', label: 'Block 3: Executive Interview Framework & Strategy' },
    ],
  },
  {
    code: 'WF-02',
    label: 'WF-02 | Program Qualification & Stream Menu',
    blocks: [
      { id: 'program_overview', label: 'Block 1: Send 3-Program Career Selection Menu' },
      { id: 'experience_ask', label: 'Block 2: Ask Experience Level & Qualify' },
    ],
  },
  {
    code: 'WF-05',
    label: 'WF-05 | Webinar Confirmation & Community Link',
    blocks: [
      { id: 'confirmation_group', label: 'Block 1: Deliver Zoom Link & WhatsApp Community Invite' },
    ],
  },
  {
    code: 'WF-19',
    label: 'WF-19 | Human Counsellor Handoff',
    blocks: [
      { id: 'counsellor_handoff', label: 'Block 1: Send Counsellor Acknowledgment & Alert Team' },
      { id: 'callback_request', label: 'Block 2: Request Preferred Callback Time' },
    ],
  },
  {
    code: 'WF-20',
    label: 'WF-20 | Opt-Out & Stop Messages',
    blocks: [
      { id: 'optout_confirm', label: 'Block 1: Confirm Unsubscribe & Clear Reminders' },
    ],
  },
  {
    code: 'RTA_ENGINE',
    label: 'RTA | Engine Flow (Tagging Only in AiSensy)',
    blocks: [
      { id: 'tag_only', label: 'Block 1: Add Stream Tag & Hand Off to Engine' },
    ],
  },
];

const defaultWfForStream = { FRESHER: 'WF-03A', EXPERIENCED: 'WF-03B', SENIOR: 'WF-03C' };

function normalizeIceItem(item, stream = ADS.stream) {
  const defaultWf = defaultWfForStream[stream] || 'WF-03A';
  if (typeof item === 'object' && item !== null) {
    return {
      text: String(item.text || '').trim(),
      workflowTemplate: item.workflowTemplate || defaultWf,
      workflowBlock: item.workflowBlock || 'webinar_details',
    };
  }
  return {
    text: String(item || '').trim(),
    workflowTemplate: defaultWf,
    workflowBlock: 'webinar_details',
  };
}

function formatWhatsAppText(text) {
  if (!text) return '';
  return esc(text)
    .replace(/\*([^*]+)\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/_([^_]+)_/g, '<em class="text-slate-300 italic">$1</em>')
    .replace(/~([^~]+)~/g, '<del class="text-slate-400">$1</del>')
    .replace(/\n/g, '<br/>');
}

function getWorkflowBlockDetails(tplCode, blockId, stream = ADS.stream) {
  const code = (tplCode || (stream === 'EXPERIENCED' ? 'WF-03B' : stream === 'SENIOR' ? 'WF-03C' : 'WF-03A')).toUpperCase();
  const bid = blockId || 'direct_register';

  if (code === 'WF-03A') {
    if (bid === 'direct_register') {
      return {
        title: 'Fresher 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: '🎓 *Congratulations Rahul!* You are registered for the *Free HR & Recruitment Career Masterclass*.\n\n📅 *Date:* Saturday, 11:00 AM IST\n📍 *Platform:* Live Online (Zoom Link sent 1 hr before session)\n\n🚀 *What you will learn:*\n• How to get your 1st Recruiter job with 0 experience\n• Exact resume format top IT staffing agencies look for\n• 3 live recruitment tools demo (Boolean, LinkedIn, ATS)\n\nJoin our VIP WhatsApp Community below for notes & reminders!',
        buttons: ['🚀 Join VIP Community', '💬 Ask Counsellor'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Tags lead as fresher_registered, queues zoom link & schedules T-24h, T-2h, T-15m reminders.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: 'Send Webinar Highlights & Register Quick-Reply',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: 'Hi Rahul! 👋 Here are the highlights for the *Free HR Career Masterclass*:\n\n⏱️ *Duration:* 90 Mins live with RTA Lead Mentors\n💡 *Topics:* Sourcing, Screening, Interviewing & Offer Negotiation\n📜 *Bonus:* Free Recruiter Toolkit + Certificate of Attendance\n\nWould you like to reserve your seat for Saturday 11:00 AM?',
        buttons: ['📅 Yes, Register Me Now', '🕒 Check Other Dates'],
        params: ['name', 'webinar_date'],
        next: 'Tapping "Yes, Register Me Now" triggers instant registration (Block 1).',
      };
    } else {
      return {
        title: 'Curriculum Overview & Speaker Profile',
        aiSensyCampaign: 'rta_welcome_fresher_v1_b',
        message: 'Here is the complete *Professional Recruiter Program* curriculum:\n\n1️⃣ Module 1: Talent Acquisition Fundamentals\n2️⃣ Module 2: Tech & Non-Tech Sourcing Mastery\n3️⃣ Module 3: Live Portal Hands-on (Naukri, LinkedIn)\n4️⃣ Module 4: 100% Placement Preparation\n\nMentor: Senior Talent Acquisition Director with 14+ years experience.',
        buttons: ['📥 Download Brochure', '📅 Register for Masterclass'],
        params: ['name'],
        next: 'Delivers PDF brochure link and invites to webinar.',
      };
    }
  }

  if (code === 'WF-03B') {
    if (bid === 'direct_register') {
      return {
        title: 'Experienced TA 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: '🚀 *You\'re Confirmed!* Welcome to the *High-Paid Recruiter Masterclass*.\n\n📅 *Date:* Sunday, 6:00 PM IST\n🎯 *Focus:* Transitioning from 3-6 LPA recruiter to 12-18 LPA Strategic Talent Partner / International Tech Recruiter.\n\nJoin the Exclusive TA Leaders Circle on WhatsApp for session access & frameworks:',
        buttons: ['💼 Join TA Leaders Group', '📅 Add to Calendar'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Registers candidate in Experienced TA cohort and schedules calendar reminders.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: 'High-Paid TA Roadmap & Register Button',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: 'Hi Rahul! 👋 Masterclass Overview:\n\n• High-Paying Tech Sourcing Strategies\n• Compensation Benchmarks for 2026\n• Executive Search Frameworks\n\nReady to claim your pass for Sunday 6:00 PM?',
        buttons: ['🚀 Reserve Free Seat', '💬 Talk to Mentor'],
        params: ['name', 'webinar_date'],
        next: 'Direct 1-click registration for Experienced TA cohort.',
      };
    } else {
      return {
        title: 'Tech TA Career Scope & Mentorship',
        aiSensyCampaign: 'rta_welcome_expta_v3',
        message: 'Accelerate your TA career with our advanced masterclass:\n\n• Advanced Boolean & Github/X-Ray Sourcing\n• Stakeholder Management with Engineering Directors\n• Global Recruitment Best Practices\n\nReserve your seat below:',
        buttons: ['📥 View Syllabus', '🚀 Register for Masterclass'],
        params: ['name'],
        next: 'Opens curriculum overview and reservation.',
      };
    }
  }

  if (code === 'WF-03C') {
    if (bid === 'direct_register') {
      return {
        title: 'Senior 7+ TA 1-Click Registration & Confirmation',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: '🌟 *Seat Reserved!* Welcome to the *10X Executive Search & TA Leadership Masterclass*.\n\n📅 *Date:* Saturday, 4:00 PM IST\n🎯 *Focus:* Executive Headhunting, Leadership Search, Building & Scaling In-House TA Teams from scratch.',
        buttons: ['🎖️ Join Senior TA Network', '📑 Masterclass Agenda'],
        params: ['name', 'webinar_date', 'webinar_clock'],
        next: 'Registers senior professional and delivers executive leadership deck.',
      };
    } else if (bid === 'webinar_details') {
      return {
        title: '10X Masterclass Details & Register Button',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: 'Masterclass Highlights for Senior Leaders:\n\n• Headhunting C-Suite Executives\n• Talent Analytics & Executive Reporting\n• Career Transition to VP / Head of TA\n\nSession runs Saturday at 4:00 PM IST.',
        buttons: ['📅 Confirm Attendance', '💬 Request 1-on-1 Call'],
        params: ['name', 'webinar_date'],
        next: 'Confirms attendance or routes to executive advisor.',
      };
    } else {
      return {
        title: 'Executive Interview Framework & Strategy',
        aiSensyCampaign: 'rta_welcome_senior_v3',
        message: '10X Leadership Masterclass Roadmap:\n\n1. Sourcing at the Executive Level\n2. Retained Search Models vs Contingent\n3. Compensation & Equity Negotiation\n\nSpeaker: Group Head of Talent Acquisition.',
        buttons: ['📥 Leadership Deck', '🚀 Register Now'],
        params: ['name'],
        next: 'Sends executive briefing and registers attendee.',
      };
    }
  }

  if (code === 'WF-02') {
    if (bid === 'program_overview') {
      return {
        title: '3-Program Career Selection Menu',
        aiSensyCampaign: 'qualify_program_menu',
        message: 'Recruitment Training Academy offers 3 specialized programs tailored to your experience:\n\n1️⃣ *Freshers & Job Seekers (0-1 yrs)*: Professional Recruiter Fast-track\n2️⃣ *Experienced Recruiters (2-6 yrs)*: High-Paid TA Specialist\n3️⃣ *Senior HR & TA (7+ yrs)*: 10X Executive Search & Leadership\n\nWhich program matches your career goals?',
        buttons: ['1️⃣ Fresher (0-1 Yrs)', '2️⃣ Experienced (2-6 Yrs)', '3️⃣ Senior (7+ Yrs)'],
        params: ['name'],
        next: 'Lead selects button & engine auto-routes to that program cohort.',
      };
    } else {
      return {
        title: 'Ask Experience Level & Qualify',
        aiSensyCampaign: 'qualify_experience_ask',
        message: 'To recommend the ideal roadmap, how many years of experience do you currently have in HR or Recruitment?',
        buttons: ['0-1 Years (Fresher)', '2-5 Years', '6+ Years'],
        params: ['name'],
        next: 'Stores experience years in leads database and maps stream.',
      };
    }
  }

  if (code === 'WF-05') {
    return {
      title: 'Webinar Confirmation & WhatsApp VIP Community',
      aiSensyCampaign: 'rta_community_confirmation',
      message: '🎉 *Your Masterclass Pass is Active!*\n\n📅 *Session Time:* This Saturday, 11:00 AM IST\n🔗 *Live Session Link:* https://meet.recruitmenttrainingacademy.com/live\n\n*Important:* 92% of attendees get hired within 60 days of attending. Click below to join the WhatsApp Community for prep material:',
      buttons: ['🟢 Join VIP WhatsApp Community'],
      params: ['name', 'webinar_date', 'webinar_clock', 'join_link'],
      next: 'Adds candidate to WhatsApp VIP Community and starts reminder sequence.',
    };
  }

  if (code === 'WF-19') {
    if (bid === 'counsellor_handoff') {
      return {
        title: 'Human Counsellor Handoff',
        aiSensyCampaign: 'counsellor_handoff_ack',
        message: 'Got it! I am connecting you with our Senior Career Counsellor. 👨‍💼\n\nA counsellor will review your profile and reply here on WhatsApp within 15 minutes during working hours (10 AM - 7 PM IST).',
        buttons: ['📞 Call Us Directly'],
        params: ['name'],
        next: 'Sets needs_human = true and dispatches WhatsApp alert to counsellor phone.',
      };
    } else {
      return {
        title: 'Request Preferred Callback Time',
        aiSensyCampaign: 'counsellor_callback_slot',
        message: 'Please let us know your preferred time for a counsellor call:\n\n1. Morning (10 AM - 1 PM)\n2. Afternoon (2 PM - 5 PM)\n3. Evening (5 PM - 8 PM)',
        buttons: ['Morning', 'Afternoon', 'Evening'],
        params: ['name'],
        next: 'Schedules counselling callback slot.',
      };
    }
  }

  if (code === 'WF-20') {
    return {
      title: 'Opt-Out & Unsubscribe',
      aiSensyCampaign: 'optout_confirmation',
      message: 'You have been successfully unsubscribed. You will not receive any further reminders or messages from Recruitment Training Academy. If you ever want to rejoin, just send \'START\'.',
      buttons: ['🔄 Re-subscribe'],
      params: ['name'],
      next: 'Sets opted_out = true and cancels all scheduled webinar reminders.',
    };
  }

  return {
    title: 'Automated Inbound Routing & Tagging',
    aiSensyCampaign: 'rta_engine_tagger',
    message: 'Incoming message analyzed by keyword matching. Engine tags lead as meta_ad_click, assigns stream, and begins automated funnel.',
    buttons: ['Tag: meta_ad_lead'],
    params: [],
    next: 'Automated database and API tagging without template dispatch.',
  };
}

function renderWorkflowBlockPreviewHtml(tplCode, blockId, stream, iceIndex) {
  const d = getWorkflowBlockDetails(tplCode, blockId, stream);
  return `
    <div class="mt-2.5 p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-2 text-xs shadow-inner">
      <div class="flex flex-wrap items-center justify-between gap-1 text-[11px]">
        <span class="font-bold text-emerald-400 flex items-center gap-1.5">
          <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i>
          <span>${esc(d.title)}</span>
        </span>
        <span class="text-[10px] font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          ${esc(tplCode || 'WF-03A')} &bull; ${esc(d.aiSensyCampaign)}
        </span>
      </div>

      <!-- WhatsApp Chat Bubble Mockup -->
      <div class="p-2.5 rounded-lg bg-[#005c4b]/25 border border-emerald-500/25 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line shadow-xs">
        ${formatWhatsAppText(d.message)}
      </div>

      <!-- Quick Reply Action Buttons -->
      ${d.buttons && d.buttons.length ? `
        <div class="flex flex-wrap gap-1.5 pt-0.5">
          ${d.buttons.map(btn => `
            <span class="text-[11px] font-semibold text-emerald-300 bg-emerald-950/80 border border-emerald-700/60 px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs">
              <i class="fa-regular fa-circle-dot text-[9px] text-emerald-400"></i> ${esc(btn)}
            </span>
          `).join('')}
        </div>
      ` : ''}

      <!-- Next Step & Simulator Action -->
      <div class="flex items-center justify-between pt-1.5 text-[10px] text-slate-400 border-t border-slate-800/80">
        <span class="truncate max-w-[280px]" title="${esc(d.next)}"><i class="fa-solid fa-arrow-turn-down-right text-emerald-400"></i> ${esc(d.next)}</span>
        <button type="button" data-test-ice-phone="${iceIndex}" class="text-[10px] bg-emerald-800 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow shrink-0">
          <i class="fa-solid fa-play text-[8px]"></i> Preview in Phone
        </button>
      </div>
    </div>
  `;
}

const adsClone = (v) => JSON.parse(JSON.stringify(v));
const adsPad = (plans) => {
  if (!plans || typeof plans !== 'object') return plans;
  for (const [code, p] of Object.entries(plans)) {
    if (!p) continue;
    p.icebreakers = (Array.isArray(p.icebreakers) ? p.icebreakers : []).map((x) => normalizeIceItem(x, code));
    if (!p.icebreakers.length && (p.adDestination === 'click_to_whatsapp' || !p.adDestination)) {
      p.icebreakers.push(normalizeIceItem('', code));
    }
  }
  return plans;
};
const adsDirty = () => JSON.stringify(ADS.plans) !== JSON.stringify(ADS.data.plans);
const adsMarkDirty = () => $('#ads-dirty').classList.toggle('hidden', !adsDirty());

const adsSection = (n, title, body, hint = '') => `
  <div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3 shadow-sm">
    <div><div class="font-semibold text-white text-sm">${n}. ${title}</div>${hint ? `<div class="text-xs text-slate-400 mt-0.5">${hint}</div>` : ''}</div>
    ${body}
  </div>`;
const adsField = (label, html, cls = '') => `<label class="block text-xs text-slate-400 ${cls}">${label}<div class="mt-1">${html}</div></label>`;
const adsInput = (f, v, attrs = '') => `<input data-ad="${f}" value="${esc(v)}" ${attrs} class="${ADS_INPUT}" />`;
const adsSelect = (f, v, options) => `<select data-ad="${f}" class="${ADS_INPUT}">${options.map((o) => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;

function updateWizAudiencePills() {
  const currentAuds = String(ADS.plans[ADS.stream]?.customAudiences || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const countEl = document.getElementById('wiz-aud-selected-count');
  if (countEl) countEl.textContent = `${currentAuds.length} audience${currentAuds.length === 1 ? '' : 's'} selected`;

  document.querySelectorAll('.wiz-aud-item').forEach((item) => {
    const cb = item.querySelector('.wiz-aud-checkbox');
    if (cb) {
      if (cb.checked) {
        item.classList.add('bg-emerald-950/30', 'border-emerald-700/60');
        item.classList.remove('bg-slate-900/50', 'border-slate-800');
      } else {
        item.classList.remove('bg-emerald-950/30', 'border-emerald-700/60');
        item.classList.add('bg-slate-900/50', 'border-slate-800');
      }
    }
  });

  const pillsContainer = document.getElementById('wiz-aud-selected-pills');
  if (pillsContainer) {
    if (!currentAuds.length) {
      pillsContainer.innerHTML = `<span class="text-xs text-slate-500 italic">No audiences selected yet. Check one or more options above.</span>`;
    } else {
      pillsContainer.innerHTML = currentAuds
        .map(
          (name) => `
        <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
          <span>${esc(name)}</span>
          <button type="button" class="wiz-aud-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
        </span>
      `
        )
        .join('');
    }
  }
}

function adsRenderWizard() {
  const container = document.getElementById('ads-wizard-container');
  if (!container) return;
  if (ADS.subtab !== 'wizard') {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const p = ADS.plans[ADS.stream];
  const s = ADS.data?.streams?.[ADS.stream] || {};
  const o = ADS.data?.options || {
    objectives: ['Engagement', 'Leads', 'Sales', 'Traffic'],
    goals: ['Maximise number of conversations', 'Maximise link clicks', 'Maximise number of leads'],
    platforms: ['Instagram', 'Facebook', 'WhatsApp']
  };
  const step = ADS.wizardStep || 1;

  // Stepped progress tracker
  const stepsHeader = `
    <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-4 shadow mb-4">
      <div class="flex items-center justify-between max-w-3xl mx-auto relative">
        <div class="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-0.5 bg-slate-800 -z-0"></div>
        
        <button type="button" data-wiz-step="1" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 1 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 1 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 1 ? '<i class="fa-solid fa-check"></i>' : '1'}
          </div>
          <span class="text-[11px] font-semibold ${step === 1 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">1. Ad Destination</span>
        </button>

        <button type="button" data-wiz-step="2" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 2 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 2 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 2 ? '<i class="fa-solid fa-check"></i>' : '2'}
          </div>
          <span class="text-[11px] font-semibold ${step === 2 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">2. Stream &amp; Audience</span>
        </button>

        <button type="button" data-wiz-step="3" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 3 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : step > 3 ? 'bg-[#005c4b] text-emerald-300' : 'bg-slate-800 text-slate-400'}">
            ${step > 3 ? '<i class="fa-solid fa-check"></i>' : '3'}
          </div>
          <span class="text-[11px] font-semibold ${step === 3 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">3. Creative &amp; Budget</span>
        </button>

        <button type="button" data-wiz-step="4" class="relative z-10 flex flex-col items-center gap-1 group">
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${step === 4 ? 'bg-[#00a884] text-white ring-4 ring-emerald-950' : 'bg-slate-800 text-slate-400'}">
            4
          </div>
          <span class="text-[11px] font-semibold ${step === 4 ? 'text-emerald-400 font-bold' : 'text-slate-400'}">4. Chatflow &amp; Test</span>
        </button>
      </div>
    </div>
  `;

  // STEP 1: Matches user screenshot exactly
  if (step === 1) {
    const destinations = [
      {
        id: 'facebook_instagram_direct',
        title: 'Facebook & Instagram Direct',
        desc: 'Direct Feed, Reels & Stories traffic (No WhatsApp required - e.g. Smeram)',
        icon: '<i class="fa-brands fa-meta text-2xl text-blue-600"></i>',
      },
      {
        id: 'click_to_whatsapp',
        title: 'Click to WhatsApp Ad',
        desc: 'Start a WhatsApp conversation from your ad (e.g. RTA)',
        icon: '<i class="fa-brands fa-whatsapp text-2xl text-emerald-600"></i>',
      },
      {
        id: 'whatsapp_status',
        title: 'WhatsApp Status Ad',
        desc: 'Reach customers inside WhatsApp Status',
        icon: '<i class="fa-solid fa-circle-notch text-2xl text-teal-600"></i>',
      },
      {
        id: 'website_to_whatsapp',
        title: 'Website to WhatsApp Ad',
        desc: 'Website visits with a WhatsApp button',
        icon: '<i class="fa-solid fa-globe text-2xl text-sky-600"></i>',
      },
      {
        id: 'website_ad',
        title: 'Website Ad',
        desc: 'Send people to a product or landing page',
        icon: '<i class="fa-solid fa-arrow-up-right-from-square text-2xl text-blue-600"></i>',
      },
      {
        id: 'lead_form',
        title: 'Lead Form Ads',
        desc: 'Capture lead details without leaving Meta',
        icon: '<i class="fa-solid fa-clipboard-list text-2xl text-purple-600"></i>',
      },
    ];

    const currentTenantId = (typeof currentTenant !== 'undefined' ? currentTenant : 'rta');
    const isSmeram = (currentTenantId === 'smeram');
    const fbPageName = isSmeram ? 'Smeram Naturals' : 'Recruitment Training Academy';
    const igHandle = isSmeram ? '@smeram_naturals' : '@rta_academy';

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-white text-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
        <!-- Connected Meta Page & Instagram Identity Indicator -->
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base shadow-sm">
              <i class="fa-brands fa-facebook"></i>
            </div>
            <div>
              <div class="font-bold text-slate-900 flex items-center gap-2">
                <span>${fbPageName}</span>
                <span class="text-[10px] bg-emerald-100 text-emerald-800 font-mono px-2 py-0.5 rounded-full font-semibold border border-emerald-300">CONNECTED</span>
              </div>
              <div class="text-[11px] text-slate-500 flex items-center gap-2 font-mono mt-0.5">
                <span class="text-pink-600 font-bold flex items-center gap-1"><i class="fa-brands fa-instagram"></i> ${igHandle}</span>
                <span>&bull;</span>
                <span>Ad Account: act_1637592700812268</span>
              </div>
            </div>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-mono px-2.5 py-1 rounded-full font-bold ${isSmeram ? 'bg-sky-100 text-sky-800 border border-sky-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'}">
              ${isSmeram ? 'Meta Ads Direct Tier (FB+IG)' : 'Omnichannel WhatsApp Tier'}
            </span>
          </div>
        </div>

        <div class="flex items-start gap-3">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">
            <i class="fa-solid fa-check text-[11px]"></i>
          </span>
          <div>
            <h2 class="text-base font-extrabold text-slate-900">Where should people go after clicking your ad?</h2>
            <p class="text-xs text-slate-500 mt-0.5">This choice determines the campaign setup and the results you can optimise for.</p>
          </div>
        </div>

        <!-- 2-column cards grid from AiSensy screenshot -->
        <div class="grid sm:grid-cols-2 gap-4">
          ${destinations.map(d => {
            const isSel = (ADS.adDestination || 'click_to_whatsapp') === d.id;
            return `
              <div data-wiz-dest="${d.id}" class="cursor-pointer border-2 rounded-2xl p-4 transition-all flex items-center justify-between gap-3 ${isSel ? 'border-emerald-700 bg-emerald-50/50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'}">
                <div class="flex items-center gap-3.5">
                  <div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                    ${d.icon}
                  </div>
                  <div>
                    <div class="font-bold text-slate-900 text-sm">${d.title}</div>
                    <div class="text-xs text-slate-500 mt-0.5">${d.desc}</div>
                  </div>
                </div>
                <div class="shrink-0 text-xl">
                  ${isSel ? '<i class="fa-solid fa-circle-check text-emerald-700"></i>' : '<i class="fa-regular fa-circle text-slate-300"></i>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Ad Objective & Performance Goal Dropdowns -->
        <div class="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">Ad Objective</label>
            <select id="wiz-ad-objective" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-emerald-600">
              ${(o.objectives || ['Engagement', 'Leads', 'Sales', 'Traffic']).map(opt => `<option value="${opt}" ${opt === (ADS.adObjective || 'Engagement') ? 'selected' : ''}>${opt}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1.5">Performance Goal</label>
            <select id="wiz-ad-goal" class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:outline-none focus:border-emerald-600">
              ${(o.goals || ['Maximise number of conversations', 'Maximise link clicks', 'Maximise number of leads']).map(goal => `<option value="${goal}" ${goal === (ADS.performanceGoal || 'Maximise number of conversations') ? 'selected' : ''}>${goal}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Next button -->
        <div class="flex justify-end pt-4 border-t border-slate-200">
          <button type="button" data-wiz-step="2" class="bg-[#005c4b] hover:bg-[#008069] text-white font-bold text-xs px-6 py-3 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next &rarr;</span>
          </button>
        </div>
      </div>

      <!-- Collapsed Step 2 Card Preview (matching screenshot) -->
      <div class="bg-white/80 border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5 text-slate-500 shadow-sm mt-3">
        <span class="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs shrink-0">2</span>
        <div>
          <div class="font-bold text-xs text-slate-800">Ad Targeting &amp; Audience</div>
          <div class="text-[11px] text-slate-400 mt-0.5">Select geo location in which you would like to ad. Select gender and age group of your audience</div>
        </div>
      </div>
    `;
    return;
  }

  // STEP 2: Workstream, Audience & Demographics
  if (step === 2) {
    const urlParams = new URLSearchParams(window.location.search);
    const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
    const isSmeram = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY');
    const streams = isSmeram ? [
      {
        code: 'HAIR_OIL',
        title: 'Smeram Naturals Hair Oil',
        subtitle: 'Sneha Kalka Drava Formulation (₹1,000/d) • 1 AI Video Ad Active',
        icon: '🌿',
        badge: '₹349 • 380 Units',
      },
      {
        code: 'ORTHO_OIL',
        title: 'Virali Thailam Ortho Joint Pain Oil',
        subtitle: 'Siddha Herbal Relief (₹500/d) • Knee & Joint Pain Care',
        icon: '🩹',
        badge: '₹379 • 99 Units',
      },
      {
        code: 'FACE_PACK',
        title: 'Ayurgold Face Pack',
        subtitle: 'Red Sanders & Wild Turmeric (₹500/d) • Natural Skin Glow',
        icon: '✨',
        badge: '₹349 • 96 Units',
      },
      {
        code: 'HEALTH_MIX',
        title: 'Health Mix with Nuts',
        subtitle: 'Sprouted Millets & Nuts (₹500/d) • Wholesome Porridge',
        icon: '🌾',
        badge: '₹378 • 99 Units',
      },
    ] : [
      {
        code: 'FRESHER',
        title: 'Freshers (HR & Recruitment)',
        subtitle: 'College Students, Recent Freshers, 0-1 Yr HR Experience',
        icon: '🎓',
        badge: 'Sat 11:00 AM IST',
      },
      {
        code: 'EXPERIENCED',
        title: 'Experienced TA (1-6 Years)',
        subtitle: 'High-Paying Tech & Corporate TA Jobs',
        icon: '💼',
        badge: 'Thu 8:00 PM IST',
      },
      {
        code: 'SENIOR',
        title: 'Senior Job Seekers (7+ Years)',
        subtitle: '10X Interview Program & Executive Search',
        icon: '👔',
        badge: '4th Friday Monthly',
      },
    ];

    const audList = ADS.audiences?.audiences || [];
    let currentAuds = String(p.customAudiences || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (currentAuds.length === 0 && audList.length > 0 && p.audienceType !== 'Public') {
      currentAuds = [audList[0].name];
      p.customAudiences = audList[0].name;
    }
    const currentAudSet = new Set(currentAuds);

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">2</span>
          <div>
            <h2 class="text-base font-extrabold text-white">Ad Targeting &amp; Audience Stream</h2>
            <p class="text-xs text-slate-400 mt-0.5">Select the target program stream, audience source, and demographics.</p>
          </div>
        </div>

        <!-- 3 Workstream Cards -->
        <div class="space-y-2">
          <label class="block text-xs font-bold text-slate-300">Choose Target Program Workstream</label>
          <div class="grid sm:grid-cols-3 gap-3">
            ${streams.map(st => {
              const isSel = ADS.stream === st.code;
              return `
                <div data-wiz-stream="${st.code}" class="cursor-pointer border-2 rounded-xl p-4 transition-all flex flex-col justify-between gap-3 ${isSel ? 'border-emerald-500 bg-[#005c4b]/30 shadow-lg' : 'border-[#2a3942] bg-[#202c33] hover:border-slate-500'}">
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between">
                      <span class="text-2xl">${st.icon}</span>
                      <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">${st.badge}</span>
                    </div>
                    <div class="font-bold text-white text-xs mt-1">${st.title}</div>
                    <div class="text-[11px] text-slate-400 leading-tight">${st.subtitle}</div>
                  </div>
                  <div class="text-right pt-2 border-t border-slate-800/80">
                    ${isSel ? '<span class="text-xs text-emerald-400 font-bold flex items-center justify-end gap-1"><i class="fa-solid fa-circle-check"></i> Selected</span>' : '<span class="text-xs text-slate-500">Click to Select</span>'}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Target Audience Selector -->
        <div class="space-y-3 pt-2">
          <label class="block text-xs font-bold text-slate-300">Audience Source</label>
          <div class="flex flex-wrap gap-4 text-xs">
            <label class="flex items-center gap-2 cursor-pointer text-slate-300">
              <input type="radio" name="wiz-aud-type" value="Public" ${p.audienceType === 'Public' ? 'checked' : ''} onchange="ADS.plans['${ADS.stream}'].audienceType = 'Public'; adsRender();" class="accent-emerald-500" />
              <span>Public Broad Audience</span>
            </label>
            <label class="flex items-center gap-2 cursor-pointer text-slate-300">
              <input type="radio" name="wiz-aud-type" value="Custom / Lookalike" ${p.audienceType !== 'Public' ? 'checked' : ''} onchange="ADS.plans['${ADS.stream}'].audienceType = 'Custom / Lookalike'; adsRender();" class="accent-emerald-500" />
              <span>AiSensy Custom &amp; Lookalike Audience</span>
            </label>
          </div>

          ${p.audienceType !== 'Public' ? `
            <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3 mt-2">
              <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
                <div class="flex items-center gap-2">
                  <span class="font-semibold text-slate-200 flex items-center gap-1.5">
                    <i class="fa-solid fa-users text-emerald-400"></i>
                    <span>Select AiSensy Target Audience</span>
                  </span>
                  <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
                    <i class="fa-solid fa-square-check mr-1 text-[11px]"></i> Multiple Checkbox Options
                  </span>
                </div>
                <div class="flex items-center gap-2">
                  <span id="wiz-aud-selected-count" class="text-emerald-400 text-[11px] font-mono font-semibold bg-emerald-950/60 border border-emerald-900/60 px-2 py-0.5 rounded-md">
                    ${currentAuds.length} audience${currentAuds.length === 1 ? '' : 's'} selected
                  </span>
                  <span class="text-slate-400 text-[11px] font-mono">(${audList.length} lists)</span>
                </div>
              </div>

              <!-- Quick Search & Select All / Clear All Toolbar -->
              <div class="flex items-center gap-2">
                <div class="relative flex-1">
                  <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-500 text-xs"></i>
                  <input type="text" id="wiz-aud-search" placeholder="Search target audiences by name, type, phone..." class="w-full bg-[#202c33] border border-[#2a3942] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition" />
                </div>
                <button type="button" id="wiz-aud-select-all" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1.5">
                  <i class="fa-solid fa-check-double text-[11px] text-emerald-400"></i> Select All
                </button>
                <button type="button" id="wiz-aud-clear-all" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1.5">
                  <i class="fa-solid fa-xmark text-[11px] text-rose-400"></i> Clear
                </button>
              </div>

              <!-- Scrollable Checkbox List -->
              <div id="wiz-aud-checkbox-list" class="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-[#202c33]/70 border border-[#2a3942] rounded-xl custom-scrollbar">
                ${audList.length === 0 ? `
                  <div class="p-4 text-center text-xs text-slate-400">No AiSensy custom audiences loaded. Sync or create one below.</div>
                ` : audList.map((a) => {
                  const isChecked = currentAudSet.has(a.name) || currentAudSet.has(a.id);
                  return `
                    <label class="wiz-aud-item flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition border ${isChecked ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'}" data-aud-name="${esc(a.name)}" data-aud-type="${esc(a.type || '')}" data-aud-phone="${esc(a.contactNumbers || '')}">
                      <input type="checkbox" class="wiz-aud-checkbox mt-0.5 accent-emerald-500 rounded cursor-pointer w-4 h-4 shrink-0" value="${esc(a.name)}" ${isChecked ? 'checked' : ''} />
                      <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                          <span class="text-xs font-semibold text-white truncate">${esc(a.name)}</span>
                          <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono shrink-0">${esc(a.type || 'Custom')}</span>
                        </div>
                        <div class="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 flex-wrap font-mono">
                          <span class="text-emerald-400"><i class="fa-solid fa-users text-[10px]"></i> Size: ${a.size || 0}</span>
                          ${a.contactNumbers ? `<span class="text-slate-300 truncate"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</span>` : ''}
                          ${a.id ? `<span class="text-slate-500 text-[10px]">ID: ${esc(a.id)}</span>` : ''}
                        </div>
                      </div>
                    </label>
                  `;
                }).join('')}
              </div>

              <!-- Selected Audiences Badges / Summary -->
              <div class="pt-1">
                <div class="text-[11px] text-slate-400 mb-1 flex items-center justify-between">
                  <span>Selected Target Audiences:</span>
                  <span class="text-[10px] text-slate-500">Click &times; to deselect</span>
                </div>
                <div id="wiz-aud-selected-pills" class="flex flex-wrap gap-1.5">
                  ${currentAuds.length === 0 ? `
                    <span class="text-xs text-slate-500 italic">No audiences selected yet. Check one or more options above.</span>
                  ` : currentAuds.map((name) => `
                    <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
                      <span>${esc(name)}</span>
                      <button type="button" class="wiz-aud-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
                    </span>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Demographics -->
        <div class="grid sm:grid-cols-3 gap-3 pt-2">
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Target Locations</label>
            <input type="text" value="${esc(p.locations)}" onchange="ADS.plans['${ADS.stream}'].locations = this.value; adsMarkDirty();" class="${ADS_INPUT}" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Age Group</label>
            <div class="flex items-center gap-1.5">
              <input type="number" min="18" max="65" value="${p.ageMin}" onchange="ADS.plans['${ADS.stream}'].ageMin = this.value; adsMarkDirty();" class="${ADS_INPUT} text-center" />
              <span class="text-slate-500 text-xs">to</span>
              <input type="number" min="18" max="65" value="${p.ageMax}" onchange="ADS.plans['${ADS.stream}'].ageMax = this.value; adsMarkDirty();" class="${ADS_INPUT} text-center" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-400 mb-1">Gender</label>
            <select onchange="ADS.plans['${ADS.stream}'].gender = this.value; adsMarkDirty();" class="${ADS_INPUT}">
              ${['All', 'Men', 'Women'].map(g => `<option value="${g}" ${p.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
            </select>
          </div>
        </div>

        <!-- Navigation Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
          <button type="button" data-wiz-step="1" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
          </button>
          <button type="button" data-wiz-step="3" class="bg-[#00a884] hover:bg-[#008069] text-white font-bold text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next: Creative &amp; Budget</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>
      </div>
    `;
    return;
  }

  // STEP 3: Creative, Budget & Platforms
  if (step === 3) {
    const total = (Number(p.dailyBudget) || 0) * (Number(p.durationDays) || 0);

    container.innerHTML = `
      ${stepsHeader}
      <div class="bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
          <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">3</span>
          <div>
            <h2 class="text-base font-extrabold text-white">Creative, Budget &amp; Platforms</h2>
            <p class="text-xs text-slate-400 mt-0.5">Set campaign spend and select advertising placements across Meta channels.</p>
          </div>
        </div>

        <div class="grid md:grid-cols-2 gap-6 items-start">
          <div class="space-y-4">
            <!-- Budget & Duration -->
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Daily Budget (₹ INR)</label>
                <input type="number" min="100" value="${p.dailyBudget}" onchange="ADS.plans['${ADS.stream}'].dailyBudget = this.value; adsMarkDirty(); adsRenderWizard();" class="${ADS_INPUT} font-mono font-bold text-emerald-400" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-300 mb-1">Duration (Days)</label>
                <input type="number" min="1" max="90" value="${p.durationDays}" onchange="ADS.plans['${ADS.stream}'].durationDays = this.value; adsMarkDirty(); adsRenderWizard();" class="${ADS_INPUT}" />
              </div>
            </div>
            <div class="text-xs text-slate-400 bg-slate-950/70 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between">
              <span>Estimated Total Ad Spend:</span>
              <span class="text-sm font-bold text-white font-mono">₹${total.toLocaleString('en-IN')}</span>
            </div>

            <!-- Platforms -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1.5">Meta Placement Platforms</label>
              <div class="flex flex-wrap gap-4 text-xs text-slate-300">
                ${(o.platforms || ['Instagram', 'Facebook', 'WhatsApp']).map(pl => `
                  <label class="flex items-center gap-2 cursor-pointer bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg hover:border-slate-700">
                    <input type="checkbox" data-ad-platform="${pl}" ${p.platforms.includes(pl) ? 'checked' : ''} class="accent-emerald-500" />
                    <span>${pl}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- Ad Copy -->
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Ad Headline</label>
              <input type="text" maxlength="60" value="${esc(p.headline)}" onchange="ADS.plans['${ADS.stream}'].headline = this.value; adsMarkDirty();" class="${ADS_INPUT}" />
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Primary Text (Ad Copy)</label>
              <textarea rows="3" onchange="ADS.plans['${ADS.stream}'].primaryText = this.value; adsMarkDirty();" class="${ADS_INPUT}">${esc(p.primaryText)}</textarea>
            </div>
          </div>

          <!-- Masterclass Creative Poster Studio & Gallery -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-white flex items-center gap-2">
                <i class="fa-solid fa-image text-emerald-400"></i> Masterclass Creative Poster
              </span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">1:1 Square (Meta Ads)</span>
            </div>

            <!-- Active Poster Image Preview -->
            <div class="rounded-xl overflow-hidden border border-slate-800 relative bg-black flex items-center justify-center group shadow-inner">
              <img id="wiz-poster-preview-img" src="${esc(p.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'))}" class="w-full max-h-60 object-contain" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
              <div class="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button type="button" id="wiz-btn-trigger-upload" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow">
                  <i class="fa-solid fa-upload"></i> Upload Poster
                </button>
                <button type="button" id="wiz-btn-open-designer" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow">
                  <i class="fa-solid fa-wand-magic-sparkles"></i> Customize
                </button>
              </div>
            </div>

            <!-- Hidden File Input for Upload -->
            <input type="file" id="wiz-poster-file-input" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden" />

            <!-- Pre-designed Template Gallery -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-400 font-semibold"><i class="fa-solid fa-palette text-amber-400 mr-1"></i> Pre-designed Masterclass Posters:</span>
                <span class="text-[10px] text-slate-500">1-click select</span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <button type="button" data-poster-preset="/img/poster-fresher-masterclass.svg" class="p-2 rounded-xl border text-left transition ${(!p.posterUrl || p.posterUrl.includes('fresher')) ? 'border-emerald-500/80 bg-emerald-950/40 ring-1 ring-emerald-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">🎓 Fresher HR</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 11 AM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-expta-masterclass.svg" class="p-2 rounded-xl border text-left transition ${p.posterUrl && p.posterUrl.includes('expta') ? 'border-purple-500/80 bg-purple-950/40 ring-1 ring-purple-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">💼 Exp TA Lead</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sun 6 PM IST</div>
                </button>
                <button type="button" data-poster-preset="/img/poster-senior-masterclass.svg" class="p-2 rounded-xl border text-left transition ${p.posterUrl && p.posterUrl.includes('senior') ? 'border-amber-500/80 bg-amber-950/40 ring-1 ring-amber-500' : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'}">
                  <div class="text-[11px] font-bold text-white flex items-center gap-1">👔 Senior 7+</div>
                  <div class="text-[9px] text-slate-400 mt-0.5">Sat 4 PM IST</div>
                </button>
              </div>
            </div>

            <!-- Upload Custom File or Paste URL -->
            <div class="space-y-2 pt-2 border-t border-slate-800/80">
              <div class="flex items-center justify-between">
                <span class="text-xs text-slate-400 font-medium">Or Use Custom Poster:</span>
                <button type="button" id="wiz-btn-upload-file" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-cloud-arrow-up text-[11px]"></i> Upload Image
                </button>
              </div>
              <div class="flex items-center gap-1.5">
                <input type="text" id="wiz-poster-url-input" value="${esc(p.posterUrl || '')}" placeholder="Paste image URL (e.g. /img/... or https://...)" class="${ADS_INPUT} text-xs font-mono" />
                <button type="button" id="wiz-apply-poster-url" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 rounded-lg border border-slate-700 shrink-0">Apply</button>
              </div>
            </div>

            <!-- In-App Poster Designer Button -->
            <div class="bg-slate-900/50 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2">
                <i class="fa-solid fa-wand-magic-sparkles text-amber-400 text-sm"></i>
                <div>
                  <div class="font-semibold text-white text-[11px]">In-App Poster Designer</div>
                  <div class="text-[10px] text-slate-400">Generate a custom high-converting masterclass banner on canvas</div>
                </div>
              </div>
              <button type="button" id="wiz-btn-open-designer-2" class="text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-lg font-medium transition">Open Designer</button>
            </div>
          </div>
        </div>

        <!-- Navigation Buttons -->
        <div class="flex items-center justify-between pt-4 border-t border-[#2a3942]">
          <button type="button" data-wiz-step="2" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
            <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
          </button>
          <button type="button" data-wiz-step="4" class="bg-[#00a884] hover:bg-[#008069] text-white font-bold text-xs px-6 py-2.5 rounded-xl transition flex items-center gap-2 shadow">
            <span>Next: WhatsApp Chatflow &amp; Test</span> <i class="fa-solid fa-arrow-right text-[10px]"></i>
          </button>
        </div>
      </div>
    `;
    return;
  }

  // STEP 4: WhatsApp Conversation & Icebreakers + Testing / Meta Direct CTA & Preview
  if (step === 4) {
    const urlParams = new URLSearchParams(window.location.search);
    const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
    const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (ADS.adDestination && ADS.adDestination !== 'click_to_whatsapp'));

    if (isDirectMeta) {
      const isSmeramClient = (curTenant === 'smeram');
      const fbPageName = isSmeramClient ? 'Smeram Naturals' : 'Connected Facebook Page';
      const igHandle = isSmeramClient ? '@smeram_naturals' : '@brand_account';
      const destUrl = p.destinationUrl || (isSmeramClient ? 'https://smeram-naturals.in/product/hair-oil' : 'https://smeram-naturals.in/');
      const cta = p.callToAction || 'SHOP_NOW';
      const posterImg = p.posterUrl || (isSmeramClient ? '/img/smeram/product-hair-oil.jpg' : '/img/poster-fresher-masterclass.svg');

      container.innerHTML = `
        ${stepsHeader}
        <div class="grid lg:grid-cols-3 gap-6 items-start">
          <div class="lg:col-span-2 bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
              <span class="w-7 h-7 rounded-full bg-sky-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">4</span>
              <div>
                <h2 class="text-base font-extrabold text-white">Meta Direct Ad CTA &amp; Experience Preview</h2>
                <p class="text-xs text-slate-400 mt-0.5">Configure Call-to-Action button, destination URL / Instant Form, and verify Meta Conversions API (CAPI) events.</p>
              </div>
            </div>

            <!-- Meta Ads Direct Info Banner -->
            <div class="bg-sky-950/40 border border-sky-800/60 rounded-xl p-3.5 space-y-2">
              <div class="text-xs font-bold text-sky-300 flex items-center justify-between">
                <span class="flex items-center gap-1.5"><i class="fa-brands fa-meta text-sky-400"></i> Direct Feed &amp; Reels Funnel (No WhatsApp API Required)</span>
                <span class="text-[10px] bg-sky-900 text-sky-200 border border-sky-700 px-2 py-0.5 rounded-full font-mono">Meta Direct Pro</span>
              </div>
              <p class="text-xs text-slate-300">
                This campaign drives direct traffic and conversions to your online store or capture leads with Meta Instant Forms. Ads are served across Facebook Page (<strong>${fbPageName}</strong>) and Instagram (<strong>${igHandle}</strong>).
              </p>
            </div>

            <!-- Destination URL & Call-to-Action Controls -->
            <div class="space-y-4 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
              <div class="grid sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold text-slate-300 mb-1.5">Call to Action (CTA) Button</label>
                  <select id="direct-cta-select" class="${ADS_INPUT} text-xs font-semibold text-sky-300">
                    <option value="SHOP_NOW" ${cta === 'SHOP_NOW' ? 'selected' : ''}>Shop Now (Direct D2C E-commerce)</option>
                    <option value="VIEW_INSTAGRAM_SHOP" ${cta === 'VIEW_INSTAGRAM_SHOP' ? 'selected' : ''}>View Instagram Shop (Profile Visits)</option>
                    <option value="GET_OFFER" ${cta === 'GET_OFFER' ? 'selected' : ''}>Get Offer (Meta Instant Lead Form)</option>
                    <option value="ORDER_NOW" ${cta === 'ORDER_NOW' ? 'selected' : ''}>Order Now</option>
                    <option value="LEARN_MORE" ${cta === 'LEARN_MORE' ? 'selected' : ''}>Learn More</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold text-slate-300 mb-1.5">Meta Pixel / CAPI Optimization Event</label>
                  <select id="direct-capi-event" class="${ADS_INPUT} text-xs font-mono text-emerald-400">
                    <option value="ViewContent">ViewContent (Product Page Visit)</option>
                    <option value="AddToCart">AddToCart (Intent to Buy)</option>
                    <option value="Lead" ${ADS.stream === 'LEADS' ? 'selected' : ''}>Lead (Instant Form Submission)</option>
                    <option value="InitiateCheckout">InitiateCheckout</option>
                  </select>
                </div>
              </div>

              <div>
                <label class="block text-xs font-bold text-slate-300 mb-1.5">Target Destination URL / Form</label>
                <div class="flex items-center gap-2">
                  <span class="px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs font-mono text-slate-400"><i class="fa-solid fa-link"></i></span>
                  <input id="direct-dest-url" value="${esc(destUrl)}" class="${ADS_INPUT} text-xs font-mono text-white" placeholder="https://yourstore.com/collections/..." />
                </div>
              </div>
            </div>

            <!-- Action Bar -->
            <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#2a3942]">
              <button type="button" data-wiz-step="3" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
                <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
              </button>
              <div class="flex items-center gap-2">
                <button type="button" id="wiz-demo-test" onclick="openDemoTestModal({ stream: ADS.stream, name: ADS.plans[ADS.stream].campaignName || 'Meta Campaign', adDestination: 'website', callToAction: document.getElementById('direct-cta-select')?.value || 'SHOP_NOW', destinationUrl: document.getElementById('direct-dest-url')?.value || '', headline: ADS.plans[ADS.stream].headline, primaryText: ADS.plans[ADS.stream].primaryText, posterUrl: '${posterImg}' })" class="bg-sky-700 hover:bg-sky-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 border border-sky-500/40">
                  <i class="fa-solid fa-flask text-[10px]"></i> Test Meta Experience &amp; CAPI
                </button>
                <button type="button" id="wiz-save-campaign" class="bg-wa-green hover:bg-[#008069] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow flex items-center gap-1.5">
                  <i class="fa-solid fa-check text-[11px]"></i> Save Campaign Ad
                </button>
              </div>
            </div>
          </div>

          <!-- Right: Interactive Mobile Device Preview Card -->
          <div class="lg:sticky lg:top-[120px] bg-slate-950 border border-slate-800 rounded-3xl p-4 shadow-2xl max-w-sm mx-auto space-y-3">
            <div class="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
              <span class="flex items-center gap-1.5 font-bold text-white"><i class="fa-brands fa-instagram text-pink-500 text-sm"></i> Meta Ad Preview</span>
              <span class="bg-slate-800 px-2 py-0.5 rounded text-[10px] font-mono text-emerald-400">Feed &amp; Reels</span>
            </div>

            <!-- Ad Card Mockup -->
            <div class="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow">
              <!-- Post Header -->
              <div class="p-3 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <div class="w-7 h-7 rounded-full bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white font-bold text-[10px]">
                    S
                  </div>
                  <div>
                    <div class="font-bold text-xs text-white leading-none">${fbPageName}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Sponsored &bull; <i class="fa-solid fa-earth-americas text-[9px]"></i></div>
                  </div>
                </div>
                <i class="fa-solid fa-ellipsis text-slate-400 text-xs"></i>
              </div>

              <!-- Creative Poster -->
              <div class="relative bg-black flex items-center justify-center overflow-hidden">
                <img src="${posterImg}" alt="Creative Poster" class="w-full max-h-72 object-cover" />
              </div>

              <!-- CTA Bar -->
              <div class="p-2.5 bg-slate-800 flex items-center justify-between border-t border-slate-700">
                <div class="truncate pr-2">
                  <div class="text-[10px] text-slate-400 font-mono uppercase truncate">${destUrl.replace(/^https?:\/\//, '')}</div>
                  <div class="text-xs font-bold text-white truncate">${p.headline || 'Smeram Hair Oil - Sneha Kalka Drava Formulation'}</div>
                </div>
                <button type="button" class="shrink-0 bg-white text-slate-900 font-bold text-xs px-3 py-1.5 rounded-lg shadow hover:bg-slate-100 transition">
                  ${cta.replace(/_/g, ' ')} &rarr;
                </button>
              </div>

              <!-- Primary Text -->
              <div class="p-3 text-[11px] text-slate-300 leading-relaxed border-t border-slate-800/80">
                <span class="font-bold text-white mr-1">${igHandle}</span>
                ${p.primaryText || 'Explore authentic festive fashion crafted by master artisans.'}
              </div>
            </div>
          </div>
        </div>
      `;
      return;
    }

    container.innerHTML = `
      ${stepsHeader}
      <div class="grid lg:grid-cols-3 gap-6 items-start">
        <div class="lg:col-span-2 bg-[#111b21] border border-[#2a3942] rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div class="flex items-start gap-3 border-b border-[#2a3942] pb-4">
            <span class="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-xs shadow shrink-0 mt-0.5">4</span>
            <div>
              <h2 class="text-base font-extrabold text-white">WhatsApp Conversation &amp; Icebreakers</h2>
              <p class="text-xs text-slate-400 mt-0.5">Configure pre-filled WhatsApp click message, automated greeting, and icebreaker workflow mappings.</p>
            </div>
          </div>

          <!-- 3-Step Sequence Roadmap Banner -->
          <div class="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div class="text-xs font-bold text-slate-200 flex items-center justify-between">
              <span class="flex items-center gap-1.5 text-emerald-400"><i class="fa-solid fa-arrows-split-up-and-left rotate-90"></i> Click-to-WhatsApp (CTWA) Conversation Flow</span>
              <span class="text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">Strict Sequence</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs pt-1">
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-emerald-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[10px] flex items-center justify-center">1</span>
                  Lead Ad Click
                </div>
                <div class="text-[11px] text-slate-300">Initial Pre-filled message sent by lead upon clicking the ad.</div>
              </div>
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-sky-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-sky-500/20 border border-sky-500/40 text-[10px] flex items-center justify-center">2</span>
                  Default Welcome
                </div>
                <div class="text-[11px] text-slate-300">Automated Greeting delivered immediately by default + 4 Icebreakers shown.</div>
              </div>
              <div class="bg-slate-900 border border-slate-800 rounded-lg p-2.5 space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-purple-400 text-[11px]">
                  <span class="w-4 h-4 rounded-full bg-purple-500/20 border border-purple-500/40 text-[10px] flex items-center justify-center">3</span>
                  Icebreaker Tap &amp; Flow
                </div>
                <div class="text-[11px] text-slate-300"><b>Then only</b> workflow journey starts after lead taps an icebreaker question.</div>
              </div>
            </div>
          </div>

          <!-- Step 1: Pre-filled message -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold flex items-center justify-center">1</span>
                Initial Pre-filled WhatsApp Message (Sent by lead upon ad click)
              </label>
              <span class="text-[10px] text-emerald-400 font-mono">Lead Outgoing Bubble</span>
            </div>
            <textarea rows="2" maxlength="300" onchange="ADS.plans['${ADS.stream}'].prefilledMessage = this.value; adsMarkDirty(); phoneReset(); phoneRender();" class="${ADS_INPUT} text-xs font-mono text-emerald-300">${esc(p.prefilledMessage || s.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!')}</textarea>
            <div class="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <i class="fa-brands fa-whatsapp text-emerald-400"></i> Rendered first as the lead's outgoing message bubble in the phone simulator upon clicking Meta Ad.
            </div>
          </div>

          <!-- Step 2: Greeting message -->
          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold flex items-center justify-center">2</span>
                Automated Greeting Message (Sent to lead immediately by default)
              </label>
              <span class="text-[10px] text-sky-400 font-mono">Default Welcome</span>
            </div>
            <textarea rows="2" maxlength="200" onchange="ADS.plans['${ADS.stream}'].greeting = this.value; adsMarkDirty(); phoneReset(); phoneRender();" class="${ADS_INPUT}">${esc(p.greeting)}</textarea>
            <div class="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <i class="fa-solid fa-robot text-sky-400"></i> Sent automatically by WhatsApp engine upon ad click. Guides the lead to tap one of the icebreakers below.
            </div>
          </div>

          <!-- Step 3: Icebreakers list -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-xs font-bold text-white flex items-center gap-1.5">
                  <span class="w-4 h-4 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold flex items-center justify-center">3</span>
                  Icebreaker Questions &amp; Workflow Mappings (${p.icebreakers.length}/4)
                </span>
                <div class="text-[11px] text-emerald-400/90 mt-0.5 flex items-center gap-1">
                  <i class="fa-solid fa-circle-check text-[10px]"></i> Then only workflow journey starts when lead taps an icebreaker question
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="openAllIcebreakersMatrixModal()" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-500/30 transition shadow-xs">
                  <i class="fa-solid fa-table-cells text-[10px]"></i> Full Mappings Matrix Preview
                </button>
                <button type="button" id="ads-add-ice" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1">
                  <i class="fa-solid fa-plus text-emerald-400"></i> Add Icebreaker
                </button>
              </div>
            </div>

            <div class="space-y-3">
              ${p.icebreakers.map((ice, i) => `
                <div class="border border-[#2a3942] rounded-xl p-3 bg-slate-950/60 space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                      <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold flex items-center justify-center">${i + 1}</span>
                      Question ${i + 1}
                    </span>
                    ${p.icebreakers.length > 1 ? `<button type="button" data-ice-delete="${i}" class="text-slate-500 hover:text-rose-400 p-1"><i class="fa-solid fa-trash-can text-xs"></i></button>` : ''}
                  </div>
                  <input data-ad-ice-text="${i}" value="${esc(ice.text)}" placeholder="Type question text..." class="${ADS_INPUT} text-xs font-medium" />
                  <div class="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <label class="block text-[10px] text-slate-400 mb-0.5">Workflow Template</label>
                      <select data-ad-ice-tpl="${i}" class="${ADS_INPUT} text-xs">
                        ${WORKFLOW_OPTIONS.map(opt => `<option value="${opt.code}" ${opt.code === ice.workflowTemplate ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-[10px] text-slate-400 mb-0.5">Workflow Block</label>
                      <select data-ad-ice-block="${i}" class="${ADS_INPUT} text-xs">
                        ${(WORKFLOW_OPTIONS.find(o => o.code === ice.workflowTemplate)?.blocks || WORKFLOW_OPTIONS[0].blocks).map(b => `<option value="${b.id}" ${b.id === ice.workflowBlock ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  ${renderWorkflowBlockPreviewHtml(ice.workflowTemplate, ice.workflowBlock, ADS.stream, i)}
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Wizard Action Bar -->
          <div class="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#2a3942]">
            <button type="button" data-wiz-step="3" class="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs px-5 py-2.5 rounded-xl transition flex items-center gap-1.5">
              <i class="fa-solid fa-arrow-left text-[10px]"></i> Back
            </button>
            <div class="flex items-center gap-2">
              <button type="button" id="wiz-demo-test" onclick="openDemoTestModal({ stream: ADS.stream, name: ADS.plans[ADS.stream].campaignName || 'Demo Campaign', dailyBudget: 500, durationDays: 7, platforms: ['WhatsApp', 'Instagram'] })" class="bg-[#005c4b] hover:bg-[#008069] text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition shadow flex items-center gap-1.5 border border-emerald-500/30">
                <i class="fa-solid fa-play text-[10px]"></i> Run Demo Test (1-2 Numbers)
              </button>
              <button type="button" id="wiz-save-campaign" class="bg-wa-green hover:bg-[#008069] text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow flex items-center gap-1.5">
                <i class="fa-solid fa-check text-[11px]"></i> Save Campaign Ad
              </button>
            </div>
          </div>
        </div>

        <!-- Phone Preview on the Right -->
        <div class="lg:sticky lg:top-[120px]">
          <div id="ads-phone"></div>
        </div>
      </div>
    `;
    phoneRender();
    return;
  }
}

async function handleSaveCampaignAdFromWizard() {
  const p = ADS.plans[ADS.stream];
  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
  const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (ADS.adDestination && ADS.adDestination !== 'click_to_whatsapp'));

  const directCta = document.getElementById('direct-cta-select')?.value;
  const directUrl = document.getElementById('direct-dest-url')?.value;

  const newCamp = {
    id: `camp_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
    name: p.campaignName || `${ADS.stream} Meta Ad`,
    stream: ADS.stream,
    adDestination: isDirectMeta ? (ADS.stream === 'LEADS' ? 'instant_lead_form' : ADS.stream === 'REELS' ? 'instagram_profile' : 'website') : (ADS.adDestination || 'click_to_whatsapp'),
    callToAction: directCta || p.callToAction || (isDirectMeta ? 'SHOP_NOW' : 'SEND_WHATSAPP_MESSAGE'),
    destinationUrl: directUrl || p.destinationUrl || (isDirectMeta ? 'https://smeram-naturals.in/product/hair-oil' : ''),
    objective: ADS.adObjective || (isDirectMeta ? 'Traffic' : 'Engagement'),
    performanceGoal: ADS.performanceGoal || (isDirectMeta ? 'Maximise number of link clicks' : 'Maximise number of conversations'),
    audienceType: p.audienceType || 'Public',
    customAudiences: p.customAudiences || null,
    locations: p.locations || 'India',
    dailyBudget: Number(p.dailyBudget || (isDirectMeta ? (ADS.stream === 'HAIR_OIL' ? 1000 : 500) : 500)),
    durationDays: Number(p.durationDays || (isDirectMeta ? 14 : 7)),
    platforms: (p.platforms && p.platforms.length) ? p.platforms : ['Instagram', 'Facebook'],
    headline: p.headline || (isDirectMeta ? 'Smeram Hair Oil - Sneha Kalka Drava Formulation' : 'Free Live HR Masterclass'),
    primaryText: p.primaryText || '',
    prefilledMessage: isDirectMeta ? '' : (p.prefilledMessage || ADS.data?.streams?.[ADS.stream]?.prefilledMessage || 'Hi, please register me!'),
    greeting: p.greeting || '',
    posterUrl: p.posterUrl || (isDirectMeta ? '/img/smeram/product-hair-oil.jpg' : '/img/poster-fresher-masterclass.svg'),
    posterVerticalUrl: p.posterVerticalUrl || (isDirectMeta ? '/img/smeram/product-hair-oil.jpg' : '/img/poster-fresher-reels-9x16.svg'),
    icebreakers: isDirectMeta ? [] : adsClone(p.icebreakers || []),
    status: 'DEMO_TESTED',
    createdAt: new Date().toISOString()
  };

  try {
    const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;
    const resp = await api(`/api/admin/ads/campaigns${tenantQuery}`, {
      method: 'POST',
      body: newCamp
    });
    ADS.campaigns = resp.campaigns || [];
    ADS.subtab = 'list';
    adsRender();
    toast(`Campaign Ad "${newCamp.name}" saved to list!`);
    const listEl = document.getElementById('ads-campaigns-section');
    if (listEl) listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast('Error saving campaign: ' + err.message, false);
  }
}

function adsRender() {
  const panel = document.getElementById('view-ads') || document.querySelector('[data-panel="ads"]');
  if (!panel || !ADS.data) return;
  const code = ADS.stream;
  const p = ADS.plans[code];
  const s = ADS.data.streams[code];
  const o = ADS.data.options;

  // Update Subtabs UI
  const subnav = document.getElementById('ads-sub-tabs');
  if (subnav) {
    subnav.querySelectorAll('[data-subtab]').forEach(btn => {
      const active = btn.dataset.subtab === (ADS.subtab || 'wizard');
      btn.className = active
        ? 'subtab-btn subtab-active'
        : 'subtab-btn';
    });
  }

  const streamBadgeEl = document.getElementById('camp-active-stream-badge');
  if (streamBadgeEl && ADS.data?.streams?.[ADS.stream]) {
    streamBadgeEl.textContent = ADS.data.streams[ADS.stream].name;
  }

  // Stream tabs inside detailed section
  $('#ads-stream-tabs').innerHTML = ADS.data.order
    .map((c) => `<button data-ad-stream="${c}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${c === code ? 'bg-emerald-600 text-white shadow' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}">${esc(ADS.data.streams[c].name)}</button>`)
    .join('');

  const total = (Number(p.dailyBudget) || 0) * (Number(p.durationDays) || 0);

  $('#ads-plan').innerHTML = `
    <div class="grid lg:grid-cols-3 gap-6 items-start">
      <!-- Left Column: Ad Settings -->
      <div class="lg:col-span-2 space-y-4 order-2 lg:order-1">
        ${adsSection(1, 'Campaign', `<div class="grid md:grid-cols-3 gap-3">
          ${adsField('Primary text (ad copy)', `<textarea data-ad="primaryText" rows="2" class="${ADS_INPUT}">${esc(p.primaryText)}</textarea>`, 'md:col-span-2')}
          ${adsField('Headline', adsInput('headline', p.headline, 'maxlength="60"'))}
          ${adsField('Campaign name', adsInput('campaignName', p.campaignName))}
          ${adsField('Ad objective', adsSelect('objective', p.objective, o.objectives))}
          ${adsField('Performance goal', adsSelect('performanceGoal', p.performanceGoal, o.goals))}
        </div>`, 'For Click-to-WhatsApp: objective <b>Engagement</b>, goal <b>Maximise number of conversations</b>.')}

        ${adsSection(2, 'Ad targeting &amp; audience', `
          <div class="flex flex-wrap gap-4 text-sm">${['Public', 'Custom / Lookalike'].map((t) => `<label class="flex items-center gap-2 cursor-pointer"><input type="radio" name="aud-${code}" data-ad="audienceType" value="${t}" ${p.audienceType === t ? 'checked' : ''} class="accent-emerald-500" /> ${t === 'Public' ? 'Public audience' : 'Custom or lookalike audience'}</label>`).join('')}</div>
          ${p.audienceType === 'Public' ? '' : '<div id="ads-audiences" class="space-y-3 pt-1"></div>'}
          <div class="grid md:grid-cols-4 gap-3 pt-1">
            ${adsField('Locations', adsInput('locations', p.locations), 'md:col-span-2')}
            ${adsField('Gender', adsSelect('gender', p.gender, ['All', 'Men', 'Women']))}
            ${adsField('Age', `<div class="flex items-center gap-1">${adsInput('ageMin', p.ageMin, 'type="number" min="18" max="65"')}<span class="text-slate-500">to</span>${adsInput('ageMax', p.ageMax, 'type="number" min="18" max="65"')}</div>`)}
          </div>
          <div class="flex flex-wrap gap-4 text-sm pt-1"><span class="text-xs text-slate-400 w-full font-medium">Platforms</span>${o.platforms.map((pl) => `<label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" data-ad-platform="${pl}" ${p.platforms.includes(pl) ? 'checked' : ''} class="accent-emerald-500" /> ${pl}</label>`).join('')}</div>`,
          'Start with a public audience. Once you have 100+ enrolled students, upload them as a custom audience and target a 1% lookalike.')}

        ${adsSection(3, 'Advanced targeting', `
          ${adsField('Interests', `<textarea data-ad="interests" rows="2" class="${ADS_INPUT}">${esc(p.interests)}</textarea>`)}
          ${adsField('Demographics', `<textarea data-ad="demographics" rows="2" class="${ADS_INPUT}">${esc(p.demographics)}</textarea>`)}
          ${adsField('Behaviors', `<textarea data-ad="behaviors" rows="2" placeholder="Optional" class="${ADS_INPUT}">${esc(p.behaviors)}</textarea>`)}
          <label class="flex items-center gap-2 text-sm pt-1 cursor-pointer"><input type="checkbox" data-ad="audienceExpansion" ${p.audienceExpansion ? 'checked' : ''} class="accent-emerald-500" /> Audience expansion
            <span class="text-xs text-slate-500">(off for the first test, so you learn which interests work)</span></label>`,
          'In AiSensy, type each item and press Enter to add it. Use the names Meta suggests as you type.')}

        ${adsSection(4, 'Ad budget', `<div class="grid md:grid-cols-3 gap-3 items-end">
          ${adsField('Daily budget (₹)', adsInput('dailyBudget', p.dailyBudget, 'type="number" min="100"'))}
          ${adsField('Run for (days)', adsInput('durationDays', p.durationDays, 'type="number" min="1" max="90"'))}
          <div class="text-sm text-slate-300 pb-2">Total: <b class="text-white text-base">₹${total.toLocaleString('en-IN')}</b></div>
        </div>`, 'Test with ₹500/day per program for 7 days, then move budget to the program with the lowest cost per registration.')}

        ${adsSection(5, 'Icebreakers &amp; Flow Routing', `
          <div class="grid md:grid-cols-2 gap-3">
            ${adsField('Icebreaker set name', adsInput('icebreakerName', p.icebreakerName))}
            ${adsField(`Greeting message <span data-ad-count="greeting" class="float-right text-slate-500">${p.greeting.length}/200</span>`, `<textarea data-ad="greeting" rows="2" maxlength="200" class="${ADS_INPUT}">${esc(p.greeting)}</textarea>`)}
          </div>

          <div class="space-y-3 pt-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-xs font-semibold text-slate-300">Icebreakers (lead options when WhatsApp chat opens)</div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="openAllIcebreakersMatrixModal()" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white px-2.5 py-1 rounded-lg flex items-center gap-1 border border-emerald-500/30 transition shadow-xs">
                  <i class="fa-solid fa-table-cells text-[10px]"></i> Full Mappings Matrix Preview
                </button>
                <div class="text-xs text-emerald-400 font-medium">${p.icebreakers.length}/4 configured</div>
              </div>
            </div>

            <div class="space-y-3" id="ads-ice-list">
              ${p.icebreakers.map((ice, i) => `
                <div class="border border-slate-800 rounded-xl p-3.5 bg-slate-950/40 space-y-3" data-ice-idx="${i}">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <span class="w-6 h-6 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center">${i + 1}</span>
                      <span class="text-xs font-semibold text-slate-200">Icebreaker Question</span>
                    </div>
                    <div class="flex items-center gap-2">
                      <button type="button" data-ice-preview="${i}" class="text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-md flex items-center gap-1.5 transition">
                        <i class="fa-solid fa-eye text-[11px]"></i> Workflow Preview
                      </button>
                      ${p.icebreakers.length > 1 ? `<button type="button" data-ice-delete="${i}" title="Delete icebreaker" class="text-slate-500 hover:text-rose-400 p-1 rounded transition"><i class="fa-solid fa-trash-can text-xs"></i></button>` : ''}
                    </div>
                  </div>

                  <div>
                    <div class="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span>Question text (tapped by lead in WhatsApp)</span>
                      <span data-ice-count="${i}">${ice.text.length}/80</span>
                    </div>
                    <input data-ad-ice-text="${i}" value="${esc(ice.text)}" maxlength="80" placeholder="e.g. I'm a fresher - register me for free HR webinar" class="${ADS_INPUT} font-medium" />
                  </div>

                  <div class="grid sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label class="block text-[11px] text-slate-400 mb-1 font-medium">Choose Workflow Template</label>
                      <select data-ad-ice-tpl="${i}" class="${ADS_INPUT} text-xs">
                        ${WORKFLOW_OPTIONS.map((opt) => `<option value="${opt.code}" ${opt.code === ice.workflowTemplate ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
                      </select>
                    </div>
                    <div>
                      <label class="block text-[11px] text-slate-400 mb-1 font-medium">Select Block (Choose Workflow Blocks)</label>
                      <select data-ad-ice-block="${i}" class="${ADS_INPUT} text-xs">
                        ${(WORKFLOW_OPTIONS.find((o) => o.code === ice.workflowTemplate)?.blocks || WORKFLOW_OPTIONS[0].blocks).map((b) => `<option value="${b.id}" ${b.id === ice.workflowBlock ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
                      </select>
                    </div>
                  </div>

                  ${renderWorkflowBlockPreviewHtml(ice.workflowTemplate, ice.workflowBlock, ADS.stream, i)}

                  <div data-ad-route="${i}" class="text-xs"></div>
                </div>
              `).join('')}
            </div>

            <div class="flex items-center justify-between gap-3 pt-1">
              <button type="button" id="ads-add-ice" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition ${p.icebreakers.length >= 4 ? 'opacity-50 cursor-not-allowed' : ''}" ${p.icebreakers.length >= 4 ? 'disabled' : ''}>
                <i class="fa-solid fa-plus text-emerald-400"></i> Add New Icebreaker (${p.icebreakers.length}/4 max)
              </button>
              <div class="text-[11px] text-slate-500 italic">Icebreaker phone preview updates immediately upon change</div>
            </div>
          </div>

          <div class="text-xs text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg p-3 space-y-1 mt-3">
            <div><b class="text-slate-200">Flow selection in AiSensy:</b> Meta allows 1-4 icebreakers per WhatsApp ad. The selected workflow template and starting block control the automated reply and tagging in the engine.</div>
            <div>In the AiSensy ad wizard, choose the matching flow template (or <span class="font-mono text-slate-300">RTA | Engine</span> tagging flow) so the lead is seamlessly captured.</div>
          </div>`, 'Configure icebreakers, choose workflow template and blocks. Test each in Phone Preview on the right.')}
      </div>

      <!-- Right Column: BOTH Phone Preview & Leads Box in a Sticky, Scrollable Container -->
      <div class="order-1 lg:order-2 lg:sticky lg:top-[120px] lg:max-h-[calc(100vh-140px)] lg:overflow-y-auto space-y-4 pr-1.5 custom-scrollbar">
        <!-- View Switcher -->
        <div class="bg-slate-900/90 border border-slate-800 rounded-xl p-1.5 flex items-center justify-between text-xs sticky top-0 bg-slate-950/95 backdrop-blur z-30 shadow">
          <div class="flex items-center gap-1.5 text-slate-300 font-semibold px-2">
            <i class="fa-solid fa-layer-group text-blue-400"></i>
            <span>Sidebar:</span>
          </div>
          <div class="flex gap-1" id="ads-view-tabs">
            <button type="button" data-right-view="both" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'both' || !ADS.rightView ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Both</button>
            <button type="button" data-right-view="phone" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'phone' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Phone</button>
            <button type="button" data-right-view="leads" class="px-2.5 py-1 rounded text-xs font-medium transition ${ADS.rightView === 'leads' ? 'bg-blue-600 text-white shadow' : 'text-slate-300 hover:bg-slate-800'}">Leads Box</button>
          </div>
        </div>

        <!-- Phone Simulator -->
        <div id="ads-phone" class="${ADS.rightView === 'leads' ? 'hidden' : ''}"></div>

        <!-- Leads Box -->
        <div id="ads-leads-box" class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3 text-sm shadow-xl ${ADS.rightView === 'phone' ? 'hidden' : ''}">
          <div class="flex items-center justify-between">
            <div class="font-semibold text-white flex items-center gap-2"><i class="fa-solid fa-users text-emerald-400"></i> Leads from this ad</div>
            <span class="text-[11px] bg-emerald-950 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">${esc(code)}</span>
          </div>
          <div class="text-xs text-slate-400">Program: <span class="text-slate-200 font-medium">${esc(s.program)}</span></div>
          <div class="text-xs text-slate-400">Next webinar: <span class="text-emerald-300 font-medium">${esc(s.nextWebinar)}</span></div>
          <div class="text-xs text-slate-400">Routing by ad set: ${s.adsetId ? `<span class="font-mono text-slate-200">${esc(s.adsetId)}</span>` : '<span class="text-amber-300">not set</span> (icebreakers and prefilled text route correctly)'}</div>
          <div class="text-xs text-slate-400">If you use a prefilled message instead of icebreakers:
            <div class="mt-1 bg-slate-950 border border-slate-800 rounded p-2 text-slate-200 text-xs">${esc(s.prefilledMessage)}</div>
          </div>
          <div class="text-xs text-slate-400">Journey and templates:</div>
          <ol class="text-xs text-slate-300 list-decimal list-inside space-y-1">
            <li>Invite or register (<span class="font-mono text-blue-300">${code === 'FRESHER' ? 'WF-03A' : code === 'EXPERIENCED' ? 'WF-03B' : 'WF-03C'}</span>)</li>
            <li>Confirmation + community link (<span class="font-mono text-blue-300">WF-05</span>)</li>
            <li>Reminders: 24 h, 2 h, 1 h, 15 min, live (<span class="font-mono text-blue-300">WF-06 to WF-10</span>)</li>
            <li>After the webinar: offer or next webinar (<span class="font-mono text-blue-300">WF-13A/B</span>)</li>
          </ol>
          <div class="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
            <button data-goto="editor" class="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5"><i class="fa-solid fa-pen-to-square"></i> Edit workflow templates</button>
            <button id="ads-copy" class="text-xs bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg text-white font-medium flex items-center gap-1.5"><i class="fa-solid fa-copy"></i> Copy for AiSensy</button>
          </div>
        </div>
      </div>
    </div>`;

  adsRenderRoutes();
  adsMarkDirty();
  phoneRender();
  if (p.audienceType !== 'Public') adsRenderAudiences();
  adsRenderCampaigns();
  adsRenderWizard();

  const wizEl = document.getElementById('ads-wizard-container');
  const campEl = document.getElementById('ads-campaigns-section');
  const detailedEl = document.getElementById('ads-detailed-section');
  const creativesEl = document.getElementById('ads-creatives-section');
  const balancerEl = document.getElementById('campaign-budget-balancer-card');
  const metaLoginEl = document.getElementById('meta-login-permissions-card');

  if (wizEl) wizEl.classList.add('hidden');
  if (campEl) campEl.classList.add('hidden');
  if (detailedEl) detailedEl.classList.add('hidden');
  if (creativesEl) creativesEl.classList.add('hidden');
  if (balancerEl) balancerEl.classList.add('hidden');
  if (metaLoginEl) metaLoginEl.classList.add('hidden');

  if (ADS.subtab === 'wizard') {
    if (wizEl) wizEl.classList.remove('hidden');
    if (campEl) campEl.classList.remove('hidden');
  } else if (ADS.subtab === 'list') {
    if (campEl) campEl.classList.remove('hidden');
  } else if (ADS.subtab === 'audiences' || ADS.subtab === 'detailed') {
    if (detailedEl) detailedEl.classList.remove('hidden');
  } else if (ADS.subtab === 'creatives') {
    if (creativesEl) creativesEl.classList.remove('hidden');
    adsRenderCreatives();
  } else if (ADS.subtab === 'balancer') {
    if (balancerEl) balancerEl.classList.remove('hidden');
  } else if (ADS.subtab === 'metalogin') {
    if (metaLoginEl) metaLoginEl.classList.remove('hidden');
  }
}

let adsRouteTimer = null;
function adsRenderRoutes() {
  const p = ADS.plans[ADS.stream];
  (p.icebreakers || []).forEach(async (ice, i) => {
    const el = document.querySelector(`[data-ad-route="${i}"]`);
    if (!el) return;
    const text = ice.text;
    if (!text) {
      el.innerHTML = '<span class="text-slate-600 text-[11px]">Type question above to check route</span>';
      return;
    }
    const cacheKey = `${text}::${ice.workflowTemplate}::${ice.workflowBlock}`;
    if (!ADS.routes[cacheKey]) {
      ADS.routes[cacheKey] = await api('/api/admin/ads/route', {
        method: 'POST',
        body: { text, workflowTemplate: ice.workflowTemplate, workflowBlock: ice.workflowBlock },
      }).catch(() => null);
    }
    const r = ADS.routes[cacheKey];
    if (!r || el.closest('[data-panel]')?.classList.contains('hidden')) return;
    const wrong = r.stream && r.stream !== ADS.stream;
    const steps = (r.steps || []).map((st) => `<span class="font-mono text-emerald-400 font-semibold">${esc(st.code)}</span> <span class="text-slate-400 font-mono text-[11px]">(${esc(st.template)})</span>`).join(' <span class="text-slate-600">&rarr;</span> ');
    el.innerHTML = `
      <div class="flex items-center justify-between text-xs pt-1.5 border-t border-slate-800/60 mt-1">
        <div class="flex items-center gap-1.5 min-w-0">
          <i class="fa-solid fa-arrow-turn-down-right ${r.warn || wrong ? 'text-amber-400' : 'text-emerald-400'} text-[11px]"></i>
          <span class="${r.warn || wrong ? 'text-amber-300' : 'text-slate-300'} truncate">${esc(r.label)}</span>
        </div>
        <div class="text-[11px] text-slate-400 shrink-0 ml-2">Steps: ${steps || 'none'}</div>
      </div>`;
  });
}

function adsCopyText() {
  const p = ADS.plans[ADS.stream];
  const s = ADS.data.streams[ADS.stream];
  const iceStrings = p.icebreakers
    .filter((x) => (typeof x === 'object' ? x.text : x))
    .map((x, i) => {
      if (typeof x === 'object') {
        return `Icebreaker ${i + 1}: ${x.text} [Workflow: ${x.workflowTemplate || '-'}, Block: ${x.workflowBlock || '-'}]`;
      }
      return `Icebreaker ${i + 1}: ${x}`;
    });

  return [
    `AiSensy > WhatsApp Ads > Create new ad > Click to WhatsApp - ${s.name}`,
    '',
    `Campaign name: ${p.campaignName}`,
    `Ad objective: ${p.objective}`,
    `Performance goal: ${p.performanceGoal}`,
    `Primary text: ${p.primaryText}`,
    `Headline: ${p.headline}`,
    '',
    `Audience: ${p.audienceType === 'Public' ? 'Public audience' : `Custom / lookalike: ${adsAudienceLabels().join('; ') || '(none selected)'}`}`,
    `Locations: ${p.locations}`,
    `Gender: ${p.gender}`,
    `Age: ${p.ageMin}-${p.ageMax}`,
    `Platforms: ${p.platforms.join(', ')}`,
    '',
    `Interests: ${p.interests}`,
    `Demographics: ${p.demographics}`,
    `Behaviors: ${p.behaviors || '-'}`,
    `Audience expansion: ${p.audienceExpansion ? 'On' : 'Off'}`,
    '',
    `Daily budget: ₹${p.dailyBudget} for ${p.durationDays} days (total ₹${p.dailyBudget * p.durationDays})`,
    '',
    `Icebreaker set name: ${p.icebreakerName}`,
    `Greeting message: ${p.greeting}`,
    ...iceStrings,
    'AiSensy flow for each icebreaker: select the flow template & block listed above (or RTA | Engine tag flow)',
  ].join('\n');
}

function adsBind() {
  if (ADS.bound) return;
  ADS.bound = true;
  const panel = document.getElementById('view-ads') || document.querySelector('[data-panel="ads"]');

  panel.addEventListener('input', (e) => {
    const el = e.target;
    const p = ADS.plans[ADS.stream];
    if (el.id === 'wiz-aud-search') {
      const q = el.value.toLowerCase().trim();
      document.querySelectorAll('.wiz-aud-item').forEach((item) => {
        const name = (item.dataset.audName || '').toLowerCase();
        const type = (item.dataset.audType || '').toLowerCase();
        const phone = (item.dataset.audPhone || '').toLowerCase();
        const match = !q || name.includes(q) || type.includes(q) || phone.includes(q);
        item.style.display = match ? '' : 'none';
      });
      return;
    }
    if (el.dataset.adIceText !== undefined) {
      const idx = Number(el.dataset.adIceText);
      p.icebreakers[idx].text = el.value;
      const counter = document.querySelector(`[data-ice-count="${idx}"]`);
      if (counter) counter.textContent = `${el.value.length}/80`;
      adsMarkDirty();
      clearTimeout(adsRouteTimer);
      adsRouteTimer = setTimeout(adsRenderRoutes, 400);
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
    } else if (el.dataset.ad && el.type !== 'checkbox' && el.type !== 'radio' && el.tagName !== 'SELECT') {
      p[el.dataset.ad] = el.type === 'number' ? Number(el.value) : el.value;
      const counter = document.querySelector(`[data-ad-count="${el.dataset.ad}"]`);
      if (counter) counter.textContent = `${el.value.length}/200`;
      adsMarkDirty();
      if (['greeting', 'headline', 'primaryText'].includes(el.dataset.ad)) {
        if (PHONE.log.length <= 2) phoneReset();
        phoneRender();
      }
    }
  });

  panel.addEventListener('change', async (e) => {
    const el = e.target;
    const p = ADS.plans[ADS.stream];
    if (el.classList.contains('wiz-aud-checkbox')) {
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    if (el.dataset.aud !== undefined || el.id === 'ads-aud-select-all') return;
    if (el.dataset.adIceTpl !== undefined) {
      const idx = Number(el.dataset.adIceTpl);
      p.icebreakers[idx].workflowTemplate = el.value;
      const opt = WORKFLOW_OPTIONS.find((o) => o.code === el.value);
      p.icebreakers[idx].workflowBlock = opt?.blocks[0]?.id || '';
      adsMarkDirty();
      adsRender();
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
      return;
    }
    if (el.dataset.adIceBlock !== undefined) {
      const idx = Number(el.dataset.adIceBlock);
      p.icebreakers[idx].workflowBlock = el.value;
      adsMarkDirty();
      adsRenderRoutes();
      adsRender();
      if (PHONE.log.length <= 2) phoneReset();
      phoneRender();
      return;
    }
    if (el.id === 'wiz-poster-file-input' && el.files?.[0]) {
      try {
        toast('Uploading creative poster…');
        const url = await uploadPosterImageFile(el.files[0]);
        ADS.plans[ADS.stream].posterUrl = url;
        adsMarkDirty();
        adsRenderWizard();
        phoneRender();
        toast('Custom Creative Poster uploaded and applied!');
      } catch (err) {
        toast('Upload failed: ' + err.message, false);
      }
      return;
    }
    if (el.dataset.adPlatform) {
      p.platforms = ADS.data.options.platforms.filter((pl) => panel.querySelector(`[data-ad-platform="${pl}"]`).checked);
    } else if (el.dataset.ad && el.type === 'checkbox') {
      p[el.dataset.ad] = el.checked;
    } else if (el.dataset.ad && (el.type === 'radio' || el.tagName === 'SELECT')) {
      p[el.dataset.ad] = el.value;
      if (el.type === 'radio') return adsRender();
    }
    adsMarkDirty();
    if (el.type === 'number') adsRender();
  });

  panel.addEventListener('click', async (e) => {
    const testIceBtn = e.target.closest('[data-test-ice-phone]');
    if (testIceBtn) {
      const idx = Number(testIceBtn.dataset.testIcePhone);
      phoneReset();
      PHONE.screen = 'chat';
      phoneRender();
      await phoneWait(300);
      await phoneTapIcebreaker(idx);
      toast(`Simulating Icebreaker #${idx + 1} in Phone Preview`);
      return;
    }
    const presetBtn = e.target.closest('[data-poster-preset]');
    if (presetBtn) {
      ADS.plans[ADS.stream].posterUrl = presetBtn.dataset.posterPreset;
      adsMarkDirty();
      adsRenderWizard();
      phoneRender();
      toast('Masterclass Creative Poster template applied!');
      return;
    }
    if (e.target.closest('#wiz-btn-trigger-upload') || e.target.closest('#wiz-btn-upload-file')) {
      const fi = document.getElementById('wiz-poster-file-input');
      if (fi) fi.click();
      return;
    }
    if (e.target.closest('#wiz-apply-poster-url')) {
      const urlInp = document.getElementById('wiz-poster-url-input');
      if (urlInp && urlInp.value.trim()) {
        ADS.plans[ADS.stream].posterUrl = urlInp.value.trim();
        adsMarkDirty();
        adsRenderWizard();
        phoneRender();
        toast('Creative Poster URL applied!');
      }
      return;
    }
    if (e.target.closest('#wiz-btn-open-designer') || e.target.closest('#wiz-btn-open-designer-2')) {
      openPosterDesignerModal();
      return;
    }
    if (e.target.closest('#wiz-aud-select-all')) {
      document.querySelectorAll('.wiz-aud-item').forEach((item) => {
        if (item.style.display !== 'none') {
          const cb = item.querySelector('.wiz-aud-checkbox');
          if (cb) cb.checked = true;
        }
      });
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    if (e.target.closest('#wiz-aud-clear-all')) {
      document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
        cb.checked = false;
      });
      ADS.plans[ADS.stream].customAudiences = '';
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    const removePillBtn = e.target.closest('.wiz-aud-remove-pill');
    if (removePillBtn) {
      const nameToRemove = removePillBtn.dataset.audRemove;
      document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
        if (cb.value === nameToRemove) cb.checked = false;
      });
      const checkedBoxes = Array.from(document.querySelectorAll('.wiz-aud-checkbox:checked'));
      const selectedNames = checkedBoxes.map((cb) => cb.value.trim()).filter(Boolean);
      ADS.plans[ADS.stream].customAudiences = selectedNames.join(', ');
      adsMarkDirty();
      updateWizAudiencePills();
      adsRenderAudiences();
      return;
    }
    const subBtn = e.target.closest('[data-subtab]');
    if (subBtn) {
      ADS.subtab = subBtn.dataset.subtab;
      return adsRender();
    }
    const destCard = e.target.closest('[data-wiz-dest]');
    if (destCard) {
      ADS.adDestination = destCard.dataset.wizDest;
      return adsRenderWizard();
    }
    const stepBtn = e.target.closest('[data-wiz-step]');
    if (stepBtn) {
      ADS.wizardStep = Number(stepBtn.dataset.wizStep);
      return adsRenderWizard();
    }
    const wizStreamCard = e.target.closest('[data-wiz-stream]');
    if (wizStreamCard) {
      ADS.stream = wizStreamCard.dataset.wizStream;
      return adsRender();
    }
    const wizSave = e.target.closest('#wiz-save-campaign');
    if (wizSave) {
      e.preventDefault();
      await handleSaveCampaignAdFromWizard();
      return;
    }
    if (e.target.closest('#ads-save-campaign') || e.target.closest('#ads-btn-new-camp')) {
      ADS.subtab = 'wizard';
      ADS.wizardStep = 1;
      adsRender();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const tab = e.target.closest('[data-ad-stream]');
    if (tab) {
      ADS.stream = tab.dataset.adStream;
      return adsRender();
    }
    const rightTab = e.target.closest('[data-right-view]');
    if (rightTab) {
      ADS.rightView = rightTab.dataset.rightView;
      return adsRender();
    }
    const icePrev = e.target.closest('[data-ice-preview]');
    if (icePrev) {
      const idx = Number(icePrev.dataset.icePreview);
      const codeToPreview = ADS.plans[ADS.stream].icebreakers[idx]?.workflowTemplate || defaultWfForStream[ADS.stream];
      if (typeof window.openWorkflowPreview === 'function') {
        window.openWorkflowPreview(codeToPreview);
      } else if (typeof openWorkflowPreview === 'function') {
        openWorkflowPreview(codeToPreview);
      }
      return;
    }
    const iceDel = e.target.closest('[data-ice-delete]');
    if (iceDel) {
      const idx = Number(iceDel.dataset.iceDelete);
      ADS.plans[ADS.stream].icebreakers.splice(idx, 1);
      if (!ADS.plans[ADS.stream].icebreakers.length) ADS.plans[ADS.stream].icebreakers.push(normalizeIceItem('', ADS.stream));
      adsMarkDirty();
      adsRender();
      phoneReset();
      phoneRender();
      return;
    }
    if (e.target.closest('#ads-add-ice')) {
      if (ADS.plans[ADS.stream].icebreakers.length < 4) {
        ADS.plans[ADS.stream].icebreakers.push(normalizeIceItem('', ADS.stream));
        adsMarkDirty();
        adsRender();
        phoneReset();
        phoneRender();
      }
      return;
    }
    const campLaunch = e.target.closest('[data-camp-launch]');
    if (campLaunch) {
      const campId = campLaunch.dataset.campLaunch;
      const urlParams = new URLSearchParams(window.location.search);
      const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
      const origHtml = campLaunch.innerHTML;
      campLaunch.disabled = true;
      campLaunch.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deploying...';
      api(`/api/admin/ads/campaigns/${campId}/launch?tenant=${encodeURIComponent(curTenant)}`, { method: 'POST' })
        .then((res) => {
          toast(`🚀 Campaign "${res.campaign?.name || campId}" launched live on Meta Marketing API!`);
          return loadAds();
        })
        .catch((err) => {
          toast(`Meta launch error: ${err.message}`, false);
          campLaunch.disabled = false;
          campLaunch.innerHTML = origHtml;
        });
      return;
    }
    const campTest = e.target.closest('[data-camp-test]');
    if (campTest) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campTest.dataset.campTest);
      if (camp) openDemoTestModal(camp);
      return;
    }
    const campEdit = e.target.closest('[data-camp-edit]');
    if (campEdit) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campEdit.dataset.campEdit);
      if (camp) openCampaignAdModal(camp);
      return;
    }
    const campCopy = e.target.closest('[data-camp-copy]');
    if (campCopy) {
      const camp = (ADS.campaigns || []).find((c) => c.id === campCopy.dataset.campCopy);
      if (camp) {
        try {
          const iceStr = (camp.icebreakers || []).map((x, i) => `Icebreaker ${i + 1}: ${x.text || x}`).join('\n');
          const txt = [
            `Campaign Name: ${camp.name}`,
            `Stream: ${ADS.data?.streams?.[camp.stream]?.name || camp.stream}`,
            `Target Audience: ${camp.customAudiences || 'Public'}`,
            `Budget: ₹${camp.dailyBudget}/day for ${camp.durationDays} days`,
            `Platforms: ${(camp.platforms || []).join(', ')}`,
            `Headline: ${camp.headline}`,
            `Primary Text: ${camp.primaryText}`,
            `Greeting: ${camp.greeting}`,
            iceStr,
          ].join('\n');
          await navigator.clipboard.writeText(txt);
          toast('Campaign details copied. Paste next to AiSensy ad wizard.');
        } catch (err) {
          toast('Copy failed', false);
        }
      }
      return;
    }
    const campDel = e.target.closest('[data-camp-delete]');
    if (campDel) {
      if (!confirm('Delete this Campaign Ad from the list?')) return;
      try {
        const r = await api(`/api/admin/ads/campaigns/${campDel.dataset.campDelete}`, { method: 'DELETE' });
        ADS.campaigns = r.campaigns;
        adsRenderCampaigns();
        toast('Campaign Ad deleted.');
      } catch (err) {
        toast(err.message, false);
      }
      return;
    }
    if (e.target.closest('#ads-btn-new-camp')) {
      openCampaignAdModal();
      return;
    }
    if (e.target.closest('#ads-copy')) {
      try {
        await navigator.clipboard.writeText(adsCopyText());
        toast('Ad setup copied. Paste it next to the AiSensy wizard.');
      } catch (err) {
        toast('Copy failed. Select and copy the text manually.', false);
      }
    }
  });

  const demoTopBtn = $('#ads-open-demo');
  if (demoTopBtn) demoTopBtn.onclick = () => openDemoTestModal(ADS.stream);

  const saveCampBtn = $('#ads-save-campaign');
  if (saveCampBtn) {
    saveCampBtn.onclick = () => openCampaignAdModal();
  }

  $('#ads-save').onclick = async () => {
    const plans = adsClone(ADS.plans);
    for (const p of Object.values(plans)) {
      p.icebreakers = (p.icebreakers || []).map((x) => normalizeIceItem(x)).filter((x) => x.text);
    }
    try {
      const r = await api('/api/admin/ads', { method: 'PUT', body: plans });
      ADS.data.plans = adsPad(r.plans);
      ADS.plans = adsClone(ADS.data.plans);
      adsRender();
      toast('Ad plans saved.');
    } catch (err) {
      toast(err.message, false);
    }
  };

  $('#ads-reset').onclick = () => {
    if (!confirm(`Reset the ${ADS.data.streams[ADS.stream].name} ad plan to recommended settings?`)) return;
    ADS.plans[ADS.stream] = adsClone(ADS.data.defaults[ADS.stream]);
    adsRender();
  };
}

async function openCampaignAdModal(campToEdit = null) {
  const dialog = document.getElementById('ads-camp-edit-dialog');
  const body = document.getElementById('ads-camp-edit-body');
  if (!dialog || !body) return;

  const isEdit = Boolean(campToEdit && campToEdit.id);
  const streamKey = (campToEdit?.stream && ['FRESHER', 'EXPERIENCED', 'SENIOR'].includes(campToEdit.stream))
    ? campToEdit.stream
    : (['FRESHER', 'EXPERIENCED', 'SENIOR'].includes(ADS.stream) ? ADS.stream : 'FRESHER');

  const currentPlan = ADS.plans?.[streamKey] || ADS.data?.plans?.[streamKey] || {};

  const camp = isEdit ? adsClone(campToEdit) : {
    id: `camp_${streamKey.toLowerCase()}_${Date.now()}`,
    name: `${ADS.data?.streams?.[streamKey]?.name || streamKey} - ${currentPlan.customAudiences || 'Custom Lookalike Campaign Ad'}`,
    stream: streamKey,
    audienceType: currentPlan.audienceType || 'Custom / Lookalike',
    customAudiences: currentPlan.customAudiences || '',
    dailyBudget: currentPlan.dailyBudget || 500,
    durationDays: currentPlan.durationDays || 7,
    platforms: currentPlan.platforms ? [...currentPlan.platforms] : ['Instagram', 'Facebook'],
    headline: currentPlan.headline || 'Free HR Career Webinar',
    primaryText: currentPlan.primaryText || '',
    prefilledMessage: (campToEdit && campToEdit.prefilledMessage) || currentPlan.prefilledMessage || ADS.data?.streams?.[streamKey]?.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!',
    greeting: currentPlan.greeting || '',
    icebreakers: adsClone(currentPlan.icebreakers || []),
  };

  await adsLoadAudiences();
  const audList = ADS.audiences?.audiences || [];
  let campSelectedAuds = String(camp.customAudiences || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (campSelectedAuds.length === 0 && audList.length > 0 && camp.audienceType !== 'Public') {
    campSelectedAuds = [audList[0].name];
    camp.customAudiences = audList[0].name;
  }
  const campSelectedSet = new Set(campSelectedAuds);

  const renderIcebreakersList = (ices) => {
    if (!ices.length) {
      return `<div class="text-xs text-slate-500 italic p-3 border border-slate-800 rounded-lg text-center">No icebreakers added yet. Click "+ Add Icebreaker" below.</div>`;
    }
    return ices.map((ice, i) => `
      <div class="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2" data-ice-item="${i}">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <span class="w-5 h-5 rounded-full bg-slate-800 text-slate-300 text-[11px] flex items-center justify-center font-bold">${i + 1}</span>
            <span>Icebreaker Question ${i + 1}</span>
          </span>
          <button type="button" data-ice-del="${i}" class="text-slate-500 hover:text-rose-400 text-xs p-1 transition" title="Remove question">&times; Remove</button>
        </div>
        <input class="${ADS_INPUT} text-xs font-medium" data-ice-field="text" value="${esc(ice.text || '')}" placeholder="e.g. When is the next webinar?" required />
        <div class="grid sm:grid-cols-2 gap-2 text-xs">
          <div>
            <label class="block text-[11px] text-slate-400 mb-0.5">Workflow Template (Engine Journey)</label>
            <select class="${ADS_INPUT} text-xs" data-ice-field="workflowTemplate">
              <option value="WF-03A" ${ice.workflowTemplate === 'WF-03A' ? 'selected' : ''}>WF-03A: Fresher Webinar Invite</option>
              <option value="WF-03B" ${ice.workflowTemplate === 'WF-03B' ? 'selected' : ''}>WF-03B: Experienced TA Webinar Invite</option>
              <option value="WF-03C" ${ice.workflowTemplate === 'WF-03C' ? 'selected' : ''}>WF-03C: Senior 7+ Leadership Masterclass</option>
              <option value="WF-02" ${ice.workflowTemplate === 'WF-02' ? 'selected' : ''}>WF-02: Program Menu &amp; Qualification</option>
              <option value="WF-05" ${ice.workflowTemplate === 'WF-05' ? 'selected' : ''}>WF-05: Confirmation &amp; Community</option>
              <option value="WF-19" ${ice.workflowTemplate === 'WF-19' ? 'selected' : ''}>WF-19: Counsellor Live Handoff</option>
              <option value="WF-20" ${ice.workflowTemplate === 'WF-20' ? 'selected' : ''}>WF-20: Opt-out</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-0.5">Workflow Block</label>
            <select class="${ADS_INPUT} text-xs" data-ice-field="workflowBlock">
              <option value="direct_register" ${ice.workflowBlock === 'direct_register' ? 'selected' : ''}>direct_register (Immediate RSVP)</option>
              <option value="webinar_details" ${ice.workflowBlock === 'webinar_details' ? 'selected' : ''}>webinar_details (Agenda &amp; Register button)</option>
              <option value="program_overview" ${ice.workflowBlock === 'program_overview' ? 'selected' : ''}>program_overview (Curriculum &amp; Fee)</option>
              <option value="counsellor_handoff" ${ice.workflowBlock === 'counsellor_handoff' ? 'selected' : ''}>counsellor_handoff (Human agent handoff)</option>
            </select>
          </div>
        </div>
      </div>
    `).join('');
  };

  const platformsList = ['Instagram', 'Facebook', 'Audience Network', 'Messenger'];

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 font-bold text-sm flex items-center justify-center border border-blue-500/30">
            <i class="fa-solid ${isEdit ? 'fa-pen-to-square' : 'fa-plus'}"></i>
          </span>
          <span class="font-semibold text-white text-base">${isEdit ? 'Edit Campaign Ad' : 'Create New Campaign Ad'}</span>
          <span id="camp-modal-stream-pill" class="text-xs px-2.5 py-0.5 rounded-full font-semibold border ${streamKey === 'FRESHER' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800' : streamKey === 'EXPERIENCED' ? 'bg-blue-950/80 text-blue-300 border-blue-800' : 'bg-violet-950/80 text-violet-300 border-violet-800'}">
            ${esc(streamKey)}
          </span>
        </div>
        <p class="text-xs text-slate-400 mt-1">
          Configure Click-to-WhatsApp ad details. Saved ads appear in your Campaign Ads List below and can be demo tested or exported.
        </p>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white p-1 text-lg leading-none">&times;</button>
    </div>

    <!-- Alert banner for strict 3-stream validation & errors -->
    <div id="camp-modal-alert" class="hidden text-xs bg-rose-950/60 border border-rose-800 text-rose-300 p-3 rounded-xl flex items-start gap-2.5 shadow-sm">
      <i class="fa-solid fa-triangle-exclamation text-rose-400 text-sm mt-0.5 shrink-0"></i>
      <div id="camp-modal-alert-msg" class="leading-relaxed font-medium"></div>
    </div>

    <form id="camp-modal-form" class="space-y-4 pt-1">
      <!-- 1. Campaign Name & Workstream Selection -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label class="block text-xs text-slate-300 font-medium mb-1">
            Campaign Ad Name <span class="text-rose-400">*</span>
          </label>
          <input id="camp-modal-name" value="${esc(camp.name)}" required class="${ADS_INPUT} text-xs font-semibold" placeholder="e.g. Fresher - Customer Test Audience Ad" />
        </div>

        <div class="sm:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <label class="block text-xs text-slate-300 font-medium">
              <i class="fa-solid fa-layer-group text-blue-400 mr-1"></i> Target Workstream / Program <span class="text-rose-400">*</span>
            </label>
            <span class="text-[11px] text-emerald-400 font-mono"><i class="fa-solid fa-shield-halved mr-0.5"></i> Strict 3 Workstreams Only</span>
          </div>
          <select id="camp-modal-stream" class="${ADS_INPUT} text-xs font-semibold" required>
            <option value="FRESHER" ${camp.stream === 'FRESHER' ? 'selected' : ''}>FRESHER &mdash; Fresher HR &amp; Recruitment Program (0-2 yrs)</option>
            <option value="EXPERIENCED" ${camp.stream === 'EXPERIENCED' ? 'selected' : ''}>EXPERIENCED &mdash; Experienced TA Program (2-6 yrs)</option>
            <option value="SENIOR" ${camp.stream === 'SENIOR' ? 'selected' : ''}>SENIOR &mdash; Senior 7+ Leadership &amp; Interview Program (7+ yrs)</option>
          </select>
          <p class="text-[11px] text-slate-400 mt-1">
            Must strictly belong to one of the 3 RTA programs. Changing workstream auto-aligns routing templates and webinar invites.
          </p>
        </div>
      </div>

      <!-- 2. Target Audience (Public or Custom/Lookalike) -->
      <div class="p-3 bg-slate-950/60 border border-slate-800 rounded-xl space-y-2.5">
        <div class="flex items-center justify-between flex-wrap gap-2">
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-slate-300"><i class="fa-solid fa-users text-emerald-400 mr-1"></i> Target Audience</span>
            <span class="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
              <i class="fa-solid fa-square-check mr-1 text-[11px]"></i> Multiple Checkbox Options
            </span>
          </div>
          <span class="text-[11px] text-slate-400 font-mono">AiSensy &amp; Meta targeting</span>
        </div>
        <div class="flex items-center gap-4 text-xs">
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="camp-modal-aud-type" value="Public" ${camp.audienceType === 'Public' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Public Audience</span>
          </label>
          <label class="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="camp-modal-aud-type" value="Custom / Lookalike" ${camp.audienceType !== 'Public' ? 'checked' : ''} class="accent-emerald-500" />
            <span>Custom or Lookalike Audience</span>
          </label>
        </div>

        <div id="camp-modal-custom-aud-box" class="${camp.audienceType === 'Public' ? 'hidden' : ''} pt-1 space-y-2.5">
          <div class="flex items-center justify-between flex-wrap gap-2 text-xs">
            <label class="text-[11px] text-slate-300 font-medium">Select AiSensy Target Audiences (Multiple Options):</label>
            <div class="flex items-center gap-2">
              <span id="camp-modal-aud-count" class="text-emerald-400 text-[11px] font-mono font-semibold bg-emerald-950/60 border border-emerald-900/60 px-2 py-0.5 rounded-md">
                ${campSelectedAuds.length} audience${campSelectedAuds.length === 1 ? '' : 's'} selected
              </span>
              <span class="text-slate-400 text-[11px] font-mono">(${audList.length} lists)</span>
            </div>
          </div>

          <!-- Quick Search & Select All / Clear All Toolbar -->
          <div class="flex items-center gap-2">
            <div class="relative flex-1">
              <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-500 text-xs"></i>
              <input type="text" id="camp-modal-aud-search" placeholder="Search target audiences by name, type, phone..." class="w-full bg-[#202c33] border border-[#2a3942] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition" />
            </div>
            <button type="button" id="camp-modal-aud-select-all" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1">
              <i class="fa-solid fa-check-double text-[11px] text-emerald-400"></i> Select All
            </button>
            <button type="button" id="camp-modal-aud-clear-all" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1.5 rounded-lg border border-slate-700 whitespace-nowrap transition flex items-center gap-1">
              <i class="fa-solid fa-xmark text-[11px] text-rose-400"></i> Clear
            </button>
          </div>

          <!-- Checkbox List -->
          <div id="camp-modal-aud-list" class="max-h-56 overflow-y-auto space-y-1.5 p-2 bg-[#202c33]/70 border border-[#2a3942] rounded-xl custom-scrollbar">
            ${audList.length === 0 ? `
              <div class="p-3 text-center text-xs text-slate-400">No AiSensy custom audiences loaded.</div>
            ` : audList.map((a) => {
              const isChecked = campSelectedSet.has(a.name) || campSelectedSet.has(a.id);
              return `
                <label class="camp-modal-aud-item flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition border ${isChecked ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-slate-900/50 border-slate-800 hover:bg-slate-800/60 hover:border-slate-700'}" data-aud-name="${esc(a.name)}" data-aud-type="${esc(a.type || '')}" data-aud-phone="${esc(a.contactNumbers || '')}">
                  <input type="checkbox" name="camp-modal-aud-cb" class="camp-modal-aud-cb mt-0.5 accent-emerald-500 rounded cursor-pointer w-4 h-4 shrink-0" value="${esc(a.name)}" ${isChecked ? 'checked' : ''} />
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <span class="text-xs font-semibold text-white truncate">${esc(a.name)}</span>
                      <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono shrink-0">${esc(a.type || 'Custom')}</span>
                    </div>
                    <div class="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 flex-wrap font-mono">
                      <span class="text-emerald-400"><i class="fa-solid fa-users text-[10px]"></i> Size: ${a.size || 0}</span>
                      ${a.contactNumbers ? `<span class="text-slate-300 truncate"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</span>` : ''}
                      ${a.id ? `<span class="text-slate-500 text-[10px]">ID: ${esc(a.id)}</span>` : ''}
                    </div>
                  </div>
                </label>
              `;
            }).join('')}
          </div>

          <!-- Selected Audiences Badges / Pills -->
          <div class="pt-0.5 space-y-1">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-slate-400">Selected Audiences:</span>
              <button type="button" id="camp-modal-edit-aud-btn" class="text-blue-400 hover:text-blue-300 transition flex items-center gap-1">
                <i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit Audience Details &amp; Contacts
              </button>
            </div>
            <div id="camp-modal-selected-pills" class="flex flex-wrap gap-1.5">
              ${campSelectedAuds.length === 0 ? `
                <span class="text-xs text-slate-500 italic">No audience selected yet (check one or more above).</span>
              ` : campSelectedAuds.map((name) => `
                <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
                  <span>${esc(name)}</span>
                  <button type="button" class="camp-modal-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
                </span>
              `).join('')}
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Budget, Duration & Platforms -->
      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Daily Budget (₹ / day) <span class="text-rose-400">*</span></label>
          <input type="number" id="camp-modal-budget" value="${camp.dailyBudget || 500}" min="100" step="50" required class="${ADS_INPUT} text-xs font-mono" />
          <p class="text-[11px] text-slate-500 mt-0.5">Minimum ₹100/day for Meta ads.</p>
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Duration (Days)</label>
          <input type="number" id="camp-modal-duration" value="${camp.durationDays || 7}" min="1" max="90" required class="${ADS_INPUT} text-xs font-mono" />
          <p class="text-[11px] text-slate-500 mt-0.5">Recommended 7-14 days per test.</p>
        </div>

        <div class="sm:col-span-2">
          <label class="block text-xs text-slate-300 font-medium mb-1.5">Platforms <span class="text-rose-400">*</span></label>
          <div class="flex flex-wrap items-center gap-3 text-xs">
            ${platformsList.map((plat) => `
              <label class="flex items-center gap-1.5 bg-slate-950/60 border border-slate-800 px-2.5 py-1.5 rounded-lg cursor-pointer hover:border-slate-700 transition">
                <input type="checkbox" name="camp-modal-platforms" value="${plat}" ${(camp.platforms || []).includes(plat) ? 'checked' : ''} class="accent-emerald-500" />
                <span>${plat}</span>
              </label>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- 4. Ad Creative Copy -->
      <div class="space-y-2.5">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Ad Headline (Max 60 chars) <span class="text-rose-400">*</span></label>
          <input id="camp-modal-headline" value="${esc(camp.headline || '')}" maxlength="60" required class="${ADS_INPUT} text-xs" placeholder="e.g. Free HR Career Webinar for Freshers" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Primary Text (Ad Body Copy) <span class="text-rose-400">*</span></label>
          <textarea id="camp-modal-primary" rows="3" required class="${ADS_INPUT} text-xs" placeholder="Describe the webinar offer and hook">${esc(camp.primaryText || '')}</textarea>
        </div>
      </div>

      <!-- 5. WhatsApp Pre-filled, Greeting & Icebreakers -->
      <div class="space-y-2.5 border-t border-slate-800 pt-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1 flex items-center justify-between">
            <span class="flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold inline-flex items-center justify-center">1</span>
              <span>Initial Pre-filled WhatsApp Message (Sent by lead upon ad click)</span>
            </span>
            <span class="text-[10px] text-emerald-400 font-mono">Lead Outgoing</span>
          </label>
          <textarea id="camp-modal-prefilled" rows="2" class="${ADS_INPUT} text-xs font-mono text-emerald-300">${esc(camp.prefilledMessage || currentPlan.prefilledMessage || ADS.data?.streams?.[streamKey]?.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!')}</textarea>
          <div class="text-[10px] text-slate-400 mt-0.5">Rendered first as lead's outgoing message bubble.</div>
        </div>

        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1 flex items-center justify-between">
            <span class="flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold inline-flex items-center justify-center">2</span>
              <span>Automated Greeting Message (Sent to lead immediately by default)</span>
            </span>
            <span class="text-[10px] text-sky-400 font-mono">Default Welcome</span>
          </label>
          <textarea id="camp-modal-greeting" rows="2" class="${ADS_INPUT} text-xs">${esc(camp.greeting || currentPlan.greeting || 'Hi! 👋 Welcome to Recruitment Training Academy. Tap a question below to get your FREE webinar details.')}</textarea>
          <div class="text-[10px] text-slate-400 mt-0.5">Delivered by default before icebreakers are tapped.</div>
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-xs text-slate-300 font-medium flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold inline-flex items-center justify-center">3</span>
              <span>Icebreaker Questions (Tapped in WhatsApp &rarr; launches mapped workflow)</span>
            </label>
            <button type="button" id="camp-modal-add-ice-btn" class="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition">
              <i class="fa-solid fa-plus text-[10px]"></i> Add Icebreaker
            </button>
          </div>
          <div id="camp-modal-icebreakers-list" class="space-y-2">
            ${renderIcebreakersList(camp.icebreakers || [])}
          </div>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
        <div class="flex items-center gap-2">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-lg transition">Cancel</button>
          ${isEdit ? `
            <button type="button" id="camp-modal-load-editor" class="text-xs bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 px-3 py-2 rounded-lg transition flex items-center gap-1.5" title="Load into Main Page Editor">
              <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i> Load into Page Editor
            </button>
          ` : ''}
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="camp-modal-test-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition">
            <i class="fa-solid fa-play text-[10px]"></i> Test Demo First
          </button>
          <button type="submit" id="camp-modal-save-btn" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
            <i class="fa-solid fa-check"></i> Save Campaign Ad
          </button>
        </div>
      </div>
    </form>
  `;

  dialog.classList.remove('hidden');

  const streamSelect = document.getElementById('camp-modal-stream');
  const streamPill = document.getElementById('camp-modal-stream-pill');
  if (streamSelect) {
    streamSelect.onchange = () => {
      const s = streamSelect.value;
      if (streamPill) {
        streamPill.textContent = s;
        streamPill.className = `text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          s === 'FRESHER' ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800' :
          s === 'EXPERIENCED' ? 'bg-blue-950/80 text-blue-300 border-blue-800' :
          'bg-violet-950/80 text-violet-300 border-violet-800'
        }`;
      }
    };
  }

  const audRadios = document.querySelectorAll('input[name="camp-modal-aud-type"]');
  const customAudBox = document.getElementById('camp-modal-custom-aud-box');
  const campModalAudList = document.getElementById('camp-modal-aud-list');
  const campModalAudSearch = document.getElementById('camp-modal-aud-search');
  const campModalSelectAll = document.getElementById('camp-modal-aud-select-all');
  const campModalClearAll = document.getElementById('camp-modal-aud-clear-all');
  const campModalPills = document.getElementById('camp-modal-selected-pills');
  const campModalCount = document.getElementById('camp-modal-aud-count');

  const updateCampModalAudPills = () => {
    const checked = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .map((cb) => cb.value.trim())
      .filter(Boolean);
    if (campModalCount) {
      campModalCount.textContent = `${checked.length} selected`;
    }
    document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
      const cb = item.querySelector('.camp-modal-aud-cb');
      if (cb) {
        if (cb.checked) {
          item.classList.add('bg-emerald-950/30', 'border-emerald-700/60');
          item.classList.remove('bg-slate-900/50', 'border-slate-800');
        } else {
          item.classList.remove('bg-emerald-950/30', 'border-emerald-700/60');
          item.classList.add('bg-slate-900/50', 'border-slate-800');
        }
      }
    });

    if (campModalPills) {
      if (!checked.length) {
        campModalPills.innerHTML = `<span class="text-xs text-slate-500 italic">No audience selected yet (check one or more above).</span>`;
      } else {
        campModalPills.innerHTML = checked
          .map(
            (name) => `
            <span class="inline-flex items-center gap-1.5 bg-emerald-950/70 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded-md text-[11px] font-mono">
              <span>${esc(name)}</span>
              <button type="button" class="camp-modal-remove-pill text-emerald-400 hover:text-rose-300 font-bold transition ml-0.5" data-aud-remove="${esc(name)}">&times;</button>
            </span>
          `
          )
          .join('');
      }
    }
  };

  audRadios.forEach((r) => {
    r.onchange = () => {
      if (customAudBox) {
        if (r.value === 'Public') {
          customAudBox.classList.add('hidden');
        } else {
          customAudBox.classList.remove('hidden');
          updateCampModalAudPills();
        }
      }
    };
  });

  if (campModalAudSearch) {
    campModalAudSearch.oninput = (e) => {
      const q = (e.target.value || '').toLowerCase().trim();
      document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
        const name = (item.dataset.audName || '').toLowerCase();
        const type = (item.dataset.audType || '').toLowerCase();
        const phone = (item.dataset.audPhone || '').toLowerCase();
        const match = !q || name.includes(q) || type.includes(q) || phone.includes(q);
        item.style.display = match ? '' : 'none';
      });
    };
  }

  if (campModalSelectAll) {
    campModalSelectAll.onclick = () => {
      document.querySelectorAll('.camp-modal-aud-item').forEach((item) => {
        if (item.style.display !== 'none') {
          const cb = item.querySelector('.camp-modal-aud-cb');
          if (cb) cb.checked = true;
        }
      });
      updateCampModalAudPills();
    };
  }

  if (campModalClearAll) {
    campModalClearAll.onclick = () => {
      document.querySelectorAll('.camp-modal-aud-cb').forEach((cb) => {
        cb.checked = false;
      });
      updateCampModalAudPills();
    };
  }

  if (campModalAudList) {
    campModalAudList.onchange = (e) => {
      if (e.target.classList.contains('camp-modal-aud-cb')) {
        updateCampModalAudPills();
      }
    };
  }

  if (campModalPills) {
    campModalPills.onclick = (e) => {
      const rmBtn = e.target.closest('.camp-modal-remove-pill');
      if (rmBtn) {
        const nameToRemove = rmBtn.dataset.audRemove;
        document.querySelectorAll('.camp-modal-aud-cb').forEach((cb) => {
          if (cb.value === nameToRemove) cb.checked = false;
        });
        updateCampModalAudPills();
      }
    };
  }

  const editAudBtn = document.getElementById('camp-modal-edit-aud-btn');
  if (editAudBtn) {
    editAudBtn.onclick = () => {
      dialog.classList.add('hidden');
      const firstChecked = document.querySelector('input[name="camp-modal-aud-cb"]:checked')?.value;
      const matched = audList.find((a) => a.name === firstChecked || a.id === firstChecked) || audList[0];
      if (matched) openEditAudienceModal(matched.id);
    };
  }

  const addIceBtn = document.getElementById('camp-modal-add-ice-btn');
  const iceListEl = document.getElementById('camp-modal-icebreakers-list');
  let currentIcebreakers = adsClone(camp.icebreakers || []);

  const refreshIcebreakers = () => {
    if (iceListEl) iceListEl.innerHTML = renderIcebreakersList(currentIcebreakers);
  };

  if (addIceBtn) {
    addIceBtn.onclick = () => {
      if (currentIcebreakers.length >= 4) {
        toast('Maximum 4 icebreakers supported by Meta / WhatsApp.', false);
        return;
      }
      const s = streamSelect?.value || camp.stream;
      const tpl = s === 'FRESHER' ? 'WF-03A' : s === 'EXPERIENCED' ? 'WF-03B' : 'WF-03C';
      currentIcebreakers.push({
        text: 'Tell me more about the program',
        workflowTemplate: tpl,
        workflowBlock: 'webinar_details',
      });
      refreshIcebreakers();
    };
  }

  if (iceListEl) {
    iceListEl.onclick = (e) => {
      const delBtn = e.target.closest('[data-ice-del]');
      if (delBtn) {
        const idx = Number(delBtn.dataset.iceDel);
        currentIcebreakers.splice(idx, 1);
        refreshIcebreakers();
      }
    };
  }

  function buildCampaignFromForm(campId) {
    const stream = document.getElementById('camp-modal-stream')?.value || camp.stream;
    const audType = document.querySelector('input[name="camp-modal-aud-type"]:checked')?.value || 'Public';
    const checkedAuds = Array.from(document.querySelectorAll('input[name="camp-modal-aud-cb"]:checked'))
      .map((cb) => cb.value.trim())
      .filter(Boolean);
    const customAud = audType === 'Public' ? '' : checkedAuds.join(', ');
    const platforms = Array.from(document.querySelectorAll('input[name="camp-modal-platforms"]:checked')).map((cb) => cb.value);

    const iceItems = [];
    document.querySelectorAll('[data-ice-item]').forEach((itemEl) => {
      const text = itemEl.querySelector('[data-ice-field="text"]')?.value || '';
      const workflowTemplate = itemEl.querySelector('[data-ice-field="workflowTemplate"]')?.value || 'WF-03A';
      const workflowBlock = itemEl.querySelector('[data-ice-field="workflowBlock"]')?.value || 'direct_register';
      if (text.trim()) {
        iceItems.push({ text: text.trim(), workflowTemplate, workflowBlock });
      }
    });

    return {
      id: campId || camp.id,
      name: (document.getElementById('camp-modal-name')?.value || '').trim(),
      stream,
      audienceType: audType,
      customAudiences: customAud,
      dailyBudget: Number(document.getElementById('camp-modal-budget')?.value) || 500,
      durationDays: Number(document.getElementById('camp-modal-duration')?.value) || 7,
      platforms: platforms.length ? platforms : ['Instagram', 'Facebook'],
      headline: (document.getElementById('camp-modal-headline')?.value || '').trim(),
      primaryText: (document.getElementById('camp-modal-primary')?.value || '').trim(),
      prefilledMessage: (document.getElementById('camp-modal-prefilled')?.value || '').trim() || (currentPlan.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!'),
      greeting: (document.getElementById('camp-modal-greeting')?.value || '').trim(),
      icebreakers: iceItems.length ? iceItems : currentIcebreakers,
      status: camp.status || 'DRAFT',
      lastTest: camp.lastTest || null,
    };
  }

  const testBtn = document.getElementById('camp-modal-test-btn');
  if (testBtn) {
    testBtn.onclick = () => {
      dialog.classList.add('hidden');
      openDemoTestModal(buildCampaignFromForm(camp.id));
    };
  }

  const loadEdBtn = document.getElementById('camp-modal-load-editor');
  if (loadEdBtn) {
    loadEdBtn.onclick = () => {
      dialog.classList.add('hidden');
      const built = buildCampaignFromForm(camp.id);
      ADS.stream = built.stream;
      ADS.plans[built.stream] = {
        ...ADS.plans[built.stream],
        campaignName: built.name,
        audienceType: built.audienceType,
        customAudiences: built.customAudiences,
        dailyBudget: built.dailyBudget,
        durationDays: built.durationDays,
        platforms: built.platforms,
        headline: built.headline,
        primaryText: built.primaryText,
        prefilledMessage: built.prefilledMessage,
        greeting: built.greeting,
        icebreakers: adsClone(built.icebreakers),
      };
      adsMarkDirty();
      adsRender();
      phoneReset();
      phoneRender();
      toast(`Loaded "${built.name}" into page editor.`);
    };
  }

  const form = document.getElementById('camp-modal-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const alertBox = document.getElementById('camp-modal-alert');
      const alertMsg = document.getElementById('camp-modal-alert-msg');
      const saveBtn = document.getElementById('camp-modal-save-btn');
      if (alertBox) alertBox.classList.add('hidden');

      const built = buildCampaignFromForm(camp.id);

      if (!['FRESHER', 'EXPERIENCED', 'SENIOR'].includes(built.stream)) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Invalid Workstream:</strong> Campaign ad must be strictly assigned to one of the 3 workstreams: <code>FRESHER</code>, <code>EXPERIENCED</code>, or <code>SENIOR</code>.`;
          alertBox.classList.remove('hidden');
        } else {
          alert('Invalid workstream. Only FRESHER, EXPERIENCED, or SENIOR allowed.');
        }
        return;
      }

      if (!built.name) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Campaign Name Required:</strong> Please enter a descriptive name for this Campaign Ad.`;
          alertBox.classList.remove('hidden');
        } else {
          alert('Campaign name is required.');
        }
        return;
      }

      if (isNaN(built.dailyBudget) || built.dailyBudget < 100) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Daily Budget Too Low:</strong> Minimum budget is ₹100/day.`;
          alertBox.classList.remove('hidden');
        }
        return;
      }

      if (!built.platforms.length) {
        if (alertBox && alertMsg) {
          alertMsg.innerHTML = `<strong>Platform Required:</strong> Please select at least one advertising platform (e.g. Instagram or Facebook).`;
          alertBox.classList.remove('hidden');
        }
        return;
      }

      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
      }

      try {
        const resp = await api('/api/admin/ads/campaigns', {
          method: 'POST',
          body: built,
        });

        ADS.campaigns = resp.campaigns || [];
        adsRenderCampaigns();
        dialog.classList.add('hidden');
        toast(`Campaign Ad "${built.name}" saved to list.`);

        const listEl = document.getElementById('ads-campaigns-section');
        if (listEl) {
          listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } catch (err) {
        if (alertBox && alertMsg) {
          alertMsg.textContent = err.message || 'Failed to save campaign ad.';
          alertBox.classList.remove('hidden');
        } else {
          toast(err.message, false);
        }
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Campaign Ad';
        }
      }
    };
  }
}
window.openCampaignAdModal = openCampaignAdModal;

function adsRenderCampaigns() {
  const el = $('#ads-campaigns-section');
  if (!el) return;
  const list = ADS.campaigns || [];
  const currentTenantId = (typeof currentTenant !== 'undefined' ? currentTenant : 'rta');
  const isSmeram = (currentTenantId === 'smeram');
  const fbPageName = isSmeram ? 'Smeram Naturals' : 'Recruitment Training Academy';
  const igHandle = isSmeram ? '@smeram_naturals' : '@rta_academy';

  el.innerHTML = `
    <div class="bg-slate-900/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
      <!-- Tenant Meta Account Bar -->
      <div class="px-4 py-2 bg-slate-950/80 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-3">
          <span class="text-slate-400 font-medium">Workspace Meta Channels:</span>
          <span class="text-white font-semibold flex items-center gap-1.5"><i class="fa-brands fa-facebook text-blue-400"></i> ${fbPageName}</span>
          <span class="text-slate-600">&bull;</span>
          <span class="text-pink-400 font-mono font-medium flex items-center gap-1"><i class="fa-brands fa-instagram"></i> ${igHandle}</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-mono px-2 py-0.5 rounded ${isSmeram ? 'bg-sky-950 text-sky-300 border border-sky-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'} font-bold">
            ${isSmeram ? 'Meta Ads Direct' : 'Omnichannel CTWA'}
          </span>
        </div>
      </div>
      <div class="p-3.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/40">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-semibold text-white text-sm"><i class="fa-solid fa-layer-group text-blue-400 mr-1"></i> Campaign Ads List (Drafts, Saved Ads &amp; Demo Runs)</span>
            <span class="text-xs bg-slate-800 text-slate-300 font-mono px-2 py-0.5 rounded-full">${list.length} saved</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-0.5">Test to 1 or 2 WhatsApp numbers before Go Live to verify the mapped workflow and ensure zero wasted ad budget.</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" id="ads-btn-new-camp" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow transition"><i class="fa-solid fa-plus"></i> New Campaign Ad</button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <th class="py-2.5 px-3">Campaign Name</th>
              <th class="py-2.5 px-3">Stream / Program</th>
              <th class="py-2.5 px-3">Target Audience</th>
              <th class="py-2.5 px-3">Budget &amp; Platforms</th>
              <th class="py-2.5 px-3">Status</th>
              <th class="py-2.5 px-3">Last Demo Test</th>
              <th class="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/60">
            ${list.length ? list.map((c) => {
              const streamName = ADS.data?.streams?.[c.stream]?.name || c.stream;
              const streamCls = c.stream === 'FRESHER' ? 'bg-emerald-600/20 text-emerald-300' : c.stream === 'EXPERIENCED' ? 'bg-blue-600/20 text-blue-300' : 'bg-violet-600/20 text-violet-300';
              const statusCls = c.status === 'DEMO_TESTED' ? 'bg-emerald-600/20 text-emerald-300' : c.status === 'LIVE_READY' ? 'bg-blue-600/20 text-blue-300' : 'bg-slate-800 text-slate-300';
              const lastTestInfo = c.lastTest
                ? `<span class="text-slate-300 font-mono text-[11px]">${(c.lastTest.phones || []).map(p => `+${p}`).join(', ')}</span><div class="text-[10px] text-slate-500">${fmt(c.lastTest.at)} · <span class="text-emerald-400 font-mono">${esc(c.lastTest.workflowCode)}</span></div>`
                : '<span class="text-slate-500 italic">Not tested yet</span>';
              return `
                <tr class="hover:bg-slate-800/30 transition">
                  <td class="py-2.5 px-3 font-semibold text-white">
                    <button type="button" data-camp-edit="${esc(c.id)}" class="text-left font-semibold text-white hover:text-emerald-400 transition cursor-pointer flex items-center gap-1.5 group" title="Click to edit campaign ad">
                      <span>${esc(c.name)}</span>
                      <i class="fa-solid fa-pen-to-square text-[10px] text-slate-500 group-hover:text-emerald-400 transition"></i>
                    </button>
                    <div class="text-[11px] text-slate-400 font-normal truncate max-w-xs">${esc(c.headline)}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <span class="text-[11px] px-2 py-0.5 rounded-full ${streamCls} font-medium">${esc(streamName)}</span>
                  </td>
                  <td class="py-2.5 px-3 text-slate-300">
                    ${(() => {
                      if (!c.customAudiences) return '<span class="text-slate-500 text-xs">Public</span>';
                      const audNames = String(c.customAudiences).split(',').map((x) => x.trim()).filter(Boolean);
                      const allAuds = ADS.audiences?.audiences || [];
                      return `<div class="space-y-1">
                        <div class="flex flex-wrap gap-1">
                          ${audNames.map((n) => `<span class="bg-slate-800 px-2 py-0.5 rounded text-[10px] border border-slate-700 font-mono text-emerald-300 inline-block">${esc(n)}</span>`).join('')}
                        </div>
                        ${(() => {
                          const matched = audNames.map((n) => allAuds.find((a) => a.name === n || a.id === n)).filter(Boolean);
                          const withContacts = matched.filter((a) => a.contactNumbers);
                          if (!withContacts.length && !matched.length) return '';
                          return `<div class="text-[10px] text-slate-400 font-mono space-y-0.5">
                            ${withContacts.map((a) => `<div class="flex items-center gap-1 truncate max-w-xs"><i class="fa-brands fa-whatsapp text-emerald-400"></i> ${esc(a.contactNumbers)}</div>`).join('')}
                            ${matched[0] ? `<button type="button" data-aud-edit="${esc(matched[0].id)}" class="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 transition pt-0.5"><i class="fa-solid fa-pen-to-square text-[9px]"></i> Edit Audience</button>` : ''}
                          </div>`;
                        })()}
                      </div>`;
                    })()}
                  </td>
                  <td class="py-2.5 px-3 text-slate-300">
                    <div><b>₹${c.dailyBudget}</b>/day · ${c.durationDays}d</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">${(c.platforms || []).join(', ')}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <span class="text-[11px] px-2 py-0.5 rounded-full ${statusCls} font-medium">${esc(c.status || 'DRAFT')}</span>
                  </td>
                  <td class="py-2.5 px-3 text-xs">
                    ${lastTestInfo}
                  </td>
                  <td class="py-2.5 px-3 text-right">
                    <div class="flex items-center justify-end gap-1.5">
                      <button type="button" data-camp-launch="${esc(c.id)}" class="text-xs ${c.status === 'LIVE_ACTIVE' ? 'bg-sky-600/30 text-sky-300 border border-sky-500/40' : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30'} px-2.5 py-1 rounded-md flex items-center gap-1 transition shadow" title="Deploy Live to Meta Marketing API">
                        <i class="fa-solid fa-rocket text-[10px]"></i> ${c.status === 'LIVE_ACTIVE' ? 'Live on Meta' : 'Launch'}
                      </button>
                      <button type="button" data-camp-test="${esc(c.id)}" class="text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-md flex items-center gap-1 transition" title="Run demo test or Meta Experience Preview">
                        <i class="fa-solid fa-play text-[10px]"></i> Test Demo
                      </button>
                      <button type="button" data-camp-edit="${esc(c.id)}" class="text-xs bg-blue-950/70 hover:bg-blue-900/70 text-blue-300 border border-blue-800/60 px-2.5 py-1 rounded-md flex items-center gap-1 transition" title="Edit Campaign Ad">
                        <i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit
                      </button>
                      <button type="button" data-camp-copy="${esc(c.id)}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded-md transition" title="Copy for Meta/AiSensy">
                        <i class="fa-solid fa-copy"></i>
                      </button>
                      <button type="button" data-camp-delete="${esc(c.id)}" class="text-xs text-slate-500 hover:text-rose-400 p-1 rounded transition" title="Delete">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('') : `<tr><td colspan="7" class="text-center py-6 text-slate-500 text-xs">No campaign ads saved yet. Click "+ New Campaign Ad" to add one.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Upload custom poster image file helper
async function uploadPosterImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'));
    if (!file.type.startsWith('image/')) return reject(new Error('Please select a valid image file (PNG, JPG, SVG, WebP)'));
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await api('/api/admin/ads/upload-poster', {
          method: 'POST',
          body: { imageBase64: reader.result, filename: file.name },
        });
        resolve(res.url);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

// In-App Masterclass Poster Designer Modal
function openPosterDesignerModal() {
  const dialog = document.getElementById('ads-poster-dialog');
  const body = document.getElementById('ads-poster-dialog-body');
  if (!dialog || !body) return;

  const currentStream = ADS.stream || 'FRESHER';
  const defaultsByStream = {
    FRESHER: {
      badge: '★ FREE 2-HOUR LIVE MASTERCLASS',
      preTitle: 'START YOUR CAREER IN',
      mainTitle: 'HR & RECRUITMENT',
      subtitle: 'For College Students, Fresh Graduates & 0-1 Yr Exp in HR',
      b1: 'Direct Recruiter Roadmap & Top Interview Strategies',
      b2: 'Learn Sourcing on LinkedIn & Naukri + Job Portal Secrets',
      b3: 'Professional Recruiter Program (PRP) Placement Details',
      dateText: '📅 THIS SATURDAY · 11:00 AM IST · LIVE ON ZOOM',
      ctaText: 'HR_FRESHER',
      theme: 'emerald',
    },
    EXPERIENCED: {
      badge: '★ HIGH-PAID RECRUITER MASTERCLASS',
      preTitle: 'ACCELERATE YOUR CAREER AS',
      mainTitle: 'HIGH-PAID TA LEAD',
      subtitle: 'For Recruiters & TA Specialists with 2–6 Years Experience',
      b1: 'How to Break into High-Paying Tech & Global Remote TA Roles',
      b2: 'Advanced Boolean Sourcing, GitHub & Executive Headhunting',
      b3: 'CTC Negotiation Framework: Double Your Base Salary',
      dateText: '📅 THIS SUNDAY · 6:00 PM IST · LIVE STRATEGY WEBINAR',
      ctaText: 'HR_EXP',
      theme: 'purple',
    },
    SENIOR: {
      badge: '★ SENIOR LEADERSHIP ROUNDTABLE',
      preTitle: '10X EXECUTIVE SEARCH PLAYBOOK',
      mainTitle: 'SENIOR TA DIRECTOR',
      subtitle: 'For HR Leaders, Talent Heads & Search Consultants (7+ Years Exp)',
      b1: 'Strategic Workforce Planning & C-Suite Hiring Execution',
      b2: 'Executive Search Retainer Models & Global Talent Advisory',
      b3: '10X Senior Interview Blueprint: Negotiating 40L+ Executive CTC',
      dateText: '📅 THIS SATURDAY · 4:00 PM IST · CLOSED-DOOR ROUNDTABLE',
      ctaText: 'HR_SENIOR',
      theme: 'amber',
    },
  };

  const def = defaultsByStream[currentStream] || defaultsByStream.FRESHER;

  body.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-800 pb-3">
      <div class="flex items-center gap-2">
        <span class="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center border border-amber-500/30">
          <i class="fa-solid fa-wand-magic-sparkles"></i>
        </span>
        <div>
          <div class="text-white font-extrabold text-base">In-App Masterclass Poster Designer</div>
          <div class="text-xs text-slate-400">Customize text, highlights, and theme &mdash; generates 800x800 Meta Ads 1:1 creative poster.</div>
        </div>
      </div>
      <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <div class="grid lg:grid-cols-2 gap-6 items-start">
      <!-- Controls -->
      <div class="space-y-3 text-xs">
        <div>
          <label class="block text-slate-300 font-semibold mb-1">Theme / Palette</label>
          <div class="grid grid-cols-3 gap-2">
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="emerald" ${def.theme === 'emerald' ? 'checked' : ''} class="accent-emerald-500" />
              <span class="text-emerald-400 font-bold">Emerald Green</span>
            </label>
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="purple" ${def.theme === 'purple' ? 'checked' : ''} class="accent-purple-500" />
              <span class="text-purple-400 font-bold">Royal Purple</span>
            </label>
            <label class="cursor-pointer border rounded-lg p-2 text-center transition flex items-center justify-center gap-1.5 bg-slate-950 border-slate-800 hover:border-slate-700">
              <input type="radio" name="poster-theme" value="amber" ${def.theme === 'amber' ? 'checked' : ''} class="accent-amber-500" />
              <span class="text-amber-400 font-bold">Executive Amber</span>
            </label>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-slate-300 font-semibold mb-1">Badge Text</label>
            <input id="des-badge" value="${esc(def.badge)}" class="${ADS_INPUT} text-xs" />
          </div>
          <div>
            <label class="block text-slate-300 font-semibold mb-1">WhatsApp CTA Keyword</label>
            <input id="des-cta" value="${esc(def.ctaText)}" class="${ADS_INPUT} text-xs font-mono font-bold text-amber-300" />
          </div>
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Headline Line 1 (Overline)</label>
          <input id="des-pretitle" value="${esc(def.preTitle)}" class="${ADS_INPUT} text-xs uppercase" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Headline Line 2 (Main Title)</label>
          <input id="des-maintitle" value="${esc(def.mainTitle)}" class="${ADS_INPUT} text-xs font-bold text-white uppercase" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Target Audience Subtitle</label>
          <input id="des-subtitle" value="${esc(def.subtitle)}" class="${ADS_INPUT} text-xs" />
        </div>

        <div class="space-y-1.5">
          <label class="block text-slate-300 font-semibold">3 Key Highlights / Bullets</label>
          <input id="des-b1" value="${esc(def.b1)}" placeholder="Bullet 1" class="${ADS_INPUT} text-xs" />
          <input id="des-b2" value="${esc(def.b2)}" placeholder="Bullet 2" class="${ADS_INPUT} text-xs" />
          <input id="des-b3" value="${esc(def.b3)}" placeholder="Bullet 3" class="${ADS_INPUT} text-xs" />
        </div>

        <div>
          <label class="block text-slate-300 font-semibold mb-1">Webinar Schedule Text</label>
          <input id="des-date" value="${esc(def.dateText)}" class="${ADS_INPUT} text-xs font-semibold" />
        </div>
      </div>

      <!-- Live Canvas Preview -->
      <div class="space-y-3">
        <div class="text-xs font-semibold text-slate-400 flex items-center justify-between">
          <span>Live 800×800 Canvas Preview</span>
          <span class="text-[10px] text-emerald-400 font-mono">Real-time Rendering</span>
        </div>
        <div class="aspect-square bg-black rounded-2xl overflow-hidden border border-slate-800 shadow-2xl flex items-center justify-center">
          <canvas id="poster-designer-canvas" width="800" height="800" class="w-full h-full object-contain"></canvas>
        </div>
        <div class="text-[11px] text-slate-400 text-center">
          Clicking apply uploads this custom graphic and sets it as the active creative poster.
        </div>
      </div>
    </div>

    <div class="pt-3 border-t border-slate-800 flex items-center justify-between">
      <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">Cancel</button>
      <button type="button" id="des-apply-btn" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2 rounded-lg flex items-center gap-1.5 shadow">
        <i class="fa-solid fa-check"></i> Apply &amp; Save Poster to Campaign
      </button>
    </div>
  `;

  dialog.classList.remove('hidden');

  const canvas = document.getElementById('poster-designer-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  function renderCanvas() {
    const badge = document.getElementById('des-badge')?.value || def.badge;
    const preTitle = document.getElementById('des-pretitle')?.value || def.preTitle;
    const mainTitle = document.getElementById('des-maintitle')?.value || def.mainTitle;
    const subtitle = document.getElementById('des-subtitle')?.value || def.subtitle;
    const b1 = document.getElementById('des-b1')?.value || def.b1;
    const b2 = document.getElementById('des-b2')?.value || def.b2;
    const b3 = document.getElementById('des-b3')?.value || def.b3;
    const dateText = document.getElementById('des-date')?.value || def.dateText;
    const ctaText = document.getElementById('des-cta')?.value || def.ctaText;
    const theme = document.querySelector('input[name="poster-theme"]:checked')?.value || 'emerald';

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 800, 800);
    if (theme === 'purple') {
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#1e1b4b');
      grad.addColorStop(1, '#020617');
    } else if (theme === 'amber') {
      grad.addColorStop(0, '#18181b');
      grad.addColorStop(0.5, '#27272a');
      grad.addColorStop(1, '#09090b');
    } else {
      grad.addColorStop(0, '#071521');
      grad.addColorStop(0.5, '#0a2538');
      grad.addColorStop(1, '#02141a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 800);

    // Outer border
    ctx.strokeStyle = '#1e3a4f';
    ctx.lineWidth = 2;
    ctx.strokeRect(50, 50, 700, 700);

    // Top logo
    ctx.fillStyle = theme === 'purple' ? '#6366f1' : theme === 'amber' ? '#d97706' : '#00a884';
    ctx.beginPath();
    ctx.roundRect(80, 80, 48, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RTA', 104, 112);

    ctx.textAlign = 'left';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText('RECRUITMENT TRAINING ACADEMY', 140, 102);
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText("INDIA'S #1 HR CAREER LAUNCHPAD", 140, 120);

    // Top Right Badge
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.roundRect(490, 85, 230, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badge, 605, 108);

    // Headlines
    ctx.textAlign = 'left';
    ctx.fillStyle = theme === 'purple' ? '#c084fc' : theme === 'amber' ? '#fbbf24' : '#38bdf8';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(preTitle, 80, 230);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px system-ui, sans-serif';
    ctx.fillText(mainTitle, 80, 290);

    // Underline
    ctx.fillStyle = theme === 'purple' ? '#a855f7' : theme === 'amber' ? '#f59e0b' : '#00a884';
    ctx.fillRect(80, 310, 220, 4);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(subtitle, 80, 345);

    // Takeaways box
    ctx.fillStyle = theme === 'purple' ? '#1e1b4b' : theme === 'amber' ? '#27272a' : '#0c202d';
    ctx.beginPath();
    ctx.roundRect(80, 385, 640, 165, 18);
    ctx.fill();
    ctx.strokeStyle = '#1e3a4f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 3 bullets
    const bullets = [b1, b2, b3];
    bullets.forEach((bText, bi) => {
      const y = 432 + bi * 44;
      ctx.fillStyle = '#005c4b';
      ctx.beginPath();
      ctx.arc(115, y - 6, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#25d366';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', 115, y - 1);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(bText, 140, y);
    });

    // Schedule Box
    ctx.fillStyle = '#132c3c';
    ctx.beginPath();
    ctx.roundRect(80, 580, 640, 50, 14);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dateText, 400, 612);

    // WhatsApp CTA button
    ctx.fillStyle = '#00a884';
    ctx.beginPath();
    ctx.roundRect(80, 650, 640, 64, 16);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`💬 Send WhatsApp Message: ${ctaText}  →`, 400, 690);
  }

  body.querySelectorAll('input').forEach((inp) => {
    inp.oninput = renderCanvas;
    inp.onchange = renderCanvas;
  });

  renderCanvas();

  const applyBtn = document.getElementById('des-apply-btn');
  if (applyBtn) {
    applyBtn.onclick = async () => {
      applyBtn.disabled = true;
      applyBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading…';
      try {
        const dataUrl = canvas.toDataURL('image/png');
        const res = await api('/api/admin/ads/upload-poster', {
          method: 'POST',
          body: { imageBase64: dataUrl, filename: `custom_poster_${currentStream.toLowerCase()}.png` },
        });
        ADS.plans[ADS.stream].posterUrl = res.url;
        adsMarkDirty();
        dialog.classList.add('hidden');
        adsRenderWizard();
        phoneRender();
        toast('Custom Masterclass Poster generated and applied!');
      } catch (err) {
        toast('Error saving poster: ' + err.message, false);
        applyBtn.disabled = false;
        applyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Apply &amp; Save Poster to Campaign';
      }
    };
  }
}

async function openDemoTestModal(campOrStream, icebreakerIndex = 0) {
  let campaign;
  const activeStream = typeof campOrStream === 'string' ? campOrStream : (campOrStream?.stream || ADS.stream || 'FRESHER');
  const planForStream = ADS.plans?.[activeStream] || ADS.plans[ADS.stream] || {};

  if (typeof campOrStream === 'string') {
    campaign = {
      id: `camp_${activeStream.toLowerCase()}_${Date.now()}`,
      name: planForStream.campaignName || `${ADS.data?.streams?.[activeStream]?.name || activeStream} Campaign Ad`,
      stream: activeStream,
      audienceType: planForStream.audienceType || 'Public',
      customAudiences: planForStream.customAudiences || '',
      dailyBudget: planForStream.dailyBudget || 500,
      durationDays: planForStream.durationDays || 7,
      platforms: planForStream.platforms || ['Facebook', 'Instagram'],
      headline: planForStream.headline,
      primaryText: planForStream.primaryText,
      greeting: planForStream.greeting,
      icebreakers: planForStream.icebreakers,
      posterUrl: planForStream.posterUrl,
    };
  } else if (campOrStream && typeof campOrStream === 'object') {
    campaign = { ...campOrStream };
  } else {
    campaign = {
      id: `camp_${activeStream.toLowerCase()}_${Date.now()}`,
      name: planForStream.campaignName || `${ADS.data?.streams?.[activeStream]?.name || activeStream} Campaign Ad`,
      stream: activeStream,
      audienceType: planForStream.audienceType || 'Public',
      customAudiences: planForStream.customAudiences || '',
      dailyBudget: planForStream.dailyBudget || 500,
      durationDays: planForStream.durationDays || 7,
      platforms: planForStream.platforms || ['Facebook', 'Instagram'],
      headline: planForStream.headline,
      primaryText: planForStream.primaryText,
      greeting: planForStream.greeting,
      icebreakers: planForStream.icebreakers,
      posterUrl: planForStream.posterUrl,
    };
  }

  const dialog = $('#ads-demo-dialog');
  const body = $('#ads-demo-body');
  if (!dialog || !body) return;

  // Resolve audience contact numbers if selected
  let audPhone1 = '';
  let audPhone2 = '';
  const audList = (ADS.audiences?.audiences || []);
  const audNames = String(campaign.customAudiences || '').split(',').map((s) => s.trim()).filter(Boolean);
  let matchedAud = null;
  for (const n of audNames) {
    const a = audList.find((x) => x.name === n || x.id === n);
    if (a) {
      if (!matchedAud) matchedAud = a;
      if (a.contactNumbers) {
        const nums = String(a.contactNumbers).split(/[,;\n]+/).map((x) => x.replace(/\D/g, '').trim()).filter(Boolean);
        if (nums[0] && !audPhone1) audPhone1 = nums[0];
        if (nums[1] && !audPhone2) audPhone2 = nums[1];
        else if (nums[0] && audPhone1 && nums[0] !== audPhone1 && !audPhone2) audPhone2 = nums[0];
      }
    }
  }

  const defaultPhone1 = audPhone1 || localStorage.getItem('rtaTestPhone') || '';
  const defaultPhone2 = audPhone2 || '';

  // GUARANTEE ICEBREAKERS ARE NEVER EMPTY
  const defaultIceForStream = [
    { text: activeStream === 'EXPERIENCED' ? "I'm an experienced recruiter - register me for the webinar" : activeStream === 'SENIOR' ? 'I have 7+ years experience - register me for the webinar' : "I'm a fresher - register me for the free HR webinar", workflowTemplate: activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A', workflowBlock: 'direct_register' },
    { text: activeStream === 'EXPERIENCED' ? 'When is the High Paid Recruiter webinar?' : activeStream === 'SENIOR' ? 'When is the next 10X Interview Program webinar?' : 'When is the next Freshers webinar?', workflowTemplate: activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A', workflowBlock: 'webinar_details' },
    { text: activeStream === 'EXPERIENCED' ? 'How can I get a high paying TA role?' : activeStream === 'SENIOR' ? 'What is the 10X Interview Program?' : 'What is the Professional Recruiter Program?', workflowTemplate: 'WF-02', workflowBlock: 'program_overview' },
    { text: activeStream === 'EXPERIENCED' ? 'Talk to a counsellor about the High Paid Recruiter program' : activeStream === 'SENIOR' ? 'Talk to a counsellor about the 10X Interview Program' : 'Talk to a counsellor about the Fresher program', workflowTemplate: 'WF-19', workflowBlock: 'counsellor_handoff' },
  ];

  const rawIce = (Array.isArray(campaign.icebreakers) && campaign.icebreakers.length > 0)
    ? campaign.icebreakers
    : (Array.isArray(planForStream.icebreakers) && planForStream.icebreakers.length > 0)
    ? planForStream.icebreakers
    : defaultIceForStream;

  const normalizedIce = rawIce.map((ice, i) => {
    if (typeof ice === 'object' && ice !== null) {
      return {
        text: ice.text || `Question ${i + 1}`,
        workflowTemplate: ice.workflowTemplate || (activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A'),
        workflowBlock: ice.workflowBlock || 'direct_register',
      };
    }
    return {
      text: String(ice || `Question ${i + 1}`),
      workflowTemplate: (activeStream === 'EXPERIENCED' ? 'WF-03B' : activeStream === 'SENIOR' ? 'WF-03C' : 'WF-03A'),
      workflowBlock: 'direct_register',
    };
  });
  campaign.icebreakers = normalizedIce;

  const iceOptions = normalizedIce.map((ice, i) => `
    <option value="${i}" ${i === icebreakerIndex ? 'selected' : ''}>
      ${i + 1}. ${esc(ice.text)} &rarr; ${esc(ice.workflowTemplate || 'Auto')} (${esc(ice.workflowBlock || 'First step')})
    </option>
  `).join('');

  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
  const isDirectMeta = (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY' || (campaign.adDestination && campaign.adDestination !== 'click_to_whatsapp'));

  if (isDirectMeta) {
    const destUrl = campaign.destinationUrl || (campaign.stream === 'LEADS' ? 'Meta Instant Lead Form' : 'https://smeram.com/collections/festive-silk-sarees');
    const cta = campaign.callToAction || (campaign.stream === 'LEADS' ? 'GET_OFFER' : campaign.stream === 'REELS' ? 'VIEW_INSTAGRAM_SHOP' : 'SHOP_NOW');
    const posterImg = campaign.posterUrl || (campaign.stream === 'REELS' ? '/img/poster-smeram-reels-9x16.svg' : campaign.stream === 'LEADS' ? '/img/poster-smeram-catalog.svg' : '/img/poster-smeram-festive.svg');

    body.innerHTML = `
      <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="w-7 h-7 rounded-lg bg-sky-600/20 text-sky-400 font-bold text-sm flex items-center justify-center border border-sky-500/30">
              <i class="fa-solid fa-flask"></i>
            </span>
            <span class="font-semibold text-white text-base">Meta Experience &amp; CAPI Test</span>
            <span class="text-xs bg-sky-950 text-sky-300 border border-sky-800 px-2 py-0.5 rounded font-mono">${esc(campaign.stream || 'DIRECT')}</span>
          </div>
          <p class="text-xs text-slate-400 mt-1">Pre-flight validation for Direct Instagram Reels, Facebook Feed, and Meta Conversions API (CAPI) events with zero WhatsApp dependency.</p>
        </div>
        <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Campaign Ad:</span>
          <span class="font-semibold text-white">${esc(campaign.name)}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Placements:</span>
          <span class="text-sky-300 font-mono">${(campaign.platforms || ['Instagram', 'Facebook']).join(', ')}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Call to Action:</span>
          <span class="text-emerald-400 font-bold font-mono">${esc(cta)}</span>
        </div>
        <div class="flex items-center justify-between">
          <span class="text-slate-400">Target Destination:</span>
          <span class="text-slate-200 font-mono truncate max-w-xs">${esc(destUrl)}</span>
        </div>
      </div>

      <!-- Live Experience Card Preview -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
        <img src="${posterImg}" class="w-16 h-16 rounded-lg object-cover border border-slate-700 shrink-0" />
        <div class="text-xs space-y-1 truncate">
          <div class="font-bold text-white truncate">${esc(campaign.headline || 'Featured Ad')}</div>
          <div class="text-[11px] text-slate-400 truncate">${esc(campaign.primaryText || '')}</div>
          <div class="text-[10px] text-sky-400 font-mono flex items-center gap-1">
            <i class="fa-brands fa-meta"></i> Simulated Meta CAPI Event: <strong>ViewContent / Lead</strong>
          </div>
        </div>
      </div>

      <form id="ads-demo-form" class="space-y-4">
        <div id="demo-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-3 rounded-lg"></div>

        <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg">Cancel</button>
          <button type="submit" id="demo-submit-btn" class="text-xs bg-sky-600 hover:bg-sky-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
            <i class="fa-solid fa-play"></i> Execute Meta Simulation &amp; CAPI Event
          </button>
        </div>
      </form>

      <div id="demo-results" class="hidden space-y-3 pt-2"></div>
    `;

    dialog.classList.remove('hidden');

    const form = $('#ads-demo-form');
    form.onsubmit = async (e) => {
      e.preventDefault();
      const btn = $('#demo-submit-btn');
      const errBox = $('#demo-error');
      const resBox = $('#demo-results');
      errBox.classList.add('hidden');
      resBox.classList.add('hidden');

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Executing Meta CAPI Simulation…';

      try {
        const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;
        const resp = await api(`/api/admin/ads/campaigns/demo-test${tenantQuery}`, {
          method: 'POST',
          body: { campaign, sendLive: false }
        });

        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> Simulation Completed';
        form.classList.add('hidden');

        const stepsHtml = (resp.executionSteps || []).map(s => `
          <div class="p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1">
            <div class="flex items-center justify-between">
              <span class="font-bold text-sky-400 flex items-center gap-1.5">
                <span class="w-4 h-4 rounded-full bg-sky-500/20 text-[10px] flex items-center justify-center">${s.step}</span>
                ${esc(s.name)}
              </span>
              <span class="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">SUCCESS</span>
            </div>
            <div class="text-[11px] text-slate-300 font-mono">${esc(s.trigger)}</div>
            ${s.eventId ? `<div class="text-[10px] text-slate-500 font-mono">CAPI Event ID: ${esc(s.eventId)}</div>` : ''}
          </div>
        `).join('');

        resBox.innerHTML = `
          <div class="bg-sky-950/40 border border-sky-800/60 rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2 text-sky-400 font-semibold text-sm">
                <i class="fa-solid fa-circle-check text-base text-emerald-400"></i>
                <span>Meta Ad Experience Verified &mdash; Zero Wasted Ad Budget!</span>
              </div>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">₹0 Meta Ad Spend</span>
            </div>
            <div class="space-y-2 pt-1">
              ${stepsHtml}
            </div>
            <div class="pt-2 flex justify-end">
              <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-white font-medium px-4 py-2 rounded-lg">Done</button>
            </div>
          </div>
        `;
        resBox.classList.remove('hidden');
        await loadAds();
      } catch (err) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i> Retry Simulation';
        errBox.textContent = err.message || 'Meta test simulation failed.';
        errBox.classList.remove('hidden');
      }
    };
    return;
  }

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-emerald-600/20 text-emerald-400 font-bold text-sm flex items-center justify-center border border-emerald-500/30">
            <i class="fa-solid fa-play"></i>
          </span>
          <span class="font-semibold text-white text-base">Run Demo Test Campaign</span>
          <span class="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded font-mono">${esc(campaign.stream)}</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">Pre-flight validation to 1 or 2 WhatsApp numbers across Instagram, Facebook, and WhatsApp with zero wasted ad budget.</p>
      </div>
      <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Campaign Ad:</span>
        <span class="font-semibold text-white">${esc(campaign.name)}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Target Audience:</span>
        <div class="flex items-center gap-2">
          <span class="text-emerald-300 font-mono">${esc(campaign.customAudiences || 'Public Audience')}</span>
          ${matchedAud ? `<button type="button" id="demo-edit-aud-btn" data-aud-id="${esc(matchedAud.id)}" class="text-[11px] bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded transition flex items-center gap-1"><i class="fa-solid fa-pen-to-square text-[10px]"></i> Edit Audience / Contacts</button>` : ''}
        </div>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Budget &amp; Duration:</span>
        <span class="text-slate-200">₹${esc(campaign.dailyBudget)} / day · ${esc(campaign.durationDays)} days</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-slate-400">Ad Placements:</span>
        <span class="text-slate-200">${(campaign.platforms || ['Instagram', 'Facebook']).join(', ')}</span>
      </div>
    </div>

    <form id="ads-demo-form" class="space-y-4">
      <div>
        ${audPhone1 ? `
          <div class="mb-2 text-[11px] text-emerald-400 bg-emerald-950/50 border border-emerald-800/60 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <i class="fa-solid fa-circle-check"></i>
            <span>Pre-populated test numbers from <strong>${esc(matchedAud?.name || 'selected audience')}</strong> contacts.</span>
          </div>
        ` : ''}
        <div class="grid sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs text-slate-300 font-medium mb-1">
              <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Number 1 <span class="text-rose-400">*</span>
            </label>
            <input id="demo-phone-1" value="${esc(defaultPhone1)}" placeholder="e.g. 919876543210" required class="${ADS_INPUT} font-mono" />
            <p class="text-[11px] text-slate-500 mt-0.5">With country code (91 for India), no + or spaces.</p>
          </div>
          <div>
            <label class="block text-xs text-slate-300 font-medium mb-1">
              <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Number 2 <span class="text-slate-500">(Optional)</span>
            </label>
            <input id="demo-phone-2" value="${esc(defaultPhone2)}" placeholder="e.g. 919876543211" class="${ADS_INPUT} font-mono" />
            <p class="text-[11px] text-slate-500 mt-0.5">Optional 2nd tester or team member.</p>
          </div>
        </div>
      </div>

      <!-- Simulated Ad Source / Platform (Answers: "how do we run campaign for instagram and facebook for demo test") -->
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1.5">
          <i class="fa-solid fa-bullhorn text-emerald-400 mr-1"></i> Simulated Meta Ad Placement Source
        </label>
        <div class="grid grid-cols-3 gap-2 text-xs">
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-blue-500/80 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-950/30">
            <input type="radio" name="demo-platform-source" value="Instagram" checked class="accent-blue-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-instagram text-rose-400 text-sm"></i> Instagram Feed
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-blue-500/80 has-[:checked]:border-blue-500 has-[:checked]:bg-blue-950/30">
            <input type="radio" name="demo-platform-source" value="Facebook" class="accent-blue-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-facebook text-blue-400 text-sm"></i> Facebook Feed
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-center gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-platform-source" value="WhatsApp" class="accent-emerald-500" />
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <i class="fa-brands fa-whatsapp text-emerald-400 text-sm"></i> WhatsApp Direct
            </div>
          </label>
        </div>
        <p class="text-[11px] text-slate-500 mt-1">Tests the Click-to-WhatsApp referral attribution payload from Instagram / Facebook to your test WhatsApp number.</p>
      </div>

      <!-- Trigger Flow Mode: Single vs Multi-Icebreaker vs Prefilled -->
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1.5">
          <i class="fa-solid fa-diagram-project text-blue-400 mr-1"></i> Choose Trigger Flow Mode
        </label>
        <div class="grid sm:grid-cols-3 gap-2 text-xs">
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="single" checked class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Single Icebreaker</div>
              <div class="text-[10px] text-slate-400 mt-0.5">Test 1 chosen question &amp; its mapped template</div>
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="multi" class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Multi-Step Flow</div>
              <div class="text-[10px] text-slate-400 mt-0.5">End-to-end: Invite &rarr; Confirm &rarr; Qualify</div>
            </div>
          </label>
          <label class="cursor-pointer border rounded-xl p-2.5 transition flex items-start gap-2 bg-slate-900 border-slate-700 hover:border-emerald-500/80 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-950/30">
            <input type="radio" name="demo-flow-mode" value="prefilled" class="accent-emerald-500 mt-0.5" />
            <div>
              <div class="font-bold text-white text-[11px]">Ad Pre-filled Text</div>
              <div class="text-[10px] text-slate-400 mt-0.5">Simulate default CTWA click message</div>
            </div>
          </label>
        </div>
      </div>

      <!-- Icebreaker Dropdown (Controlled by flow mode) -->
      <div id="demo-ice-select-wrap">
        <label class="block text-xs text-slate-300 font-medium mb-1">Choose Icebreaker Question to Trigger</label>
        <select id="demo-ice-idx" class="${ADS_INPUT} text-xs">
          ${iceOptions}
        </select>
        <p class="text-[11px] text-slate-500 mt-0.5">The engine will simulate tapping this icebreaker and deliver the mapped workflow template.</p>
      </div>

      <div class="bg-slate-950/50 border border-slate-800 rounded-lg p-3">
        <label class="flex items-start gap-2.5 cursor-pointer">
          <input type="checkbox" id="demo-send-live" checked class="accent-emerald-500 w-4 h-4 mt-0.5" />
          <div>
            <div class="text-xs text-white font-medium">Deliver live WhatsApp message via AiSensy to the entered number(s)</div>
            <div class="text-[11px] text-slate-400 mt-0.5">Sends the approved template directly to your WhatsApp so you can verify on your physical phone before spending ad money.</div>
          </div>
        </label>
      </div>

      <div id="demo-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-3 rounded-lg"></div>

      <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
        <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg">Cancel</button>
        <button type="submit" id="demo-submit-btn" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
          <i class="fa-solid fa-play"></i> Execute Demo Run
        </button>
      </div>
    </form>

    <div id="demo-results" class="hidden space-y-3 pt-2"></div>
  `;

  dialog.classList.remove('hidden');

  // Toggle Icebreaker dropdown based on Trigger Mode
  const flowRadios = body.querySelectorAll('input[name="demo-flow-mode"]');
  const iceWrap = document.getElementById('demo-ice-select-wrap');
  flowRadios.forEach((r) => {
    r.onchange = () => {
      const mode = r.value;
      if (mode === 'single') {
        if (iceWrap) iceWrap.classList.remove('hidden');
      } else {
        if (iceWrap) iceWrap.classList.add('hidden');
      }
    };
  });

  // Edit audience button inside demo modal
  const editAudBtn = document.getElementById('demo-edit-aud-btn');
  if (editAudBtn) {
    editAudBtn.onclick = () => {
      dialog.classList.add('hidden');
      openEditAudienceModal(editAudBtn.dataset.audId);
    };
  }

  const form = $('#ads-demo-form');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = $('#demo-submit-btn');
    const errBox = $('#demo-error');
    const resBox = $('#demo-results');
    errBox.classList.add('hidden');
    resBox.classList.add('hidden');

    const p1 = $('#demo-phone-1').value.trim();
    const p2 = $('#demo-phone-2').value.trim();
    const phones = [p1, p2].filter(Boolean);
    if (!phones.length) {
      errBox.textContent = 'Please enter at least 1 valid WhatsApp phone number.';
      errBox.classList.remove('hidden');
      return;
    }

    try { localStorage.setItem('rtaTestPhone', p1); } catch (e) {}

    const triggerMode = document.querySelector('input[name="demo-flow-mode"]:checked')?.value || 'single';
    const platformSource = document.querySelector('input[name="demo-platform-source"]:checked')?.value || 'Instagram';
    const iceIdx = Number($('#demo-ice-idx')?.value) || 0;
    const sendLive = $('#demo-send-live').checked;

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Executing Demo Run…';

    try {
      const resp = await api('/api/admin/ads/campaigns/demo-test', {
        method: 'POST',
        body: { campaign, phones, icebreakerIndex: iceIdx, triggerMode, platformSource, sendLive },
      });

      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check"></i> Demo Run Completed';
      form.classList.add('hidden');

      const phoneResultsHtml = resp.results.map((r) => {
        const isError = Boolean(r.sendError);
        return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 bg-slate-900 border ${isError ? 'border-rose-800/80 bg-rose-950/20' : 'border-slate-800'} rounded-lg text-xs gap-2">
          <div class="flex items-center gap-2">
            <i class="fa-brands fa-whatsapp ${isError ? 'text-rose-400' : 'text-emerald-400'}"></i>
            <span class="font-mono text-white font-medium">+${esc(r.phone)}</span>
          </div>
          <div class="flex items-center gap-2">
            ${r.liveSent ? '<span class="bg-emerald-600/20 text-emerald-300 px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1"><i class="fa-solid fa-circle-check text-[10px]"></i> Live Message Delivered</span>' : r.sendError ? `<span class="bg-rose-600/20 text-rose-300 border border-rose-500/30 px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1" title="${esc(r.sendError)}"><i class="fa-solid fa-triangle-exclamation text-[10px]"></i> ${esc(r.sendError)}</span>` : '<span class="bg-blue-600/20 text-blue-300 px-2 py-0.5 rounded text-[11px] font-semibold">Simulated (Zero Cost)</span>'}
            ${isError && matchedAud ? `<button type="button" id="demo-fix-number-btn" class="text-[11px] bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded transition">Fix Number</button>` : ''}
          </div>
        </div>
      `;
      }).join('');

      const hasSendErrors = resp.results.some((r) => r.sendError);
      const isMulti = resp.triggerMode === 'multi';

      resBox.innerHTML = `
        <div class="${hasSendErrors ? 'bg-amber-950/30 border-amber-800/60' : 'bg-emerald-950/40 border-emerald-800/60'} border rounded-xl p-4 space-y-3">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2 ${hasSendErrors ? 'text-amber-400' : 'text-emerald-400'} font-semibold text-sm">
              <i class="fa-solid ${hasSendErrors ? 'fa-triangle-exclamation' : 'fa-circle-check'} text-base"></i>
              <span>${hasSendErrors ? 'Demo Test Finished with Deliverability Notice' : 'Demo Test Successful &mdash; Zero Wasted Ad Budget!'}</span>
            </div>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">₹0 Meta Ad Spend</span>
          </div>

          <div class="flex items-center gap-2 text-xs bg-slate-900/60 border border-slate-800 p-2 rounded-lg">
            <span class="text-slate-400">Simulated Ad Placement:</span>
            <span class="font-bold ${resp.platformSource === 'Instagram' ? 'text-rose-400' : resp.platformSource === 'Facebook' ? 'text-blue-400' : 'text-emerald-400'} flex items-center gap-1">
              <i class="fa-brands ${resp.platformSource === 'Instagram' ? 'fa-instagram' : resp.platformSource === 'Facebook' ? 'fa-facebook' : 'fa-whatsapp'}"></i>
              ${esc(resp.platformSource)} Feed CTWA
            </span>
            <span class="text-slate-500 text-[11px] ml-auto">Attribution: <code>ad_id=${esc(resp.campaign.id)}</code></span>
          </div>

          <!-- Explanation of Demo Test vs Public Live Feed -->
          <div class="p-3 rounded-xl bg-blue-950/30 border border-blue-800/40 text-[11px] text-blue-200/90 leading-relaxed space-y-1.5">
            <div class="font-bold flex items-center justify-between text-blue-300">
              <span class="flex items-center gap-1.5"><i class="fa-solid fa-circle-info"></i> Why isn't this post visible in your physical Instagram/Facebook feed?</span>
              <span class="text-[9px] bg-blue-900/50 text-blue-200 px-2 py-0.5 rounded-full font-mono">₹0 Spend Protection</span>
            </div>
            <div>
              <b>Demo Test is a ₹0 ad spend sandbox.</b> It simulated the exact Meta Click-to-WhatsApp referral link, recorded attribution in your database, and dispatched the real WhatsApp message to your test number without charging your credit card.
            </div>
            <div class="text-slate-400">
              To publish this ad to real Instagram &amp; Facebook users, the ad is launched through Meta Ads Manager with an active budget. Click below to preview how it looks live in feeds:
            </div>
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Instagram')" class="text-xs bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow flex items-center gap-1.5">
                <i class="fa-brands fa-instagram"></i> 👁️ Preview Instagram Post
              </button>
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Facebook')" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-semibold px-3 py-1.5 rounded-lg transition shadow flex items-center gap-1.5">
                <i class="fa-brands fa-facebook"></i> 👁️ Preview Facebook Post
              </button>
              <button type="button" onclick="openMetaAdPreviewModal('${esc(resp.campaign.id)}', 'Story')" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5">
                <i class="fa-solid fa-mobile-screen text-amber-400"></i> Stories &amp; Reels
              </button>
              <button type="button" onclick="openMetaPublishGuideModal('${esc(resp.campaign.id)}')" class="text-xs bg-emerald-800 hover:bg-emerald-700 text-emerald-100 border border-emerald-600/50 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5">
                <i class="fa-solid fa-cloud-arrow-up"></i> Go Live on Meta Guide
              </button>
            </div>
          </div>

          <p class="text-xs text-slate-300 leading-relaxed">
            ${hasSendErrors
              ? 'One or more numbers could not receive the WhatsApp message. Because you ran this in Demo Test mode, zero Meta advertising budget was consumed.'
              : 'Your Click-to-WhatsApp campaign settings, audience targeting, and workflow routing were tested and validated end-to-end.'}
          </p>
          <div class="space-y-1.5">${phoneResultsHtml}</div>
        </div>

        <!-- Workflow Execution Breakdown -->
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div class="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-bolt text-amber-400"></i> ${isMulti ? 'Multi-Step Journey Execution Breakdown' : 'CTWA Sequence Execution Breakdown'}</span>
            <span class="text-[10px] text-emerald-400 font-mono">${resp.steps ? `${resp.steps.length} Steps Validated` : 'Sequence Validated'}</span>
          </div>

          ${resp.steps && resp.steps.length ? `
            <div class="space-y-2 pt-1">
              ${resp.steps.map((st) => `
                <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2">
                    <span class="w-5 h-5 rounded-full ${st.step === 1 ? 'bg-sky-500/20 text-sky-400 border-sky-500/30' : 'bg-emerald-600/20 text-emerald-400 border-emerald-500/30'} font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border">${st.step}</span>
                    <div>
                      <div class="font-semibold text-white text-xs flex items-center gap-2">
                        <span>${esc(st.name)}</span>
                        ${st.step === 1 ? '<span class="text-[9px] bg-sky-950 text-sky-300 border border-sky-800 px-1.5 py-0.2 rounded font-mono">Default Welcome</span>' : '<span class="text-[9px] bg-purple-950 text-purple-300 border border-purple-800 px-1.5 py-0.2 rounded font-mono">Icebreaker Flow</span>'}
                      </div>
                      <div class="text-[10px] text-slate-400 font-mono mt-0.5">${esc(st.code)} &bull; ${esc(st.template)}</div>
                      <div class="text-[11px] text-slate-300 mt-1 italic">${esc(st.trigger)}</div>
                    </div>
                  </div>
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 ${st.status === 'LIVE_DELIVERED' ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30' : st.status === 'DELIVERED_DEFAULT' ? 'bg-sky-600/20 text-sky-300 border border-sky-500/30' : 'bg-slate-800 text-slate-300'}">${esc(st.status)}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="space-y-1.5 pt-1">
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Workflow Code:</span>
                <span class="font-mono text-blue-400 font-semibold">${esc(resp.workflow.code)} &mdash; ${esc(resp.workflow.name)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-400">AiSensy Template:</span>
                <span class="font-mono text-emerald-400 font-semibold">${esc(resp.workflow.template)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-400">Triggered Message / Icebreaker:</span>
                <span class="text-slate-200">${esc(resp.icebreaker.text)}</span>
              </div>
            </div>
          `}
        </div>

        <div class="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-lg">Done</button>
          <div class="flex items-center gap-2">
            <button type="button" id="demo-rerun-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/30 px-3 py-2 rounded-lg flex items-center gap-1.5">
              <i class="fa-solid fa-rotate text-[11px]"></i> Test Another Trigger
            </button>
            <button type="button" id="demo-view-lead" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-3 py-2 rounded-lg">View in Leads Tab</button>
          </div>
        </div>
      `;
      resBox.classList.remove('hidden');

      const rerunBtn = $('#demo-rerun-btn');
      if (rerunBtn) {
        rerunBtn.onclick = () => {
          resBox.classList.add('hidden');
          form.classList.remove('hidden');
          btn.disabled = false;
          btn.innerHTML = '<i class="fa-solid fa-play"></i> Execute Demo Run';
        };
      }

      const leadBtn = $('#demo-view-lead');
      if (leadBtn) {
        leadBtn.onclick = () => {
          dialog.classList.add('hidden');
          showTab('leads');
        };
      }

      const fixBtn = $('#demo-fix-number-btn');
      if (fixBtn && matchedAud) {
        fixBtn.onclick = () => {
          dialog.classList.add('hidden');
          openEditAudienceModal(matchedAud.id);
        };
      }

      await adsLoadCampaigns(true);
      adsRenderCampaigns();
      toast('Demo test completed. Campaign marked as Demo Tested.');
    } catch (err) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-play"></i> Execute Demo Run';
      errBox.textContent = err.message || 'Demo test run failed.';
      errBox.classList.remove('hidden');
    }
  };
}
window.openDemoTestModal = openDemoTestModal;

async function loadAds() {
  if (ADS.plans && adsDirty()) return;
  const urlParams = new URLSearchParams(window.location.search);
  const curTenant = urlParams.get('tenant') || localStorage.getItem('activeTenant') || 'rta';
  const tenantQuery = `?tenant=${encodeURIComponent(curTenant)}`;

  const [adsData, campData] = await Promise.all([
    api(`/api/admin/ads${tenantQuery}`),
    api(`/api/admin/ads/campaigns${tenantQuery}`).catch(() => ({ campaigns: [] })),
  ]);
  ADS.data = adsData;
  ADS.campaigns = campData.campaigns || [];
  if (ADS.data.order && ADS.data.order.length && !ADS.data.order.includes(ADS.stream)) {
    ADS.stream = ADS.data.order[0];
  }
  if (curTenant === 'smeram' || ADS.data?.clientType === 'META_ADS_ONLY') {
    ADS.adDestination = 'facebook_instagram_direct';
    ADS.adObjective = 'Traffic';
    ADS.performanceGoal = 'Maximise number of link clicks';
  }
  adsPad(ADS.data.plans);
  adsPad(ADS.data.defaults);
  ADS.plans = adsClone(ADS.data.plans);
  adsBind();
  adsRender();
  await adsLoadBudgetBalancer();
}

// Priority 4: Live Campaign Auto-Budget Balancer (Roadmap v0.7.0)
async function adsLoadBudgetBalancer() {
  try {
    const status = await api('/api/admin/ads/rebalance-status').catch(() => null);
    if (status && status.breakdown) {
      adsRenderBudgetBalancer(status);
    }
  } catch (e) {}
}

function adsRenderBudgetBalancer(data) {
  if (!data || !data.breakdown) return;
  const b = data.breakdown;

  if ($('#balancer-total-pool')) $('#balancer-total-pool').textContent = `₹${(data.totalBudget || 1500).toLocaleString()}/day`;

  // Fresher
  if (b.FRESHER) {
    if ($('#fresher-share-badge')) $('#fresher-share-badge').textContent = `${b.FRESHER.percentageOfTotal}% Share`;
    if ($('#fresher-budget-display')) $('#fresher-budget-display').innerHTML = `₹${b.FRESHER.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#fresher-reg-count')) $('#fresher-reg-count').textContent = b.FRESHER.registrations;
    if ($('#fresher-att-count')) $('#fresher-att-count').textContent = `${Math.round(b.FRESHER.attendanceRate * 100)}%`;
  }

  // Experienced
  if (b.EXPERIENCED) {
    if ($('#exp-share-badge')) $('#exp-share-badge').textContent = `${b.EXPERIENCED.percentageOfTotal}% Share`;
    if ($('#exp-budget-display')) $('#exp-budget-display').innerHTML = `₹${b.EXPERIENCED.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#exp-reg-count')) $('#exp-reg-count').textContent = b.EXPERIENCED.registrations;
    if ($('#exp-att-count')) $('#exp-att-count').textContent = `${Math.round(b.EXPERIENCED.attendanceRate * 100)}%`;
  }

  // Senior
  if (b.SENIOR) {
    if ($('#senior-share-badge')) $('#senior-share-badge').textContent = `${b.SENIOR.percentageOfTotal}% Share`;
    if ($('#senior-budget-display')) $('#senior-budget-display').innerHTML = `₹${b.SENIOR.newBudget}<span class="text-[10px] text-slate-400 font-normal">/day</span>`;
    if ($('#senior-reg-count')) $('#senior-reg-count').textContent = b.SENIOR.registrations;
    if ($('#senior-att-count')) $('#senior-att-count').textContent = `${Math.round(b.SENIOR.attendanceRate * 100)}%`;
  }
}

// Wire the Rebalance Button
const btnRebalanceBudgets = $('#btn-rebalance-budgets');
if (btnRebalanceBudgets) {
  btnRebalanceBudgets.onclick = async () => {
    btnRebalanceBudgets.disabled = true;
    const oldHtml = btnRebalanceBudgets.innerHTML;
    btnRebalanceBudgets.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-sky-300"></i> Balancing...';
    const feedback = $('#balancer-feedback');
    if (feedback) feedback.classList.add('hidden');
    try {
      const res = await api('/api/admin/ads/rebalance-budgets', { method: 'POST', body: {} });
      adsRenderBudgetBalancer(res);
      toast(`Budgets Auto-Rebalanced! Top Performer: ${res.topPerformer}`);
      if (feedback) {
        feedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-blue-950/80 border border-blue-700/60 text-blue-200 block space-y-1';
        feedback.innerHTML = `
          <div class="font-bold text-white flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-scale-balanced text-sky-400"></i> Auto-Budget Rebalance Completed</span>
            <span class="text-[10px] bg-blue-900 px-2 py-0.5 rounded text-sky-200 font-bold">${res.mode}</span>
          </div>
          <div>${esc(res.reason)}</div>
          <div class="text-[10px] text-slate-400 pt-0.5">Freshers: ₹${res.breakdown?.FRESHER?.newBudget}/day &bull; Experienced TA: ₹${res.breakdown?.EXPERIENCED?.newBudget}/day &bull; Senior: ₹${res.breakdown?.SENIOR?.newBudget}/day</div>
        `;
      }
      const adsData = await api('/api/admin/ads');
      ADS.data = adsData;
      ADS.plans = adsClone(ADS.data.plans);
      adsRender();
    } catch (err) {
      toast(`Rebalance failed: ${err.message}`, false);
    } finally {
      btnRebalanceBudgets.disabled = false;
      btnRebalanceBudgets.innerHTML = oldHtml;
    }
  };
}

async function adsLoadCampaigns(force = false) {
  if (!ADS.campaigns || force) {
    const d = await api('/api/admin/ads/campaigns').catch(() => ({ campaigns: [] }));
    ADS.campaigns = d.campaigns || [];
  }
  return ADS.campaigns;
}

// ---------- custom / lookalike audiences (AiSensy Advertisement > Audiences) ----------

const adsCurrentAudiences = () => String(ADS.plans[ADS.stream].customAudiences || '').split(',').map((x) => x.trim()).filter(Boolean);

async function adsLoadAudiences(force = false) {
  if (!ADS.audiences || force) ADS.audiences = await api('/api/admin/ads/audiences').catch((err) => ({ audiences: [], note: err.message }));
  return ADS.audiences;
}
window.adsLoadAudiences = adsLoadAudiences;

function adsAudienceRows() {
  const q = String(ADS.audSearch || '').toLowerCase().trim();
  const selected = new Set(adsCurrentAudiences());
  const list = (ADS.audiences?.audiences || []).filter((a) => {
    if (!q) return true;
    return (
      (a.name && a.name.toLowerCase().includes(q)) ||
      (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
      (a.id && a.id.toLowerCase().includes(q)) ||
      (a.type && a.type.toLowerCase().includes(q)) ||
      (a.account && a.account.toLowerCase().includes(q))
    );
  });

  if (!list.length) {
    return `<tr><td colspan="9" class="px-3 py-6 text-xs text-slate-500 text-center">${q ? 'No audience matches your search.' : 'No audiences found. Add one below or refresh.'}</td></tr>`;
  }

  return list
    .map((a) => {
      const isSel = selected.has(a.name) || selected.has(a.id);
      const contactNums = String(a.contactNumbers || '')
        .split(/[,;\n]+/)
        .map((x) => x.replace(/\D/g, '').trim())
        .filter(Boolean);

      return `<tr class="hover:bg-slate-800/40 cursor-pointer transition ${isSel ? 'bg-emerald-950/30' : ''}" data-aud-row="${esc(a.name)}">
        <td class="w-8 text-center py-2.5 px-3">
          <input type="checkbox" data-aud="${esc(a.name)}" ${isSel ? 'checked' : ''} class="accent-emerald-500 shrink-0 w-4 h-4 cursor-pointer" />
        </td>
        <td class="font-medium text-white max-w-[190px] truncate py-2.5 px-3" title="${esc(a.name)}">
          <div class="flex items-center gap-1.5">
            <span class="truncate">${esc(a.name)}</span>
          </div>
        </td>
        <td class="py-2.5 px-3">
          ${contactNums.length ? `
            <div class="flex flex-wrap items-center gap-1.5">
              ${contactNums.map((num) => `
                <span class="inline-flex items-center gap-1 font-mono text-[11px] bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 px-2 py-0.5 rounded shadow-sm" title="WhatsApp Contact Number">
                  <i class="fa-brands fa-whatsapp text-emerald-400"></i> +${esc(num)}
                </span>
              `).join('')}
              <button type="button" data-aud-quick-test="${esc(a.id)}" class="text-[10px] bg-emerald-700/40 hover:bg-emerald-600/60 text-emerald-300 border border-emerald-600/40 px-1.5 py-0.5 rounded transition flex items-center gap-1" title="Test campaign message to this contact">
                <i class="fa-solid fa-play text-[9px]"></i> Test
              </button>
            </div>
          ` : `
            <button type="button" data-aud-edit="${esc(a.id)}" class="text-[11px] text-slate-500 hover:text-blue-400 italic flex items-center gap-1 transition">
              <i class="fa-solid fa-plus text-[10px]"></i> Add contact number
            </button>
          `}
        </td>
        <td class="font-mono text-xs text-slate-400 py-2.5 px-3">${esc(a.id)}</td>
        <td class="py-2.5 px-3">${badge(a.type || 'CUSTOM', /look/i.test(a.type) ? 'bg-violet-600/20 text-violet-300' : 'bg-blue-600/20 text-blue-300')}</td>
        <td class="text-xs text-slate-300 font-mono py-2.5 px-3">${esc(a.size || '1,000')}</td>
        <td class="text-xs text-slate-400 py-2.5 px-3">${esc(a.updated || 'Oct 18, 2026')}</td>
        <td class="text-xs text-slate-400 font-mono py-2.5 px-3">${esc(a.account || 'act_1637592700812268')}</td>
        <td class="py-2.5 px-3 text-right whitespace-nowrap">
          <button type="button" data-aud-edit="${esc(a.id)}" title="Edit audience &amp; contact numbers" class="text-slate-400 hover:text-blue-400 p-1 mr-1 transition">
            <i class="fa-solid fa-pen-to-square text-xs"></i>
          </button>
          ${a.source === 'Meta' ? '' : `<button type="button" data-aud-delete="${esc(a.id)}" title="Remove from list" class="text-slate-500 hover:text-rose-400 p-1 transition"><i class="fa-solid fa-trash-can text-xs"></i></button>`}
        </td>
      </tr>`;
    })
    .join('');
}

async function adsRenderAudiences() {
  const box = document.getElementById('ads-audiences');
  if (!box) return;
  if (!ADS.audiences) box.innerHTML = '<div class="text-xs text-slate-400 py-2">Loading audiences from AiSensy...</div>';
  await adsLoadAudiences();
  const selected = adsCurrentAudiences();
  const list = ADS.audiences?.audiences || [];

  box.innerHTML = `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="text-xs font-semibold text-slate-200">AiSensy Custom &amp; Lookalike Audiences</div>
          <div class="text-[11px] text-slate-400">Search, select, and edit existing audiences from your AiSensy Advertisement dashboard</div>
        </div>
        <div class="flex items-center gap-3">
          <a href="https://www.app.aisensy.com/projects/69d1f9ba1e56fa0df1edfcf6/advertisement/audiences" target="_blank" class="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition">
            <i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i> AiSensy Audiences
          </a>
          <span class="text-xs text-emerald-400 font-semibold bg-emerald-950/70 border border-emerald-800/60 px-2.5 py-0.5 rounded-full">${selected.length} selected</span>
        </div>
      </div>

      <!-- Search bar & Quick actions -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative flex-1 min-w-[240px]">
          <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs"></i>
          <input id="ads-aud-search" value="${esc(ADS.audSearch || '')}" placeholder="Search audiences by Name, Contact Number, Audience ID, or Type..." class="${ADS_INPUT} pl-8 text-xs" />
        </div>
        <button type="button" id="ads-aud-select-all-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-lg transition">Select All Filtered</button>
        <button type="button" id="ads-aud-clear-all-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-lg transition">Clear Selection</button>
      </div>

      <!-- Selected badges pill display -->
      ${selected.length ? `
        <div class="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950/60 border border-slate-800 rounded-lg">
          <span class="text-[11px] text-slate-500 mr-1 font-medium">Selected:</span>
          ${selected.map((name) => {
            const aud = list.find((x) => x.name === name || x.id === name);
            return `<span class="bg-emerald-950/80 text-emerald-300 border border-emerald-800/60 rounded-full px-2.5 py-0.5 text-xs flex items-center gap-1.5">
              <span>${esc(name)}</span>
              ${aud?.contactNumbers ? `<span class="text-[10px] text-emerald-400/80 font-mono">(+${esc(aud.contactNumbers.split(',')[0].trim())})</span>` : ''}
              ${aud ? `<button type="button" data-aud-edit="${esc(aud.id)}" class="text-slate-400 hover:text-white ml-0.5" title="Edit this audience"><i class="fa-solid fa-pen text-[10px]"></i></button>` : ''}
              <button type="button" data-aud-remove="${esc(name)}" class="text-emerald-400 hover:text-white font-bold text-sm leading-none">&times;</button>
            </span>`;
          }).join('')}
        </div>
      ` : ''}

      <!-- High-Density Audience Table -->
      <div class="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/60 shadow-sm">
        <div class="overflow-x-auto max-h-72 custom-scrollbar">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase text-[11px] tracking-wider font-semibold sticky top-0 backdrop-blur z-10">
              <tr>
                <th class="w-8 text-center py-2.5 px-3">
                  <input type="checkbox" id="ads-aud-select-all" class="accent-emerald-500 cursor-pointer" title="Select / Deselect all" />
                </th>
                <th class="py-2.5 px-3">Custom &amp; Lookalike Audience Name</th>
                <th class="py-2.5 px-3">WhatsApp Contact Number(s)</th>
                <th class="py-2.5 px-3">Audience ID</th>
                <th class="py-2.5 px-3">Type</th>
                <th class="py-2.5 px-3">Estimated Size</th>
                <th class="py-2.5 px-3">Last Updated</th>
                <th class="py-2.5 px-3">Account ID</th>
                <th class="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody id="ads-aud-list" class="divide-y divide-slate-800/80">
              ${adsAudienceRows()}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Helpful guide: Identifying wrong customer contact numbers & avoiding wasted ad budget -->
      <div class="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 space-y-2 text-xs">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2 font-semibold text-slate-200">
            <i class="fa-solid fa-shield-halved text-emerald-400"></i>
            <span>How do we identify if a customer contact number is wrong?</span>
          </div>
          <span class="text-[11px] text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-2 py-0.5 rounded-full font-mono">Zero Wasted Budget Protection</span>
        </div>
        <p class="text-slate-400 leading-relaxed text-[11px]">
          To prevent wasting message fees or failing live Meta ad conversions, the engine uses a 2-step verification system:
        </p>
        <div class="grid sm:grid-cols-2 gap-2.5 pt-1 text-[11px]">
          <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1">
            <div class="font-semibold text-slate-300 flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 text-[10px] flex items-center justify-center font-bold">1</span>
              <span>Instant Format Verification (E.164)</span>
            </div>
            <p class="text-slate-400">Numbers must contain 10–15 digits including country code (e.g. <span class="font-mono text-emerald-300">919876543210</span> for India). Any missing digits, letters, or invalid length are flagged in real-time before saving.</p>
          </div>
          <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1">
            <div class="font-semibold text-slate-300 flex items-center gap-1.5">
              <span class="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] flex items-center justify-center font-bold">2</span>
              <span>Pre-Flight Demo Test (AiSensy/Meta API)</span>
            </div>
            <p class="text-slate-400">Click <strong class="text-emerald-300">Test</strong> on any audience. The engine queries the Meta/AiSensy API for that number. If the number is a landline or not on WhatsApp, Meta returns error <code class="font-mono text-rose-300 bg-rose-950/60 px-1 py-0.5 rounded">131026: Undeliverable</code> and flags it without spending live ad budget.</p>
          </div>
        </div>
      </div>

      ${ADS.audiences.note ? `<div class="text-[11px] text-slate-500 italic"><i class="fa-solid fa-circle-info text-blue-400 mr-1"></i> ${esc(ADS.audiences.note)}</div>` : ''}

      <!-- Add new custom audience accordion -->
      <details class="border border-slate-800 rounded-lg bg-slate-950/30">
        <summary class="px-3 py-2 text-xs text-slate-300 font-medium cursor-pointer hover:text-white transition flex items-center gap-1.5">
          <i class="fa-solid fa-plus text-emerald-400 text-[11px]"></i> Add another custom / lookalike audience manually
        </summary>
        <div class="p-3 grid md:grid-cols-4 gap-2.5 border-t border-slate-800/60 mt-1">
          <input id="ads-aud-name" placeholder="Custom &amp; Lookalike Audience Name" class="${ADS_INPUT} md:col-span-2 text-xs" />
          <input id="ads-aud-contacts" placeholder="WhatsApp Contact Number(s) e.g. 919876543210" class="${ADS_INPUT} font-mono text-xs md:col-span-2" />
          <input id="ads-aud-id" placeholder="Audience ID (e.g. 120256...)" class="${ADS_INPUT} font-mono text-xs" />
          <select id="ads-aud-type" class="${ADS_INPUT} text-xs"><option>CUSTOM</option><option>LOOKALIKE</option></select>
          <input id="ads-aud-size" placeholder="Estimated Size (e.g. 1000)" class="${ADS_INPUT} text-xs" />
          <input id="ads-aud-account" placeholder="Account ID" value="act_1637592700812268" class="${ADS_INPUT} font-mono text-xs" />
          <button type="button" data-aud-save class="text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-medium rounded-lg px-3 py-1.5 transition md:col-span-4">Save &amp; Select</button>
        </div>
      </details>

      <div class="text-[11px] text-slate-400 pt-1 flex flex-wrap items-center justify-between gap-2">
        <span>Need a new audience file? Export contacts from engine and upload to AiSensy / Meta:</span>
        <div class="flex flex-wrap gap-2">
          ${[['students', 'Enrolled students'], ['attended', 'Webinar attendees'], ['registered', 'All registered leads']].map(([seg, label]) => `<button type="button" data-aud-export="${seg}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-md transition flex items-center gap-1"><i class="fa-solid fa-download text-[11px]"></i> ${label}</button>`).join('')}
        </div>
      </div>
    </div>`;
}

function openEditAudienceModal(audId) {
  const dialog = document.getElementById('ads-aud-edit-dialog');
  const body = document.getElementById('ads-aud-edit-body');
  if (!dialog || !body) return;

  const a = (ADS.audiences?.audiences || []).find((x) => x.id === audId) || {
    id: audId,
    name: 'Custom Audience',
    contactNumbers: '',
    type: 'CUSTOM',
    size: '1000',
    account: 'act_1637592700812268',
  };

  body.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
      <div>
        <div class="flex items-center gap-2">
          <span class="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 font-bold text-sm flex items-center justify-center border border-blue-500/30">
            <i class="fa-solid fa-pen-to-square"></i>
          </span>
          <span class="font-semibold text-white text-base">Edit Custom &amp; Lookalike Audience</span>
        </div>
        <p class="text-xs text-slate-400 mt-1">
          Update audience attributes, associated WhatsApp contact numbers, and verify deliverability before saving or running demo tests.
        </p>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white p-1 text-lg leading-none">&times;</button>
    </div>

    <form id="aud-edit-form" class="space-y-4 pt-1">
      <div>
        <label class="block text-xs text-slate-300 font-medium mb-1">
          Custom &amp; Lookalike Audience Name <span class="text-rose-400">*</span>
        </label>
        <input id="aud-edit-name" value="${esc(a.name)}" class="${ADS_INPUT}" required placeholder="e.g. Customer Test auidence" />
      </div>

      <div>
        <div class="flex items-center justify-between mb-1">
          <label class="block text-xs text-slate-300 font-medium">
            <i class="fa-brands fa-whatsapp text-emerald-400 mr-1"></i> WhatsApp Contact Number(s) for Audience &amp; Demo Testing
          </label>
          <span class="text-[11px] text-slate-400">10-15 digits with country code</span>
        </div>
        <textarea id="aud-edit-contacts" rows="2" class="${ADS_INPUT} font-mono text-xs" placeholder="e.g. 919876543210, 919876543211">${esc(a.contactNumbers || '')}</textarea>
        <div id="aud-edit-phone-feedback" class="mt-1.5 space-y-1"></div>
        <p class="text-[11px] text-slate-500 mt-1">
          Associated WhatsApp phone numbers for this audience. Pre-populates the Demo Test Runner so you can test before spending budget.
        </p>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">
            Audience ID (Meta / AiSensy) <span class="text-rose-400">*</span>
          </label>
          <input id="aud-edit-id" value="${esc(a.id)}" class="${ADS_INPUT} font-mono text-xs" required placeholder="e.g. 120256321785850397" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Audience Type</label>
          <select id="aud-edit-type" class="${ADS_INPUT} text-xs">
            <option value="CUSTOM" ${a.type === 'CUSTOM' ? 'selected' : ''}>CUSTOM</option>
            <option value="LOOKALIKE" ${a.type === 'LOOKALIKE' ? 'selected' : ''}>LOOKALIKE</option>
          </select>
        </div>
      </div>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Estimated Audience Size</label>
          <input id="aud-edit-size" value="${esc(a.size || '1000')}" class="${ADS_INPUT} text-xs" placeholder="e.g. 1,000" />
        </div>
        <div>
          <label class="block text-xs text-slate-300 font-medium mb-1">Meta Ad Account ID</label>
          <input id="aud-edit-account" value="${esc(a.account || 'act_1637592700812268')}" class="${ADS_INPUT} font-mono text-xs" placeholder="act_1637592700812268" />
        </div>
      </div>

      <!-- How to identify wrong contact numbers guidance box -->
      <div class="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1.5">
        <div class="font-semibold text-slate-200 flex items-center gap-1.5">
          <i class="fa-solid fa-circle-question text-amber-400"></i>
          <span>How do we identify if a contact number is wrong?</span>
        </div>
        <p class="text-slate-400 text-[11px] leading-relaxed">
          1. <strong>Format Check:</strong> Country code must be included without '+' or spaces (e.g. <code class="font-mono text-emerald-300">919876543210</code> for India 🇮🇳).<br />
          2. <strong>WhatsApp Deliverability:</strong> Click <strong>"Quick Test Deliverability"</strong> below to send a live test ping. If the number is wrong, landline, or unregistered, Meta returns error code <code class="font-mono text-rose-300">131026: Undeliverable</code> instantly without wasting ad budget.
        </p>
      </div>

      <div id="aud-edit-error" class="hidden text-xs bg-rose-950/40 border border-rose-800/60 text-rose-300 p-2.5 rounded-lg"></div>

      <div class="pt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
        <div class="flex items-center gap-2">
          <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3.5 py-2 rounded-lg transition">Cancel</button>
          <button type="button" id="aud-edit-test-btn" class="text-xs bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-600/30 px-3 py-2 rounded-lg flex items-center gap-1.5 transition">
            <i class="fa-solid fa-play text-[10px]"></i> Quick Test Deliverability
          </button>
        </div>
        <button type="submit" id="aud-edit-save-btn" class="text-xs bg-blue-600 hover:bg-blue-500 text-white font-medium px-4 py-2 rounded-lg flex items-center gap-1.5 shadow transition">
          <i class="fa-solid fa-check"></i> Save Audience Changes
        </button>
      </div>
    </form>
  `;

  dialog.classList.remove('hidden');

  // Real-time phone number format validator
  const contactsInput = document.getElementById('aud-edit-contacts');
  const feedbackEl = document.getElementById('aud-edit-phone-feedback');

  const updateFeedback = () => {
    if (!contactsInput || !feedbackEl) return;
    const raw = contactsInput.value.trim();
    if (!raw) {
      feedbackEl.innerHTML = '<span class="text-slate-500 italic text-[11px]">No contact numbers entered yet.</span>';
      return;
    }
    const parts = raw.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
    const checks = parts.map((p) => {
      const digits = p.replace(/\D/g, '');
      const valid = digits.length >= 10 && digits.length <= 15;
      const isIndia = digits.startsWith('91') && digits.length === 12;
      return { p, digits, valid, isIndia };
    });

    feedbackEl.innerHTML = checks.map((c) => {
      if (c.valid) {
        return `<div class="text-emerald-400 text-[11px] flex items-center gap-1.5">
          <i class="fa-solid fa-circle-check"></i>
          <span>Valid format: <strong>+${esc(c.digits)}</strong> ${c.isIndia ? '(India 🇮🇳)' : '(International)'} &mdash; Ready for WhatsApp delivery</span>
        </div>`;
      } else {
        return `<div class="text-rose-400 text-[11px] flex items-center gap-1.5">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>Invalid number: "<strong>${esc(c.p)}</strong>". Found ${c.digits.length} digits. Needs 10–15 digits with country code (e.g. 919876543210).</span>
        </div>`;
      }
    }).join('');
  };

  if (contactsInput) {
    contactsInput.addEventListener('input', updateFeedback);
    updateFeedback();
  }

  // Quick test button
  const testBtn = document.getElementById('aud-edit-test-btn');
  if (testBtn) {
    testBtn.onclick = () => {
      dialog.classList.add('hidden');
      const curName = document.getElementById('aud-edit-name')?.value || a.name;
      openDemoTestModal({
        id: `camp_test_${Date.now()}`,
        name: `Audience Test - ${curName}`,
        stream: ADS.stream,
        customAudiences: curName,
        dailyBudget: 500,
        durationDays: 7,
        platforms: ['Instagram', 'Facebook'],
      });
    };
  }

  // Form submit (save changes)
  const form = document.getElementById('aud-edit-form');
  if (form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const saveBtn = document.getElementById('aud-edit-save-btn');
      const errEl = document.getElementById('aud-edit-error');
      if (errEl) errEl.classList.add('hidden');
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving…';
      }

      try {
        const payload = {
          name: document.getElementById('aud-edit-name').value.trim(),
          contactNumbers: document.getElementById('aud-edit-contacts').value.trim(),
          id: document.getElementById('aud-edit-id').value.trim(),
          type: document.getElementById('aud-edit-type').value,
          size: document.getElementById('aud-edit-size').value.trim(),
          account: document.getElementById('aud-edit-account').value.trim(),
        };

        await api(`/api/admin/ads/audiences/${encodeURIComponent(a.id)}`, {
          method: 'PUT',
          body: payload,
        });

        // Update active selection if name changed
        if (a.name !== payload.name) {
          const cur = adsCurrentAudiences();
          if (cur.includes(a.name)) {
            adsSetAudiences(cur.map((n) => (n === a.name ? payload.name : n)));
          }
        }

        await adsLoadAudiences(true);
        adsRenderAudiences();
        dialog.classList.add('hidden');
        toast(`Audience "${payload.name}" updated successfully!`);
      } catch (err) {
        if (errEl) {
          errEl.textContent = err.message || 'Failed to update audience.';
          errEl.classList.remove('hidden');
        } else {
          toast(err.message, false);
        }
      } finally {
        if (saveBtn) {
          saveBtn.disabled = false;
          saveBtn.innerHTML = '<i class="fa-solid fa-check"></i> Save Audience Changes';
        }
      }
    };
  }
}
window.openEditAudienceModal = openEditAudienceModal;

function adsSetAudiences(names) {
  ADS.plans[ADS.stream].customAudiences = [...new Set(names)].join(', ');
  adsMarkDirty();
  adsRenderAudiences();
  if (typeof updateWizAudiencePills === 'function') {
    const curSet = new Set(names);
    document.querySelectorAll('.wiz-aud-checkbox').forEach((cb) => {
      cb.checked = curSet.has(cb.value);
    });
    updateWizAudiencePills();
  }
}

function adsAudienceLabels() {
  const list = ADS.audiences?.audiences || [];
  return adsCurrentAudiences().map((n) => {
    const a = list.find((x) => x.name === n || x.id === n);
    return a ? `${a.name} (${a.type}, ID ${a.id})` : n;
  });
}

document.addEventListener('input', (e) => {
  if (e.target.id !== 'ads-aud-search') return;
  ADS.audSearch = e.target.value;
  const tbody = document.getElementById('ads-aud-list');
  if (tbody) tbody.innerHTML = adsAudienceRows();
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'ads-aud-select-all') {
    const q = String(ADS.audSearch || '').toLowerCase().trim();
    const list = (ADS.audiences?.audiences || []).filter((a) => {
      if (!q) return true;
      return (
        (a.name && a.name.toLowerCase().includes(q)) ||
        (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.type && a.type.toLowerCase().includes(q)) ||
        (a.account && a.account.toLowerCase().includes(q))
      );
    });
    if (e.target.checked) {
      const merged = [...new Set([...adsCurrentAudiences(), ...list.map((a) => a.name)])];
      adsSetAudiences(merged);
    } else {
      const removeSet = new Set(list.map((a) => a.name));
      adsSetAudiences(adsCurrentAudiences().filter((n) => !removeSet.has(n)));
    }
    return;
  }
  if (e.target.dataset?.aud !== undefined) {
    const name = e.target.dataset.aud;
    const names = adsCurrentAudiences().filter((n) => n !== name);
    adsSetAudiences(e.target.checked ? [...names, name] : names);
  }
});

document.addEventListener('click', async (e) => {
  const editBtn = e.target.closest('[data-aud-edit]');
  if (editBtn) {
    e.preventDefault();
    e.stopPropagation();
    openEditAudienceModal(editBtn.dataset.audEdit);
    return;
  }
  const qTestBtn = e.target.closest('[data-aud-quick-test]');
  if (qTestBtn) {
    e.preventDefault();
    e.stopPropagation();
    const aud = (ADS.audiences?.audiences || []).find((x) => x.id === qTestBtn.dataset.audQuickTest);
    if (aud) {
      openDemoTestModal({
        id: `camp_test_${Date.now()}`,
        name: `${ADS.data?.streams?.[ADS.stream]?.name || ADS.stream} - ${aud.name}`,
        stream: ADS.stream,
        customAudiences: aud.name,
        dailyBudget: 500,
        durationDays: 7,
        platforms: ['Instagram', 'Facebook'],
      });
    }
    return;
  }
  const row = e.target.closest('[data-aud-row]');
  if (row && !e.target.closest('input') && !e.target.closest('button')) {
    const name = row.dataset.audRow;
    const cur = adsCurrentAudiences();
    adsSetAudiences(cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]);
    return;
  }
  const removeBtn = e.target.closest('[data-aud-remove]');
  if (removeBtn) {
    const name = removeBtn.dataset.audRemove;
    adsSetAudiences(adsCurrentAudiences().filter((n) => n !== name));
    return;
  }
  if (e.target.closest('#ads-aud-select-all-btn')) {
    const q = String(ADS.audSearch || '').toLowerCase().trim();
    const list = (ADS.audiences?.audiences || []).filter((a) => {
      if (!q) return true;
      return (
        (a.name && a.name.toLowerCase().includes(q)) ||
        (a.contactNumbers && a.contactNumbers.toLowerCase().includes(q)) ||
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.type && a.type.toLowerCase().includes(q)) ||
        (a.account && a.account.toLowerCase().includes(q))
      );
    });
    const merged = [...new Set([...adsCurrentAudiences(), ...list.map((a) => a.name)])];
    adsSetAudiences(merged);
    return;
  }
  if (e.target.closest('#ads-aud-clear-all-btn')) {
    adsSetAudiences([]);
    return;
  }
  const save = e.target.closest('[data-aud-save]');
  const del = e.target.closest('[data-aud-delete]');
  const exp = e.target.closest('[data-aud-export]');
  if (save) {
    try {
      const body = {
        name: document.getElementById('ads-aud-name').value,
        contactNumbers: document.getElementById('ads-aud-contacts')?.value || '',
        id: document.getElementById('ads-aud-id').value,
        type: document.getElementById('ads-aud-type').value,
        size: document.getElementById('ads-aud-size').value,
        account: document.getElementById('ads-aud-account').value,
      };
      const r = await api('/api/admin/ads/audiences', { method: 'POST', body });
      await adsLoadAudiences(true);
      adsSetAudiences([...adsCurrentAudiences(), r.audience.name]);
      toast(`Added "${r.audience.name}" and selected it.`);
    } catch (err) {
      toast(err.message, false);
    }
  } else if (del) {
    e.preventDefault();
    const a = (ADS.audiences.audiences || []).find((x) => x.id === del.dataset.audDelete);
    if (!confirm(`Remove "${a?.name}" from this list? It stays in AiSensy.`)) return;
    await api(`/api/admin/ads/audiences/${del.dataset.audDelete}`, { method: 'DELETE' }).catch((err) => toast(err.message, false));
    await adsLoadAudiences(true);
    adsSetAudiences(adsCurrentAudiences().filter((n) => n !== a?.name));
  } else if (exp) {
    try {
      const res = await fetch(`/api/admin/ads/audience-export?segment=${exp.dataset.audExport}&stream=${ADS.stream}`, { headers: { 'x-admin-token': token } });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Export failed (${res.status})`);
      const blob = await res.blob();
      const rows = (await blob.text()).split('\n').length - 1;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `rta-${ADS.stream.toLowerCase()}-${exp.dataset.audExport}.csv` });
      a.click();
      toast(rows ? `${rows} contact(s) exported.` : 'No contacts in this group yet. The file has only the header row.', Boolean(rows));
    } catch (err) {
      toast(err.message, false);
    }
  }
});

// ---------- phone preview: ad -> WhatsApp chat -> engine journey (dry run, nothing is sent) ----------

const PHONE = { forStream: null, screen: 'ad', platform: 'Instagram', log: [], state: null, stream: null, busy: false, name: 'Asha' };

const waFormat = (text) =>
  esc(text)
    .replace(/\*([^*\n]+)\*/g, '<b>$1</b>')
    .replace(/(^|\s)_([^_\n]+)_/g, '$1<i>$2</i>')
    .replace(/~([^~\n]+)~/g, '<s>$1</s>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<span class="text-sky-700 underline break-all">$1</span>')
    .replace(/\n/g, '<br>');

function phoneReset() {
  const p = ADS.plans[ADS.stream] || {};
  PHONE.forStream = ADS.stream;
  const prefilled = p.prefilledMessage || ADS.data?.streams?.[ADS.stream]?.prefilledMessage || (ADS.stream === 'EXPERIENCED' ? 'Hi, I am interested in joining the High Paid Recruiter webinar for experienced TA. Please register me!' : ADS.stream === 'SENIOR' ? 'Hi, I am interested in joining the 10X Interview Program webinar for senior job seekers. Please register me!' : 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!');
  const greetingText = p.greeting || 'Hi! 👋 Welcome to Recruitment Training Academy. Tap a question below to get your FREE webinar details.';
  PHONE.log = [
    { type: 'user', body: prefilled },
    { type: 'bot', body: greetingText, buttons: [] },
    { type: 'icebreakers' },
  ];
  PHONE.state = null;
  PHONE.stream = null;
  PHONE.busy = false;
}

function phoneAdScreen(p) {
  const ig = PHONE.platform === 'Instagram';
  const poster = p.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg');
  return `
    <div class="bg-white text-slate-900 h-full overflow-y-auto custom-scrollbar flex flex-col justify-between">
      <div>
        <!-- Feed Post Header -->
        <div class="flex items-center gap-2 px-3 py-2 ${ig ? '' : 'border-b border-slate-100'}">
          <img src="/img/rta-logo.png" class="w-8 h-8 rounded-full object-cover bg-slate-900" alt="RTA" />
          <div class="leading-tight">
            <div class="text-[12px] font-bold ${ig ? 'text-slate-900' : 'text-blue-900'}">${ig ? 'recruitmenttrainingacademy' : 'Recruitment Training Academy'}</div>
            <div class="text-[10px] text-slate-500 flex items-center gap-1">
              <span>Sponsored</span>
              ${ig ? '' : '<i class="fa-solid fa-earth-americas text-[9px] text-slate-400"></i>'}
            </div>
          </div>
          <i class="fa-solid fa-ellipsis ml-auto text-slate-400 text-xs"></i>
        </div>

        ${ig ? '' : `<div class="px-3 py-2 text-[12px] leading-snug text-slate-800">${esc(p.primaryText)}</div>`}

        <!-- Creative Poster Container -->
        <div class="aspect-square relative overflow-hidden bg-black flex items-center justify-center border-y border-slate-200">
          <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Creative Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg';" />
          <div class="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
            <i class="fa-solid fa-bolt text-amber-400"></i> ${ig ? 'Instagram CTWA' : 'Facebook CTWA'}
          </div>
        </div>

        <!-- Meta CTA Link Bar -->
        ${ig ? `
          <button data-phone="ad-send-msg" class="w-full flex items-center justify-between px-3 py-2.5 bg-[#3797f0] hover:bg-[#1877f2] text-white text-[12px] font-bold transition shadow-sm">
            <span>Send WhatsApp Message</span>
            <span class="flex items-center gap-1 text-[11px] bg-white/20 px-2 py-0.5 rounded"><i class="fa-brands fa-whatsapp text-sm"></i> Chat &gt;</span>
          </button>
        ` : `
          <div class="bg-slate-100 p-2.5 flex items-center justify-between border-b border-slate-200">
            <div class="leading-tight">
              <div class="text-[9px] text-slate-500 uppercase font-bold tracking-wider">WHATSAPP · FREE WEBINAR</div>
              <div class="text-[12px] font-bold text-slate-900 truncate max-w-[150px]">${esc(p.headline)}</div>
            </div>
            <button data-phone="ad-send-msg" class="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold px-2.5 py-1.5 rounded transition flex items-center gap-1 shrink-0 shadow-xs">
              <i class="fa-brands fa-whatsapp text-emerald-600 text-xs"></i> Send Message
            </button>
          </div>
        `}

        ${ig ? `<div class="px-3 py-2 text-[12px] leading-snug"><b>recruitmenttrainingacademy</b> ${esc(p.primaryText)}</div>` : ''}
      </div>

      <!-- Engagement Icons -->
      <div class="px-3 py-2 flex items-center gap-4 text-slate-600 text-base border-t border-slate-100 bg-white">
        <i class="fa-regular fa-heart hover:text-rose-500 cursor-pointer"></i>
        <i class="fa-regular fa-comment hover:text-blue-500 cursor-pointer"></i>
        <i class="fa-regular fa-paper-plane hover:text-emerald-500 cursor-pointer"></i>
        ${ig ? '<i class="fa-regular fa-bookmark ml-auto hover:text-slate-900 cursor-pointer"></i>' : ''}
      </div>
    </div>`;
}

function phoneBubble(item, idx) {
  if (item.type === 'user') {
    return `<div class="flex justify-end"><div class="bg-[#d9fdd3] rounded-lg rounded-tr-none px-2.5 py-1.5 max-w-[85%] text-[13px] shadow-sm">${waFormat(item.body)}<div class="text-[10px] text-slate-500 text-right mt-0.5">now <i class="fa-solid fa-check-double text-sky-500"></i></div></div></div>`;
  }
  if (item.type === 'time') return `<div class="text-center"><span class="inline-block bg-[#e1f2fa] text-slate-600 text-[11px] rounded-md px-2 py-0.5 shadow-sm">${esc(item.body)}</span></div>`;
  if (item.type === 'note') return `<div class="text-center"><span class="inline-block bg-amber-100 text-amber-900 text-[11px] rounded-md px-2 py-1 max-w-[90%]">${esc(item.body)}</span></div>`;
  if (item.type === 'typing') return `<div class="flex"><div class="bg-white rounded-lg px-3 py-2 text-slate-400 text-[13px] shadow-sm"><i class="fa-solid fa-ellipsis fa-beat-fade"></i></div></div>`;
  if (item.type === 'icebreakers') {
    const ice = ADS.plans[ADS.stream].icebreakers.map((x) => (typeof x === 'object' ? x.text : x)).filter(Boolean);
    if (!ice.length) {
      return `<div class="text-center text-[12px] text-slate-400 p-3 bg-white/70 rounded-lg">No icebreakers configured yet. Add one in Section 4 on the left.</div>`;
    }
    return `<div class="space-y-1.5 pt-1">
      <div class="text-[11px] font-semibold text-slate-700 px-1 flex items-center justify-between">
        <span><i class="fa-solid fa-hand-pointer text-emerald-600 mr-1"></i> Icebreaker Questions (Tap to start):</span>
        <span class="text-[10px] text-slate-500 font-normal">Workflow triggers on tap</span>
      </div>
      ${ice.map((q, i) => `<button data-phone-ice="${i}" class="w-full bg-white text-[#027eb5] text-[13px] rounded-lg px-3 py-2 shadow-sm text-left hover:bg-slate-50 transition border border-slate-100 flex items-center justify-between group">
        <span>${esc(q)}</span>
        <i class="fa-solid fa-chevron-right text-[10px] text-slate-300 group-hover:text-[#027eb5]"></i>
      </button>`).join('')}
      <div class="text-center text-[10px] text-slate-500 italic">Tap any question above to start that mapped workflow</div>
    </div>`;
  }
  if (item.type === 'choices') {
    return `<div class="space-y-1">${item.choices.map((c, i) => `<button data-phone-choice="${idx}:${i}" class="w-full border border-dashed border-slate-400 text-slate-600 text-[12px] rounded-lg px-3 py-1.5 bg-white/70 hover:bg-white"><i class="fa-solid fa-flask"></i> Simulate: ${esc(c.label)}</button>`).join('')}</div>`;
  }
  const warn = item.status && item.status !== 'APPROVED' ? `<div class="text-[10px] text-rose-600 font-semibold mb-0.5">Template ${esc(item.status)}: skipped until approved</div>` : '';
  const off = item.enabled === false ? '<div class="text-[10px] text-rose-600 font-semibold mb-0.5">Workflow switched off: not sent</div>' : '';
  const buttons = (item.buttons || [])
    .map((b) => `<button ${b.url ? '' : `data-phone-reply="${esc(b.title)}"`} class="mt-0.5 w-full bg-white text-[#027eb5] text-[13px] rounded-lg px-3 py-1.5 shadow-sm ${b.url ? 'cursor-default' : 'hover:bg-slate-50'}">${b.url ? '<i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i> ' : '<i class="fa-solid fa-reply text-[11px]"></i> '}${esc(b.title)}</button>`)
    .join('');
  return `<div class="flex"><div class="max-w-[88%]">
      <div class="bg-white rounded-lg rounded-tl-none px-2.5 py-1.5 text-[13px] shadow-sm ${item.to === 'counsellor' ? 'border-l-4 border-amber-400' : ''}">
        ${item.code ? `<div class="text-[10px] text-slate-400 mb-0.5">${esc(item.code)} &middot; ${esc(item.template)}${item.to === 'counsellor' ? ' &middot; to counsellor' : ''}</div>` : '<div class="text-[10px] text-emerald-600 font-semibold mb-0.5 flex items-center gap-1"><i class="fa-solid fa-robot"></i> Automated Greeting (Default Welcome)</div>'}
        ${warn}${off}
        ${waFormat(item.body)}
        <div class="text-[10px] text-slate-400 text-right mt-0.5">${item.code ? 'template' : 'default welcome'}</div>
      </div>${buttons}
    </div></div>`;
}

function phoneChatScreen() {
  return `
    <div class="flex flex-col h-full bg-[#efeae2] text-slate-900">
      <div class="bg-[#008069] text-white flex items-center gap-2 px-2 py-2 shadow">
        <button data-phone="back" class="px-1"><i class="fa-solid fa-arrow-left"></i></button>
        <img src="/img/rta-logo.png" class="w-8 h-8 rounded-full object-cover bg-slate-900" alt="" />
        <div class="leading-tight"><div class="text-[13px] font-semibold">Recruitment Training Academy <i class="fa-solid fa-circle-check text-[10px] text-emerald-200"></i></div><div class="text-[10px] text-emerald-100">Business account</div></div>
      </div>
      <div id="phone-chat" class="flex-1 overflow-y-auto px-2 py-3 space-y-2 custom-scrollbar">${PHONE.log.map(phoneBubble).join('')}</div>
      <div class="bg-[#f0f2f5] px-2 py-1.5 flex items-center gap-2 text-slate-500 text-sm"><i class="fa-regular fa-face-smile"></i><div class="flex-1 bg-white rounded-full px-3 py-1 text-[12px] text-slate-400">Message</div><i class="fa-solid fa-microphone"></i></div>
    </div>`;
}

function phoneRender() {
  const box = document.getElementById('ads-phone');
  if (!box) return;
  if (PHONE.forStream !== ADS.stream) phoneReset();
  const p = ADS.plans[ADS.stream];
  box.innerHTML = `
    <div class="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 shadow-xl space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="font-semibold text-white text-sm flex items-center gap-1.5"><i class="fa-solid fa-mobile-screen text-blue-400"></i> Phone Preview</div>
        <div class="flex gap-1 text-xs">
          ${['Instagram', 'Facebook'].map((pl) => `<button data-phone-platform="${pl}" class="px-2 py-1 rounded transition ${PHONE.screen === 'ad' && PHONE.platform === pl ? 'bg-blue-600 text-white font-medium shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">${pl}</button>`).join('')}
          <button data-phone="open-chat" class="px-2 py-1 rounded transition ${PHONE.screen === 'chat' ? 'bg-emerald-600 text-white font-medium shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}">WhatsApp</button>
        </div>
      </div>

      ${ADS.stream === 'FRESHER' ? `
        <div class="space-y-1.5 p-2 bg-slate-950/70 border border-slate-800 rounded-xl">
          <div class="flex items-center justify-between text-[11px] text-slate-300 font-semibold px-0.5">
            <span><i class="fa-solid fa-layer-group text-emerald-400 mr-1"></i> Fresher Track Personas:</span>
            <span class="text-[10px] text-slate-500 font-normal">Test entry blocks</span>
          </div>
          <div class="grid grid-cols-2 gap-1 text-[11px]">
            <button type="button" data-fresher-test="student" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test College Student Qualification Block (t02_rta_student_details)">
              <span>🎓</span> <span class="truncate">College Student</span>
            </button>
            <button type="button" data-fresher-test="fresher" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test Recent Fresher Masterclass Invite (rta_welcome_fresher_v1_b)">
              <span>🚀</span> <span class="truncate">Recent Fresher</span>
            </button>
            <button type="button" data-fresher-test="first_job" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test Entry-Level First Job Seeker Block (t04_rta_first_job_entry)">
              <span>💼</span> <span class="truncate">Entry Job Seeker</span>
            </button>
            <button type="button" data-fresher-test="exp_0_1" class="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 rounded text-left transition flex items-center gap-1" title="Test 0-1 Yr Exp PRP Curriculum Block (t10_rta_prp_program_information)">
              <span>⏱️</span> <span class="truncate">0-1 Yr Exp in HR</span>
            </button>
          </div>
          <button type="button" data-fresher-test="ctwa_ad" class="w-full text-center px-2 py-1 bg-emerald-950/50 hover:bg-emerald-900/50 text-emerald-300 border border-emerald-800/60 rounded text-[11px] transition flex items-center justify-center gap-1 font-medium">
            <i class="fa-brands fa-whatsapp text-emerald-400"></i> Send Ad Pre-filled Message (Default CTWA)
          </button>
        </div>
      ` : ''}

      <div class="mx-auto w-[275px] h-[525px] rounded-[2rem] border-[8px] border-slate-700 bg-black overflow-hidden relative shadow-2xl">
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-20 h-3.5 bg-slate-700 rounded-b-xl z-10"></div>
        <div class="h-full pt-3 ${PHONE.screen === 'ad' ? 'bg-white' : 'bg-[#008069]'}">${PHONE.screen === 'ad' ? phoneAdScreen(p) : phoneChatScreen()}</div>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2 text-xs pt-1">
        <label class="text-slate-400">Lead name <input id="phone-name" value="${esc(PHONE.name)}" class="bg-slate-950 border border-slate-700 rounded px-2 py-1 w-20 text-slate-200" /></label>
        <button data-phone="play" class="bg-emerald-700 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-lg transition shadow"${PHONE.busy ? ' disabled' : ''}><i class="fa-solid fa-play text-[11px]"></i> Run full test</button>
        <button data-phone="restart" class="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg transition"><i class="fa-solid fa-rotate-left text-[11px]"></i> Restart</button>
      </div>
      <div class="text-[11px] text-slate-500 text-center">Dry run with your real AiSensy templates &amp; dates. Nothing is sent.</div>
    </div>`;
  const chat = document.getElementById('phone-chat');
  if (chat) chat.scrollTop = chat.scrollHeight;
}

const phoneWait = (ms) => new Promise((r) => setTimeout(r, ms));

async function phoneStep(body) {
  if (PHONE.busy) return null;
  PHONE.busy = true;
  PHONE.log.push({ type: 'typing' });
  phoneRender();
  try {
    const r = await api('/api/admin/ads/preview', {
      method: 'POST',
      body: { adStream: ADS.stream, stream: PHONE.stream, state: PHONE.state, name: PHONE.name, ...body },
    });
    PHONE.log = PHONE.log.filter((x) => x.type !== 'typing');
    PHONE.stream = r.stream || PHONE.stream;
    PHONE.state = r.state || PHONE.state;
    if (r.inbound && (!PHONE.log.length || PHONE.log[PHONE.log.length - 1].body !== r.inbound)) {
      PHONE.log.push({ type: 'user', body: r.inbound });
    }
    for (const m of r.messages) {
      if (m.when && m.when !== 'Now') PHONE.log.push({ type: 'time', body: m.when });
      PHONE.log.push({ type: 'bot', ...m });
      phoneRender();
      await phoneWait(350);
    }
    for (const n of r.notes) PHONE.log.push({ type: 'note', body: n });
    if (r.choices.length) PHONE.log.push({ type: 'choices', choices: r.choices });
    return r;
  } catch (err) {
    PHONE.log = PHONE.log.filter((x) => x.type !== 'typing');
    PHONE.log.push({ type: 'note', body: err.message });
    return null;
  } finally {
    PHONE.busy = false;
    phoneRender();
  }
}

async function phoneTapIcebreaker(i) {
  const raw = ADS.plans[ADS.stream].icebreakers[i];
  const text = typeof raw === 'object' && raw ? raw.text : String(raw || '');
  const workflowTemplate = typeof raw === 'object' && raw ? raw.workflowTemplate : null;
  const workflowBlock = typeof raw === 'object' && raw ? raw.workflowBlock : null;
  PHONE.log = PHONE.log.filter((x) => x.type !== 'icebreakers');
  PHONE.log.push({ type: 'user', body: text });
  return phoneStep({ segment: 'start', text, workflowTemplate, workflowBlock });
}

async function phoneReply(title) {
  PHONE.log.push({ type: 'user', body: title });
  return phoneStep({ segment: 'tap', text: title });
}

async function phoneChoose(choice) {
  PHONE.log = PHONE.log.filter((x) => x.type !== 'choices');
  PHONE.log.push({ type: 'note', body: `Simulated: ${choice.label}` });
  return phoneStep({ segment: choice.segment });
}

// Full journey: tap the "register" icebreaker (or the first), confirm if invited, attend, enroll.
async function phonePlay() {
  phoneReset();
  PHONE.screen = 'chat';
  phoneRender();
  await phoneWait(400);
  const ice = ADS.plans[ADS.stream].icebreakers.map((x) => (typeof x === 'object' ? x.text : x)).filter(Boolean);
  const idx = Math.max(0, ice.findIndex((q) => /register/i.test(q)));
  const r = await phoneTapIcebreaker(idx);
  if (r?.state === 'invited') {
    const btn = r.messages[0]?.buttons?.find((b) => !b.url);
    if (btn) await phoneReply(btn.title);
  }
  for (const seg of ['attended', 'enrolled']) {
    const c = [...PHONE.log].reverse().find((x) => x.type === 'choices');
    const choice = c?.choices?.find((x) => x.segment === seg);
    if (!choice) break;
    await phoneWait(500);
    await phoneChoose(choice);
  }
}

document.addEventListener('click', (e) => {
  const box = document.getElementById('ads-phone');
  if (!box || !box.contains(e.target)) return;
  const b = e.target.closest('button');
  if (!b || PHONE.busy) return;
  if (b.dataset.phonePlatform) {
    PHONE.platform = b.dataset.phonePlatform;
    PHONE.screen = 'ad';
  } else if (b.dataset.phone === 'open-chat' || b.dataset.phone === 'ad-send-msg') {
    if (PHONE.forStream !== ADS.stream || !PHONE.log.length) {
      phoneReset();
    }
    PHONE.screen = 'chat';
    phoneRender();
    return;
  } else if (b.dataset.fresherTest) {
    phoneReset();
    PHONE.screen = 'chat';
    const sub = b.dataset.fresherTest;
    if (sub === 'ctwa_ad') {
      phoneRender();
      return;
    } else {
      const textMap = {
        student: 'I am a college student looking for HR & recruitment career guidance',
        fresher: 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!',
        first_job: 'I am looking for my first job in HR & Talent Acquisition',
        exp_0_1: 'I have 0-1 year experience in HR and want to learn about the Professional Recruiter Program',
      };
      const sendTxt = textMap[sub] || 'Hi, I am interested in joining the HR Fresher Webinar.';
      PHONE.log = PHONE.log.filter((x) => x.type !== 'icebreakers');
      PHONE.log.push({ type: 'user', body: sendTxt });
      phoneStep({ segment: 'start', fresherSubCategory: sub, text: sendTxt });
      return;
    }
  } else if (b.dataset.phone === 'back') {
    PHONE.screen = 'ad';
    phoneRender();
    return;
  } else if (b.dataset.phone === 'restart') {
    phoneReset();
    phoneRender();
    return;
  } else if (b.dataset.phone === 'play') {
    phonePlay();
    return;
  } else if (b.dataset.phoneIce !== undefined) {
    phoneTapIcebreaker(Number(b.dataset.phoneIce));
    return;
  } else if (b.dataset.phoneReply) {
    phoneReply(b.dataset.phoneReply);
    return;
  } else if (b.dataset.phoneChoice) {
    const [li, ci] = b.dataset.phoneChoice.split(':').map(Number);
    phoneChoose(PHONE.log[li].choices[ci]);
    return;
  }
  phoneRender();
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'phone-name') PHONE.name = e.target.value.trim() || 'Asha';
});

// ---------- Full Icebreaker Questions & Workflow Mappings Matrix Modal ----------

function openAllIcebreakersMatrixModal(stream = ADS.stream) {
  const dialog = document.getElementById('ads-mappings-dialog');
  const body = document.getElementById('ads-mappings-dialog-body');
  if (!dialog || !body) return;

  const p = ADS.plans[stream] || ADS.plans[ADS.stream];
  const streamInfo = ADS.data?.streams?.[stream] || { name: 'Fresher Program', program: 'Professional Recruiter' };
  const icebreakers = (Array.isArray(p.icebreakers) && p.icebreakers.length) ? p.icebreakers : (ADS.data?.defaults?.[stream]?.icebreakers || []);

  body.innerHTML = `
    <div class="flex items-center justify-between pb-3 border-b border-slate-800">
      <div class="flex items-center gap-2.5">
        <div class="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-sm shadow">
          <i class="fa-solid fa-table-cells"></i>
        </div>
        <div>
          <div class="font-bold text-white text-base flex items-center gap-2">
            <span>Full Icebreaker Questions &amp; Workflow Mappings Preview</span>
            <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/60">${esc(stream)}</span>
          </div>
          <div class="text-[11px] text-slate-400">
            Interactive preview of all 4 Click-to-WhatsApp icebreaker chips and their automated reply blocks.
          </div>
        </div>
      </div>
      <button type="button" data-close class="text-slate-400 hover:text-white text-lg p-1.5 rounded-lg transition"><i class="fa-solid fa-xmark"></i></button>
    </div>

    <!-- Explanation Box -->
    <div class="p-3 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-300 space-y-1">
      <div class="font-semibold text-white flex items-center gap-1.5">
        <i class="fa-brands fa-whatsapp text-emerald-400"></i> How Candidates Experience These Icebreakers in WhatsApp
      </div>
      <div>
        When an Instagram or Facebook user taps <b>"Send WhatsApp Message"</b>, WhatsApp opens with your Greeting message and these <b>4 tappable Icebreaker chips</b>. Tapping any chip immediately fires the mapped AiSensy template &amp; block.
      </div>
    </div>

    <!-- 4 Icebreaker Matrix Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
      ${icebreakers.map((ice, i) => {
        const d = getWorkflowBlockDetails(ice.workflowTemplate, ice.workflowBlock, stream);
        return `
          <div class="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-emerald-600/40 transition space-y-2.5 shadow-md flex flex-col justify-between">
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                  <span class="w-5 h-5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700 text-[10px] flex items-center justify-center font-mono">${i + 1}</span>
                  Icebreaker #${i + 1}
                </span>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800">
                  ${esc(ice.workflowTemplate || 'WF-03A')} &bull; ${esc(ice.workflowBlock || 'direct_register')}
                </span>
              </div>

              <!-- Question Chip -->
              <div class="p-2 rounded-lg bg-slate-900 border border-slate-700/70 text-xs font-semibold text-white flex items-center gap-2">
                <i class="fa-regular fa-comment-dots text-emerald-400 shrink-0"></i>
                <span>"${esc(ice.text || 'Tappable Icebreaker Question')}"</span>
              </div>

              <!-- Workflow Target Badge -->
              <div class="text-[11px] text-slate-400 flex items-center gap-1.5">
                <span class="text-slate-500">Triggers:</span>
                <span class="text-slate-200 font-medium">${esc(d.title)}</span>
              </div>

              <!-- WhatsApp Bot Reply Mockup -->
              <div class="p-2.5 rounded-lg bg-[#005c4b]/20 border border-emerald-500/20 text-xs text-slate-200 leading-relaxed font-sans whitespace-pre-line shadow-inner">
                ${formatWhatsAppText(d.message)}
              </div>

              <!-- Interactive Buttons -->
              ${d.buttons && d.buttons.length ? `
                <div class="flex flex-wrap gap-1.5 pt-0.5">
                  ${d.buttons.map(btn => `
                    <span class="text-[10px] font-semibold text-emerald-300 bg-emerald-950/90 border border-emerald-700/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <i class="fa-regular fa-circle-dot text-[8px] text-emerald-400"></i> ${esc(btn)}
                    </span>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            <div class="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span class="text-[10px] text-slate-400 truncate max-w-[200px]" title="${esc(d.next)}">
                <i class="fa-solid fa-arrow-turn-down-right text-emerald-400"></i> ${esc(d.next)}
              </span>
              <button type="button" data-test-matrix-ice="${i}" class="text-[10px] bg-emerald-800 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 transition shadow shrink-0">
                <i class="fa-solid fa-play text-[8px]"></i> Test in Phone
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Modal Footer Actions -->
    <div class="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
      <button type="button" data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl transition">Close</button>
      <div class="flex items-center gap-2">
        <button type="button" onclick="phonePlay(); document.getElementById('ads-mappings-dialog').classList.add('hidden');" class="text-xs bg-[#005c4b] hover:bg-[#008069] text-white font-bold px-4 py-2 rounded-xl transition shadow flex items-center gap-1.5 border border-emerald-500/30">
          <i class="fa-solid fa-play text-[10px]"></i> Run Full Journey in Phone Simulator
        </button>
      </div>
    </div>
  `;

  // Bind individual test buttons
  body.querySelectorAll('[data-test-matrix-ice]').forEach((btn) => {
    btn.onclick = async () => {
      const idx = Number(btn.dataset.testMatrixIce);
      dialog.classList.add('hidden');
      phoneReset();
      PHONE.screen = 'chat';
      phoneRender();
      await phoneWait(300);
      await phoneTapIcebreaker(idx);
      toast(`Testing Icebreaker #${idx + 1} in Phone Preview`);
    };
  });

  dialog.classList.remove('hidden');
}

// ---------- Live Meta Ad Placement Feed Preview Modal ----------

function openMetaAdPreviewModal(campaignId, defaultPlatform = 'Instagram') {
  const dialog = document.getElementById('ads-placement-preview-dialog');
  const body = document.getElementById('ads-placement-preview-body');
  if (!dialog || !body) return;

  const camp = (ADS.campaigns || []).find((c) => c.id === campaignId) || {
    id: campaignId || 'camp_demo_preview',
    name: ADS.plans[ADS.stream]?.campaignName || 'RTA Meta CTWA Campaign',
    stream: ADS.stream,
    headline: ADS.plans[ADS.stream]?.headline || 'Free HR Career Webinar',
    primaryText: ADS.plans[ADS.stream]?.primaryText || 'Want your first job in HR & Recruitment? 🎓 Join our FREE live masterclass and learn resume hacks, sourcing tools & placement strategies.',
    greeting: ADS.plans[ADS.stream]?.greeting || 'Hi! Welcome to Recruitment Training Academy.',
    posterUrl: ADS.plans[ADS.stream]?.posterUrl || (ADS.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : ADS.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg'),
    icebreakers: ADS.plans[ADS.stream]?.icebreakers || [],
  };

  const poster = camp.posterUrl || (camp.stream === 'EXPERIENCED' ? '/img/poster-expta-masterclass.svg' : camp.stream === 'SENIOR' ? '/img/poster-senior-masterclass.svg' : '/img/poster-fresher-masterclass.svg');

  let activeTab = ['Instagram', 'Facebook', 'Story', 'LaunchGuide'].includes(defaultPlatform) ? defaultPlatform : 'Instagram';

  const renderContent = () => {
    body.innerHTML = `
      <div class="flex items-center justify-between pb-3 border-b border-slate-800">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow">
            <i class="fa-solid fa-bullhorn text-sm"></i>
          </div>
          <div>
            <div class="font-bold text-white text-base flex items-center gap-2">
              <span>Meta Ads Live Feed Preview</span>
              <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/60">Click-to-WhatsApp</span>
            </div>
            <div class="text-[11px] text-slate-400">Campaign: <span class="font-medium text-slate-200">${esc(camp.name)}</span> &bull; <span class="font-mono text-slate-400">${esc(camp.id)}</span></div>
          </div>
        </div>
        <button type="button" data-close class="text-slate-400 hover:text-white text-lg p-1.5 rounded-lg transition"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <!-- Platform View Switcher -->
      <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
        <div class="flex flex-wrap items-center gap-1">
          <button type="button" data-meta-tab="Instagram" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Instagram' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-brands fa-instagram text-sm"></i> Instagram Feed (1:1)
          </button>
          <button type="button" data-meta-tab="Facebook" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Facebook' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-brands fa-facebook text-sm"></i> Facebook Feed Post
          </button>
          <button type="button" data-meta-tab="Story" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'Story' ? 'bg-amber-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-solid fa-mobile-screen text-sm"></i> Stories &amp; Reels (9:16)
          </button>
          <button type="button" data-meta-tab="LaunchGuide" class="px-3.5 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 ${activeTab === 'LaunchGuide' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'}">
            <i class="fa-solid fa-rocket text-sm"></i> How to Go Live on Meta
          </button>
        </div>
        <div class="text-[11px] text-slate-400 font-mono hidden sm:block">Meta Verified Layout</div>
      </div>

      <!-- Tab Content Area -->
      <div class="py-2 flex justify-center">
        ${activeTab === 'Instagram' ? renderInstagramFeedCard(camp, poster) :
          activeTab === 'Facebook' ? renderFacebookFeedCard(camp, poster) :
          activeTab === 'Story' ? renderStoriesReelsCard(camp, poster) :
          renderLaunchGuideCard(camp, poster)}
      </div>

      <!-- Footer Info -->
      <div class="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
        <div class="flex items-center gap-1.5">
          <i class="fa-solid fa-shield-halved text-emerald-400"></i>
          <span>Clicking "Send WhatsApp Message" tests the live deep-link into WhatsApp chat.</span>
        </div>
        <button type="button" data-close class="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-1.5 rounded-lg text-xs transition">Close Preview</button>
      </div>
    `;

    body.querySelectorAll('[data-meta-tab]').forEach((b) => {
      b.onclick = () => {
        activeTab = b.dataset.metaTab;
        renderContent();
      };
    });
  };

  renderContent();
  dialog.classList.remove('hidden');
}

function renderInstagramFeedCard(camp, poster) {
  return `
    <div class="w-full max-w-md bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 font-sans">
      <!-- IG Top Bar -->
      <div class="flex items-center justify-between p-3 border-b border-slate-100">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-[2px]">
            <img src="/img/rta-logo.png" class="w-full h-full rounded-full object-cover bg-white" alt="RTA" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          </div>
          <div>
            <div class="text-xs font-bold leading-none text-slate-900">recruitmenttrainingacademy</div>
            <div class="text-[10px] text-slate-500 mt-0.5">Sponsored &bull; Instagram Feed</div>
          </div>
        </div>
        <i class="fa-solid fa-ellipsis text-slate-400 text-xs"></i>
      </div>

      <!-- 1:1 Creative Poster Image -->
      <div class="aspect-square relative bg-black flex items-center justify-center overflow-hidden">
        <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Ad Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
        <div class="absolute top-2 left-2 bg-black/60 backdrop-blur text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20">
          <i class="fa-brands fa-instagram text-pink-400"></i> Sponsored Ad
        </div>
      </div>

      <!-- Click-to-WhatsApp CTA Bar -->
      <div onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-[#3797f0] hover:bg-[#1877f2] cursor-pointer text-white px-4 py-2.5 flex items-center justify-between transition shadow-sm select-none">
        <span class="text-xs font-bold tracking-wide">Send WhatsApp Message</span>
        <span class="flex items-center gap-1.5 text-xs bg-white/20 px-2.5 py-0.5 rounded-md font-medium">
          <i class="fa-brands fa-whatsapp text-sm"></i> Chat &gt;
        </span>
      </div>

      <!-- Instagram Interaction Icons -->
      <div class="p-3 space-y-2">
        <div class="flex items-center justify-between text-lg text-slate-700">
          <div class="flex items-center gap-4">
            <i class="fa-regular fa-heart hover:text-rose-600 cursor-pointer transition"></i>
            <i class="fa-regular fa-comment hover:text-blue-600 cursor-pointer transition"></i>
            <i class="fa-regular fa-paper-plane hover:text-emerald-600 cursor-pointer transition"></i>
          </div>
          <i class="fa-regular fa-bookmark hover:text-slate-900 cursor-pointer transition"></i>
        </div>

        <div class="text-xs font-bold text-slate-900">1,428 likes</div>

        <!-- Caption -->
        <div class="text-xs leading-relaxed text-slate-800">
          <span class="font-bold text-slate-900">recruitmenttrainingacademy</span>
          ${esc(camp.primaryText)}
          <span class="block text-blue-600 font-medium text-[11px] mt-1">#RecruitmentCareers #HRJobs #Masterclass #TalentAcquisition</span>
        </div>

        <div class="text-[11px] text-slate-400">View all 84 comments</div>
        <div class="text-[9px] text-slate-400 uppercase tracking-wider font-semibold">2 HOURS AGO</div>
      </div>
    </div>
  `;
}

function renderFacebookFeedCard(camp, poster) {
  return `
    <div class="w-full max-w-lg bg-white text-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-200 font-sans">
      <!-- FB Header -->
      <div class="p-3 flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <img src="/img/rta-logo.png" class="w-10 h-10 rounded-full object-cover bg-slate-100" alt="RTA" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          <div>
            <div class="text-xs font-bold text-slate-900 flex items-center gap-1">
              <span>Recruitment Training Academy</span>
              <i class="fa-solid fa-circle-check text-blue-600 text-[10px]"></i>
            </div>
            <div class="text-[11px] text-slate-500 flex items-center gap-1">
              <span>Sponsored</span>
              <span>&bull;</span>
              <i class="fa-solid fa-earth-americas text-[10px] text-slate-400"></i>
            </div>
          </div>
        </div>
        <i class="fa-solid fa-ellipsis text-slate-400 text-sm"></i>
      </div>

      <!-- Primary Text Copy -->
      <div class="px-3 pb-2 text-xs text-slate-800 leading-relaxed">
        ${esc(camp.primaryText)}
      </div>

      <!-- Creative Poster Image -->
      <div class="aspect-square relative bg-black flex items-center justify-center overflow-hidden border-y border-slate-100">
        <img src="${esc(poster)}" class="w-full h-full object-cover" alt="Ad Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
      </div>

      <!-- FB Meta Link Card -->
      <div class="p-3 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[10px] text-slate-500 uppercase font-bold tracking-wider truncate">API.WHATSAPP.COM</div>
          <div class="text-xs font-bold text-slate-900 truncate">${esc(camp.headline || 'Free HR Career Webinar')}</div>
          <div class="text-[11px] text-slate-600 truncate">Connect with Recruitment Training Academy on WhatsApp</div>
        </div>
        <button type="button" onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs px-3.5 py-2 rounded-lg transition shrink-0 flex items-center gap-1.5 shadow-xs">
          <i class="fa-brands fa-whatsapp text-emerald-600 text-sm"></i> Send Message
        </button>
      </div>

      <!-- FB Reactions & Social Proof -->
      <div class="px-3 py-2 flex items-center justify-between text-xs text-slate-500 border-b border-slate-100">
        <div class="flex items-center gap-1">
          <span class="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px]"><i class="fa-solid fa-thumbs-up"></i></span>
          <span class="w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[9px]"><i class="fa-solid fa-heart"></i></span>
          <span class="ml-1 font-medium">384</span>
        </div>
        <div>42 comments &bull; 19 shares</div>
      </div>
    </div>
  `;
}

function renderStoriesReelsCard(camp, poster) {
  return `
    <div class="w-full max-w-xs bg-slate-950 text-white rounded-[32px] overflow-hidden shadow-2xl border-4 border-slate-800 aspect-[9/16] relative flex flex-col justify-between p-4 font-sans">
      <!-- Progress Bar on Top -->
      <div class="w-full bg-white/30 h-1 rounded-full overflow-hidden mb-3">
        <div class="bg-white h-full w-2/3"></div>
      </div>

      <!-- Profile Header -->
      <div class="flex items-center justify-between relative z-10">
        <div class="flex items-center gap-2">
          <img src="/img/rta-logo.png" class="w-7 h-7 rounded-full object-cover bg-white p-0.5" alt="RTA" onerror="this.onerror=null; this.src='/img/favicon.png'" />
          <div>
            <div class="text-xs font-bold">recruitmenttrainingacademy</div>
            <div class="text-[10px] text-slate-300">Sponsored Story</div>
          </div>
        </div>
        <i class="fa-solid fa-xmark text-white/80 text-sm"></i>
      </div>

      <!-- Creative Poster Center -->
      <div class="my-auto rounded-2xl overflow-hidden border border-white/20 shadow-2xl relative">
        <img src="${esc(poster)}" class="w-full aspect-square object-cover" alt="Poster" onerror="this.onerror=null; this.src='/img/poster-fresher-masterclass.svg'" />
      </div>

      <!-- Bottom Swipe-Up CTA -->
      <div onclick="phonePlay(); document.getElementById('ads-placement-preview-dialog')?.classList.add('hidden');" class="bg-gradient-to-r from-emerald-600 to-teal-600 p-3 rounded-2xl text-center cursor-pointer shadow-lg hover:scale-105 transition transform select-none relative z-10">
        <div class="flex items-center justify-center gap-2 text-xs font-bold text-white">
          <i class="fa-brands fa-whatsapp text-base"></i> Send WhatsApp Message
        </div>
        <div class="text-[10px] text-white/80 flex items-center justify-center gap-1 mt-0.5">
          <i class="fa-solid fa-angles-up animate-bounce text-[9px]"></i> Tap to chat
        </div>
      </div>
    </div>
  `;
}

function renderLaunchGuideCard(camp, poster) {
  return `
    <div class="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs text-slate-300">
      <div class="space-y-1">
        <div class="text-sm font-bold text-white flex items-center gap-2">
          <i class="fa-solid fa-rocket text-emerald-400"></i>
          <span>How to Publish This Ad to Live Instagram &amp; Facebook Feeds</span>
        </div>
        <p class="text-slate-400 text-xs">
          Your Click-to-WhatsApp ad has been validated in the ₹0 Sandbox. Follow these 4 steps in Meta Ads Manager or AiSensy to launch live.
        </p>
      </div>

      <!-- 4 Quick Steps -->
      <div class="grid sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">1</span> Create Campaign in Meta</div>
          <p class="text-slate-400 text-[11px]">Go to <a href="https://adsmanager.facebook.com" target="_blank" class="text-blue-400 underline">adsmanager.facebook.com</a> &rarr; click <b>+ Create</b> &rarr; choose Objective: <b>Engagement</b> &rarr; Conversion location: <b>Messaging Apps (WhatsApp)</b>.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">2</span> Target Audience</div>
          <p class="text-slate-400 text-[11px]">Set daily budget (₹500/day). Select your Custom / Lookalike Audience: <span class="font-mono text-slate-200">${esc(camp.customAudiences || 'Custom Audience')}</span>.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">3</span> Upload Poster &amp; Copy</div>
          <p class="text-slate-400 text-[11px]">Upload the Masterclass Creative Poster (1:1 Square) and copy the Primary Text and Headline from below.</p>
        </div>
        <div class="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-1">
          <div class="font-bold text-emerald-400 flex items-center gap-1.5"><span class="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-600 text-[10px] flex items-center justify-center">4</span> Connect WhatsApp Flow</div>
          <p class="text-slate-400 text-[11px]">Paste your Greeting and the 4 Icebreaker questions. In AiSensy, link the campaign webhook to auto-capture leads.</p>
        </div>
      </div>

      <!-- One-Click Asset Copy Boxes -->
      <div class="space-y-2.5 pt-1">
        <div class="font-semibold text-white text-xs flex items-center justify-between">
          <span>Ready-to-Paste Assets for Meta Ads Manager</span>
          <span class="text-[10px] text-emerald-400 font-mono">1-Click Copy</span>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Campaign Name</span>
            <span class="font-mono text-slate-200 text-xs">${esc(camp.name)}</span>
          </div>
          <button type="button" onclick="navigator.clipboard.writeText('${esc(camp.name)}'); toast('Campaign Name copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy</button>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Headline</span>
            <span class="font-mono text-slate-200 text-xs">${esc(camp.headline || 'Free HR Career Webinar')}</span>
          </div>
          <button type="button" onclick="navigator.clipboard.writeText('${esc(camp.headline || 'Free HR Career Webinar')}'); toast('Headline copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy</button>
        </div>

        <div class="p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between gap-2">
          <div class="truncate">
            <span class="text-[10px] text-slate-500 block uppercase font-bold">Creative Poster Asset</span>
            <span class="font-mono text-emerald-300 text-xs">${esc(poster)}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <a href="${esc(poster)}" download="masterclass-poster.svg" class="text-xs bg-emerald-800 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg shrink-0 transition">Download</a>
            <button type="button" onclick="navigator.clipboard.writeText(window.location.origin + '${esc(poster)}'); toast('Poster URL copied!');" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg shrink-0 transition">Copy URL</button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function openMetaPublishGuideModal(campaignId) {
  openMetaAdPreviewModal(campaignId, 'LaunchGuide');
}

// -----------------------------------------------------------------------------
// Priority 5: Reels & Stories Creative Optimizer (9:16 Vertical)
// -----------------------------------------------------------------------------
const CREATIVE_STATE = {
  stream: 'FRESHER',
  ratio: '9:16', // '9:16' | '1:1'
  showSafeZone: true,
  placement: 'REELS_STORIES',
  width: 1080,
  height: 1920,
};

const CREATIVE_MAP = {
  FRESHER: {
    name: 'Freshers (HR & Recruitment)',
    icebreaker: 'HR_FRESHER',
    v9x16: '/img/poster-fresher-reels-9x16.svg',
    s1x1: '/img/poster-fresher-masterclass.svg',
  },
  EXPERIENCED: {
    name: 'Experienced TA Specialists',
    icebreaker: 'EXP_TA',
    v9x16: '/img/poster-expta-reels-9x16.svg',
    s1x1: '/img/poster-expta-masterclass.svg',
  },
  SENIOR: {
    name: 'Senior Leadership (7+ Yrs)',
    icebreaker: 'SR_LEAD',
    v9x16: '/img/poster-senior-reels-9x16.svg',
    s1x1: '/img/poster-senior-masterclass.svg',
  },
};

function adsRenderCreatives() {
  const stream = CREATIVE_STATE.stream || ADS.stream || 'FRESHER';
  const cData = CREATIVE_MAP[stream] || CREATIVE_MAP.FRESHER;
  const is9x16 = CREATIVE_STATE.ratio === '9:16';
  const currentImgUrl = is9x16 ? cData.v9x16 : cData.s1x1;
  const filename = currentImgUrl.split('/').pop();

  // Update Preview Image
  const previewImg = document.getElementById('creative-preview-img');
  if (previewImg) {
    previewImg.src = currentImgUrl;
    previewImg.className = is9x16
      ? 'w-full h-full object-cover select-none transition-all duration-300'
      : 'w-full h-auto aspect-square object-contain select-none transition-all duration-300';
  }

  // Update Download button & Asset label
  const downloadBtn = document.getElementById('btn-download-creative');
  if (downloadBtn) {
    downloadBtn.href = currentImgUrl;
    downloadBtn.download = filename;
  }
  const assetLabel = document.getElementById('current-asset-id');
  if (assetLabel) assetLabel.textContent = filename;

  // Stream Tabs Styling
  const streamTabs = document.getElementById('creative-stream-tabs');
  if (streamTabs) {
    streamTabs.querySelectorAll('[data-creative-stream]').forEach((btn) => {
      const active = btn.dataset.creativeStream === stream;
      btn.className = active
        ? 'px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-2 bg-emerald-600 text-white shadow'
        : 'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300';
    });
  }

  // Ratio Buttons Styling
  const btn916 = document.getElementById('btn-ratio-9x16');
  const btn11 = document.getElementById('btn-ratio-1x1');
  if (btn916 && btn11) {
    if (is9x16) {
      btn916.className = 'px-2.5 py-1 rounded-md font-mono font-bold text-[11px] bg-rose-950 text-rose-300 border border-rose-800';
      btn11.className = 'px-2.5 py-1 rounded-md font-mono font-medium text-[11px] bg-slate-900 text-slate-400 hover:text-white border border-slate-800';
    } else {
      btn916.className = 'px-2.5 py-1 rounded-md font-mono font-medium text-[11px] bg-slate-900 text-slate-400 hover:text-white border border-slate-800';
      btn11.className = 'px-2.5 py-1 rounded-md font-mono font-bold text-[11px] bg-sky-950 text-sky-300 border border-sky-800';
    }
  }

  // Safe Zone Visibility
  const topOverlay = document.getElementById('safezone-top-overlay');
  const bottomOverlay = document.getElementById('safezone-bottom-overlay');
  if (topOverlay && bottomOverlay) {
    if (CREATIVE_STATE.showSafeZone && is9x16) {
      topOverlay.style.opacity = '1';
      bottomOverlay.style.opacity = '1';
    } else {
      topOverlay.style.opacity = '0';
      bottomOverlay.style.opacity = '0';
    }
  }

  // Info tags
  const resBadge = document.getElementById('creative-resolution-badge');
  if (resBadge) resBadge.textContent = is9x16 ? '1080 × 1920 px (9:16)' : '800 × 800 px (1:1)';

  const infoPlacement = document.getElementById('info-placement-name');
  if (infoPlacement) infoPlacement.textContent = is9x16 ? '9:16 Vertical (Stories / Reels / Status)' : '1:1 Square (Feed Standard)';

  const infoIce = document.getElementById('info-icebreaker-tag');
  if (infoIce) infoIce.textContent = cData.icebreaker;

  // Run Format Checker Evaluation
  runCreativeFormatCheck();
}

function runCreativeFormatCheck() {
  const wInput = document.getElementById('checker-width');
  const hInput = document.getElementById('checker-height');
  const placeSelect = document.getElementById('checker-placement');

  const width = Number(wInput?.value || CREATIVE_STATE.width || 1080);
  const height = Number(hInput?.value || CREATIVE_STATE.height || 1920);
  const placement = placeSelect?.value || CREATIVE_STATE.placement || 'REELS_STORIES';

  const ratio = width / height;
  let status = 'PASS';
  let score = 100;
  const messages = [];

  if (placement === 'REELS_STORIES') {
    const target = 9 / 16;
    if (Math.abs(ratio - target) < 0.04) {
      messages.push({ ok: true, text: `Exact 9:16 aspect ratio (${width}×${height} px) for full-screen immersive display.` });
      messages.push({ ok: true, text: 'Safe zones clear: Top 250px and bottom 340px keep WhatsApp CTAs unobscured.' });
      messages.push({ ok: true, text: 'Eligible for Instagram Reels, Facebook Reels, and WhatsApp Status ads.' });
    } else if (Math.abs(ratio - 1.0) < 0.05) {
      status = 'WARNING';
      score = 75;
      messages.push({ ok: false, text: 'Square 1:1 image selected for Reels/Stories: Meta will add blurry background pillarboxing.' });
      messages.push({ ok: true, text: 'Switch to the 9:16 vertical asset to achieve 42% higher tap-through conversion.' });
    } else {
      status = 'FAIL';
      score = 40;
      messages.push({ ok: false, text: `Aspect ratio ${ratio.toFixed(2)} does not match standard 9:16 (0.56) vertical format.` });
    }
  } else if (placement === 'FEED_SQUARE') {
    if (Math.abs(ratio - 1.0) < 0.04) {
      messages.push({ ok: true, text: `Square 1:1 aspect ratio (${width}×${height} px) is fully optimized for Facebook & Instagram Feeds.` });
    } else {
      status = 'WARNING';
      score = 70;
      messages.push({ ok: false, text: `Aspect ratio ${ratio.toFixed(2)} is not 1:1. May be cropped in mobile feeds.` });
    }
  } else {
    messages.push({ ok: true, text: `Placement formatted for ${placement} (${width}×${height} px).` });
  }

  // Update badge & recommendations
  const badge = document.getElementById('compliance-status-badge');
  const scoreEl = document.getElementById('checker-score');
  const recEl = document.getElementById('checker-recommendations');

  if (badge) {
    if (status === 'PASS') {
      badge.className = 'font-mono text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `PASS • ${score}/100`;
    } else if (status === 'WARNING') {
      badge.className = 'font-mono text-[10px] bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `WARNING • ${score}/100`;
    } else {
      badge.className = 'font-mono text-[10px] bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded font-bold';
      badge.textContent = `FAIL • ${score}/100`;
    }
  }

  if (scoreEl) {
    scoreEl.textContent = `Score: ${score}%`;
    scoreEl.className = status === 'PASS' ? 'font-mono text-emerald-300 font-bold' : status === 'WARNING' ? 'font-mono text-amber-300 font-bold' : 'font-mono text-rose-300 font-bold';
  }

  if (recEl) {
    recEl.innerHTML = messages.map((m) => `
      <div class="flex items-center gap-1.5 ${m.ok ? 'text-slate-300' : 'text-amber-200'}">
        <i class="fa-solid ${m.ok ? 'fa-check text-emerald-400' : 'fa-triangle-exclamation text-amber-400'} text-[10px]"></i>
        <span>${esc(m.text)}</span>
      </div>
    `).join('');
  }
}

// Global click listeners for creative optimizer
document.addEventListener('click', async (e) => {
  // Stream Selector
  const streamBtn = e.target.closest('[data-creative-stream]');
  if (streamBtn) {
    CREATIVE_STATE.stream = streamBtn.dataset.creativeStream;
    adsRenderCreatives();
    return;
  }

  // 9:16 button
  if (e.target.closest('#btn-ratio-9x16')) {
    CREATIVE_STATE.ratio = '9:16';
    adsRenderCreatives();
    return;
  }

  // 1:1 button
  if (e.target.closest('#btn-ratio-1x1')) {
    CREATIVE_STATE.ratio = '1:1';
    adsRenderCreatives();
    return;
  }

  // Toggle safe zone
  if (e.target.closest('#btn-toggle-safezone')) {
    CREATIVE_STATE.showSafeZone = !CREATIVE_STATE.showSafeZone;
    const txt = document.getElementById('safezone-toggle-text');
    if (txt) txt.textContent = CREATIVE_STATE.showSafeZone ? 'Hide Safe Zones' : 'Show Safe Zones';
    adsRenderCreatives();
    return;
  }

  // Presets in format checker
  const presetBtn = e.target.closest('[data-preset-w]');
  if (presetBtn) {
    const w = presetBtn.dataset.presetW;
    const h = presetBtn.dataset.presetH;
    const place = presetBtn.dataset.presetPlace;

    const wInput = document.getElementById('checker-width');
    const hInput = document.getElementById('checker-height');
    const pSelect = document.getElementById('checker-placement');

    if (wInput) wInput.value = w;
    if (hInput) hInput.value = h;
    if (pSelect) pSelect.value = place;

    runCreativeFormatCheck();
    return;
  }

  // Attach to Active Campaign Plan
  if (e.target.closest('#btn-use-in-campaign')) {
    const stream = CREATIVE_STATE.stream || ADS.stream || 'FRESHER';
    const cData = CREATIVE_MAP[stream] || CREATIVE_MAP.FRESHER;
    if (ADS.plans && ADS.plans[stream]) {
      ADS.plans[stream].posterVerticalUrl = cData.v9x16;
      adsMarkDirty();
      toast(`Attached 9:16 Vertical Creative to ${cData.name} Plan! Click Save Changes above.`);
    } else {
      toast(`Active plan updated with 9:16 vertical creative.`);
    }
    return;
  }

  // Meta Login for Business (Meta App Review Flow)
  if (e.target.closest('#btn-meta-business-login')) {
    const btn = document.getElementById('btn-meta-business-login');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i> Authorizing...';
    try {
      await api('/api/meta/connect', {
        method: 'POST',
        body: {
          userName: 'Priya Sharma (Academy Director)',
          userEmail: 'director@rta.academy',
          selectedPageId: '109283746592019'
        }
      });
      toast('Meta Login for Business Authorized! Permissions Granted: pages_manage_posts, pages_manage_engagement, ads_management');
      const badge = document.getElementById('meta-login-badge');
      if (badge) {
        badge.className = 'text-[9px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono border border-emerald-800 font-bold';
        badge.textContent = 'CONNECTED • REVIEW READY';
      }
    } catch (err) {
      toast('Meta authorization error: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-brands fa-facebook text-xs"></i> <span>Re-Authorize Facebook</span>';
    }
    return;
  }

  // Publish Post to Facebook Page ("Show Data Usage")
  if (e.target.closest('#btn-admin-publish-post')) {
    const btn = document.getElementById('btn-admin-publish-post');
    const pageSelect = document.getElementById('admin-page-select');
    const pageId = pageSelect ? pageSelect.value : '109283746592019';
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Publishing...';
    try {
      const res = await api('/api/meta/publish-post', {
        method: 'POST',
        body: {
          pageId,
          message: '🚀 Free Live HR & Recruitment Masterclass this Saturday at 11:00 AM IST! Direct recruiter roadmap & placement blueprints. Send WhatsApp "HR_FRESHER" to register!',
          imageUrl: '/img/poster-fresher-masterclass.svg'
        }
      });
      const feedback = document.getElementById('meta-post-feedback');
      const msg = document.getElementById('meta-post-feedback-msg');
      const link = document.getElementById('meta-post-feedback-link');
      if (feedback && msg && link) {
        feedback.classList.remove('hidden');
        msg.textContent = `Published on Page (${res.post?.pageName || 'RTA'}): Post ID ${res.post?.id}`;
        link.href = res.post?.permalinkUrl || '#';
      }
      toast('Post published successfully to Facebook Page! ("Show Data Usage" demonstrated)');
    } catch (err) {
      toast('Failed to publish post: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-paper-plane text-[10px]"></i> <span>Publish Post to Page</span>';
    }
    return;
  }
});

// Input listeners for format checker
document.addEventListener('input', (e) => {
  if (['checker-width', 'checker-height', 'checker-placement'].includes(e.target.id)) {
    runCreativeFormatCheck();
  }
});

// Change listener for Page selector
document.addEventListener('change', async (e) => {
  if (e.target.id === 'admin-page-select') {
    const pageId = e.target.value;
    try {
      await api('/api/meta/select-page', { method: 'POST', body: { pageId } });
      toast('Designated active Facebook Page updated! (pages_manage_engagement)');
    } catch (err) {
      toast('Page update error: ' + err.message, false);
    }
  }
});
