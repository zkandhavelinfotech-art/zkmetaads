# ZK MetaAds Engine v1.0.0 (Enterprise GA)

An enterprise-grade, omnichannel Click-to-WhatsApp (CTWA) ad automation, student recruitment qualification, and multi-tenant SaaS marketing engine for academies and recruitment agencies.

Built with **Node.js + Express** supporting **PostgreSQL** and **MySQL**.

## Meta Ads product boundary

ZK MetaAds can create, publish, manage, and measure eligible Meta campaigns from the tenant workspace. It does not bypass Meta-controlled requirements: the business owner must grant OAuth consent and assets, configure billing, complete Meta verification/app review where required, and resolve any review or account restriction imposed by Meta. Campaign creation is synced as **paused**; delivery begins only after an explicit, confirmed activation.

---

## 🚀 Key Subsystems & Core Capabilities

| Subsystem | What it Delivers | Implementation |
|---|---|---|
| **Meta Marketing API v23.0** | Automated Click-to-WhatsApp (CTWA) campaign creation, 3-stream ad set distribution (Freshers, Experienced, Senior), and dynamic ad set auto-discovery. | `lib/meta.js`, `lib/ads.js` |
| **Server-Side Conversions API (CAPI)** | Real-time CAPI event dispatch for `Lead`, `CompleteRegistration`, and `Purchase` with SHA-256 telemetry and 1-click on/off master toggle. | `lib/capi.js` |
| **Reels & Stories Creative Optimizer** | Dynamic 9:16 vertical poster generator (1080×1920) with official Meta 250px top / 340px bottom UI safe zones and multi-placement compliance checker. | `lib/creatives.js` |
| **Meta Login & App Review Hub** | Dedicated compliance hub demonstrating business login, `pages_manage_engagement` permission granting, Page designation, and live data usage. | `public/meta-review.html` |
| **Dual WhatsApp Engine** | Dual gateway architecture with 1-click switching between native **ZKWAConnect Direct Cloud API** and **AiSensy Managed WABA** with 100% template parity. | `lib/zkwaconnect.js`, `lib/gateways.js` |
| **WABA Health & Tier Monitor** | Real-time polling of Meta WABA Phone Number Quality Rating (`GREEN`, `YELLOW`, `RED`) and 24h Messaging Tier Limits (`1K`, `10K`, `100K`, `Unlimited`). | `lib/zkwaconnect.js`, `public/admin.html` |
| **Phone Porting Conflict Resolver** | In-app Meta phone deregistration (`POST /{phone_id}/deregister`), 1-click AiSensy partner token purge, and universal SIM swap across all 21 landing pages. | `lib/gateways.js`, `server.js` |
| **Visual Drag-and-Drop Workflow Canvas** | Interactive 21-node canvas with zoom/pan controls, visual node inspector, and simulation execution mode. | `public/workflow-builder.html` |
| **Google Sheets 2-Way Sync** | Real-time bi-directional sync (<2s latency) of candidate leads, webinar registrations, and payment statuses to client Google Sheets. | `lib/gsheets.js` |
| **15-Min Voice Note Dispatcher** | Automated pre-webinar voice memos in native `.opus` WhatsApp PTT format to boost attendance past 80%. | `lib/audio.js` |
| **Multi-Tenant SaaS Metering & Billing** | Usage-based metering across Meta ad spend (4%), WhatsApp conversations, and LMS seats with automated GST invoices (`INV-2026-RTA-xxxx`). | `lib/billing.js` |
| **Zoom Server-to-Server OAuth** | Dynamic webinar meeting creator with automated 1-click personalized join links and webhook attendance tracking. | `lib/zoom.js` |
| **White-Label Agency Branding** | Custom CNAME subdomain routing (`portal.clientagency.com`), auto Let's Encrypt TLS certificate provisioning, and per-tenant logo and color theming. | `lib/tenants.js`, `public/superadmin.html` |
| **Enterprise SaaS Left Sidebar UI** | Replaced 25+ top horizontal tabs with a modern 260px Left Sidebar categorized into 7 functional product suites and 13 modular sub-views. | `public/admin.html`, `public/admin.js` |

---

## 🌐 Application Pages & Dashboards

| URL | Purpose |
|---|---|
| `/` or `/index.html` | Public landing page with stream-specific registration CTA and live webinar schedules. |
| `/client/admin` or `/admin.html` | Enterprise SaaS Admin Portal with Left Sidebar, ZKWAConnect, Meta Ads Manager, and CRM. |
| `/workflow-builder.html` | Interactive Drag-and-Drop 21-Node Visual Workflow Builder Canvas. |
| `/meta-review.html` | Official Meta Login for Business Product & App Review Hub. |
| `/roadmap.html` | Cross-Version Gap Analysis & Engineering Roadmap Matrix Hub (100% GA Delivery). |
| `/client/superadmin` or `/superadmin.html` | SaaS Super Admin: Tenant Workspaces, MRR Subscriptions, Gateways, and White-Label Branding. |
| `/client/home` | Student LMS Portal with course progress tracking and community invite links. |

---

## 🗄️ Database Setup & Migrations

```env
# Choose one: postgres | mysql
DB_CLIENT=postgres

POSTGRES_URL=postgresql://USER:PASSWORD@localhost:5432/rta_funnel
MYSQL_URL=mysql://USER:PASSWORD@localhost:3306/rta_funnel
```

```bash
# Setup database schema
npm run db:setup

# Run universal safe migrations / patches
npm run db:migrate

# Reset database (deletes data)
npm run db:reset
```

---

## 📦 NPM Scripts

| Command | What it does |
|---|---|
| `npm start` | Start production server on port 3000 (or `PORT` from `.env`) |
| `npm run dev` | Start development server with file auto-watch |
| `npm run db:setup` | Create database and tables for selected `DB_CLIENT` |
| `npm run db:migrate` | Apply safe, non-destructive schema migrations |
| `npm run aisensy:check` | Check AiSensy account template approval status |

---

## 🔐 Security & Administration

- Set `ADMIN_TOKEN` in `.env` to protect private admin APIs with `x-admin-token`.
- System User permanent tokens are supported for Meta Graph API calls to avoid expiration.
- In-memory simulation mode is active by default when live credentials are not present in `.env`.

### Production execution policy

Set `APP_ENV=production` only after configuring `JWT_SECRET`,
`CREDENTIAL_ENCRYPTION_KEY`, `META_APP_ID`, `META_APP_SECRET`, and
`META_WEBHOOK_VERIFY_TOKEN`. Production rejects unconfigured integrations and
failed Meta publishes; it never returns simulated campaign IDs as successful
live advertisements. Run `npm run db:migrate` before enabling customer traffic
to create the Meta remote-object, sync-job, and audit-event tables.
