const crypto = require('crypto');
const db = require('../db');
const ledger = require('./meta-ad-ledger');

const REVIEWER_ROLES = new Set(['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN']);

async function submit({ tenantId, campaignId, user } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const cid = String(campaignId || '').trim();
  if (!tid || !cid || !user?.id) throw Object.assign(new Error('Workspace, campaign, and signed-in requester are required.'), { status: 400 });
  const hierarchy = await ledger.getHierarchy(tid, cid);
  if (!hierarchy) throw Object.assign(new Error('Campaign is not present in this workspace.'), { status: 404, code: 'CAMPAIGN_NOT_OWNED' });
  const adAccountId = hierarchy.campaign?.ad_account_id;
  if (!adAccountId) throw Object.assign(new Error('Campaign has no verified advertising-account assignment.'), { status: 409, code: 'CAMPAIGN_ACCOUNT_REQUIRED' });
  const existing = await db.query(`SELECT id,status,requested_at FROM campaign_approval_requests
    WHERE tenant_id=$1 AND campaign_id=$2 AND status='PENDING' ORDER BY requested_at DESC LIMIT 1`, [tid, cid]);
  if (existing.rows?.[0]) return { ...existing.rows[0], tenantId: tid, campaignId: cid, adAccountId };
  const id = crypto.randomUUID();
  await db.query(`INSERT INTO campaign_approval_requests
    (id,tenant_id,campaign_id,ad_account_id,status,requester_id,requester_email,requested_at)
    VALUES ($1,$2,$3,$4,'PENDING',$5,$6,NOW())`,
  [id, tid, cid, adAccountId, String(user.id), user.email || null]);
  return { id, tenantId: tid, campaignId: cid, adAccountId, status: 'PENDING', requestedAt: new Date().toISOString() };
}

async function list(tenantId) {
  const result = await db.query(`SELECT id,tenant_id,campaign_id,ad_account_id,status,requester_id,requester_email,
    reviewer_id,reviewer_email,reviewer_note,requested_at,reviewed_at
    FROM campaign_approval_requests WHERE tenant_id=$1 ORDER BY requested_at DESC LIMIT 200`, [tenantId]);
  return result.rows || [];
}

async function decide({ tenantId, requestId, action, note = '', user } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const decision = String(action || '').trim().toUpperCase();
  if (!['APPROVE', 'REJECT', 'REQUEST_CHANGES'].includes(decision)) throw Object.assign(new Error('Choose approve, reject, or request changes.'), { status: 400 });
  if (!user?.id || !REVIEWER_ROLES.has(String(user.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator approval permission is required.'), { status: 403 });
  const result = await db.query('SELECT id,status,requester_id FROM campaign_approval_requests WHERE tenant_id=$1 AND id=$2 LIMIT 1', [tid, requestId]);
  const request = result.rows?.[0];
  if (!request) throw Object.assign(new Error('Approval request was not found in this workspace.'), { status: 404 });
  if (String(request.requester_id) === String(user.id)) throw Object.assign(new Error('The campaign requester cannot approve their own request.'), { status: 403, code: 'SELF_APPROVAL_DENIED' });
  if (request.status !== 'PENDING') throw Object.assign(new Error('This approval request has already been reviewed.'), { status: 409, code: 'APPROVAL_ALREADY_DECIDED' });
  const status = decision === 'APPROVE' ? 'APPROVED' : decision === 'REJECT' ? 'REJECTED' : 'CHANGES_REQUESTED';
  const updated = await db.query(`UPDATE campaign_approval_requests SET status=$1,reviewer_id=$2,reviewer_email=$3,reviewer_note=$4,reviewed_at=NOW()
    WHERE tenant_id=$5 AND id=$6 AND status='PENDING'`, [status, String(user.id), user.email || null, String(note).slice(0,2000), tid, requestId]);
  if (!updated.rowCount) throw Object.assign(new Error('This approval request was already reviewed.'), { status: 409, code: 'APPROVAL_ALREADY_DECIDED' });
  return { success: true, requestId, status };
}

async function assertApproved(tenantId, campaignId) {
  const result = await db.query(`SELECT id FROM campaign_approval_requests
    WHERE tenant_id=$1 AND campaign_id=$2 AND status='APPROVED' ORDER BY reviewed_at DESC LIMIT 1`, [tenantId, campaignId]);
  if (!result.rows?.[0]) throw Object.assign(new Error('A separate workspace administrator must approve this campaign before activation.'), { status: 409, code: 'CAMPAIGN_APPROVAL_REQUIRED' });
  return result.rows[0];
}

async function assertObjectApproved(tenantId, objectType, objectId) {
  const type = String(objectType || '').toUpperCase();
  let campaignId = null;
  if (type === 'ADSET') {
    const result = await db.query('SELECT meta_campaign_id FROM meta_ad_sets WHERE tenant_id=$1 AND meta_adset_id=$2 LIMIT 1', [tenantId, objectId]);
    campaignId = result.rows?.[0]?.meta_campaign_id || null;
  } else if (type === 'AD') {
    const result = await db.query(`SELECT s.meta_campaign_id FROM meta_ads a JOIN meta_ad_sets s
      ON s.tenant_id=a.tenant_id AND s.meta_adset_id=a.meta_adset_id WHERE a.tenant_id=$1 AND a.meta_ad_id=$2 LIMIT 1`, [tenantId, objectId]);
    campaignId = result.rows?.[0]?.meta_campaign_id || null;
  } else {
    campaignId = objectId;
  }
  if (!campaignId) throw Object.assign(new Error('Advertising object was not found in this workspace.'), { status: 404, code: 'META_OBJECT_NOT_OWNED' });
  return assertApproved(tenantId, campaignId);
}

async function invalidateForObject(tenantId, objectType, objectId, actorId = null) {
  const type = String(objectType || '').toUpperCase();
  let campaignId = type === 'CAMPAIGN' ? objectId : null;
  if (type === 'ADSET') {
    const result = await db.query('SELECT meta_campaign_id FROM meta_ad_sets WHERE tenant_id=$1 AND meta_adset_id=$2 LIMIT 1', [tenantId, objectId]);
    campaignId = result.rows?.[0]?.meta_campaign_id || null;
  } else if (type === 'AD') {
    const result = await db.query(`SELECT s.meta_campaign_id FROM meta_ads a JOIN meta_ad_sets s
      ON s.tenant_id=a.tenant_id AND s.meta_adset_id=a.meta_adset_id WHERE a.tenant_id=$1 AND a.meta_ad_id=$2 LIMIT 1`, [tenantId, objectId]);
    campaignId = result.rows?.[0]?.meta_campaign_id || null;
  }
  if (!campaignId) return { rowCount: 0 };
  return db.query(`UPDATE campaign_approval_requests SET status='STALE',reviewer_id=$3,reviewer_note='Campaign hierarchy changed after approval; request a new review.',reviewed_at=NOW()
    WHERE tenant_id=$1 AND campaign_id=$2 AND status='APPROVED'`, [tenantId, campaignId, actorId == null ? null : String(actorId)]);
}

module.exports = { submit, list, decide, assertApproved, assertObjectApproved, invalidateForObject };
