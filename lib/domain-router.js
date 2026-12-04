const { renderSwaggerHtml } = require('./api-v1');

function extractCookie(cookieHeader, name) {
  if (!cookieHeader) return '';
  const match = String(cookieHeader).match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function getRequestHost(req) {
  const raw = String(req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return raw.split(':')[0];
}

function getRequestProto(req) {
  return String(req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
}

/**
 * Enforces host/subdomain routing across:
 *   - zkmetaads.in (Main SaaS marketing, client signup, client login)
 *   - adsapp.zkmetaads.in (Authenticated client app dashboard & super admin dashboard/login)
 *   - adsapi.zkwaconnect.in (REST API /api/v1 + interactive Swagger UI)
 * Localhost and IP access stay unredirected so local development works on a single port.
 */
function createDomainRouter({ auth }) {
  const mainDomain = String(process.env.MAIN_APP_DOMAIN || 'zkmetaads.in').toLowerCase();
  const engineDomain = String(process.env.ENGINE_APP_DOMAIN || 'adsapp.zkmetaads.in').toLowerCase();
  const redirectEnabled = String(process.env.ENABLE_SUBDOMAIN_REDIRECTS || 'true').toLowerCase() !== 'false';

  const engineOnlyPrefixes = ['/admin', '/client/admin', '/client/dashboard', '/client/home', '/superadmin', '/saas-admin'];

  return function domainRoutingMiddleware(req, res, next) {
    const host = getRequestHost(req);
    const proto = getRequestProto(req);
    const pathname = req.path;

    // 1. API Subdomain: adsapi.zkwaconnect.in (and any adsapi.* host)
    if (host.startsWith('adsapi.')) {
      if (pathname === '/' || pathname === '/docs' || pathname === '/swagger') {
        return res.type('html').send(renderSwaggerHtml('/api/v1/openapi.json'));
      }
      if (pathname === '/openapi.json' || pathname === '/swagger.json') {
        req.url = '/api/v1/openapi.json';
        return next();
      }
      if (pathname === '/v1' || pathname.startsWith('/v1/')) {
        req.url = `/api${req.url}`;
        return next();
      }
      if (pathname.startsWith('/api/') || pathname.startsWith('/webhook')) {
        return next();
      }
      // Rewrite convenience paths (e.g. /campaigns -> /api/v1/campaigns)
      req.url = `/api/v1${req.url}`;
      return next();
    }

    // 2. Engine App & Super Admin Subdomain: adsapp.zkmetaads.in (and any adsapp.* host)
    if (host.startsWith('adsapp.')) {
      if (pathname === '/') {
        const token = extractCookie(req.headers.cookie, 'auth_token');
        const user = token ? auth.verifyJwt(token) : null;
        if (user) {
          return res.redirect(user.role === 'SUPERADMIN' ? '/superadmin' : `/client/admin?tenant=${encodeURIComponent(user.tenantId || 'rta')}`);
        }
        return res.redirect('/login');
      }
      return next();
    }

    // 3. Main SaaS Marketing Domain: zkmetaads.in / www.zkmetaads.in
    const isMainMarketingHost = host === mainDomain || host === `www.${mainDomain}`;
    if (isMainMarketingHost && redirectEnabled) {
      const isEngineRoute = engineOnlyPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
      if (isEngineRoute) {
        return res.redirect(`${proto}://${engineDomain}${req.originalUrl}`);
      }
    }

    return next();
  };
}

module.exports = {
  createDomainRouter,
  getRequestHost,
  getRequestProto,
};
