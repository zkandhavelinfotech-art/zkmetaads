// Authentication & RBAC Service (v0.6.0)
// Provides secure PBKDF2 password hashing, JWT token signing/verification, and role-based access control.
const crypto = require('crypto');
const db = require('../db');
const runtime = require('./runtime');

const JWT_SECRET = process.env.JWT_SECRET || process.env.ADMIN_TOKEN || (runtime.isProduction() ? '' : 'development-only-change-before-production');
const TOKEN_EXPIRY_SECONDS = 7 * 24 * 60 * 60; // 7 days

// ---------- Password Hashing (PBKDF2) ----------

function hashPassword(password, salt) {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(String(password), s, 100000, 64, 'sha512').toString('hex');
  return `${s}:${hash}`;
}

function safeEqual(a, b) {
  try {
    const x = Buffer.from(String(a || ''));
    const y = Buffer.from(String(b || ''));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
  } catch (err) {
    return false;
  }
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHash] = parts;
  const hash = crypto.pbkdf2Sync(String(password), salt, 100000, 64, 'sha512').toString('hex');
  return safeEqual(hash, originalHash);
}

// ---------- JWT Implementation (Self-Contained Crypto) ----------

function base64UrlEncode(obj) {
  return Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj))
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return JSON.parse(Buffer.from(str, 'base64').toString('utf8'));
}

function signJwt(payload, expiresIn = TOKEN_EXPIRY_SECONDS) {
  if (!JWT_SECRET) throw new Error('JWT_SECRET is required in production.');
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    ...payload,
    iat: now,
    exp: now + expiresIn,
  };

  const encodedHeader = base64UrlEncode(header);
  const encodedPayload = base64UrlEncode(claims);
  const data = `${encodedHeader}.${encodedPayload}`;
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${data}.${signature}`;
}

function verifyJwt(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, signatureB64] = parts;
  const data = `${headerB64}.${payloadB64}`;
  const expectedSignature = crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  if (!safeEqual(signatureB64, expectedSignature)) {
    return null;
  }

  const payload = base64UrlDecode(payloadB64);
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && payload.exp < now) {
    return null; // Expired
  }

  return payload;
}

function enforceClientRole(req, res) {
  const role = String(req.user?.role || '').toUpperCase();
  const method = req.method.toUpperCase();
  const readOnly = ['CLIENT_ANALYST', 'CLIENT_VIEWER'];
  if (readOnly.includes(role) && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    res.status(403).json({ error: 'This role has read-only access in the client workspace.' });
    return false;
  }
  if (role === 'MARKETING_EXECUTIVE' && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const canCreatePausedMetaDraft = method === 'POST' && /^\/api\/meta-ads\/campaigns\/?$/.test(req.path);
    const canEditWithoutActivating = method === 'PATCH' && /^\/api\/meta-ads\/campaigns\/[^/]+$/.test(req.path) && String(req.body?.status || '').toUpperCase() !== 'ACTIVE';
    if (!canCreatePausedMetaDraft && !canEditWithoutActivating) {
      res.status(403).json({ error: 'Marketing executives may prepare paused Meta campaigns and edit settings, but cannot activate campaigns or change account settings.' });
      return false;
    }
  }
  if (role === 'CAMPAIGN_MANAGER' && /\/api\/(billing|superadmin|admin\/gateways|admin\/users|meta\/google)/i.test(req.path)) {
    res.status(403).json({ error: 'Campaign managers cannot change billing, users, or account integrations.' });
    return false;
  }
  if (role === 'CLIENT_EDITOR' && /\/api\/(billing|superadmin|admin\/gateways|admin\/users|meta\/google)/i.test(req.path)) {
    res.status(403).json({ error: 'This action requires client administrator permissions.' });
    return false;
  }
  return true;
}

function enforceTenantScope(req, res, next) {
  const role = String(req.user?.role || '').toUpperCase();
  if (role === 'SUPERADMIN') return next();
  const assignedTenant = String(req.user?.tenantId || '');
  if (!assignedTenant) return res.status(403).json({ error: 'This account is not assigned to a client workspace.' });
  const requested = [
    req.query?.tenant, req.query?.tenantId,
    req.body?.tenant, req.body?.tenantId, req.body?.tenant_id,
    req.headers?.['x-tenant-id'],
  ].filter((value) => value !== undefined && value !== null && String(value).trim() !== '');
  if (requested.some((value) => String(value).trim().toLowerCase() !== assignedTenant.toLowerCase())) {
    return res.status(403).json({ error: 'You cannot access another client workspace.' });
  }
  req.tenantId = assignedTenant;
  db.query(`SELECT t.id AS resolved_tenant_id, t.status AS tenant_status, s.status, s.trial_ends_at, s.current_period_end, s.cancel_at_period_end
    FROM tenants t LEFT JOIN saas_subscriptions s ON s.tenant_id=COALESCE(t.agency_id,t.id)
    WHERE t.id=$1 LIMIT 1`, [assignedTenant])
    .then(async (result) => {
      const sub = result.rows?.[0];
      const now = Date.now();
      if (!sub?.resolved_tenant_id) return res.status(403).json({ error: 'This account is not assigned to an existing client workspace.' });
      const trialExpired = sub?.status === 'TRIALING' && sub.trial_ends_at && new Date(sub.trial_ends_at).getTime() < now;
      const periodExpired = ['ACTIVE', 'PAST_DUE'].includes(String(sub?.status || '').toUpperCase()) && sub.current_period_end && new Date(sub.current_period_end).getTime() < now;
      const cancelledExpired = sub?.cancel_at_period_end && sub.current_period_end && new Date(sub.current_period_end).getTime() < now;
      const fullPath = String(req.originalUrl || req.path || '').split('?')[0];
      const billingRoute = /(?:^|\/)api\/billing\/subscription(?:\/|$)/.test(fullPath);
      if (['SUSPENDED', 'DISABLED', 'BLOCKED'].includes(String(sub?.tenant_status || '').toUpperCase())) {
        return res.status(403).json({ error: 'This client workspace has been restricted. Contact the platform administrator.', code: 'WORKSPACE_RESTRICTED' });
      }
      if (!billingRoute && (['SUSPENDED', 'EXPIRED', 'CANCELLED'].includes(String(sub?.status || '').toUpperCase()) || trialExpired || periodExpired || cancelledExpired)) {
        return res.status(402).json({ error: 'This workspace subscription is inactive or expired. Contact the account owner to renew it.', code: 'SUBSCRIPTION_INACTIVE' });
      }
      if (/(?:^|\/)api\/meta-ads\//.test(fullPath) && role !== 'SUPERADMIN') {
        const access = require('./access-control');
        let accountId = req.query?.adAccountId || req.query?.accountId || req.body?.adAccountId || req.body?.accountId || '';
        if (!accountId) {
          try { accountId = (await require('./metalogin').getStatus(assignedTenant)).selectedAdAccountId || ''; } catch (e) {}
        }
        await access.assertAdAccountAccess({ tenantId: assignedTenant, user: req.user, adAccountId: accountId, action: access.actionForRequest(req) });
      }
      return next();
    })
    .catch((error) => {
      // Existing installations remain usable until the additive SaaS subscription migration is applied.
      if (/saas_subscriptions|agency_id|does not exist|unknown table|unknown column|no such table|no such column/i.test(error.message || '')) return next();
      console.error('Could not validate workspace subscription:', error.message);
      return res.status(503).json({ error: 'Workspace subscription status could not be checked.' });
    });
}

// ---------- User Authentication ----------

function mapAuthUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    tenantId: user.tenant_id,
  };
}

function issueUserSession(user) {
  const token = signJwt(mapAuthUser(user));
  return { user: mapAuthUser(user), token };
}

async function resolveActiveUserByIdentifier(identifier) {
  const clean = String(identifier || '').trim().toLowerCase();
  if (!clean) return [];

  // 1. Exact case-insensitive email match (standard login)
  const exactRes = await db.query(
    'SELECT * FROM admin_users WHERE LOWER(email) = $1 AND status = $2 ORDER BY id ASC',
    [clean, 'ACTIVE']
  );
  if (exactRes.rows?.length) return exactRes.rows;

  // 2. Username login (when user types workspace id, username prefix, or full name without @)
  if (!clean.includes('@')) {
    const byUsername = await db.query(
      `SELECT * FROM admin_users
       WHERE status = $2
         AND (LOWER(tenant_id) = $1 OR LOWER(full_name) = $1 OR LOWER(email) LIKE $3)
       ORDER BY CASE WHEN LOWER(tenant_id) = $1 AND role = 'CLIENT_ADMIN' THEN 0 WHEN role = 'SUPERADMIN' THEN 1 ELSE 2 END, id ASC`,
      [clean, 'ACTIVE', `${clean}@%`]
    );
    return byUsername.rows || [];
  }

  return [];
}

async function authenticate(identifier, password) {
  if (!identifier || !password) return null;
  const candidates = await resolveActiveUserByIdentifier(identifier);
  const user = candidates.find((candidate) => verifyPassword(password, candidate.password_hash));
  if (!user) return null;

  await db.query('UPDATE admin_users SET last_login_at = NOW() WHERE id = $1', [user.id]).catch(() => {});
  return issueUserSession(user);
}

async function findPrimaryUserForTenant(tenantId) {
  if (!tenantId) return null;
  const res = await db.query(
    `SELECT * FROM admin_users
     WHERE tenant_id = $1 AND status = 'ACTIVE'
     ORDER BY CASE WHEN role = 'CLIENT_ADMIN' THEN 0 ELSE 1 END, id ASC
     LIMIT 1`,
    [tenantId]
  );
  return res.rows?.[0] || null;
}

async function findUserByGoogleEmail(email, preferredTenantId = null) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return null;
  const prefTenant = preferredTenantId ? String(preferredTenantId).trim().toLowerCase() : '';

  // 1. Direct match in admin_users
  const directRes = await db.query(
    `SELECT * FROM admin_users
     WHERE LOWER(email) = $1 AND status = 'ACTIVE'
     ORDER BY CASE WHEN LOWER(COALESCE(tenant_id, '')) = $2 THEN 0 WHEN role = 'SUPERADMIN' THEN 1 ELSE 2 END, id ASC
     LIMIT 1`,
    [cleanEmail, prefTenant]
  );
  if (directRes.rows?.[0]) return directRes.rows[0];

  // 2. SuperAdmin override email configured in environment
  const configuredSuperAdmins = String(process.env.GOOGLE_SUPERADMIN_EMAIL || process.env.SUPERADMIN_EMAIL || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (configuredSuperAdmins.includes(cleanEmail)) {
    const superRes = await db.query(
      "SELECT * FROM admin_users WHERE role = 'SUPERADMIN' AND status = 'ACTIVE' ORDER BY id ASC LIMIT 1"
    );
    if (superRes.rows?.[0]) return superRes.rows[0];
  }

  // 3. Tenant owner email match in tenants table
  const tenantRes = await db.query(
    `SELECT id FROM tenants
     WHERE LOWER(email) = $1 AND status = 'ACTIVE'
     ORDER BY CASE WHEN LOWER(id) = $2 THEN 0 ELSE 1 END, id ASC
     LIMIT 1`,
    [cleanEmail, prefTenant]
  );
  if (tenantRes.rows?.[0]?.id) {
    const tenantUser = await findPrimaryUserForTenant(tenantRes.rows[0].id);
    if (tenantUser) return tenantUser;
  }

  // 4. Connected Gmail / Google Workspace account linked inside metalogin settings
  try {
    const metalogin = require('./metalogin');
    const allTenants = await db.query("SELECT id FROM tenants WHERE status = 'ACTIVE' ORDER BY id ASC");
    const orderedIds = (allTenants.rows || []).map((r) => r.id);
    if (prefTenant && orderedIds.includes(prefTenant)) {
      orderedIds.sort((a, b) => (a === prefTenant ? -1 : b === prefTenant ? 1 : 0));
    }
    for (const tid of orderedIds) {
      const status = await metalogin.getStatus(tid);
      const linkedEmails = [status?.gmailAccount, status?.googleEmail]
        .filter(Boolean)
        .map((e) => String(e).trim().toLowerCase());
      if (linkedEmails.includes(cleanEmail)) {
        const tenantUser = await findPrimaryUserForTenant(tid);
        if (tenantUser) return tenantUser;
      }
    }
  } catch (e) {}

  return null;
}

async function authenticateGoogleUser(email, preferredTenantId = null) {
  const user = await findUserByGoogleEmail(email, preferredTenantId);
  if (!user) return null;
  await db.query('UPDATE admin_users SET last_login_at = NOW() WHERE id = $1', [user.id]).catch(() => {});
  return issueUserSession(user);
}

// ---------- Express Middleware ----------

// Validates JWT or fallback master ADMIN_TOKEN
function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  let token = '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  } else {
    token = req.headers['x-admin-token'] || req.query.token || '';
  }

  // Also check cookie for browser sessions
  if (!token && req.headers.cookie) {
    const match = req.headers.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/);
    if (match) token = decodeURIComponent(match[1]);
  }

  // 1. Check JWT
  if (token && token.includes('.')) {
    const decoded = verifyJwt(token);
    if (decoded) {
      req.user = decoded;
      // Strict tenant isolation: Non-superadmin users are locked to their own tenant workspace
      if (decoded.role === 'SUPERADMIN') {
        req.tenantId = req.headers['x-tenant-id'] || req.query.tenant || 'rta';
      } else {
        req.tenantId = decoded.tenantId || 'rta';
      }
      if (!enforceClientRole(req, res)) return;
      return next();
    }
  }

  // 2. Check fallback master ADMIN_TOKEN
  const masterToken = process.env.ADMIN_TOKEN || '';
  if (masterToken && safeEqual(token, masterToken)) {
    req.user = {
      id: 0,
      email: 'master@admin',
      fullName: 'Master Administrator',
      role: 'SUPERADMIN',
      tenantId: null,
    };
    req.tenantId = req.headers['x-tenant-id'] || req.query.tenant || 'rta';
    return next();
  }

  // Demo shortcuts are strictly unavailable in production.
  if (!runtime.isProduction()) {
  // 3. Check client tokens (meta_smeram_token, meta_rta_token, etc.)
  if (token === 'meta_smeram_token' || token === 'smeram_admin_token' || (token && token.startsWith('smeram_'))) {
    req.user = {
      id: 101,
      email: 'admin@smeram-naturals.in',
      fullName: 'Smeram Naturals Admin',
      role: 'CLIENT_ADMIN',
      tenantId: 'smeram'
    };
    req.tenantId = 'smeram';
    return next();
  }
  if (token === 'meta_rta_token' || token === 'rta_admin_token' || (token && token.startsWith('rta_'))) {
    req.user = {
      id: 102,
      email: 'director@recruitmenttrainingacademy.com',
      fullName: 'Priya Sharma (Academy Director)',
      role: 'CLIENT_ADMIN',
      tenantId: 'rta'
    };
    req.tenantId = 'rta';
    return next();
  }

  // Local development also requires an explicit login/demo token. A localhost
  // request or tenant query parameter must never act as an authentication grant.
  }

  // 5. Unauthorized
  return res.status(401).json({ error: 'Authentication required. Please log in.' });
}

// Enforces SUPERADMIN role
function requireSuperAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user && req.user.role === 'SUPERADMIN') {
      return next();
    }
    return res.status(403).json({ error: 'Access forbidden: Super Admin privileges required.' });
  });
}

// Tenant resolver helper: ensures non-superadmins can only access their assigned tenant
function getTenantId(req) {
  if (req.user && req.user.role !== 'SUPERADMIN' && req.user.tenantId) {
    return req.user.tenantId; // strict tenant confinement for client admins
  }
  return req.headers['x-tenant-id'] || req.query.tenant || req.tenantId || 'rta';
}

module.exports = {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  authenticate,
  findUserByGoogleEmail,
  authenticateGoogleUser,
  requireAuth,
  requireSuperAdmin,
  enforceTenantScope,
  getTenantId,
};
