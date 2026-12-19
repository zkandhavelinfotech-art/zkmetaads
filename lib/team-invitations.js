const crypto = require('crypto');
const db = require('../db');
const auth = require('./auth');

const TEAM_ROLES = new Set(['AGENCY_OWNER','AGENCY_ADMIN','CAMPAIGN_MANAGER','MARKETING_EXECUTIVE','CLIENT_VIEWER','CLIENT_ADMIN','CLIENT_EDITOR','CLIENT_ANALYST']);
const digest = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

async function list(tenantId) {
  const result = await db.query(`SELECT id,tenant_id,email,full_name,role,status,expires_at,accepted_at,created_at
    FROM team_invitations WHERE tenant_id=$1 ORDER BY created_at DESC LIMIT 200`, [tenantId]);
  return result.rows || [];
}

async function revoke({ tenantId, invitationId, revokedBy = null } = {}) {
  const id = String(invitationId || '').trim();
  if (!tenantId || !id) throw Object.assign(new Error('Workspace and invitation are required.'), { status: 400 });
  const result = await db.query(`UPDATE team_invitations SET status='REVOKED'
    WHERE tenant_id=$1 AND id=$2 AND status='PENDING' AND expires_at>NOW()`, [tenantId, id]);
  if (!result.rowCount) throw Object.assign(new Error('Pending invitation was not found; it may already be accepted, expired, or revoked.'), { status: 404, code: 'INVITATION_NOT_PENDING' });
  const selected = await db.query('SELECT id,email,role,status FROM team_invitations WHERE tenant_id=$1 AND id=$2 LIMIT 1', [tenantId, id]);
  return { ...selected.rows?.[0], revokedBy: revokedBy ? String(revokedBy) : null };
}

async function create({ tenantId, invitedBy = null, inviterRole = '', email, fullName = '', role = 'CLIENT_ANALYST', baseUrl = '' } = {}) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanRole = String(role).toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw Object.assign(new Error('Enter a valid invitation email address.'), { status: 400 });
  if (!TEAM_ROLES.has(cleanRole)) throw Object.assign(new Error('Select a valid client workspace role.'), { status: 400 });
  const actorRole = String(inviterRole).toUpperCase();
  if (cleanRole === 'AGENCY_OWNER' && actorRole !== 'SUPERADMIN') throw Object.assign(new Error('Only a Super Admin can invite an Agency Owner.'), { status: 403 });
  if (cleanRole === 'AGENCY_ADMIN' && !['SUPERADMIN','AGENCY_OWNER'].includes(actorRole)) throw Object.assign(new Error('Only a Super Admin or Agency Owner can invite an Agency Admin.'), { status: 403 });
  await require('./saas-subscriptions').assertWithinLimit(tenantId, 'users');
  const existing = await db.query('SELECT id,status FROM admin_users WHERE email=$1 LIMIT 1', [cleanEmail]);
  if (existing.rows?.length) throw Object.assign(new Error('This email already has an account. Ask a workspace administrator to restore or reassign it.'), { status: 409 });
  const subscription = await require('./saas-subscriptions').getTenantPlan(tenantId);
  if (subscription && Number.isFinite(subscription.limits.users)) {
    const counts = await db.query("SELECT (SELECT COUNT(*) FROM admin_users WHERE tenant_id=$1 AND status='ACTIVE') AS active_users,(SELECT COUNT(*) FROM team_invitations WHERE tenant_id=$1 AND status='PENDING' AND expires_at>NOW()) AS pending_invites", [tenantId]);
    const activeAndPending = Number(counts.rows?.[0]?.active_users || 0) + Number(counts.rows?.[0]?.pending_invites || 0);
    if (activeAndPending >= subscription.limits.users) throw Object.assign(new Error(`The subscription user limit (${subscription.limits.users}) is already used by active users and pending invitations.`), { status: 402, code: 'SUBSCRIPTION_LIMIT_REACHED' });
  }
  await db.query("UPDATE team_invitations SET status='REVOKED' WHERE tenant_id=$1 AND email=$2 AND status='PENDING'", [tenantId,cleanEmail]);
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const id = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  await db.query(`INSERT INTO team_invitations (id,tenant_id,invited_by,email,full_name,role,token_hash,status,expires_at,created_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7,'PENDING',$8,NOW())`, [id,tenantId,invitedBy ? String(invitedBy) : null,cleanEmail,String(fullName || '').slice(0,100),cleanRole,digest(rawToken),expiresAt]);
  return { id, tenantId, email: cleanEmail, fullName, role: cleanRole, status: 'PENDING', expiresAt, inviteUrl: `${String(baseUrl).replace(/\/$/,'')}/accept-invite.html?token=${encodeURIComponent(rawToken)}` };
}

async function accept({ token, password, fullName = '' } = {}) {
  const rawToken = String(token || '');
  const cleanPassword = String(password || '');
  if (rawToken.length < 40 || cleanPassword.length < 12) throw Object.assign(new Error('The invitation token or password is invalid. Use a password with at least 12 characters.'), { status: 400 });
  const result = await db.query("SELECT * FROM team_invitations WHERE token_hash=$1 AND status='PENDING' LIMIT 1", [digest(rawToken)]);
  const invitation = result.rows?.[0];
  if (!invitation || new Date(invitation.expires_at).getTime() <= Date.now()) {
    if (invitation) await db.query("UPDATE team_invitations SET status='EXPIRED' WHERE id=$1", [invitation.id]);
    throw Object.assign(new Error('This invitation is expired or has already been used. Ask your workspace administrator for a new link.'), { status: 410 });
  }
  const user = await db.query("SELECT id FROM admin_users WHERE email=$1 AND status='ACTIVE' LIMIT 1", [invitation.email]);
  if (user.rows?.length) throw Object.assign(new Error('This email already has an active workspace account.'), { status: 409 });
  try {
    await db.query(`INSERT INTO admin_users (email,password_hash,full_name,role,tenant_id,status,created_at,updated_at)
      VALUES ($1,$2,$3,$4,$5,'ACTIVE',NOW(),NOW())`, [invitation.email,auth.hashPassword(cleanPassword),String(fullName || invitation.full_name || invitation.email).slice(0,100),invitation.role,invitation.tenant_id]);
    await db.query("UPDATE team_invitations SET status='ACCEPTED',accepted_at=NOW() WHERE id=$1 AND status='PENDING'", [invitation.id]);
  } catch (error) {
    if (db.isDuplicateError(error)) throw Object.assign(new Error('An account with this email already exists.'), { status: 409 });
    throw error;
  }
  return { success: true, email: invitation.email, tenantId: invitation.tenant_id, role: invitation.role };
}

module.exports = { list, create, revoke, accept };
