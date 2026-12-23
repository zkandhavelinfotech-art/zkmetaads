# ZKAds UX and Customer Journey Audit

**Review date:** 20 December 2026
**Scope:** Customer-facing UX from registration and identity login through client workspaces, Meta/Google Ads authorization, campaign creation, reports, team access, billing, and client portal.  
**Method:** Static source review of public HTML/JS, Express routes, OAuth handlers, access control, campaign/report services, and existing product/technical audit. No live Meta, Google, or payment account was connected, and no browser-based usability session was performed. Findings about visual polish and responsive behavior therefore require a follow-up viewport review.

## Executive assessment

ZKAds has useful foundations: a mobile-aware sidebar, industry-specific project scenarios, a six-step Meta campaign wizard, a Meta live-readiness checklist, persisted Meta activation approvals, a separate Google Ads Search panel, team invitations, account-level permission controls, and a client reporting portal.

The customer journey is **not yet cohesive enough for a paid self-serve SaaS launch**. It presents multiple product identities and overlapping dashboard shells, asks customers to infer the difference between signing into ZKAds and authorizing ad platforms, and mixes live, local-draft, demo, and legacy campaign workflows. Campaign and reporting actions can look more complete than the underlying channel workflows.

The highest-value experience is a clean agency/client workspace with vertical setup journeys, a reliable connection center, truthful platform readiness, and campaign/report screens that expose only actions supported for the selected platform. This aligns with ZKAds' agency plus vertical-journey product direction while keeping native platform behavior visible.

## Implementation update - 20 December 2026

The source defines nine ordered tenant-scoped setup steps and progress APIs, but the customer surface is still a dashboard checklist with links and manual acknowledgements. It has not passed browser end-to-end acceptance as a real guided onboarding flow, so treat the nine-stage gate as unverified. New signup records start as `NOT_CONNECTED`; simulated state does not satisfy the Meta checks. Agency workspace routes are source-level and also need browser acceptance.

The checklist points to existing campaign/reporting surfaces; it does not make every platform workflow complete or prevent a user from reaching those surfaces outside the checklist. Campaign automation now has a separate condition builder for up to five fresh Meta metric conditions (AND/OR) and a pause-only action. The industry workflow canvas remains a vertical/template editor rather than a general trigger-condition-action workflow builder. The India price table in the product idea is a pricing hypothesis and has not been applied to the live subscription catalog or checkout.

## Customer journey audit

| Journey point | Current source evidence | Customer impact | Priority |
|---|---|---|---|
| Marketing → pricing → signup | `marketing.html`, `pricing.html`, and `signup.html` remain separate hand-maintained pages. Signup fetches active plan options from `/api/saas/plans` and validates the selected plan against that catalog. | Page content and layout can still drift, but the signup form no longer maintains its own plan-name catalog. | P1 |
| Registration and onboarding | Signup still asks for brand, industry, email, phone, password, client type, and plan in one form, then redirects to the dashboard with an onboarding flag. The admin overview now provides a tenant-persisted nine-stage sequence and only counts live Meta OAuth/asset checks as verified. Some signup labels are not programmatically associated with their inputs, email verification is not evident, and business versus agency setup is still established in the form rather than a dedicated step. | The follow-up is now guided and resumable, but the initial form remains long and the full admin navigation remains visible. Manual template/journey confirmations are acknowledgements, not provider validation. | P1 |
| Google sign-in and Google Ads authorization | `/auth/google` has separate signed OAuth purposes for ZKAds identity sign-in and workspace Google Ads connection. Google identity sign-in is optional and is not required to sign up, connect Meta, or authorize Google Ads. Signup accepts email/name query parameters for prefill. | The login and integration surfaces remain easy to confuse, and a legacy Meta navigation label says “Gmail Linkage.” Keep the actions visibly separate and state that Meta setup works without Google sign-in. | P1 |
| Meta connection | Meta readiness checks are useful, but the setup is split among “Connect Meta,” “Meta Account Profile,” “Discover assets,” and “Save selection.” An older Meta Login/App Review area remains alongside the newer live campaign panel. | Customers must discover the correct order and distinguish app configuration, OAuth authorization, Business Portfolio access, Page/Instagram selection, ad-account selection, and account assignment. There is no single guided setup state that owns the whole process. | P0 |
| Meta account/client assignment | Meta accounts have read/edit/publish grants; recent work adds Google customer grants. The Meta asset list and selected Page/account are presented in different parts of the admin experience. | An agency needs a clear mapping of each provider account to exactly one or more authorized client workspaces, with ownership, currency, connection state, and assigned team shown together. Current setup is account-centric and distributed. | P0 |
| Workspace navigation | `admin.html` has many navigation groups for Meta, RTA WhatsApp/CRM/webinars/automation, Smeram commerce, billing, and tools. The app also has distinct `client/admin`, `/client/ads`, and `/superadmin` shells. | A new agency customer encounters a large, project-specific menu before onboarding is complete. Similar concepts appear in different places and with different layouts. Role- and industry-specific filtering helps, but does not create a consistent information architecture. | P1 |
| Meta campaign creation | The newer Meta builder is a six-step wizard covering campaign, audience, budget, creative, WhatsApp, and review. Its own text says campaign budget optimization/dayparting and Instant Form destinations are unavailable; app-level campaign objective and placement support remain incomplete. A legacy multi-type wizard and Smeram-specific wizard also exist. | Users see overlapping campaign creation paths and can assume the “5 Types” experience means five live objective-specific publishers. Unsupported destinations/objectives need to be hidden or clearly marked as planned. | P0 |
| Campaign approval | The campaign table can show “Request approval” and an “Activate” action together for a paused campaign. The API now requires approval before activation. | The UI offers an action that will fail until approval and does not consistently explain the state transition: draft → submitted → approved → Meta review → eligible/delivering. | P0 |
| Google Ads setup | A Google Ads Search card is embedded inside the Meta manager page. It exposes account discovery and one Search campaign form with raw geo resource names, comma-separated keywords/headlines, account-currency fields, and an EU political-advertising declaration. A second older settings area still describes Google publishing as disabled. Google distinguishes manager and advertiser accounts; users can have direct advertiser access or inherited access through a linked manager, with `login-customer-id` determining the manager context for API calls. | It feels like a developer setup form, not a customer campaign workflow. The two Google status messages can conflict. Raw `geoTargetConstants/...` values are not usable by most customers; the account chooser needs to show manager hierarchy, direct versus inherited access, currency, and client assignment. | P0 |
| Google campaign actions | The source currently supports a paused Search campaign publisher; other types are draft-only. Google campaign cards do not provide a complete edit/pause/activation/reconciliation workflow or approval state. | Customers may see a Google campaign feature but cannot manage the lifecycle they expect after creation. Channel capability needs to be explicit before connecting and at campaign list/action level. | P0 |
| Reporting | The client portal displays Meta-only spend/impressions/clicks/conversions and a date range. It now offers generated PDF, CSV, and Excel-compatible SpreadsheetML `.xls` files; the Excel export is not native `.xlsx`. Scheduled generation and optional PDF email-delivery paths exist, with delivery state exposed in the workspace. Tests confirm file generation; scheduled execution and email delivery against a configured provider have not been accepted in production. Google metrics are not normalized into this report. | File generation is implemented, but report schedules and email delivery still need production acceptance. Clients cannot compare channels or select a report layout. Stale/partial attribution and metric definitions need stronger explanation. | P1 |
| Team access | The client portal provides invitation links and per-account read/edit/publish modes. Client/account restrictions, Google grants, and Meta grants are separate controls. There is no unified role/permission matrix visible to an agency owner. | Admins must understand separate platform permission screens and cannot easily answer “who can view, edit, approve, or publish for this client?” before making changes. | P1 |
| Billing and support | Billing, team, campaign activity, platform cards, notifications, and support appear in the client portal. Plan changes open Razorpay authorization; lifecycle depends on provider credentials and webhooks. | Portal configuration is crowded with read-only reporting; billing actions lack a clear effective date, pending confirmation, payment failure recovery, invoice history, and tax details. | P1 |

## Detailed UX findings and changes

### P0 — Make the product identity and onboarding sequence coherent

Replace the remaining one-page registration form with a short, resumable onboarding flow:

1. **Create your ZKAds account:** email/password or optional Google sign-in, with email verification and clear terms/privacy consent. Google sign-in authenticates the user; it does not connect Google Ads and is not a prerequisite for Meta authorization.
2. **Choose your workspace model:** business workspace or agency. Ask for organization name and default timezone/currency. For an agency, create the agency first, then create or invite client workspaces.
3. **Create the first client workspace:** client name, industry, website, business goal, contact, and the vertical project overview. Preselect a relevant journey template, clearly marked “planning template.”
4. **Connect platforms independently:** separate Meta and Google Ads cards. Each explains requested permissions and what the connection enables. Both can be skipped and resumed later.
5. **Choose authorized assets:** show Business Portfolio/manager hierarchy, ad accounts, Pages/Instagram profiles, Google customer IDs/names/currency, authorization source, and current client assignment. Require explicit workspace assignment before campaign access.
6. **Invite teammates:** role plus client and ad-account scopes. Preview the resulting permissions before sending invitations.
7. **First campaign checklist:** choose platform, goal and campaign type, build a paused draft, validate it, request approval if required, then show provider review/delivery states.

Change “Create Dedicated Workspace & Launch” to **“Create workspace”**. After signup, land in a focused Setup checklist instead of the full application nav. Show completion, blocker, owner, and next action for every step. Keep campaign templates and showcase data visually separate from provider data.

Keep Google identity sign-in optional and label it separately from Google Ads authorization. The signup email/name prefill and active subscription catalog are already wired; verify both in the signup browser flow. Add email verification, explain media spend separately from ZKAds fees, and route new customers to the focused onboarding checklist after account creation.

### P0 — Separate identity sign-in from advertising authorization

Use distinct product language throughout:

- **Sign in to ZKAds with Google** — user authentication only.
- **Connect Meta Ads** — Meta OAuth grants selected Marketing API permissions and assets.
- **Connect Google Ads** - Google OAuth with the Ads scope, Google Cloud project API-access readiness, account hierarchy, and selected Google Ads customer(s). The legacy developer-token check is obsolete.

Remove “Gmail Linkage” from Meta navigation and settings. Do not make Google identity a prerequisite for Meta access. After authorization, report the state as separate badges: `OAuth connected`, `permissions verified`, `account selected`, `assigned to client`, `last successful sync`, and `reconnect required`.

### P0 — Build one platform connection center

Create **Settings → Connections** with a card per provider, not separate setup entry points scattered across the Meta tab and legacy Meta Login area.

For Meta, provide:

- OAuth connect/reconnect/disconnect and permission explanation.
- Business Portfolio selector.
- Ad-account selector with account name, ID, currency, status, and assigned clients.
- Page and Instagram identity selectors only when required by the campaign goal.
- Team access preview and “Assign to client” action.
- Explicit checklist for app configuration versus customer OAuth authorization.

For Google, provide:

- Google OAuth Ads-scope status and Google Cloud project API-access level. The current developer-token requirement is obsolete.
- Manager-account and advertiser-account hierarchy, including `login-customer-id` context where applicable.
- Customer name, ID, currency, direct/manager access, and linked-client assignment.
- Per-user ZKAds grant plus a clear explanation that Google-side account access is still controlled by Google Ads.
- Reconnect and revoke controls.

Use connection state labels consistently. Do not use one green “Connected” indicator to mean credentials configured, authorized account discovered, account selected, or a recent API request succeeded.

### P0 — Unify campaign UX while preserving platform differences

Use a shared campaign workspace shell with platform-specific builders:

- Global filters: client, platform, account, objective/type, delivery status, owner, and date range.
- A consistent campaign table with saved views, sort, search, bulk-safe actions, and explicit account/currency context.
- A campaign detail page with Campaign → Ad set/ad group → Ad hierarchy, change history, approval state, provider delivery state, and last sync.
- Separate **Draft**, **Submitted**, **Approved**, **In Review**, **Active/Eligible**, **Delivering**, **Paused**, **Rejected**, **Error**, and **Unknown** states. Explain which system owns each state.
- Keep platform-specific fields, validation, and unsupported capabilities inside each builder. Do not imply Google and Meta share equivalent objective or targeting semantics.

For Meta, retain the six-step guided flow, but make its steps conditional on the selected objective. Add a preflight summary for account/Page/pixel/lead form/creative/placements/budget/schedule. Show supported placements and optimization options derived from Meta assets. Disable unsupported options with a short reason, not as dead-end fields. Replace the competing legacy creation entry points with one primary button. On activation, show one **Request approval** action; when pending, replace it with the approval state; after approval, offer **Activate**. Show Meta review status separately from activation requested.

For Google, replace raw geo-resource-name entry with a location autocomplete backed by Google geo target constants. Give keywords an editable row grid with match type and negative keyword support. Enforce character counts for responsive-search headlines and descriptions as users type. Present account currency, budget period, bidding strategy, network, final URL, location, political-advertising declaration, and conversion readiness in a review step. Clearly state Search is the only live publisher currently available; show other campaign types as unavailable with a reason and no misleading create CTA. Add approval and lifecycle actions before positioning Google Ads as manageable end to end.

### P0 — Make results and exports trustworthy

Upgrade the client portal from a single table into a client-safe report surface:

- Date range with compare-to-previous period.
- Platform and ad-account filters only for connected, permissioned accounts.
- Summary cards with currency and metric definitions; distinguish Meta-reported conversions from CRM-attributed outcomes.
- Campaign results with delivery/effective state, last successful sync, attribution window, and stale-data warning.
- Report views for platform, client, campaign, audience/creative where provider data supports it.
- Real `.xlsx` and PDF generation with downloadable files, consistent totals, filters, and tenant-safe filenames.
- Scheduled reports with recipients, timezone, cadence, consent, preview, delivery history, retries, and unsubscribe/disable controls.

Resolved in the current report UI: actions download generated CSV, Excel-compatible SpreadsheetML .xls, and PDF files. Label Excel as .xls or Excel-compatible until native .xlsx output is added; validate scheduled delivery separately with a configured provider.

### P1 — Reduce navigation and make role scope visible

Create one application shell and one global header. The header should contain active organization, client workspace switcher (for permitted clients), platform connection state, help, and account menu. Use a compact left nav grouped as:

- Overview
- Campaigns
- Reports
- Leads / outcomes (only where enabled)
- Automations (only where enabled)
- Clients and team (agency roles)
- Connections
- Billing
- Settings

Keep vertical journeys as a client-specific **Project overview** inside each workspace, not as additional global navigation or generic domain-gallery items. Hide inapplicable features by workspace type and role; show disabled commercial features only in plan comparison or an admin feature catalog. Move internal App Review Hub, API diagnostics, simulators, physical demo flows, and seed-data tools out of the customer navigation into a developer/admin-only area.

Show a persistent workspace chip (e.g. `Agency → Muruga HomeCare`) and platform chip (`Meta only`, `Google Ads Search`, or `Meta + Google`) in dashboard and report headers. This reduces accidental cross-client work and misleading cross-platform interpretation.

### P1 — Make access and approvals understandable

Add one Team & Access page with a permission matrix by teammate × client × platform account. Use readable capabilities: View data, Edit drafts, Request approval, Approve changes, Publish, Manage connections, Manage billing. Include inherited agency/client roles and explicit grants, with an access preview and audit trail before saving. Avoid a single vague “Manage” permission.

Add client assignment to invitations and make invite acceptance land in the correct workspace with a first-login explanation of the role and allowed clients. Client portal users should only see their assigned workspace and have a simple **Reports / Campaign activity / Documents** navigation; hide team, billing, and setup controls unless their role permits them.

### P1 — Improve form, loading, error, mobile, and accessibility behavior

- Replace inline prompt/alert/toast-only edits with labeled forms and persistent inline validation. For provider errors, map API codes to a human explanation, the field/account that needs action, and a retry path; show a support/request ID.
- Give every loading panel skeleton/phase text, timeout behavior, Retry, and a last-updated timestamp. Distinguish empty account, no campaigns, permission failure, sync failure, and stale data.
- On mobile, use a compact bottom/navigation drawer with a persistent client/platform selector. Collapse KPI cards and campaign rows into readable campaign cards with reach, spend, outcome, delivery, and one overflow menu. Keep campaign setup steps as an accessible, scrollable progress rail with a sticky primary action.
- Associate every label with its field, announce async state changes, add `aria-current`/`aria-selected` to navigation and tabs, visible keyboard focus, modal focus management, table captions, non-color-only state, and contrast/zoom checks. Avoid tiny 9–10px key instructions and status text.
- Keep form state when OAuth redirects back or a provider returns a recoverable error. Use a clear `Back to setup` destination rather than a generic login redirect.

### P2 — Commercial and enterprise polish

Split portal settings into **Plan & billing**, **Invoices**, **Usage**, **Members**, and **Connections**. Show next invoice, trial end, payment state, plan-change effective date, renewal/cancel status, tax identity, payment retry, and invoice download. Do not show “plan active” if provider confirmation is pending.

Add in-product notification preferences, severity, destination, delivery attempt history, and quiet-hours/timezone settings. A notification card should link directly to the relevant campaign, account, approval, or billing event.

Add a first-run template gallery with a preview and explicit source label. RTA, Muruga HomeCare, Sai Mangala HomeCare, ecommerce, travel, real estate, and other verticals should show project scope, example campaign structure, and outcome funnel as templates. Replace showcase reach/revenue/conversion values with an obvious “Illustrative example” badge unless sourced from live account data.

## Competitor benchmark: UX expectations to meet

Public product pages document the following patterns; this compares advertised/public workflows and does not claim a hands-on evaluation of competitor accounts.

| Product | Publicly documented customer experience | ZKAds implication |
|---|---|---|
| Meta Ads Manager | Guided objective → audience/placement → creative campaign setup; campaign/ad-set/ad structure; bulk edits/duplication; customizable tables, metrics, filters, breakdowns, and reporting. [Meta Ads Manager](https://business.facebook.com/business/learn/courses/ads-manager), [Meta Ads Manager help](https://en-gb.facebook.com/business/tools/ads-manager/help) | Keep native hierarchy and metric semantics; prioritize campaign table parity, safe bulk actions, objective-specific builders, detailed filters and reliable delivery-state reconciliation. |
| Google Ads | Advertiser and manager accounts can be linked in an account hierarchy; direct and inherited access differ, and manager context affects API authorization. [Google Ads API access model](https://developers.google.com/google-ads/api/docs/oauth/access-model), [Google manager accounts](https://support.google.com/google-ads/answer/7459399?hl=en) | Show account hierarchy and access source in the account chooser; customer-ID-only selection is insufficient for agency onboarding. |
| GoHighLevel | Agency subaccounts, automated subaccount provisioning, SaaS mode, plan changes, usage rebilling, and industry snapshots are part of its public agency experience. [HighLevel pricing](https://www.gohighlevel.com/pricing) | Add an agency-first client provisioning flow, reusable vertical templates, and a coherent self-serve subscription lifecycle; do not present a client signup form as agency provisioning. |
| Birch (formerly Revealbot) | Workspaces, activity history, automation rules, custom metrics/timeframes, integrations, and scheduled reports are presented as connected workflows. [Birch features](https://bir.ch/features), [Birch pricing](https://bir.ch/pricing) | Provide client/account workspaces, action history, rule simulations and approvals, scheduled client reporting, and direct links from alerts to the action context. |
| AdEspresso | Public plans describe multi-page bulk campaign creation, approval workflows, team seats, client view-only access, and white-label reports. [AdEspresso pricing](https://adespresso.com/pricing/) | Make the client approval/report experience visible and predictable; avoid providing separate grant tables without an intuitive role and client scope overview. |
| Smartly | Positions unified creative, media, and intelligence workflows across channels, with creative collaboration, templates, automation, reporting, and onboarding support. [Smartly platform](https://www.smartly.io/platform-overview), [Smartly documentation](https://docs.smartly.io/docs/introduction-to-smartly) | A competitive enterprise roadmap needs a shared workspace and creative/campaign/report experience, plus onboarding assistance and governance; ZKAds can start with a smaller, vertical-led implementation. |

## Recommended delivery order

1. **Release blockers:** finish account/workspace onboarding; separate sign-in from ad authorization; remove duplicate setup screens; fix Google and Meta capability labels; replace the obsolete developer-token readiness gate; fix approval actions; validate scheduled-report delivery with a configured provider.
2. **First paid-agency workflow:** global workspace/client switcher; connection center; assign provider assets to clients; clear permissions matrix; consistent campaign list and supported channel builders.
3. **Client outcomes:** reliable client-safe reporting, real file exports, report schedules and delivery history, data freshness and attribution disclosures.
4. **Parity and scale:** Meta bulk/reporting controls, Google manager-account hierarchy and Search lifecycle, Google approvals, broader channel-specific publishers, auditable changes, MFA/SSO and enterprise administration.

## Evidence locations

- Signup and plan selection: `public/signup.html`, `public/pricing.html`, `lib/saas-onboarding.js`, `lib/saas-subscriptions.js`.
- Google identity and provider OAuth: `public/login.html`, `server.js` (`/auth/google`, `/auth/google/callback`, `/api/auth/google/verify-token`).
- Meta setup and readiness: `public/admin.html`, `public/admin.js`, `server.js` (`/api/meta-ads/readiness`, `/api/meta-ads/assets`).
- Campaign UX: `public/admin.html`, `public/admin.js`, `public/ads.js`, `server.js` (`/api/meta-ads/*`, `/api/google-ads/*`).
- Client portal/reporting: `public/client-ads.html`, `public/client-ads.js`, `server.js` (`/api/client/ads/*`), `lib/ads-reporting.js`, `lib/ads-report-schedules.js`.
- Permissions and workspace switching: `public/client-ads.html`, `public/client-ads.js`, `lib/access-control.js`, `server.js` (`/api/team/*`).

## Follow-up design changes (23 December 2026)

The agency client directory and client advertising portal were reorganized for clearer client selection, reporting-first portal hierarchy, and mobile campaign cards. Super Admin received a compact section navigator. Static Super Admin sample client/order fallbacks, inferred Meta account/Page/balance values, and browser-only impersonation shortcuts were removed. These changes improve truthfulness and navigation, but Super Admin remains a long mixed platform-and-agency page, and the separate general admin shell still exposes unrelated vertical and internal tools. Full shell separation, live browser/viewport acceptance, safe audited support access, and provider acceptance remain outstanding. See `docs/zkads-product-design-gap-analysis-2026-12.md` for the current root-cause review and release backlog.
