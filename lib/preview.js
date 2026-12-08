// Dry-run journey preview for the WhatsApp Ads phone mock-up: renders the messages a lead would get,
// using the real AiSensy templates and real values (next webinar, links), without saving a lead or
// sending anything. Segments: start (icebreaker / first message), tap (a quick-reply button),
// attended, noshow, enrolled.
const config = require('../config');
const aisensy = require('./aisensy');
const { DRAFTS } = require('./drafts');
const { formatIST } = require('./schedule');
const { streamFromText, detectIntent, getUpcomingSession } = require('./workflows');
const { buildContext } = require('./dispatcher');

const HOUR = 60 * 60 * 1000;

async function templatesByName() {
  try {
    return new Map((await aisensy.getAccount()).templates.map((t) => [t.name, t]));
  } catch (err) {
    return new Map();
  }
}

// One message as the lead would see it.
async function render(key, lead, templates, { sessionId = null, when = 'Now' } = {}) {
  const c = config.CAMPAIGNS[key];
  const ctx = await buildContext(lead, { session_id: sessionId, workflow_code: c.code });
  const values = c.params.map((p) => String(ctx[p] ?? ''));
  const t = templates.get(c.template);
  const draft = DRAFTS[key];
  let body = t ? String(t.text || '').replace(/(\s\|\s\[[^\]]*\])+\s*$/, '') : draft?.body || '(template not found in AiSensy)';
  body = body.replace(/\{\{(\d+)\}\}/g, (_, n) => values[Number(n) - 1] ?? `{{${n}}}`);
  const buttons = t
    ? [
        ...(t.buttons || []).map((b) => ({ title: b.button_title, url: b.type === 'URL' ? b.button_value : null })),
        ...(t.quick_replies || []).map((q) => ({ title: q })),
      ]
    : (draft?.buttons || []).map((title) => ({ title }));
  return {
    key,
    code: c.code,
    template: c.template,
    status: t ? t.status : 'MISSING',
    enabled: config.isWorkflowEnabled(c.code),
    when,
    body,
    buttons: buttons.filter((b) => b.title),
    to: c.to === 'counsellor' ? 'counsellor' : 'lead',
  };
}

const at = (date) => formatIST(date);

// adStream: the ad the lead came from (used only if its ad set ID is configured, like the real engine);
// stream: the program already known from earlier in the preview.
async function journey({ adStream = null, stream = null, segment = 'start', text = '', name = 'Asha', state = null, workflowTemplate = null, workflowBlock = null, fresherSubCategory = null, tenantId = null } = {}) {
  const homecare = require('./homecare-agency');
  const tid = String(tenantId || '').toLowerCase();
  if (homecare.resolveHomecareClient(tid)) {
    return homecare.previewHomecareJourney(tid, { text, workflowTemplate, name: name || 'Meena' });
  }
  const zkit = require('./zkandhavel-infotech');
  if (zkit.resolveZkinfotechClient(tid)) {
    return zkit.previewZkinfotechJourney({ text, workflowTemplate, name: name || 'Karthik' });
  }
  const templates = await templatesByName();
  const isSmeramD2C = (workflowTemplate === 'ORDER_NOW' || workflowTemplate === 'PRODUCT_INFO' || workflowTemplate === 'USAGE_GUIDE' || workflowTemplate === 'SHIPPING_FAQ' || workflowTemplate === 'SUPPORT_LIVE' || adStream === 'HAIR_OIL' || stream === 'HAIR_OIL' || ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'].includes(stream) || ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'].includes(adStream));

  if (isSmeramD2C) {
    const streamCode = adStream || stream || 'HAIR_OIL';
    const out = { stream: streamCode, inbound: text || 'Order Now - Smeram Traditional Hair Oil (₹349)', messages: [], notes: [], choices: [], state: 'active' };
    const tpl = workflowTemplate || (String(text).toLowerCase().includes('ingredient') ? 'PRODUCT_INFO' : String(text).toLowerCase().includes('how to use') ? 'USAGE_GUIDE' : String(text).toLowerCase().includes('delivery') || String(text).toLowerCase().includes('cod') ? 'SHIPPING_FAQ' : 'ORDER_NOW');

    if (tpl === 'ORDER_NOW') {
      out.messages.push({
        code: 'WF-D2C-01',
        template: 'smeram_order_checkout',
        body: '🌿 *Thank you for your interest in Smeram Traditional Hair Oil!* 🌿\n\nPrepared using the classical *Sneha-Kalka Drava vidhi* over 72 hours with pure Bhringraj, Amla, Brahmi, and 18 Ayurvedic herbs to fight hair fall and restore scalp health.\n\n🏷️ *Special Promotion Price:* ₹349 (MRP: ~₹499~)\n📦 *Cash on Delivery:* Available with *FREE Express Shipping* all over India!\n\nTap below to confirm your delivery address and order:',
        buttons: [{ title: '🛍️ Confirm Order Now (COD/Prepaid)' }, { title: '💬 Speak to Ayurvedic Expert' }],
        when: 'Now'
      });
      out.notes.push('Direct Store Checkout: Sends Smeram Naturals Instant Order Link (₹349 COD / Prepaid).');
    } else if (tpl === 'PRODUCT_INFO') {
      out.messages.push({
        code: 'WF-D2C-02',
        template: 'smeram_product_info',
        body: '✨ *What makes Smeram Traditional Hair Oil unique?* ✨\n\nUnlike mineral oil-based products, Smeram is crafted through the authentic 72-hour *Sneha-Kalka Drava Vidhi*:\n\n🍃 *Bhringraj & Brahmi*: Stimulates dormant follicles and stops hair shedding.\n🍈 *Fresh Amla*: Rich in Vitamin C to nourish hair roots and prevent premature greying.\n🌿 *Neem & Gunja*: Powerful anti-fungal action that eradicates stubborn dandruff.\n🌱 *Wood-Pressed Sesame & Coconut Oil*: Deeply absorbs without sticky residue.\n\n100% Herbal • No Artificial Colors • Chemical-Free',
        buttons: [{ title: '🛍️ Order Now (₹349)' }, { title: '📖 How to Use Guide' }],
        when: 'Now'
      });
      out.notes.push('Product Info: Delivers 72-hour Sneha-Kalka formulation proof and herb benefits.');
    } else if (tpl === 'USAGE_GUIDE') {
      out.messages.push({
        code: 'WF-D2C-03',
        template: 'smeram_usage_routine',
        body: '💆‍♀️ *How to Apply Smeram Hair Oil for Maximum Results:*\n\n1️⃣ *Warm the Oil*: Take 5-10 ml and warm gently between your palms.\n2️⃣ *Target Roots*: Part your hair and massage directly into your scalp using circular motions for 5-10 minutes.\n3️⃣ *Absorption*: Leave on for at least 1-2 hours or overnight for deep follicle nourishment.\n4️⃣ *Wash Off*: Cleanse with a mild herbal or sulphate-free shampoo.\n\n📅 *Frequency*: Use 3 times a week for visible hair fall reduction in 21 days!',
        buttons: [{ title: '🛍️ Order Hair Oil (₹349)' }, { title: '📦 Check COD Availability' }],
        when: 'Now'
      });
      out.notes.push('Usage Routine: Scalp massage & 21-day hair density guide.');
    } else if (tpl === 'SHIPPING_FAQ') {
      out.messages.push({
        code: 'WF-D2C-04',
        template: 'smeram_cod_shipping',
        body: '🚚 *Shipping & Delivery Information:*\n\n✅ *Cash on Delivery (COD)*: Yes, available across all 28,000+ pin codes in India!\n✅ *Free Delivery*: Zero shipping charges on all ad promotion orders today.\n⏱️ *Dispatch Time*: Dispatched within 24 hours via Express Courier (BlueDart / Delhivery / DTDC).\n📍 *Delivery Timeline*: 2-4 business days.\n\nWould you like us to ship a bottle to your address?',
        buttons: [{ title: '📦 Place COD Order Now' }, { title: '📍 Check My Pincode' }],
        when: 'Now'
      });
      out.notes.push('Shipping & COD: Confirms Free Delivery across India & Cash on Delivery.');
    } else {
      out.messages.push({
        code: 'WF-D2C-05',
        template: 'smeram_expert_consult',
        body: '🙏 *Namaste!* Our Ayurvedic Wellness Specialist is ready to assist you.\n\nPlease reply with:\n1. Your primary scalp concern (Hair fall / Severe Dandruff / Thinning)\n2. How long you have been experiencing it\n\nOur expert will review your response and reply shortly with personalized advice!',
        buttons: [{ title: '📞 Call Smeram Care' }],
        when: 'Now'
      });
      out.notes.push('Ayurvedic Hair Care Specialist Live Consultation.');
    }
    return out;
  }

  const fromAd = config.STREAMS[adStream]?.adsetId ? adStream : null;
  const known = config.STREAMS[stream] ? stream : null;
  let forcedStream = null;
  if (workflowTemplate === 'WF-03A') forcedStream = 'FRESHER';
  else if (workflowTemplate === 'WF-03B') forcedStream = 'EXPERIENCED';
  else if (workflowTemplate === 'WF-03C') forcedStream = 'SENIOR';

  const streamCode = (segment === 'start' || segment === 'tap' ? streamFromText(text) : null) || forcedStream || known || fromAd || null;
  const lead = { id: 0, full_name: name, stream: streamCode, phone_number: '919876543210' };
  const out = { stream: streamCode, inbound: null, messages: [], notes: [], choices: [], state: null };
  const push = async (key, opts) => out.messages.push(await render(key, lead, templates, opts));
  const session = streamCode ? await getUpcomingSession(streamCode) : null;

  const registered = async () => {
    const start = session?.scheduled_at ? new Date(session.scheduled_at).getTime() : Date.now() + 86400000;
    const sessId = session ? session.id : null;
    await push('registration_confirmed', { sessionId: sessId, when: 'Now' });
    for (const r of config.REMINDERS) {
      const t = new Date(start - r.minutesBefore * 60 * 1000);
      if (t.getTime() < Date.now()) continue;
      await push(r.campaign, { sessionId: sessId, when: `${at(t)} · ${r.minutesBefore ? `${r.minutesBefore >= 60 ? `${r.minutesBefore / 60} h` : `${r.minutesBefore} min`} before` : 'webinar starts'}` });
    }
    out.notes.push(`Webinar: ${session?.scheduled_at ? at(session.scheduled_at) : 'Upcoming Saturday 11:00 AM IST'}. After it, the team uploads attendance and clicks "Run follow-ups".`);
    out.choices = [
      { label: 'Lead attended the webinar', segment: 'attended' },
      { label: "Lead didn't attend", segment: 'noshow' },
    ];
    out.state = 'registered';
  };

  if (segment === 'start' || segment === 'tap') {
    if (segment === 'start' && streamCode === 'FRESHER' && fresherSubCategory) {
      if (fresherSubCategory === 'student') {
        out.inbound = text || "I am a college student looking for HR & recruitment career guidance";
        await push('fresher_student_entry');
        out.notes.push("Block 1: Student Qualification (WF-02). Captures college & qualification details. Tap 'Share My Details' to proceed.");
        out.state = 'invited';
        return out;
      }
      if (fresherSubCategory === 'first_job') {
        out.inbound = text || "I am looking for my first job in HR & Talent Acquisition";
        await push('fresher_first_job');
        out.notes.push("Block 1: First-Job Seeker Entry (WF-02). Tailored for career starters. Tap 'I\'m a First-Job Seeker' to proceed.");
        out.state = 'invited';
        return out;
      }
      if (fresherSubCategory === 'graduate' || fresherSubCategory === 'onboarding') {
        out.inbound = text || "I am a recent fresher graduate looking to start HR recruiter onboarding";
        await push('fresher_track_details');
        out.notes.push("Block 1: Fresher Track Onboarding (WF-02). Tap 'Start Onboarding' to register.");
        out.state = 'invited';
        return out;
      }
      if (fresherSubCategory === 'exp_0_1' || fresherSubCategory === 'prp') {
        out.inbound = text || "I have 0-1 year experience in HR and want to learn about the Professional Recruiter Program";
        await push('prp_program_info');
        out.notes.push("Block 1: Professional Recruiter Program (PRP) Curriculum (WF-02). Tap 'Confirm My Seat' to register.");
        out.state = 'invited';
        return out;
      }
    }

    if (segment === 'start') {
      out.inbound = text || (config.STREAMS[streamCode]?.prefilledMessage || 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!');
    } else if (text) {
      out.inbound = text;
    }

    let intent = detectIntent(text);
    if (workflowTemplate === 'WF-20') intent = 'optOut';
    if (workflowTemplate === 'WF-19') intent = 'handoff';
    if (workflowBlock === 'direct_register') intent = 'register';

    if (intent === 'optOut') {
      await push('optout_confirmation');
      out.notes.push('The lead is unsubscribed and receives nothing more.');
      return out;
    }
    if (intent === 'handoff') {
      await push('handoff_ack');
      if (config.COUNSELLOR_PHONE) await push('counsellor_alert', { when: 'Now (to the counsellor)' });
      out.notes.push('The lead appears in the Handoffs tab for a counsellor to reply from the AiSensy inbox.');
      return out;
    }
    if (intent === 'curriculum' || workflowBlock === 'program_overview') {
      await push('prp_program_info');
      out.notes.push('Lead receives the Professional Recruiter Program curriculum and overview. Tap "Confirm My Seat" to register.');
      out.state = 'invited';
      return out;
    }
    if (workflowTemplate === 'WF-02') {
      await push('qualify_menu');
      out.notes.push('Lead receives the 3-program qualification menu. Tap an option below to continue.');
      out.state = 'menu';
      return out;
    }
    if (workflowTemplate === 'WF-05') {
      await registered();
      return out;
    }
    if (segment === 'tap' && ['post', 'noshow'].includes(state) && (intent === 'enroll' || /\binterested\b/i.test(text))) {
      await push('enrollment_link');
      out.choices = [{ label: 'Lead paid and enrolled', segment: 'enrolled' }];
      out.state = 'post';
      return out;
    }
    if (segment === 'tap' && intent === 'notReady') {
      if (state === 'post') await push('nurture_not_ready', { when: `${at(new Date(Date.now() + config.FOLLOW_UPS.notReadyNurtureHours * HOUR))}` });
      else out.notes.push('"Not now": the engine stops the registration reminders for this lead.');
      return out;
    }
    if (!streamCode) {
      await push('qualify_menu');
      out.notes.push('The program is unknown, so the lead gets the program menu. Tap a program to continue.');
      out.state = 'menu';
      return out;
    }
    if (state === 'registered') {
      out.notes.push('Already registered: the engine resends the webinar details (WF-11).');
      await push('already_registered', { sessionId: session?.id });
      return out;
    }
    if (intent === 'register') {
      await registered();
      return out;
    }
    await push(config.STREAMS[streamCode].inviteCampaign, { sessionId: session?.id });
    for (const h of config.FOLLOW_UPS.registrationNudges) {
      await push('registration_followup', { when: `${at(new Date(Date.now() + h * HOUR))} · only if not registered yet` });
    }
    out.notes.push('Tap the Register / Confirm button in the invite to continue.');
    out.state = 'invited';
    return out;
  }

  if (segment === 'attended') {
    for (const s of config.FOLLOW_UPS.attendedNotEnrolled) {
      await push(s.campaign, { sessionId: session?.id, when: s.afterHours ? `${s.afterHours >= 24 ? `${s.afterHours / 24} day(s)` : `${s.afterHours} h`} after the webinar · stops once enrolled` : 'Right after the webinar' });
    }
    out.choices = [{ label: 'Lead paid and enrolled', segment: 'enrolled' }];
    out.state = 'post';
    return out;
  }

  if (segment === 'noshow') {
    for (const s of config.FOLLOW_UPS.noShow) {
      await push(s.campaign, { sessionId: session?.id, when: s.afterHours ? `${s.afterHours} h after the webinar · stops once re-registered` : 'Right after the webinar' });
    }
    out.notes.push('Tapping "Reserve My Seat" / "Re-register" books the next session and the reminders start again.');
    out.state = 'noshow';
    return out;
  }

  if (segment === 'enrolled') {
    await push('student_welcome', { when: 'Right after payment' });
    await push('module1_check', { when: `${config.FOLLOW_UPS.module1CheckHours / 24} days after enrolling` });
    if (config.FOLLOW_UPS.courseWeeks) await push('weekly_session_reminder', { when: `Weekly for ${config.FOLLOW_UPS.courseWeeks} weeks` });
    await push('inactivity_followup', { when: `If quiet for ${config.FOLLOW_UPS.inactivityDays} days` });
    out.state = 'student';
    return out;
  }

  throw Object.assign(new Error(`Unknown preview segment "${segment}"`), { status: 400 });
}

// Detailed workflow structure and rendered sample messages for the workflow preview modal / drawer.
async function workflowDetails(code, tenantId = null) {
  const homecare = require('./homecare-agency');
  const tid = String(tenantId || '').toLowerCase();
  if (homecare.resolveHomecareClient(tid) || String(code || '').startsWith('HC-')) {
    return homecare.getHomecareWorkflowPreview(tid || 'muruga-homecare', code);
  }
  const zkit = require('./zkandhavel-infotech');
  if (zkit.resolveZkinfotechClient(tid) || String(code || '').startsWith('ZKIT-')) {
    return zkit.getZkinfotechWorkflowPreview(code);
  }
  const smeramWf = (config.SMERAM_WORKFLOWS || []).find((w) => w.code === code);
  if (smeramWf) {
    const smeramBlocks = {
      'WF-D2C-01': [
        { title: 'Trigger: Order Now Ad Click', desc: 'Lead clicks "Order Now - Smeram Traditional Hair Oil (₹349)" on Meta Ad' },
        { title: 'Block 1: Direct Order & COD Checkout', desc: 'Sends instant WhatsApp order link with ₹349 discounted pricing, Free Delivery and COD' },
        { title: 'Block 2: Address Confirmation', desc: 'Collects shipping address & pin code directly in WhatsApp conversation' }
      ],
      'WF-D2C-02': [
        { title: 'Trigger: Formulation & Ingredients Query', desc: 'Lead asks about Sneha-Kalka Drava vidhi or 18 herbal ingredients' },
        { title: 'Block 1: Sneha-Kalka Heritage Video', desc: 'Sends 72-hour slow double-infusion preparation video proof & Bhringraj proof' },
        { title: 'Block 2: Quick Order Nudge', desc: 'Presents one-tap quick-reply button to order with Free Delivery' }
      ],
      'WF-D2C-03': [
        { title: 'Trigger: Routine & Hair Fall Guide', desc: 'Lead requests instructions for dandruff control and hair fall stoppage' },
        { title: 'Block 1: 30-Day Anti-Hair Fall Regimen', desc: 'Delivers step-by-step application, overnight soaking and wash schedule' },
        { title: 'Block 2: Order Starter Pack', desc: 'Delivers direct checkout button for ₹349 100ml starter bottle' }
      ],
      'WF-D2C-04': [
        { title: 'Trigger: COD & Shipping Inquiry', desc: 'Lead asks if Cash on Delivery & Free Delivery are available' },
        { title: 'Block 1: Free Shipping & COD Confirmation', desc: 'Confirms zero shipping charges across India with Cash on Delivery at doorstep' },
        { title: 'Block 2: Pin Code Check & Checkout', desc: 'Instantly dispatches direct checkout link' }
      ],
      'WF-D2C-05': [
        { title: 'Trigger: Expert Consultation Request', desc: 'Lead requests consultation with Ayurvedic specialist' },
        { title: 'Block 1: Specialist Live Handoff', desc: 'Connects customer with certified Ayurvedic hair practitioner' }
      ],
      'WF-D2C-06': [
        { title: 'Trigger: Cart Abandoned (2h)', desc: 'Order link clicked but order uncompleted after 2 hours' },
        { title: 'Block 1: Limited Extra ₹50 Discount', desc: 'Sends reminder with exclusive coupon code to complete order' }
      ]
    };
    return {
      code: smeramWf.code,
      name: smeramWf.name,
      stage: smeramWf.stage,
      trigger: smeramWf.trigger,
      blocks: smeramBlocks[smeramWf.code] || [{ title: 'Block 1: D2C Flow', desc: smeramWf.trigger }],
      campaigns: [
        {
          key: smeramWf.code.toLowerCase(),
          code: smeramWf.code,
          template: `smeram_${smeramWf.code.toLowerCase()}`,
          body: `Hi Asha! 🙏 Thank you for visiting Smeram Naturals store.\n\nSmeram Traditional Hair Oil (100ml) is handcrafted with 18 pure herbs & cold-pressed virgin coconut oil.\n\nPrice: ₹349 (MRP: ₹353)\n🚚 FREE Delivery Across India | 💵 Cash on Delivery (COD) Available\n\nTap below to order directly:`,
          buttons: ['Order Now (₹349 COD)', 'Ingredients & Proof', 'Chat with Expert'],
          status: 'APPROVED',
          enabled: true
        }
      ]
    };
  }

  const wf = config.WORKFLOWS.find((w) => w.code === code);
  if (!wf) throw Object.assign(new Error(`Workflow "${code}" not found`), { status: 404 });
  const templates = await templatesByName();

  const campaignEntries = Object.entries(config.CAMPAIGNS).filter(([_, c]) => c.code === code);
  const streamCode = code.endsWith('A') ? 'FRESHER' : code.endsWith('B') ? 'EXPERIENCED' : code.endsWith('C') ? 'SENIOR' : 'FRESHER';
  const lead = { id: 0, full_name: 'Asha Sharma', stream: streamCode, phone_number: '919876543210' };
  const session = await getUpcomingSession(streamCode).catch(() => null);

  const renderedCampaigns = [];
  for (const [key, c] of campaignEntries) {
    try {
      const rendered = await render(key, lead, templates, { sessionId: session?.id, when: 'Triggered' });
      renderedCampaigns.push(rendered);
    } catch (err) {
      renderedCampaigns.push({ key, code: c.code, template: c.template, body: DRAFTS[key]?.body || '(draft unavailable)', buttons: [], status: 'DRAFT', enabled: true });
    }
  }

  const blockMap = {
    'WF-01': [
      { title: 'Trigger: Ad Tap / Message Inbound', desc: 'Meta Click-to-WhatsApp ad click or direct WhatsApp conversation entry' },
      { title: 'Block 1: Source & Adset Attribution', desc: 'Extracts campaign, adset, and referral parameters from the payload' },
      { title: 'Block 2: Contact Registration', desc: 'Creates/updates contact in database with stream tracking' },
      { title: 'Block 3: Route Hand-off', desc: 'Dispatches lead to WF-02 (Qualification) or direct stream flow' },
    ],
    'WF-02': [
      { title: 'Trigger: Unrouted / Program Unknown', desc: 'Lead has not yet selected or matched a specific career stream' },
      { title: 'Block 1: Program Menu Delivery', desc: 'Sends 3-option quick-reply buttons (Fresher, Experienced TA, Senior 7+)' },
      { title: 'Block 2: Experience Matcher', desc: 'Evaluates free-form replies (e.g., "3 yrs in HR") into correct stream' },
      { title: 'Block 3: Tag & Transition', desc: 'Tags lead in AiSensy (e.g. fresher_ad) and starts stream webinar invite' },
    ],
    'WF-03A': [
      { title: 'Trigger: Fresher Lead Routing', desc: 'Lead identified as student or fresher seeking HR / Recruiter roles' },
      { title: 'Block 1: Webinar Invitation & Value Pitch', desc: 'Delivers webinar curriculum, speaker background & live Q&A details' },
      { title: 'Block 2: One-Tap Registration', desc: 'Registers lead for Saturday 11:00 AM IST session with single button tap' },
      { title: 'Block 3: Automated Confirmation & Community', desc: 'Instantly fires WF-05 confirmation & queues reminder sequence (WF-06..10)' },
    ],
    'WF-03B': [
      { title: 'Trigger: Experienced TA Routing', desc: 'Recruiters with 2-6 years experience seeking high-paying / tech TA roles' },
      { title: 'Block 1: High-Paid TA Masterclass Invite', desc: 'Shares TA salary roadmap, tech recruiter interview prep details' },
      { title: 'Block 2: One-Tap Registration', desc: 'Registers lead for Thursday 8:00 PM IST session with single button tap' },
      { title: 'Block 3: Automated Confirmation & Community', desc: 'Instantly fires WF-05 confirmation & queues reminder sequence (WF-06..10)' },
    ],
    'WF-03C': [
      { title: 'Trigger: Senior 7+ Lead Routing', desc: 'Senior professionals with 7+ years aiming for executive & leadership roles' },
      { title: 'Block 1: 10X Interview Masterclass Invite', desc: 'Highlights executive branding, leadership interview strategies' },
      { title: 'Block 2: One-Tap Registration', desc: 'Registers lead for 4th Friday 7:00 PM IST session with single button tap' },
      { title: 'Block 3: Automated Confirmation & Community', desc: 'Instantly fires WF-05 confirmation & queues reminder sequence (WF-06..10)' },
    ],
    'WF-04': [
      { title: 'Trigger: Invited but Unregistered', desc: 'Lead received stream invite but did not complete registration' },
      { title: 'Block 1: 18-Hour Re-engagement Nudge', desc: 'Friendly reminder of limited webinar capacity and key learnings' },
      { title: 'Block 2: Quick Confirmation Tap', desc: 'One-click quick reply button to reserve seat without filling forms' },
    ],
    'WF-05': [
      { title: 'Trigger: Lead Registered for Webinar', desc: 'Triggered immediately when lead taps Register or enters webinar queue' },
      { title: 'Block 1: Official Confirmation Message', desc: 'Personalized date, IST time, topic & speaker details sent on WhatsApp' },
      { title: 'Block 2: WhatsApp Community Group Link', desc: 'Delivers private WhatsApp community group invite link for networking' },
    ],
    'WF-06': [{ title: 'Block 1: 24h Webinar Reminder', desc: 'Delivers session highlights & calendar save prompt 24 hours before start' }],
    'WF-07': [{ title: 'Block 1: 2h Webinar Reminder', desc: 'Pre-webinar checklist (laptop, notebook, stable connection) sent 2 hours before' }],
    'WF-08': [{ title: 'Block 1: 1h Webinar Reminder', desc: 'Live Zoom/Meet joining link delivered 60 minutes before broadcast' }],
    'WF-09': [{ title: 'Block 1: 15m Waiting Room Alert', desc: 'Alert that the waiting room is open sent 15 minutes before session' }],
    'WF-10': [{ title: 'Block 1: Webinar Live Now Message', desc: 'Urgent "We are LIVE" link sent as soon as webinar starts' }],
    'WF-11': [{ title: 'Block 1: Already Registered Notice', desc: 'Re-sends confirmed session time so lead avoids duplicate bookings' }],
    'WF-13A': [
      { title: 'Trigger: Webinar Attended, Not Enrolled', desc: 'Marked as attended in post-webinar attendance upload' },
      { title: 'Block 1: Special Webinar Offer Delivery', desc: 'Delivers limited-time course enrollment offer & full syllabus link' },
      { title: 'Block 2: 24h Countdown & Bonus Access', desc: 'Nudge with fee discount deadline and placement guarantee details' },
      { title: 'Block 3: 72h 1-on-1 Counsellor Consultation', desc: 'Offers free consultation call with senior career counsellor' },
    ],
    'WF-13B': [
      { title: 'Trigger: Webinar No-Show', desc: 'Registered but did not attend live session' },
      { title: 'Block 1: Session Summary & Next Date', desc: 'Compassionate follow-up with next upcoming session date' },
      { title: 'Block 2: One-Tap Re-registration', desc: 'Instant seat reservation for next scheduled webinar batch' },
    ],
    'WF-15': [{ title: 'Block 1: LMS & Community Onboarding', desc: 'Delivers student LMS credentials & enrolled student community link' }],
    'WF-16': [{ title: 'Block 1: Module 1 Checkpoint', desc: 'Automated 72h check to confirm student accessed coursework smoothly' }],
    'WF-17': [{ title: 'Block 1: Weekly Live Mentorship', desc: 'Recurring weekly reminder for Saturday student mentorship calls' }],
    'WF-18': [{ title: 'Block 1: Inactivity Recovery Nudge', desc: 'Triggers when student has been inactive for 7+ days to offer support' }],
    'WF-19': [
      { title: 'Trigger: Help / Counsellor Request', desc: 'Lead asks to speak with a human or taps "Talk to Counsellor"' },
      { title: 'Block 1: Instant Lead Acknowledgment', desc: 'Reassures lead that a senior counsellor has been alerted and will reach out' },
      { title: 'Block 2: Counsellor WhatsApp Alert', desc: 'Alerts designated counsellor phone with lead name, phone, and stream' },
    ],
    'WF-20': [{ title: 'Block 1: Immediate Opt-Out & Stop', desc: 'Unsubscribes lead, cancels all pending reminders and confirms opt-out' }],
    'WF-21': [{ title: 'Block 1: Webhook Inbound Handler', desc: 'Processes real-time inbound chat events from AiSensy webhook' }],
  };

  return {
    code: wf.code,
    name: wf.name,
    stage: wf.stage,
    trigger: wf.trigger,
    blocks: blockMap[wf.code] || [{ title: 'Block 1: Process Step', desc: wf.trigger }],
    campaigns: renderedCampaigns,
  };
}

module.exports = { journey, workflowDetails };
