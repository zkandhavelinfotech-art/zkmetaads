// Funnel configuration: program streams, webinar schedules, reminder timings and
// the AiSensy API campaigns each workflow sends. Edit here to change the funnel.
const env = process.env;

const COURSE_URL =
  env.COURSE_OFFER_URL ||
  'https://learner.recruitmenttrainingacademy.com/courses/Recruitment-Internship-Program-1682872274003-644e97d2e4b0907ee98afcf5';

// Webinar schedules are in IST: "SAT 11:00" = every Saturday, "4TH FRI 19:00" = 4th Friday monthly.
// Streams are listed most-specific first; keyword detection checks them in this order.
const STREAMS = {
  SENIOR: {
    code: 'SENIOR',
    name: 'Senior Job Seekers (7+ Years)',
    program: '10X Interview Program',
    schedule: env.WEBINAR_SCHEDULE_SENIOR || '4TH FRI 19:00',
    keywords: ['senior', '10x', 'interview program', '7+ years', '7 years', '7+ yrs'],
    menuOption: '3',
    registrationCode: 'WF-03C',
    inviteCampaign: 'webinar_invite_senior',
    communityGroup: 'RTA_Senior_WhatsAppCommunity_Group',
    communityLink: env.COMMUNITY_LINK_SENIOR || '',
    webinarLink: env.WEBINAR_LINK_SENIOR || env.ZOOM_DEFAULT_MEETING_URL || '',
    adsetId: env.META_ADSET_SENIOR || '',
    targeting: { age_min: 29, age_max: 55 },
    prefilledMessage: 'Hi, I am interested in joining the 10X Interview Program webinar for senior job seekers. Please register me!',
  },
  EXPERIENCED: {
    code: 'EXPERIENCED',
    name: 'Experienced TA (2-6 Years)',
    program: 'High Paid Recruiter Program',
    schedule: env.WEBINAR_SCHEDULE_EXPERIENCED || 'THU 20:00',
    keywords: ['experienced', 'high paid', 'high paying', 'high paid recruiter', 'ta job', 'ta role', 'talent acquisition', 'recruiter with'],
    menuOption: '2',
    registrationCode: 'WF-03B',
    inviteCampaign: 'webinar_invite_experienced',
    communityGroup: 'RTA2_ExpTA_WhatsAppCommunity_Group',
    communityLink: env.COMMUNITY_LINK_EXPERIENCED || '',
    webinarLink: env.WEBINAR_LINK_EXPERIENCED || env.ZOOM_DEFAULT_MEETING_URL || '',
    adsetId: env.META_ADSET_EXPERIENCED || '',
    targeting: { age_min: 23, age_max: 35 },
    prefilledMessage: 'Hi, I am interested in joining the High Paid Recruiter webinar for experienced TA. Please register me!',
  },
  FRESHER: {
    code: 'FRESHER',
    name: 'Freshers (HR & Recruitment)',
    program: 'Professional Recruiter Program',
    schedule: env.WEBINAR_SCHEDULE_FRESHER || 'SAT 11:00',
    keywords: [
      'fresher', 'freshers', 'entry level', 'student', 'students', 'college', 'graduate', 'graduates',
      '0-1 year', '0-1 yr', '0-1', '0 - 1', '0 to 1', '1 year', 'no experience', 'first job', 'first job in hr',
      'hr recruitment', 'recruitment career', 'hr fresher', 'talent acquisition fresher', 'professional recruiter', 'prp',
    ],
    menuOption: '1',
    registrationCode: 'WF-03A',
    inviteCampaign: 'webinar_invite_fresher',
    communityGroup: 'RTA1_Fresher_WhatsAppCommunity_Group',
    communityLink: env.COMMUNITY_LINK_FRESHER || '',
    webinarLink: env.WEBINAR_LINK_FRESHER || env.ZOOM_DEFAULT_MEETING_URL || '',
    adsetId: env.META_ADSET_FRESHER || '',
    targeting: { age_min: 20, age_max: 26 },
    prefilledMessage: 'Hi, I am interested in joining the HR Fresher Webinar. Please register me!',
  },
};

// Years of experience -> stream (used when the lead shares experience instead of picking a program).
function streamForExperience(years) {
  if (years === null || years === undefined || Number.isNaN(years)) return null;
  if (years >= 7) return 'SENIOR';
  if (years >= 2) return 'EXPERIENCED';
  return 'FRESHER';
}

// Pre-webinar reminder sequence (WF-06 .. WF-10), relative to webinar start.
const REMINDERS = [
  { code: 'WF-06', minutesBefore: 24 * 60, campaign: 'reminder_24h' },
  { code: 'WF-07', minutesBefore: 120, campaign: 'reminder_2h' },
  { code: 'WF-08', minutesBefore: 60, campaign: 'reminder_1h' },
  { code: 'WF-09', minutesBefore: 15, campaign: 'reminder_15m' },
  { code: 'WF-10', minutesBefore: 0, campaign: 'webinar_live_now' },
];

// Follow-up timings, in hours after the triggering event.
const FOLLOW_UPS = {
  registrationNudges: [24], // WF-04: qualified but not registered (re-engagement nudge 24h later)
  attendedNotEnrolled: [
    { campaign: 'post_webinar_attended', afterHours: 0 },
    { campaign: 'offer_reminder', afterHours: 24 },
    { campaign: 'counsellor_call_offer', afterHours: 72 },
    { campaign: 'future_webinar_invite', afterHours: 144 },
  ], // WF-13A
  noShow: [
    { campaign: 'post_webinar_noshow', afterHours: 0 },
    { campaign: 'noshow_reregister_nudge', afterHours: 48 },
  ], // WF-13B
  notReadyNurtureHours: 72,
  module1CheckHours: 72, // WF-16
  courseWeeks: Number(env.COURSE_WEEKS || 4), // WF-17
  inactivityDays: Number(env.INACTIVITY_DAYS || 7), // WF-18
};

// AiSensy API campaigns. "campaign" must match the API campaign name created in AiSensy
// (override any of them with AISENSY_CAMPAIGN_<KEY> in .env, e.g. AISENSY_CAMPAIGN_REMINDER_24H);
// "template" is the approved WhatsApp template the campaign uses (checked by `npm run aisensy:check`);
// "params" fill the template variables {{1}}, {{2}}, ... in order.
const CAMPAIGNS = {
  qualify_menu: { code: 'WF-02', campaign: 'qualify_program_menu', params: ['name'] },
  prp_program_info: { code: 'WF-02', campaign: 't10_rta_prp_program_information', params: ['name'] },
  fresher_student_entry: { code: 'WF-02', campaign: 't02_rta_student_details', params: ['name'] },
  fresher_first_job: { code: 'WF-02', campaign: 't04_rta_first_job_entry', params: ['name'] },
  fresher_track_details: { code: 'WF-02', campaign: 't03_rta_fresher_details', params: ['name'] },
  // Steps mapped to RTA's own approved templates in AiSensy (rta_*); the rest use the engine's templates.
  webinar_invite_fresher: { code: 'WF-03A', campaign: 'rta_welcome_fresher_v1_b', params: ['name', 'webinar_date', 'webinar_clock'] },
  webinar_invite_experienced: { code: 'WF-03B', campaign: 'rta_welcome_expta_v3', params: ['name', 'webinar_date', 'webinar_clock'] }, // v3 = 2-6 years
  webinar_invite_senior: { code: 'WF-03C', campaign: 'rta_welcome_senior_v1', params: ['name', 'webinar_date', 'webinar_clock'] },
  registration_followup: { code: 'WF-04', campaign: 'rta_registration_followup_18h', params: ['name', 'program'] },
  // Existing approved template: rta_community_confirmation
  registration_confirmed: { code: 'WF-05', campaign: 'rta_community_confirmation', params: ['name', 'program', 'webinar_time', 'community_link'] },
  // A separate message per reminder stage (key takeaways, prep tips, join link, waiting room).
  // Alternative: rta_webinar_timed_reminder with params name, program, time_until, webinar_time, join_link.
  reminder_24h: { code: 'WF-06', campaign: 'reminder_24h', params: ['name', 'program', 'webinar_time'] },
  reminder_2h: { code: 'WF-07', campaign: 'reminder_2h', params: ['name', 'program', 'webinar_time'] },
  reminder_1h: { code: 'WF-08', campaign: 'reminder_1h', params: ['name', 'webinar_time', 'join_link'] },
  reminder_15m: { code: 'WF-09', campaign: 'reminder_15m', params: ['name', 'join_link'] },
  webinar_live_now: { code: 'WF-10', campaign: 'webinar_live_now', params: ['name', 'join_link'] },
  already_registered: { code: 'WF-11', campaign: 'already_registered', params: ['name', 'program', 'webinar_time'] },
  post_webinar_attended: { code: 'WF-13A', campaign: 'rta_postwebinar_offer_nurture', params: ['name', 'program'] },
  offer_reminder: { code: 'WF-13A', campaign: 'offer_reminder', params: ['name', 'course_url', 'price'] },
  counsellor_call_offer: { code: 'WF-13A', campaign: 'counsellor_call_offer', params: ['name'] },
  future_webinar_invite: { code: 'WF-13A', campaign: 'future_webinar_invite', params: ['name', 'program', 'next_webinar_time'] },
  enrollment_link: { code: 'WF-13A', campaign: 'enrollment_link', params: ['name', 'course_url', 'price'] },
  nurture_not_ready: { code: 'WF-13A', campaign: 'nurture_not_ready', params: ['name', 'course_url'] },
  post_webinar_noshow: { code: 'WF-13B', campaign: 'rta_noshow_next_webinar', params: ['name', 'program', 'next_webinar_date', 'next_webinar_clock'] },
  noshow_reregister_nudge: { code: 'WF-13B', campaign: 'noshow_reregister_nudge', params: ['name', 'next_webinar_time'] },
  student_welcome: { code: 'WF-15', campaign: 'student_welcome', params: ['name', 'course_url', 'student_community_link'] },
  module1_check: { code: 'WF-16', campaign: 'rta_module1_checkpoint', params: ['name', 'program'] },
  weekly_session_reminder: { code: 'WF-17', campaign: 'weekly_session_reminder', params: ['name'] },
  inactivity_followup: { code: 'WF-18', campaign: 'rta_student_progress_followup', params: ['name', 'program'] },
  handoff_ack: { code: 'WF-19', campaign: 'counsellor_handoff_ack', params: ['name'] },
  counsellor_alert: { code: 'WF-19', campaign: 'counsellor_alert', params: ['name', 'lead_phone', 'program'], to: 'counsellor' },
  optout_confirmation: { code: 'WF-20', campaign: 'optout_confirmation', params: ['name'], ignoreOptOut: true },
};

// "core" = in the RTA brief (webinar details per program, register / remind, community link,
// 5 reminders, already-registered, attended-not-enrolled, weekly sessions + start checkpoint).
// "later" = extras from the workflow diagram; the funnel works without them.
const LATER_CAMPAIGNS = new Set([
  'counsellor_call_offer', 'enrollment_link', 'nurture_not_ready', 'post_webinar_noshow', 'noshow_reregister_nudge',
  'inactivity_followup', 'handoff_ack', 'counsellor_alert', 'optout_confirmation',
]);

for (const [key, c] of Object.entries(CAMPAIGNS)) {
  c.scope = LATER_CAMPAIGNS.has(key) ? 'later' : 'core';
  c.template = c.template || c.campaign;
  c.campaign = env[`AISENSY_CAMPAIGN_${key.toUpperCase()}`] || c.campaign;
}

// Workflow catalogue (execution order), shown on the dashboard's Workflows tab.
const WORKFLOWS = [
  { code: 'WF-01', name: 'Lead Entry & Source Tracking', stage: 'Lead', trigger: 'First WhatsApp message from an ad or direct' },
  { code: 'WF-02', name: 'Lead Qualification & Stream Routing', stage: 'Lead', trigger: 'Every message; menu if the program is unknown' },
  { code: 'WF-03A', name: 'Fresher Registration', stage: 'Registration', trigger: 'Lead routed to Freshers' },
  { code: 'WF-03B', name: 'Experienced TA Registration', stage: 'Registration', trigger: 'Lead routed to Experienced TA' },
  { code: 'WF-03C', name: 'Senior 7+ Registration', stage: 'Registration', trigger: 'Lead routed to Senior 7+' },
  { code: 'WF-04', name: 'Registration Follow-up', stage: 'Registration', trigger: 'Invited but not registered (18 h, 72 h)' },
  { code: 'WF-05', name: 'Confirmation & Community Invite', stage: 'Registration', trigger: 'Lead registered' },
  { code: 'WF-06', name: 'Reminder 24 Hours', stage: 'Reminders', trigger: '24 h before webinar' },
  { code: 'WF-07', name: 'Reminder 2 Hours', stage: 'Reminders', trigger: '2 h before webinar' },
  { code: 'WF-08', name: 'Reminder 1 Hour', stage: 'Reminders', trigger: '1 h before webinar' },
  { code: 'WF-09', name: 'Reminder 15 Minutes', stage: 'Reminders', trigger: '15 min before webinar' },
  { code: 'WF-10', name: 'Live Start Message', stage: 'Reminders', trigger: 'Webinar start' },
  { code: 'WF-11', name: 'Existing Contact Routing', stage: 'Lead', trigger: 'Message from a known lead or student' },
  { code: 'WF-12', name: 'Post-Webinar Segmentation', stage: 'Post-webinar', trigger: 'Admin clicks "Run follow-ups"' },
  { code: 'WF-13A', name: 'Attended - Not Enrolled', stage: 'Post-webinar', trigger: 'Attended the webinar' },
  { code: 'WF-13B', name: 'No-Show - Next Webinar', stage: 'Post-webinar', trigger: 'Registered but did not attend' },
  { code: 'WF-14', name: 'Enrollment Verification', stage: 'Enrollment', trigger: 'Payment webhook or manual entry' },
  { code: 'WF-15', name: 'Student Onboarding', stage: 'Enrollment', trigger: 'Enrollment verified' },
  { code: 'WF-16', name: 'Module 1 Check', stage: 'Learning', trigger: '3 days after enrolling' },
  { code: 'WF-17', name: 'Weekly Session Reminders', stage: 'Learning', trigger: 'Weekly during the course' },
  { code: 'WF-18', name: 'Progress & Inactivity', stage: 'Learning', trigger: 'Student quiet for 7 days (daily check)' },
  { code: 'WF-19', name: 'Human Handoff', stage: 'Always on', trigger: '"counsellor", "call me", "talk to a human"' },
  { code: 'WF-20', name: 'Opt-out & Suppression', stage: 'Always on', trigger: '"STOP" / "UNSUBSCRIBE"' },
  { code: 'WF-21', name: 'Error & Duplicate Check', stage: 'Always on', trigger: 'Every webhook and send' },
];

// Values a template variable ({{1}}, {{2}}, ...) can be filled with. Built at send time in lib/dispatcher.js.
const PARAM_KEYS = {
  name: { label: 'Lead name', sample: 'Asha' },
  program: { label: 'Program name', sample: 'Professional Recruiter Program' },
  webinar_time: { label: 'Webinar date & time', sample: 'Saturday, 31 Oct, 11:00 am IST' },
  webinar_date: { label: 'Webinar date', sample: 'Saturday, 31 October 2026' },
  webinar_clock: { label: 'Webinar time', sample: '11:00 AM IST' },
  join_link: { label: 'Webinar join link', sample: 'https://zoom.us/j/123456789' },
  replay_link: { label: 'Webinar replay link', sample: 'https://youtu.be/example' },
  community_link: { label: 'Program community group link', sample: 'https://chat.whatsapp.com/example' },
  next_webinar_time: { label: 'Next webinar date & time', sample: 'Saturday, 7 Nov, 11:00 am IST' },
  next_webinar_date: { label: 'Next webinar date', sample: 'Saturday, 7 November 2026' },
  next_webinar_clock: { label: 'Next webinar time', sample: '11:00 AM IST' },
  time_until: { label: 'Time until webinar (reminders)', sample: '2 hours' },
  course_url: { label: 'Course / enrollment link', sample: COURSE_URL },
  price: { label: 'Offer price', sample: '4999' },
  student_community_link: { label: 'Student community link', sample: 'https://chat.whatsapp.com/students' },
  lead_phone: { label: 'Lead phone number', sample: '919876543210' },
};

// Smeram Naturals D2C E-commerce Workflows (Hair Oil Promotion & Direct Commerce)
const SMERAM_WORKFLOWS = [
  { code: 'WF-D2C-01', name: 'Order Now & Direct WhatsApp Checkout (₹349)', stage: 'Order & Checkout', trigger: 'Lead taps "Order Now - Smeram Traditional Hair Oil (₹349)" on Meta ad' },
  { code: 'WF-D2C-02', name: 'Sneha-Kalka Drava Formulation & 18 Herb Proof', stage: 'Product Education', trigger: 'Lead taps "What are the ingredients & Sneha-Kalka benefits?"' },
  { code: 'WF-D2C-03', name: 'Anti-Hair Fall & Dandruff Routine Application Guide', stage: 'Usage Routine', trigger: 'Lead taps "How to use for hair fall & dandruff control?"' },
  { code: 'WF-D2C-04', name: 'Free Shipping & Cash on Delivery (COD) Assistance', stage: 'Shipping & Delivery', trigger: 'Lead taps "Is Cash on Delivery & Free Delivery available?"' },
  { code: 'WF-D2C-05', name: 'Ayurvedic Hair Care Specialist Live Consultation', stage: 'Expert Handoff', trigger: 'Lead requests scalp consultation or expert guidance' },
  { code: 'WF-D2C-06', name: 'Abandoned Checkout Recovery & Special Discount Reminder', stage: 'Retention', trigger: 'Order link clicked but uncompleted after 2 hours' },
];

// Workflows switched off in the dashboard editor (their WhatsApp messages are not sent).
const DISABLED_WORKFLOWS = new Set();
const isWorkflowEnabled = (code) => !DISABLED_WORKFLOWS.has(code);

module.exports = {
  STREAMS,
  WORKFLOWS,
  SMERAM_WORKFLOWS,
  PARAM_KEYS,
  DISABLED_WORKFLOWS,
  isWorkflowEnabled,
  STREAM_ORDER: Object.keys(STREAMS),
  REMINDERS,
  FOLLOW_UPS,
  CAMPAIGNS,
  streamForExperience,
  COURSE_URL,
  OFFER_PRICE: env.OFFER_PRICE || '4999',
  REPLAY_LINK: env.WEBINAR_REPLAY_LINK || '',
  STUDENT_COMMUNITY_LINK: env.COMMUNITY_LINK_STUDENT || '',
  COUNSELLOR_PHONE: (env.COUNSELLOR_PHONE || '').replace(/\D/g, ''),
  WHATSAPP_NUMBER: (env.WHATSAPP_BUSINESS_NUMBER || '917795783535').replace(/\D/g, ''),
  DEFAULT_COUNTRY_CODE: env.DEFAULT_COUNTRY_CODE || '91',
  WEBINAR_DURATION_MINUTES: Number(env.WEBINAR_DURATION_MINUTES || 120),
  MAX_SEND_ATTEMPTS: 3,
};
