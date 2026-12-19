const crypto = require('crypto');
const db = require('../db');

const REVIEWER_ROLES = new Set(['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN']);

async function submit({ tenantId, campaignId, user } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const cid = String(campaignId || '').trim();
  if (!tid || !/^\d{1,30}$/.test(cid) || !user?.id) throw Object.assign(new Error('Workspace, Google campaign, and signed-in requester are required.'), { status: 400 });
  const googleAds = require('./google-ads');
  const [config, campaigns] = await Promise.all([googleAds.getGoogleAdsConfig(tid), googleAds.listGoogleCampaigns(tid)]);
  if (!config.customerId || config.verifiedCustomerId !== config.customerId) throw Object.assign(new Error('Verify the Google Ads customer before requesting campaign approval.'), { status: 412, code: 'GOOGLE_ADS_NOT_READY' });
  const campaign = campaigns.find(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === cid);
  const expectedResource = `customers/${config.customerId}/campaigns/${cid}`;
  if (!campaign || campaign.mode !== 'LIVE_GOOGLE_ADS_API' || String(campaign.customerId || '') !== String(config.customerId) || String(campaign.resourceName || '') !== expectedResource) {
    throw Object.assign(new Error('This Google Ads campaign is not a live campaign owned by the currently selected customer account.'), { status: 404, code: 'GOOGLE_CAMPAIGN_NOT_OWNED' });
  }
  if (String(campaign.status || '').toUpperCase() !== 'PAUSED') throw Object.assign(new Error('Only paused Google campaigns can enter the activation approval workflow.'), { status: 409, code: 'GOOGLE_CAMPAIGN_NOT_PAUSED' });
  const existing = await db.query(`SELECT id,status,requested_at FROM google_campaign_approval_requests
    WHERE tenant_id=$1 AND customer_id=$2 AND campaign_id=$3 AND status='PENDING' ORDER BY requested_at DESC LIMIT 1`, [tid, config.customerId, cid]);
  if (existing.rows?.[0]) return { ...existing.rows[0], tenantId: tid, customerId: config.customerId, campaignId: cid };
  const id = crypto.randomUUID();
  await db.query(`INSERT INTO google_campaign_approval_requests
    (id,tenant_id,customer_id,campaign_id,status,requester_id,requester_email,requested_at)
    VALUES ($1,$2,$3,$4,'PENDING',$5,$6,NOW())`, [id, tid, config.customerId, cid, String(user.id), user.email || null]);
  return { id, tenantId: tid, customerId: config.customerId, campaignId: cid, status: 'PENDING', requestedAt: new Date().toISOString() };
}

async function list(tenantId) {
  const result = await db.query(`SELECT id,tenant_id,customer_id,campaign_id,status,requester_id,requester_email,
    reviewer_id,reviewer_email,reviewer_note,requested_at,reviewed_at
    FROM google_campaign_approval_requests WHERE tenant_id=$1 ORDER BY requested_at DESC LIMIT 200`, [tenantId]);
  return result.rows || [];
}

async function decide({ tenantId, requestId, action, note = '', user } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const decision = String(action || '').trim().toUpperCase();
  if (!['APPROVE', 'REJECT', 'REQUEST_CHANGES'].includes(decision)) throw Object.assign(new Error('Choose approve, reject, or request changes.'), { status: 400 });
  if (!user?.id || !REVIEWER_ROLES.has(String(user.role || '').toUpperCase())) throw Object.assign(new Error('Workspace administrator approval permission is required.'), { status: 403 });
  const result = await db.query('SELECT id,status,requester_id FROM google_campaign_approval_requests WHERE tenant_id=$1 AND id=$2 LIMIT 1', [tid, requestId]);
  const request = result.rows?.[0];
  if (!request) throw Object.assign(new Error('Google campaign approval request was not found in this workspace.'), { status: 404 });
  if (String(request.requester_id) === String(user.id)) throw Object.assign(new Error('The requester cannot approve their own Google campaign.'), { status: 403, code: 'SELF_APPROVAL_DENIED' });
  if (request.status !== 'PENDING') throw Object.assign(new Error('This Google approval request has already been reviewed.'), { status: 409, code: 'APPROVAL_ALREADY_DECIDED' });
  const status = decision === 'APPROVE' ? 'APPROVED' : decision === 'REJECT' ? 'REJECTED' : 'CHANGES_REQUESTED';
  const updated = await db.query(`UPDATE google_campaign_approval_requests SET status=$1,reviewer_id=$2,reviewer_email=$3,reviewer_note=$4,reviewed_at=NOW()
    WHERE tenant_id=$5 AND id=$6 AND status='PENDING'`, [status, String(user.id), user.email || null, String(note).slice(0, 2000), tid, requestId]);
  if (!updated.rowCount) throw Object.assign(new Error('This Google approval request was already reviewed.'), { status: 409, code: 'APPROVAL_ALREADY_DECIDED' });
  return { success: true, requestId, status };
}

async function assertApproved(tenantId, campaignId, customerId) {
  const result = await db.query(`SELECT id FROM google_campaign_approval_requests
    WHERE tenant_id=$1 AND customer_id=$2 AND campaign_id=$3 AND status='APPROVED' ORDER BY reviewed_at DESC LIMIT 1`, [tenantId, customerId, campaignId]);
  if (!result.rows?.[0]) throw Object.assign(new Error('A different workspace administrator must approve this Google campaign before activation.'), { status: 409, code: 'GOOGLE_CAMPAIGN_APPROVAL_REQUIRED' });
  return result.rows[0];
}

async function invalidateForCampaign(tenantId, campaignId, customerId, reason = 'Campaign settings changed after approval.') {
  const result = await db.query(`UPDATE google_campaign_approval_requests SET status='INVALIDATED',reviewer_note=$1,reviewed_at=NOW()
    WHERE tenant_id=$2 AND campaign_id=$3 AND customer_id=$4 AND status IN ('PENDING','APPROVED')`, [String(reason).slice(0, 2000), tenantId, campaignId, customerId]);
  return result.rowCount || 0;
}

module.exports = { submit, list, decide, assertApproved, invalidateForCampaign };
