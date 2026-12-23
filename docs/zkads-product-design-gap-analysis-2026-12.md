# ZKAds Product Design and Release Gap Analysis

**Review date:** 23 December 2026  
**Repository:** `zk-metaads-engine-v0.4.0`  
**Review type:** source and documentation review; not a production acceptance test

## Executive assessment

ZKAds has meaningful SaaS and advertising foundations, but its current customer experience presents multiple products in one interface. The agency tenant workspace, RTA/WhatsApp operations, Meta campaign manager, ecommerce features, internal tools, and platform administration share large legacy shells. This makes features hard to discover and makes demo, draft, connected, and live states easy to confuse.

The clearest product direction remains an agency workspace linked to client-specific journeys and accountable outcomes. The product should lead with clients, assigned accounts, campaigns, recorded lead outcomes, and reports. Vertical flows such as RTA enrollment and Homecare enquiry/recruitment belong inside a selected client workspace; they should not compete with campaign management in global navigation.

**Release statement:** source contains live integration paths, but provider access, permissions, production configuration, and complete workflows have not been accepted end to end. Do not present the application as a verified full Meta/Google Ads Manager replacement. Google campaign publishing remains Search-focused. Meta parity and general workflow-builder parity are partial.

## Evidence and status definitions

This assessment inspected the current web surfaces, client-side handlers, server routes, services, and the existing audit docs. Presence of a button, route, table, or form is not considered proof that an end-to-end feature works.

- **Implemented in source:** a usable code path and persistence or provider handling are present. This does not imply production acceptance.
- **Partial:** meaningful functionality exists, but a material workflow, permission, UX, durability, or acceptance gap remains.
- **Demo/fallback risk:** sample, static, simulated, or fallback values can appear in a screen.
- **Missing/unverified:** implementation evidence is absent or an external provider and authorized assets are needed to verify it.

No authorized Meta, Google Ads, Razorpay, or email provider session was available for this review. No claim below is based on a successful live provider workflow.

## Product surface audit

| Area | Current state in source | Customer or operator impact | Priority |
|---|---|---|---|
| Account registration and onboarding | Signup uses the subscription catalog and redirects into the admin shell. Nine tenant-scoped onboarding steps exist, but the UI is still a dashboard checklist with links and acknowledgement buttons. | Customers can skip among screens and encounter the full navigation before the setup path is clear. The checklist does not enforce completion or prove provider readiness. | P0 |
| Agency client workspace | Agency list/create/switch API paths and a searchable/filterable workspace directory exist. Client data is switched through a scoped session. | This is the strongest customer-facing agency foundation. It still needs explicit asset assignment, team responsibility, setup state, and client health on each workspace card. | P0 |
| Client admin portal | Separate client advertising portal provides Meta performance, campaign data, notifications, reports, security, invitations, and selected billing/support controls. Responsive campaign cards have replaced the horizontal campaign table. | Reporting and admin operations share one page. Read-only client tasks are mixed with owner-only controls, making page length and authority unclear. | P1 |
| General admin shell | `public/admin.html` includes agency clients, project scope, Meta setup, campaigns, RTA/WhatsApp, CRM, ecommerce/catalog, billing, tools, and roadmap. | A new customer sees product-specific and internal tools together. Navigation becomes hard to scan and risks exposing irrelevant actions. | P0 |
| Super Admin | `public/superadmin.html` contains subscription setup, platform operations, user and tenant controls, support, agency account operations, Meta campaign analytics, reports, legacy orders, branding, and gateway settings. Hard-coded workspace shortcuts were removed and a compact anchor navigator was added. | This still combines global SaaS operator duties, agency operation, and provider-secret configuration in a single long page. It increases task-switching and makes sensitive actions easier to misplace. | P0 |
| Super Admin analytics | Platform operations loads database-derived usage, users, tenants, integrations, errors, alerts, and security posture. Sample client/order fallbacks and inferred Meta account/page/balance values were removed. Stored legacy orders remain separate from reconciled subscriptions; MRR and funnel totals show unavailable until real sources exist. | Avoids demo data appearing as actual customer/business activity. The historical order store and billing provider still lack full reconciliation, so these are not final financial analytics. | P0 |
| Client data and account access | Agency APIs scope listing and opening clients to the signed-in agency. Team invitations and explicit Meta/Google account grants exist in source. | Role-level and route-by-route tenant acceptance is incomplete. Asset discovery, assignment, effective user permission, and campaign approval need a coherent customer-facing view. | P0 |
| Meta integration and campaigns | OAuth, asset selection, readiness, campaign hierarchy operations, Insights, and selected live actions exist. Creation is paused; approval and Meta review/delivery are separate states. Static profile and partner asset fixtures were removed, and Smeram campaign seeds no longer load as customer campaigns. | Campaign builder and legacy creation surfaces overlap. Complete objective, placement, creative, bulk, experiment, and status reconciliation parity is not established. Live app approval and customer asset acceptance are unverified. Some preview and vertical template content remains synthetic and must be shown as showcase data. | P0 |
| Google Ads | OAuth/customer discovery, sync/report paths, grants/approvals, and source-level paused Search publishing exist. | Manager-account context, customer selection, and account assignment need a customer-friendly hierarchy. Search lifecycle is incomplete; Display, Video, Shopping, and Performance Max publishing are not complete. | P0 for launch claims |
| Journeys and automation | Industry journeys, CRM outcomes, Meta lead ingestion/attribution, and a persisted pause-only Meta stop-loss rule exist in source. | Vertical canvases are not a general visual automation builder. Source presence has not been validated against production leads or Meta assets. | P1 |
| Reporting | Meta reporting and CSV/PDF/Excel-compatible file generation are present. Scheduled generation and email delivery code exist. | Native `.xlsx`, normalized Google comparisons, trustworthy attribution context, delivery acceptance, and polished delivery history are incomplete/unverified. | P1 |
| Billing | Plans, trials, limits, Razorpay subscription paths, renewal/cancellation handling, and webhook idempotency exist in source. | Tax invoices, proration, full failed-payment recovery, refund/reconciliation behavior, and provider acceptance remain incomplete/unverified. | P0 before paid launch |
| Operations and enterprise | Database error records, alerts, Meta audit/sync records, MFA paths, encrypted credentials, and tenant-aware controls exist in source. | Durable alert delivery, complete audit coverage/retention, cross-route isolation acceptance, backup restore, retention/deletion, SSO/SCIM, and comprehensive runbooks are missing or unverified. | P0 security gate / P1 enterprise |

## Root causes behind the visible problems

### 1. One shell serves unrelated user jobs

`admin.html` grew from an RTA operations dashboard and now includes SaaS agency workspaces, ads, CRM, WhatsApp, ecommerce, and internal tooling. Filtering or hiding links by role helps, but it does not solve the underlying information architecture. New users still inherit a shell designed for several products and operator roles.

**Fix direction:** give the agency product its own customer shell and route family. Keep the RTA, Homecare, ecommerce, and other vertical journeys under each client workspace. Put internal diagnostics behind a separately permissioned operator shell.

### 2. Super Admin is both platform control plane and agency console

Global user/tenant/plan/support/health operations are adjacent to client campaign management, account assignment, demo impersonation, and provider gateway secret editing. These tasks have different permission boundaries and risk levels.

**Fix direction:** split Super Admin into Platform Overview, Organizations, Users & Access, Billing, Integrations, Support, Audit & Operations. Move client campaign operations to the agency workspace. Keep emergency scoped tenant access in an audited support action with a reason, expiry, and visible banner.

### 3. Live and fallback data share presentation patterns

The Super Admin overview previously supplied fallback client lists and values (including MRR, clients, leads, messages, and orders) when API results were absent. These fallbacks were removed in this review. Remaining static gateway account options and historical order storage still need migration to provider-discovered assets and reconciled billing records.

**Fix direction:** fail closed into explicit `Unavailable`, `No data`, or `Demo data` states. Never substitute sample numbers in live business KPIs. Add source and last-updated labels to every provider-derived or estimated metric.

### 4. Setup is a checklist of destinations rather than a guided flow

Nine onboarding steps are represented, but many point into the unrestricted application. Manual acknowledgements can record that a user reviewed a template or report; they cannot prove campaign readiness or a successful provider connection.

**Fix direction:** make each stage an owned step with a saved result, blocker, back/continue navigation, and explicit optional/deferred state. Provider steps should complete only from server readiness checks.

### 5. Provider capabilities differ, but the UI still clusters them together

Meta and Google have different OAuth scopes, account hierarchies, supported objectives, lifecycle states, approval rules, and reporting semantics. A shared campaign list is useful; a shared builder or generic “connected” status is misleading.

**Fix direction:** share navigation, filters, and reporting layout, while using platform-specific builders and capability matrices. Distinguish app credentials, OAuth, permission checks, asset selection, assignment, sync freshness, platform review, and delivery state.

### 6. Legacy and current paths coexist

Older campaign builders, integration settings, account setup panels, explicitly simulated preview paths, and newer tenant-scoped services appear together. Users cannot reliably infer which surface is canonical or which path persists to a live provider.

**Fix direction:** designate one customer entry point per capability. Label remaining legacy/admin-only pages, remove duplicate customer calls-to-action, and redirect to the canonical experience after migration.

## Recommended product structure

### Agency workspace

**Global navigation:** Overview · Clients · Campaigns · Reports · Team · Connections · Billing · Settings.

**Overview:** agency-level spend and outcomes only when the data is real; client health list; connection/review blockers; recent activity; next recommended action. No RTA-only or internal tools in this shell.

**Clients directory:** search, industry/status filters, create client, and cards with client name, industry, assigned accounts, connection state, campaign state, last sync, owner, and next setup action. Opening a card enters that client context.

**Client workspace tabs:** Overview · Campaigns · Accounts · Journey & Leads · Reports · Team & Permissions · Settings. Keep the existing client overview content, but move account assignment and setup into explicit tabs with a clear client identity in the header.

### Super Admin

Use a distinct control-plane shell with a compact left navigation and a single global search. The first screen should show current operational state, not marketing-style sample KPIs:

1. **Platform overview:** active organizations/users, paid/trial/at-risk subscriptions, integration incidents, failed syncs, open support requests; every figure sourced and timestamped.
2. **Organizations:** search, status, plan, owner, created date, usage, linked agency hierarchy, and scoped actions.
3. **Users & access:** user lifecycle and access history. Require confirmation and audit reason for suspension, role change, or scoped support access.
4. **Billing:** subscriptions and provider reconciliation; customer-visible amounts separated from estimates.
5. **Integrations:** provider configuration/health. Mask secrets; separate app credentials from connected customer assets.
6. **Operations:** incidents, error groups, alert acknowledgement, sync jobs, support, and runbook links.
7. **Security:** audit retention, session/MFA posture, key rotation state, backup/restore evidence, and data requests.

The new in-page Super Admin section bar is a navigation improvement only; it does not split the current mixed responsibilities or change permissions.

## Prioritized gap backlog and acceptance gates

### P0 — customer clarity and safe launch

1. **Keep live Super Admin KPIs free of false/demo fallbacks.** This review removed seeded fallback client/order rows and hides unsupported MRR/funnel totals. Validate the empty/error state in-browser and keep historical orders separate from provider-reconciled billing.
2. **Create role-specific navigation shells.** Agency users should not see RTA, ecommerce, simulator, roadmap, or provider-secret surfaces. Super Admin should not be the agency campaign manager.
3. **Complete resumable onboarding.** Verify signup → workspace type → client → industry → optional independent connections → asset assignment → team → first paused campaign → journey/report. Refresh/back/relogin must preserve progress. No manual checkbox should claim external acceptance.
4. **Consolidate Meta connection.** One flow for OAuth, portfolio, Page/Instagram, ad account, client assignment, permissions, readiness, disconnect/reconnect, and last successful check.
5. **Accept a controlled live Meta lifecycle.** Using approved app credentials and authorized assets, verify create-paused, approval, activate, review status, delivery reconciliation, and Insights. Keep limitations visible for unsupported formats/objectives.
6. **Tenant and permission acceptance.** Exercise every sensitive client API as owner, admin, manager, client user, unrelated tenant, and revoked member. Include selected-account grants and approval separation.
7. **Billing acceptance.** Use Razorpay sandbox and configured production credentials to verify checkout, webhook reconciliation, renewal, failed payment, retry, cancellation, upgrade/downgrade, refund, and invoice/tax behavior. Until these pass, pricing and billing claims must match implemented lifecycle.
8. **Replace obsolete Google readiness UX.** Google Ads no longer requires a developer-token header; readiness now checks OAuth, customer discovery, and accepted Cloud-project access. Verify advertiser/manager account hierarchy. Keep Search as the only publishable type until its full lifecycle passes.

### P1 — commercial completeness and operations

- Native `.xlsx` output and consistent export totals/filters.
- Scheduled report execution, email provider acceptance, delivery history, and recipient failure/retry state.
- Durable integration monitors and alerts with ownership, severity, acknowledgement, retry/dead-letter visibility, and delivery channels.
- Unified team permissions view for client, platform account, and action scopes.
- CRM attribution reconciliation from ad click/campaign through lead stage and verified revenue, with source/consent/attribution window shown.
- General trigger-condition-action workflow builder; current vertical journeys and pause-only Meta automation should retain narrower labels.
- Tested backup restore, retention/deletion workflow, audit export, and incident runbooks.

### P2 — enterprise and competitive breadth

- SSO/SCIM, organization policy controls, expanded MFA enforcement, and delegated admin policy.
- Broader Meta bulk edit, experiments, creative/placement coverage, and full state reconciliation.
- Google Display/Video/Shopping/Performance Max publishers and normalized cross-platform analytics.
- Public API lifecycle, scopes/key rotation, developer docs, per-tenant quotas, webhook delivery logs/retries.
- Approval workflow templates, client branding/white-label acceptance, and richer report builder.

## UX quality requirements

- Every page has one clear heading, one primary action, and a visible client/organization context.
- Buttons that change provider state show the expected next state and use confirmation for publish, delete, billing, and access changes.
- Empty, loading, permission-denied, provider-error, stale-sync, and demo states have separate layouts and recovery actions.
- Tables collapse to cards or scroll with a clear mobile affordance; forms stack at narrow widths; touch targets remain comfortably usable.
- Forms use associated labels, inline validation, preserved input after recoverable failure, and clear success/failure feedback.
- Status badges name the system that owns the state (ZKAds approval, Meta review, Google policy, or delivery sync).
- Screen-reader names and keyboard focus are provided for icon buttons, expandable sections, filters, dialogs, and alert changes.
- Sensitive actions are both permission-checked in the API and explained in the UI; hiding a control is never the authorization boundary.

## Work completed in this review

- Added a compact, horizontally scrollable section navigator to `public/superadmin.html` for its current major areas (overview, subscriptions, platform operations, organizations, client access, campaigns, reports, alerts/activity, and branding).
- Removed seeded client and order fallback rows from the Super Admin customer list/order panel, and stopped deriving MRR or lead/message totals from unverified legacy rows. Empty and error states now remain empty or visibly unavailable.
- Removed the client-side Super Admin “impersonation” shortcuts and hard-coded workspace cards. They only changed local browser storage and did not create a signed tenant-scoped support session. The page now states that safe support access is still a gap.
- Removed hard-coded Meta account/Page defaults from organization rows, new-client setup, and the assignment dialog. Actual assignment should use connected/discovered assets; the legacy gateway selector still contains sample account IDs and remains a migration item.
- Removed the broad “grant Super Admin control” endpoint and button. Its source used named-user and tenant/account defaults and its route did not explicitly require Super Admin authorization. Remaining legacy Meta asset-assignment/discovery endpoints now require Super Admin auth, and assignment rejects missing tenant/account input.
- Removed server-side Meta profile fixtures, global-token cross-tenant fallbacks, fabricated app-review credentials, and sample Page discovery output. Permission requests start unverified; asset discovery and partner lists use each client's own connected token.
- Removed fake Meta account balances, payment methods, top-up actions, and local GST invoices. The live account panel shows unavailable until a Graph read succeeds; account payments are directed to Meta Ads Manager.
- Removed the final hard-coded Super Admin asset map, workspace-shared sample audience/contact rows, and simulated purchaser-exclusion counts. Audience actions now require live account/source inputs; the Super Admin still needs a guided asset discovery and assignment view.
- New signup no longer assigns a shared sample phone number, generated placeholder website domain, or `ACTIVE` WhatsApp connection state. Meta asset selectors are populated from that workspace's live discovery response.
- Removed seeded Smeram campaigns from the operational list, guarded the legacy Smeram API by workspace, and require campaign approval before that legacy activation path can proceed. `credentials configured` still does not mean a live account or campaign has been accepted.
- Added section anchors to the existing Super Admin content. Navigation is clearer, but this does not split mixed responsibilities or complete missing workflows.

## Evidence files to reconcile

- `docs/product-technical-audit-2026-12.md` — technical implementation and release status.
- `docs/zkads-ux-customer-journey-audit-2026-12.md` — user journey and interface findings.
- `public/admin.html`, `public/admin.js` — general admin, agency client directory, setup checklist, and campaign surfaces.
- `public/client-ads.html`, `public/client-ads.js` — client advertising portal.
- `public/superadmin.html`, `public/superadmin.js` — platform and agency operations surfaces.
- `server.js`, `lib/` services and migrations — API, tenant, provider, billing, and persistence evidence.

