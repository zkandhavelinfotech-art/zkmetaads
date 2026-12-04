const express = require('express');

function buildOpenApiSpec(serverOrigin) {
  const servers = [
    { url: 'https://adsapi.zkwaconnect.in', description: 'Production REST API Subdomain (GoDaddy Live)' },
    { url: 'https://zkmetaads.in', description: 'Main SaaS Domain' },
    { url: 'http://localhost:3005', description: 'Local Development Server (Port 3005)' },
    { url: 'http://localhost:3000', description: 'Local Development Server (Port 3000)' },
  ];
  if (serverOrigin && !servers.some((s) => s.url === serverOrigin)) {
    servers.unshift({ url: serverOrigin, description: 'Current Request Host' });
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'ZKMetaAds Marketing Engine REST API',
      version: '1.0.0',
      description:
        'Official Version 1 REST API for **ZKMetaAds Marketing Engine** (`zkmetaads.in` / `adsapp.zkmetaads.in` / `adsapi.zkwaconnect.in`).\n\n' +
        'Authenticate using a JWT Bearer token obtained from `POST /api/auth/login` or your workspace `X-Admin-Token` header:\n' +
        '```http\nAuthorization: Bearer <jwt_token>\n```\n' +
        'or\n' +
        '```http\nX-Admin-Token: <admin_token>\n```',
      contact: {
        name: 'ZKandhavel Infotech Support',
        url: 'https://zkmetaads.in',
      },
    },
    servers,
    security: [{ BearerAuth: [] }, { AdminTokenAuth: [] }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token issued by POST /api/auth/login or Google OAuth.',
        },
        AdminTokenAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Admin-Token',
          description: 'Master admin token or tenant token.',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Authentication required. Please log in.' },
            code: { type: 'string', example: 'META_ASSET_SELECTION_REQUIRED' },
          },
        },
        MetaCampaignCreateRequest: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'Smeram Herbal Hair Oil - Reels Conversion' },
            objective: { type: 'string', example: 'OUTCOME_SALES' },
            dailyBudget: { type: 'number', example: 999.99 },
            primaryText: { type: 'string', example: '18 wild-crafted herbs slow-boiled in wood-pressed coconut oil.' },
            destinationUrl: { type: 'string', format: 'uri', example: 'https://smeram-naturals.in/product/hair-oil' },
            callToAction: { type: 'string', example: 'SHOP_NOW' },
            locations: { type: 'string', example: 'India (Pan-India)' },
          },
        },
        LeadCaptureRequest: {
          type: 'object',
          required: ['phone'],
          properties: {
            name: { type: 'string', example: 'Priya Sharma' },
            phone: { type: 'string', example: '919876543210' },
            email: { type: 'string', format: 'email', example: 'priya@example.com' },
            tenantId: { type: 'string', example: 'rta' },
            source: { type: 'string', example: 'meta_ctwa_ad' },
            campaignId: { type: 'string', example: 'camp_01' },
          },
        },
      },
    },
    paths: {
      '/api/v1': {
        get: {
          summary: 'API v1 Gateway Index',
          tags: ['Gateway & Health'],
          security: [],
          responses: { 200: { description: 'Gateway status, version, and available endpoints' } },
        },
      },
      '/api/v1/health': {
        get: {
          summary: 'Engine & Database Health Check',
          tags: ['Gateway & Health'],
          security: [],
          responses: { 200: { description: 'Current database engine (postgres/mysql), runtime mode, and integration status' } },
        },
      },
      '/api/v1/me': {
        get: {
          summary: 'Get Authenticated User & Tenant Context',
          tags: ['Authentication'],
          responses: {
            200: { description: 'Authenticated user profile, role, and tenant workspace' },
            401: { description: 'Unauthorized' },
          },
        },
      },
      '/api/v1/meta/health': {
        get: {
          summary: 'Check Tenant Meta Ad Account & Page Access',
          tags: ['Meta Ads Connection'],
          responses: { 200: { description: 'Ad account verification status, Page ID, and Business Manager ID' } },
        },
      },
      '/api/v1/campaigns': {
        get: {
          summary: 'List Tenant Meta Ads Campaigns',
          tags: ['Meta Ads Campaigns'],
          responses: { 200: { description: 'Array of tenant campaigns from the durable Meta ad ledger' } },
        },
        post: {
          summary: 'Create & Sync Meta Ads Campaign (Paused)',
          description: 'Creates Campaign -> Ad Set -> Creative -> Ad on Meta Graph API in PAUSED state.',
          tags: ['Meta Ads Campaigns'],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/MetaCampaignCreateRequest' } } },
          },
          responses: {
            200: { description: 'Campaign synced as PAUSED' },
            409: { description: 'Meta ad account or Facebook Page not selected' },
          },
        },
      },
      '/api/v1/campaigns/{metaCampaignId}/activate': {
        post: {
          summary: 'Activate Paused Meta Campaign (Run Ad)',
          tags: ['Meta Ads Campaigns'],
          parameters: [{ name: 'metaCampaignId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Campaign set to ACTIVE on Meta' }, 404: { description: 'Hierarchy not found' } },
        },
      },
      '/api/v1/campaigns/{metaCampaignId}/pause': {
        post: {
          summary: 'Pause Active Meta Campaign',
          tags: ['Meta Ads Campaigns'],
          parameters: [{ name: 'metaCampaignId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Campaign set to PAUSED on Meta' }, 404: { description: 'Hierarchy not found' } },
        },
      },
      '/api/v1/smeram/campaigns': {
        get: {
          summary: 'List Smeram Naturals D2C Campaigns',
          tags: ['Smeram D2C Engine'],
          responses: { 200: { description: 'Campaign list and aggregate budget/spend metrics' } },
        },
      },
      '/api/v1/smeram/campaigns/{id}/sync': {
        post: {
          summary: 'Sync Smeram Campaign to Meta (Paused)',
          tags: ['Smeram D2C Engine'],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'smeram_camp_01' } }],
          responses: { 200: { description: 'Sync status returned' } },
        },
      },
      '/api/v1/smeram/campaigns/{id}/run': {
        post: {
          summary: 'Activate Smeram Campaign Live on Meta',
          tags: ['Smeram D2C Engine'],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'smeram_camp_01' } }],
          responses: { 200: { description: 'Campaign activated' } },
        },
      },
      '/api/v1/smeram/campaigns/{id}/pause': {
        post: {
          summary: 'Pause Live Smeram Campaign on Meta',
          tags: ['Smeram D2C Engine'],
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'smeram_camp_01' } }],
          responses: { 200: { description: 'Campaign paused on Meta' }, 412: { description: 'Not synced in live Meta account' } },
        },
      },
      '/api/v1/leads': {
        get: {
          summary: 'List CRM Leads (ZKLeadsFlow)',
          tags: ['Lead Engine & CRM'],
          parameters: [{ name: 'stage', in: 'query', schema: { type: 'string' }, description: 'Optional pipeline stage filter' }],
          responses: { 200: { description: 'Lead list for authenticated tenant' } },
        },
        post: {
          summary: 'Capture New Lead into ZKLeadsFlow CRM',
          tags: ['Lead Engine & CRM'],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LeadCaptureRequest' } } },
          },
          responses: { 200: { description: 'Lead scored and routed' } },
        },
      },
      '/api/v1/analytics/summary': {
        get: {
          summary: 'Get Executive Marketing Analytics Summary',
          tags: ['Analytics'],
          parameters: [{ name: 'dateRange', in: 'query', schema: { type: 'string', example: '30d' } }],
          responses: { 200: { description: 'ROAS, CPA, spend, and conversion metrics' } },
        },
      },
      '/api/v1/homecare/workspaces': {
        get: {
          summary: 'List Homecare Agency Workspaces & Service Categories',
          tags: ['Homecare Agency'],
          security: [],
          responses: { 200: { description: 'Muruga & Sai Mangala Homecare workspace details and service categories' } },
        },
      },
      '/api/v1/homecare/provision': {
        post: {
          summary: 'Provision Isolated Muruga & Sai Mangala Homecare Workspaces (No-Charge Pro)',
          tags: ['Homecare Agency'],
          responses: { 200: { description: 'Provisioned workspace status' } },
        },
      },
      '/api/v1/homecare/service-request': {
        post: {
          summary: 'Submit Homecare Service Enquiry (Home Care / Home Nursing)',
          tags: ['Homecare Agency'],
          responses: { 200: { description: 'Enquiry recorded with service consent' }, 422: { description: 'Validation error' } },
        },
      },
      '/api/v1/homecare/job-seeker': {
        post: {
          summary: 'Register Homecare Job Seeker Candidate',
          tags: ['Homecare Agency'],
          responses: { 200: { description: 'Candidate recorded as Registered (Verification Pending)' }, 422: { description: 'Validation error' } },
        },
      },
    },
  };
}

function renderSwaggerHtml(specUrl = '/api/v1/openapi.json') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ZKMetaAds REST API v1 — Swagger Docs</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.11.0/swagger-ui.css" />
  <style>
    body { margin: 0; padding: 0; background: #0b0f19; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .zk-header { background: linear-gradient(135deg, #0b132b 0%, #1c2541 100%); border-bottom: 1px solid rgba(255,255,255,0.1); padding: 14px 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .zk-brand { display: flex; align-items: center; gap: 12px; }
    .zk-logo { width: 34px; height: 34px; background: #10b981; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #04120c; font-size: 15px; }
    .zk-title { font-size: 17px; font-weight: 700; color: #fff; }
    .zk-subtitle { font-size: 12px; color: #94a3b8; }
    .zk-links { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .zk-link { color: #38bdf8; text-decoration: none; font-size: 12px; font-weight: 600; padding: 6px 12px; border-radius: 6px; background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.25); }
    .zk-link:hover { background: rgba(56,189,248,0.22); }
    #swagger-ui { max-width: 1280px; margin: 0 auto; padding: 24px 16px; }
    .swagger-ui { filter: invert(88%) hue-rotate(180deg); }
    .swagger-ui .topbar { display: none !important; }
    .swagger-ui .scheme-container { background: transparent; box-shadow: none; }
  </style>
</head>
<body>
  <header class="zk-header">
    <div class="zk-brand">
      <div class="zk-logo">ZK</div>
      <div>
        <div class="zk-title">ZKMetaAds Engine REST API</div>
        <div class="zk-subtitle">Version 1 Endpoints &middot; Interactive Swagger / OpenAPI 3.0 Specification</div>
      </div>
    </div>
    <div class="zk-links">
      <a class="zk-link" href="${specUrl}" target="_blank">OpenAPI JSON</a>
      <a class="zk-link" href="https://adsapp.zkmetaads.in" target="_blank">App Dashboard</a>
      <a class="zk-link" href="https://zkmetaads.in" target="_blank">ZKMetaAds.in</a>
    </div>
  </header>
  <div id="swagger-ui"></div>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.11.0/swagger-ui-bundle.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.11.0/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function() {
      window.ui = SwaggerUIBundle({
        url: ${JSON.stringify(specUrl)},
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        plugins: [SwaggerUIBundle.plugins.DownloadUrl],
        layout: 'BaseLayout',
        docExpansion: 'list',
        filter: true,
        persistAuthorization: true,
        tryItOutEnabled: true
      });
    };
  </script>
</body>
</html>`;
}

function createApiV1Router(deps) {
  const {
    version,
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
  } = deps;

  const router = express.Router();

  router.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Token, X-Tenant-Id, Idempotency-Key');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    return next();
  });

  router.get(['/openapi.json', '/swagger.json'], (req, res) => {
    const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    const proto = String(req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const serverOrigin = rawHost ? `${proto}://${rawHost}` : null;
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(buildOpenApiSpec(serverOrigin));
  });

  router.get(['/docs', '/swagger'], (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.type('html').send(renderSwaggerHtml('/api/v1/openapi.json'));
  });

  router.get(['/', '/health'], (req, res) => {
    const provider = (process.env.WHATSAPP_PROVIDER || 'aisensy').toLowerCase();
    res.json({
      status: runtime.isProduction() && !meta.isLive() ? 'DEGRADED' : 'ok',
      service: 'ZKMetaAds Marketing Engine REST API',
      version: 'v1',
      engineVersion: version,
      database: db.client,
      executionMode: runtime.mode,
      whatsappProvider: provider,
      whatsappStatus: provider === 'zkwaconnect'
        ? (zkwaconnect.isLive() ? 'LIVE' : 'SIMULATION')
        : (aisensy.isLive() ? 'LIVE' : 'SIMULATION'),
      metaStatus: meta.isLive() ? 'LIVE' : (runtime.allowsSimulation() ? 'SANDBOX' : 'NOT_CONFIGURED'),
      documentation: '/api/v1/docs',
      openApiSpec: '/api/v1/openapi.json',
      endpoints: {
        me: '/api/v1/me',
        metaHealth: '/api/v1/meta/health',
        campaigns: '/api/v1/campaigns',
        smeramCampaigns: '/api/v1/smeram/campaigns',
        leads: '/api/v1/leads',
        analyticsSummary: '/api/v1/analytics/summary',
      },
    });
  });

  router.get('/me', auth.requireAuth, (req, res) => {
    res.json({
      user: req.user,
      tenantId: auth.getTenantId(req),
    });
  });

  router.get('/meta/health', auth.requireAuth, handle(async (req) => {
    const tenantId = auth.getTenantId(req);
    const connection = await metalogin.getStatus(tenantId);
    const access = await meta.verifyAdAccountAccess(
      tenantId,
      connection?.selectedAdAccountId,
      connection?.accessToken || meta.getToken(tenantId)
    );
    return {
      tenantId,
      adAccountId: access.accountId,
      pageId: connection?.selectedPageId || null,
      businessManagerId: connection?.businessManagerId || null,
      ready: access.ok && Boolean(connection?.selectedPageId),
      access: access.ok ? { ok: true, account: access.account } : { ok: false, code: access.code, message: access.message },
    };
  }));

  router.get('/campaigns', auth.requireAuth, handle(async (req) => {
    const tenantId = auth.getTenantId(req);
    const campaigns = await metaAdLedger.listCampaigns(tenantId, req.query || {});
    return { tenantId, campaigns, source: 'META_AD_LEDGER' };
  }));

  router.post('/campaigns', auth.requireAuth, handle(async (req) => {
    const tenantId = auth.getTenantId(req);
    const campaign = {
      ...(req.body || {}),
      initialStatus: 'PAUSED',
      idempotencyKey: req.get('idempotency-key') || req.body?.idempotencyKey || null,
    };
    const connection = await metalogin.getStatus(tenantId);
    if (!connection?.selectedAdAccountId || !connection?.selectedPageId) {
      throw Object.assign(new Error('Select a verified Meta ad account and Facebook Page before syncing a campaign.'), {
        status: 409,
        code: 'META_ASSET_SELECTION_REQUIRED',
      });
    }
    const result = await meta.deployCampaignAd(campaign, {
      tenantId,
      adAccountId: connection.selectedAdAccountId,
      facebookPageId: connection.selectedPageId,
      instagramActorId: connection.instagramActorId || '',
      accessToken: connection.accessToken || meta.getToken(tenantId),
    });
    return { ...result, nextAction: 'RUN_AD_REQUIRED' };
  }));

  router.post('/campaigns/:metaCampaignId/activate', auth.requireAuth, handle(async (req) => {
    const tenantId = auth.getTenantId(req);
    const hierarchy = await metaAdLedger.getHierarchy(tenantId, req.params.metaCampaignId);
    if (!hierarchy?.adsetId || !hierarchy?.adId) {
      throw Object.assign(new Error('Complete campaign hierarchy was not found for this tenant.'), { status: 404 });
    }
    const result = await meta.updateCampaignStatus(hierarchy.campaignId, hierarchy.adsetId, 'ACTIVE', hierarchy.adId, tenantId);
    return { ...result, tenantId, message: 'Meta confirmed campaign activation.' };
  }));

  router.post('/campaigns/:metaCampaignId/pause', auth.requireAuth, handle(async (req) => {
    const tenantId = auth.getTenantId(req);
    const hierarchy = await metaAdLedger.getHierarchy(tenantId, req.params.metaCampaignId);
    if (!hierarchy?.adsetId || !hierarchy?.adId) {
      throw Object.assign(new Error('Complete campaign hierarchy was not found for this tenant.'), { status: 404 });
    }
    const result = await meta.updateCampaignStatus(hierarchy.campaignId, hierarchy.adsetId, 'PAUSED', hierarchy.adId, tenantId);
    return { ...result, tenantId, message: 'Meta confirmed campaign pause.' };
  }));

  router.get('/smeram/campaigns', auth.requireAuth, handle(() => smeramCampaigns.listCampaigns()));
  router.post('/smeram/campaigns/:id/sync', auth.requireAuth, handle((req) => smeramCampaigns.syncCampaign(req.params.id, req.body || {})));
  router.post('/smeram/campaigns/:id/run', auth.requireAuth, handle((req) => smeramCampaigns.runCampaign(req.params.id, req.body || {})));
  router.post('/smeram/campaigns/:id/pause', auth.requireAuth, handle((req) => smeramCampaigns.pauseCampaign(req.params.id, req.body || {})));

  router.get('/leads', auth.requireAuth, handle((req) => leadsflowCrm.listLeads(auth.getTenantId(req), req.query)));
  router.post('/leads', auth.requireAuth, handle((req) => leadsflowCrm.captureLead({ ...(req.body || {}), tenantId: auth.getTenantId(req) })));

  router.get('/analytics/summary', auth.requireAuth, handle((req) => enterpriseAnalytics.getExecutiveSummary(auth.getTenantId(req), req.query.dateRange)));

  if (homecareAgency) {
    router.get('/homecare/workspaces', handle(() => homecareAgency.getHomecareOverview()));
    router.post('/homecare/provision', auth.requireSuperAdmin, handle(() => homecareAgency.provisionHomecareWorkspaces()));
    router.post('/homecare/service-request', auth.requireAuth, handle((req) => homecareAgency.submitServiceRequest(req.body?.tenantId || auth.getTenantId(req), req.body || {})));
    router.post('/homecare/job-seeker', auth.requireAuth, handle((req) => homecareAgency.registerJobSeeker(req.body?.tenantId || auth.getTenantId(req), req.body || {})));
    router.get('/homecare/leads', auth.requireAuth, handle((req) => homecareAgency.listHomecareLeads(req.query?.tenantId || auth.getTenantId(req), req.query || {})));
    router.post('/homecare/leads/:id/verify', auth.requireAuth, handle((req) => homecareAgency.updateCandidateVerification(req.body?.tenantId || auth.getTenantId(req), req.params.id, req.body?.verificationStatus, req.body?.note)));
  }

  return router;
}

module.exports = {
  buildOpenApiSpec,
  renderSwaggerHtml,
  createApiV1Router,
};
