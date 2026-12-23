# Commercial SaaS subscriptions and workspace isolation

## Database rollout

Apply the idempotent schema migration before using the plan catalog or subscription controls:

```sh
npm run db:migrate
```

Use `npm run db:migrate:mysql` or `npm run db:migrate:postgres` when the database type needs to be explicit. The migration adds agency ownership and creates `saas_plans` and `saas_subscriptions`.

## Subscription administration

The Super Admin dashboard has a Plans & Subscription Operations section. It configures monthly and annual INR prices, trial days, business or agency classification, workspace/user/ad account caps, and subscription status. Assign a plan to a workspace to start a trial or an active term. Agency subscriptions can own child client workspaces using the optional parent agency field when provisioning a client.

The Platform Operations section reports database-backed organization, user, advertising-account, and subscription counts; configuration presence for Meta, Google OAuth, Google Ads, Razorpay, email and encryption credentials; recent Meta synchronization failures; campaign audit activity; and support requests. Historical/manual orders are not verified recurring payments and are no longer used as MRR. Funnel totals are not presented unless a measured source is available. Super Admins can suspend/reactivate users and workspaces and update support request status. Authenticated clients can create and view their own support requests through `/api/support/requests`.

Caps apply when creating active user logins, assigning Meta ad accounts, or provisioning agency child workspaces. Agency user and ad-account caps count resources across the parent and its child workspaces. Trial expiry and scheduled cancellation are processed by the server's minute job; inactive subscriptions are denied at authenticated API boundaries.

The billing endpoints use Razorpay Orders and Checkout when `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` are configured. Checkout verification fetches the payment from Razorpay, checks its captured state, amount, order ownership, and signature before marking the invoice paid. Payment events are verified using the webhook secret. Without credentials, development returns a clearly marked preview order and cannot mark an invoice paid.

ZKAds subscription billing is separate from a client's Meta ad account billing. ZKAds does not top up Meta ad accounts, add or remove Meta payment methods, set account spending caps, or issue tax invoices for Meta media spend. Those actions are managed in Meta Ads Manager. ZKAds only displays the account-level status and spend data returned by an authorized client-scoped Meta Graph API read; missing credentials or provider errors do not fall back to seeded balances.

Razorpay order, subscription authorization, webhook, cancellation, and renewal source paths exist. The full provider lifecycle has not been accepted end to end. Proration, refund reconciliation, tax-compliant invoices, failed-payment recovery, and provider sandbox/production evidence remain release gaps. Treat billing status as unverified until provider callbacks are reconciled to the subscription record.

## Workspace data boundary

Authenticated API requests now default to requiring a signed-in user. Non-superadmin requests are bound to the tenant ID in the signed session; conflicting query, body, or `X-Tenant-ID` values return `403`. Client workspaces do not choose their tenant using a URL parameter. Public routes are limited to explicitly public content, storefront intake, verified platform callbacks, and health/config metadata. Secret-based webhooks fail closed when their secret is missing.

The local no-token localhost authentication shortcut and production demo login shortcuts are disabled. In non-production, the seeded demo identities remain available through the normal login flow.

The platform dashboard must not claim a live third-party API check merely because credentials exist. Google Ads campaign integration remains Search-focused and live acceptance is outstanding. Scheduled email delivery code exists but provider delivery is unverified. Super Admin client impersonation is not available through a safe, time-limited, reason-coded support workflow; the former client-side shortcut has been removed. Some legacy gateway configuration controls and provider account pickers still expose seeded account IDs and need to be migrated to live authorized asset discovery. API throttling is currently process-local (300 requests per 5 minutes per IP, with 10 login attempts per 15 minutes); multi-instance production deployments need a shared rate-limit store. System runtime logs remain in-memory; campaign audits and Meta sync run results are persisted separately.
