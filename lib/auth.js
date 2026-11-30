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

// ---------- User Authentication ----------

async function authenticate(email, password) {
  const userRes = await db.query('SELECT * FROM admin_users WHERE email = $1 AND status = $2', [email.trim().toLowerCase(), 'ACTIVE']);
  const user = userRes.rows && userRes.rows[0];
  if (!user) return null;

  if (!verifyPassword(password, user.password_hash)) {
    return null;
  }

  // Update last login
  await db.query('UPDATE admin_users SET last_login_at = NOW() WHERE id = $1', [user.id]).catch(() => {});

  const token = signJwt({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    tenantId: user.tenant_id,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      tenantId: user.tenant_id,
    },
    token,
  };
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

  // 4. Localhost browser session fallback
  const requestedTenant = req.headers['x-tenant-id'] || req.query.tenant || 'smeram';
  const isLocalHost = req.ip === '127.0.0.1' || req.ip === '::1' || req.ip === '::ffff:127.0.0.1' || !req.ip;
  if (isLocalHost) {
    req.user = {
      id: requestedTenant === 'smeram' ? 101 : 102,
      email: requestedTenant === 'smeram' ? 'admin@smeram-naturals.in' : 'director@recruitmenttrainingacademy.com',
      fullName: requestedTenant === 'smeram' ? 'Smeram Naturals Admin' : 'Priya Sharma (Academy Director)',
      role: 'CLIENT_ADMIN',
      tenantId: requestedTenant
    };
    req.tenantId = requestedTenant;
    return next();
  }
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
  requireAuth,
  requireSuperAdmin,
  getTenantId,
};
