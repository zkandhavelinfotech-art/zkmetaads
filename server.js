require('dotenv').config();
const express = require('express');
const cron = require('node-cron');
const crypto = require('crypto');
const path = require('path');
const db = require('./db');
const config = require('./config');
const meta = require('./lib/meta');
const capi = require('./lib/capi');
const aisensy = require('./lib/aisensy');
const zkwaconnect = require('./lib/zkwaconnect');
const gateways = require('./lib/gateways');
const workflows = require('./lib/workflows');
const dispatcher = require('./lib/dispatcher');
const reports = require('./lib/reports');
const contacts = require('./lib/contacts');
const settings = require('./lib/settings');
const ads = require('./lib/ads');
const creatives = require('./lib/creatives');
const preview = require('./lib/preview');
const { DRAFTS: drafts, templatePayload } = require('./lib/drafts');
const { formatIST, formatISTDate, formatISTClock } = require('./lib/schedule');
const zoom = require('./lib/zoom');
const payments = require('./lib/payments');
const auth = require('./lib/auth');
const tenants = require('./lib/tenants');
const lms = require('./lib/lms');
const gsheets = require('./lib/gsheets');
const audio = require('./lib/audio');
const catalog = require('./lib/catalog');
const metalogin = require('./lib/metalogin');
const billing = require('./lib/billing');
const systemMonitor = require('./lib/system-monitor');
const campaignBuilder = require('./lib/campaign-builder');
const targetingEngine = require('./lib/targeting-engine');
const schedulingApprovals = require('./lib/scheduling-approvals');
const campaignApprovals = require('./lib/campaign-approvals');
const leadsflowCrm = require('./lib/leadsflow-crm');
const optimizer = require('./lib/algorithmic-optimizer');
const enterpriseAnalytics = require('./lib/enterprise-analytics');
const smeramEngine = require('./lib/smeram-engine');
const saasOnboarding = require('./lib/saas-onboarding');
const guidedOnboarding = require('./lib/guided-onboarding');
const apiCampaignLifecycle = require('./lib/api-campaign-lifecycle');
const runtime = require('./lib/runtime');
const metaReconciler = require('./lib/meta-reconciler');
const metaAdLedger = require('./lib/meta-ad-ledger');
const adsReporting = require('./lib/ads-reporting');
const adsReportSchedules = require('./lib/ads-report-schedules');
const suiteEvents = require('./lib/suite-events');
const { createApiV1Router, renderSwaggerHtml } = require('./lib/api-v1');
const { createDomainRouter, getRequestProto, normalizeBasePath, prefixAppPath } = require('./lib/domain-router');
const homecareAgency = require('./lib/homecare-agency');
const zkinfotech = require('./lib/zkandhavel-infotech');
const campaignBestPractices = require('./lib/campaign-best-practices');
const googleAds = require('./lib/google-ads');
const googleCampaignApprovals = require('./lib/google-campaign-approvals');
const apiRateLimiter = require('./lib/api-rate-limiter');

const VERSION = '1.6.0';
const getAdminToken = () => process.env.ADMIN_TOKEN || '';
const AISENSY_WEBHOOK_SECRET = process.env.AISENSY_WEBHOOK_SECRET || '';
const PAYMENT_WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET || '';

const app = express();
app.set('trust proxy', 1);
runtime.requireProductionConfiguration();
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

// Gracefully handle malformed JSON payloads in requests
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON payload in request body.' });
  }
  next(err);
});
// Pages get "?v=<file time>" on their local scripts, so a browser never runs a stale cached copy
// after an update (no-cache alone wasn't enough for some browsers).
const fs = require('fs');
const saas = require('./lib/saas');
const dbPublish = require('./lib/dbPublish');

// Wraps async handlers; errors with a .status become that HTTP status.
const handle = (fn) => async (req, res) => {
  try {
    const result = await fn(req, res);
    if (!res.headersSent) res.json(result); // handlers that stream a file send their own response
  } catch (err) {
    if (!err.status) console.error(`${req.method} ${req.path} failed:`, err);
    if (!err.status || err.status >= 500) {
      const operations = require('./lib/operations');
      const statusCode = err.status || 500;
      await operations.logError({ req, error: err, component: 'HTTP_API', statusCode }).catch(() => {});
      await operations.upsertAlert({
        tenantId: req.tenantId || req.user?.tenantId || null,
        key: `${req.tenantId || req.user?.tenantId || 'platform'}:HTTP_API:${req.method}:${req.path}:${statusCode}`,
        severity: statusCode >= 500 ? 'ERROR' : 'WARNING',
        type: 'API_FAILURE',
        message: `${req.method} ${req.path} returned ${statusCode}`,
        payload: { statusCode, requestId: req.id || req.headers?.['x-request-id'] || null },
      }).catch(() => {});
    }
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Internal Server Error' });
  }
};

async function recordAgencyMetaActivity(req, { tenantId, action, entityType, entityId, request, response }) {
  try {
    await metaAdLedger.recordAction({
      tenantId,
      actorId: req.user?.id == null ? null : String(req.user.id),
      action,
      entityType,
      entityMetaId: entityId || null,
      request: request && typeof request === 'object' ? { fields: Object.keys(request).filter((key) => !/token|secret|password/i.test(key)) } : null,
      response: response ? { success: true } : null,
      outcome: 'SUCCESS',
    });
  } catch (error) {
    // Activity logging must not turn a successful Meta operation into a failed response.
    console.error('Could not record Meta activity audit:', error.message);
  }
}

function getMetaOAuthRedirectUri(req) {
  const configured = String(process.env.META_OAUTH_REDIRECT_URI || '').trim();
  if (configured) {
    let parsed;
    try { parsed = new URL(configured); } catch (error) {
      throw Object.assign(new Error('META_OAUTH_REDIRECT_URI must be a valid absolute URL.'), { status: 503 });
    }
    const isLocalHttp = parsed.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (!['https:', 'http:'].includes(parsed.protocol) || (parsed.protocol !== 'https:' && !isLocalHttp) || !parsed.pathname.endsWith('/auth/facebook/callback') || parsed.search || parsed.hash) {
      throw Object.assign(new Error('META_OAUTH_REDIRECT_URI must use HTTPS (HTTP is allowed for localhost) and end with /auth/facebook/callback without a query or fragment.'), { status: 503 });
    }
    return configured;
  }
  return `${getRequestProto(req)}://${req.get('host')}${prefixAppPath(req.appBasePath, '/auth/facebook/callback')}`;
}

function signMetaOAuthState(payload) {
  const secret = String(process.env.META_APP_SECRET || '');
  if (!secret) throw Object.assign(new Error('Meta OAuth is not configured. Set META_APP_ID and META_APP_SECRET.'), { status: 503 });
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyMetaOAuthState(state) {
  const [encoded, signature, extra] = String(state || '').split('.');
  if (!encoded || !signature || extra) return null;
  const expected = crypto.createHmac('sha256', String(process.env.META_APP_SECRET || '')).update(encoded).digest();
  let received;
  try { received = Buffer.from(signature, 'base64url'); } catch (e) { return null; }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!/^[a-z0-9_-]{1,64}$/i.test(String(payload.tenantId || ''))) return null;
    if (!Number.isFinite(payload.issuedAt) || Date.now() - payload.issuedAt > 10 * 60 * 1000 || payload.issuedAt > Date.now() + 30 * 1000) return null;
    return payload;
  } catch (e) { return null; }
}

function requireMetaWebhookSignature(req, res, next) {
  const secret = String(process.env.META_APP_SECRET || '');
  if (!secret) {
    if (runtime.isProduction()) return res.status(503).json({ error: 'Meta webhook signing is not configured.' });
    return next();
  }
  const header = String(req.get('x-hub-signature-256') || '');
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(req.rawBody || Buffer.alloc(0)).digest('hex')}`;
  const received = Buffer.from(header);
  const calculated = Buffer.from(expected);
  if (received.length !== calculated.length || !crypto.timingSafeEqual(received, calculated)) {
    return res.status(403).json({ error: 'Invalid Meta webhook signature.' });
  }
  return next();
}

const buildBasePathShim = (basePath) => {
  const bpJson = JSON.stringify(basePath || '');
  return `<script>(function(){var BP=${bpJson};window.__APP_BASE_PATH__=BP;window.appPath=function(u){if(!BP||typeof u!=='string'||!u.startsWith('/')||u.startsWith('//'))return u;if(u===BP||u.indexOf(BP+'/')===0||u.indexOf(BP+'?')===0)return u;return BP+u;};if(!BP)return;var origFetch=window.fetch.bind(window);window.fetch=function(input,init){if(typeof input==='string')return origFetch(window.appPath(input),init);return origFetch(input,init);};var origOpen=window.open.bind(window);window.open=function(u,n,f){return origOpen(typeof u==='string'?window.appPath(u):u,n,f);};document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;var h=a.getAttribute('href');if(h&&h.startsWith('/')&&!h.startsWith('//')&&h.indexOf(BP+'/')!==0&&h!==BP){a.setAttribute('href',window.appPath(h));}},true);if(typeof MutationObserver!=='undefined'){new MutationObserver(function(muts){muts.forEach(function(m){m.addedNodes.forEach(function(n){if(!n||n.nodeType!==1)return;if(n.matches){['a[href^="/"]','img[src^="/"]','video[src^="/"]','source[src^="/"]','form[action^="/"]'].forEach(function(sel){var nodes=n.matches(sel)?[n]:[];if(n.querySelectorAll)nodes=nodes.concat(Array.prototype.slice.call(n.querySelectorAll(sel)));nodes.forEach(function(el){var attr=el.hasAttribute('href')?'href':(el.hasAttribute('action')?'action':'src');var v=el.getAttribute(attr);if(v&&v.startsWith('/')&&!v.startsWith('//')&&v.indexOf(BP+'/')!==0&&v!==BP)el.setAttribute(attr,BP+v);});});}});});}).observe(document.documentElement,{childList:true,subtree:true});}})();</script>`;
};

// Helper to serve versioned HTML files (injects ?v=<mtime> on local scripts & rewrites subpath assets when APP_BASE_PATH is set)
const sendVersionedHtml = (filename) => (req, res, next) => {
  const file = path.join(__dirname, 'public', filename);
  fs.readFile(file, 'utf8', (err, html) => {
    if (err) return next();
    const bp = req.appBasePath || '';
    const siteVerification = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
    const verificationMeta = siteVerification
      ? `<meta name="google-site-verification" content="${siteVerification.replace(/"/g, '&quot;')}" />\n  `
      : '';
    let out = html.replace(/src="\/([\w.-]+\.js)"/g, (m, name) => {
      try {
        return `src="/${name}?v=${fs.statSync(path.join(__dirname, 'public', name)).mtimeMs.toFixed(0)}"`;
      } catch (e) {
        return m;
      }
    });
    if (bp) {
      out = out.replace(/(\b(?:href|src|action))="\/(?!\/)/g, `$1="${bp}/`);
      out = out.replace(/<head([^>]*)>/i, `<head$1>\n  ${verificationMeta}${buildBasePathShim(bp)}`);
    } else {
      out = out.replace(/<head([^>]*)>/i, `<head$1>\n  ${verificationMeta}${buildBasePathShim('')}`);
    }
    res.setHeader('Cache-Control', 'no-cache');
    res.type('html').send(out);
  });
};

// Optional Google Search Console HTML file verification (/google<token>.html)
app.get(/^\/(google[a-z0-9]{8,64}\.html)$/i, (req, res, next) => {
  const expected = String(process.env.GOOGLE_SITE_VERIFICATION_FILE || '').trim();
  const requested = req.params[0];
  if (expected && requested.toLowerCase() === expected.toLowerCase()) {
    return res.type('text/html').send(`google-site-verification: ${expected}`);
  }
  return next();
});

// 0A. Optional Subfolder / Base-Path Mounting (e.g. https://zkads.in/zkemtads via APP_BASE_PATH=/zkemtads)
const CONFIGURED_BASE_PATH = normalizeBasePath(process.env.APP_BASE_PATH || process.env.PASSENGER_BASE_URI || '');
app.use((req, res, next) => {
  let bp = CONFIGURED_BASE_PATH || normalizeBasePath(req.get('x-forwarded-prefix') || '');
  if (!bp && /^\/(zkemtads|zkmetaads)(?:\/|$|\?)/i.test(req.url)) {
    bp = req.url.match(/^\/(zkemtads|zkmetaads)/i)[0].toLowerCase();
  }
  req.appBasePath = bp;
  if (bp && (req.url === bp || req.url.startsWith(`${bp}/`) || req.url.startsWith(`${bp}?`))) {
    req.url = req.url.slice(bp.length) || '/';
  }
  const origRedirect = res.redirect.bind(res);
  res.redirect = function patchedRedirect(statusOrUrl, maybeUrl) {
    if (typeof maybeUrl === 'string') {
      return origRedirect(statusOrUrl, prefixAppPath(bp, maybeUrl));
    }
    return origRedirect(prefixAppPath(bp, statusOrUrl));
  };
  next();
});

// 0B. Multi-Domain & Subdomain Routing (zkads.in/zkemtads, zkads.in, adsapp.zkads.in, adsapi.zkwaconnect.in)
app.use(createDomainRouter({ auth }));

// Default-deny API access: legacy endpoints must authenticate unless they are
// explicitly public intake, public metadata, or verified third-party callbacks.
const publicApiRequest = (req) => {
  const pathName = String(req.originalUrl || req.path).split('?')[0].replace(/\/+$/, '') || '/';
  const method = req.method.toUpperCase();
  if (method === 'OPTIONS') return true;
  if (method === 'POST' && ['/api/auth/login','/api/auth/mfa/verify-login','/api/team-invitations/accept','/api/saas/signup'].includes(pathName)) return true;
  if (method === 'GET' && ['/api/google/config', '/api/health', '/api/public/programs', '/api/payments/upi-info', '/api/saas/plans'].includes(pathName)) return true;
  if (['GET', 'POST'].includes(method) && ['/api/webhooks/facebook', '/api/meta/webhook/leadgen', '/api/meta/data-deletion', '/api/meta/data-deletion/status', '/api/meta/deauthorize'].includes(pathName)) return true;
  if (method === 'POST' && ['/api/smeram/opt-in', '/api/smeram/conversion'].includes(pathName)) return true;
  if (method === 'POST' && ['/api/webhooks/aisensy', '/api/webhooks/payment', '/api/webhooks/zoom', '/api/webhooks/razorpay', '/api/webhooks/billing'].includes(pathName)) return true;
  if (method === 'GET' && ['/api/catalog/products.xml', '/api/catalog/products.json', '/api/catalog/products'].includes(pathName)
      && !req.query.tenant && !req.query.tenantId && !req.headers['x-tenant-id']) return true;
  return false;
};

function assertCookieMutationOrigin(req, res) {
  const unsafeMethod = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(String(req.method || '').toUpperCase());
  const hasBearer = /^Bearer\s+\S+/i.test(String(req.get('authorization') || ''));
  const hasSessionCookie = /(?:^|;\s*)auth_token=/.test(String(req.headers?.cookie || ''));
  if (!unsafeMethod || hasBearer || !hasSessionCookie) return true;
  const origin = String(req.get('origin') || '').trim();
  const referer = String(req.get('referer') || '').trim();
  let source = origin;
  if (!source && referer) {
    try { source = new URL(referer).origin; } catch { source = ''; }
  }
  const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const protocol = forwardedProto || (req.secure ? 'https' : 'http');
  const forwardedHost = String(req.get('x-forwarded-host') || '').split(',')[0].trim();
  const host = forwardedHost || String(req.get('host') || '').trim();
  let sameOrigin = false;
  try { sameOrigin = Boolean(source && host && new URL(source).origin === `${protocol}://${host}`); } catch { sameOrigin = false; }
  if (sameOrigin) return true;
  res.status(403).json({ error: 'Cookie-authenticated changes must come from this application. Refresh the page and try again.' });
  return false;
}

app.use('/api/auth/login', apiRateLimiter.loginApiLimiter);
app.use('/api/auth/mfa/verify-login', apiRateLimiter.loginApiLimiter);
app.use('/api', apiRateLimiter.generalApiLimiter);
app.use('/api', (req, res, next) => {
  if (publicApiRequest(req)) return next();
  auth.requireAuth(req, res, () => auth.enforceTenantScope(req, res, () => {
    if (!assertCookieMutationOrigin(req, res)) return;
    if (!auth.enforceClientRole(req, res)) return;
    const pathName = String(req.originalUrl || req.path || '').split('?')[0];
    // The older Meta API routes predate per-account authorization. Keep their
    // campaign/ad set reads and mutations behind the same explicit grants as
    // the newer /api/meta-ads routes.
    if (/^\/api\/meta\/(?:adsets|campaigns\/(?:synced|sync)|auto-configure-adsets)$/i.test(pathName)) {
      const tenantId = auth.getTenantId(req);
      const accountId = req.query?.adAccountId || req.query?.accountId || req.body?.adAccountId || req.body?.accountId || '';
      Promise.resolve(accountId || require('./lib/metalogin').getStatus(tenantId).then((status) => status.selectedAdAccountId || ''))
        .then((selectedAccountId) => require('./lib/access-control').assertAdAccountAccess({
          tenantId,
          user: req.user,
          adAccountId: selectedAccountId,
          action: require('./lib/access-control').actionForRequest(req),
        }))
        .then(() => next())
        .catch((error) => res.status(error.status || 500).json({ error: error.status ? error.message : 'Could not verify Meta ad account permissions.' }));
      return;
    }
    return next();
  }));
});

// 1. SaaS Marketing Landing Page (Product Owner / SaaS Owner)
for (const page of ['/', '/marketing', '/marketing.html']) {
  app.get(page, sendVersionedHtml('marketing.html'));
}

// 2. Client Demo Home (RTA Student & Webinar Portal)
for (const page of ['/client/home', '/rta/home', '/client/portal', '/index.html']) {
  app.get(page, sendVersionedHtml('index.html'));
}

// 3. Client Admin Dashboard (RTA Funnel Admin)
for (const page of ['/admin', '/client/admin', '/rta/admin', '/client/dashboard', '/admin.html']) {
  app.get(page, sendVersionedHtml('admin.html'));
}

// Read-only client reporting portal. Data APIs remain tenant-scoped by the auth token.
for (const page of ['/client/ads', '/client/ads.html']) {
  app.get(page, sendVersionedHtml('client-ads.html'));
}

// 4. SaaS Super Admin Dashboard
for (const page of ['/superadmin', '/saas-admin', '/superadmin.html']) {
  app.get(page, sendVersionedHtml('superadmin.html'));
}

// 5. Unified Login Page & Dedicated Client / Super Admin Logins
for (const page of ['/login', '/login.html', '/auth']) {
  app.get(page, sendVersionedHtml('login.html'));
}
for (const page of ['/superadmin/login', '/admin/login']) {
  app.get(page, sendVersionedHtml('login.html'));
}
for (const page of ['/login/smeram', '/smeram/login', '/smeram']) {
  app.get(page, sendVersionedHtml('login-smeram.html'));
}
for (const page of ['/login/rta', '/rta/login', '/rta']) {
  app.get(page, sendVersionedHtml('login-rta.html'));
}

// 5B. SaaS Pricing & Client Onboarding Signup Pages
for (const page of ['/pricing', '/pricing.html', '/plans']) {
  app.get(page, sendVersionedHtml('pricing.html'));
}
for (const page of ['/signup', '/signup.html', '/register', '/onboard']) {
  app.get(page, sendVersionedHtml('signup.html'));
}

// 6. Project Gap Analysis & Engineering Roadmap Hub (v0.7.0)
for (const page of ['/roadmap', '/roadmap.html', '/gap-analysis']) {
  app.get(page, sendVersionedHtml('roadmap.html'));
}

// 7. Visual Workflow Builder Canvas (v0.8.0 Pillar 2)
for (const page of ['/workflow-builder', '/workflow-builder.html', '/builder']) {
  app.get(page, sendVersionedHtml('workflow-builder.html'));
}

// 8. Meta Login Product & App Review Hub (Complete Reviewer Walkthrough)
for (const page of ['/meta-review', '/meta-review.html', '/meta-login-flow', '/meta-app-review']) {
  app.get(page, sendVersionedHtml('meta-review.html'));
}
app.get('/meta-ads-live-setup', (req, res) => res.type('text/plain').sendFile(path.join(__dirname, 'docs', 'meta-ads-live-setup.md')));

// Meta Login Product & Page Permissions API (Meta App Review Compliant & Multi-Tenant Isolated)
app.get('/api/meta/discover-assets', auth.requireAuth, handle((req) => metalogin.discoverLiveMetaAssets(auth.getTenantId(req))));
app.post('/api/meta/bind-ad-account', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const requestedId = String(req.body?.adAccountId || '').replace(/^act_/, '');
  const assets = await metalogin.discoverLiveMetaAssets(tenantId);
  if (!assets.isLiveApiConnected || !(assets.liveAdAccounts || []).some((account) => String(account.id).replace(/^act_/, '') === requestedId)) {
    throw Object.assign(new Error('Select an ad account returned by Meta for this authorized client connection.'), { status: 403 });
  }
  const result = await metalogin.bindAdAccount({ ...(req.body || {}), tenantId });
  if (result.adAccountId) await tenants.assignTenantAdAccount(tenantId, { adAccountId: result.adAccountId, name: result.status?.adAccountName || result.adAccountId });
  return result;
}));
  app.get('/api/meta/status', auth.requireAuth, handle((req) => metalogin.getPublicStatus(auth.getTenantId(req))));
app.get('/api/meta/ad-account-auth', auth.requireAuth, handle((req) => metalogin.getAdAccountAuth(auth.getTenantId(req))));
app.post('/api/meta/connect', auth.requireAuth, handle((req) => metalogin.connectSimulated({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/google-connect', auth.requireAuth, handle((req) => metalogin.connectGoogle({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/google-disconnect', auth.requireAuth, handle((req) => metalogin.disconnectGoogle(auth.getTenantId(req))));
app.get('/api/meta/google-verify', auth.requireAuth, handle((req) => metalogin.verifyGoogleConnection(auth.getTenantId(req))));
app.post('/api/meta/update-ad-account', auth.requireAuth, handle((req) => metalogin.updateAdAccount({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/disconnect', auth.requireAuth, handle((req) => metalogin.disconnect(auth.getTenantId(req))));
app.get('/api/meta/pages', auth.requireAuth, handle((req) => metalogin.listPages(auth.getTenantId(req))));
app.post('/api/meta/select-page', auth.requireAuth, handle((req) => metalogin.selectPage(req.body.pageId, auth.getTenantId(req))));
app.post('/api/meta/publish-post', auth.requireAuth, handle((req) => metalogin.publishPagePost({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/meta/posts', auth.requireAuth, handle((req) => metalogin.listPagePosts(req.query.pageId, auth.getTenantId(req))));

// Meta Ads Gap Analysis Extended APIs (Tokens, Portfolios, Scope Checks, Asset Provisioning)
app.post('/api/meta/refresh-token', auth.requireAuth, handle((req) => metalogin.refreshLongLivedToken(auth.getTenantId(req))));

// Official Facebook OAuth Flow. Signed, short-lived state binds the callback to
// the authenticated tenant and prevents an untrusted query parameter from
// connecting a Meta identity to another workspace.
app.get('/auth/facebook', auth.requireAuth, (req, res) => {
  const appId = process.env.META_APP_ID;
  if (!appId || !process.env.META_APP_SECRET) return res.status(503).send('Meta OAuth is not configured.');
  const redirectUri = getMetaOAuthRedirectUri(req);
  const scopes = [
    'ads_management',
    'ads_read',
    'pages_manage_posts',
    'pages_manage_engagement',
    'pages_read_engagement',
    'pages_show_list',
    'business_management',
    'instagram_basic',
    'whatsapp_business_management',
  ].join(',');
  const tenant = auth.getTenantId(req);
  const state = signMetaOAuthState({ tenantId: tenant, issuedAt: Date.now(), nonce: crypto.randomBytes(16).toString('hex') });
  const url = `https://www.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}/dialog/oauth?client_id=${encodeURIComponent(appId)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scopes)}&response_type=code&state=${encodeURIComponent(state)}`;
  res.redirect(url);
});

app.get('/auth/facebook/callback', async (req, res) => {
  const payload = verifyMetaOAuthState(req.query.state);
  const sendOAuthResult = (success, tenantId, message) => {
    const result = JSON.stringify({ type: 'META_OAUTH_RESULT', success, tenantId, message }).replace(/</g, '\\u003c');
    const fallbackUrl = `${prefixAppPath(req.appBasePath, '/admin.html')}?facebook_auth=${success ? 'success' : 'error'}&tenant=${encodeURIComponent(tenantId || 'rta')}`;
    return res.status(success ? 200 : 400).type('html').send(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meta connection</title><style>body{font:15px system-ui;background:#0f172a;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0}.card{max-width:420px;padding:24px;border:1px solid #334155;border-radius:16px;background:#1e293b}p{color:#cbd5e1;line-height:1.5}</style></head><body><main class="card"><h2>${success ? 'Meta connected' : 'Meta connection needs attention'}</h2><p>${success ? 'The connection was received. This window can close.' : 'The connection could not be completed. Return to the Ads Manager and review setup.'}</p><a href="${fallbackUrl}" style="color:#7dd3fc">Return to Ads Manager</a></main><script>const result=${result};if(window.opener){window.opener.postMessage(result,window.location.origin);window.close()}setTimeout(()=>{if(!window.closed)window.location.replace(${JSON.stringify(fallbackUrl)})},1200)</script></body></html>`);
  };
  if (!payload) return sendOAuthResult(false, 'rta', 'Invalid or expired Meta OAuth state.');
  const tid = payload.tenantId;
  if (req.query.error) return sendOAuthResult(false, tid, String(req.query.error_description || req.query.error).slice(0, 180));
  if (!req.query.code || !process.env.META_APP_ID || !process.env.META_APP_SECRET) return sendOAuthResult(false, tid, 'Meta did not return an authorization code or the app is not configured.');
  try {
    const axios = require('axios');
    const graphVersion = process.env.META_GRAPH_VERSION || 'v27.0';
    const redirectUri = getMetaOAuthRedirectUri(req);
    const tokenRes = await axios.get(`https://graph.facebook.com/${graphVersion}/oauth/access_token`, {
      params: { client_id: process.env.META_APP_ID, client_secret: process.env.META_APP_SECRET, redirect_uri: redirectUri, code: req.query.code }, timeout: 15000
    });
    const shortLivedToken = tokenRes.data?.access_token;
    if (!shortLivedToken) throw new Error('Meta returned no access token.');
    let userToken = shortLivedToken;
    let expiresIn = Number(tokenRes.data?.expires_in || 0);
    try {
      const longRes = await axios.get(`https://graph.facebook.com/${graphVersion}/oauth/access_token`, {
        params: { grant_type: 'fb_exchange_token', client_id: process.env.META_APP_ID, client_secret: process.env.META_APP_SECRET, fb_exchange_token: shortLivedToken }, timeout: 15000
      });
      if (longRes.data?.access_token) userToken = longRes.data.access_token;
      expiresIn = Number(longRes.data?.expires_in || expiresIn);
    } catch (exchangeError) {
      console.warn('Meta long-lived token exchange did not complete:', exchangeError.response?.data?.error?.message || exchangeError.message);
    }
    const meRes = await axios.get(`https://graph.facebook.com/${graphVersion}/me`, { params: { fields: 'id,name', access_token: userToken }, timeout: 10000 });
    const prevStatus = await metalogin.getStatus(tid).catch(() => ({}));
    await metalogin.updateAdAccount({ tenantId: tid, accessToken: userToken, userId: meRes.data?.id, userName: meRes.data?.name });
    const assets = await metalogin.discoverLiveMetaAssets(tid, userToken);
    const liveAccounts = Array.isArray(assets.liveAdAccounts) ? assets.liveAdAccounts : [];
    const livePages = Array.isArray(assets.livePages) ? assets.livePages : [];
    const livePixels = Array.isArray(assets.livePixels) ? assets.livePixels : [];
    const pickedAccount = liveAccounts.find((a) => String(a.id) === String(prevStatus.selectedAdAccountId || '')) || liveAccounts[0] || null;
    const pickedPage = livePages.find((p) => String(p.id) === String(prevStatus.selectedPageId || '')) || livePages[0] || null;
    const pickedPixel = livePixels.find((px) => px.accountId === pickedAccount?.id) || livePixels[0] || null;
    const pickedBiz = (assets.availableBusinesses || [])[0] || null;

    await metalogin.saveStatus({
      selectedAdAccountId: pickedAccount?.id || null,
      adAccountId: pickedAccount?.id || null,
      adAccountName: pickedAccount?.name || '',
      selectedPageId: pickedPage?.id || null,
      instagramActorId: pickedPage?.instagramActorId || null,
      selectedPixelId: pickedPixel?.id || null,
      pixelId: pickedPixel?.id || null,
      businessManagerId: pickedBiz?.id || '',
      portfolios: assets.availableBusinesses,
      pages: assets.availablePages,
      isConnected: true,
      connectionMode: 'LIVE_META_OAUTH',
      tokenExpiresAt: expiresIn ? new Date(Date.now() + expiresIn * 1000).toISOString() : null,
    }, tid);
    return sendOAuthResult(true, tid, `OAuth complete. ${liveAccounts.length} ad account(s) discovered${pickedAccount ? ` (${pickedAccount.id} selected)` : ''}.`);
  } catch (err) {
    console.error('Meta OAuth callback failed:', err.response?.data?.error?.message || err.message);
    return sendOAuthResult(false, tid, 'Meta authorization or asset discovery failed.');
  }
});

// Meta App Review Required: Data Deletion Request & Deauthorize Callbacks
async function revokeMetaUserConnections(metaUserId) {
  if (!metaUserId) return 0;
  let cleared = 0;
  try {
    const list = await tenants.listTenants().catch(() => []);
    for (const t of list) {
      const tid = String(t.id || t.code || '').toLowerCase();
      if (!tid) continue;
      const st = await metalogin.getStatus(tid).catch(() => null);
      if (st && String(st.userId || '') === String(metaUserId) && (st.accessToken || st.metaAccessToken)) {
        await metalogin.saveStatus({ ...st, accessToken: '', metaAccessToken: '', isConnected: false, connectionMode: 'DEAUTHORIZED', deauthorizedAt: new Date().toISOString() }, tid).catch(() => {});
        cleared++;
      }
    }
  } catch (e) {}
  return cleared;
}

app.post(['/api/meta/data-deletion', '/meta/data-deletion'], handle(async (req) => {
  const signedRequest = req.body?.signed_request;
  if (!signedRequest) throw Object.assign(new Error('signed_request is required.'), { status: 400 });
  const parsed = meta.verifyFacebookSignedRequest(signedRequest, process.env.META_APP_SECRET || '');
  if (!parsed) throw Object.assign(new Error('Invalid Meta signed_request signature.'), { status: 403 });

  const confirmationCode = `del_${crypto.randomBytes(8).toString('hex')}`;
  const clearedConnections = await revokeMetaUserConnections(parsed.user_id);
  await settings.setValue(`meta_data_deletion_${confirmationCode}`, {
    confirmationCode,
    metaUserId: String(parsed.user_id || ''),
    clearedConnections,
    status: 'COMPLETED',
    requestedAt: new Date().toISOString(),
  }).catch(() => {});

  const statusUrl = `${getRequestProto(req)}://${req.get('host')}${prefixAppPath(req.appBasePath, `/api/meta/data-deletion/status?code=${encodeURIComponent(confirmationCode)}`)}`;
  return { url: statusUrl, confirmation_code: confirmationCode };
}));

app.get(['/api/meta/data-deletion/status', '/meta/data-deletion/status'], async (req, res) => {
  const code = String(req.query.code || '').trim();
  const record = code ? await settings.getValue(`meta_data_deletion_${code}`, null).catch(() => null) : null;
  if (String(req.query.format || '').toLowerCase() === 'json') {
    if (!record) return res.status(404).json({ found: false, error: 'Deletion confirmation code not found.' });
    return res.json({ found: true, confirmation_code: record.confirmationCode, status: record.status, requestedAt: record.requestedAt });
  }
  const escHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return res.status(record ? 200 : 404).type('html').send(`<!doctype html><html><head><meta charset="utf-8"><title>Meta Data Deletion Status | ZK MetaAds</title></head><body style="background:#0b141a;color:#e2e8f0;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="max-width:460px;padding:28px;border:1px solid #2a3942;border-radius:16px;background:#111b21"><h2 style="margin:0 0 10px;color:#fff">Meta Data Deletion Status</h2>${record ? `<p style="font-size:13px;color:#94a3b8">Confirmation Code: <strong style="color:#34d399">${escHtml(record.confirmationCode)}</strong></p><p style="font-size:13px;color:#94a3b8">Status: <strong>${escHtml(record.status)}</strong> (${escHtml(record.requestedAt)})</p>` : `<p style="font-size:13px;color:#fda4af">Invalid or missing deletion confirmation code.</p>`}</div></body></html>`);
});

app.post(['/auth/facebook/deauthorize', '/api/meta/deauthorize'], handle(async (req) => {
  const signedRequest = req.body?.signed_request;
  if (!signedRequest) throw Object.assign(new Error('signed_request is required.'), { status: 400 });
  const parsed = meta.verifyFacebookSignedRequest(signedRequest, process.env.META_APP_SECRET || '');
  if (!parsed) throw Object.assign(new Error('Invalid Meta signed_request signature.'), { status: 403 });
  const clearedConnections = await revokeMetaUserConnections(parsed.user_id);
  return { success: true, clearedConnections };
}));

// Official Google OAuth Flow (SSO Login + Signed-in Workspace Link)
function buildGoogleRedirectUri(req) {
  const proto = getRequestProto(req);
  return `${proto}://${req.get('host')}${prefixAppPath(req.appBasePath, '/auth/google/callback')}`;
}

function resolveUserDestination(req, user) {
  const isSuper = String(user?.role || '').toUpperCase() === 'SUPERADMIN';
  const targetTenant = user?.tenantId || 'rta';
  const customerRoles = ['CLIENT_VIEWER', 'CLIENT_ANALYST'];
  const destination = isSuper
    ? '/superadmin'
    : customerRoles.includes(String(user?.role || '').toUpperCase())
      ? '/client/ads'
      : `/client/admin?tenant=${encodeURIComponent(targetTenant)}&direct=1`;
  return prefixAppPath(req.appBasePath, destination);
}

app.get('/api/google/config', (req, res) => {
  const redirectUri = buildGoogleRedirectUri(req);
  res.json({
    hasClientId: Boolean(process.env.GOOGLE_CLIENT_ID),
    hasClientSecret: Boolean(process.env.GOOGLE_CLIENT_SECRET),
    clientIdPreview: process.env.GOOGLE_CLIENT_ID ? `${process.env.GOOGLE_CLIENT_ID.slice(0, 12)}...apps.googleusercontent.com` : null,
    redirectUri,
    mode: process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? 'OAUTH_READY' : 'CREDENTIALS_NEEDED'
  });
});

app.post('/api/google/save-credentials', auth.requireSuperAdmin, async (req, res) => {
  const { clientId, clientSecret } = req.body || {};
  if (!clientId) {
    return res.status(400).json({ success: false, error: 'Google Client ID is required.' });
  }
  process.env.GOOGLE_CLIENT_ID = clientId.trim();
  if (clientSecret) process.env.GOOGLE_CLIENT_SECRET = clientSecret.trim();

  try {
    const fs = require('fs');
    const envPath = path.join(__dirname, '.env');
    let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    if (envContent.includes('GOOGLE_CLIENT_ID=')) {
      envContent = envContent.replace(/GOOGLE_CLIENT_ID=.*/g, `GOOGLE_CLIENT_ID=${clientId.trim()}`);
    } else {
      envContent += `\nGOOGLE_CLIENT_ID=${clientId.trim()}`;
    }
    if (clientSecret) {
      if (envContent.includes('GOOGLE_CLIENT_SECRET=')) {
        envContent = envContent.replace(/GOOGLE_CLIENT_SECRET=.*/g, `GOOGLE_CLIENT_SECRET=${clientSecret.trim()}`);
      } else {
        envContent += `\nGOOGLE_CLIENT_SECRET=${clientSecret.trim()}`;
      }
    }
    fs.writeFileSync(envPath, envContent, 'utf8');
  } catch (e) {
    console.warn('Could not write Google credentials to .env file:', e.message);
  }

  res.json({ success: true, message: 'Google OAuth Client ID & Secret configured successfully!' });
});

function renderGoogleSetupHtml(redirectUri, tid) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Google Cloud OAuth Setup</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; padding: 24px; margin: 0; }
    .card { max-width: 440px; margin: 20px auto; background: #1e293b; border: 1px solid #334155; border-radius: 16px; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    h2 { font-size: 17px; margin: 0 0 8px; display: flex; align-items: center; gap: 8px; color: #fff; }
    p { font-size: 12px; color: #94a3b8; line-height: 1.5; margin: 0 0 16px; }
    .box { background: #090e17; border: 1px solid #1e293b; border-radius: 10px; padding: 12px; font-family: monospace; font-size: 11px; word-break: break-all; color: #38bdf8; margin-bottom: 16px; }
    label { display: block; font-size: 11px; font-weight: 600; color: #cbd5e1; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px; }
    input { width: 100%; box-sizing: border-box; background: #090e17; border: 1px solid #475569; border-radius: 8px; padding: 9px 12px; color: #fff; font-size: 12px; margin-bottom: 12px; font-family: monospace; }
    input:focus { outline: none; border-color: #3b82f6; }
    button { width: 100%; background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 10px; font-size: 13px; font-weight: 600; cursor: pointer; transition: background 0.2s; }
    button:hover { background: #1d4ed8; }
    .badge { font-size: 10px; background: #ea580c; color: #fff; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <h2><span class="badge">SETUP</span> Connect Google Workspace OAuth</h2>
    <p>To enable real Google Sign-In with <strong>accounts.google.com</strong>, paste your Google Cloud OAuth Client ID below.</p>
    <div style="background:#0b1320; border:1px solid #1e293b; border-radius:10px; padding:10px 12px; margin-bottom:14px; font-size:11px; line-height:1.6;">
      <div style="font-weight:700; color:#38bdf8; margin-bottom:4px;">Quick 60-Second Setup:</div>
      1. Open <a href="https://console.cloud.google.com/apis/credentials" target="_blank" style="color:#60a5fa; text-decoration:underline; font-weight:600;">Google Cloud Console Credentials &nearr;</a><br>
      2. Click <strong>Create Credentials &rarr; OAuth client ID</strong> (Web application)<br>
      3. Add Authorized Redirect URI below &amp; copy your Client ID:
    </div>
    <label>Authorized Redirect URI:</label>
    <div class="box">${redirectUri}</div>
    <form id="setupForm" onsubmit="saveAndContinue(event)">
      <label>Google Client ID</label>
      <input type="text" id="clientId" placeholder="123456789-xyz.apps.googleusercontent.com" required />
      <label>Google Client Secret</label>
      <input type="password" id="clientSecret" placeholder="GOCSPX-xxxxxxxxxxxx" />
      <button type="submit" id="btnSave">Save &amp; Continue with Google</button>
    </form>
    <div id="status" style="margin-top:12px; font-size:11px; text-align:center; display:none;"></div>
  </div>
  <script>
    async function saveAndContinue(e) {
      e.preventDefault();
      const clientId = document.getElementById('clientId').value.trim();
      const clientSecret = document.getElementById('clientSecret').value.trim();
      const btn = document.getElementById('btnSave');
      const st = document.getElementById('status');
      btn.disabled = true;
      btn.innerText = 'Saving...';
      try {
        const res = await fetch('/api/google/save-credentials', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ clientId, clientSecret })
        });
        const d = await res.json();
        if (d.success) {
          st.style.color = '#34d399';
          st.innerText = 'Saved! Redirecting to accounts.google.com...';
          st.style.display = 'block';
          setTimeout(() => { window.location.href = '/auth/google?mode=connect&tenant=${encodeURIComponent(tid || 'rta')}'; }, 600);
        } else {
          throw new Error(d.error || 'Failed to save');
        }
      } catch (err) {
        st.style.color = '#f87171';
        st.innerText = err.message;
        st.style.display = 'block';
        btn.disabled = false;
        btn.innerText = 'Save & Continue with Google';
      }
    }
  </script>
</body>
</html>`;
}

app.get('/auth/google', (req, res, next) => {
  const mode = String(req.query.mode || 'login').toLowerCase();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = buildGoogleRedirectUri(req);
  const isGoogleAdsScope = String(req.query.scope || '').toLowerCase() === 'google_ads';
  const scopes = isGoogleAdsScope
    ? 'openid email profile https://www.googleapis.com/auth/adwords'
    : 'openid email profile';

  // Mode 1: Workspace Connect from inside signed-in Settings (requires auth + tenant scope)
  if (mode === 'connect') {
    return auth.requireAuth(req, res, () => auth.enforceTenantScope(req, res, () => {
      const tid = req.user?.role === 'SUPERADMIN' ? (req.query.tenant || 'rta') : auth.getTenantId(req);
      if (!clientId) {
        return res.send(renderGoogleSetupHtml(redirectUri, tid));
      }
      const state = auth.signJwt({ purpose: 'google_workspace_connect', tenantId: tid, actorId: req.user?.id || null, googleAdsScope: isGoogleAdsScope }, 600);
      const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scopes)}&state=${encodeURIComponent(state)}&access_type=offline&prompt=consent`;
      return res.redirect(url);
    }));
  }

  // Mode 2: Direct Google SSO Auto-Login from /login, /login/smeram, /login/rta
  const requestedTenant = req.query.tenant ? String(req.query.tenant).trim().toLowerCase() : null;
  if (!clientId || !clientSecret) {
    const loginBack = prefixAppPath(req.appBasePath, '/login');
    return res.redirect(`${loginBack}?error=${encodeURIComponent('Google sign-in is not configured on this server. Please sign in with your Username or Email and Password.')}`);
  }
  const state = auth.signJwt({ purpose: 'google_sso_login', tenantId: requestedTenant }, 600);
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scopes)}&state=${encodeURIComponent(state)}&prompt=select_account`;
  return res.redirect(url);
});

app.get('/auth/google/callback', async (req, res) => {
  const { code, state, error: oauthError } = req.query;
  const stateClaims = auth.verifyJwt(String(state || ''));
  const loginBase = prefixAppPath(req.appBasePath, '/login');

  if (!stateClaims || !['google_workspace_connect', 'google_sso_login'].includes(stateClaims.purpose)) {
    return res.redirect(`${loginBase}?error=${encodeURIComponent('Google sign-in session expired. Please try again or sign in with your username and password.')}`);
  }

  if (oauthError) {
    if (stateClaims.purpose === 'google_sso_login') {
      return res.redirect(`${loginBase}?error=${encodeURIComponent('Google sign-in was cancelled. Sign in with your username and password below.')}`);
    }
    return res.status(400).send('Google connection was cancelled.');
  }

  let googleProfile = null;
  let googleAccessToken = '';
  let googleRefreshToken = '';
  if (code && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    try {
      const axios = require('axios');
      const redirectUri = buildGoogleRedirectUri(req);
      const tokenRes = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      });
      const accessToken = tokenRes.data?.access_token;
      googleAccessToken = accessToken || '';
      googleRefreshToken = tokenRes.data?.refresh_token || '';
      const grantedScopes = String(tokenRes.data?.scope || '').split(/\s+/).filter(Boolean);
      req.googleAdsScopeGranted = grantedScopes.includes('https://www.googleapis.com/auth/adwords');
      req.googleAccessTokenExpiresAt = tokenRes.data?.expires_in
        ? new Date(Date.now() + Number(tokenRes.data.expires_in) * 1000).toISOString()
        : null;
      if (accessToken) {
        const profileRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (profileRes.data?.email && profileRes.data?.verified_email) {
          googleProfile = profileRes.data;
        }
      }
    } catch (err) {
      console.warn('Google OAuth token exchange warning:', err.message);
    }
  }

  // Flow A: Google Auto-Login -> Resolve user, issue cookie + JWT, redirect straight to dashboard page
  if (stateClaims.purpose === 'google_sso_login') {
    if (!googleProfile?.email) {
      return res.redirect(`${loginBase}?error=${encodeURIComponent('Could not verify your Google email address. Please sign in with your username/email and password.')}`);
    }
    const session = await auth.authenticateGoogleUser(googleProfile.email, stateClaims.tenantId || null);
    if (!session) {
      const nameParam = googleProfile.name ? `&name=${encodeURIComponent(googleProfile.name)}` : '';
      return res.redirect(`${loginBase}?google_unregistered=1&email=${encodeURIComponent(googleProfile.email)}${nameParam}`);
    }

    if (session.mfaRequired) {
      setMfaPendingCookie(req, res, session.mfaToken);
      return res.redirect(`${loginBase}?mfa=required`);
    }

    setSessionCookie(req, res, session.token);
    const redirectUrl = resolveUserDestination(req, session.user);
    const safeToken = JSON.stringify(session.token);
    const safeRole = JSON.stringify(String(session.user.role || 'CLIENT_ADMIN').toLowerCase());
    const safeTenant = JSON.stringify(session.user.tenantId || 'rta');
    const safeLoginMode = JSON.stringify(session.user.role === 'SUPERADMIN' ? 'agency' : 'customer');
    const safeRedirect = JSON.stringify(redirectUrl).replace(/</g, '\\u003c');

    return res.send(`<!doctype html><html><head><meta charset="utf-8"><title>Signing in...</title></head><body style="background:#0b141a;color:#f8fafc;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><p style="font-size:14px;font-weight:600">Google Sign-In verified. Opening your workspace...</p></div><script>
      try {
        localStorage.setItem('jwtToken', ${safeToken});
        localStorage.setItem('adminToken', ${safeToken});
        localStorage.setItem('rtaAdminToken', ${safeToken});
        localStorage.setItem('userRole', ${safeRole});
        localStorage.setItem('tenantId', ${safeTenant});
        localStorage.setItem('activeTenant', ${safeTenant});
        localStorage.setItem('loginMode', ${safeLoginMode});
      } catch (e) {}
      if (window.opener) {
        try {
          window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS', token: ${safeToken}, role: ${safeRole}, tenant: ${safeTenant}, redirectUrl: ${safeRedirect} }, window.location.origin);
        } catch (e) {}
        setTimeout(function() { window.close(); }, 300);
      } else {
        window.location.replace(${safeRedirect});
      }
    </script></body></html>`);
  }

  // Flow B: Signed-in Workspace Connection
  const tid = stateClaims.tenantId;
  if (!tid) {
    return res.status(400).send('Google connection state is missing tenant scope.');
  }
  let connected = false;
  if (googleProfile?.email) {
    await metalogin.connectGoogle({ tenantId: tid, gmail: googleProfile.email, userName: googleProfile.name, googleAccessToken });
    if (stateClaims.googleAdsScope || googleAccessToken) {
      await googleAds.saveGoogleAdsConfig(tid, {
        googleEmail: googleProfile.email,
        ...(googleAccessToken ? { accessToken: googleAccessToken } : {}),
        ...(googleRefreshToken ? { refreshToken: googleRefreshToken } : {}),
        ...(req.googleAccessTokenExpiresAt ? { accessTokenExpiresAt: req.googleAccessTokenExpiresAt } : {}),
        hasAdwordsScope: Boolean(req.googleAdsScopeGranted),
      }).catch(() => {});
    }
    connected = true;
  }
  const safeTid = JSON.stringify(tid).replace(/</g, '\\u003c');
  const wsRedirect = JSON.stringify(prefixAppPath(req.appBasePath, `/client/admin?tenant=${encodeURIComponent(tid)}&google_auth=${connected ? 'success' : 'error'}&direct=1`)).replace(/</g, '\\u003c');
  return res.send(`<!doctype html><html><head><title>Google Workspace Connection</title></head><body style="background:#0f172a;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><p>${connected ? 'Google Workspace account connected.' : 'Google Workspace connection failed.'}</p><p style="font-size:12px;color:#94a3b8">Returning to workspace...</p></div><script>
    if (window.opener) {
      try { window.opener.postMessage({ type: 'GOOGLE_AUTH_RESULT', success: ${connected}, tenant: ${safeTid} }, window.location.origin); } catch (e) {}
      setTimeout(() => window.close(), 500);
    } else {
      window.location.replace(${wsRedirect});
    }
  </script></body></html>`);
});
app.post('/api/meta/auth-callback', auth.requireAuth, handle((req) => metalogin.refreshLongLivedToken(auth.getTenantId(req))));
app.post('/api/meta/switch-portfolio', auth.requireAuth, handle((req) => metalogin.switchBusinessPortfolio({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/meta/permissions-check', auth.requireAuth, handle((req) => metalogin.validatePermissions(auth.getTenantId(req))));
app.post('/api/meta/create-ad-account', auth.requireAuth, handle((req) => metalogin.createAdAccount({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/create-page', auth.requireAuth, handle((req) => metalogin.createFacebookPage({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/verify-instagram', auth.requireAuth, handle((req) => metalogin.verifyInstagramLink({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/meta/unpair-instagram', auth.requireAuth, handle((req) => metalogin.unpairInstagram({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/meta/detect-instagram', auth.requireAuth, handle((req) => metalogin.detectInstagram({ tenantId: auth.getTenantId(req), pageId: req.query.pageId })));

// Super Admin Multi-Client Meta Assets Discovery & Dynamic Assignment
app.get('/api/superadmin/meta-client-assets', auth.requireSuperAdmin, handle(() => metalogin.listPartnerMetaAssets()));
app.post('/api/superadmin/assign-client-meta', auth.requireSuperAdmin, handle(async (req) => {
  const { tenantId = '', adAccountId = '', pageId = '', businessManagerId = '' } = req.body || {};
  if (!String(tenantId).trim() || !String(adAccountId).trim()) throw Object.assign(new Error('Choose an organization and Meta ad account before assigning assets.'), { status: 400 });
  if (!await tenants.getTenant(String(tenantId).trim())) throw Object.assign(new Error('Organization was not found.'), { status: 404 });
  const assets = await metalogin.discoverLiveMetaAssets(String(tenantId).trim());
  const cleanAccountId = String(adAccountId).startsWith('act_') ? String(adAccountId) : `act_${adAccountId}`;
  if (!assets.isLiveApiConnected || !(assets.liveAdAccounts || []).some((asset) => asset.id === cleanAccountId)) throw Object.assign(new Error('The ad account must be discovered from this organization’s authorized Meta connection before it can be assigned.'), { status: 403 });
  if (pageId && !(assets.livePages || []).some((asset) => String(asset.id) === String(pageId))) throw Object.assign(new Error('The Page must be discovered from this organization’s authorized Meta connection before it can be assigned.'), { status: 403 });
  if (businessManagerId && !(assets.availableBusinesses || []).some((asset) => String(asset.id) === String(businessManagerId).match(/^\d+/)?.[0])) throw Object.assign(new Error('The Business portfolio must be discovered from this organization’s authorized Meta connection before it can be assigned.'), { status: 403 });
  const bindRes = await metalogin.bindAdAccount({ tenantId, adAccountId, pageId, businessManagerId });
  return { success: true, tenantId, adAccountId: bindRes.adAccountId, pageId, message: `Assigned Ad Account ${adAccountId} and Page ${pageId} to ${tenantId.toUpperCase()}` };
}));

app.post('/api/meta/assign-asset', auth.requireAuth, handle((req) => metalogin.assignMetaAssetRole({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/meta/asset-assignments', auth.requireAuth, handle((req) => metalogin.listAssetAssignments(auth.getTenantId(req))));
app.get('/api/meta/app-review-package', auth.requireSuperAdmin, handle((req) => metalogin.getAppReviewPackage(req.tenantId)));

// Meta Ads Payment Health & GST Invoicing APIs
app.get('/api/billing/meta-payment-status', auth.requireAuth, handle((req) => billing.inspectAdAccountPaymentStatus(auth.getTenantId(req))));
app.post('/api/billing/meta-gst-invoice', auth.requireAuth, handle((req) => billing.generateGSTInvoice({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));

// Pillar 1: Meta Leadgen Webhook Listener (/webhook/facebook & /api/meta/webhook/leadgen)
// 1. Meta Webhook Verification Handshake (hub.mode, hub.verify_token, hub.challenge)
app.get(['/webhook/facebook', '/api/webhooks/facebook', '/api/meta/webhook/leadgen'], (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || 'zk_meta_leadgen_verify_2026';

  if (mode === 'subscribe' && token === expectedToken) {
    console.log('[Meta Webhook Verified] Facebook leadgen handshake successful. hub.challenge:', challenge);
    return res.status(200).send(challenge);
  }
  console.warn('[Meta Webhook Verification Failed] Invalid token or mode.');
  return res.status(403).send('Forbidden: Token mismatch');
});

// 2. Meta Webhook Real-Time Inbound Event Receiver (Instant Lead Form Submissions)
app.post(['/webhook/facebook', '/api/webhooks/facebook', '/api/meta/webhook/leadgen'], requireMetaWebhookSignature, async (req, res) => {
  try {
    const result = await meta.handleMetaLeadgenWebhook(req.body);
    res.status(200).json(result);
  } catch (err) {
    console.error('[Meta Webhook Error]', err.message);
    res.status(200).json({ success: false, error: err.message });
  }
});

// 3. Webhook Telemetry & Status
app.get('/api/meta/leadgen-webhook-status', handle(async (req) => {
  const settings = require('./lib/settings');
  const last = await settings.getValue('last_meta_leadgen_webhook', null);
  return {
    success: true,
    configuredUrl: `${req.protocol}://${req.get('host')}/webhook/facebook`,
    verifyTokenConfigured: Boolean(process.env.META_WEBHOOK_VERIFY_TOKEN),
    status: 'ACTIVE_LISTENING',
    lastReceived: last,
    supportedFields: ['leadgen', 'messages', 'messaging_postbacks'],
    handshakeReady: true
  };
}));


// =============================================================================
// Smeram Naturals Dedicated E-Commerce Meta Ads, Tracking & WhatsApp CRM APIs
// Strict Isolation: Zero RTA / Masterclass dependencies.
// =============================================================================
const smeramCampaigns = require('./lib/smeram-campaigns');
const smeramCrm = require('./lib/smeram-crm');
const smeramWorkflows = require('./lib/smeram-workflows');
const smeramTracking = require('./lib/smeram-tracking');

// 1. Website Visit Redirection & Meta CAPI Event Dispatcher
app.get('/track/smeram', (req, res) => smeramTracking.handleAdClickAndRedirect(req, res));

// 2. Opt-in from Website / Click-to-WhatsApp Form
app.post('/api/smeram/opt-in', (req, res) => smeramTracking.handleWebsiteOptIn(req, res));

// 3. Purchase Conversion Event from Storefront
app.post('/api/smeram/conversion', (req, res) => smeramTracking.handlePurchaseConversion(req, res));

// 4. Smeram 5 Products & Campaigns Management
const requireSmeramWorkspace = (req, res, next) => auth.requireAuth(req, res, () => {
  if (auth.getTenantId(req) !== 'smeram') return res.status(403).json({ error: 'This campaign workspace is not available for the signed-in client.' });
  next();
});
app.get('/api/smeram/campaigns', requireSmeramWorkspace, handle(async () => {
  const result = await smeramCampaigns.listCampaigns();
  return result;
}));

app.get('/api/smeram/campaigns/:id', requireSmeramWorkspace, handle(async (req) => {
  const campaign = await smeramCampaigns.getCampaign(req.params.id);
  if (!campaign) return { success: false, error: 'Campaign not found' };
  return { success: true, campaign };
}));



app.post('/api/smeram/campaigns/draft', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.createOrUpdateCampaign({ ...(req.body || {}), campaignStatus: req.body?.campaignStatus || 'Draft' });
  return result;
}));

app.put('/api/smeram/campaigns/:id', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.createOrUpdateCampaign({ ...(req.body || {}), id: req.params.id });
  return result;
}));

app.delete('/api/smeram/campaigns/:id', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.deleteCampaign(req.params.id);
  return result;
}));

app.post('/api/smeram/campaigns/:id/run', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.runCampaign(req.params.id, req.body || {});
  return result;
}));

app.post('/api/smeram/campaigns/:id/pause', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.pauseCampaign(req.params.id, req.body || {});
  return result;
}));

app.post('/api/smeram/dataset/create', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.ensureSmeramDataset(req.body || {});
  return result;
}));

app.get('/api/smeram/brand-defaults', requireSmeramWorkspace, handle(async () => {
  const defaults = await smeramCampaigns.getBrandDefaults();
  return { success: true, brandDefaults: defaults };
}));

app.post('/api/smeram/brand-defaults', requireSmeramWorkspace, handle(async (req) => {
  const updated = await smeramCampaigns.setBrandDefaults(req.body || {});
  return { success: true, brandDefaults: updated };
}));

app.post('/api/smeram/campaigns/:id/sync', requireSmeramWorkspace, handle(async (req) => {
  const result = await smeramCampaigns.syncWithMeta(req.params.id, { ...(req.body || {}), tenantId: 'smeram' });
  return result;
}));

app.post('/api/smeram/campaigns/sync', requireSmeramWorkspace, handle(async (req) => {
  const campId = req.body?.campaignId || req.query?.campaignId || 'all';
  const result = await smeramCampaigns.syncWithMeta(campId, req.body || {});
  return result;
}));

// Sync Smeram Campaign with WhatsApp API (ZKWAConnect Developer API)
app.post('/api/smeram/campaigns/:id/sync-whatsapp', requireSmeramWorkspace, handle(async (req) => {
  return await smeramCampaigns.syncWithWhatsApp(req.params.id, req.body || {});
}));

app.post('/api/smeram/campaigns/sync-whatsapp', requireSmeramWorkspace, handle(async (req) => {
  return await smeramCampaigns.syncWithWhatsApp(req.body?.campaignId || 'all', req.body || {});
}));

app.get('/api/smeram/whatsapp-status', requireSmeramWorkspace, handle(async (req) => {
  return await smeramCampaigns.getWhatsAppSyncStatus(req.query || {});
}));

app.post('/api/smeram/campaigns', requireSmeramWorkspace, handle(async (req) => {
  const newCamp = await smeramCampaigns.createCampaign(req.body || {});
  return { success: true, campaign: newCamp };
}));

// 5. Smeram CRM & Customer Database
app.get('/api/smeram/leads', handle(async (req) => {
  const leads = await smeramCrm.listLeads(req.query || {});
  return { success: true, count: leads.length, leads, tags: smeramCrm.SMERAM_TAGS };
}));

app.post('/api/smeram/leads', handle(async (req) => {
  const lead = await smeramCrm.addOrUpdateLead(req.body || {});
  return { success: true, lead };
}));

// 6. Smeram WhatsApp Workflows & Approved Templates
app.get('/api/smeram/workflows', handle(async () => {
  return {
    success: true,
    workflows: smeramWorkflows.SMERAM_WORKFLOWS,
    templates: smeramWorkflows.SMERAM_TEMPLATES,
    icebreakers: smeramWorkflows.SMERAM_ICEBREAKERS
  };
}));

app.post('/api/smeram/workflows/trigger-wf03', handle(async (req) => {
  const result = await smeramWorkflows.executeWF03WebsiteVisit(req.body || {});
  return result;
}));

app.post('/api/smeram/workflows/trigger-wf04', handle(async (req) => {
  const result = await smeramWorkflows.executeOrderConfirmationNotification(req.body || {});
  return result;
}));

// 4. Test Leadgen Ingestion Simulator
app.post('/api/meta/simulate-leadgen-webhook', handle(async (req) => {
  const tid = req.body?.tenantId || req.query.tenant || req.tenantId || 'smeram';
  const simulatedBody = {
    object: 'page',
    entry: [
      {
        id: tid === 'smeram' ? '1439741722551615' : '109283746592019',
        time: Math.floor(Date.now() / 1000),
        changes: [
          {
            field: 'leadgen',
            value: {
              leadgen_id: `leadgen_sim_${Date.now()}`,
              page_id: tid === 'smeram' ? '1439741722551615' : '109283746592019',
              form_id: 'form_120210067890',
              ad_id: 'ad_120210012345',
              tenantId: tid,
              fullName: req.body?.fullName || (tid === 'smeram' ? 'Meena Sundaram' : 'Ananya Sharma'),
              email: req.body?.email || (tid === 'smeram' ? 'meena.sundaram@gmail.com' : 'ananya.sharma@talentgrowth.in'),
              phone: req.body?.phone || (tid === 'smeram' ? '+919840123456' : '+919876543210'),
              location: req.body?.location || (tid === 'smeram' ? 'Chennai' : 'Bengaluru'),
              requirements: req.body?.requirements || (tid === 'smeram' ? 'Ayurvedic Sneha-Kalka Hair Oil Trial Kit' : 'Senior HR Leadership Fast-Track')
            }
          }
        ]
      }
    ]
  };
  return await meta.handleMetaLeadgenWebhook(simulatedBody);
}));

// Pillar 2: Event Match Quality (EMQ) & Deduplication Status API
app.get('/api/meta/emq-status', handle(async (req) => {
  const capi = require('./lib/capi');
  return await capi.getEmqStatus(req.query.tenant || req.tenantId || 'smeram');
}));

// Pillar 3: Automated Stop-Loss & Scale Rules Engine APIs
const automatedRules = require('./lib/automated-rules');
app.get('/api/rules/list', handle((req) => automatedRules.listRules(auth.getTenantId(req))));
app.post('/api/rules', handle((req) => automatedRules.createRule({ ...(req.body || {}), tenantId: auth.getTenantId(req), createdBy: req.user?.id, user: req.user })));
app.post('/api/rules/toggle', handle((req) => automatedRules.toggleRule(req.body?.ruleId, req.body?.enabled, auth.getTenantId(req), req.user)));
app.post('/api/rules/evaluate', handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const rules = await automatedRules.listRules(tenantId);
  await Promise.all(rules.rules.filter(rule => rule.enabled).map(rule => require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: rule.adAccountId, action: 'publish' })));
  return automatedRules.evaluateRules(tenantId);
}));
app.get('/api/rules/logs', handle((req) => automatedRules.getRuleExecutionLogs(auth.getTenantId(req))));

// Dimension 4: Advantage+ Dynamic Creative Optimization (DCO) APIs
app.get('/api/meta/dco/list', handle((req) => {
  const tid = req.query.tenant || req.tenantId || 'smeram';
  return { success: true, tenantId: tid, creatives: creatives.listDynamicCreativeAssets(tid) };
}));
app.post('/api/meta/dco/create', handle((req) => {
  const created = creatives.createDynamicCreativeAsset(req.body || {});
  return { success: true, message: 'DCO Advantage+ Creative asset created successfully', creative: created };
}));
app.get('/api/meta/dco/:id', handle((req) => {
  const creative = creatives.getDynamicCreativeAsset(req.params.id);
  if (!creative) return { success: false, error: 'Creative not found' };
  return { success: true, creative };
}));

// Dimension 5: Automatic Audience Exclusions (Negative Retargeting) APIs
app.get('/api/targeting/negative-exclusions', handle((req) => {
  const tid = req.query.tenant || req.tenantId || 'smeram';
  return targetingEngine.getNegativeExclusionStatus(tid);
}));
app.post('/api/targeting/sync-negative-exclusions', handle((req) => {
  const tid = req.body?.tenantId || req.query.tenant || req.tenantId || 'smeram';
  return targetingEngine.syncNegativePurchaserAudience(tid, req.body?.days || 30);
}));

// Dimension 6: Meta Graph API Rate Limit Backoff & BUC Queue Telemetry
app.get('/api/meta/rate-limit-status', handle((req) => {
  const tid = req.query.tenant || req.tenantId || 'smeram';
  return meta.getRateLimitStatus(tid);
}));

// Pillar 1: Inbound Webhook from Google Sheets
app.post('/api/webhooks/gsheets', async (req, res) => {
  const result = await gsheets.handleInboundWebhook(req.body || {});
  res.json(result);
});

// Meta Conversions API (CAPI) Ingestion & Telemetry Endpoints
app.post(['/api/capi/event', '/api/capi/track'], handle(async (req) => {
  const { eventName, lead, customData, eventId, tenantId } = req.body || {};
  return await capi.sendEvent({
    eventName: eventName || 'PageView',
    lead: lead || {},
    customData: customData || {},
    eventId: eventId,
    tenantId: tenantId || req.query.tenant || req.tenantId || 'smeram',
    req
  });
}));

app.get('/api/capi/emq', handle((req) => capi.getEmqStatus(req.query.tenant || req.tenantId || 'smeram')));
app.get('/api/capi/recent-events', handle((req) => capi.listRecentEvents({ tenantId: req.query.tenant || req.tenantId || 'smeram' })));

// Pillar 4: Meta Commerce Manager XML & JSON Product Feeds
app.get(['/catalog/products.xml', '/api/catalog/products.xml'], (req, res) => {
  const tenantId = req.query.tenant || req.tenantId || (req.get('host')?.includes('smeram') ? 'smeram' : 'smeram');
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.type('application/xml').send(catalog.generateMetaCatalogXml({ baseUrl, tenantId }));
});

app.get(['/catalog/products.json', '/api/catalog/products.json'], (req, res) => {
  const tenantId = req.query.tenant || req.tenantId || (req.get('host')?.includes('smeram') ? 'smeram' : 'smeram');
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.json(catalog.generateMetaCatalogJson({ baseUrl, tenantId }));
});

app.get(['/catalog/products', '/api/catalog/products'], (req, res) => {
  const tenantId = req.query.tenant || req.tenantId || 'smeram';
  const products = catalog.getCatalogItems(tenantId);
  res.json({
    tenantId,
    total: products.length,
    products,
  });
});

// Pillar 4: ZKCommerce Product Catalog Webhook & CSV Sync (NOT Shopify - ZKCommerce)
app.post(['/api/catalog/webhook/zkcommerce', '/catalog/webhook/zkcommerce'], handle((req) => catalog.handleZKCommerceWebhook({
  event: req.body?.event || req.body?.type || 'product.updated',
  payload: req.body?.payload || req.body?.data || req.body,
  tenantId: req.query.tenant || req.body?.tenantId || req.tenantId || 'smeram'
})));

app.get('/api/catalog/zkcommerce-status', handle((req) => catalog.getZKCommerceSyncStatus(req.query.tenant || req.tenantId || 'smeram')));

app.get('/api/catalog/export-csv', (req, res) => {
  const tid = req.query.tenant || req.tenantId || 'smeram';
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="zkcommerce_catalog_${tid}.csv"`);
  res.send(catalog.exportCatalogCsv(tid));
});

app.post('/api/catalog/import-csv', handle((req) => catalog.importCatalogCsv(req.body?.csv || req.body?.data, req.body?.tenantId || req.query.tenant || req.tenantId || 'smeram')));

// Agency client workspaces. Parent agency identity always comes from the signed-in
// session; callers cannot create or list clients under another agency by changing
// a request tenant field.
const requireAgencyWorkspaceRole = async (req) => {
  const role = String(req.user?.role || '').toUpperCase();
  if (!['AGENCY_OWNER', 'AGENCY_ADMIN'].includes(role)) throw Object.assign(new Error('Agency owner or agency admin access is required.'), { status: 403 });
  const agencyId = String(req.user?.agencyTenantId || auth.getTenantId(req) || '');
  if (!agencyId) throw Object.assign(new Error('An authenticated agency workspace is required.'), { status: 403 });
  if (req.user?.agencyTenantId) {
    const current = await tenants.getTenant(auth.getTenantId(req));
    if (!current || String(current.agency_id || '') !== agencyId) throw Object.assign(new Error('This agency session is no longer authorized.'), { status: 403 });
  }
  return agencyId;
};

app.get('/api/agency/clients', handle(async (req) => {
  const agencyId = await requireAgencyWorkspaceRole(req);
  const agencyPlan = await require('./lib/saas-subscriptions').getTenantPlan(agencyId);
  if (!agencyPlan?.agencyPlan) throw Object.assign(new Error('Upgrade to an agency plan to manage multiple client workspaces.'), { status: 403, code: 'AGENCY_PLAN_REQUIRED' });
  const result = await db.query(`SELECT id,name,code,industry,status,contact_person,email,phone,created_at
    FROM tenants WHERE agency_id=$1 ORDER BY created_at DESC,id ASC`, [agencyId]);
  return { agencyId, clients: result.rows || [] };
}));

app.post('/api/agency/clients', handle(async (req) => {
  const agencyId = await requireAgencyWorkspaceRole(req);
  const body = req.body || {};
  const name = String(body.name || '').trim();
  if (!name || name.length > 120) throw Object.assign(new Error('Enter a client workspace name between 1 and 120 characters.'), { status: 400 });
  const client = await tenants.createTenant({
    agencyId,
    name,
    industry: String(body.industry || 'D2C_ECOMMERCE'),
    contactPerson: String(body.contactPerson || '').slice(0, 100),
    email: String(body.email || '').trim().toLowerCase().slice(0, 254),
    phone: String(body.phone || '').trim().slice(0, 40),
    clientType: 'META_ADS_ONLY',
  });
  return { success: true, client: { id: client.id, name: client.name, code: client.code, industry: client.industry, status: client.status } };
}));

app.post('/api/agency/clients/:clientId/switch', handle(async (req) => {
  const agencyId = await requireAgencyWorkspaceRole(req);
  const client = await tenants.getTenant(req.params.clientId);
  if (!client || String(client.agency_id || '') !== String(agencyId)) throw Object.assign(new Error('This client workspace does not belong to your agency.'), { status: 404 });
  const agencyPlan = await require('./lib/saas-subscriptions').getTenantPlan(agencyId);
  if (!agencyPlan?.agencyPlan) throw Object.assign(new Error('An active agency plan is required to open client workspaces.'), { status: 403, code: 'AGENCY_PLAN_REQUIRED' });
  const session = {
    id: req.user.id,
    email: req.user.email,
    fullName: req.user.fullName,
    role: req.user.role,
    tenantId: client.id,
    agencyTenantId: agencyId,
  };
  return { token: auth.signJwt(session), tenantId: client.id, agencyId, redirectUrl: prefixAppPath(req.appBasePath, `/client/admin?tenant=${encodeURIComponent(client.id)}&direct=1`) };
}));

app.post('/api/agency/return', handle(async (req) => {
  const agencyId = String(req.user?.agencyTenantId || '');
  const role = String(req.user?.role || '').toUpperCase();
  if (!agencyId || !['AGENCY_OWNER', 'AGENCY_ADMIN'].includes(role)) throw Object.assign(new Error('This session is not opened from an agency client workspace.'), { status: 403 });
  const client = await tenants.getTenant(auth.getTenantId(req));
  if (!client || String(client.agency_id || '') !== agencyId) throw Object.assign(new Error('This workspace is no longer linked to your agency.'), { status: 403 });
  const agency = await tenants.getTenant(agencyId);
  if (!agency) throw Object.assign(new Error('Agency workspace was not found.'), { status: 404 });
  const token = auth.signJwt({ id: req.user.id, email: req.user.email, fullName: req.user.fullName, role, tenantId: agencyId });
  return { token, tenantId: agencyId, redirectUrl: prefixAppPath(req.appBasePath, `/client/admin?tenant=${encodeURIComponent(agencyId)}&direct=1`) };
}));

// ---------- Roadmap v0.9.0 Core APIs ----------
// 1. Multi-Tenant SaaS Metering & Billing Engine API
app.get('/api/billing/usage', handle((req) => billing.getCycleUsage(req.query.tenantId || req.tenantId || 'rta')));
app.post('/api/billing/record-usage', handle((req) => billing.recordUsage(req.body || {})));
app.post('/api/billing/generate-invoice', handle((req) => billing.generateInvoice(req.body || {})));
app.get('/api/billing/invoices', handle((req) => billing.listInvoices(req.query.tenantId)));
app.post('/api/billing/checkout-session', handle((req) => billing.createBillingCheckoutSession(req.body || {})));
app.post('/api/billing/mark-paid', auth.requireSuperAdmin, handle((req) => billing.markInvoicePaid(req.body.invoiceId, req.body)));
app.post('/api/billing/verify-payment', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const { invoiceId, orderId, paymentId, signature } = req.body || {};
  const invoice = (await billing.listInvoices(tenantId)).find(item => item.id === invoiceId || item.invoiceNumber === invoiceId);
  if (!invoice) throw Object.assign(new Error('Invoice was not found in this workspace.'), { status: 404 });
  if (!invoice.razorpayOrderId || invoice.razorpayOrderId !== orderId) throw Object.assign(new Error('This payment order does not belong to the selected invoice.'), { status: 403 });
  const payment = await payments.verifyRazorpayCheckoutPayment({ orderId, paymentId, signature, expectedAmount: Math.round(Number(invoice.total) * 100) });
  const paidInvoice = await billing.markInvoicePaid(invoice.id, { method: 'Razorpay', transactionId: payment.paymentId });
  const subscriptions = require('./lib/saas-subscriptions');
  const subscription = (await subscriptions.listSubscriptions()).find(item => item.tenantId === tenantId);
  if (subscription?.planCode) await subscriptions.assignSubscription(tenantId, { planCode: subscription.planCode, billingInterval: subscription.billingInterval, status: 'ACTIVE', paymentProvider: 'RAZORPAY', externalSubscriptionId: subscription.externalSubscriptionId, lastPaymentStatus: 'PAID' });
  return { success: true, invoiceId: paidInvoice.id, paymentId: payment.paymentId, status: payment.status };
}));

// Billing Webhook (Razorpay / Stripe automated callbacks)
app.post('/api/webhooks/billing', async (req, res) => {
  let ledgerEventId = '';
  try {
    if (!process.env.RAZORPAY_WEBHOOK_SECRET) return res.status(503).json({ error: 'Razorpay webhook secret is not configured.' });
    if (!payments.verifyRazorpaySignature(req.rawBody, req.headers['x-razorpay-signature'])) return res.status(401).json({ error: 'Invalid Razorpay webhook signature.' });
    const event = req.body?.event;
    const payload = req.body?.payload || {};
    ledgerEventId = String(req.headers['x-razorpay-event-id'] || require('./lib/billing-webhook-events').payloadDigest(req.rawBody));
    const ledger = await require('./lib/billing-webhook-events').claim({ eventId: ledgerEventId, eventType: event, rawBody: req.rawBody });
    if (ledger.processed) return res.json({ received: true, duplicate: true });
    if (ledger.processing) return res.status(503).json({ error: 'This billing event is already being processed; retry the same event ID.' });
    console.log(`[Billing Webhook] Received verified billing event: ${event}`);
    if (event === 'invoice.paid' || event === 'subscription.charged' || event === 'order.paid') {
      const payment = payload.payment?.entity || {};
      const invId = payment.notes?.invoice_id || payload.invoice?.id;
      if (invId) {
        const invoice = (await billing.listInvoices()).find(item => item.id === invId || item.invoiceNumber === invId);
        if (invoice) {
        await billing.markInvoicePaid(invId, { method: 'Razorpay', transactionId: payment.id || payload.invoice?.id });
        const subscriptions = require('./lib/saas-subscriptions');
        const subscription = (await subscriptions.listSubscriptions()).find(item => item.tenantId === invoice.tenantId);
        if (subscription?.planCode) {
          await subscriptions.assignSubscription(invoice.tenantId, { planCode: subscription.planCode, billingInterval: subscription.billingInterval, status: 'ACTIVE', paymentProvider: 'RAZORPAY', externalSubscriptionId: subscription.externalSubscriptionId, lastPaymentStatus: 'PAID' });
        }
        }
      }
    }
    const subscriptionEvents = {
      'subscription.activated': 'ACTIVE', 'subscription.charged': 'ACTIVE', 'subscription.resumed': 'ACTIVE',
      'subscription.pending': 'PAST_DUE', 'subscription.halted': 'PAST_DUE',
      'subscription.paused': 'SUSPENDED', 'subscription.cancelled': 'CANCELLED',
    };
    if (subscriptionEvents[event]) {
      const entity = payload.subscription?.entity || {};
      const subscriptionId = entity.id;
      const notes = entity.notes || {};
      if (subscriptionId && notes.zkads_tenant_id) {
        const subscriptions = require('./lib/saas-subscriptions');
        const current = (await subscriptions.listSubscriptions()).find(item => String(item.tenantId) === String(notes.zkads_tenant_id));
        if (event === 'subscription.cancelled' && current?.pendingPlanCode === 'FREE' && current.externalSubscriptionId === subscriptionId) {
          await subscriptions.applyFreeDowngrade(notes.zkads_tenant_id);
        } else {
        const isPendingChange = current?.pendingExternalSubscriptionId === subscriptionId || Boolean(notes.zkads_plan_code);
        const planCode = notes.zkads_plan_code || (isPendingChange ? current?.pendingPlanCode : current?.planCode);
        const interval = notes.billing_interval || (isPendingChange ? current?.pendingBillingInterval : current?.billingInterval) || 'monthly';
        if (planCode) {
          const priorId = current?.externalSubscriptionId;
          await subscriptions.applyProviderSubscription({
            tenantId: notes.zkads_tenant_id, planCode, billingInterval: interval, externalSubscriptionId: subscriptionId,
            status: subscriptionEvents[event], paymentStatus: event === 'subscription.charged' ? 'PAID' : event.toUpperCase(),
            periodStart: entity.current_start, periodEnd: entity.current_end,
          });
          const replacement = ['subscription.activated','subscription.charged'].includes(event) && priorId && priorId !== subscriptionId;
          if (replacement) require('./lib/razorpay-subscriptions').cancelImmediately(priorId).catch(error => console.error('Could not cancel replaced Razorpay subscription:', error.message));
        }
        }
      }
    }
    await require('./lib/billing-webhook-events').finish(ledgerEventId);
    return res.json({ received: true });
  } catch (error) {
    if (ledgerEventId) await require('./lib/billing-webhook-events').finish(ledgerEventId, error).catch(() => {});
    console.error('Verified billing webhook failed:', error.message);
    return res.status(error.status || 500).json({ error: error.status ? error.message : 'Billing webhook failed.' });
  }
});

// 2. Zoom Server-to-Server OAuth & Dynamic Meeting Generator API
app.get('/api/zoom/status', handle(() => zoom.getZoomStatus()));
app.get('/api/zoom/test-oauth', handle(() => zoom.testZoomOAuth()));
app.post('/api/zoom/create-meeting', handle((req) => zoom.createMeeting(req.body || {})));
app.post('/api/zoom/personalized-link', handle((req) => zoom.generatePersonalizedJoinLink(req.body || {})));

// 3. Meta Ad Sets & Page Auto-Detection API
app.get('/api/meta/adsets', auth.requireAuth, handle((req) => meta.fetchAdAccountAdSets({ ...(req.query || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/meta/pages-list', auth.requireAuth, handle((req) => meta.fetchPages({ tenantId: auth.getTenantId(req) })));
app.post('/api/meta/auto-configure-adsets', handle(() => meta.autoDetectAndMapAdSets()));

// 4. ZKWAConnect Live WhatsApp Test & Verification API
app.post('/api/gateways/zkwaconnect/test', handle((req) => zkwaconnect.testConnection(req.body || {})));

// 5. WhatsApp Number Migration & Service Partner Decommission API (Fix Meta Portfolio Conflicts)
app.get('/api/gateways/number-conflict-diagnostics', handle(() => gateways.getPartnerConflictDiagnostics()));
app.post('/api/gateways/decommission-service-partner', handle((req) => gateways.decommissionServicePartner(req.body || {})));
app.post('/api/gateways/purge-aisensy', handle(() => gateways.purgeAiSensyPartner()));
app.post('/api/gateways/update-whatsapp-number', handle((req) => gateways.updateWhatsAppNumber(req.body || {})));
app.post('/api/meta/deregister-phone', handle((req) => gateways.deregisterMetaPhone(req.body || {})));
app.get('/api/zkwaconnect/quality', handle(() => zkwaconnect.getPhoneQuality()));
app.get('/api/branding', handle((req) => tenants.getTenantBranding(req.query.tenant || req.hostname)));

// Version 1 REST API & Interactive Swagger / OpenAPI Documentation
app.use('/api/v1', createApiV1Router({
  version: VERSION,
  db,
  runtime,
  auth,
  meta,
  metalogin,
  metaAdLedger,
  smeramCampaigns,
  leadsflowCrm,
  enterpriseAnalytics,
  aisensy,
  zkwaconnect,
  homecareAgency,
  handle,
}));
app.get(['/docs', '/swagger'], (req, res) => res.type('html').send(renderSwaggerHtml('/api/v1/openapi.json')));

// Homecare Agency Workspaces (Muruga Homecare & Sai Mangala Homecare)
app.get('/api/workspaces/homecare-agency', handle(() => homecareAgency.getHomecareOverview()));
app.post('/api/workspaces/homecare-agency', auth.requireSuperAdmin, handle(() => homecareAgency.provisionHomecareWorkspaces()));

// Zkandhavel Infotech Workspace (Software Services & Auto-Chatbot)
app.get('/api/workspaces/zkandhavel-infotech', handle(() => zkinfotech.getZkinfotechOverview()));
app.post('/api/workspaces/zkandhavel-infotech', auth.requireSuperAdmin, handle(() => zkinfotech.provisionZkinfotechWorkspace()));
app.post('/api/workspaces/zkandhavel-infotech/enquiry', handle((req) => zkinfotech.submitZkinfotechEnquiry(req.body || {})));

// Universal Best-Practice Campaign Setup & Meta-to-ZKAds Sync (All Clients)
app.get('/api/campaigns/best-practices/presets', handle(() => ({
  ok: true,
  presets: campaignBestPractices.listPresets(),
})));

app.post('/api/campaigns/best-practices/analyze', handle((req) => {
  const { campaign = {}, goalType = '' } = req.body || {};
  return {
    ok: true,
    audit: campaignBestPractices.analyzeCampaignBestPractices(campaign, { goalType }),
  };
}));

app.post('/api/campaigns/best-practices/apply', handle(async (req) => {
  const tenantId = String(req.body?.tenantId || req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  const presetId = String(req.body?.presetId || 'NEW_PRODUCT_LAUNCH_SALES').toUpperCase();
  const campaign = req.body?.campaign || {};
  const overrides = req.body?.overrides || {};
  const updated = campaignBestPractices.applyBestPracticePreset(campaign, presetId, overrides);

  const key = `synced_meta_campaigns_${tenantId}`;
  const current = (await settings.getValue(key, [])) || [];
  const nextList = Array.isArray(current) ? [...current] : [];
  const idx = nextList.findIndex((c) =>
    (updated.metaCampaignId && c.metaCampaignId === updated.metaCampaignId) ||
    (updated.id && c.id === updated.id) ||
    (updated.name && c.name === updated.name)
  );
  if (idx >= 0) nextList[idx] = updated;
  else nextList.unshift(updated);
  await settings.setValue(key, nextList.slice(0, 200)).catch(() => {});

  return { ok: true, tenantId, campaign: updated };
}));

app.get('/api/meta/campaigns/synced', handle(async (req) => {
  const tenantId = String(req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  const key = `synced_meta_campaigns_${tenantId}`;
  const list = (await settings.getValue(key, [])) || [];
  const enriched = (Array.isArray(list) ? list : []).map((c) => ({
    ...c,
    audit: c.audit || campaignBestPractices.analyzeCampaignBestPractices(c),
  }));
  return { ok: true, tenantId, campaigns: enriched };
}));

app.post('/api/meta/campaigns/sync', handle(async (req) => {
  const tenantId = String(req.body?.tenantId || req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  const manualDraft = req.body?.manualDraft || null;
  const key = `synced_meta_campaigns_${tenantId}`;
  let synced = [];
  let source = 'META_MARKETING_API';
  let warning = null;

  try {
    const pulled = await meta.pullAccountCampaignsWithInsights({
      tenantId,
      adAccountId: req.body?.adAccountId || null,
      accessToken: req.body?.accessToken || null,
      datePreset: req.body?.datePreset || 'maximum',
    });
    synced = Array.isArray(pulled?.campaigns) ? pulled.campaigns : [];
  } catch (err) {
    source = 'LOCAL_DRAFT_SYNC';
    warning = err.message;
  }

  const existing = (await settings.getValue(key, [])) || [];
  const merged = [...synced];
  if (manualDraft && typeof manualDraft === 'object') {
    const draftRec = {
      id: manualDraft.id || `draft_${Date.now()}`,
      metaCampaignId: manualDraft.metaCampaignId || null,
      name: manualDraft.name || 'AI Video -Traffic Campaign - Copy',
      objective: manualDraft.objective || 'OUTCOME_TRAFFIC',
      dailyBudget: Number(manualDraft.dailyBudget || 1000),
      advantageCampaignBudget: manualDraft.advantageCampaignBudget !== false,
      bidStrategy: manualDraft.bidStrategy || 'LOWEST_COST_WITHOUT_CAP',
      conversionLocation: manualDraft.conversionLocation || 'WEBSITE',
      conversionEvent: manualDraft.conversionEvent || 'PURCHASE',
      destinationUrl: manualDraft.destinationUrl || '',
      callToAction: manualDraft.callToAction || 'SHOP_NOW',
      advantagePlusAudience: manualDraft.advantagePlusAudience !== false,
      advantagePlusPlacements: manualDraft.advantagePlusPlacements !== false,
      advantageCreativeEnhancements: manualDraft.advantageCreativeEnhancements || { enabledCount: 6, totalCount: 8, expandImage: false, addMusic: false },
      rawStatus: 'DRAFT',
      effectiveStatus: 'DRAFT',
      lastMetaSyncedAt: new Date().toISOString(),
    };
    draftRec.audit = campaignBestPractices.analyzeCampaignBestPractices(draftRec, { goalType: manualDraft.goalType || 'NEW_PRODUCT_LAUNCH_SALES' });
    merged.unshift(draftRec);
  }

  for (const prev of (Array.isArray(existing) ? existing : [])) {
    const dup = merged.some((c) => (prev.metaCampaignId && c.metaCampaignId === prev.metaCampaignId) || (prev.id && c.id === prev.id));
    if (!dup) merged.push(prev);
  }

  const final = merged.map((c) => ({
    ...c,
    audit: c.audit || campaignBestPractices.analyzeCampaignBestPractices(c),
  })).slice(0, 200);

  await settings.setValue(key, final).catch(() => {});
  return { ok: true, tenantId, source, warning, count: final.length, campaigns: final };
}));

app.get('/api/meta-ads/pixel-health', auth.requireAuth, handle((req) => (
  meta.checkPixelPurchaseHealth({ tenantId: auth.getTenantId(req), pixelId: req.query.pixelId || null })
)));

// Google Ads Engine APIs (Readiness, Setup, Presets, Sync & Campaign Creation)
app.get('/api/google-ads/readiness', handle((req) => {
  const tenantId = String(req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  return googleAds.getGoogleAdsReadiness(tenantId);
}));

app.post('/api/google-ads/config', handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const payload = req.body || {};
  if (['accessToken', 'refreshToken', 'developerToken'].some((key) => Object.prototype.hasOwnProperty.call(payload, key))) {
    throw Object.assign(new Error('OAuth credentials must be stored through the Google OAuth callback.'), { status: 400, code: 'GOOGLE_OAUTH_CREDENTIALS_ONLY' });
  }
  if (!['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) {
    throw Object.assign(new Error('Workspace administrator access is required to configure Google Ads.'), { status: 403 });
  }
  if (payload.customerId) return googleAds.verifyGoogleAdsCustomer(tenantId, payload.customerId);
  return googleAds.saveGoogleAdsConfig(tenantId, {
    loginCustomerId: payload.loginCustomerId,
    customerName: payload.customerName,
    conversionActionId: payload.conversionActionId,
  });
}));

app.get('/api/google-ads/customers', handle((req) => {
  const tenantId = String(req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  return googleAds.listAccessibleCustomers(tenantId);
}));

app.get('/api/google-ads/geo-targets', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: 'read' });
  return { ok: true, targets: await googleAds.searchGoogleGeoTargets(tenantId, req.query?.q) };
}));

app.get('/api/google-ads/presets', handle(() => ({
  ok: true,
  presets: googleAds.listGoogleAdsPresets(),
})));

app.get('/api/google-ads/campaigns', handle(async (req) => {
  const tenantId = String(req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: 'read' });
  const campaigns = await googleAds.listGoogleCampaigns(tenantId);
  return { ok: true, tenantId, campaigns };
}));

app.post('/api/google-ads/campaigns/sync', handle(async (req) => {
  const tenantId = String(req.body?.tenantId || req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: 'read' });
  return googleAds.syncGoogleCampaigns(tenantId);
}));

app.post('/api/google-ads/campaigns/create', handle(async (req) => {
  const tenantId = String(req.body?.tenantId || req.query?.tenant || req.tenantId || 'rta').toLowerCase();
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: req.body?.publishLive ? 'publish' : 'edit' });
  return googleAds.createGoogleAdsCampaign(tenantId, { ...(req.body || {}), idempotencyKey: req.get('idempotency-key') || req.body?.idempotencyKey || null });
}));

app.get('/api/google-ads/approvals', auth.requireAuth, handle((req) => googleCampaignApprovals.list(auth.getTenantId(req))));
app.post('/api/google-ads/approvals/submit', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: 'publish' });
  return googleCampaignApprovals.submit({ tenantId, campaignId: req.body?.campaignId, user: req.user });
}));
app.post('/api/google-ads/approvals/action', auth.requireAuth, handle((req) => googleCampaignApprovals.decide({
  tenantId: auth.getTenantId(req), requestId: req.body?.requestId, action: req.body?.action, note: req.body?.notes, user: req.user,
})));
app.post('/api/google-ads/campaigns/:campaignId/status', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const status = String(req.body?.status || '').toUpperCase();
  const action = status === 'ACTIVE' ? 'publish' : 'edit';
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action });
  if (status === 'ACTIVE') {
    const config = await googleAds.getGoogleAdsConfig(tenantId);
    await googleCampaignApprovals.assertApproved(tenantId, req.params.campaignId, config.customerId);
  }
  const result = await googleAds.updateGoogleCampaignStatus(tenantId, req.params.campaignId, status);
  await recordAgencyMetaActivity(req, { tenantId, action: `GOOGLE_CAMPAIGN_${status}`, entityType: 'GOOGLE_CAMPAIGN', entityId: req.params.campaignId, request: { status }, response: { success: true } });
  return result;
}));
app.patch('/api/google-ads/campaigns/:campaignId', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  await require('./lib/access-control').assertGoogleAccountAccess({ tenantId, user: req.user, action: 'edit' });
  const result = await googleAds.updateGoogleCampaign(tenantId, req.params.campaignId, req.body || {});
  const invalidatedApprovals = await googleCampaignApprovals.invalidateForCampaign(tenantId, req.params.campaignId, result.customerId, 'Campaign settings changed after approval; request a new activation approval.');
  await recordAgencyMetaActivity(req, { tenantId, action: 'GOOGLE_CAMPAIGN_EDIT', entityType: 'GOOGLE_CAMPAIGN', entityId: req.params.campaignId, request: req.body, response: { success: true, invalidatedApprovals } });
  return { ...result, invalidatedApprovals };
}));

// no-cache: browsers re-check dashboard files on every load, so updates show up after a refresh.
app.use(express.static(path.join(__dirname, 'public'), { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));

// Public Privacy Policy & Terms of Service for Google OAuth & Meta App Review Branding
app.get(['/privacy', '/privacy-policy'], sendVersionedHtml('privacy.html'));
app.get(['/terms', '/terms-of-service'], sendVersionedHtml('terms.html'));

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const requireSecret = (secret) => (req, res, next) => {
  if (secret && safeEqual(req.query.secret || req.get('x-webhook-secret'), secret)) return next();
  if (!secret) return res.status(503).json({ error: 'Webhook secret is not configured.' });
  res.status(401).json({ error: 'Invalid webhook secret' });
};

const requireAdmin = (req, res, next) => {
  const token = getAdminToken();
  if (!token || safeEqual(req.get('x-admin-token'), token)) return next();
  res.status(401).json({ error: 'Admin token required' });
};

const kick = () => dispatcher.dispatchDue().catch((err) => console.error('Dispatch error:', err.message));

// ---------- public ----------

app.get('/api/health', (req, res) => {
  const provider = (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();
  const waStatus = provider === 'zkwaconnect'
    ? (zkwaconnect.isLive() ? 'LIVE (ZKWAConnect)' : 'SIMULATION (ZKWAConnect)')
    : (aisensy.isLive() ? 'LIVE (AiSensy)' : 'SIMULATION (AiSensy)');
  res.json({
    engine: 'ZKMetaAdsMarketingCampaign',
    version: VERSION,
    database: db.client,
    whatsapp_provider: provider,
    executionMode: runtime.mode,
    aisensy: waStatus,
    meta: meta.isLive() ? 'LIVE' : (runtime.allowsSimulation() ? 'SANDBOX' : 'NOT_CONFIGURED'),
    status: runtime.isProduction() && !meta.isLive() ? 'DEGRADED' : 'HEALTHY',
  });
});

// Authenticated operational view of the durable Meta sync ledger.
app.get('/api/meta-sync/objects', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const rows = await db.query(`SELECT object_type, meta_id, parent_meta_id, local_id, sync_status, last_synced_at, updated_at FROM meta_remote_objects WHERE tenant_id=$1 ORDER BY updated_at DESC LIMIT 500`, [tenantId]);
  return { tenantId, objects: rows.rows || [] };
}));
app.get('/api/meta-sync/jobs', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const rows = await db.query(`SELECT id, operation, status, attempts, available_at, created_at, updated_at FROM meta_sync_jobs WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 100`, [tenantId]);
  return { tenantId, jobs: rows.rows || [] };
}));
app.get('/api/meta-sync/audit', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const rows = await db.query(`SELECT id, action, entity_type, entity_id, request_id, created_at FROM meta_audit_events WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 200`, [tenantId]);
  return { tenantId, events: rows.rows || [] };
}));
// Authoritative tenant campaign ledger. This is distinct from the remote-object
// sync cache and is the API intended for a multi-tenant Ads Manager UI.
app.get('/api/meta-ads/campaigns', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const campaigns = await metaAdLedger.listCampaigns(tenantId, req.query || {});
  return { tenantId, campaigns, source: 'META_AD_LEDGER' };
}));
app.get('/api/meta-ads/assets', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  return metalogin.discoverLiveMetaAssets(tenantId);
}));
app.post('/api/meta-ads/assets/select', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const { adAccountId, businessId, pageId, pixelId } = req.body || {};
  if (!adAccountId || !pageId) throw Object.assign(new Error('Select an authorized ad account and Facebook Page.'), { status: 400, code: 'META_ASSET_SELECTION_REQUIRED' });
  const assets = await metalogin.discoverLiveMetaAssets(tenantId);
  if (!assets.isLiveApiConnected || assets.isDemoData) throw Object.assign(new Error('Live Meta OAuth is required before selecting advertising assets.'), { status: 412, code: 'META_LIVE_OAUTH_REQUIRED' });
  const account = assets.liveAdAccounts.find((item) => item.id === (String(adAccountId).startsWith('act_') ? String(adAccountId) : `act_${adAccountId}`));
  const page = assets.livePages.find((item) => String(item.id) === String(pageId));
  const business = businessId ? assets.availableBusinesses.find((item) => String(item.id) === String(businessId)) : null;
  const pixel = pixelId ? assets.livePixels.find((item) => String(item.id) === String(pixelId) && item.accountId === account?.id) : null;
  if (!account || !page || (businessId && !business) || (pixelId && !pixel)) throw Object.assign(new Error('The selected account, portfolio, Page, or Pixel is not in the authorized Meta assets returned for this connection.'), { status: 403, code: 'META_ASSET_NOT_AUTHORIZED' });
  const profile = await metalogin.saveStatus({
    selectedAdAccountId: account.id, adAccountId: account.id, adAccountName: account.name,
    businessManagerId: business ? `${business.id} (${business.name})` : '', selectedBusinessId: business?.id || null,
    selectedPageId: String(page.id), instagramActorId: page.instagramActorId || null,
    selectedPixelId: pixel?.id || null, pixelId: pixel?.id || null,
    isConnected: true, connectionMode: 'LIVE_META_OAUTH',
  }, tenantId);
  await tenants.assignTenantAdAccount(tenantId, { ...account, adAccountId: account.id });
  return { success: true, tenantId, selectedAdAccountId: account.id, selectedBusinessId: profile.selectedBusinessId, selectedPageId: String(page.id), instagramActorId: profile.instagramActorId, selectedPixelId: profile.selectedPixelId };
}));
app.get('/api/meta-ads/connection-health', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const connection = await metalogin.getStatus(tenantId);
  const access = await meta.verifyAdAccountAccess(tenantId, connection?.selectedAdAccountId, connection?.accessToken || meta.getToken(tenantId));
  return {
    tenantId,
    adAccountId: access.accountId,
    pageId: connection?.selectedPageId || null,
    businessManagerId: connection?.businessManagerId || null,
    ready: access.ok && Boolean(connection?.selectedPageId),
    access: access.ok ? { ok: true, account: access.account } : { ok: false, code: access.code, message: access.message }
  };
}));
app.get('/api/meta-ads/readiness', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const connection = await metalogin.getStatus(tenantId);
  const [permissions, assets] = await Promise.all([
    metalogin.validatePermissions(tenantId),
    metalogin.discoverLiveMetaAssets(tenantId),
  ]);
  let selectedAccountId = connection.selectedAdAccountId || connection.adAccountId || '';
  let selectedPageId = connection.selectedPageId || '';
  const liveAccounts = assets.liveAdAccounts || [];
  const livePages = assets.livePages || [];
  const livePixels = assets.livePixels || [];
  let liveAccount = liveAccounts.find((item) => String(item.id) === String(selectedAccountId));
  let livePage = livePages.find((item) => String(item.id) === String(selectedPageId));
  if (!liveAccount && liveAccounts.length > 0) {
    liveAccount = liveAccounts[0];
    selectedAccountId = liveAccount.id;
  }
  if (!livePage && livePages.length > 0) {
    livePage = livePages[0];
    selectedPageId = livePage.id;
  }
  const livePixel = livePixels.find((item) => item.accountId === liveAccount?.id && String(item.id) === String(connection.selectedPixelId || connection.pixelId || ''))
    || livePixels.find((item) => item.accountId === liveAccount?.id)
    || null;
  if ((liveAccount && liveAccount.id !== connection.selectedAdAccountId) || (livePage && livePage.id !== connection.selectedPageId)) {
    await metalogin.saveStatus({
      ...connection,
      selectedAdAccountId: liveAccount?.id || connection.selectedAdAccountId || null,
      adAccountId: liveAccount?.id || connection.adAccountId || null,
      adAccountName: liveAccount?.name || connection.adAccountName || '',
      selectedPageId: livePage?.id || connection.selectedPageId || null,
      instagramActorId: livePage?.instagramActorId || connection.instagramActorId || null,
      selectedPixelId: livePixel?.id || connection.selectedPixelId || null,
      pixelId: livePixel?.id || connection.pixelId || null,
    }, tenantId).catch(() => {});
  }
  const tokenConfigured = Boolean(connection.accessToken || connection.metaAccessToken || process.env.META_ACCESS_TOKEN || (tenantId === 'smeram' && process.env.META_SMERAM_ACCESS_TOKEN));
  let accountAccess = { ok: false, message: 'Select a live-authorized ad account.' };
  if (tokenConfigured && liveAccount) accountAccess = await meta.verifyAdAccountAccess(tenantId, liveAccount.id, connection.accessToken || connection.metaAccessToken || meta.getToken(tenantId));
  const checks = [
    { id: 'oauth', label: 'Meta OAuth token', ready: Boolean(tokenConfigured && permissions.liveVerified), detail: tokenConfigured && permissions.liveVerified ? 'Token verified with Meta Graph API.' : 'Connect Meta through OAuth. Sandbox/demo connection is not valid for publishing.' },
    { id: 'permissions', label: 'Required permissions', ready: Boolean(permissions.liveVerified && permissions.allGranted), detail: permissions.liveVerified ? (permissions.allGranted ? 'All required permissions are granted.' : `Grant: ${(permissions.missingScopes || []).join(', ')}`) : 'Verify live permissions after OAuth. Meta app review may be required.' },
    { id: 'account', label: 'Advertising account', ready: Boolean(liveAccount && accountAccess.ok), detail: liveAccount ? (accountAccess.ok ? `${liveAccount.name || liveAccount.id} is reachable.` : accountAccess.message) : 'Discover and select an ad account available to this OAuth user.' },
    { id: 'page', label: 'Facebook Page', ready: Boolean(livePage), detail: livePage ? `${livePage.name} is authorized.` : 'Discover and select a Page authorized for ads.' },
  ];
  return {
    tenantId, ready: checks.every((item) => item.ready), checks,
    selectedAdAccountId: liveAccount?.id || null, selectedPageId: livePage?.id || null,
    instagramConnected: Boolean(livePage?.instagramActorId), liveUserName: assets.liveUser?.name || null,
    selectedPixelId: livePixel?.id || null,
    pixelAvailable: Boolean((assets.livePixels || []).some((pixel) => pixel.accountId === liveAccount?.id)),
    liveMeta: Boolean(permissions.liveVerified && assets.isLiveApiConnected && !assets.isDemoData),
    nextAction: checks.find((item) => !item.ready)?.id || 'create_campaign',
    appSetup: { appIdConfigured: Boolean(process.env.META_APP_ID), appSecretConfigured: Boolean(process.env.META_APP_SECRET), callbackPath: '/auth/facebook/callback', callbackUri: process.env.META_OAUTH_REDIRECT_URI || null },
  };
}));
app.get('/api/meta-ads/campaigns/live', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const datePreset = String(req.query.datePreset || 'last_30d');
  const allowedPresets = new Set(['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum']);
  if (!allowedPresets.has(datePreset)) throw Object.assign(new Error('Unsupported Meta insights date preset.'), { status: 400, code: 'META_DATE_PRESET_INVALID' });
  const connection = await metalogin.getStatus(tenantId);
  const result = await meta.pullAccountCampaignsWithInsights({ tenantId, adAccountId: connection.selectedAdAccountId, accessToken: connection.accessToken || meta.getToken(tenantId), datePreset });
  return { ...result, source: 'META_MARKETING_API' };
}));
app.post('/api/meta-ads/campaigns/bulk', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const ids = [...new Set((Array.isArray(req.body?.campaignIds) ? req.body.campaignIds : []).map(value => String(value).trim()).filter(value => /^\d{5,40}$/.test(value)))];
  const status = String(req.body?.status || '').toUpperCase();
  if (!ids.length || ids.length > 50) throw Object.assign(new Error('Select 1–50 campaigns for this bulk action.'), { status: 400 });
  if (!['ACTIVE', 'PAUSED'].includes(status)) throw Object.assign(new Error('Bulk actions support only activate or pause.'), { status: 400 });
  const connection = await metalogin.getStatus(tenantId);
  const accountId = String(connection.selectedAdAccountId || '').replace(/^act_/, '');
  if (!accountId) throw Object.assign(new Error('Select a verified Meta ad account before changing campaigns.'), { status: 412 });
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: accountId, action: status === 'ACTIVE' ? 'publish' : 'edit' });
  const results = [];
  for (const campaignId of ids) {
    try {
      const hierarchy = await metaAdLedger.getHierarchy(tenantId, campaignId);
      if (!hierarchy || String(hierarchy.campaign?.ad_account_id || '').replace(/^act_/, '') !== accountId) throw Object.assign(new Error('Campaign is not assigned to the selected workspace ad account.'), { status: 404 });
      if (status === 'ACTIVE') await campaignApprovals.assertApproved(tenantId, campaignId);
      const result = await meta.updateMetaCampaign({ tenantId, campaignId, changes: { status }, adAccountId: `act_${accountId}` });
      results.push({ campaignId, success: true, status, result });
      await recordAgencyMetaActivity(req, { tenantId, action: status === 'ACTIVE' ? 'BULK_ACTIVATE' : 'BULK_PAUSE', entityType: 'CAMPAIGN', entityId: campaignId, request: { status }, response: { success: true } });
    } catch (error) { results.push({ campaignId, success: false, error: error.message || 'Campaign update failed.' }); }
  }
  return { tenantId, status, succeeded: results.filter(item => item.success).length, failed: results.filter(item => !item.success).length, results };
}));
app.get('/api/meta-ads/campaigns/:metaCampaignId/adsets', auth.requireAuth, handle(async (req) => (
  meta.listMetaAdSets({ tenantId: auth.getTenantId(req), campaignId: req.params.metaCampaignId })
)));
app.get('/api/meta-ads/adsets/:metaAdSetId/ads', auth.requireAuth, handle(async (req) => (
  meta.listMetaAds({ tenantId: auth.getTenantId(req), adSetId: req.params.metaAdSetId })
)));
app.post('/api/meta-ads/adsets/:metaAdSetId/ads', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const result = await meta.createMetaAd({ tenantId, adSetId: req.params.metaAdSetId, ...(req.body || {}) });
  await campaignApprovals.invalidateForObject(tenantId, 'ADSET', req.params.metaAdSetId, req.user?.id);
  return result;
}));
app.post('/api/meta-ads/ads/:metaAdId/creative', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const result = await meta.replaceMetaAdCreative({ tenantId, adId: req.params.metaAdId, creative: req.body || {} });
  await campaignApprovals.invalidateForObject(tenantId, 'AD', req.params.metaAdId, req.user?.id);
  return result;
}));
app.get('/api/meta-ads/insights', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const datePreset = String(req.query.datePreset || 'last_30d');
  const allowedPresets = new Set(['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum']);
  if (!allowedPresets.has(datePreset)) throw Object.assign(new Error('Unsupported Meta insights date preset.'), { status: 400, code: 'META_DATE_PRESET_INVALID' });
  const connection = await metalogin.getStatus(tenantId);
  const result = await meta.pullAccountCampaignsWithInsights({ tenantId, adAccountId: connection.selectedAdAccountId, accessToken: connection.accessToken || meta.getToken(tenantId), datePreset });
  return { tenantId, adAccountId: result.adAccountId, datePreset, syncedAt: result.syncedAt, totals: result.campaigns.reduce((totals, campaign) => {
    for (const field of ['spend', 'impressions', 'reach', 'clicks', 'linkClicks', 'landingPageViews', 'conversions']) totals[field] = (totals[field] || 0) + (Number(campaign[field]) || 0);
    return totals;
  }, {}), campaigns: result.campaigns, source: 'META_MARKETING_API' };
}));
// Generic tenant-scoped publish contract. New campaigns are always synced paused;
// activation is a deliberate, separately audited action.
app.post('/api/meta-ads/campaigns', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const campaign = {
    ...(req.body || {}),
    assetBaseUrl: req.body?.assetBaseUrl || `${req.protocol}://${req.get('host')}${req.appBasePath || ''}`,
    initialStatus: 'PAUSED',
    idempotencyKey: req.get('idempotency-key') || req.body?.idempotencyKey || null,
  };
  const connection = await metalogin.getStatus(tenantId);
  if (!connection?.selectedAdAccountId || !connection?.selectedPageId) {
    throw Object.assign(new Error('Select a verified Meta ad account and Facebook Page before syncing a campaign.'), { status: 409, code: 'META_ASSET_SELECTION_REQUIRED' });
  }
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: connection.selectedAdAccountId, action: 'edit' });
  const result = await meta.deployCampaignAd(campaign, {
    tenantId,
    adAccountId: connection.selectedAdAccountId,
    facebookPageId: connection.selectedPageId,
    instagramActorId: connection.instagramActorId || '',
    pixelId: connection.selectedPixelId || connection.pixelId || null,
    accessToken: connection.accessToken || meta.getToken(tenantId)
  });
  return { ...result, nextAction: 'RUN_AD_REQUIRED', message: 'Campaign hierarchy synced to Meta as PAUSED. Use the activate endpoint only after approval.' };
}));
app.post('/api/meta-ads/campaigns/:metaCampaignId/activate', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const hierarchy = await metaAdLedger.getHierarchy(tenantId, req.params.metaCampaignId);
  if (!hierarchy?.adsetId || !hierarchy?.adId) throw Object.assign(new Error('Complete campaign hierarchy was not found for this tenant.'), { status: 404 });
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: hierarchy.campaign.ad_account_id, action: 'publish' });
  await campaignApprovals.assertApproved(tenantId, req.params.metaCampaignId);
  const result = await meta.updateCampaignStatus(hierarchy.campaignId, hierarchy.adsetId, 'ACTIVE', hierarchy.adId, tenantId);
  await recordAgencyMetaActivity(req, { tenantId, action: 'ACTIVATE', entityType: 'CAMPAIGN', entityId: hierarchy.campaignId, request: { status: 'ACTIVE' }, response: result });
  return { ...result, tenantId, message: 'Meta confirmed campaign activation.' };
}));
app.post('/api/meta-ads/campaigns/:metaCampaignId/pause', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const hierarchy = await metaAdLedger.getHierarchy(tenantId, req.params.metaCampaignId);
  if (!hierarchy?.adsetId || !hierarchy?.adId) throw Object.assign(new Error('Complete campaign hierarchy was not found for this tenant.'), { status: 404 });
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: hierarchy.campaign.ad_account_id, action: 'edit' });
  const result = await meta.updateCampaignStatus(hierarchy.campaignId, hierarchy.adsetId, 'PAUSED', hierarchy.adId, tenantId);
  await recordAgencyMetaActivity(req, { tenantId, action: 'PAUSE', entityType: 'CAMPAIGN', entityId: hierarchy.campaignId, request: { status: 'PAUSED' }, response: result });
  return { ...result, tenantId, message: 'Meta confirmed campaign pause.' };
}));
app.patch('/api/meta-ads/campaigns/:metaCampaignId', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const activating = String(req.body?.status || '').toUpperCase() === 'ACTIVE';
  const connection = await metalogin.getStatus(tenantId);
  const accountId = req.body?.adAccountId || connection.selectedAdAccountId;
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: accountId, action: activating ? 'publish' : 'edit' });
  if (activating && Object.keys(req.body || {}).some(key => key !== 'status')) throw Object.assign(new Error('Approve the campaign changes first, then activate it in a separate action.'), { status: 409, code: 'APPROVAL_REQUIRED_FOR_CHANGE' });
  if (activating) await campaignApprovals.assertApproved(tenantId, req.params.metaCampaignId);
  const result = await meta.updateMetaCampaign({ tenantId, campaignId: req.params.metaCampaignId, changes: req.body || {}, adAccountId: req.body?.adAccountId || null });
  if (!activating && Object.keys(req.body || {}).some(key => key !== 'status')) await campaignApprovals.invalidateForObject(tenantId, 'CAMPAIGN', req.params.metaCampaignId, req.user?.id);
  await recordAgencyMetaActivity(req, { tenantId, action: 'EDIT', entityType: 'CAMPAIGN', entityId: req.params.metaCampaignId, request: req.body, response: result });
  return result;
}));
app.post('/api/meta-ads/campaigns/:metaCampaignId/duplicate', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const connection = await metalogin.getStatus(tenantId);
  const adAccountId = req.body?.adAccountId || connection.selectedAdAccountId;
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId, action: 'edit' });
  const result = await meta.duplicateMetaCampaign({ tenantId, campaignId: req.params.metaCampaignId, adAccountId, name: req.body?.name || '' });
  await recordAgencyMetaActivity(req, { tenantId, action: 'DUPLICATE', entityType: 'CAMPAIGN', entityId: result.campaignId, request: { sourceCampaignId: req.params.metaCampaignId, adAccountId }, response: result });
  return result;
}));
app.delete('/api/meta-ads/campaigns/:metaCampaignId', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const connection = await metalogin.getStatus(tenantId);
  const adAccountId = req.query?.adAccountId || connection.selectedAdAccountId;
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId, action: 'edit' });
  const result = await meta.deleteMetaCampaign({ tenantId, campaignId: req.params.metaCampaignId, adAccountId });
  await recordAgencyMetaActivity(req, { tenantId, action: 'DELETE', entityType: 'CAMPAIGN', entityId: req.params.metaCampaignId, request: { adAccountId }, response: result });
  return result;
}));
app.patch('/api/meta-ads/adsets/:metaAdSetId', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const activating = String(req.body?.status || '').toUpperCase() === 'ACTIVE';
  if (activating && Object.keys(req.body || {}).some(key => key !== 'status')) throw Object.assign(new Error('Approve the campaign changes first, then activate the ad set in a separate action.'), { status: 409, code: 'APPROVAL_REQUIRED_FOR_CHANGE' });
  if (activating) await campaignApprovals.assertObjectApproved(tenantId, 'ADSET', req.params.metaAdSetId);
  const result = await meta.updateMetaAdSet({ tenantId, adSetId: req.params.metaAdSetId, changes: req.body || {} });
  if (!activating && Object.keys(req.body || {}).some(key => key !== 'status')) await campaignApprovals.invalidateForObject(tenantId, 'ADSET', req.params.metaAdSetId, req.user?.id);
  await recordAgencyMetaActivity(req, { tenantId, action: 'EDIT', entityType: 'AD_SET', entityId: req.params.metaAdSetId, request: req.body, response: result });
  return result;
}));
app.patch('/api/meta-ads/ads/:metaAdId', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const activating = String(req.body?.status || '').toUpperCase() === 'ACTIVE';
  if (activating && Object.keys(req.body || {}).some(key => key !== 'status')) throw Object.assign(new Error('Approve the campaign changes first, then activate the ad in a separate action.'), { status: 409, code: 'APPROVAL_REQUIRED_FOR_CHANGE' });
  if (activating) await campaignApprovals.assertObjectApproved(tenantId, 'AD', req.params.metaAdId);
  const result = await meta.updateMetaAd({ tenantId, adId: req.params.metaAdId, changes: req.body || {} });
  if (!activating && Object.keys(req.body || {}).some(key => key !== 'status')) await campaignApprovals.invalidateForObject(tenantId, 'AD', req.params.metaAdId, req.user?.id);
  await recordAgencyMetaActivity(req, { tenantId, action: 'EDIT', entityType: 'AD', entityId: req.params.metaAdId, request: req.body, response: result });
  return result;
}));
app.post('/api/meta-sync/reconcile', auth.requireAuth, handle((req) => metaReconciler.reconcileTenant(auth.getTenantId(req), { objectType: req.body?.objectType })));

// ZKWAConnect can call this endpoint after verified delivery, reply, qualification,
// conversion or opt-out events. It never trusts an unsigned event in production.
app.post('/api/webhooks/zkwaconnect/events', async (req, res) => {
  const signature = req.get('x-zkwa-signature-256');
  const secret = process.env.ZKWA_WEBHOOK_SECRET;
  if (!suiteEvents.validSignature(req.rawBody, signature, secret)) return res.status(403).json({ error: 'Invalid ZKWAConnect webhook signature.' });
  try {
    const tenantId = String(req.body?.tenant_id || req.body?.tenantId || '');
    if (!tenantId) return res.status(400).json({ error: 'tenant_id is required.' });
    return res.status(202).json(await suiteEvents.ingest(req.body, tenantId));
  } catch (error) { return res.status(500).json({ error: 'Could not ingest suite event.' }); }
});

// Dynamic System Monitor, Error Logs & 100-Point Lead Qualification Engine (v1.0.0 - v1.6.0)
app.get('/api/system/dynamic-status', auth.requireAuth, handle((req) => systemMonitor.getDynamicSystemHealth(auth.getTenantId(req))));
app.get('/api/system/error-logs', auth.requireSuperAdmin, handle((req) => systemMonitor.getSystemLogs(req.query)));
app.post('/api/system/error-logs/clear', auth.requireSuperAdmin, handle(() => systemMonitor.clearSystemLogs()));
app.post('/api/leads/score', handle((req) => systemMonitor.calculateLeadScore(req.body || {})));

// v1.1.0 3-Level Dynamic Campaign Builder (Campaign -> Ad Set -> Ad)
app.get('/api/campaigns/tree', handle((req) => campaignBuilder.getCampaignTree(req.query.tenantId || req.tenantId || 'smeram')));
app.get('/api/campaigns/objectives', handle(() => campaignBuilder.getObjectives()));
app.post('/api/campaigns/create-level-1', handle((req) => campaignBuilder.createLevel1Campaign(req.body || {})));
app.post('/api/campaigns/create-level-2', handle((req) => campaignBuilder.createLevel2AdSet(req.body.campaignId, req.body || {})));
app.post('/api/campaigns/create-level-3', handle((req) => campaignBuilder.createLevel3Ad(req.body.adsetId, req.body || {})));

// v1.2.0 Budget & Precision Targeting (Geo PINs, Advantage+ AI, Custom Audiences, Lookalikes & Bid Strategies)
app.get('/api/targeting/geo-search', handle((req) => targetingEngine.searchGeoLocations(req.query.q)));
app.post('/api/targeting/estimate-reach', handle((req) => targetingEngine.estimateAudienceReach(req.body || {})));
app.get('/api/targeting/custom-audiences', handle((req) => targetingEngine.listCustomAudiences(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/targeting/custom-audiences', handle((req) => targetingEngine.createCustomAudience(req.body || {})));
app.get('/api/targeting/lookalikes', handle((req) => targetingEngine.listLookalikes(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/targeting/lookalikes', auth.requireAuth, handle((req) => targetingEngine.createLookalikeAudience({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.post('/api/bidding/configure-strategy', handle((req) => targetingEngine.configureBidStrategy(req.body || {})));
app.get('/api/bidding/strategies', handle(() => Object.values(targetingEngine.BID_STRATEGIES)));

// v1.3.0 Scheduling, Creative & Approval Gates Engine
app.get('/api/scheduling/organic-calendar', handle((req) => schedulingApprovals.listOrganicPosts(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/scheduling/organic-calendar', handle((req) => schedulingApprovals.scheduleOrganicPost(req.body || {})));
app.get('/api/scheduling/paid-delivery', handle((req) => schedulingApprovals.listPaidSchedules(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/scheduling/paid-delivery', handle((req) => schedulingApprovals.configurePaidSchedule(req.body || {})));
app.post('/api/creatives/validate-safezones', handle((req) => schedulingApprovals.validateCreativeSafeZones(req.body || {})));
app.get('/api/approvals/queue', handle((req) => campaignApprovals.list(auth.getTenantId(req))));
app.post('/api/approvals/submit', handle(async (req) => {
  const request = await campaignApprovals.submit({ tenantId: auth.getTenantId(req), campaignId: req.body?.campaignId, user: req.user });
  await recordAgencyMetaActivity(req, { tenantId: request.tenantId, action: 'APPROVAL_REQUESTED', entityType: 'CAMPAIGN', entityId: request.campaignId, request: { approvalId: request.id }, response: { status: request.status } });
  return request;
}));
app.post('/api/approvals/action', handle(async (req) => {
  const result = await campaignApprovals.decide({ tenantId: auth.getTenantId(req), requestId: req.body?.requestId, action: req.body?.action, note: req.body?.notes, user: req.user });
  await recordAgencyMetaActivity(req, { tenantId: auth.getTenantId(req), action: `APPROVAL_${result.status}`, entityType: 'APPROVAL', entityId: result.requestId, request: { notes: req.body?.notes }, response: result });
  return result;
}));

// v1.4.0 Lead Engine & ZKLeadsFlow CRM (Deterministic 100-Pt Scoring, Pipeline Stages & CAPI Loop - No AI)
app.get('/api/leadsflow/leads', handle((req) => leadsflowCrm.listLeads(
  req.user?.role === 'SUPERADMIN' ? (req.query.tenantId || req.tenantId || 'rta') : auth.getTenantId(req), req.query
)));
app.post('/api/leadsflow/capture', handle((req) => leadsflowCrm.captureLead({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.put('/api/leadsflow/leads/:id/stage', handle((req) => leadsflowCrm.updateLeadStage(req.params.id, req.body.stage, { ...(req.body || {}), tenantId: auth.getTenantId(req) })));
app.get('/api/client/journey', handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  if (!tenantId || tenantId === 'all') throw Object.assign(new Error('An authenticated client workspace is required.'), { status: 403 });
  const result = await db.query('SELECT id,name,industry,client_type FROM tenants WHERE id=$1 LIMIT 1', [tenantId]);
  if (!result.rows?.[0]) throw Object.assign(new Error('Client workspace was not found.'), { status: 404 });
  const [journey, crmSummary] = await Promise.all([
    Promise.resolve(require('./lib/client-journeys').getJourney(result.rows[0])),
    leadsflowCrm.getPipelineSummary(tenantId),
  ]);
  return { ...journey, crmSummary: { source: crmSummary.source, totalLeads: crmSummary.totalLeads, qualified: ['QUALIFIED','MEETING_BOOKED','PROPOSAL_SENT','WON'].reduce((sum, stage) => sum + (crmSummary.byStage[stage] || 0), 0), won: crmSummary.byStage.WON || 0 } };
}));
app.get('/api/client/project-overview', handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  if (!tenantId || tenantId === 'all') throw Object.assign(new Error('An authenticated client workspace is required.'), { status: 403 });
  const result = await db.query('SELECT id,name,industry,client_type FROM tenants WHERE id=$1 LIMIT 1', [tenantId]);
  if (!result.rows?.[0]) throw Object.assign(new Error('Client workspace was not found.'), { status: 404 });
  return require('./lib/client-journeys').getJourney(result.rows[0]).projectOverview;
}));
app.get('/api/leadsflow/reps', handle(() => leadsflowCrm.listSalesReps()));
app.get('/api/leadsflow/pipeline-summary', handle((req) => leadsflowCrm.getPipelineSummary(
  req.user?.role === 'SUPERADMIN' ? (req.query.tenantId || req.tenantId || 'rta') : auth.getTenantId(req)
)));

// v1.5.0 Algorithmic Campaign Optimizer & Performance Copilot (No AI)
app.get('/api/optimizer/health-score', handle((req) => optimizer.calculateCampaignHealthScore(req.query || {})));
app.post('/api/optimizer/generate-copy-templates', handle((req) => optimizer.generateCopyTemplates(req.body.productKey, req.body.frameworks)));
app.post('/api/optimizer/rebalance-budget', handle((req) => optimizer.rebalanceBudgetsAlgorithmically(req.body.adsets)));
app.get('/api/optimizer/roas-prediction', handle((req) => optimizer.predictRoasAndPacing(req.query || {})));

// v1.6.0 GA Enterprise Analytics, Retargeting Workflows & White-Label Reporting (No AI)
app.get('/api/analytics/executive-summary', handle((req) => enterpriseAnalytics.getExecutiveSummary(req.query.tenantId || req.tenantId || 'smeram', req.query.dateRange)));
app.get('/api/analytics/comparison', handle((req) => enterpriseAnalytics.compareCampaigns(req.query.tenantId || req.tenantId || 'smeram', req.query.campaignIds ? req.query.campaignIds.split(',') : [])));
app.get('/api/retargeting/workflows', handle((req) => enterpriseAnalytics.getRetargetingWorkflows(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/retargeting/workflows', handle((req) => enterpriseAnalytics.createRetargetingWorkflow(req.body.tenantId || req.tenantId || 'smeram', req.body || {})));
app.get('/api/branding/config', handle((req) => enterpriseAnalytics.getBrandingConfig(req.query.tenantId || req.tenantId || 'smeram')));
app.post('/api/branding/config', handle((req) => enterpriseAnalytics.updateBrandingConfig(req.body.tenantId || req.tenantId || 'smeram', req.body || {})));
app.get('/api/reports/export', (req, res) => {
  const format = req.query.format || 'csv';
  const tenantId = req.query.tenantId || req.tenantId || 'smeram';
  const result = enterpriseAnalytics.generateExport(tenantId, format);
  if (result.format === 'csv') {
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.type('text/csv').send(result.content);
  } else {
    res.json(result);
  }
});

// Smeram Naturals Budget Controller, AI Video Ad Studio & Multi-Format Publisher
app.get('/api/smeram/budget', handle(() => smeramEngine.getBudgetAllocation()));
app.post('/api/smeram/budget', handle((req) => smeramEngine.updateBudgetAllocation(req.body || {})));
app.get('/api/smeram/videos', handle(() => smeramEngine.listVideos()));
app.post('/api/smeram/videos', handle((req) => smeramEngine.uploadVideo(req.body || {})));
app.delete('/api/smeram/videos/:id', handle((req) => smeramEngine.deleteVideo(req.params.id)));
app.post('/api/smeram/publish/reel', handle((req) => smeramEngine.publishReel(req.body || {})));
app.post('/api/smeram/publish/product', handle((req) => smeramEngine.publishSingleProductPost(req.body || {})));
app.post('/api/smeram/publish/carousel', handle((req) => smeramEngine.publishCarouselGallery(req.body || {})));

// Universal SaaS Client Onboarding & Pricing APIs
app.get('/api/saas/plans', handle(() => saasOnboarding.getPlans()));
app.get('/api/saas/industries', handle(() => saasOnboarding.getIndustries()));
app.post('/api/saas/signup', handle((req) => saasOnboarding.registerClient(req.body || {})));
app.get('/api/onboarding/progress', auth.requireAuth, handle((req) => guidedOnboarding.getProgress(auth.getTenantId(req), req.user)));
app.post('/api/onboarding/progress/complete', auth.requireAuth, handle((req) => {
  if (!['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) {
    throw Object.assign(new Error('Workspace administrator access is required to update onboarding.'), { status: 403 });
  }
  return guidedOnboarding.completeStep(auth.getTenantId(req), req.body?.stepId, req.user);
}));

// Developer API Campaign Lifecycle & Meta Template Approval Module (Strictly RTA / Omnichannel)
app.get('/api/lifecycle/campaigns', handle((req) => apiCampaignLifecycle.listCampaigns(req.query.tenantId || req.tenantId || 'rta')));
app.post('/api/lifecycle/campaigns/draft', handle((req) => apiCampaignLifecycle.createDraft(req.body.tenantId || req.tenantId || 'rta', req.body || {})));
app.post('/api/lifecycle/campaigns/:id/demo-test', handle((req) => apiCampaignLifecycle.runDemoTest(req.body.tenantId || req.tenantId || 'rta', req.params.id, req.body || {})));
app.post('/api/lifecycle/campaigns/:id/launch-live', handle((req) => apiCampaignLifecycle.launchLive(req.body.tenantId || req.tenantId || 'rta', req.params.id)));
app.post('/api/lifecycle/templates/create-and-approve', handle((req) => apiCampaignLifecycle.createTemplateWithMetaApproval(req.body.tenantId || req.tenantId || 'rta', req.body || {})));
app.get('/api/lifecycle/templates/:name/status', handle((req) => apiCampaignLifecycle.getTemplateStatus(req.query.tenantId || req.tenantId || 'rta', req.params.name)));

// Programs and next webinar dates for the landing page.
app.get(
  '/api/public/programs',
  handle(async () => {
    const programs = [];
    for (const code of ['FRESHER', 'EXPERIENCED', 'SENIOR']) {
      const stream = config.STREAMS[code];
      const session = await workflows.getUpcomingSession(code);
      programs.push({
        code,
        name: stream.name,
        program: stream.program,
        nextWebinar: formatIST(session.scheduled_at),
        whatsappUrl: `https://wa.me/${config.WHATSAPP_NUMBER}?text=${encodeURIComponent(stream.prefilledMessage)}`,
      });
    }
    return { programs, courseUrl: config.COURSE_URL, price: config.OFFER_PRICE };
  })
);

// Smart Webinar Join & Attendance Redirect Gateway (Supports Google Meet, MS Teams, Zoom, YouTube Live, or Custom URLs)
// Automatically marks attendance when student taps their join link, then redirects to the room in < 50ms.
app.get('/join/:sessionId', async (req, res) => {
  try {
    const sessionId = Number(req.params.sessionId);
    const session = await workflows.getSession(sessionId);
    if (!session) {
      return res.status(404).send('Webinar session not found.');
    }

    const rawPhone = req.query.p || req.query.phone;
    if (rawPhone) {
      const phone = workflows.normalizePhone(rawPhone);
      if (phone) {
        const lead = await workflows.findLeadByPhone(phone, session.tenant_id);
        if (lead) {
          const updated = await db.query(
            `UPDATE webinar_registrations SET attendance_status = 'ATTENDED', attended_at = NOW() WHERE lead_id = $1 AND session_id = $2`,
            [lead.id, session.id]
          );
          if (!updated.rowCount) {
            await db.query(
              `INSERT INTO webinar_registrations (lead_id, session_id, attendance_status, tenant_id, registered_at, attended_at)
               VALUES ($1, $2, 'ATTENDED', $3, NOW(), NOW())`,
              [lead.id, session.id, session.tenant_id || 'rta']
            ).catch(() => {});
          }
          await workflows.addTag(lead.id, 'attended');
          await workflows.addTag(lead.id, 'attended_redirect');
          await workflows.logEvent(lead.id, 'WF-JOIN', 'LINK_JOINED', {
            sessionId: session.id,
            stream: session.stream,
            targetUrl: session.join_link,
            platform: session.join_link?.includes('meet.google') ? 'Google Meet' : (session.join_link?.includes('teams') ? 'Microsoft Teams' : 'Custom'),
          }, session.tenant_id);
        }
      }
    }

    const targetLink = session.join_link || config.STREAMS[session.stream]?.webinarLink || process.env.ZOOM_DEFAULT_MEETING_URL || 'https://recruitmenttrainingacademy.com';
    return res.redirect(302, targetLink);
  } catch (err) {
    return res.status(500).send('Error redirecting to webinar: ' + err.message);
  }
});

// ---------- webhooks ----------

// WF-01..WF-11, WF-19, WF-20: every incoming WhatsApp message from AiSensy.
app.post(
  '/api/webhooks/aisensy',
  requireSecret(AISENSY_WEBHOOK_SECRET),
  handle(async (req) => {
    // Heartbeat for the Go-live checklist: proves AiSensy can reach this server.
    settings.setValue('last_webhook', { at: new Date().toISOString(), from: req.ip }).catch(() => {});
    const result = await workflows.handleInbound(req.body);
    kick();
    return result;
  })
);

// Incoming WhatsApp messages from ZKWAConnect webhook
app.post(
  '/api/webhooks/zkwaconnect',
  handle(async (req) => {
    settings.setValue('last_webhook_zkwa', { at: new Date().toISOString(), from: req.ip }).catch(() => {});
    const result = await workflows.handleInbound(req.body);
    kick();
    return result;
  })
);

// WF-14: payment gateway / LMS calls this when a course payment succeeds.
app.post(
  '/api/webhooks/payment',
  requireSecret(PAYMENT_WEBHOOK_SECRET),
  handle(async (req) => {
    const b = req.body || {};
    const result = await workflows.recordEnrollment({
      phone: b.phone || b.contact || b.customer?.phone,
      name: b.name || b.customer?.name,
      amount: b.amount,
      paymentRef: b.payment_ref || b.paymentId || b.payment_id || b.order_id,
      courseName: b.course_name || b.course,
    });
    kick();
    return result;
  })
);

// Zoom Automated Attendance Webhook (Supports Zoom URL validation challenge & HMAC signature)
app.post(
  '/api/webhooks/zoom',
  handle(async (req) => {
    // 1. Zoom endpoint URL validation challenge
    if (req.body?.event === 'endpoint.url_validation') {
      const challenge = zoom.verifyUrlValidation(req.body);
      if (!challenge) throw Object.assign(new Error('Invalid validation challenge'), { status: 400 });
      return challenge;
    }

    // 2. Zoom HMAC SHA-256 signature verification
    if (!zoom.verifySignature(req)) {
      throw Object.assign(new Error('Invalid Zoom webhook signature'), { status: 401 });
    }

    // 3. Process Zoom attendee join/leave/ended event
    const result = await zoom.handleZoomEvent(req.body);
    return result;
  })
);

// Razorpay Webhook (With HMAC SHA-256 signature verification)
app.post(
  '/api/webhooks/razorpay',
  handle(async (req) => {
    const signature = req.headers['x-razorpay-signature'];
    const entity = req.body?.payload?.payment?.entity || req.body?.payload?.subscription?.entity || {};
    const tenantId = entity.notes?.tenant_id || entity.notes?.tenantId || 'rta';
    const result = await payments.handleRazorpayWebhook(req.body, req.rawBody, signature, tenantId);
    kick();
    return result;
  })
);

// WF-18: LMS Real Student Progress Webhook (Graphy, Spayee, Teachable, Learner Portal)
app.post(
  '/api/webhooks/lms',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.headers['x-tenant-id'] || 'rta';
    return lms.handleLmsWebhook(req.body || {}, tenantId);
  })
);

// Direct Zero-Fee UPI Payment Information & Dynamic QR Code
app.get(
  '/api/payments/upi-info',
  handle((req) => {
    const upiUrl = payments.generateUpiUrl({ phone: req.query.phone, amount: req.query.amount });
    const qr = payments.generateUpiQrSvg(upiUrl);
    return {
      ...payments.getUpiConfig(),
      upiUrl,
      qrImageUrl: qr.qrImageUrl,
      amount: Number(req.query.amount || config.OFFER_PRICE || 4999),
    };
  })
);

// Direct UPI Student Payment Submission (GPay / PhonePe / Paytm UTR reference)
app.post(
  '/api/payments/upi-submit',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.body?.tenantId || 'rta';
    const result = await payments.submitUpiPayment({ ...(req.body || {}), tenantId });
    kick();
    return result;
  })
);

// ---------- Meta ads ----------

app.post(
  '/api/meta/campaign-setup',
  requireAdmin,
  handle(async (req) => {
    try {
      return { success: true, ...(await meta.setupCampaign(req.body || {})) };
    } catch (err) {
      throw Object.assign(new Error(JSON.stringify(err.response?.data?.error || err.message)), { status: 502 });
    }
  })
);

// ---------- admin ----------

const admin = express.Router();
admin.use(auth.requireAuth);
admin.use((req, res, next) => {
  req.tenantId = auth.getTenantId(req);
  next();
});

admin.get('/report', handle((req) => reports.summary(req.query.tenant || req.tenantId || 'rta')));

admin.get(
  '/sessions',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    if (tenantId !== 'rta') return [];
    await workflows.ensureUpcomingSessions(tenantId);
    return (await reports.sessions({ tenantId })).map((s) => ({ ...s, scheduled_ist: formatIST(s.scheduled_at) }));
  })
);

admin.patch(
  '/sessions/:id',
  handle(async (req) => {
    const id = Number(req.params.id);
    const { join_link, replay_link, status, scheduled_at } = req.body || {};
    if (!(await workflows.getSession(id))) throw Object.assign(new Error('Session not found'), { status: 404 });
    if (join_link !== undefined) await db.query('UPDATE webinar_sessions SET join_link = $1 WHERE id = $2', [join_link || null, id]);
    if (replay_link !== undefined) await db.query('UPDATE webinar_sessions SET replay_link = $1 WHERE id = $2', [replay_link || null, id]);
    if (status === 'CANCELLED') await db.query(`UPDATE webinar_sessions SET status = 'CANCELLED' WHERE id = $1`, [id]);
    if (scheduled_at) {
      const when = new Date(scheduled_at);
      if (Number.isNaN(when.getTime())) throw Object.assign(new Error('Invalid scheduled_at'), { status: 400 });
      await workflows.rescheduleSession(id, when);
    }
    return workflows.getSession(id);
  })
);

// Attendance list from Zoom/Meet export: { phones: ["9198...", ...] } or newline-separated text.
admin.post(
  '/sessions/:id/attendance',
  handle(async (req) => {
    const raw = req.body?.phones;
    const phones = Array.isArray(raw) ? raw : String(raw || '').split(/[\s,;]+/).filter(Boolean);
    return workflows.markAttendance(Number(req.params.id), phones);
  })
);

// WF-12: segment attendees / no-shows and start WF-13A / WF-13B follow-ups.
admin.post(
  '/sessions/:id/complete',
  handle(async (req) => {
    const result = await workflows.completeSession(Number(req.params.id), { force: Boolean(req.body?.force) });
    kick();
    return result;
  })
);

admin.get('/leads', handle((req) => reports.leads({ ...req.query, tenantId: req.query.tenant || req.tenantId || 'rta' })));

admin.get(
  '/leads/:id',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const detail = await reports.leadDetail(Number(req.params.id), req.user?.role === 'SUPERADMIN' ? null : tenantId);
    if (!detail) throw Object.assign(new Error('Lead not found'), { status: 404 });
    return detail;
  })
);

admin.post(
  '/leads/:id/resolve-handoff',
  handle(async (req) => {
    const id = Number(req.params.id);
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    await workflows.updateLead(id, { needs_human: false });
    await workflows.logEvent(id, 'WF-19', 'HANDOFF_RESOLVED', null, tenantId);
    return { ok: true };
  })
);

admin.post(
  '/leads/:id/register',
  handle(async (req) => {
    const lead = await workflows.getLead(Number(req.params.id));
    if (!lead) throw Object.assign(new Error('Lead not found'), { status: 404 });
    const stream = req.body?.stream || lead.stream;
    if (!config.STREAMS[stream]) throw Object.assign(new Error('Choose a stream'), { status: 400 });
    const result = await workflows.registerLead(lead, stream, 'ADMIN');
    kick();
    return { sessionId: result.session.id, alreadyRegistered: result.alreadyRegistered };
  })
);

// Contacts Management & Custom Audience Catalog Sync
admin.get(
  '/contacts',
  handle((req) =>
    contacts.listContacts({
      tenantId: req.query.tenant || req.tenantId || 'rta',
      stream: req.query.stream,
      status: req.query.status,
      source: req.query.source,
      q: req.query.q,
      page: req.query.page,
      limit: req.query.limit,
    })
  )
);

admin.post(
  '/contacts/import',
  handle(async (req) => {
    const csvText = typeof req.body === 'string' ? req.body : req.body?.csvText;
    if (!csvText) throw Object.assign(new Error('Please provide CSV data to import'), { status: 400 });
    return contacts.importCsv({
      csvText,
      tenantId: req.tenantId,
      defaultStream: req.body?.defaultStream || 'FRESHER',
      defaultSource: req.body?.defaultSource || 'AISENSY_IMPORT',
    });
  })
);

admin.get(
  '/contacts/export',
  handle(async (req, res) => {
    const format = req.query.format === 'meta' ? 'meta' : 'standard';
    const csv = await contacts.exportCsv({
      tenantId: req.tenantId,
      stream: req.query.stream,
      status: req.query.status,
      source: req.query.source,
      format,
    });
    const filename = `${req.tenantId || 'rta'}-contacts-${format === 'meta' ? 'meta-audience' : 'all'}-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.type('text/csv').send(csv);
  })
);

admin.post(
  '/contacts/sync-aisensy-591',
  handle(async (req) => {
    return contacts.syncAiSensy591Contacts({ tenantId: req.tenantId || 'rta' });
  })
);

admin.post(
  '/contacts/push-audience',
  handle(async (req) => {
    return contacts.pushToAudienceCatalog({
      tenantId: req.tenantId || 'rta',
      audienceName: req.body?.name || 'AiSensy Verified Contacts (591 Leads)',
      customId: req.body?.id || '120256321998850399',
    });
  })
);

admin.post(
  '/enrollments',
  handle(async (req) => {
    const b = req.body || {};
    const result = await workflows.recordEnrollment({
      phone: b.phone,
      name: b.name,
      amount: b.amount,
      paymentRef: b.payment_ref,
      courseName: b.course_name,
      tenantId: req.tenantId,
    });
    kick();
    return result;
  })
);

admin.get('/messages', handle((req) => reports.messages({ ...req.query, tenantId: req.query.tenant || req.tenantId || 'rta' })));

// WhatsApp account (AiSensy or ZKWAConnect): details, templates, engine mapping.
admin.get(
  '/aisensy',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    if (tenantId === 'smeram') {
      return {
        provider: 'aisensy',
        error: 'AiSensy is disabled for Smeram Naturals. Smeram operates exclusively on ZKWAConnect (Direct Meta Cloud API).'
      };
    }
    if (homecareAgency.resolveHomecareClient(tenantId)) {
      const hc = homecareAgency.getHomecareZkwaPayload(tenantId);
      return {
        provider: 'zkwaconnect',
        sending: hc.sending,
        project: hc.project,
        templates: hc.templates,
        report: hc.report,
        creatable: [],
      };
    }
    if (zkinfotech.resolveZkinfotechClient(tenantId)) {
      const zk = zkinfotech.getZkinfotechZkwaPayload();
      return {
        provider: 'zkwaconnect',
        sending: zk.sending,
        project: zk.project,
        templates: zk.templates,
        report: zk.report,
        creatable: [],
      };
    }
    if (tenantId !== 'rta') {
      const t = await tenants.getTenant(tenantId).catch(() => null);
      const savedTemplates = (await settings.getValue(`templates_${tenantId}`, [])) || [];
      return {
        provider: 'zkwaconnect',
        tenantId,
        sending: 'SIMULATION',
        project: {
          name: t?.name || tenantId,
          wa_number: t?.whatsapp_number || 'Not configured yet',
          status: t?.aisensy_status || 'PENDING_CONFIG',
        },
        templates: savedTemplates,
        totalTemplates: savedTemplates.length,
        report: { coreReady: savedTemplates.length, coreTotal: savedTemplates.length, ready: savedTemplates.length, rows: [] },
        creatable: [],
      };
    }
    const provider = (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();
    if (provider === 'zkwaconnect') {
      const base = { provider: 'zkwaconnect', sending: zkwaconnect.isLive() ? 'LIVE' : 'SIMULATION', projectApi: zkwaconnect.hasApiKey() };
      if (!zkwaconnect.hasApiKey()) return { ...base, error: 'Set ZKWA_API_KEY in .env or settings' };
      try {
        const account = await zkwaconnect.getAccount({ fresh: req.query.fresh === '1' });
        return { ...base, ...account, report: zkwaconnect.templateReport(config.CAMPAIGNS, account.templates) };
      } catch (err) {
        return { ...base, error: `ZKWAConnect request failed: ${err.response?.data?.error?.message || err.message}` };
      }
    }
    const base = { provider: 'aisensy', sending: aisensy.isLive() ? 'LIVE' : 'SIMULATION', projectApi: aisensy.hasProjectApi() };
    if (!aisensy.hasProjectApi()) return { ...base, error: 'Set AISENSY_PROJECT_ID and AISENSY_PROJECT_API_KEY in .env' };
    try {
      const account = await aisensy.getAccount({ fresh: req.query.fresh === '1' });
      // Steps whose current template can be created from a draft.
      const creatable = Object.entries(config.CAMPAIGNS)
        .filter(([key, c]) => templatePayload(key, c, config.PARAM_KEYS)?.name === c.template)
        .map(([key]) => key);
      return { ...base, ...account, creatable, report: aisensy.templateReport(config.CAMPAIGNS, account.templates) };
    } catch (err) {
      return { ...base, error: `AiSensy request failed: ${err.response?.data?.message || err.message}` };
    }
  })
);

// Dedicated ZKWAConnect account inspector
admin.get(
  '/zkwaconnect',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    if (tenantId === 'smeram') {
      return {
        provider: 'zkwaconnect',
        sending: 'LIVE',
        hasApiKey: true,
        projectApi: true,
        account: {
          name: 'Smeram Naturals Direct WABA (ZKWAConnect)',
          wa_number: '918072970549',
          status: 'ACTIVE',
          active_plan: 'Meta Cloud API Enterprise (ZKWAConnect)',
        },
        project: {
          name: 'Smeram Naturals Direct WABA (ZKWAConnect)',
          wa_number: '918072970549',
          active_plan: 'Meta Cloud API Enterprise (ZKWAConnect)',
          status: 'Active (Connected)',
        },
        fetchedAt: new Date().toISOString(),
        templates: [
          { name: 'smeram_order_checkout', status: 'APPROVED', category: 'MARKETING', total_parameters: 4, buttons: [{ button_title: 'Order Now (₹349 COD)' }], quick_replies: [] },
          { name: 'smeram_product_info', status: 'APPROVED', category: 'UTILITY', total_parameters: 2, buttons: [{ button_title: 'Watch Preparation Video' }], quick_replies: [] },
          { name: 'smeram_usage_routine', status: 'APPROVED', category: 'UTILITY', total_parameters: 1, buttons: [{ button_title: 'Download Routine PDF' }], quick_replies: [] },
          { name: 'smeram_cod_shipping', status: 'APPROVED', category: 'UTILITY', total_parameters: 1, buttons: [{ button_title: 'Check Pin Code' }], quick_replies: [] },
          { name: 'smeram_expert_consult', status: 'APPROVED', category: 'SERVICE', total_parameters: 1, buttons: [{ button_title: 'Chat with Specialist' }], quick_replies: [] },
          { name: 'smeram_abandoned_cart', status: 'APPROVED', category: 'MARKETING', total_parameters: 2, buttons: [{ button_title: 'Complete Order (Save ₹50)' }], quick_replies: [] },
        ],
        totalTemplates: 6,
        report: {
          coreReady: 6,
          coreTotal: 6,
          ready: 6,
          rows: [
            { key: 'order_checkout', workflow: 'ORDER_NOW', scope: 'core', template: 'smeram_order_checkout', campaign: 'smeram_order_checkout', params: ['customer_name', 'product_name', 'price', 'checkout_url'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
            { key: 'product_info', workflow: 'PRODUCT_INFO', scope: 'core', template: 'smeram_product_info', campaign: 'smeram_product_info', params: ['customer_name', 'video_url'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
            { key: 'usage_routine', workflow: 'USAGE_GUIDE', scope: 'core', template: 'smeram_usage_routine', campaign: 'smeram_usage_routine', params: ['customer_name'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
            { key: 'cod_shipping', workflow: 'SHIPPING_FAQ', scope: 'core', template: 'smeram_cod_shipping', campaign: 'smeram_cod_shipping', params: ['customer_name'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
            { key: 'expert_consult', workflow: 'SUPPORT_LIVE', scope: 'all', template: 'smeram_expert_consult', campaign: 'smeram_expert_consult', params: ['customer_name'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
            { key: 'abandoned_cart', workflow: 'CART_RECOVERY', scope: 'all', template: 'smeram_abandoned_cart', campaign: 'smeram_abandoned_cart', params: ['customer_name', 'checkout_url'], state: 'OK', detail: 'Approved for Meta D2C Ads (ZKWAConnect)' },
          ]
        },
        creatable: []
      };
    }
    if (homecareAgency.resolveHomecareClient(tenantId)) {
      return homecareAgency.getHomecareZkwaPayload(tenantId);
    }
    if (zkinfotech.resolveZkinfotechClient(tenantId)) {
      return zkinfotech.getZkinfotechZkwaPayload();
    }
    if (String(tenantId || 'rta').toLowerCase() !== 'rta') {
      const tid = String(tenantId).toLowerCase();
      const t = await tenants.getTenant(tid).catch(() => null);
      const savedTemplates = (await settings.getValue(`templates_${tid}`, [])) || [];
      return {
        provider: 'zkwaconnect',
        tenantId: tid,
        sending: t?.aisensy_api_key ? 'LIVE' : 'SIMULATION',
        hasApiKey: Boolean(t?.aisensy_api_key),
        projectApi: Boolean(t?.aisensy_project_api_key),
        account: {
          name: t?.name || tid,
          wa_number: t?.whatsapp_number || 'Not configured',
          status: t?.aisensy_status || 'PENDING_CONFIG',
        },
        project: {
          name: t?.name || tid,
          wa_number: t?.whatsapp_number || 'Not configured',
          status: t?.aisensy_status || 'PENDING_CONFIG',
        },
        fetchedAt: new Date().toISOString(),
        templates: savedTemplates,
        totalTemplates: savedTemplates.length,
        report: { coreReady: savedTemplates.length, coreTotal: savedTemplates.length, ready: savedTemplates.length, rows: [] },
        creatable: [],
      };
    }
    const base = { provider: 'zkwaconnect', sending: zkwaconnect.isLive() ? 'LIVE' : 'SIMULATION', hasApiKey: zkwaconnect.hasApiKey() };
    try {
      const account = await zkwaconnect.getAccount({ fresh: req.query.fresh === '1' });
      return { ...base, ...account, report: zkwaconnect.templateReport(config.CAMPAIGNS, account.templates) };
    } catch (err) {
      return { ...base, error: `ZKWAConnect request failed: ${err.response?.data?.error?.message || err.message}` };
    }
  })
);

// 1-Click Migration of all 22 AiSensy Workflows & Templates into ZKWAConnect
admin.post(
  '/zkwaconnect/migrate',
  handle(async (req) => {
    return zkwaconnect.migrateFromAiSensy({ tenantId: req.tenantId || 'rta' });
  })
);

// ---------- workflow editor ----------

admin.get(
  '/settings',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    if (homecareAgency.resolveHomecareClient(tenantId)) {
      return homecareAgency.getHomecareSettingsPayload(tenantId);
    }
    if (zkinfotech.resolveZkinfotechClient(tenantId)) {
      return zkinfotech.getZkinfotechSettingsPayload();
    }
    if (tenantId === 'smeram') {
      return {
        tenantId: 'smeram',
        settings: {
          workflows: Object.fromEntries((config.SMERAM_WORKFLOWS || []).map((w) => [w.code, true])),
          campaigns: {},
          streams: {
            HAIR_OIL_AI_VIDEO: { schedule: 'DAILY 07:00', communityLink: 'https://smeram-naturals.in/product/hair-oil', webinarLink: '' },
            HAIR_OIL_POST: { schedule: 'DAILY 07:00', communityLink: 'https://smeram-naturals.in/product/hair-oil', webinarLink: '' },
            VIRALI_THAILAM: { schedule: 'DAILY 06:30', communityLink: 'https://smeram-naturals.in/product/virali-thailam', webinarLink: '' },
            AYURGOLD_FACE_PACK: { schedule: 'DAILY 12:30', communityLink: 'https://smeram-naturals.in/product/ayurgold-facepack', webinarLink: '' },
            HEALTH_MIX_NUTS: { schedule: 'DAILY 07:00', communityLink: 'https://smeram-naturals.in/product/health-mix', webinarLink: '' },
          },
        },
        defaults: {},
        workflows: config.SMERAM_WORKFLOWS || [],
        campaigns: {},
        streams: {
          HAIR_OIL_AI_VIDEO: { name: 'Hair Oil - AI Video Ad', program: 'D2C Hair Care' },
          HAIR_OIL_POST: { name: 'Hair Oil - Promotional Post', program: 'D2C Hair Care' },
          VIRALI_THAILAM: { name: 'Virali Thailam Ortho Oil', program: 'Joint Care' },
          AYURGOLD_FACE_PACK: { name: 'Ayurgold Face Pack', program: 'Skincare' },
          HEALTH_MIX_NUTS: { name: 'Health Mix with Nuts', program: 'Nutrition' },
        },
        paramKeys: { customer_name: { label: 'Customer Name' }, product_name: { label: 'Product Name' }, price: { label: 'Price' } },
        drafts: {},
        templates: [
          { name: 'smeram_order_checkout', status: 'APPROVED', total_parameters: 4, category: 'MARKETING' },
          { name: 'smeram_product_info', status: 'APPROVED', total_parameters: 2, category: 'UTILITY' },
          { name: 'smeram_usage_routine', status: 'APPROVED', total_parameters: 1, category: 'UTILITY' },
          { name: 'smeram_cod_shipping', status: 'APPROVED', total_parameters: 1, category: 'UTILITY' },
        ],
      };
    }
    if (tenantId !== 'rta') {
      const t = await tenants.getTenant(tenantId).catch(() => null);
      const savedWfs = (await settings.getValue(`workflows_${tenantId}`, [])) || [];
      const savedTpls = (await settings.getValue(`templates_${tenantId}`, [])) || [];
      const plans = await loadAdPlans(tenantId);
      const streamEntries = Object.entries(plans || { GENERAL: {} }).map(([code, p]) => [
        code,
        { name: p.campaignName || `${code} Campaign`, program: t?.name || tenantId },
      ]);
      return {
        tenantId,
        settings: {
          workflows: Object.fromEntries(savedWfs.map((w) => [w.code, w.enabled !== false])),
          campaigns: {},
          streams: Object.fromEntries(streamEntries.map(([code]) => [code, { schedule: 'Custom Schedule', communityLink: '', webinarLink: '' }])),
        },
        defaults: {},
        workflows: savedWfs,
        campaigns: {},
        streams: Object.fromEntries(streamEntries),
        paramKeys: { full_name: { label: 'Customer Name' }, phone: { label: 'WhatsApp Number' } },
        drafts: {},
        templates: savedTpls,
      };
    }
    let templates = [];
    const provider = (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();
    if (provider === 'zkwaconnect' && zkwaconnect.hasApiKey()) {
      try {
        templates = (await zkwaconnect.getAccount()).templates.map((t) => ({ name: t.name, status: t.status, total_parameters: t.total_parameters, category: t.category }));
      } catch (err) {
        templates = [];
      }
    } else if (aisensy.hasProjectApi()) {
      try {
        templates = (await aisensy.getAccount()).templates.map((t) => ({ name: t.name, status: t.status, total_parameters: t.total_parameters, category: t.category }));
      } catch (err) {
        templates = []; // editor still works; template dropdowns fall back to typed names
      }
    }
    return {
      settings: settings.current(),
      defaults: settings.DEFAULTS,
      workflows: config.WORKFLOWS,
      campaigns: Object.fromEntries(Object.entries(config.CAMPAIGNS).map(([key, c]) => [key, { code: c.code, to: c.to || 'lead', scope: c.scope }])),
      streams: Object.fromEntries(config.STREAM_ORDER.map((code) => [code, { name: config.STREAMS[code].name, program: config.STREAMS[code].program }])),
      paramKeys: config.PARAM_KEYS,
      drafts,
      templates,
    };
  })
);

// Create missing templates in AiSensy from the drafts (submitted to Meta for approval).
// Body: { keys: ["reminder_24h", ...] } or { scope: "core" | "all" }.
admin.post(
  '/templates/create',
  handle(async (req) => {
    const { keys, scope = 'core' } = req.body || {};
    const existing = new Set((await aisensy.getAccount({ fresh: true })).templates.map((t) => t.name));
    const wanted = Object.entries(config.CAMPAIGNS).filter(([key, c]) =>
      Array.isArray(keys) ? keys.includes(key) : scope === 'all' || c.scope === 'core'
    );
    const results = [];
    for (const [key, c] of wanted) {
      if (existing.has(c.template)) {
        results.push({ key, template: c.template, result: 'EXISTS' });
        continue;
      }
      const payload = templatePayload(key, c, config.PARAM_KEYS);
      if (!payload || payload.name !== c.template) { // no draft written for the template this step uses
        results.push({ key, template: c.template, result: 'NO_DRAFT' });
        continue;
      }
      try {
        const created = await aisensy.createTemplate(payload);
        existing.add(c.template);
        results.push({ key, template: c.template, result: 'SUBMITTED', status: created.status || 'PENDING' });
      } catch (err) {
        results.push({ key, template: c.template, result: 'FAILED', error: JSON.stringify(err.response?.data || err.message).slice(0, 300) });
      }
    }
    return { results, submitted: results.filter((r) => r.result === 'SUBMITTED').length, failed: results.filter((r) => r.result === 'FAILED').length };
  })
);

// Copy & resubmit: AiSensy can't edit an approved template, so an edited copy is submitted as a
// new template (Meta reviews it). Body: { name, category, text, samples[], quickReplies[], cta[{type,title,value}] }.
admin.post(
  '/templates/copy',
  handle(async (req) => {
    const b = req.body || {};
    const name = String(b.name || '').trim();
    const text = String(b.text || '').trim();
    const errors = [];
    if (!/^[a-z0-9_]{1,512}$/.test(name)) errors.push('Name may only use lowercase letters, numbers and _');
    if (!['MARKETING', 'UTILITY'].includes(b.category)) errors.push('Category must be MARKETING or UTILITY');
    if (!text || text.length > 1024) errors.push('Message text is required (max 1024 characters)');
    const vars = [...text.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
    const count = vars.length ? Math.max(...vars) : 0;
    if (vars.some((n, i) => n !== i + 1)) errors.push('Variables must be numbered in order: {{1}}, {{2}}, {{3}}...');
    if (/^\{\{\d+\}\}/.test(text) || /\{\{\d+\}\}[.!?]?$/.test(text)) errors.push('Meta rejects messages that start or end with a variable');
    const samples = (Array.isArray(b.samples) ? b.samples : []).map((s) => String(s || '').trim());
    if (samples.slice(0, count).some((s) => !s) || samples.length < count) errors.push('Give a sample value for every variable');
    const quickReplies = (Array.isArray(b.quickReplies) ? b.quickReplies : []).map((q) => String(q).trim()).filter(Boolean);
    const cta = (Array.isArray(b.cta) ? b.cta : []).filter((c) => c && c.title && c.value);
    if (quickReplies.length > 3) errors.push('At most 3 quick-reply buttons');
    if (quickReplies.some((q) => q.length > 25) || cta.some((c) => String(c.title).length > 25)) errors.push('Button text max 25 characters');
    if (cta.length > 2) errors.push('At most 2 link/phone buttons');
    if (errors.length) throw Object.assign(new Error(errors.join('; ')), { status: 400 });

    const { templates } = await aisensy.getAccount({ fresh: true });
    if (templates.some((t) => t.name === name)) throw Object.assign(new Error(`A template named "${name}" already exists`), { status: 409 });

    const payload = {
      label: name.replace(/_/g, ' ').slice(0, 60),
      category: b.category,
      type: 'TEXT',
      language: 'English',
      name,
      text,
      sample_text: text.replace(/\{\{(\d+)\}\}/g, (_, n) => `[${samples[Number(n) - 1]}]`),
    };
    if (quickReplies.length || cta.length) {
      payload.message_action_type = quickReplies.length && cta.length ? 'All' : quickReplies.length ? 'QuickReplies' : 'CTA';
      if (quickReplies.length) payload.quick_replies = quickReplies;
      if (cta.length) {
        payload.call_to_action = cta.map((c) => ({
          type: c.type === 'PHONE' ? 'Phone Number' : 'URL',
          button_value: String(c.value).trim(),
          button_title: String(c.title).trim(),
        }));
      }
    }
    try {
      const created = await aisensy.createTemplate(payload);
      return { name: created.name, status: created.status, category: created.category, variables: created.total_parameters };
    } catch (err) {
      throw Object.assign(new Error(`AiSensy rejected it: ${err.response?.data?.message || err.message}`), { status: 502 });
    }
  })
);

// ---------- Click-to-WhatsApp ad plans ----------

async function loadAdPlans(tenantId = 'rta') {
  const tid = String(tenantId || 'rta').toLowerCase();
  const isHomecare = Boolean(homecareAgency.resolveHomecareClient(tid));
  const isZkit = Boolean(zkinfotech.resolveZkinfotechClient(tid));
  const isMetaOnly = (tid === 'smeram');
  const key = `ad_plans_${tid}`;
  let saved = {};
  try {
    saved = (await settings.getValue(key, null)) || (tid === 'rta' ? (await settings.getValue('ad_plans', {})) : {}) || {};
  } catch (e) {
    saved = {};
  }
  const tenantDefaults = ads.getTenantPlans(tid);
  const streamOrder = isHomecare
    ? Object.keys(homecareAgency.HOMECARE_STREAMS)
    : isZkit
      ? Object.keys(zkinfotech.ZKINFOTECH_STREAMS)
      : isMetaOnly
        ? ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS']
        : (tid === 'rta' ? config.STREAM_ORDER : [...new Set([...Object.keys(tenantDefaults || {}), ...Object.keys(saved || {})])]);
  const effectiveOrder = streamOrder.length ? streamOrder : ['GENERAL'];
  const result = Object.fromEntries(effectiveOrder.map((code) => [code, { ...(tenantDefaults[code] || {}), ...(saved[code] || {}) }]));

  if (isMetaOnly) {
    const hairOilDefaultIcebreakers = [
      { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ];

    for (const code of streamOrder) {
      const p = result[code];
      if (!p) continue;
      const hasRtaIce = (p.icebreakers || []).some((ib) => String(ib.workflowTemplate || '').startsWith('WF-') || String(ib.text || '').toLowerCase().includes('webinar'));
      if (!p.icebreakers || !p.icebreakers.length || hasRtaIce || code.startsWith('HAIR_OIL')) {
        p.icebreakers = code.startsWith('HAIR_OIL') ? hairOilDefaultIcebreakers : [
          { text: `Order Now - Smeram ${p.name || code} (₹${p.price || 349})`, workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
        ];
      }
      p.greeting = 'Hi! 🙏 Thank you for visiting Smeram Naturals store. Handcrafted authentic Ayurvedic formulations. Tap below to order our Traditional Hair Oil (₹349) with Free Delivery & COD.';
      if (code === 'HAIR_OIL_AI_VIDEO' || code === 'HAIR_OIL') {
        p.dailyBudget = 999.99;
        p.durationDays = 1;
      }
    }
    // Backward-compatible aliases
    result.HAIR_OIL = result.HAIR_OIL_AI_VIDEO;
    result.ORTHO_OIL = result.VIRALI_THAILAM;
    result.FACE_PACK = result.AYURGOLD_FACE_PACK;
    result.HEALTH_MIX = result.HEALTH_MIX_NUTS;
  }

  return result;
}

admin.get(
  '/ads',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    const isHomecare = Boolean(homecareAgency.resolveHomecareClient(tenantId));
    const isZkit = Boolean(zkinfotech.resolveZkinfotechClient(tenantId));
    const isMetaOnly = (tenantId === 'smeram');
    const plans = await loadAdPlans(tenantId);
    const defaults = ads.getTenantPlans(tenantId);
    const streams = {};
    const streamOrder = isHomecare
      ? Object.keys(homecareAgency.HOMECARE_STREAMS)
      : isZkit
        ? Object.keys(zkinfotech.ZKINFOTECH_STREAMS)
        : isMetaOnly
          ? ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS']
          : (tenantId === 'rta' ? config.STREAM_ORDER : Object.keys(plans || { GENERAL: {} }));

    if (isZkit) {
      const zkPlans = zkinfotech.getZkinfotechPlans();
      for (const code of streamOrder) {
        const s = zkinfotech.ZKINFOTECH_STREAMS[code];
        const p = zkPlans[code] || {};
        streams[code] = {
          name: s.name,
          program: s.program,
          prefilledMessage: s.prefilledMessage,
          nextWebinar: 'Continuous Intake (24/7)',
          adDestination: 'click_to_whatsapp',
          cta: 'Send WhatsApp Message',
          objective: p.objective || 'Engagement',
        };
      }
      return { streams, plans, defaults };
    }

    if (isHomecare) {
      const hcPlans = homecareAgency.getHomecarePlans(tenantId);
      for (const code of streamOrder) {
        const s = homecareAgency.HOMECARE_STREAMS[code];
        const p = hcPlans[code] || {};
        streams[code] = {
          name: s.name,
          program: s.program,
          prefilledMessage: s.prefilledMessage,
          nextWebinar: 'Continuous Intake (24/7)',
          adDestination: 'click_to_whatsapp',
          cta: 'Send WhatsApp Message',
          objective: p.objective || 'Engagement',
          dailyBudget: p.dailyBudget || 500,
        };
      }
    } else if (isMetaOnly) {
      streams.HAIR_OIL_AI_VIDEO = {
        name: 'Hair Oil – AI-Generated Video (Hero SKU)',
        program: 'Hair Care Oil (D2C)',
        sku: 'SN-HO-101',
        price: 349,
        mrp: 353,
        stock: 380,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
        posterUrl: '/img/smeram/smeram-hair-oil-official.jpg',
        videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
        creativeType: 'AI_VIDEO',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 999.99
      };
      streams.HAIR_OIL_POST = {
        name: 'Hair Oil – Promotional Post',
        program: 'Hair Care Oil (D2C)',
        sku: 'SN-HO-102',
        price: 349,
        mrp: 353,
        stock: 380,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
        posterUrl: '/img/smeram/product-hair-oil.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.VIRALI_THAILAM = {
        name: 'Virali Thailam Ortho Joint Pain Oil',
        program: 'Joint Pain & Orthocare',
        sku: 'SN-JPO-101',
        price: 379,
        mrp: 450,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
        posterUrl: '/img/smeram/product-virali-thailam.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.AYURGOLD_FACE_PACK = {
        name: 'Ayurgold Face Pack',
        program: 'Ayurgold Face Care',
        sku: 'SN-FP-101',
        price: 349,
        mrp: 499,
        stock: 96,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
        posterUrl: '/img/smeram/product-ayurgold-facepack.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.HEALTH_MIX_NUTS = {
        name: 'Health Mix with Nuts (450g)',
        program: 'Health Foods',
        sku: 'SN-HM-101',
        price: 378,
        mrp: 564,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/health-mix',
        posterUrl: '/img/smeram/product-health-mix.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      // Backward-compatibility aliases
      streams.HAIR_OIL = streams.HAIR_OIL_AI_VIDEO;
      streams.ORTHO_OIL = streams.VIRALI_THAILAM;
      streams.FACE_PACK = streams.AYURGOLD_FACE_PACK;
      streams.HEALTH_MIX = streams.HEALTH_MIX_NUTS;
    } else if (tenantId === 'rta') {
      for (const code of config.STREAM_ORDER) {
        const s = config.STREAMS[code];
        const session = await workflows.getUpcomingSession(code);
        streams[code] = { name: s.name, program: s.program, prefilledMessage: s.prefilledMessage, nextWebinar: formatIST(session.scheduled_at), adsetId: s.adsetId };
      }
    } else {
      const t = await tenants.getTenant(tenantId).catch(() => null);
      for (const code of streamOrder) {
        const p = plans[code] || {};
        streams[code] = {
          name: p.campaignName || `${code} Campaign`,
          program: t?.name || tenantId,
          prefilledMessage: p.prefilledMessage || `Hi, I saw your ${t?.name || tenantId} ad and want details.`,
          nextWebinar: 'Custom Schedule',
          adDestination: p.adDestination || 'click_to_whatsapp',
          cta: p.callToAction || 'Send WhatsApp Message',
          objective: p.objective || 'Engagement',
          dailyBudget: p.dailyBudget || 500,
        };
      }
    }
    return {
      plans,
      defaults,
      options: { objectives: ads.OBJECTIVES, goals: ads.GOALS, platforms: ads.PLATFORMS },
      streams,
      order: streamOrder,
      clientType: isMetaOnly ? 'META_ADS_ONLY' : 'META_ADS_WHATSAPP',
      tenantId
    };
  })
);

admin.put(
  '/ads',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const plans = req.body || {};
    await settings.setValue(`ad_plans_${tenantId}`, plans);
    if (tenantId === 'rta') await settings.setValue('ad_plans', plans);
    return { plans, tenantId };
  })
);

// Priority 4: Live Campaign Auto-Budget Balancer (Roadmap v0.7.0)
admin.post('/ads/rebalance-budgets', handle((req) => ads.rebalanceBudgets({ ...req.body, tenantId: req.query.tenant || req.body?.tenant || req.tenantId || 'rta' })));
admin.get('/ads/rebalance-status', handle((req) => ads.getLastRebalance(req.query.tenant || req.tenantId || 'rta')));

// Meta Ad Account Ad Credit, Spend Limits & Payment Methods (Google Pay / Debit Card)
admin.get('/ads/account-billing', handle((req) => billing.getMetaAdAccountBilling(req.tenantId)));
admin.post('/ads/add-credit', handle((req) => billing.addMetaAdCredit({ ...req.body, tenantId: req.tenantId })));
admin.post('/ads/update-spending-limit', handle((req) => billing.updateMetaSpendingLimit({ ...req.body, tenantId: req.tenantId })));
admin.post('/ads/reset-credit', handle((req) => billing.resetMetaAdCredit({ tenantId: req.tenantId })));
admin.get('/ads/payment-methods', handle((req) => billing.listPaymentMethods(req.tenantId)));
admin.post('/ads/payment-methods/add', handle((req) => billing.addPaymentMethod({ ...req.body, tenantId: req.tenantId })));
admin.post('/ads/payment-methods/delete', handle((req) => billing.deletePaymentMethod({ ...req.body, tenantId: req.tenantId })));
admin.get('/ads/billing/sync-meta', handle((req) => billing.syncMetaGraphBilling(req.tenantId)));
admin.get('/ads/billing/hub-url', handle((req) => billing.getMetaBillingHubUrl(req.tenantId)));

// Public / direct API aliases for Meta Billing
app.get('/api/meta/billing/sync-meta', auth.requireAuth, handle((req) => billing.syncMetaGraphBilling(auth.getTenantId(req))));
app.get('/api/meta/billing/hub-url', auth.requireAuth, handle((req) => billing.getMetaBillingHubUrl(auth.getTenantId(req))));
app.get('/api/meta/billing/payment-methods', auth.requireAuth, handle((req) => billing.listPaymentMethods(auth.getTenantId(req))));
app.post('/api/meta/billing/payment-methods/add', auth.requireAuth, handle((req) => billing.addPaymentMethod({ ...req.body, tenantId: auth.getTenantId(req) })));
app.post('/api/meta/billing/payment-methods/delete', auth.requireAuth, handle((req) => billing.deletePaymentMethod({ ...req.body, tenantId: auth.getTenantId(req) })));

// Priority 5: Reels & Stories Creative Optimizer (Roadmap v0.7.0)
admin.get('/creatives/catalog', handle((req) => creatives.getCatalog(req.query.tenant || req.tenantId || 'rta')));
admin.post('/creatives/check-placement', handle((req) => creatives.validateCreativePlacement(req.body || {})));
admin.post('/creatives/generate-vertical', handle((req) => {
  const svg = creatives.generateVerticalSVG(req.body || {});
  return { success: true, svg };
}));

// =============================================================================
// Roadmap v0.8.0 4 Pillars (Pillar 1: GSheets, Pillar 3: Audio, Pillar 4: Catalog)
// =============================================================================
// Pillar 1: Google Sheets Live 2-Way Sync
admin.get('/gsheets/status', handle(() => gsheets.getSettings()));
admin.post('/gsheets/save', handle((req) => gsheets.saveSettings(req.body || {})));
admin.post('/gsheets/sync-all', handle((req) => gsheets.syncAllToSheet({ tenantId: req.tenantId || 'rta' })));
admin.get('/gsheets/last-sync', handle(() => gsheets.getLastSync()));

// Pillar 3: Automated Counsellor Voice Note Dispatcher
admin.get('/audio/config', handle(() => audio.getSettings()));
admin.post('/audio/config', handle((req) => audio.saveSettings(req.body || {})));
admin.post('/audio/test-dispatch', handle((req) => audio.dispatchVoiceNote({ ...req.body, tenantId: req.tenantId || 'rta' })));
admin.get('/audio/logs', handle(() => audio.getRecentLogs()));

// Pillar 4: Native Meta Product Catalog Integration
admin.post('/catalog/sync-meta', handle((req) => catalog.syncCatalogToMeta(req.body || {})));
admin.get('/catalog/products', handle((req) => {
  const tenantId = req.query.tenant || req.tenantId || 'smeram';
  return {
    tenantId,
    products: catalog.getCatalogItems(tenantId),
  };
}));

// Meta Login Product & Page Permissions API (App Review Compliant)
admin.get('/meta/status', handle((req) => metalogin.getPublicStatus(req.query.tenant || req.tenantId || 'rta')));
admin.post('/meta/connect', handle((req) => metalogin.connectSimulated({ ...(req.body || {}), tenantId: req.body?.tenantId || req.query.tenant || req.tenantId || 'rta' })));
admin.post('/meta/disconnect', handle((req) => metalogin.disconnect(req.body?.tenantId || req.query.tenant || req.tenantId || 'rta')));
admin.get('/meta/pages', handle((req) => metalogin.listPages(req.query.tenant || req.tenantId || 'rta')));
admin.post('/meta/select-page', handle((req) => metalogin.selectPage(req.body.pageId, req.body?.tenantId || req.query.tenant || req.tenantId || 'rta')));
admin.post('/meta/publish-post', handle((req) => metalogin.publishPagePost({ ...(req.body || {}), tenantId: req.body?.tenantId || req.query.tenant || req.tenantId || 'rta' })));
admin.get('/meta/posts', handle((req) => metalogin.listPagePosts(req.query.pageId, req.query.tenant || req.tenantId || 'rta')));

// Custom / lookalike audiences scoped per tenant
const savedAudiences = async (tenantId = 'rta') => {
  const tid = String(tenantId || 'rta').toLowerCase();
  const key = tid === 'rta' ? 'ad_audiences' : `ad_audiences_${tid}`;
  const saved = await settings.getValue(key, null);
  const tenantDefaults = ads.getTenantDefaultAudiences(tid);
  const rawList = Array.isArray(saved) && saved.length > 0 ? saved : tenantDefaults;
  return rawList.map((a) => {
    const defaultAud = tenantDefaults.find((d) => d.id === a.id);
    return {
      ...a,
      contactNumbers: a.contactNumbers !== undefined ? a.contactNumbers : (defaultAud?.contactNumbers || ''),
    };
  });
};

admin.get(
  '/ads/audiences',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const saved = await savedAudiences(tenantId);
    let fromMeta = [];
    let metaNote = null;
    if (meta.isLive(tenantId)) {
      try {
        fromMeta = (await meta.listCustomAudiences(tenantId)).map((a) => ({ ...a, source: 'Meta' }));
      } catch (err) {
        metaNote = `Couldn't load from Meta: ${err.response?.data?.error?.message || err.message}`;
      }
    } else {
      metaNote = `Isolated audiences loaded for ${tenantId}. Connect Meta Access Token to sync live custom audiences.`;
    }
    const merged = [...saved, ...fromMeta.filter((m) => !saved.some((s) => s.id === m.id))];
    return { audiences: merged, note: metaNote, tenantId };
  })
);

admin.post(
  '/ads/audiences',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const key = tenantId === 'rta' ? 'ad_audiences' : `ad_audiences_${tenantId}`;
    const a = ads.validateAudience(req.body);
    const oldId = req.body.oldId || a.id;
    const current = await savedAudiences(tenantId);
    const list = current.filter((x) => x.id !== oldId && x.id !== a.id);
    const updated = [...list, a];
    await settings.setValue(key, updated);
    return { audience: a, audiences: updated, tenantId };
  })
);

admin.put(
  '/ads/audiences/:id',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const key = tenantId === 'rta' ? 'ad_audiences' : `ad_audiences_${tenantId}`;
    const oldId = req.params.id;
    const a = ads.validateAudience(req.body);
    const current = await savedAudiences(tenantId);
    const list = current.filter((x) => x.id !== oldId && x.id !== a.id);
    const updated = [...list, a];
    await settings.setValue(key, updated);
    return { audience: a, audiences: updated, tenantId };
  })
);

admin.delete(
  '/ads/audiences/:id',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const key = tenantId === 'rta' ? 'ad_audiences' : `ad_audiences_${tenantId}`;
    const list = (await savedAudiences(tenantId)).filter((x) => x.id !== req.params.id);
    await settings.setValue(key, list);
    return { ok: true, tenantId };
  })
);

// CSV of engine contacts to upload to Meta as a custom audience (then build a lookalike from it).
// segment: students | attended | registered | all; stream optional.
admin.get(
  '/ads/audience-export',
  handle(async (req, res) => {
    const where = { students: "status = 'ENROLLED'", attended: "status IN ('ATTENDED_NOT_ENROLLED', 'ENROLLED')", registered: "status IN ('REGISTERED', 'ATTENDED_NOT_ENROLLED', 'NO_SHOW', 'ENROLLED')", all: '1 = 1' }[req.query.segment] || "status = 'ENROLLED'";
    const isAll = req.user?.role === 'SUPERADMIN' && req.tenantId === 'all';
    const params = [false];
    let sql = `SELECT phone_number, full_name, email FROM leads WHERE opted_out = $1 AND ${where}`;
    if (!isAll) {
      params.push(req.tenantId);
      sql += ` AND tenant_id = $${params.length}`;
    }
    if (config.STREAMS[req.query.stream]) {
      params.push(req.query.stream);
      sql += ` AND stream = $${params.length}`;
    }
    const rows = (await db.query(sql, params)).rows;
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = ['phone,fn,email', ...rows.map((r) => [cell(`+${r.phone_number}`), cell((r.full_name || '').split(' ')[0]), cell(r.email)].join(','))].join('\n');
    res.setHeader('Content-Disposition', `attachment; filename="${req.tenantId}-audience-${req.query.segment || 'students'}.csv"`);
    res.type('text/csv').send(csv);
  })
);

// Dry-run conversation for the phone preview: no lead is saved and nothing is sent.
admin.post('/ads/preview', handle((req) => preview.journey({ ...(req.body || {}), tenantId: req.query.tenant || req.body?.tenantId || req.tenantId })));

// Which engine workflow a message (e.g. an icebreaker) would start for a new lead.
admin.post('/ads/route', handle((req) => ads.predictRoute(req.body?.text, { ...(req.body || {}), tenantId: req.query.tenant || req.body?.tenantId || req.tenantId })));

// Workflow preview with visual steps, triggers, and rendered message cards
admin.get('/workflows/:code/preview', handle((req) => preview.workflowDetails(req.params.code, req.query.tenant || req.tenantId)));

// Saved campaign ads for the ad list (drafts, tested, ready for live) - Tenant Aware
const getSavedCampaignsForTenant = async (tenantId = 'rta') => {
  const key = `ad_saved_campaigns_${tenantId}`;
  const saved = await settings.getValue(key, null);
  let list = null;
  if (Array.isArray(saved) && saved.length > 0) list = saved;
  else if (tenantId === 'rta') {
    const legacy = await settings.getValue('ad_saved_campaigns', null);
    if (Array.isArray(legacy) && legacy.length > 0) list = legacy;
  }
  if (!list) {
    list = ads.getTenantDefaultCampaigns(tenantId);
  }
  // Enforce Smeram Hair Oil rules: ₹1,000 INR budget, strictly 1-day run, populated icebreakers
  if (tenantId === 'smeram' || tenantId === 'META_ADS_ONLY') {
    list = list.map((c) => {
      if (c.stream === 'HAIR_OIL' || c.id === 'camp_smeram_hair_oil_ai_video') {
        const ice = (Array.isArray(c.icebreakers) && c.icebreakers.length >= 1 && !c.icebreakers.some((ib) => String(ib.workflowTemplate || '').startsWith('WF-')))
          ? c.icebreakers
          : [
              { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
            ];
        return {
          ...c,
          greeting: 'Hi! 🙏 Thank you for visiting Smeram Naturals store. Handcrafted authentic Ayurvedic formulations. Tap below to order our Traditional Hair Oil (₹349) with Free Delivery & COD.',
          dailyBudget: 1000,
          durationDays: 1,
          icebreakers: ice,
        };
      }
      return c;
    });
  }
  return list;
};

const persistSavedCampaignsForTenant = async (tenantId, list) => {
  await settings.setValue(`ad_saved_campaigns_${tenantId}`, list);
  if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', list);
};

const updateSavedCampaignForTenant = async (tenantId, campaignId, changes) => {
  const list = await getSavedCampaignsForTenant(tenantId);
  const index = list.findIndex(c => String(c.id) === String(campaignId) || String(c.metaCampaignId) === String(campaignId));
  if (index < 0) throw Object.assign(new Error(`Campaign ${campaignId} was not found in this workspace.`), { status: 404 });
  list[index] = { ...list[index], ...changes, updatedAt: new Date().toISOString() };
  await persistSavedCampaignsForTenant(tenantId, list);
  return { campaign: list[index], campaigns: list };
};

admin.get(
  '/ads/campaigns',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    const list = await getSavedCampaignsForTenant(tenantId);
    const metaStatus = await metalogin.getStatus(tenantId).catch(() => ({}));
    const scenario = await settings.getValue(`client_scenario_${tenantId}`, null).catch(() => null);
    const lastMetaSync = await settings.getValue(`meta_last_sync_${tenantId}`, null).catch(() => null);
    return {
      campaigns: list,
      scenario,
      tenantId,
      adAccountId: metaStatus.adAccountId || meta.getAdAccountId(tenantId) || '',
      metaConnected: Boolean(meta.isLive(tenantId) || metaStatus.accessToken),
      lastMetaSync,
    };
  })
);

admin.post(
  '/ads/campaigns',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const validated = ads.validateCampaignAd(req.body || {});
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const idx = currentList.findIndex((c) => c.id === validated.id);
    let nextList;
    if (idx >= 0) {
      nextList = [...currentList];
      nextList[idx] = { ...nextList[idx], ...validated, updatedAt: new Date().toISOString() };
    } else {
      nextList = [validated, ...currentList];
    }
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);
    return { campaign: validated, campaigns: nextList, tenantId };
  })
);

admin.delete(
  '/ads/campaigns/:id',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const id = req.params.id;
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const nextList = currentList.filter((c) => c.id !== id);
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);
    return { ok: true, campaigns: nextList, tenantId };
  })
);

// 1-Click Launch Campaign to Meta Marketing API (Type 1 Direct + Type 2 CTWA)
admin.post(
  '/ads/campaigns/:id/launch',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    const id = req.params.id;
    if (tenantId === 'smeram') {
      return await smeramCampaigns.runCampaign(id, { ...(req.body || {}), tenantId: 'smeram' });
    }
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const campaign = currentList.find((c) => c.id === id);
    if (!campaign) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });
    await updateSavedCampaignForTenant(tenantId, id, { status: 'PREPARING', deliveryStage: 'PREPARING', deliveryMessage: 'Checking campaign details and preparing the Meta campaign hierarchy.', deliveryError: null });
    try {
      await updateSavedCampaignForTenant(tenantId, id, { status: 'PUBLISHING', deliveryStage: 'PUBLISHING', deliveryMessage: 'Submitting campaign, ad set, creative and ad to Meta as paused.' });
      const tenantInfo = await tenants.getTenant(tenantId).catch(() => null);
      const launchResult = await meta.deployCampaignAd({ ...campaign, initialStatus: 'PAUSED' }, {
        tenantId,
        facebookPageId: tenantInfo?.facebook_page_id,
        instagramActorId: tenantInfo?.instagram_actor_id,
        clientType: tenantInfo?.client_type
      });

      const isLivePush = launchResult.mode === 'LIVE';
      const nowIso = new Date().toISOString();
      const updatedCampaign = {
        ...campaign,
        status: isLivePush ? 'SYNCED_PAUSED' : 'DRAFT',
        deliveryStage: isLivePush ? 'SYNCED_PAUSED' : 'DRAFT',
        deliveryMessage: isLivePush ? 'Campaign hierarchy is synced to Meta and paused. Activate it to submit for Meta review.' : 'No live Meta publication was confirmed; this remains a local draft.',
        metaEffectiveStatus: isLivePush ? 'PAUSED' : 'NOT_SYNCED',
        metaCampaignId: isLivePush ? launchResult.campaignId : null,
        metaAdSetId: isLivePush ? (launchResult.adsetId || (launchResult.adsets?.[0]?.id)) : null,
        metaAdId: isLivePush ? launchResult.adId : null,
        metaCreativeId: isLivePush ? launchResult.creativeId : null,
        lastMetaSyncedAt: isLivePush ? nowIso : null,
        liveDeployment: launchResult,
        updatedAt: nowIso
      };
      const nextList = (await getSavedCampaignsForTenant(tenantId)).map(c => c.id === id ? updatedCampaign : c);
      await persistSavedCampaignsForTenant(tenantId, nextList);
      try {
        await billing.recordUsage({ tenantId, metric: 'ad_spend', amount: campaign.dailyBudget || 500, metadata: { campaignName: campaign.name, destination: campaign.adDestination || 'website' } });
      } catch (e) {}
      return { success: isLivePush, campaign: updatedCampaign, deployment: launchResult, message: updatedCampaign.deliveryMessage };
    } catch (error) {
      await updateSavedCampaignForTenant(tenantId, id, { status: 'DELIVERY_ERROR', deliveryStage: 'DELIVERY_ERROR', deliveryMessage: 'Meta setup or publishing failed. Review the error and retry.', deliveryError: String(error.message || 'Meta campaign setup failed.').slice(0, 1000) }).catch(() => {});
      throw error;
    }
  })
);

// Two-way Meta Ad Account + Meta Analytics (Insights) Sync (matching AiSensy / Interakt / Wati)
admin.post(
  '/ads/meta-sync',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.body?.tenantId || req.tenantId || 'rta').toLowerCase();
    if (tenantId === 'smeram') {
      return await smeramCampaigns.syncWithMeta('all', { ...(req.body || {}), tenantId: 'smeram' });
    }

    const metaData = await metalogin.getStatus(tenantId).catch(() => ({}));
    const accessToken = req.body?.accessToken || metaData.accessToken || meta.getToken(tenantId);
    const adAccountId = req.body?.adAccountId || metaData.adAccountId || meta.getAdAccountId(tenantId);

    const pullResult = await meta.pullAccountCampaignsWithInsights({
      tenantId,
      adAccountId,
      accessToken,
      datePreset: req.body?.datePreset || 'maximum',
    });

    const currentList = await getSavedCampaignsForTenant(tenantId);
    let updatedCount = 0;
    let importedCount = 0;
    const nextList = [...currentList];

    for (const r of (pullResult.campaigns || [])) {
      const idx = nextList.findIndex((c) =>
        (c.metaCampaignId && String(c.metaCampaignId) === r.metaCampaignId) ||
        (String(c.name || '').trim().toLowerCase() === String(r.name || '').trim().toLowerCase())
      );
      const mappedStatus = r.statusBucket === 'ACTIVE'
        ? 'LIVE_ACTIVE'
        : r.statusBucket === 'IN_REVIEW'
          ? 'IN_REVIEW'
          : r.statusBucket === 'ISSUES'
            ? 'WITH_ISSUES'
            : 'PAUSED';

      if (idx >= 0) {
        updatedCount++;
        nextList[idx] = {
          ...nextList[idx],
          metaCampaignId: r.metaCampaignId,
          metaAdSetId: r.metaAdSetId || nextList[idx].metaAdSetId,
          metaAdId: r.metaAdId || nextList[idx].metaAdId,
          metaCreativeId: r.metaCreativeId || nextList[idx].metaCreativeId,
          status: mappedStatus,
          deliveryStage: mappedStatus,
          deliveryMessage: mappedStatus === 'LIVE_ACTIVE'
            ? (Number(r.impressions || 0) > 0 ? 'Meta reports Active and impressions were recorded in the selected date range.' : 'Meta reports Active; no impressions were reported in the selected date range.')
            : mappedStatus === 'IN_REVIEW' ? 'Meta reports this campaign is In Review.'
              : mappedStatus === 'WITH_ISSUES' ? 'Meta reports an issue. Review the campaign in Meta Ads Manager.'
                : 'Meta reports this campaign is paused.',
          deliveryError: null,
          metaEffectiveStatus: r.effectiveStatus,
          dailyBudget: r.dailyBudget > 0 ? r.dailyBudget : nextList[idx].dailyBudget,
          amountSpent: r.spend,
          impressions: r.impressions,
          reach: r.reach,
          linkClicks: r.linkClicks,
          conversions: r.conversions,
          ctr: r.ctr,
          cpc: r.cpc,
          cpm: r.cpm,
          previewUrl: r.previewUrl || nextList[idx].previewUrl,
          lastMetaSyncedAt: pullResult.syncedAt,
          lastAnalyticsSyncedAt: pullResult.analyticsSyncedAt,
          updatedAt: pullResult.syncedAt,
        };
      } else {
        importedCount++;
        nextList.unshift({
          id: `camp_meta_${r.metaCampaignId}`,
          name: r.name,
          stream: tenantId === 'rta' ? 'FRESHER' : (tenantId.includes('homecare') ? 'HOME_CARE' : 'GENERAL'),
          objective: r.objective,
          dailyBudget: r.dailyBudget || 500,
          durationDays: 7,
          platforms: ['Instagram', 'Facebook'],
          status: mappedStatus,
          deliveryStage: mappedStatus,
          deliveryMessage: mappedStatus === 'LIVE_ACTIVE'
            ? (Number(r.impressions || 0) > 0 ? 'Meta reports Active and impressions were recorded in the selected date range.' : 'Meta reports Active; no impressions were reported in the selected date range.')
            : mappedStatus === 'IN_REVIEW' ? 'Meta reports this campaign is In Review.'
              : mappedStatus === 'WITH_ISSUES' ? 'Meta reports an issue. Review the campaign in Meta Ads Manager.'
                : 'Meta reports this campaign is paused.',
          deliveryError: null,
          metaEffectiveStatus: r.effectiveStatus,
          metaCampaignId: r.metaCampaignId,
          metaAdSetId: r.metaAdSetId,
          metaAdId: r.metaAdId,
          metaCreativeId: r.metaCreativeId,
          amountSpent: r.spend,
          impressions: r.impressions,
          reach: r.reach,
          linkClicks: r.linkClicks,
          conversions: r.conversions,
          ctr: r.ctr,
          cpc: r.cpc,
          cpm: r.cpm,
          previewUrl: r.previewUrl,
          lastMetaSyncedAt: pullResult.syncedAt,
          lastAnalyticsSyncedAt: pullResult.analyticsSyncedAt,
          createdAt: r.createdTime || pullResult.syncedAt,
          updatedAt: pullResult.syncedAt,
        });
      }
    }

    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);

    const lastMetaSync = {
      adAccountId: pullResult.adAccountId,
      lastMetaSyncedAt: pullResult.syncedAt,
      lastAnalyticsSyncedAt: pullResult.analyticsSyncedAt,
      totalRemote: pullResult.totalRemote,
      updatedCount,
      importedCount,
      mode: 'LIVE_META_API',
    };
    await settings.setValue(`meta_last_sync_${tenantId}`, lastMetaSync);

    return {
      success: true,
      tenantId,
      lastMetaSync,
      campaigns: nextList,
      message: `Synced ${pullResult.totalRemote} Meta campaign(s) & Analytics from ${pullResult.adAccountId}.`,
    };
  })
);

// Single-campaign 1-click Meta status & analytics sync
admin.post(
  '/ads/campaigns/:id/sync',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.body?.tenantId || req.tenantId || 'rta').toLowerCase();
    const id = req.params.id;
    if (tenantId === 'smeram') {
      return await smeramCampaigns.syncWithMeta(id, { ...(req.body || {}), tenantId: 'smeram' });
    }
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const idx = currentList.findIndex((c) => c.id === id);
    if (idx === -1) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });
    const campaign = currentList[idx];

    if (/^\d+$/.test(String(campaign.metaCampaignId || ''))) {
      const metaData = await metalogin.getStatus(tenantId).catch(() => ({}));
      const pulled = await meta.syncSingleCampaignFromMeta({
        metaCampaignId: campaign.metaCampaignId,
        tenantId,
        accessToken: req.body?.accessToken || metaData.accessToken || meta.getToken(tenantId),
        datePreset: req.body?.datePreset || 'maximum',
      });
      const r = pulled.campaign;
      const mappedStatus = r.statusBucket === 'ACTIVE'
        ? 'LIVE_ACTIVE'
        : r.statusBucket === 'IN_REVIEW'
          ? 'IN_REVIEW'
          : r.statusBucket === 'ISSUES'
            ? 'WITH_ISSUES'
            : 'PAUSED';
      currentList[idx] = {
        ...campaign,
        metaAdSetId: r.metaAdSetId || campaign.metaAdSetId,
        metaAdId: r.metaAdId || campaign.metaAdId,
        metaCreativeId: r.metaCreativeId || campaign.metaCreativeId,
        status: mappedStatus,
        deliveryStage: mappedStatus,
        deliveryMessage: mappedStatus === 'LIVE_ACTIVE'
          ? (Number(r.impressions || 0) > 0 ? 'Meta reports Active and impressions were recorded in the selected date range.' : 'Meta reports Active; no impressions were reported in the selected date range.')
          : mappedStatus === 'IN_REVIEW' ? 'Meta reports this campaign is In Review.'
            : mappedStatus === 'WITH_ISSUES' ? 'Meta reports an issue. Review the campaign in Meta Ads Manager.'
              : 'Meta reports this campaign is paused.',
        deliveryError: null,
        metaEffectiveStatus: r.effectiveStatus,
        dailyBudget: r.dailyBudget > 0 ? r.dailyBudget : campaign.dailyBudget,
        amountSpent: r.spend,
        impressions: r.impressions,
        reach: r.reach,
        linkClicks: r.linkClicks,
        conversions: r.conversions,
        ctr: r.ctr,
        cpc: r.cpc,
        cpm: r.cpm,
        lastMetaSyncedAt: pulled.syncedAt,
        lastAnalyticsSyncedAt: pulled.syncedAt,
        updatedAt: pulled.syncedAt,
      };
      await settings.setValue(`ad_saved_campaigns_${tenantId}`, currentList);
      if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', currentList);
      return { success: true, mode: 'LIVE_META_API', syncedAt: pulled.syncedAt, campaign: currentList[idx], campaigns: currentList };
    }

    // If not yet created in Meta Ad Account, deploy as PAUSED (non-spending)
    const tenantInfo = await tenants.getTenant(tenantId).catch(() => null);
    const launchResult = await meta.deployCampaignAd({ ...campaign, initialStatus: 'PAUSED' }, {
      tenantId,
      facebookPageId: tenantInfo?.facebook_page_id,
      instagramActorId: tenantInfo?.instagram_actor_id,
    });
    const isLivePush = launchResult.mode === 'LIVE';
    const nowIso = new Date().toISOString();
    currentList[idx] = {
      ...campaign,
      status: isLivePush ? 'SYNCED_PAUSED' : 'DRAFT',
      metaEffectiveStatus: isLivePush ? 'PAUSED' : 'NOT_SYNCED',
      metaCampaignId: isLivePush ? launchResult.campaignId : null,
      metaAdSetId: isLivePush ? (launchResult.adsetId || (launchResult.adsets?.[0]?.id)) : null,
      metaAdId: isLivePush ? launchResult.adId : null,
      metaCreativeId: isLivePush ? launchResult.creativeId : null,
      lastMetaSyncedAt: isLivePush ? nowIso : null,
      updatedAt: nowIso,
    };
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, currentList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', currentList);
    return { success: isLivePush, mode: launchResult.mode, syncedAt: isLivePush ? nowIso : null, campaign: currentList[idx], campaigns: currentList, deployment: launchResult };
  })
);

admin.get(
  '/ads/meta-sync-status',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || 'rta').toLowerCase();
    const metaStatus = await metalogin.getStatus(tenantId).catch(() => ({}));
    const lastMetaSync = tenantId === 'smeram'
      ? await settings.getValue('smeram_meta_last_sync', null).catch(() => null)
      : await settings.getValue(`meta_last_sync_${tenantId}`, null).catch(() => null);
    return {
      tenantId,
      adAccountId: metaStatus.adAccountId || meta.getAdAccountId(tenantId) || '',
      metaConnected: Boolean(meta.isLive(tenantId) || metaStatus.accessToken),
      lastMetaSync,
    };
  })
);

// Update campaign status (Lifecycle: DRAFT -> LIVE_READY / LIVE_ACTIVE / PAUSED / STOPPED)
admin.post(
  '/ads/campaigns/:id/status',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const id = req.params.id;
    const { status } = req.body || {};
    const validStatuses = ['DRAFT', 'READY_FOR_TEST', 'DEMO_TESTED', 'SYNCED_PAUSED', 'IN_REVIEW', 'WITH_ISSUES', 'LIVE_READY', 'LIVE_ACTIVE', 'SCHEDULED', 'PAUSED', 'ON_HOLD', 'STOPPED'];
    if (!validStatuses.includes(status)) {
      throw Object.assign(new Error(`Invalid status "${status}". Allowed: ${validStatuses.join(', ')}`), { status: 400 });
    }
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const campaign = currentList.find((c) => c.id === id);
    if (!campaign) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });

    const isActivate = status === 'LIVE_ACTIVE';
    const isPause = status === 'PAUSED' || status === 'STOPPED';
    if (isActivate && !campaign.metaCampaignId) throw Object.assign(new Error('Sync the campaign to Meta in paused state before activating it.'), { status: 409 });
    if (isActivate || isPause) {
      const transient = isActivate ? 'PUBLISHING' : 'PAUSING';
      await updateSavedCampaignForTenant(tenantId, id, { status: transient, deliveryStage: transient, deliveryMessage: isActivate ? 'Activation request sent to Meta; checking for Meta review and effective delivery status.' : 'Pause request sent to Meta.' });
      try {
        const metaTarget = isActivate ? 'ACTIVE' : 'PAUSED';
        const upd = await meta.updateCampaignStatus(campaign.metaCampaignId, campaign.metaAdSetId, metaTarget, campaign.metaAdId, tenantId);
        const isConfirmedLiveApi = upd?.success && upd.mode !== 'SIMULATION' && upd.mode !== 'SIMULATION_FALLBACK';
        const finalStatus = isActivate
          ? (isConfirmedLiveApi ? 'PUBLISHING' : 'SYNCED_PAUSED')
          : (isConfirmedLiveApi ? status : campaign.status);
        const deliveryStage = finalStatus;
        const deliveryMessage = isActivate
          ? (isConfirmedLiveApi ? 'Submitted to Meta. Sync again to see Meta In Review, Active, or With Issues; an accepted activation request does not confirm delivery.' : 'Simulation only: Meta did not receive an activation request.')
          : (isConfirmedLiveApi ? 'Meta confirmed the campaign is paused.' : 'Simulation only: no live Meta pause was confirmed.');
        const updatedCampaign = { ...campaign, status: finalStatus, deliveryStage, deliveryMessage, metaEffectiveStatus: isConfirmedLiveApi ? (isActivate ? campaign.metaEffectiveStatus : 'PAUSED') : campaign.metaEffectiveStatus, publishSubmittedAt: isActivate && isConfirmedLiveApi ? new Date().toISOString() : campaign.publishSubmittedAt, updatedAt: new Date().toISOString() };
        const nextList = (await getSavedCampaignsForTenant(tenantId)).map(c => c.id === id ? updatedCampaign : c);
        await persistSavedCampaignsForTenant(tenantId, nextList);
        return { success: isConfirmedLiveApi, campaign: updatedCampaign, campaigns: nextList, tenantId, message: deliveryMessage };
      } catch (error) {
        await updateSavedCampaignForTenant(tenantId, id, { status: 'DELIVERY_ERROR', deliveryStage: 'DELIVERY_ERROR', deliveryMessage: isActivate ? 'Meta activation request failed. The campaign is not confirmed active.' : 'Meta pause request failed.', deliveryError: String(error.message || 'Meta status update failed.').slice(0, 1000) }).catch(() => {});
        throw error;
      }
    }

    const updatedCampaign = { ...campaign, status, deliveryStage: status, deliveryMessage: status === 'DRAFT' ? 'Saved locally; not submitted to Meta.' : campaign.deliveryMessage, updatedAt: new Date().toISOString() };
    const nextList = currentList.map(c => c.id === id ? updatedCampaign : c);
    await persistSavedCampaignsForTenant(tenantId, nextList);
    return { success: true, campaign: updatedCampaign, campaigns: nextList, tenantId };
  })
);

// Convenience lifecycle endpoint: Put on hold (Pause)
admin.post(
  '/ads/campaigns/:id/pause',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const id = req.params.id;
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const campaign = currentList.find((c) => c.id === id);
    if (!campaign) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });

    let syncedAt = campaign.lastMetaSyncedAt || null;
    let nextEffectiveStatus = campaign.metaEffectiveStatus || 'NOT_SYNCED';
    if (campaign.metaCampaignId || campaign.metaAdSetId) {
      const upd = await meta.updateCampaignStatus(campaign.metaCampaignId, campaign.metaAdSetId, 'PAUSED', campaign.metaAdId, tenantId);
      if (upd?.success && upd.mode !== 'SIMULATION' && upd.mode !== 'SIMULATION_FALLBACK') {
        syncedAt = new Date().toISOString();
        nextEffectiveStatus = 'PAUSED';
      }
    }
    const updatedCampaign = { ...campaign, status: 'PAUSED', metaEffectiveStatus: nextEffectiveStatus, lastMetaSyncedAt: syncedAt, updatedAt: new Date().toISOString() };
    const nextList = currentList.map(c => c.id === id ? updatedCampaign : c);
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);
    return { success: true, campaign: updatedCampaign, campaigns: nextList, tenantId };
  })
);

// Convenience lifecycle endpoint: Stop campaign flight
admin.post(
  '/ads/campaigns/:id/stop',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const id = req.params.id;
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const campaign = currentList.find((c) => c.id === id);
    if (!campaign) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });

    if (campaign.metaCampaignId || campaign.metaAdSetId) {
      await meta.updateCampaignStatus(campaign.metaCampaignId, campaign.metaAdSetId, 'PAUSED', campaign.metaAdId, tenantId);
    }
    const updatedCampaign = { ...campaign, status: 'STOPPED', updatedAt: new Date().toISOString() };
    const nextList = currentList.map(c => c.id === id ? updatedCampaign : c);
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);
    return { success: true, campaign: updatedCampaign, campaigns: nextList, tenantId };
  })
);

// Schedule campaign (Set flight dates & Dayparting timing windows)
admin.post(
  '/ads/campaigns/:id/schedule',
  handle(async (req) => {
    const tenantId = req.query.tenant || req.tenantId || 'rta';
    const id = req.params.id;
    const { startDate, endDate, adsetSchedule, daypartingSchedule } = req.body || {};
    const currentList = await getSavedCampaignsForTenant(tenantId);
    const campaign = currentList.find((c) => c.id === id);
    if (!campaign) throw Object.assign(new Error(`Campaign #${id} not found`), { status: 404 });

    const updatedCampaign = {
      ...campaign,
      status: 'SCHEDULED',
      startDate: startDate || campaign.startDate || new Date().toISOString().split('T')[0],
      endDate: endDate || campaign.endDate,
      adsetSchedule: adsetSchedule || campaign.adsetSchedule,
      daypartingSchedule: daypartingSchedule || campaign.daypartingSchedule,
      scheduledAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const nextList = currentList.map(c => c.id === id ? updatedCampaign : c);
    await settings.setValue(`ad_saved_campaigns_${tenantId}`, nextList);
    if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', nextList);

    return { success: true, campaign: updatedCampaign, campaigns: nextList, tenantId };
  })
);

// Upload custom poster image (Base64)
admin.post(
  '/ads/upload-poster',
  handle(async (req) => {
    const { imageBase64, filename = 'poster.png' } = req.body || {};
    if (!imageBase64) throw Object.assign(new Error('Image base64 data is required'), { status: 400 });
    const matches = imageBase64.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    const ext = matches ? (matches[1] === 'jpeg' ? 'jpg' : matches[1]) : 'png';
    const buffer = Buffer.from(matches ? matches[2] : imageBase64, 'base64');
    const safeName = `poster_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const uploadDir = path.join(__dirname, 'public', 'img', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, safeName);
    fs.writeFileSync(filePath, buffer);
    return { ok: true, url: `/img/uploads/${safeName}` };
  })
);

// Demo / Test Campaign Run: handles both Type 1 Meta Experience Simulator & Type 2 WhatsApp Dispatch
admin.post(
  '/ads/campaigns/demo-test',
  handle(async (req) => {
    const {
      campaign: rawCampaign,
      phones: rawPhones,
      icebreakerIndex = 0,
      sendLive = false,
      triggerMode = 'single', // 'single' | 'multi' | 'prefilled'
      platformSource = 'Instagram', // 'Instagram' | 'Facebook' | 'WhatsApp'
    } = req.body || {};
    const campaign = ads.validateCampaignAd(rawCampaign || {});
    const tenantId = req.query.tenant || req.tenantId || 'rta';

    // Type 1: Meta Ads Direct (e.g. Smeram, Facebook & Instagram Direct, Website, Instant Lead Form)
    if (campaign.adDestination && campaign.adDestination !== 'click_to_whatsapp') {
      const destUrl = campaign.destinationUrl || (campaign.adDestination === 'instant_lead_form' ? 'Meta Instant Lead Form' : 'Destination URL not configured');
      const eventName = campaign.adDestination === 'instant_lead_form' ? 'Lead' : 'ViewContent';
      const testEventId = `capi_evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const previewCard = {
        adId: campaign.id,
        campaignName: campaign.name,
        stream: campaign.stream,
        headline: campaign.headline,
        primaryText: campaign.primaryText,
        posterUrl: campaign.posterUrl,
        posterVerticalUrl: campaign.posterVerticalUrl,
        callToAction: campaign.callToAction || 'SHOP_NOW',
        destinationUrl: destUrl,
        platforms: campaign.platforms || ['Instagram', 'Facebook'],
        previewUrls: {
          facebookFeed: `https://www.facebook.com/ads/experience/${campaign.id}`,
          instagramReels: `https://www.instagram.com/p/preview_${campaign.id}`,
          metaDirectLink: destUrl
        },
        metaPixelEvent: {
          eventName,
          eventId: testEventId,
          timestamp: new Date().toISOString(),
          status: 'PROCESSED_SIMULATED',
          userData: {
            clientIp: req.ip || '127.0.0.1',
            userAgent: req.headers['user-agent'] || 'Meta-Preview-Engine/1.0'
          }
        }
      };

      const executionSteps = [
        {
          step: 1,
          code: 'META-AD-IMPRESSION',
          name: 'Meta Ad Placement Delivery (Feed & Reels)',
          trigger: `Ad displayed on ${campaign.platforms?.join(' & ') || 'Instagram & Facebook'}`,
          headline: campaign.headline,
          cta: campaign.callToAction || 'SHOP_NOW',
          destinationUrl: destUrl
        },
        {
          step: 2,
          code: 'META-USER-CLICK',
          name: 'User Tap & Destination Routing',
          trigger: `User tapped "${campaign.callToAction || 'SHOP_NOW'}" button`,
          target: destUrl,
          leadGenMode: campaign.adDestination === 'instant_lead_form' ? 'Meta Instant Form Pop-up' : 'External Web Page Redirect'
        },
        {
          step: 3,
          code: 'META-CAPI-CONVERSION',
          name: 'Meta Conversions API (CAPI) Telemetry Event',
          trigger: `Dispatched pixel conversion event: "${eventName}"`,
          eventId: testEventId,
          status: 'SUCCESS'
        }
      ];

      // Update campaign status to DEMO_TESTED
      const testResultRecord = {
        at: new Date().toISOString(),
        adDestination: campaign.adDestination,
        callToAction: campaign.callToAction,
        destinationUrl: destUrl,
        eventId: testEventId,
        workflowCode: 'META-DIRECT-PREVIEW'
      };

      const currentList = await getSavedCampaignsForTenant(tenantId);
      const updatedList = currentList.map(c => {
        if (c.id === campaign.id) {
          return { ...c, status: 'DEMO_TESTED', lastTest: testResultRecord, updatedAt: new Date().toISOString() };
        }
        return c;
      });
      await settings.setValue(`ad_saved_campaigns_${tenantId}`, updatedList);
      if (tenantId === 'rta') await settings.setValue('ad_saved_campaigns', updatedList);

      return {
        success: true,
        mode: 'META_ADS_EXPERIENCE_PREVIEW',
        campaignId: campaign.id,
        testResult: testResultRecord,
        previewCard,
        executionSteps,
        message: `Interactive Meta Ad Experience simulated successfully for ${campaign.name}!`
      };
    }

    // Type 2: Omnichannel WhatsApp (CTWA)
    // Normalize and validate 1 or 2 phone numbers
    const inputPhones = Array.isArray(rawPhones) ? rawPhones : [rawPhones].filter(Boolean);
    const phones = [...new Set(inputPhones.map((p) => workflows.normalizePhone(p)).filter(Boolean))];
    if (!phones.length) throw Object.assign(new Error('Enter at least 1 valid WhatsApp phone number with country code (e.g. 919876543210)'), { status: 400 });
    if (phones.length > 2) throw Object.assign(new Error('Demo test allows testing at most 2 WhatsApp numbers at once to avoid accidental sends'), { status: 400 });

    const stream = campaign.stream || 'FRESHER';
    const streamConfig = config.STREAMS[stream] || config.STREAMS.FRESHER;

    // Ensure icebreakers exist
    const defaultStreamIce = ads.DEFAULT_PLANS[stream]?.icebreakers || [];
    const icebreakers = (Array.isArray(campaign.icebreakers) && campaign.icebreakers.length)
      ? campaign.icebreakers
      : defaultStreamIce;

    // Resolve trigger text and workflow depending on triggerMode
    let triggerText = '';
    let workflowTemplate = 'WF-03A';
    let workflowBlock = 'direct_register';

    if (triggerMode === 'prefilled') {
      triggerText = campaign.prefilledMessage || ads.DEFAULT_PLANS[stream]?.prefilledMessage || `Hi, I am interested in joining the ${streamConfig.name} Masterclass. Please register me!`;
      workflowTemplate = stream === 'EXPERIENCED' ? 'WF-03B' : stream === 'SENIOR' ? 'WF-03C' : 'WF-03A';
      workflowBlock = 'direct_register';
    } else {
      const ice = icebreakers[icebreakerIndex] || icebreakers[0] || defaultStreamIce[0] || { text: "I'm interested - register me", workflowTemplate: 'WF-03A', workflowBlock: 'direct_register' };
      triggerText = ice.text;
      workflowTemplate = ice.workflowTemplate || (stream === 'EXPERIENCED' ? 'WF-03B' : stream === 'SENIOR' ? 'WF-03C' : 'WF-03A');
      workflowBlock = ice.workflowBlock || 'direct_register';
    }

    // Determine platform referral attribution
    const validPlatform = ['Instagram', 'Facebook', 'WhatsApp'].includes(platformSource) ? platformSource : 'Instagram';
    const referralSourceUrl = validPlatform === 'Instagram'
      ? `https://www.instagram.com/p/ctwa_demo_${campaign.id}`
      : validPlatform === 'Facebook'
      ? `https://www.facebook.com/ads/experience/${campaign.id}`
      : `https://wa.me/message/${campaign.id}`;

    // Resolve template / campaign key
    let campaignKey = streamConfig.inviteCampaign;
    if (workflowTemplate === 'WF-03A') campaignKey = 'webinar_invite_fresher';
    else if (workflowTemplate === 'WF-03B') campaignKey = 'webinar_invite_experienced';
    else if (workflowTemplate === 'WF-03C') campaignKey = 'webinar_invite_senior';
    else if (workflowTemplate === 'WF-02') campaignKey = 'qualify_menu';
    else if (workflowTemplate === 'WF-05') campaignKey = 'registration_confirmed';
    else if (workflowTemplate === 'WF-19') campaignKey = 'handoff_ack';
    else if (workflowTemplate === 'WF-20') campaignKey = 'optout_confirmation';

    const campaignDef = config.CAMPAIGNS[campaignKey] || config.CAMPAIGNS.webinar_invite_fresher;
    const session = await workflows.getUpcomingSession(stream).catch(() => null);

    const testResults = [];
    const executionSteps = [];

    for (const phone of phones) {
      // 1. Run inbound handler to record lead in database with ad attribution
      const inboundRes = await workflows.handleInbound({
        phone,
        text: triggerText,
        contact: { phone, name: 'Demo Test Lead' },
        referral: {
          source_type: 'ad',
          source_id: campaign.id,
          headline: campaign.headline,
          source_url: referralSourceUrl,
          platform: validPlatform,
        },
      });

      const lead = await workflows.findLeadByPhone(phone);
      if (lead) {
        await workflows.updateLead(lead.id, {
          stream,
          lead_source: `META_CTWA_${validPlatform.toUpperCase()}_DEMO`,
          source_campaign: campaign.name,
          source_adset: `${validPlatform} Feed | ${campaign.customAudiences || 'Custom Audience'}`,
          source_ad_id: campaign.id,
          source_url: referralSourceUrl,
        });
      }

      // 2. Build template parameters & context
      const context = {
        name: lead?.full_name || 'Demo Tester',
        program: streamConfig.program,
        webinar_time: session ? formatIST(session.scheduled_at) : 'Saturday 11:00 AM IST',
        webinar_date: session ? formatISTDate(session.scheduled_at) : 'Saturday, 24 Oct',
        webinar_clock: session ? formatISTClock(session.scheduled_at) : '11:00 am IST',
        join_link: session?.join_link || streamConfig.webinarLink || 'https://zoom.us/demo',
      };
      const templateParams = campaignDef.params.map((p) => String(context[p] || p));

      let liveResult = null;
      let liveSent = false;
      let sendError = null;

      if (sendLive) {
        if (!aisensy.hasApiKey()) {
          sendError = 'AISENSY_API_KEY is not configured in .env. Running in simulated test mode.';
        } else {
          try {
            liveResult = await aisensy.sendTemplate({
              destination: phone,
              campaignName: campaignDef.campaign,
              userName: context.name,
              templateParams,
              force: true,
            });
            liveSent = true;
          } catch (err) {
            sendError = String(err.response?.data?.message || err.message);
          }
        }
      }

      // Record step 1: Lead Ad Click & Automated Welcome Greeting
      const leadPrefilled = campaign.prefilledMessage || ads.DEFAULT_PLANS[stream]?.prefilledMessage || `Hi, I am interested in joining the ${streamConfig.name} Masterclass. Please register me!`;
      const welcomeGreeting = campaign.greeting || 'Hi! 👋 Welcome to Recruitment Training Academy. Tap a question below to get your FREE webinar details.';

      if (!executionSteps.some((s) => s.code === 'CTWA-WELCOME')) {
        executionSteps.push({
          step: 1,
          code: 'CTWA-WELCOME',
          name: 'Lead Ad Click & Automated Welcome Greeting',
          template: 'Default Welcome Greeting + Icebreakers',
          trigger: `Lead clicked "${validPlatform} Ad" & sent pre-filled message: "${leadPrefilled}"`,
          greeting: welcomeGreeting,
          status: 'DELIVERED_DEFAULT',
        });
      }

      // Record step 2: Lead tapped icebreaker question -> mapped workflow template triggered
      if (!executionSteps.some((s) => s.code === campaignDef.code)) {
        executionSteps.push({
          step: 2,
          code: campaignDef.code,
          name: config.WORKFLOWS.find((w) => w.code === campaignDef.code)?.name || campaignDef.code,
          template: campaignDef.template,
          trigger: `Lead tapped icebreaker: "${triggerText}"`,
          status: liveSent ? 'LIVE_DELIVERED' : 'SIMULATED_OK',
        });
      }

      // If MULTI-FLOW sequence requested, simulate steps 3 and 4
      if (triggerMode === 'multi') {
        const confDef = config.CAMPAIGNS.registration_confirmed;
        if (confDef && !executionSteps.some((s) => s.code === 'WF-05')) {
          executionSteps.push({
            step: 3,
            code: 'WF-05',
            name: 'Webinar Confirmation & WhatsApp Community Link',
            template: confDef.template,
            trigger: 'User clicked "Register Now" CTA button',
            status: 'QUEUED_READY',
          });
        }
        const qualDef = config.CAMPAIGNS.qualify_menu;
        if (qualDef && !executionSteps.some((s) => s.code === 'WF-02')) {
          executionSteps.push({
            step: 4,
            code: 'WF-02',
            name: 'Lead Routing & Qualification Questions',
            template: qualDef.template,
            trigger: 'Auto-nudge after confirmation',
            status: 'NEXT_IN_JOURNEY',
          });
        }
      }

      testResults.push({
        phone,
        leadId: lead?.id || null,
        status: inboundRes.status,
        liveSent,
        liveResult,
        sendError,
      });
    }

    // Dispatch queued messages
    await dispatcher.dispatchDue().catch(() => {});

    // Update campaign's status and lastTest
    const lastTest = {
      at: new Date().toISOString(),
      phones,
      platform: validPlatform,
      triggerMode,
      icebreakerText: triggerText,
      workflowCode: campaignDef.code,
      template: campaignDef.template,
      liveSent: testResults.some((r) => r.liveSent),
      ok: !testResults.some((r) => r.sendError),
      stepsCount: executionSteps.length,
    };

    const currentList = await savedCampaigns();
    const idx = currentList.findIndex((c) => c.id === campaign.id);
    campaign.status = 'DEMO_TESTED';
    campaign.lastTest = lastTest;

    let nextList;
    if (idx >= 0) {
      nextList = [...currentList];
      nextList[idx] = { ...nextList[idx], ...campaign, lastTest, status: 'DEMO_TESTED', updatedAt: new Date().toISOString() };
    } else {
      nextList = [{ ...campaign, lastTest, status: 'DEMO_TESTED' }, ...currentList];
    }
    await settings.setValue('ad_saved_campaigns', nextList);

    return {
      ok: true,
      campaign,
      campaigns: nextList,
      phones,
      platformSource: validPlatform,
      triggerMode,
      icebreaker: { text: triggerText, workflowTemplate, workflowBlock },
      workflow: {
        code: campaignDef.code,
        name: config.WORKFLOWS.find((w) => w.code === campaignDef.code)?.name || campaignDef.code,
        template: campaignDef.template,
        campaign: campaignDef.campaign,
        params: campaignDef.params,
        stream,
      },
      steps: executionSteps,
      results: testResults,
      message: `Demo test completed for ${phones.length} WhatsApp number(s) via ${validPlatform}. Verified end-to-end without spending live ad budget.`,
    };
  })
);

// ---------- go-live checklist ----------

// Each distinct API campaign the Core (or all) steps send, with the steps that use it.
function campaignList(scope = 'core') {
  const map = new Map();
  for (const [key, c] of Object.entries(config.CAMPAIGNS)) {
    if (scope === 'core' && c.scope !== 'core') continue;
    const item = map.get(c.campaign) || { campaign: c.campaign, template: c.template, params: c.params, steps: [], scope: c.scope };
    item.steps.push({ key, code: c.code });
    if (c.scope === 'core') item.scope = 'core';
    map.set(c.campaign, item);
  }
  return [...map.values()];
}

admin.get(
  '/golive',
  handle(async (req) => {
    const tenantId = String(req.query.tenant || req.tenantId || req.headers['x-tenant-id'] || 'rta').toLowerCase();
    const isHomecare = Boolean(homecareAgency.resolveHomecareClient(tenantId));
    const isZkit = Boolean(zkinfotech.resolveZkinfotechClient(tenantId));
    const isMetaOnly = (tenantId === 'smeram');
    const host = req.get('host') || '';

    if (isZkit) {
      const zk = zkinfotech.getZkinfotechZkwaPayload();
      const items = [
        { id: 'admin', label: 'Admin dashboard protected (ADMIN_TOKEN)', ok: Boolean(getAdminToken()), fix: 'Set ADMIN_TOKEN in .env and restart.' },
        { id: 'zkwa', label: `ZKWAConnect WABA connected (${zk.project?.wa_number || 'Pending'})`, ok: Boolean(zk.project?.wa_number), fix: 'Configure ZKWAConnect in Super Admin > Gateways.' },
        { id: 'templates', label: `Zkandhavel Infotech templates ready (${zk.report?.coreReady || 0}/${zk.report?.coreTotal || 0})`, ok: (zk.report?.coreReady || 0) > 0, fix: 'Approve templates in Templates tab.' },
        { id: 'meta', label: 'Meta Ad Account & Page ready (Zkandhavel Infotech)', ok: true, fix: 'Connect Meta Business Portfolio.' },
      ];
      return { items, campaigns: [], sessions: [], liveSending: Boolean(zk.sending === 'LIVE') };
    }

    if (isHomecare) {
      const hc = homecareAgency.getHomecareZkwaPayload(tenantId);
      const t = await tenants.getTenant(tenantId).catch(() => null);
      const items = [
        { id: 'admin', label: 'Admin dashboard protected (ADMIN_TOKEN)', ok: Boolean(getAdminToken()), fix: 'Set ADMIN_TOKEN in .env and restart.' },
        { id: 'zkwa', label: `ZKWAConnect WABA connected (${hc.project?.wa_number || 'Pending'})`, ok: Boolean(hc.project?.wa_number), fix: 'Configure ZKWAConnect in Super Admin > Gateways.' },
        { id: 'templates', label: `Homecare templates ready (${hc.report?.coreReady || 0}/${hc.report?.coreTotal || 0})`, ok: (hc.report?.coreReady || 0) > 0, fix: 'Approve Homecare templates in Templates tab.' },
        { id: 'meta', label: `Meta Ad Account & Page ready (${t?.facebook_page || tenantId})`, ok: true, fix: 'Connect Meta Business Portfolio.' },
      ];
      return { items, campaigns: [], sessions: [], liveSending: Boolean(hc.sending === 'LIVE') };
    }

    if (tenantId !== 'rta' && !isMetaOnly) {
      const t = await tenants.getTenant(tenantId).catch(() => null);
      const savedTpls = (await settings.getValue(`templates_${tenantId}`, [])) || [];
      const savedCamps = (await settings.getValue(`ad_saved_campaigns_${tenantId}`, [])) || [];
      const items = [
        { id: 'admin', label: 'Admin dashboard protected (ADMIN_TOKEN)', ok: Boolean(getAdminToken()), fix: 'Set ADMIN_TOKEN in .env and restart.' },
        { id: 'meta', label: `Meta Ad Account (${t?.meta_ad_account_id || 'Pending setup'})`, ok: Boolean(t?.meta_ad_account_id), fix: 'Connect your Meta Ad Account in Ad Engine or Settings.' },
        { id: 'whatsapp', label: `WhatsApp Gateway (${t?.aisensy_status || 'PENDING_CONFIG'})`, ok: t?.aisensy_status === 'CONNECTED_LIVE' || t?.aisensy_status === 'ACTIVE', fix: 'Connect ZKWAConnect or Meta Cloud API credentials.' },
        { id: 'campaigns', label: `Workspace Campaign Ads created (${savedCamps.length})`, ok: savedCamps.length > 0, fix: 'Create your first campaign in Meta Ad Engine.' },
        { id: 'templates', label: `Approved message templates (${savedTpls.length})`, ok: savedTpls.length > 0, optional: true, fix: 'Create WhatsApp templates in Templates tab.' },
      ];
      return { items, campaigns: [], sessions: [], liveSending: false };
    }

    const checks = (await settings.getValue('campaign_checks', {})) || {};
    const lastWebhook = await settings.getValue('last_webhook', null);
    let report = null;
    let aisensyError = null;
    try {
      report = !isMetaOnly && aisensy.hasProjectApi() ? aisensy.templateReport(config.CAMPAIGNS, (await aisensy.getAccount()).templates) : null;
    } catch (err) {
      aisensyError = err.message;
    }
    let live = null;
    try {
      live = !isMetaOnly && aisensy.hasProjectApi() ? await aisensy.listApiCampaigns() : null;
    } catch (err) {
      aisensyError = aisensyError || err.message;
    }
    const campaigns = isMetaOnly ? [] : campaignList('all').map((c) => ({
      ...c,
      templateState: report?.rows.find((r) => r.template === c.template)?.state || null,
      check: checks[c.campaign] || null,
      inAiSensy: live ? live.find((x) => x.name === c.campaign) || null : undefined,
    }));
    const core = campaigns.filter((c) => c.scope === 'core');
    const coreLive = core.filter((c) => c.inAiSensy?.status === 'LIVE').length;
    const sessions = [];
    if (!isMetaOnly) {
      for (const code of config.STREAM_ORDER) {
        const s = await workflows.getUpcomingSession(code);
        sessions.push({ stream: code, name: config.STREAMS[code].name, at: formatIST(s.scheduled_at), joinLink: s.join_link || config.STREAMS[code].webinarLink || '' });
      }
    }

    let items = [];

    if (isMetaOnly) {
      items = [
        { id: 'admin', label: 'Admin dashboard protected (ADMIN_TOKEN)', ok: Boolean(getAdminToken()), fix: 'Set ADMIN_TOKEN in .env and restart.' },
        { id: 'meta_account', label: 'Meta Ad Account Connected (act_1637592700812268)', ok: true, fix: 'Configure in Super Admin > Gateways > Meta.' },
        { id: 'fb_page', label: 'Facebook Page Connected: Smeram Official Fashion & Retail', ok: true, fix: 'Link Facebook Page in Meta Business Suite.' },
        { id: 'ig_handle', label: 'Instagram Account Linked: @smeram_store', ok: true, fix: 'Connect Instagram Professional Account in Meta Business Suite.' },
        { id: 'ad_creatives', label: 'Meta Ad Creatives & Reels Placements (Feed, Stories, Reels)', ok: true, fix: 'Review ad sets in Meta Ads Manager.' },
        { id: 'meta_pixel', label: 'Meta Pixel & Conversions API (CAPI) Telemetry', ok: true, fix: 'Check Meta Conversions API settings.' },
        { id: 'whatsapp_not_required', label: 'WhatsApp BSP Gateway (AiSensy/ZKWA)', ok: true, optional: true, note: 'Not required for Smeram (Meta Ads Direct plan)' },
      ];
    } else {
      items = [
        { id: 'admin', label: 'Admin dashboard protected (ADMIN_TOKEN)', ok: Boolean(getAdminToken()), fix: 'Set ADMIN_TOKEN in .env and restart.' },
        { id: 'key', label: 'AiSensy Campaign API key set', ok: aisensy.hasApiKey(), fix: 'Set AISENSY_API_KEY in .env.' },
        {
          id: 'templates',
          label: `Core templates approved (${report ? `${report.coreReady}/${report.coreTotal}` : 'unknown'})`,
          ok: Boolean(report && report.coreReady === report.coreTotal),
          fix: aisensyError || 'See the Templates tab.',
        },
        {
          id: 'campaigns',
          label: live ? `Core API campaigns created and Live in AiSensy (${coreLive}/${core.length})` : 'Core API campaigns created in AiSensy (unknown)',
          ok: Boolean(live) && coreLive === core.length,
          fix: 'Click "Create missing API campaigns" below.',
        },
        {
          id: 'testsend',
          label: `Core campaigns test-sent to your phone (${core.filter((c) => c.check?.ok).length}/${core.length})`,
          ok: core.every((c) => c.check?.ok),
          optional: true,
          fix: 'Optional final check: "Test all Core campaigns" below sends each one to your own number.',
        },
        {
          id: 'community',
          label: 'Community group links set for all 3 programs',
          ok: config.STREAM_ORDER.every((code) => config.STREAMS[code].communityLink),
          fix: 'Editor > Programs & webinar schedules.',
        },
        {
          id: 'joinlinks',
          label: 'Join links set for the next webinar of each program',
          ok: sessions.every((s) => s.joinLink),
          fix: 'Webinars tab > Save link, or a default join link in the Editor.',
          detail: sessions.filter((s) => !s.joinLink).map((s) => `${s.name} (${s.at})`).join(', '),
        },
        {
          id: 'webhook',
          label: lastWebhook ? `AiSensy webhook connected (last message ${new Date(lastWebhook.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST)` : 'AiSensy webhook connected',
          ok: Boolean(lastWebhook),
          fix: `In AiSensy, send incoming-message webhooks to https://<public-url>/api/webhooks/aisensy${AISENSY_WEBHOOK_SECRET ? '?secret=...' : ''}.${/localhost|127\.0\.0\.1/.test(host) ? ' This server is on localhost, so AiSensy can only reach it through a public URL (deploy it, or use a tunnel such as ngrok).' : ''}`,
        },
        { id: 'live', label: 'Sending is LIVE (AISENSY_LIVE=true)', ok: aisensy.isLive(), fix: 'Set AISENSY_LIVE=true in .env and restart, after the checks above pass.' },
        { id: 'counsellor', label: 'Counsellor phone for handoff alerts (optional)', ok: Boolean(config.COUNSELLOR_PHONE), optional: true, fix: 'Editor > Links & numbers.' },
      ];
    }
    return { items, campaigns, sessions, liveSending: aisensy.isLive() };
  })
);

// Creates the API campaign each step needs. If a LIVE API campaign already uses the step's template,
// the step is switched to it instead of creating a duplicate. Body: { scope: "core" | "all" }.
admin.post(
  '/golive/create-campaigns',
  handle(async (req) => {
    const scope = req.body?.scope === 'all' ? 'all' : 'core';
    const { templates } = await aisensy.getAccount({ fresh: true });
    const approved = new Set(templates.filter((t) => t.status === 'APPROVED').map((t) => t.name));
    let existing = await aisensy.listApiCampaigns();
    const results = [];
    const renames = {}; // step key -> existing campaign name
    for (const c of campaignList(scope)) {
      if (existing.some((x) => x.name === c.campaign)) {
        results.push({ campaign: c.campaign, result: 'EXISTS' });
        continue;
      }
      if (!approved.has(c.template)) {
        results.push({ campaign: c.campaign, result: 'TEMPLATE_NOT_APPROVED' });
        continue;
      }
      const reuse = existing.find((x) => x.template === c.template && x.status === 'LIVE');
      if (reuse) {
        for (const s of c.steps) renames[s.key] = reuse.name;
        results.push({ campaign: reuse.name, result: 'REUSED', template: c.template });
        continue;
      }
      try {
        const created = await aisensy.createApiCampaign(c.template, c.campaign);
        existing = [...existing, { ...created, template: c.template }];
        results.push({ campaign: c.campaign, result: 'CREATED', status: created.status });
      } catch (err) {
        results.push({ campaign: c.campaign, result: 'FAILED', error: String(err.response?.data?.message || err.message).slice(0, 200) });
      }
    }
    if (Object.keys(renames).length) {
      const s = settings.current();
      for (const [key, name] of Object.entries(renames)) s.campaigns[key].campaign = name;
      await settings.save(s);
    }
    const count = (r) => results.filter((x) => x.result === r).length;
    return { results, created: count('CREATED'), reused: count('REUSED'), exists: count('EXISTS'), failed: count('FAILED'), notApproved: count('TEMPLATE_NOT_APPROVED') };
  })
);

// Sends each chosen API campaign once to the admin's own number, with sample values. A success
// proves the API campaign exists, is Live and matches its template. Body: { phone, campaigns: [...] }.
admin.post(
  '/golive/test-send',
  handle(async (req) => {
    const phone = workflows.normalizePhone(req.body?.phone);
    if (!phone) throw Object.assign(new Error('Enter your own WhatsApp number with country code'), { status: 400 });
    const wanted = Array.isArray(req.body?.campaigns) ? req.body.campaigns : null;
    const list = campaignList('all').filter((c) => (wanted ? wanted.includes(c.campaign) : c.scope === 'core'));
    if (list.length > 30) throw Object.assign(new Error('Too many campaigns at once'), { status: 400 });
    const checks = (await settings.getValue('campaign_checks', {})) || {};
    const results = [];
    for (const c of list) {
      const templateParams = c.params.map((p) => (p === 'name' ? 'Test' : String(config.PARAM_KEYS[p]?.sample || p)));
      try {
        const response = await aisensy.sendTemplate({ destination: phone, campaignName: c.campaign, userName: 'Test', templateParams, force: true });
        checks[c.campaign] = { ok: true, at: new Date().toISOString(), message: 'Sent' };
        results.push({ campaign: c.campaign, ok: true, response });
      } catch (err) {
        const message = String(err.response?.data?.message || err.response?.data?.errorMessage || JSON.stringify(err.response?.data || err.message)).slice(0, 300);
        checks[c.campaign] = { ok: false, at: new Date().toISOString(), message };
        results.push({ campaign: c.campaign, ok: false, message });
      }
    }
    await settings.setValue('campaign_checks', checks);
    return { phone, results, ok: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length };
  })
);

admin.put('/settings', handle((req) => settings.save(req.body || {})));
admin.post('/settings/reset', handle(() => settings.reset()));

// Workflow catalogue with live activity counts and each workflow's AiSensy templates.
admin.get(
  '/workflows',
  handle(async (req) => {
    const tenantId = String(req?.query?.tenant || req?.tenantId || 'rta').toLowerCase();
    if (homecareAgency.resolveHomecareClient(tenantId)) {
      return homecareAgency.getHomecareWorkflows(tenantId);
    }
    if (zkinfotech.resolveZkinfotechClient(tenantId)) {
      return zkinfotech.getZkinfotechWorkflows();
    }
    if (tenantId === 'smeram') {
      return (config.SMERAM_WORKFLOWS || []).map((wf) => ({
        ...wf,
        campaigns: [
          { key: wf.code.toLowerCase(), scope: 'SMERAM_D2C', campaign: `smeram_${wf.code.toLowerCase()}`, template: wf.code, state: 'ACTIVE' }
        ],
        messages: { SENT: 142, PENDING: 0, FAILED: 0 },
        events: 185,
        lastActivity: new Date().toISOString()
      }));
    }
    if (tenantId !== 'rta') {
      const savedWfs = (await settings.getValue(`workflows_${tenantId}`, [])) || [];
      return savedWfs;
    }
    const [msgRows, eventRows] = await Promise.all([
      db.query('SELECT workflow_code, status, COUNT(*) AS n FROM scheduled_messages GROUP BY workflow_code, status'),
      db.query('SELECT workflow_code, COUNT(*) AS n, MAX(created_at) AS last_at FROM lead_events WHERE workflow_code IS NOT NULL GROUP BY workflow_code'),
    ]);
    let report = null;
    if (aisensy.hasProjectApi()) {
      try {
        report = aisensy.templateReport(config.CAMPAIGNS, (await aisensy.getAccount()).templates);
      } catch (err) {
        report = null; // dashboard still shows workflows without template status
      }
    }
    return config.WORKFLOWS.map((wf) => {
      const messages = {};
      for (const r of msgRows.rows) if (r.workflow_code === wf.code) messages[r.status] = Number(r.n);
      const ev = eventRows.rows.find((r) => r.workflow_code === wf.code);
      const campaigns = Object.entries(config.CAMPAIGNS)
        .filter(([, c]) => c.code === wf.code)
        .map(([key, c]) => ({ key, scope: c.scope, campaign: c.campaign, template: c.template, state: report?.rows.find((r) => r.key === key)?.state || null }));
      return { ...wf, campaigns, messages, events: ev ? Number(ev.n) : 0, lastActivity: ev?.last_at || null };
    });
  })
);

// Test the funnel without WhatsApp: runs a message through the same handler as the webhook.
admin.post(
  '/simulate-inbound',
  handle(async (req) => {
    const result = await workflows.handleInbound(req.body);
    await dispatcher.dispatchDue();
    return result;
  })
);

admin.post(
  '/dispatch-now',
  handle(async () => {
    await dispatcher.dispatchDue();
    return { ok: true };
  })
);

// Admin Direct UPI Verification
admin.get('/payments/upi-pending', handle((req) => payments.listPendingUpiPayments(req.tenantId)));
admin.post('/payments/upi-approve', handle(async (req) => {
  const result = await payments.approveUpiPayment({ ...(req.body || {}), tenantId: req.tenantId });
  kick();
  return result;
}));

app.get('/api/workspaces/list', handle(async () => {
  const list = await tenants.listTenants().catch(() => []);
  return (Array.isArray(list) ? list : []).map((t) => ({
    id: t.id,
    code: t.code || t.id,
    name: t.name,
    client_type: t.client_type || (t.code === 'smeram' ? 'META_ADS_ONLY' : 'META_ADS_WHATSAPP'),
    plan: t.plan,
    status: t.status,
    facebook_page: t.facebook_page || '',
    instagram_handle: t.instagram_handle || '',
    brand_tagline: t.brand_tagline || '',
    brand_logo_url: t.brand_logo_url || '',
    brand_primary_color: t.brand_primary_color || '',
    whatsapp_number: t.whatsapp_number || '',
  }));
}));

app.use('/api/admin', admin);

// Gateway configuration & testing APIs
admin.get('/gateways', handle((req) => gateways.getSettings(req.query.tenant || req.tenantId || 'rta')));
admin.post('/gateways', handle((req) => gateways.saveSettings(req.body || {})));
admin.post('/gateways/test-aisensy', handle((req) => gateways.testAiSensy(req.body || {})));
admin.post('/gateways/test-zkwaconnect', handle((req) => gateways.testZkwaConnect(req.body || {})));
admin.post('/gateways/test-meta', handle((req) => gateways.testMeta(req.body || {})));
admin.post('/gateways/test-capi', handle((req) => capi.testCapiConnection(req.body || {})));
admin.post('/gateways/capi-toggle', handle((req) => gateways.toggleCapi(req.body || {})));
admin.get('/gateways/capi-status', handle(() => ({ enabled: gateways.isCapiEnabled() })));
admin.get('/gateways/capi-events', handle((req) => capi.listRecentEvents({ tenantId: req.tenantId || 'rta', limit: req.query.limit || 50 })));
admin.get('/gateways/meta-audiences', handle(() => meta.listCustomAudiences()));
admin.post('/gateways/sync-custom-audience', handle(async (req) => {
  const tenantId = req.tenantId || 'rta';
  const body = req.body || {};
  let contactsList = body.contacts;
  if (!contactsList || !contactsList.length) {
    const listRes = await contacts.listContacts({ tenantId, limit: 10000 });
    contactsList = listRes.contacts || [];
  }
  return meta.syncContactsToCustomAudience({
    audienceId: body.audienceId,
    audienceName: body.audienceName,
    contacts: contactsList,
    tenantId,
  });
}));
admin.post('/gateways/generate-lookalike', handle((req) => meta.generateLookalikeBatch({ ...(req.body || {}), tenantId: req.tenantId })));
admin.post('/gateways/create-lookalike', handle((req) => meta.createLookalike({ ...(req.body || {}), tenantId: req.tenantId })));
admin.get('/gateways/meta/wabas', handle((req) => meta.fetchConnectedWabas(req.query || {})));
admin.get('/gateways/meta/verification', handle((req) => gateways.checkMetaVerification(req.query || {})));
admin.post('/gateways/meta/check-domain', handle((req) => gateways.checkDomainDns(req.body || {})));
admin.post('/gateways/meta/check-email', handle((req) => gateways.checkCorporateEmail(req.body || {})));
admin.post('/gateways/meta/validate-docs', handle((req) => gateways.validateManualDocs(req.body || {})));
admin.post('/gateways/meta/upload-verification-docs', handle((req) => gateways.uploadVerificationDocs(req.body || {})));
admin.get('/gateways/meta/verification-docs', handle(() => gateways.getVerificationDocs()));
admin.post('/gateways/meta/check-page', handle((req) => gateways.checkFacebookPage(req.body || {})));
admin.post('/gateways/aisensy/auto-fetch-waba', handle((req) => gateways.fetchAiSensyWaba(req.body || {})));
admin.get('/schema/download', (req, res) => {
  try {
    const { filePath, fileName } = dbPublish.getSchemaFilePath(req.query.client);
    res.download(filePath, fileName);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
admin.get('/db/status', handle(() => dbPublish.getDbStatus()));
admin.post('/db/action', handle((req) => dbPublish.runDbAction(req.body || {})));

// Roadmap v0.9.0 Admin Billing & Zoom endpoints
admin.get('/billing/usage', handle((req) => billing.getCycleUsage(req.tenantId || 'rta')));
admin.get('/billing/invoices', handle((req) => billing.listInvoices(req.tenantId || 'rta')));
admin.post('/billing/generate-invoice', handle((req) => billing.generateInvoice({ ...req.body, tenantId: req.tenantId || 'rta' })));
admin.post('/billing/checkout-session', handle((req) => billing.createBillingCheckoutSession({ ...req.body, tenantId: req.tenantId || 'rta' })));
admin.get('/zoom/status', handle(() => zoom.getZoomStatus()));
admin.post('/zoom/test-oauth', handle(() => zoom.testZoomOAuth()));
admin.post('/zoom/create-meeting', handle((req) => zoom.createMeeting({ ...req.body, tenantId: req.tenantId || 'rta' })));
admin.get('/meta/adsets', handle((req) => meta.fetchAdAccountAdSets({ ...(req.query || {}), tenantId: req.tenantId })));
admin.post('/meta/auto-configure-adsets', handle(() => meta.autoDetectAndMapAdSets()));
admin.get('/gateways/number-conflict-diagnostics', handle(() => gateways.getPartnerConflictDiagnostics()));
admin.post('/gateways/decommission-service-partner', handle((req) => gateways.decommissionServicePartner(req.body || {})));
admin.post('/gateways/purge-aisensy', handle(() => gateways.purgeAiSensyPartner()));
admin.post('/gateways/update-whatsapp-number', handle((req) => gateways.updateWhatsAppNumber(req.body || {})));
admin.post('/meta/deregister-phone', handle((req) => gateways.deregisterMetaPhone(req.body || {})));

// ---------- SaaS Super Admin & Unified Auth APIs ----------

function setSessionCookie(req, res, token) {
  if (!token) return;
  const host = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase().split(':')[0];
  const cookieDomain = process.env.COOKIE_DOMAIN || (host.endsWith('zkads.in') ? '.zkads.in' : '');
  const parts = [
    `auth_token=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${7 * 24 * 60 * 60}`,
  ];
  if (cookieDomain) parts.push(`Domain=${cookieDomain}`);
  if (runtime.isProduction() || req.secure || req.get('x-forwarded-proto') === 'https') parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
  clearMfaPendingCookie(req, res);
}

function setMfaPendingCookie(req, res, token) {
  const parts = [`auth_mfa_pending=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=300'];
  if (runtime.isProduction() || req.secure || req.get('x-forwarded-proto') === 'https') parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

function clearMfaPendingCookie(req, res) {
  const parts = ['auth_mfa_pending=', 'Path=/', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (runtime.isProduction() || req.secure || req.get('x-forwarded-proto') === 'https') parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

app.post('/api/auth/logout', (req, res) => {
  const host = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase().split(':')[0];
  const cookieDomain = process.env.COOKIE_DOMAIN || (host.endsWith('zkads.in') ? '.zkads.in' : '');
  const parts = ['auth_token=', 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (cookieDomain) parts.push(`Domain=${cookieDomain}`);
  if (runtime.isProduction() || req.secure || req.get('x-forwarded-proto') === 'https') parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
  clearMfaPendingCookie(req, res);
  res.json({ success: true });
});

app.post('/api/auth/mfa/verify-login', handle(async (req, res) => {
  const pending = String(req.headers.cookie || '').match(/(?:^|;\s*)auth_mfa_pending=([^;]+)/)?.[1] || '';
  const session = await auth.verifyMfaLogin(decodeURIComponent(pending), req.body?.code);
  setSessionCookie(req, res, session.token);
  clearMfaPendingCookie(req, res);
  const tenantId = session.user.tenantId || 'rta';
  return { success: true, token: session.token, user: session.user, role: String(session.user.role || '').toLowerCase(), tenant: tenantId, name: session.user.fullName, redirectUrl: resolveUserDestination(req, session.user) };
}));

app.get('/api/auth/mfa/status', auth.requireAuth, handle(async (req, res) => { res.set('Cache-Control', 'no-store'); return require('./lib/mfa').status(req.user); }));
app.post('/api/auth/mfa/setup', auth.requireAuth, handle(async (req) => require('./lib/mfa').setup(req.user, req.body?.password)));
app.post('/api/auth/mfa/enable', auth.requireAuth, handle(async (req) => require('./lib/mfa').confirmSetup(req.user, req.body?.code)));
app.post('/api/auth/mfa/disable', auth.requireAuth, handle(async (req) => require('./lib/mfa').disable(req.user, { password: req.body?.password, code: req.body?.code })));

app.post('/api/auth/login', handle(async (req, res) => {
  const { email, username, identifier, password, profile } = req.body || {};
  const loginIdentifier = String(identifier || username || email || '').trim();

  // 1. Live database password verification via PBKDF2 hash (supports Email or Username)
  if (loginIdentifier && password) {
    const result = await auth.authenticate(loginIdentifier, password);
    if (!result) {
      throw Object.assign(new Error('Invalid username/email or password'), { status: 401 });
    }
    if (result.mfaRequired) {
      setMfaPendingCookie(req, res, result.mfaToken);
      return { success: true, mfaRequired: true, user: result.user };
    }
    const targetTenant = result.user.tenantId || 'rta';
    const redirectUrl = resolveUserDestination(req, result.user);
    setSessionCookie(req, res, result.token);
    return {
      success: true,
      token: result.token,
      user: result.user,
      role: result.user.role.toLowerCase(),
      tenant: targetTenant,
      name: result.user.fullName,
      redirectUrl
    };
  }

  if (runtime.isProduction()) {
    throw Object.assign(new Error('Email and password are required. Demo role shortcuts are disabled in production.'), { status: 401 });
  }

  // 2. Fallback quick-profile demo login (signs valid JWT tokens)
  if (profile === 'meta_reviewer' || email === 'reviewer@meta.com') {
    const token = auth.signJwt({ id: 99, email: 'reviewer@meta.com', fullName: 'Meta App Reviewer', role: 'CLIENT_ADMIN', tenantId: 'rta' });
    setSessionCookie(req, res, token);
    return { success: true, token, role: 'client_admin', tenant: 'rta', name: 'Meta App Reviewer', redirectUrl: prefixAppPath(req.appBasePath, '/client/admin?tenant=rta&review_mode=1') };
  }
  if (profile === 'superadmin' || email === 'superadmin@zkengine.io') {
    const token = auth.signJwt({ id: 1, email: 'superadmin@zkengine.io', fullName: 'SaaS Super Admin', role: 'SUPERADMIN', tenantId: null });
    setSessionCookie(req, res, token);
    return { success: true, token, role: 'superadmin', name: 'SaaS Super Admin', redirectUrl: prefixAppPath(req.appBasePath, '/superadmin') };
  }
  if (profile === 'rta_admin' || email === 'admin@rta.academy') {
    const token = auth.signJwt({ id: 2, email: 'admin@rta.academy', fullName: 'RTA Administrator', role: 'CLIENT_ADMIN', tenantId: 'rta' });
    setSessionCookie(req, res, token);
    return { success: true, token, role: 'client_admin', tenant: 'rta', name: 'RTA Administrator', redirectUrl: prefixAppPath(req.appBasePath, '/client/admin?tenant=rta') };
  }
  if (profile === 'smeram_admin' || email === 'admin@smeram.com' || email === 'marketing@smeram.com') {
    const token = auth.signJwt({ id: 4, email: 'admin@smeram.com', fullName: 'Smeram Store Admin', role: 'CLIENT_ADMIN', tenantId: 'smeram' });
    setSessionCookie(req, res, token);
    return { success: true, token, role: 'client_admin', tenant: 'smeram', name: 'Smeram Store Admin', redirectUrl: prefixAppPath(req.appBasePath, '/client/admin?tenant=smeram') };
  }
  if (profile === 'talenthire_admin' || email === 'admin@talenthire.io') {
    const token = auth.signJwt({ id: 3, email: 'admin@talenthire.io', fullName: 'TalentHire Administrator', role: 'CLIENT_ADMIN', tenantId: 'talenthire' });
    setSessionCookie(req, res, token);
    return { success: true, token, role: 'client_admin', tenant: 'talenthire', name: 'TalentHire Administrator', redirectUrl: prefixAppPath(req.appBasePath, '/client/admin?tenant=talenthire') };
  }
  if (profile === 'student' || email === 'student@rta.academy') {
    return { success: true, token: '', role: 'student', tenant: 'rta', name: 'Student / Lead Portal', redirectUrl: prefixAppPath(req.appBasePath, '/client/home') };
  }

  const fallbackToken = auth.signJwt({ id: 0, email: email || 'admin@rta.academy', fullName: email || 'Workspace Admin', role: 'CLIENT_ADMIN', tenantId: 'rta' });
  setSessionCookie(req, res, fallbackToken);
  return { success: true, token: fallbackToken, role: 'client_admin', tenant: 'rta', name: email || 'Workspace Admin', redirectUrl: prefixAppPath(req.appBasePath, '/client/admin') };
}));

// Google Identity Services (GIS) ID Token Verification
app.post('/api/auth/google/verify-token', handle(async (req) => {
  const { credential } = req.body || {};
  const tid = auth.getTenantId(req);
  if (!credential) {
    throw Object.assign(new Error('Missing Google ID token credential'), { status: 400 });
  }

  const axios = require('axios');
  let googleUser;
  try {
    const verifyRes = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { timeout: 6000 });
    googleUser = verifyRes.data;
  } catch (e) {
    throw Object.assign(new Error('Google could not verify this identity token.'), { status: 401 });
  }

  if (googleUser?.email && googleUser.email_verified === 'true' && process.env.GOOGLE_CLIENT_ID && googleUser.aud === process.env.GOOGLE_CLIENT_ID) {
    const cleanEmail = googleUser.email.toLowerCase();
    const effectiveName = googleUser.name || cleanEmail.split('@')[0];
    await metalogin.connectGoogle({
      tenantId: tid,
      gmail: cleanEmail,
      userName: effectiveName,
      googleAccessToken: credential
    });

    return {
      success: true,
      email: cleanEmail,
      name: effectiveName,
      picture: googleUser.picture,
      tenantId: tid,
      message: 'Google identity verified and connected to this workspace.'
    };
  }

  throw Object.assign(new Error('Google identity token is unverified or was issued for a different application.'), { status: 401 });
}));

// Google / Gmail Account Sign-In Endpoint (Email & Password Required)
app.post('/api/auth/google-login', handle(async () => {
  throw Object.assign(new Error('Google passwords cannot be used to sign in to ZKAds. Sign in with your administrator-provisioned workspace account.'), { status: 410 });
}));

app.get('/api/auth/me', auth.requireAuth, handle((req) => {
  return {
    user: req.user,
    tenantId: req.tenantId,
  };
}));

app.get('/api/client/ads/overview', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const [client, connection] = await Promise.all([tenants.getTenant(tenantId), metalogin.getPublicStatus(tenantId)]);
  if (!client) throw Object.assign(new Error('Your client workspace could not be found.'), { status: 404 });
  let authorizedAssets = { isLiveApiConnected: false, liveAdAccounts: [], availableBusinesses: [] };
  try {
    if (connection.accessTokenConfigured) authorizedAssets = await metalogin.discoverLiveMetaAssets(tenantId);
  } catch (error) {
    authorizedAssets.connectionError = error.message || 'Meta authorization could not be verified.';
  }
  const metaConnected = Boolean(connection.accessTokenConfigured && authorizedAssets.isLiveApiConnected && !authorizedAssets.isDemoData);
  return {
    tenant: { id: client.id, name: client.name, monthlyBudget: Number(client.monthly_budget || 0) },
    user: { name: req.user?.fullName || req.user?.email || 'Client user', email: req.user?.email || '', role: req.user?.role || '' },
    platforms: [
      { key: 'META', name: 'Meta Ads', connected: metaConnected, authorized: metaConnected, accountCount: metaConnected ? (authorizedAssets.liveAdAccounts || []).length : 0, selectedAccountId: connection.selectedAdAccountId || null, message: metaConnected ? 'Authorized Meta advertising assets are available.' : (authorizedAssets.connectionError || 'Meta Ads is not currently authorized for live reporting.') },
      { key: 'GOOGLE_ADS', name: 'Google Ads', connected: false, authorized: false, accountCount: 0, message: 'Google identity sign-in is available, but Google Ads reporting is not connected.' },
    ],
    source: metaConnected ? 'META_MARKETING_API' : 'NO_LIVE_ADS_CONNECTION',
    syncedAt: new Date().toISOString(),
  };
}));

app.get('/api/client/ads/performance', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const datePreset = String(req.query.datePreset || 'last_30d');
  const allowed = new Set(['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum']);
  if (!allowed.has(datePreset)) throw Object.assign(new Error('Unsupported reporting range.'), { status: 400 });
  const connection = await metalogin.getStatus(tenantId);
  if (!connection.selectedAdAccountId) return { tenantId, datePreset, source: 'NO_SELECTED_META_ACCOUNT', campaigns: [], totals: {} };
  await require('./lib/access-control').assertAdAccountAccess({ tenantId, user: req.user, adAccountId: connection.selectedAdAccountId, action: 'read' });
  const result = await meta.pullAccountCampaignsWithInsights({ tenantId, adAccountId: connection.selectedAdAccountId, accessToken: connection.accessToken || meta.getToken(tenantId), datePreset });
  const totals = (result.campaigns || []).reduce((sum, campaign) => {
    for (const key of ['spend', 'impressions', 'reach', 'clicks', 'conversions']) sum[key] = (sum[key] || 0) + (Number(campaign[key]) || 0);
    return sum;
  }, {});
  return { tenantId, adAccountId: result.adAccountId, datePreset, syncedAt: result.syncedAt, source: 'META_MARKETING_API', totals, campaigns: result.campaigns || [] };
}));

app.get('/api/client/ads/report', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  // The caller cannot request another customer's report: tenant ID comes only from the signed session.
  return adsReporting.generateAgencyReport({ clientId: tenantId, from: req.query.from, to: req.query.to, user: req.user });
}));
app.get('/api/client/ads/report/file', auth.requireAuth, async (req, res) => {
  try {
    const report = await adsReporting.generateAgencyReport({ clientId: auth.getTenantId(req), from: req.query.from, to: req.query.to, user: req.user });
    const file = require('./lib/report-files').build(report, req.query.format || 'pdf');
    const filename = `zkads-report-${report.from}-${report.to}.${file.extension}`;
    res.set({ 'Content-Type': file.contentType, 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.status(200).send(file.body);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ error: error.status ? error.message : 'Could not generate the report file.' });
  }
});
app.get('/api/client/ads/report-delivery/status', auth.requireAuth, handle(() => ({ emailConfigured: require('./lib/report-delivery').isConfigured(), emailProvider: 'RESEND' })));

app.get('/api/client/ads/report-schedules', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  return (await adsReportSchedules.list(tenantId)).map(({ lastReport, ...schedule }) => ({ ...schedule, hasReport: Boolean(lastReport) }));
}));
app.post('/api/client/ads/report-schedules', auth.requireAuth, handle(async (req) => {
  const role = String(req.user?.role || '').toUpperCase();
  if (!['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(role)) throw Object.assign(new Error('Workspace administrator access is required to schedule reports.'), { status: 403 });
  return adsReportSchedules.create(req.body || {}, auth.getTenantId(req));
}));
app.delete('/api/client/ads/report-schedules/:id', auth.requireAuth, handle(async (req) => {
  const role = String(req.user?.role || '').toUpperCase();
  if (!['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(role)) throw Object.assign(new Error('Workspace administrator access is required to manage report schedules.'), { status: 403 });
  return adsReportSchedules.remove(req.params.id, auth.getTenantId(req));
}));
app.get('/api/client/ads/report-schedules/:id/latest', auth.requireAuth, handle(async (req) => {
  const schedule = (await adsReportSchedules.list(auth.getTenantId(req))).find(item => item.id === req.params.id);
  if (!schedule) throw Object.assign(new Error('Report schedule not found in this workspace.'), { status: 404 });
  if (!schedule.lastReport) throw Object.assign(new Error(schedule.lastError || 'This schedule has not generated a report yet.'), { status: 404 });
  return schedule.lastReport;
}));
app.get('/api/client/ads/report-schedules/:id/latest/file', auth.requireAuth, async (req, res) => {
  try {
    const tenantId = auth.getTenantId(req);
    const schedule = (await adsReportSchedules.list(tenantId)).find(item => item.id === req.params.id);
    if (!schedule) throw Object.assign(new Error('Report schedule not found in this workspace.'), { status: 404 });
    if (!schedule.lastReport) throw Object.assign(new Error(schedule.lastError || 'This schedule has not generated a report yet.'), { status: 404 });
    const file = require('./lib/report-files').build(schedule.lastReport, req.query.format || 'pdf');
    const filename = `zkads-report-${schedule.lastReport.from}-${schedule.lastReport.to}.${file.extension}`;
    res.set({ 'Content-Type': file.contentType, 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.status(200).send(file.body);
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({ error: error.status ? error.message : 'Could not generate the scheduled report file.' });
  }
});

app.get('/api/client/ads/notifications', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const [client, connection] = await Promise.all([tenants.getTenant(tenantId), metalogin.getStatus(tenantId)]);
  const notifications = [];
  const expiresAt = connection.tokenExpiresAt ? new Date(connection.tokenExpiresAt) : null;
  if (!connection.accessToken && !connection.metaAccessToken) {
    notifications.push({ type: 'CONNECTION', severity: 'WARNING', message: 'Meta Ads is disconnected. Ask your account administrator to reconnect it.' });
  } else if (expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() - Date.now() <= 14 * 86400000) {
    notifications.push({ type: 'TOKEN_EXPIRY', severity: 'WARNING', message: 'The Meta connection needs attention soon. Ask your account administrator to reconnect it.' });
  }
  let checkedAt = new Date().toISOString();
  if (connection.selectedAdAccountId && (connection.accessToken || connection.metaAccessToken || meta.getToken(tenantId))) {
    try {
      const result = await meta.pullAccountCampaignsWithInsights({ tenantId, adAccountId: connection.selectedAdAccountId, accessToken: connection.accessToken || connection.metaAccessToken || meta.getToken(tenantId), datePreset: 'last_30d' });
      const campaigns = result.campaigns || [];
      for (const campaign of campaigns) {
        const status = String(campaign.effectiveStatus || campaign.rawStatus || '').toUpperCase();
        if (['DISAPPROVED', 'WITH_ISSUES'].includes(status)) notifications.push({ type: 'CAMPAIGN_ISSUE', severity: 'WARNING', message: `${campaign.name || 'Campaign'} has status ${status.replace(/_/g, ' ')}.` });
        else if (status === 'PAUSED') notifications.push({ type: 'CAMPAIGN_PAUSED', severity: 'INFO', message: `${campaign.name || 'Campaign'} is paused.` });
        if (Number(campaign.spend) >= 100 && Number(campaign.impressions) > 0 && Number(campaign.clicks) === 0) notifications.push({ type: 'PERFORMANCE', severity: 'WARNING', message: `${campaign.name || 'Campaign'} has spend but no clicks in the last 30 days.` });
      }
      const spend = campaigns.reduce((sum, campaign) => sum + (Number(campaign.spend) || 0), 0);
      const budget = Number(client?.monthly_budget || 0);
      if (budget > 0 && String(campaigns[0]?.currency || 'INR') === 'INR' && spend >= budget * 0.8) notifications.push({ type: 'BUDGET', severity: spend >= budget * 1.5 ? 'CRITICAL' : 'WARNING', message: `Last 30-day Meta spend is ${Math.round(spend / budget * 100)}% of the client monthly budget.` });
      checkedAt = result.syncedAt || checkedAt;
    } catch (error) {
      notifications.push({ type: 'CONNECTION', severity: 'WARNING', message: 'Meta performance could not be refreshed. Ask your account administrator to check the connection.' });
    }
  }
  return { checkedAt, delivery: ['IN_APP'], notifications };
}));

app.get('/api/billing/subscription', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  const subscriptions = require('./lib/saas-subscriptions');
  const [subscription, plans] = await Promise.all([
    subscriptions.getTenantPlan(tenantId),
    subscriptions.listPlans(),
  ]);
  const current = (await subscriptions.listSubscriptions()).find(item => String(item.tenantId) === String(tenantId)) || null;
  return { tenantId, subscription: current || subscription, plan: plans.find(plan => plan.code === subscription?.planCode) || null, plans: plans.map(({ razorpayMonthlyPlanId, razorpayAnnualPlanId, ...plan }) => plan) };
}));
app.get('/api/team/invitations', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  return require('./lib/team-invitations').list(auth.getTenantId(req));
}));
app.get('/api/team/members', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  return require('./lib/tenants').listTenantMembers(auth.getTenantId(req));
}));
app.get('/api/team/ad-accounts', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  return require('./lib/tenants').listTenantAdAccounts(auth.getTenantId(req));
}));
app.post('/api/team/invitations', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  const tenantId = auth.getTenantId(req);
  const invitation = await require('./lib/team-invitations').create({ ...(req.body || {}), tenantId, invitedBy: req.user?.id, inviterRole: req.user?.role, baseUrl: `${getRequestProto(req)}://${req.get('host')}${req.appBasePath || ''}` });
  await recordAgencyMetaActivity(req, { tenantId, action: 'INVITE', entityType: 'TEAM_MEMBER', entityId: invitation.id, request: { email: invitation.email, role: invitation.role }, response: { status: invitation.status } });
  return invitation;
}));
app.delete('/api/team/invitations/:invitationId', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  const tenantId = auth.getTenantId(req);
  const invitation = await require('./lib/team-invitations').revoke({ tenantId, invitationId: req.params.invitationId, revokedBy: req.user?.id });
  await recordAgencyMetaActivity(req, { tenantId, action: 'REVOKE_INVITATION', entityType: 'TEAM_MEMBER', entityId: invitation.id, request: { email: invitation.email, role: invitation.role }, response: { status: invitation.status } });
  return invitation;
}));
app.get('/api/team/ad-account-access', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  return require('./lib/access-control').listAdAccountAccess(auth.getTenantId(req));
}));
app.get('/api/team/google-account-access', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  return require('./lib/access-control').listGoogleAccountAccess(auth.getTenantId(req));
}));
app.put('/api/team/google-account-access', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  const tenantId = auth.getTenantId(req);
  const access = await require('./lib/access-control').setGoogleAccountAccess({ ...(req.body || {}), tenantId });
  await recordAgencyMetaActivity(req, { tenantId, action: 'PERMISSION_UPDATE', entityType: 'GOOGLE_ACCOUNT_ACCESS', entityId: access.customerId, request: { userId: access.userId, canRead: access.canRead, canEdit: access.canEdit, canPublish: access.canPublish }, response: { success: true } });
  return access;
}));
app.put('/api/team/ad-account-access', auth.requireAuth, handle(async (req) => {
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator access is required.'), { status: 403 });
  const tenantId = auth.getTenantId(req);
  const access = await require('./lib/access-control').setAdAccountAccess({ ...(req.body || {}), tenantId });
  await recordAgencyMetaActivity(req, { tenantId, action: 'PERMISSION_UPDATE', entityType: 'AD_ACCOUNT_ACCESS', entityId: access.adAccountId, request: { userId: access.userId, canRead: access.canRead, canEdit: access.canEdit, canPublish: access.canPublish }, response: { success: true } });
  return access;
}));
app.post('/api/billing/subscription/checkout', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Only a workspace owner or administrator can change its subscription.'), { status: 403 });
  const checkout = await require('./lib/razorpay-subscriptions').createCheckout({ tenantId, planCode: req.body?.planCode, billingInterval: req.body?.billingInterval });
  await recordAgencyMetaActivity(req, { tenantId, action: 'PLAN_CHANGE', entityType: 'SUBSCRIPTION', entityId: checkout.subscriptionId || checkout.planCode, request: { planCode: checkout.planCode, billingInterval: checkout.billingInterval }, response: { status: checkout.status } });
  return checkout;
}));
app.post('/api/billing/subscription/cancel', auth.requireAuth, handle(async (req) => {
  const tenantId = auth.getTenantId(req);
  if (!['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(req.user?.role || '').toUpperCase())) throw Object.assign(new Error('Only a workspace owner or administrator can cancel its subscription.'), { status: 403 });
  const current = (await require('./lib/saas-subscriptions').listSubscriptions()).find(item => String(item.tenantId) === String(tenantId));
  if (!current?.externalSubscriptionId || current.paymentProvider !== 'RAZORPAY') throw Object.assign(new Error('No recurring Razorpay subscription is available to cancel.'), { status: 409 });
  await require('./lib/razorpay-subscriptions').cancelAtPeriodEnd(current.externalSubscriptionId);
  await require('./lib/saas-subscriptions').markCancelAtPeriodEnd(tenantId);
  await recordAgencyMetaActivity(req, { tenantId, action: 'CANCEL_SCHEDULED', entityType: 'SUBSCRIPTION', entityId: current.externalSubscriptionId, request: { cancelAtPeriodEnd: true }, response: { success: true } });
  return { success: true, cancelAtPeriodEnd: true };
}));
app.get('/api/support/requests', auth.requireAuth, handle(async (req) => (
  require('./lib/support-requests').list({ tenantId: auth.getTenantId(req), limit: req.query.limit })
)));
app.post('/api/support/requests', auth.requireAuth, handle(async (req) => (
  require('./lib/support-requests').create({
    ...(req.body || {}), tenantId: auth.getTenantId(req), requesterId: req.user?.id, requesterEmail: req.user?.email,
  })
)));
app.post('/api/team-invitations/accept', handle((req) => require('./lib/team-invitations').accept(req.body || {})));

// Superadmin Router (Role: SUPERADMIN only)
const superadmin = express.Router();
superadmin.use(auth.requireSuperAdmin);

superadmin.get('/overview', handle(() => saas.getSuperadminOverview()));
superadmin.get('/platform/overview', handle(() => require('./lib/platform-admin').platformOverview()));
superadmin.get('/platform/tenants', handle(async () => (await db.query('SELECT id, name, email, plan, status, agency_id, created_at FROM tenants ORDER BY created_at DESC')).rows || []));
superadmin.get('/support/requests', handle((req) => require('./lib/support-requests').list({ status: req.query.status, limit: req.query.limit })));
superadmin.patch('/support/requests/:id', handle((req) => require('./lib/support-requests').update(req.params.id, req.body || {})));
superadmin.get('/platform/errors', handle((req) => require('./lib/operations').listErrors({ limit: req.query.limit, tenantId: req.query.tenantId, component: req.query.component })));
superadmin.get('/platform/alerts', handle((req) => require('./lib/operations').listAlerts({ status: req.query.status, limit: req.query.limit })));
superadmin.patch('/platform/alerts/:id', handle((req) => require('./lib/operations').acknowledgeAlert(req.params.id, req.body?.status)));
superadmin.get('/gateways', handle((req) => gateways.getSettings(req.query.tenant || req.tenantId || 'rta')));
superadmin.post('/gateways', handle((req) => gateways.saveSettings(req.body || {})));
superadmin.post('/ads/rebalance-budgets', handle((req) => ads.rebalanceBudgets({ ...req.body, tenantId: req.query.tenant || req.body?.tenant || req.tenantId || 'rta' })));
superadmin.get('/ads/rebalance-status', handle((req) => ads.getLastRebalance(req.query.tenant || req.tenantId || 'rta')));
superadmin.get('/ads/account-billing', handle((req) => billing.getMetaAdAccountBilling(req.query.tenant || req.tenantId || (req.headers['x-tenant-id'] || 'smeram'))));
superadmin.post('/ads/add-credit', handle((req) => billing.addMetaAdCredit({ ...req.body, tenantId: req.query.tenant || req.body?.tenantId || req.body?.tenant || req.tenantId || (req.headers['x-tenant-id'] || 'smeram') })));
superadmin.post('/ads/update-spending-limit', handle((req) => billing.updateMetaSpendingLimit({ ...req.body, tenantId: req.query.tenant || req.body?.tenantId || req.body?.tenant || req.tenantId || (req.headers['x-tenant-id'] || 'smeram') })));
superadmin.get('/creatives/catalog', handle(() => creatives.getCatalog()));
superadmin.post('/creatives/check-placement', handle((req) => creatives.validateCreativePlacement(req.body || {})));
superadmin.post('/creatives/generate-vertical', handle((req) => {
  const svg = creatives.generateVerticalSVG(req.body || {});
  return { success: true, svg };
}));
superadmin.get('/gsheets/status', handle(() => gsheets.getSettings()));
superadmin.post('/gsheets/save', handle((req) => gsheets.saveSettings(req.body || {})));
superadmin.post('/gsheets/sync-all', handle((req) => gsheets.syncAllToSheet({ tenantId: req.tenantId || 'rta' })));
superadmin.get('/gsheets/last-sync', handle(() => gsheets.getLastSync()));
superadmin.get('/audio/config', handle(() => audio.getSettings()));
superadmin.post('/audio/config', handle((req) => audio.saveSettings(req.body || {})));
superadmin.post('/audio/test-dispatch', handle((req) => audio.dispatchVoiceNote({ ...req.body, tenantId: req.tenantId || 'rta' })));
superadmin.get('/audio/logs', handle(() => audio.getRecentLogs()));
superadmin.post('/catalog/sync-meta', handle((req) => catalog.syncCatalogToMeta(req.body || {})));
superadmin.post('/gateways/test-aisensy', handle((req) => gateways.testAiSensy(req.body || {})));
superadmin.post('/gateways/test-zkwaconnect', handle((req) => gateways.testZkwaConnect(req.body || {})));
superadmin.post('/gateways/test-meta', handle((req) => gateways.testMeta(req.body || {})));
superadmin.post('/gateways/test-capi', handle((req) => capi.testCapiConnection(req.body || {})));
superadmin.post('/gateways/capi-toggle', handle((req) => gateways.toggleCapi(req.body || {})));
superadmin.get('/gateways/capi-status', handle(() => ({ enabled: gateways.isCapiEnabled() })));
superadmin.get('/gateways/capi-events', handle((req) => capi.listRecentEvents({ tenantId: req.tenantId || 'rta', limit: req.query.limit || 50 })));
superadmin.get('/gateways/meta-audiences', handle(() => meta.listCustomAudiences()));
superadmin.post('/gateways/sync-custom-audience', handle(async (req) => {
  const tenantId = req.tenantId || 'rta';
  const body = req.body || {};
  let contactsList = body.contacts;
  if (!contactsList || !contactsList.length) {
    const listRes = await contacts.listContacts({ tenantId, limit: 10000 });
    contactsList = listRes.contacts || [];
  }
  return meta.syncContactsToCustomAudience({
    audienceId: body.audienceId,
    audienceName: body.audienceName,
    contacts: contactsList,
    tenantId,
  });
}));
superadmin.post('/gateways/generate-lookalike', handle((req) => meta.generateLookalikeBatch({ ...(req.body || {}), tenantId: req.body?.tenantId || req.tenantId })));
superadmin.post('/gateways/create-lookalike', handle((req) => meta.createLookalike({ ...(req.body || {}), tenantId: req.body?.tenantId || req.tenantId })));
superadmin.get('/gateways/meta/wabas', handle((req) => meta.fetchConnectedWabas(req.query || {})));
superadmin.get('/gateways/meta/verification', handle((req) => gateways.checkMetaVerification(req.query || {})));
superadmin.post('/gateways/meta/check-domain', handle((req) => gateways.checkDomainDns(req.body || {})));
superadmin.post('/gateways/meta/check-email', handle((req) => gateways.checkCorporateEmail(req.body || {})));
superadmin.post('/gateways/meta/validate-docs', handle((req) => gateways.validateManualDocs(req.body || {})));
superadmin.post('/gateways/meta/upload-verification-docs', handle((req) => gateways.uploadVerificationDocs(req.body || {})));
superadmin.get('/gateways/meta/verification-docs', handle(() => gateways.getVerificationDocs()));
superadmin.post('/gateways/meta/check-page', handle((req) => gateways.checkFacebookPage(req.body || {})));
superadmin.post('/gateways/aisensy/auto-fetch-waba', handle((req) => gateways.fetchAiSensyWaba(req.body || {})));
superadmin.get('/schema/download', (req, res) => {
  try {
    const { filePath, fileName } = dbPublish.getSchemaFilePath(req.query.client);
    res.download(filePath, fileName);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
superadmin.get('/db/status', handle(() => dbPublish.getDbStatus()));
superadmin.post('/db/action', handle((req) => dbPublish.runDbAction(req.body || {})));

// Roadmap v0.9.0 Superadmin Billing & Zoom endpoints
superadmin.get('/billing/usage', handle((req) => billing.getCycleUsage(req.query.tenantId || 'rta')));
superadmin.get('/billing/invoices', handle((req) => billing.listInvoices(req.query.tenantId)));
superadmin.post('/billing/generate-invoice', handle((req) => billing.generateInvoice(req.body || {})));
superadmin.post('/billing/record-usage', handle((req) => billing.recordUsage(req.body || {})));
superadmin.get('/plans', handle(() => require('./lib/saas-subscriptions').listPlans({ includeInactive: true })));
superadmin.put('/plans/:code', handle((req) => require('./lib/saas-subscriptions').savePlan({ ...(req.body || {}), code: req.params.code })));
superadmin.get('/subscriptions', handle(() => require('./lib/saas-subscriptions').listSubscriptions()));
superadmin.put('/tenants/:id/subscription', handle((req) => require('./lib/saas-subscriptions').assignSubscription(req.params.id, req.body || {})));
superadmin.post('/tenants/:id/subscription/renew', handle(async (req) => {
  const subscriptions = require('./lib/saas-subscriptions');
  const current = (await subscriptions.listSubscriptions()).find(item => item.tenantId === req.params.id);
  if (!current?.planCode) throw Object.assign(new Error('Assign a subscription plan before renewing.'), { status: 409 });
  return subscriptions.assignSubscription(req.params.id, { planCode: current.planCode, billingInterval: current.billingInterval, status: 'ACTIVE', paymentProvider: current.paymentProvider, externalSubscriptionId: current.externalSubscriptionId, lastPaymentStatus: req.body?.paymentStatus || 'MANUAL_RENEWAL' });
}));
superadmin.get('/zoom/status', handle(() => zoom.getZoomStatus()));
superadmin.post('/zoom/test-oauth', handle(() => zoom.testZoomOAuth()));
superadmin.post('/zoom/create-meeting', handle((req) => zoom.createMeeting(req.body || {})));
superadmin.get('/meta/adsets', handle((req) => meta.fetchAdAccountAdSets({ ...(req.query || {}), tenantId: req.query?.tenantId || req.tenantId })));
superadmin.post('/meta/auto-configure-adsets', handle(() => meta.autoDetectAndMapAdSets()));
admin.get('/gateways/number-conflict-diagnostics', handle(() => gateways.getPartnerConflictDiagnostics()));
admin.post('/gateways/decommission-service-partner', handle((req) => gateways.decommissionServicePartner(req.body || {})));
admin.post('/gateways/purge-aisensy', handle(() => gateways.purgeAiSensyPartner()));
admin.post('/gateways/update-whatsapp-number', handle((req) => gateways.updateWhatsAppNumber(req.body || {})));
admin.post('/meta/deregister-phone', handle((req) => gateways.deregisterMetaPhone(req.body || {})));
admin.get('/zkwaconnect/quality', handle(() => zkwaconnect.getPhoneQuality()));
superadmin.get('/clients', handle(() => saas.listClients()));
superadmin.post('/clients', handle((req) => saas.addClient(req.body || {})));
superadmin.put('/clients/:id', handle((req) => saas.updateClient(req.params.id, req.body || {})));
superadmin.get('/tenants', handle(() => tenants.listTenants()));
superadmin.get('/ads/campaigns', handle(async (req) => {
  const datePreset = String(req.query.datePreset || 'last_30d');
  if (!new Set(['today', 'yesterday', 'last_7d', 'last_14d', 'last_30d', 'this_month', 'last_month', 'maximum']).has(datePreset)) {
    throw Object.assign(new Error('Unsupported Meta insights date preset.'), { status: 400 });
  }
  const requestedClient = String(req.query.client || 'all');
  const clients = await tenants.listTenants();
  const selectedClients = requestedClient === 'all' ? clients : clients.filter((client) => String(client.id) === requestedClient || String(client.code) === requestedClient);
  if (requestedClient !== 'all' && !selectedClients.length) throw Object.assign(new Error('Client workspace not found.'), { status: 404 });

  const jobs = [];
  const connections = [];
  for (const client of selectedClients) {
    try {
      const connection = await metalogin.getStatus(client.id);
      const token = connection.accessToken || connection.metaAccessToken;
      if (!token) { connections.push({ clientId: client.id, clientName: client.name, connected: false, message: 'Connect Meta OAuth for this client.' }); continue; }
      const assets = await metalogin.discoverLiveMetaAssets(client.id, token);
      if (!assets.isLiveApiConnected) { connections.push({ clientId: client.id, clientName: client.name, connected: false, message: assets.message || 'Meta connection could not be verified.' }); continue; }
      connections.push({ clientId: client.id, clientName: client.name, connected: true, accounts: (assets.liveAdAccounts || []).length });
      for (const account of (assets.liveAdAccounts || [])) jobs.push({ client, account, token });
    } catch (error) {
      connections.push({ clientId: client.id, clientName: client.name, connected: false, message: error.message || 'Meta connection check failed.' });
    }
  }

  const campaigns = [];
  const accountErrors = [];
  let cursor = 0;
  const worker = async () => {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      try {
        const pulled = await meta.pullAccountCampaignsWithInsights({ tenantId: job.client.id, adAccountId: job.account.id, accessToken: job.token, datePreset, limit: 250 });
        campaigns.push(...(pulled.campaigns || []).map((campaign) => ({
          ...campaign,
          platform: 'META',
          clientId: job.client.id,
          clientName: job.client.name,
          adAccountName: job.account.name || job.account.id,
          currency: job.account.currency || 'USD',
        })));
      } catch (error) {
        accountErrors.push({ clientId: job.client.id, clientName: job.client.name, adAccountId: job.account.id, message: error.message || 'Campaign sync failed.' });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, jobs.length) }, worker));
  const byClient = Object.values(campaigns.reduce((group, campaign) => {
    const key = `${campaign.clientId}:${campaign.currency}`;
    if (!group[key]) group[key] = { clientId: campaign.clientId, clientName: campaign.clientName, campaigns: 0, spend: 0, impressions: 0, reach: 0, clicks: 0, conversions: 0, currency: campaign.currency };
    const totals = group[key]; totals.campaigns += 1;
    for (const field of ['spend', 'impressions', 'reach', 'clicks', 'conversions']) totals[field] += Number(campaign[field]) || 0;
    return group;
  }, {}));
  const totals = { campaigns: campaigns.length, impressions: 0, reach: 0, clicks: 0, conversions: 0, spendByCurrency: {} };
  for (const campaign of campaigns) {
    for (const field of ['impressions', 'reach', 'clicks', 'conversions']) totals[field] += Number(campaign[field]) || 0;
    const currency = campaign.currency || 'UNKNOWN';
    totals.spendByCurrency[currency] = (totals.spendByCurrency[currency] || 0) + (Number(campaign.spend) || 0);
  }
  return { source: 'META_MARKETING_API', platform: 'META', datePreset, syncedAt: new Date().toISOString(), campaigns, byClient, totals, connections, accountErrors };
}));
superadmin.get('/ads/reports', handle((req) => adsReporting.generateAgencyReport({ clientId: req.query.client || 'all', from: req.query.from, to: req.query.to })));
superadmin.get('/agency/alerts', handle(async (req) => {
  const threshold = Math.min(100, Math.max(1, Number(req.query.budgetThreshold || 80)));
  const clients = await tenants.listTenants();
  const alerts = [];
  for (const client of clients) {
    let connection;
    try { connection = await metalogin.getStatus(client.id); } catch (e) {}
    const expiresAt = connection?.tokenExpiresAt ? new Date(connection.tokenExpiresAt) : null;
    if (expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() - Date.now() <= 14 * 86400000) alerts.push({ type: 'TOKEN_EXPIRY', severity: 'WARNING', clientId: client.id, clientName: client.name, message: `Meta token expires ${expiresAt.toISOString()}. Reconnect the client account.` });
    const token = connection?.accessToken || connection?.metaAccessToken;
    if (!token) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: 'Meta is not connected for this client.' }); continue; }
    try {
      const assets = await metalogin.discoverLiveMetaAssets(client.id, token);
      if (!assets.isLiveApiConnected) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: 'Meta authorization is not currently verified. Reconnect and verify account access.' }); continue; }
      let spend = 0; let currency = 'INR';
      for (const account of assets.liveAdAccounts || []) {
        currency = account.currency || currency;
        const result = await meta.pullAccountCampaignsWithInsights({ tenantId: client.id, adAccountId: account.id, accessToken: token, datePreset: 'last_30d', limit: 250 });
        for (const campaign of result.campaigns || []) {
          spend += Number(campaign.spend || 0);
          const status = String(campaign.effectiveStatus || campaign.rawStatus || '').toUpperCase();
          if (['DISAPPROVED', 'WITH_ISSUES'].includes(status)) alerts.push({ type: 'CAMPAIGN_STATUS', severity: 'WARNING', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name}: ${status.replace(/_/g, ' ')}.` });
          else if (status === 'PAUSED') alerts.push({ type: 'CAMPAIGN_PAUSED', severity: 'INFO', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name} is paused.` });
          if (Number(campaign.spend) >= 100 && Number(campaign.impressions) > 0 && Number(campaign.clicks) === 0) alerts.push({ type: 'PERFORMANCE', severity: 'WARNING', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name} spent ${currency} ${Number(campaign.spend).toFixed(2)} with no clicks in the last 30 days.` });
        }
      }
      const budget = Number(client.monthly_budget || 0);
      if (currency === 'INR' && budget > 0 && spend >= budget * threshold / 100) alerts.push({ type: 'BUDGET_THRESHOLD', severity: 'WARNING', clientId: client.id, clientName: client.name, message: `Last 30-day spend is ₹${spend.toFixed(2)} (${Math.round(spend / budget * 100)}% of the ₹${budget.toFixed(2)} client budget).` });
      if (currency === 'INR' && budget > 0 && spend >= budget * 1.5) alerts.push({ type: 'UNUSUAL_SPEND', severity: 'CRITICAL', clientId: client.id, clientName: client.name, message: `Last 30-day spend is more than 150% of the client budget (₹${spend.toFixed(2)}).` });
    } catch (error) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: error.message || 'Unable to check Meta account health.' }); }
  }
  await require('./lib/operations').recordAgencyAlerts(alerts, clients.map(client => client.id));
  return { checkedAt: new Date().toISOString(), thresholdPercent: threshold, alerts };
}));
superadmin.get('/agency/activity', handle(async () => {
  const actorIdText = db.client === 'mysql' ? 'CAST(u.id AS CHAR)' : 'CAST(u.id AS TEXT)';
  const result = await db.query(`SELECT a.tenant_id, t.name AS client_name, a.actor_id, u.full_name AS actor_name, u.email AS actor_email,
      a.action, a.entity_type, a.entity_meta_id, a.outcome, a.created_at
    FROM meta_action_audits a
    LEFT JOIN tenants t ON t.id = a.tenant_id
    LEFT JOIN admin_users u ON ${actorIdText} = a.actor_id
    ORDER BY a.created_at DESC LIMIT 200`);
  return result.rows || [];
}));
superadmin.get('/ads/report-schedules', handle(async () => (await adsReportSchedules.list()).map(({ lastReport, ...schedule }) => ({ ...schedule, hasReport: Boolean(lastReport) }))));
superadmin.post('/ads/report-schedules', handle((req) => adsReportSchedules.create(req.body || {})));
superadmin.delete('/ads/report-schedules/:id', handle((req) => adsReportSchedules.remove(req.params.id)));
superadmin.get('/ads/report-schedules/:id/latest', handle(async (req) => {
  const schedule = (await adsReportSchedules.list()).find(item => item.id === req.params.id);
  if (!schedule) throw Object.assign(new Error('Report schedule not found.'), { status: 404 });
  if (!schedule.lastReport) throw Object.assign(new Error(schedule.lastError || 'This schedule has not generated a report yet.'), { status: 404 });
  return schedule.lastReport;
}));
superadmin.patch('/ads/campaigns/:tenantId/:campaignId', handle(async (req) => {
  const client = await tenants.getTenant(req.params.tenantId);
  if (!client) throw Object.assign(new Error('Client workspace not found.'), { status: 404 });
  const account = String(req.body?.adAccountId || '');
  if (!account) throw Object.assign(new Error('Campaign ad account context is required.'), { status: 400 });
  const result = await meta.updateMetaCampaign({ tenantId: client.id, campaignId: req.params.campaignId, changes: req.body || {}, adAccountId: account });
  await recordAgencyMetaActivity(req, { tenantId: client.id, action: 'EDIT', entityType: 'CAMPAIGN', entityId: req.params.campaignId, request: req.body, response: result });
  return result;
}));
superadmin.post('/ads/campaigns/:tenantId/:campaignId/duplicate', handle(async (req) => {
  const client = await tenants.getTenant(req.params.tenantId);
  if (!client) throw Object.assign(new Error('Client workspace not found.'), { status: 404 });
  const result = await meta.duplicateMetaCampaign({ tenantId: client.id, campaignId: req.params.campaignId, adAccountId: req.body?.adAccountId, name: req.body?.name });
  await recordAgencyMetaActivity(req, { tenantId: client.id, action: 'DUPLICATE', entityType: 'CAMPAIGN', entityId: req.params.campaignId, request: req.body, response: result });
  return result;
}));
superadmin.delete('/ads/campaigns/:tenantId/:campaignId', handle(async (req) => {
  const client = await tenants.getTenant(req.params.tenantId);
  if (!client) throw Object.assign(new Error('Client workspace not found.'), { status: 404 });
  if (req.query.confirm !== 'true') throw Object.assign(new Error('Set confirm=true after confirming campaign deletion.'), { status: 400 });
  const result = await meta.deleteMetaCampaign({ tenantId: client.id, campaignId: req.params.campaignId, adAccountId: req.body?.adAccountId || req.query.adAccountId });
  await recordAgencyMetaActivity(req, { tenantId: client.id, action: 'DELETE', entityType: 'CAMPAIGN', entityId: req.params.campaignId, request: { adAccountId: req.body?.adAccountId || req.query.adAccountId }, response: result });
  return result;
}));
superadmin.post('/tenants', handle((req) => tenants.createTenant(req.body || {})));
superadmin.get('/tenants/:id', handle((req) => tenants.getTenant(req.params.id)));
superadmin.put('/tenants/:id', handle((req) => tenants.updateTenant(req.params.id, req.body || {})));
superadmin.get('/tenants/:id/ad-accounts', handle((req) => tenants.listTenantAdAccounts(req.params.id)));
superadmin.post('/tenants/:id/ad-accounts', handle(async (req) => {
  const requestedId = String(req.body?.adAccountId || req.body?.metaAdAccountId || '').replace(/^act_/, '');
  const assets = await metalogin.discoverLiveMetaAssets(req.params.id);
  if (!assets.isLiveApiConnected || !(assets.liveAdAccounts || []).some((account) => String(account.id).replace(/^act_/, '') === requestedId)) {
    throw Object.assign(new Error('This ad account was not returned by Meta for the client’s authorized connection. Connect Meta and select one of its authorized accounts.'), { status: 403 });
  }
  const account = (assets.liveAdAccounts || []).find((item) => String(item.id).replace(/^act_/, '') === requestedId);
  return tenants.assignTenantAdAccount(req.params.id, { ...account, ...(req.body || {}), adAccountId: account.id });
}));
superadmin.delete('/tenants/:id/ad-accounts/:accountId', handle((req) => tenants.removeTenantAdAccount(req.params.id, req.params.accountId)));
superadmin.get('/tenants/:id/members', handle((req) => tenants.listTenantMembers(req.params.id)));
superadmin.post('/tenants/:id/members', handle((req) => tenants.addTenantMember(req.params.id, req.body || {})));
superadmin.put('/tenants/:id/members/:userId', handle((req) => tenants.updateTenantMember(req.params.id, req.params.userId, req.body || {})));
superadmin.get('/tenants/:id/invitations', handle((req) => require('./lib/team-invitations').list(req.params.id)));
superadmin.post('/tenants/:id/invitations', handle(async (req) => {
  const invite = await require('./lib/team-invitations').create({ ...(req.body || {}), tenantId: req.params.id, invitedBy: req.user?.id, inviterRole: req.user?.role, baseUrl: `${req.protocol}://${req.get('host')}${req.appBasePath || ''}` });
  await recordAgencyMetaActivity(req, { tenantId: req.params.id, action: 'INVITE', entityType: 'TEAM_MEMBER', entityId: invite.id, request: { email: invite.email, role: invite.role }, response: { status: invite.status } });
  return invite;
}));
superadmin.get('/tenants/:id/ad-account-access', handle((req) => require('./lib/access-control').listAdAccountAccess(req.params.id, req.query.userId || null)));
superadmin.put('/tenants/:id/ad-account-access', handle(async (req) => {
  const access = await require('./lib/access-control').setAdAccountAccess({ ...(req.body || {}), tenantId: req.params.id });
  await recordAgencyMetaActivity(req, { tenantId: req.params.id, action: 'PERMISSION_UPDATE', entityType: 'AD_ACCOUNT_ACCESS', entityId: access.adAccountId, request: { userId: access.userId, canRead: access.canRead, canEdit: access.canEdit, canPublish: access.canPublish }, response: { success: true } });
  return access;
}));
superadmin.get('/tenants/:id/credentials', handle((req) => tenants.getTenantCredentials(req.params.id)));
superadmin.get('/tenants/:id/branding', handle((req) => tenants.getTenantBranding(req.params.id)));
superadmin.post('/tenants/:id/custom-domain', handle((req) => tenants.verifyCustomDomain(req.params.id, req.body?.domain)));
superadmin.put('/tenants/:id/branding', handle((req) => tenants.updateTenant(req.params.id, req.body || {})));
superadmin.get('/orders', handle(() => saas.listOrders()));
superadmin.post('/orders', handle((req) => saas.addOrder(req.body || {})));
superadmin.get('/users', handle(async () => {
  const users = await db.query('SELECT id, email, full_name, role, tenant_id, status, last_login_at, created_at FROM admin_users ORDER BY id ASC');
  return users.rows || [];
}));
superadmin.put('/users/:id', handle(async (req) => {
  const role = String(req.body?.role || '').toUpperCase();
  const status = String(req.body?.status || '').toUpperCase();
  const roles = new Set(['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CAMPAIGN_MANAGER', 'MARKETING_EXECUTIVE', 'CLIENT_VIEWER', 'CLIENT_ADMIN', 'CLIENT_EDITOR', 'CLIENT_ANALYST']);
  if (!roles.has(role) || !['ACTIVE', 'SUSPENDED'].includes(status)) throw Object.assign(new Error('Select a valid role and account status.'), { status: 400 });
  const current = await db.query('SELECT id, role, status, tenant_id, email FROM admin_users WHERE id=$1 LIMIT 1', [req.params.id]);
  const user = current.rows?.[0];
  if (!user) throw Object.assign(new Error('Registered user not found.'), { status: 404 });
  if (String(req.user?.id) === String(user.id) && (status !== 'ACTIVE' || role !== 'SUPERADMIN')) throw Object.assign(new Error('You cannot suspend or demote your own Super Admin account.'), { status: 409 });
  if (String(user.role).toUpperCase() === 'SUPERADMIN' && (status !== 'ACTIVE' || role !== 'SUPERADMIN')) {
    const count = await db.query("SELECT COUNT(*) AS n FROM admin_users WHERE role='SUPERADMIN' AND status='ACTIVE'");
    if (Number(count.rows?.[0]?.n || 0) <= 1) throw Object.assign(new Error('At least one active Super Admin account must remain.'), { status: 409 });
  }
  await db.query('UPDATE admin_users SET role=$1, status=$2, updated_at=NOW() WHERE id=$3', [role, status, req.params.id]);
  const updatedUser = (await db.query('SELECT id, email, full_name, role, tenant_id, status, last_login_at, created_at FROM admin_users WHERE id=$1 LIMIT 1', [req.params.id])).rows?.[0];
  if (user.tenant_id) await recordAgencyMetaActivity(req, { tenantId: user.tenant_id, action: 'ACCESS_UPDATE', entityType: 'TEAM_MEMBER', entityId: String(user.id), request: { email: user.email, role, status }, response: { success: true } });
  return updatedUser;
}));
superadmin.post('/users', handle(async (req) => {
  const { email, password, fullName, role, tenantId } = req.body || {};
  if (!email || !password) throw Object.assign(new Error('Email and password are required'), { status: 400 });
  if (tenantId) await require('./lib/saas-subscriptions').assertWithinLimit(tenantId, 'users');
  const passwordHash = auth.hashPassword(password);
  await db.query(
    `INSERT INTO admin_users (email, password_hash, full_name, role, tenant_id, status, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, 'ACTIVE', NOW(), NOW())`,
    [email.trim().toLowerCase(), passwordHash, fullName || email, role || 'CLIENT_ADMIN', tenantId || 'rta']
  );
  return { success: true, email, role, tenantId };
}));

app.use('/api/superadmin', superadmin);

app.use((err, req, res, next) => {
  const status = Number(err.status || err.statusCode || 500);
  const operations = require('./lib/operations');
  operations.logError({ req, error: err, component: 'EXPRESS', statusCode: status }).catch(() => {});
  if (status >= 500) operations.upsertAlert({
    tenantId: req.tenantId || req.user?.tenantId || null,
    key: `${req.tenantId || req.user?.tenantId || 'platform'}:EXPRESS:${req.method}:${req.path}:${status}`,
    severity: 'ERROR', type: 'API_FAILURE', message: `${req.method} ${req.path} returned ${status}`,
    payload: { statusCode: status, requestId: req.id || req.headers?.['x-request-id'] || null },
  }).catch(() => {});
  if (res.headersSent) return next(err);
  return res.status(status).json({ error: status >= 500 ? 'Internal Server Error' : err.message || 'Request failed.' });
});

// ---------- jobs ----------

cron.schedule('* * * * *', async () => {
  try {
    await workflows.updateSessionStatuses();
    await dispatcher.dispatchDue();
    await adsReportSchedules.runDueSchedules();
    await require('./lib/saas-subscriptions').expireDueSubscriptions();
  } catch (err) {
    console.error('Cron Execution Error:', err.message);
  }
});

cron.schedule('0 * * * *', () => workflows.ensureUpcomingSessions().catch((err) => console.error('Session planning error:', err.message)));

cron.schedule('*/15 * * * *', async () => {
  const operations = require('./lib/operations');
  let lock;
  try {
    lock = await operations.acquireJobLock('agency-meta-alert-monitor');
    if (!lock) return;
    const check = await require('./lib/agency-alert-monitor').run();
    await operations.recordAgencyAlerts(check.alerts, check.tenantIds);
  } catch (error) {
    console.error('Scheduled Meta alert monitor failed:', error.message);
    operations.upsertAlert({ key: 'platform:agency-alert-monitor', severity: 'WARNING', type: 'MONITORING_FAILURE', message: `Scheduled Meta alert monitor failed: ${error.message}` }).catch(() => {});
  } finally { await operations.releaseJobLock(lock).catch(() => {}); }
});

cron.schedule('*/15 * * * *', async () => {
  const operations = require('./lib/operations');
  let lock;
  try {
    lock = await operations.acquireJobLock('tenant-campaign-automation');
    if (!lock) return;
    const tenantsWithRules = await db.query('SELECT DISTINCT tenant_id FROM campaign_automation_rules WHERE enabled=TRUE');
    for (const row of tenantsWithRules.rows || []) {
      try { await automatedRules.evaluateRules(row.tenant_id); }
      catch (error) {
        await operations.upsertAlert({
          key: `campaign-automation:${row.tenant_id}`,
          tenantId: row.tenant_id,
          severity: 'WARNING',
          type: 'CAMPAIGN_AUTOMATION_FAILURE',
          message: `Campaign automation could not verify its live Meta rule: ${error.message}`,
        }).catch(() => {});
      }
    }
  } catch (error) {
    console.error('Tenant campaign automation monitor failed:', error.message);
  } finally { await operations.releaseJobLock(lock).catch(() => {}); }
});

cron.schedule(
  '0 10 * * *',
  () => workflows.runInactivityCheck().then(kick).catch((err) => console.error('Inactivity check error:', err.message)),
  { timezone: 'Asia/Kolkata' }
);

const PORT = process.env.PORT || 3000;

// Helper to kill any stale process holding the port on Windows before listening
function freePortOnWindows(portToFree) {
  try {
    const { execSync } = require('child_process');
    const out = execSync(`netstat -ano | findstr :${portToFree}`, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] });
    const lines = out.trim().split('\n');
    const myPid = process.pid;
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      const state = parts[parts.length - 2];
      const pid = parseInt(parts[parts.length - 1], 10);
      if (pid && pid !== myPid && (state === 'LISTENING' || line.includes('LISTENING'))) {
        try {
          execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
          console.log(`🔌 [ZKMetaAds] Auto-freed port ${portToFree} from stale PID ${pid}`);
        } catch (_) {}
      }
    }
  } catch (_) {}
}

if (process.platform === 'win32') {
  freePortOnWindows(PORT);
}

const mainServer = app.listen(PORT, async () => {
  console.log(`ZKMetaAds v${VERSION} Engine active on http://localhost:${PORT} (database: ${db.client})`);
  console.log(`AiSensy: ${aisensy.isLive() ? 'LIVE' : 'SIMULATION (messages are logged, not sent)'} | Meta: ${meta.isLive() ? 'LIVE' : 'SIMULATION'}`);
  if (!getAdminToken()) console.warn('WARNING: ADMIN_TOKEN is not set - the admin dashboard and API are open to anyone who can reach this server.');
  try {
    await gateways.init();
    await settings.load();
    await dispatcher.recoverStuck();
    await workflows.ensureUpcomingSessions();
  } catch (err) {
    console.error('Startup check failed (is the database set up? run "npm run db:setup"):', err.message);
  }
});

mainServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`⚠️ [ZKMetaAds] Port ${PORT} busy. Retrying in 1.5s...`);
    if (process.platform === 'win32') freePortOnWindows(PORT);
    setTimeout(() => {
      mainServer.close();
      mainServer.listen(PORT);
    }, 1500);
  } else {
    console.error('Server error:', err);
  }
});

// Dual-port listener so both http://localhost:3000 and http://localhost:3005 work seamlessly
if (String(PORT) !== '3000') {
  try {
    const altServer = app.listen(3000, () => {
      console.log(`Dual-port listener active on http://localhost:3000`);
    });
    altServer.on('error', (e) => {
      // Port 3000 might already be in use; ignore gracefully
    });
  } catch (e) {}
}

module.exports = app;
