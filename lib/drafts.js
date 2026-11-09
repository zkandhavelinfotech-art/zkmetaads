// Suggested WhatsApp template drafts for each engine step, ready to paste into AiSensy
// (Manage > Templates > New). {{n}} variables follow the default "params" order in config.js.
// Quick-reply button text is chosen so the engine recognises the tap (register / enroll / counsellor ...).
// Steps that use RTA's own approved templates (rta_*) are not drafted here.
const DRAFTS = {
  qualify_menu: {
    category: 'MARKETING',
    body:
      'Hi {{1}}, welcome to Recruitment Training Academy! 🎓\n\nTo send you the right free webinar, tell us which best describes you:\n\n1️⃣ Fresher & Student (0-1 yr) - want a job in HR / Recruitment\n2️⃣ Experienced TA (2-6 years) - want a high-paying TA role\n3️⃣ Senior professional (7+ years)\n\nTap an option below.',
    buttons: ['Fresher (0-1 yr)', 'Experienced TA', 'Senior 7+'],
  },
  prp_program_info: {
    category: 'MARKETING',
    body:
      "Hi {{1}}, here's what the Professional Recruiter Program (PRP) includes: live recruiter training, hands-on sourcing practice, interview preparation, and placement support until you're hired. 🎓\n\nWant the full curriculum and the next batch date?",
    buttons: ['Confirm My Seat', 'Talk to a Counselor'],
  },
  fresher_student_entry: {
    category: 'MARKETING',
    body: 'Hi {{1}}, thanks for your interest in Recruitment Training Academy. 🎓 To match you with the right program, please share a few education details — your highest qualification, the year you passed, and your current city.',
    buttons: ['Share My Details', 'Talk to a Counselor'],
  },
  fresher_first_job: {
    category: 'MARKETING',
    body: "Hi {{1}}, looking for your first job in HR & Talent Acquisition? RTA's Professional Recruiter Program is built for freshers like you. Share your details and we'll guide you to the next step.",
    buttons: ["I'm a First-Job Seeker", 'Talk to a Counselor'],
  },
  fresher_track_details: {
    category: 'MARKETING',
    body: "Hi {{1}}, welcome to Recruitment Training Academy's fresher track! 🎓 Share your details below and we'll set up your onboarding right away.",
    buttons: ['Start Onboarding', 'Talk to a Counselor'],
  },
  reminder_24h: {
    category: 'UTILITY',
    body:
      'Hi {{1}}, a reminder that your {{2}} webinar is tomorrow, {{3}}.\n\nWhat you will get:\n✅ A clear career roadmap\n✅ Live Q&A with an industry TA lead\n✅ Practical job-search strategies\n\nAdd it to your calendar so you do not miss it.',
  },
  reminder_2h: {
    category: 'UTILITY',
    body:
      'Hi {{1}}, your {{2}} webinar starts in 2 hours ({{3}}).\n\nQuick prep:\n💻 Join from a laptop or desktop if possible\n📶 Check your internet connection\n📝 Keep a notebook ready for the roadmap',
  },
  reminder_1h: {
    category: 'UTILITY',
    body: 'Hi {{1}}, we start in 1 hour ({{2}}).\n\nJoin here: {{3}}\n\nPlease join 5 minutes early.',
  },
  reminder_15m: {
    category: 'UTILITY',
    body: 'Hi {{1}}, the waiting room is now open! ⏰ We start in 15 minutes.\n\nJoin now: {{2}}\n\nSee you inside.',
  },
  webinar_live_now: {
    category: 'UTILITY',
    body: 'Hi {{1}}, we are LIVE now! 🔴\n\nJoin the webinar: {{2}}\n\nEnjoy the session.',
  },
  already_registered: {
    category: 'UTILITY',
    body: 'Hi {{1}}, you are already registered for the {{2}} webinar on {{3}}. 👍\n\nWe will send the joining link and reminders before it starts.',
  },
  offer_reminder: {
    category: 'MARKETING',
    body: 'Hi {{1}}, your special webinar offer is ending soon ⏳\n\nEnroll here: {{2}}\nOffer price: ₹{{3}}\n\nSeats in the next batch are limited.',
    buttons: ['Enroll now'],
  },
  counsellor_call_offer: {
    category: 'MARKETING',
    body:
      'Hi {{1}}, would a free 1-on-1 call with our career counsellor help you decide? 📞\n\nWe will answer your questions about the program, placements and fees.',
    buttons: ['Call me', 'Not now'],
  },
  future_webinar_invite: {
    category: 'MARKETING',
    body:
      'Hi {{1}}, our next free {{2}} webinar is on {{3}}.\n\nJoin again to revise the roadmap, or bring a friend who is looking for a recruitment career!',
    buttons: ['Register for Webinar'],
  },
  enrollment_link: {
    category: 'MARKETING',
    body:
      'Great decision, {{1}}! 🎉\n\nEnroll in the Recruitment Internship Program here: {{2}}\nFee: ₹{{3}}\n\nOnce your payment is done, you will receive your course access on WhatsApp.',
  },
  nurture_not_ready: {
    category: 'MARKETING',
    body:
      'Hi {{1}}, no rush! 😊 Many of our students took a few days to decide too.\n\nSee what they learned and where they work now: {{2}}\n\nReply anytime if you have questions.',
    buttons: ['Talk to counsellor'],
  },
  noshow_reregister_nudge: {
    category: 'MARKETING',
    body: 'Hi {{1}}, last chance to grab a free seat for the next webinar on {{2}}.\n\nTap below and we will reserve it for you.',
    buttons: ['Re-register'],
  },
  student_welcome: {
    category: 'UTILITY',
    body:
      'Welcome to Recruitment Training Academy, {{1}}! 🎓\n\nYour course access: {{2}}\nJoin the student community: {{3}}\n\nYour weekly live sessions and learning schedule will be shared in the community. Reply here anytime for support.',
  },
  weekly_session_reminder: {
    category: 'UTILITY',
    body: 'Hi {{1}}, a reminder that this week\'s live session is coming up. 📅\n\nCheck the student community for the joining link and timing.',
  },
  handoff_ack: {
    category: 'UTILITY',
    body: 'Thanks {{1}}! 🙌 A counsellor from Recruitment Training Academy will contact you shortly.\n\nOur team is available Monday to Saturday, 10 AM to 7 PM IST.',
  },
  counsellor_alert: {
    category: 'UTILITY',
    body: 'New counsellor request 📞\n\nLead: {{1}}\nPhone: {{2}}\nProgram: {{3}}\n\nPlease contact them from the AiSensy inbox.',
  },
  optout_confirmation: {
    category: 'UTILITY',
    body: 'Hi {{1}}, you have been unsubscribed and will not receive further messages from us.\n\nReply START anytime to subscribe again.',
  },
};

// AiSensy "Submit WhatsApp Template Message" payload for a draft. The API takes MARKETING / UTILITY
// (its docs list TRANSACTIONAL, but the API rejects it).
function templatePayload(key, campaign, paramKeys) {
  const d = DRAFTS[key];
  if (!d) return null;
  const params = d.params || campaign.params;
  const sample = d.body.replace(/\{\{(\d+)\}\}/g, (_, n) => `[${paramKeys[params[Number(n) - 1]]?.sample || 'sample'}]`);
  return {
    label: key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 60),
    category: d.category,
    type: 'TEXT',
    language: 'English',
    name: d.template || campaign.template,
    text: d.body,
    sample_text: sample,
    ...(d.buttons?.length ? { message_action_type: 'QuickReplies', quick_replies: d.buttons } : {}),
  };
}

module.exports = { DRAFTS, templatePayload };
