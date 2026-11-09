# RTA Lead → Webinar → Enrollment Workflow (v0.5.0)

This engine runs the full RTA funnel: **Meta CTWA ads → AiSensy WhatsApp → stream-specific webinar → reminders → post-webinar follow-up → enrollment → onboarding.**

```
Meta / Instagram ads (3 ad sets)
        │  Click-to-WhatsApp with prefilled message
        ▼
AiSensy  ──webhook──▶  /api/webhooks/aisensy
        │
        ├─ WF-01  capture lead + source (campaign / ad set)
        ├─ WF-02  qualify + route:  Freshers │ Experienced TA │ Senior 7+
        ├─ WF-03  invite / register for that stream's next webinar
        ├─ WF-04  not registered → follow-up after 18 h and 72 h
        ├─ WF-05  confirmed → confirmation + community group link
        ├─ WF-06…10  reminders  T-24h · T-2h · T-1h · T-15m · LIVE
        ▼
Webinar ends → admin uploads attendance → "Run follow-ups"
        ├─ WF-13A attended, not enrolled → replay, offer, counsellor, next webinar
        └─ WF-13B no-show → "sorry we missed you" + re-register
        ▼
Payment  ──webhook──▶  /api/webhooks/payment
        ├─ WF-14  verify + tag student
        ├─ WF-15  welcome + course access + community
        ├─ WF-16  module 1 check (3 days)
        ├─ WF-17  weekly session reminders
        └─ WF-18  inactivity follow-up (7 days quiet)
```

---

## 1. Program streams

| Stream          | Who                                   | Program                       | Webinar (IST, default)     | Community group    |
| --------------- | ------------------------------------- | ----------------------------- | -------------------------- | ------------------ |
| **FRESHER**     | Freshers who want a job in HR/Recruitment | Professional Recruiter Program | Every Saturday, 11:00 AM | `RTA1_Fresher_WhatsAppCommunity_Group` |
| **EXPERIENCED** | Experienced TA (2–6 years)            | High Paid Recruiter Program   | Every Thursday, 8:00 PM    | `RTA2_ExpTA_WhatsAppCommunity_Group` |
| **SENIOR**      | Senior job seekers (7+ years)         | 10X Interview Program         | 4th Friday monthly, 7:00 PM *(time TBC)* | `RTA_Senior_WhatsAppCommunity_Group` |

Change the schedules in `.env` (`WEBINAR_SCHEDULE_FRESHER=SAT 11:00`, `WEBINAR_SCHEDULE_SENIOR=4TH FRI 19:00` and so on). Webinar sessions are created automatically, and each one can be rescheduled or cancelled from the dashboard.

**How a lead is routed to a stream** (first match wins):

1. The message itself: the ad's prefilled text ("…HR Fresher Webinar…"), a menu reply (`1`, `2`, `3`), or keywords such as *fresher*, *experienced*, *senior*, *10X*
2. The Meta ad set the lead came from (`META_ADSET_FRESHER` / `_EXPERIENCED` / `_SENIOR`)
3. The stream already saved for that lead
4. Years of experience captured by AiSensy: 0–1 → Freshers, 2–6 → Experienced TA, 7+ → Senior

If no stream can be worked out, the lead gets the program menu (WF-02).

---

## 2. Workflow list (execution order)

| WF | Name | Trigger | What the engine does |
|----|------|---------|----------------------|
| WF-01 | Lead entry & source tracking | First WhatsApp message | Creates the lead (one per phone number), stores the CTWA referral (ad id, ctwa_clid, URL), and looks up the campaign and ad set from Meta. Tags `source_meta_ctwa` or `source_whatsapp`. |
| WF-02 | Lead qualification & stream routing | Every message | Captures attributes (name, education, graduation year, current status, experience, interest), works out the stream, tags `stream_*`, and sends the program menu if the stream is unknown. |
| WF-03A/B/C | Fresher / Experienced TA / Senior registration | Stream known | If the message asks to register ("register me", "Register for Webinar", "yes"), registers for the stream's next session. Otherwise sends the stream's invite with a **Register** button. |
| WF-04 | Registration follow-up | Invited but not registered | Gentle reminder at **18 h** and a nudge at **72 h**. Both are cancelled automatically once the lead registers. |
| WF-05 | Confirmation & community invite | Registered | Seat confirmation with the date and time, plus the stream's WhatsApp community link. Tags `webinar_registered`. |
| WF-06 | Reminder T-24 h | Scheduled | Key takeaways, speakers, calendar reminder |
| WF-07 | Reminder T-2 h | Scheduled | Preparation tips, use a laptop, check internet |
| WF-08 | Reminder T-1 h | Scheduled | Final reminder and join link |
| WF-09 | Reminder T-15 min | Scheduled | Waiting room open, join now |
| WF-10 | Live start message | Webinar start | "Starting now" plus the direct join link |
| WF-11 | Existing contact routing | Message from a known lead | Already registered → re-sends the details. Enrolled student → routed to support (Handoffs). Anything unrecognised is logged, and the AiSensy inbox handles the chat. |
| WF-12 | Post-webinar segmentation | Admin clicks **Run follow-ups** | Attendees → `ATTENDED_NOT_ENROLLED`, everyone else → `NO_SHOW`. Already-enrolled and opted-out leads are skipped. |
| WF-13A | Attended, not enrolled | After segmentation | Thank you + replay + course offer (immediately) → limited-period offer (24 h) → counsellor call (72 h) → next webinar invite (6 days). A reply of "enroll" sends the enrollment link; "not now" starts a nurture message after 3 days. Stops when the lead enrolls. |
| WF-13B | No-show, next webinar | After segmentation | "Sorry we missed you" + next date (immediately) → re-register nudge (48 h). Replying "re-register" books the next session. |
| WF-14 | Enrollment verification | Payment webhook / admin | Records the payment (duplicate payment refs are ignored), marks the lead `ENROLLED`, tags `student`, and cancels all sales follow-ups. |
| WF-15 | Student onboarding | Enrolled | Welcome, course access link, student community |
| WF-16 | Module 1 check | 3 days after enrolling | "Have you started Module 1?" |
| WF-17 | Weekly session reminders | Weekly, for `COURSE_WEEKS` weeks | Weekly session reminder |
| WF-18 | Progress & inactivity | Daily at 10:00 IST | Students quiet for `INACTIVITY_DAYS` get a check-in, at most once per period |
| WF-19 | Human handoff | "counsellor", "call me", "talk to a human"… | Acknowledges the lead, alerts `COUNSELLOR_PHONE`, and adds the lead to the **Handoffs** tab |
| WF-20 | Opt-out & suppression | "STOP" / "UNSUBSCRIBE" | Cancels everything pending, sends one confirmation and suppresses all future messages. "START" re-subscribes. |
| WF-21 | Error & duplicate check | Always | Ignores duplicate webhook deliveries, keeps one lead per normalised phone and one registration per session, never queues a reminder twice, retries failed sends 3 times (5 and 10 min apart) and then logs them as `FAILED` |

**Changing workflows:** use **Admin → Editor**. You can switch any messaging workflow on or off, pick the AiSensy template and API campaign for each step and what fills each `{{variable}}`, change webinar schedules, reminder and follow-up timings, and update links and numbers. Changes are saved in the database and apply immediately. **Reset all to defaults** goes back to `config.js` and `.env`. Each missing template has a **Draft** button with ready-to-paste wording, and **Copy all missing drafts** copies all of them at once.

Every message is checked again just before it is sent. If the lead has since registered, enrolled, opted out, or the session was cancelled, the message is marked `SKIPPED` instead of sent.

---

## 3. AiSensy setup

### 3.1 Create the templates and API campaigns

For each row below, create a WhatsApp template in AiSensy, get it approved, and then create an **API campaign** with exactly the campaign name shown. The engine sends the variables in the order listed (`{{1}}`, `{{2}}`, …). To use different campaign names, edit `CAMPAIGNS` in [config.js](config.js).

| Campaign name | WF | Variables | Suggested message (quick-reply buttons in [brackets]) |
|---|---|---|---|
| `qualify_program_menu` | 02 | name | Hi {{1}}! Which program fits you? [1 Fresher – HR/Recruitment] [2 Experienced TA (2–6 yrs)] [3 Senior (7+ yrs)] |
| `rta_welcome_fresher_v1_b` ✅ exists | 03A | name, webinar_date, webinar_clock | *(your approved template)* [Confirm My Seat] [Check Curriculum] |
| `tawebinarregistration_swna9` ✅ exists | 03B | webinar_date, webinar_clock | *(your approved template; replying "Interested" registers)* |
| `webinar_invite_senior` | 03C | name, program, webinar_time | Hi {{1}}, join our free {{2}} webinar on {{3}}. [Register for Webinar] |
| `registration_followup` | 04 | name, program, webinar_time | Hi {{1}}, seats for {{2}} on {{3}} are filling up. [Register for Webinar] |
| `rta_community_confirmation` ✅ exists | 05 | name, program, webinar_time, community_link | *(your approved template)* |
| `reminder_24h` | 06 | name, program, webinar_time | Tomorrow: {{2}} at {{3}}. Key takeaways… |
| `reminder_2h` | 07 | name, program, webinar_time | 2 hours to go! Use a laptop, check your internet… |
| `reminder_1h` | 08 | name, webinar_time, join_link | Starting in 1 hour ({{2}}). Join: {{3}} |
| `reminder_15m` | 09 | name, join_link | Waiting room is open! Join now: {{2}} |
| `webinar_live_now` | 10 | name, join_link | We're LIVE, {{1}}! Join: {{2}} |
| `already_registered` | 11 | name, program, webinar_time | You're already registered for {{2}} on {{3}} 👍 |
| `post_webinar_attended` | 13A | name, replay_link, course_url, price | Thanks for attending, {{1}}! Replay: {{2}}. Special offer ₹{{4}}: {{3}} [Enroll now] [Talk to counsellor] |
| `offer_reminder` | 13A | name, course_url, price | Your ₹{{3}} offer ends soon: {{2}} [Enroll now] |
| `counsellor_call_offer` | 13A | name | Want a free 1-on-1 call with a counsellor? [Call me] [Not now] |
| `future_webinar_invite` | 13A | name, program, next_webinar_time | Next {{2}} webinar: {{3}} [Register for Webinar] |
| `enrollment_link` | 13A | name, course_url, price | Great choice, {{1}}! Enroll here (₹{{3}}): {{2}} |
| `nurture_not_ready` | 13A | name, course_url | No rush, {{1}}. Here's what our students say… {{2}} |
| `post_webinar_noshow` | 13B | name, program, next_webinar_time | Sorry we missed you, {{1}}! Next {{2}} session: {{3}} [Re-register] |
| `noshow_reregister_nudge` | 13B | name, next_webinar_time | Last chance to grab a seat for {{2}} [Re-register] |
| `student_welcome` | 15 | name, course_url, student_community_link | Welcome to RTA, {{1}}! Course access: {{2}}. Student community: {{3}} |
| `module1_check` | 16 | name | Hi {{1}}, have you started Module 1? Reply HELP if you're stuck. |
| `weekly_session_reminder` | 17 | name | Reminder: this week's live session is coming up! |
| `inactivity_followup` | 18 | name | We miss you, {{1}}! Need help continuing the course? [Talk to counsellor] |
| `counsellor_handoff_ack` | 19 | name | Thanks {{1}}, a counsellor will contact you shortly. |
| `counsellor_alert` | 19 | name, lead_phone, program | *(sent to COUNSELLOR_PHONE)* {{1}} ({{2}}) asked for a counsellor – {{3}} |
| `optout_confirmation` | 20 | name | You've been unsubscribed. Reply START to subscribe again. |

> Quick-reply button text must contain the trigger words: **Register** (WF-03/04/13), **Re-register** (WF-13B), **Enroll** (WF-13A), **counsellor** / **Call me** (WF-19), **Not now** (WF-13A nurture).

Run **`npm run aisensy:check`** at any time to see which of these templates exist in your AiSensy account, which are approved, and whether their variable counts match. It only reads, using `AISENSY_PROJECT_API_KEY`. If you'd rather give an API campaign a different name, set `AISENSY_CAMPAIGN_<KEY>=your_name` in `.env` (for example `AISENSY_CAMPAIGN_REMINDER_24H=rta_reminder_day_before`).

### 3.2 Point AiSensy's webhook at the engine

In AiSensy, add a webhook for **incoming messages** that points to:

```
https://<your-server>/api/webhooks/aisensy?secret=<AISENSY_WEBHOOK_SECRET>
```

The engine needs a public HTTPS URL. For local testing, use a tunnel such as `ngrok http 3000`.

The handler accepts AiSensy's payload shapes (`contact.phone`, `incomingMessage.text`, `referral`, `attributes`) as well as a plain `{ "phone": "...", "text": "..." }`. If your AiSensy flow collects details (education, graduation year, experience and so on), pass them as contact attributes and they are saved on the lead.

### 3.3 Simulation mode

While `AISENSY_API_KEY` is empty or still the placeholder, or `AISENSY_LIVE=false`, nothing is sent: each message is written to the console and marked `SENT` with `{"simulated": true}`. This lets you test the whole funnel safely from **Admin → Tools → Simulate a WhatsApp message**.

### 3.4 Going live checklist

WhatsApp number: **+91 77957 83535** (`WHATSAPP_BUSINESS_NUMBER=917795783535`).

1. In AiSensy, go to **Campaigns → +Launch → API Campaign** and create an API campaign for each row in 3.1, using the exact campaign name and an approved template with the same number of variables.
2. Decide which side sends the **first reply**. Your AiSensy flows *RTA | Fresher Entry*, *RTA | Experienced TA Entry* and *RTA | Senior 7+ Entry* reply to new leads on their own, and the engine also replies (menu, invite or confirmation). If both are on, a lead gets two first messages. Either:
   - **Engine handles everything:** pause those flows, or limit them to tagging and collecting details, and leave the messaging to the engine. Or:
   - **Flows handle entry:** keep the flows for the welcome and qualification, and have each flow's last step call the engine webhook with the stream keyword (for example *fresher*) and the details it collected. The engine then takes over from registration.
3. Set `AISENSY_LIVE=true` in `.env` and restart. The dashboard header shows **AiSensy LIVE**.
4. Test with **your own phone number** first, either via the dashboard simulator or by messaging +91 77957 83535 with a stream's prefilled text. Check **Admin → Messages**: any `FAILED` row shows AiSensy's error, which is usually a campaign name that doesn't exist or a mismatched variable count.

---

## 4. Meta ads setup

1. Fill in `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID` (`act_…`) and `META_PAGE_ID` (the Facebook page linked to your WhatsApp number).
2. **Admin → Tools → Meta CTWA campaign setup** creates one *paused* Click-to-WhatsApp campaign with 3 ad sets (Freshers / Experienced TA / Senior, India, with an age range per stream).
3. Copy the returned ad set IDs into `.env` as `META_ADSET_FRESHER`, `META_ADSET_EXPERIENCED` and `META_ADSET_SENIOR`, then restart the server.
4. In Ads Manager, add the creatives. Set each ad's **prefilled WhatsApp message** to its stream's message, because that's how leads get routed and registered on their first message:

| Ad set | Prefilled message |
|---|---|
| Freshers | `Hi, I am interested in joining the HR Fresher Webinar. Please register me!` |
| Experienced TA | `Hi, I am interested in joining the High Paid Recruiter webinar for experienced TA. Please register me!` |
| Senior | `Hi, I am interested in joining the 10X Interview Program webinar for senior job seekers. Please register me!` |

> Job and career-related ads may need Meta's **Employment** special ad category. If Meta asks for it, set `META_SPECIAL_AD_CATEGORIES=EMPLOYMENT`. Review targeting and budgets in Ads Manager before activating.

---

## 5. Webinar day: what the team does

1. **Before:** in **Admin → Webinars**, paste the Zoom/Meet **join link** for the session and click **Save link**. The 1 h, 15 min and live reminders use it automatically.
2. **During:** the engine sends the reminders on its own.
3. **After:** download the attendee report from Zoom/Meet, click **Attendance**, and paste the phone numbers.
4. Click **Run follow-ups**. Attendees get the WF-13A offer sequence and no-shows get WF-13B.
5. Check the **Handoffs** tab during the day for leads waiting for a counsellor.

## 6. Payment webhook (WF-14)

Have your payment gateway or LMS call this endpoint when a payment succeeds:

```
POST /api/webhooks/payment?secret=<PAYMENT_WEBHOOK_SECRET>
{ "phone": "9198xxxxxxxx", "name": "Asha", "amount": 4999, "payment_ref": "pay_ABC123", "course_name": "Recruitment Internship Program" }
```

`payment_id` and `order_id` are also accepted in place of `payment_ref`. Repeated calls with the same reference are ignored. You can also record a payment by hand in **Admin → Tools → Record an enrollment**.

---

## 7. Lead status lifecycle

```
NEW → QUALIFYING → QUALIFIED → REGISTERED ─┬→ ATTENDED_NOT_ENROLLED ─┐
                                           └→ NO_SHOW ─(re-register)─┤
                                                                     └→ ENROLLED
flags: needs_human (WF-19 / WF-11), opted_out (WF-20)
```

Every step is recorded in `lead_events` and shown on each lead's **Timeline** in the dashboard.

## 8. Not covered yet

- **Course progress tracking** (WF-18 "progress") needs data from your LMS. Today, inactivity is measured from the student's last WhatsApp message.
- **Automatic attendance import** from Zoom/Meet. For now you paste the attendee list. The attendance endpoint accepts a phone list, so it can be automated later.
- **Ad creatives** are created in Ads Manager, not by the engine.
