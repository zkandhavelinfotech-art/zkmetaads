const crypto = require('crypto');
const db = require('../db');

const normalizedAccount = (value) => String(value || '').trim().replace(/^act_/, '');

async function setAdAccountAccess({ tenantId, userId, adAccountId, canRead = true, canEdit = false, canPublish = false } = {}) {
  const account = normalizedAccount(adAccountId);
  if (!tenantId || !userId || !account) throw Object.assign(new Error('Workspace, user, and ad account are required.'), { status: 400 });
  const member = await db.query('SELECT id FROM admin_users WHERE id=$1 AND tenant_id=$2 LIMIT 1', [userId, tenantId]);
  if (!member.rows?.length) throw Object.assign(new Error('User is not a member of this workspace.'), { status: 404 });
  const assigned = await db.query('SELECT id FROM meta_ad_accounts WHERE tenant_id=$1 AND REPLACE(meta_ad_account_id,\'act_\',\'\')=$2 LIMIT 1', [tenantId, account]);
  if (!assigned.rows?.length) throw Object.assign(new Error('Ad account is not assigned to this workspace.'), { status: 404 });
  const existing = await db.query('SELECT id FROM user_ad_account_access WHERE tenant_id=$1 AND user_id=$2 AND REPLACE(ad_account_id,\'act_\',\'\')=$3 LIMIT 1', [tenantId, userId, account]);
  const values = [Boolean(canRead), Boolean(canEdit), Boolean(canPublish), tenantId, userId, account];
  if (existing.rows?.length) {
    await db.query('UPDATE user_ad_account_access SET can_read=$1,can_edit=$2,can_publish=$3,updated_at=NOW() WHERE tenant_id=$4 AND user_id=$5 AND REPLACE(ad_account_id,\'act_\',\'\')=$6', values);
  } else {
    await db.query('INSERT INTO user_ad_account_access (id,tenant_id,user_id,ad_account_id,can_read,can_edit,can_publish,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),NOW())', [crypto.randomUUID(),tenantId,userId,account,...values.slice(0,3)]);
  }
  return { tenantId, userId, adAccountId: `act_${account}`, canRead: Boolean(canRead), canEdit: Boolean(canEdit), canPublish: Boolean(canPublish) };
}

async function listAdAccountAccess(tenantId, userId = null) {
  const result = userId
    ? await db.query(`SELECT x.*,u.email,u.full_name,a.name AS ad_account_name FROM user_ad_account_access x JOIN admin_users u ON u.id=x.user_id AND u.tenant_id=x.tenant_id LEFT JOIN meta_ad_accounts a ON a.tenant_id=x.tenant_id AND REPLACE(a.meta_ad_account_id,'act_','')=REPLACE(x.ad_account_id,'act_','') WHERE x.tenant_id=$1 AND x.user_id=$2 ORDER BY u.email,x.ad_account_id`, [tenantId,userId])
    : await db.query(`SELECT x.*,u.email,u.full_name,a.name AS ad_account_name FROM user_ad_account_access x JOIN admin_users u ON u.id=x.user_id AND u.tenant_id=x.tenant_id LEFT JOIN meta_ad_accounts a ON a.tenant_id=x.tenant_id AND REPLACE(a.meta_ad_account_id,'act_','')=REPLACE(x.ad_account_id,'act_','') WHERE x.tenant_id=$1 ORDER BY u.email,x.ad_account_id`, [tenantId]);
  return result.rows || [];
}

async function assertAdAccountAccess({ tenantId, user, adAccountId, action = 'read' } = {}) {
  if (!user || ['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(user.role).toUpperCase())) return;
  const account = normalizedAccount(adAccountId);
  if (!tenantId || !account) throw Object.assign(new Error('An assigned Meta ad account is required for this action.'), { status: 403, code: 'AD_ACCOUNT_REQUIRED' });
  const assignment = await db.query('SELECT id FROM meta_ad_accounts WHERE tenant_id=$1 AND REPLACE(meta_ad_account_id,\'act_\',\'\')=$2 LIMIT 1', [tenantId, account]);
  if (!assignment.rows?.[0]) throw Object.assign(new Error('The selected Meta ad account is not assigned to this workspace.'), { status: 403, code: 'AD_ACCOUNT_NOT_ASSIGNED' });
  const result = await db.query(`SELECT can_read,can_edit,can_publish FROM user_ad_account_access
    WHERE tenant_id=$1 AND user_id=$2 AND REPLACE(ad_account_id,'act_','')=$3 LIMIT 1`, [tenantId,user.id,account]);
  const rule = result.rows?.[0];
  const allowed = action === 'publish' ? rule?.can_publish : action === 'edit' ? rule?.can_edit : rule?.can_read;
  if (!allowed) throw Object.assign(new Error('Your role does not have access to this Meta ad account for the requested action.'), { status: 403, code: 'AD_ACCOUNT_ACCESS_DENIED' });
}

async function setGoogleAccountAccess({ tenantId, userId, customerId, canRead = true, canEdit = false, canPublish = false } = {}) {
  const account = String(customerId || '').replace(/\D/g, '');
  if (!tenantId || !userId || !/^\d{10}$/.test(account)) throw Object.assign(new Error('Workspace, user, and 10-digit Google Ads customer ID are required.'), { status: 400 });
  const member = await db.query('SELECT id FROM admin_users WHERE id=$1 AND tenant_id=$2 LIMIT 1', [userId, tenantId]);
  if (!member.rows?.length) throw Object.assign(new Error('User is not a member of this workspace.'), { status: 404 });
  const config = await require('./google-ads').getGoogleAdsConfig(tenantId);
  if (config.customerId !== account || config.verifiedCustomerId !== account) throw Object.assign(new Error('Google Ads customer must be the workspace’s currently verified account.'), { status: 404 });
  const values = [Boolean(canRead), Boolean(canEdit), Boolean(canPublish)];
  const existing = await db.query('SELECT id FROM user_google_account_access WHERE tenant_id=$1 AND user_id=$2 AND customer_id=$3 LIMIT 1', [tenantId, userId, account]);
  if (existing.rows?.length) {
    await db.query('UPDATE user_google_account_access SET can_read=$1,can_edit=$2,can_publish=$3,updated_at=NOW() WHERE tenant_id=$4 AND user_id=$5 AND customer_id=$6', [...values, tenantId, userId, account]);
  } else {
    await db.query('INSERT INTO user_google_account_access (id,tenant_id,user_id,customer_id,can_read,can_edit,can_publish,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,NOW(),NOW())', [crypto.randomUUID(), tenantId, userId, account, ...values]);
  }
  return { tenantId, userId, customerId: account, canRead: values[0], canEdit: values[1], canPublish: values[2] };
}

async function listGoogleAccountAccess(tenantId) {
  const result = await db.query(`SELECT x.*,u.email,u.full_name FROM user_google_account_access x
    JOIN admin_users u ON u.id=x.user_id AND u.tenant_id=x.tenant_id
    WHERE x.tenant_id=$1 ORDER BY u.email,x.customer_id`, [tenantId]);
  return result.rows || [];
}

async function assertGoogleAccountAccess({ tenantId, user, action = 'read' } = {}) {
  if (!user || ['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(user.role).toUpperCase())) return;
  const cfg = await require('./google-ads').getGoogleAdsConfig(tenantId);
  const customer = String(cfg.customerId || '');
  if (!customer || cfg.verifiedCustomerId !== customer) throw Object.assign(new Error('A verified Google Ads customer is required for this action.'), { status: 403, code: 'GOOGLE_ACCOUNT_REQUIRED' });
  const result = await db.query('SELECT can_read,can_edit,can_publish FROM user_google_account_access WHERE tenant_id=$1 AND user_id=$2 AND customer_id=$3 LIMIT 1', [tenantId, user.id, customer]);
  const rule = result.rows?.[0];
  const allowed = action === 'publish' ? rule?.can_publish : action === 'edit' ? rule?.can_edit : rule?.can_read;
  if (!allowed) throw Object.assign(new Error('Your role does not have access to this Google Ads account for the requested action.'), { status: 403, code: 'GOOGLE_ACCOUNT_ACCESS_DENIED' });
}

function actionForRequest(req) {
  const path = String(req.originalUrl || req.path || '').split('?')[0];
  if (['POST','PUT','PATCH'].includes(req.method.toUpperCase()) && String(req.body?.status || '').toUpperCase() === 'ACTIVE') return 'publish';
  if (/\/activate(?:\/|$)|\/publish(?:\/|$)/i.test(path)) return 'publish';
  if (['POST','PUT','PATCH','DELETE'].includes(req.method.toUpperCase()) && !/\/assets\/select$/.test(path)) return 'edit';
  if (/\/assets\/select$/.test(path)) return 'edit';
  return 'read';
}

module.exports = { setAdAccountAccess, listAdAccountAccess, assertAdAccountAccess, setGoogleAccountAccess, listGoogleAccountAccess, assertGoogleAccountAccess, actionForRequest };
