# Meta Ads live setup

This application now checks the live Meta connection before it reports campaign readiness. Sandbox assets and saved IDs do not count as live authorization.

## Configure the Meta app

1. Create or select a Meta app with Facebook Login for Business and the Marketing API products enabled.
2. Add the application’s public domain to Meta App Domains (for the current production host, `zkads.in`; add any actual app subdomain used by customers too).
3. Configure the Facebook Login OAuth redirect URI to match the exact public host and optional application base path. For the root host this is `https://zkads.in/auth/facebook/callback`. Set `META_OAUTH_REDIRECT_URI` to pin this exact URI in deployments behind proxies or multiple hosts; leave it blank to derive it from the incoming request. Register the exact value in Meta.
4. Add the app’s privacy policy URL, terms of service URL, data deletion instructions URL, contact details, and business verification information in Meta App settings. The customer-facing privacy page describes how to request account/data deletion.
5. Request the permissions used by the app: `ads_management`, `ads_read`, `business_management`, `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `pages_manage_engagement`, `instagram_basic`, and `whatsapp_business_management` when those features are needed.
6. Complete Meta business verification and app review/advanced access for the permissions needed by people outside the app’s roles. Meta decides whether to grant these permissions.

## Configure the server

Set these values in the deployment’s secret store (never in browser code or committed files):

```dotenv
META_APP_ID=<Meta app ID>
META_APP_SECRET=<Meta app secret>
META_GRAPH_VERSION=v27.0
# Optional, but recommended in production: exact URI registered in Meta Login settings.
META_OAUTH_REDIRECT_URI=https://zkads.in/auth/facebook/callback
CREDENTIAL_ENCRYPTION_KEY=<persistent encryption key for stored OAuth tokens>
PUBLIC_APP_URL=https://zkads.in
```

Use the Graph API version supported by the app and the current deployment. Keep `CREDENTIAL_ENCRYPTION_KEY` stable across restarts and replicas so stored tokens remain decryptable. Restart/redeploy after changing server secrets.

## Connect a customer business

1. Sign in to the correct customer workspace and choose **Connect Meta**. The customer signs in at Meta and grants the requested permissions.
2. Choose **Discover assets**. Confirm the intended Business Portfolio, active ad account, and Facebook Page are present in the live results.
3. Choose an ad account and Page, then **Save selection**. Select the account’s Pixel when creating website-conversion campaigns.
4. Review the live setup readiness checklist. Campaign creation stays blocked until the token, required permissions, ad account, and Page pass live checks.
5. Create a campaign from the Ad Wizard. The app sends it to Meta paused; use the explicit activation action after reviewing the creative, audience, schedule, and spend in Ads Manager.

Instagram placements require an authorized Instagram professional account connected to the selected Facebook Page. Website conversion campaigns require a Pixel available to the selected ad account. Payment method, account spending limits, policy review, business eligibility, and ad delivery are managed by Meta and must be valid in Ads Manager.

## Verify live behavior

The Meta Ads Manager panel reads campaigns and insights from the selected account. It exposes campaign status/name edits, ad set budget and schedule edits, ad creation, creative replacement, and ad pause/activation. Every live result must come from the Marketing API; sandbox previews are labeled and are not live campaigns.

The application can automate OAuth redirects, permission checks, authorized asset discovery, readiness checks, and Marketing API operations. It cannot approve a Meta app, grant another person access to a Business Portfolio, fund an ad account, override Meta policy review, or guarantee ad delivery. Those decisions require Meta and the account owner.
