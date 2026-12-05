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

function normalizeBasePath(raw) {
  let s = String(raw || '').trim();
  if (!s || s === '/') return '';
  if (!s.startsWith('/')) s = `/${s}`;
  return s.replace(/\/+$/, '');
}

function prefixAppPath(basePath, target) {
  const bp = normalizeBasePath(basePath);
  const url = String(target || '');
  if (!bp || !url.startsWith('/') || url.startsWith('//')) return url;
  if (url === bp || url.startsWith(`${bp}/`) || url.startsWith(`${bp}?`)) return url;
  return `${bp}${url}`;
}

/**
 * Enforces host/subdomain & optional subfolder routing across:
 *   - Phase 1 (Subfolder on existing domain): https://zkgrowth360.in/zkemtads (APP_BASE_PATH=/zkemtads)
 *   - Phase 2 (Dedicated SaaS domains):
 *       - zkmetaads.in (Main SaaS marketing, client signup, client login)
 *       - adsapp.zkmetaads.in (Authenticated client app dashboard & super admin dashboard/login)
 *       - adsapi.zkwaconnect.in (REST API /api/v1 + interactive Swagger UI)
 * Localhost and IP access stay unredirected so local development works on a single port.
 */
function createDomainRouter({ auth }) {
  const mainDomain = String(process.env.MAIN_APP_DOMAIN || 'zkmetaads.in').toLowerCase();
  const engineDomain = String(process.env.ENGINE_APP_DOMAIN || 'adsapp.zkmetaads.in').toLowerCase();
  const redirectEnabled = String(process.env.ENABLE_SUBDOMAIN_REDIRECTS || 'true').toLowerCase() !== 'false';
  const redirectSubpathToMain = String(process.env.REDIRECT_SUBPATH_TO_MAIN_DOMAIN || 'false').toLowerCase() === 'true';

  const engineOnlyPrefixes = ['/admin', '/client/admin', '/client/dashboard', '/client/home', '/superadmin', '/saas-admin'];

  return function domainRoutingMiddleware(req, res, next) {
    const host = getRequestHost(req);
    const proto = getRequestProto(req);
    const pathname = req.path;
    const basePath = req.appBasePath || '';

    // Optional future migration: when zkgrowth360.in/zkemtads should 301-redirect to https://zkmetaads.in
    if (redirectSubpathToMain && basePath && host !== mainDomain && host !== `www.${mainDomain}` && !host.startsWith('localhost') && !host.startsWith('127.0.0.1')) {
      const cleanOrig = req.originalUrl.startsWith(basePath) ? (req.originalUrl.slice(basePath.length) || '/') : req.originalUrl;
      return res.redirect(301, `${proto}://${mainDomain}${cleanOrig}`);
    }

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
    // Skip subdomain split when running in single-host subfolder mode (APP_BASE_PATH set) unless engineDomain differs and redirects are enabled
    const isMainMarketingHost = host === mainDomain || host === `www.${mainDomain}`;
    if (isMainMarketingHost && redirectEnabled && engineDomain !== mainDomain) {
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
  normalizeBasePath,
  prefixAppPath,
};
