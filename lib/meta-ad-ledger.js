// Tenant-owned advertising ledger. This deliberately stores the Meta hierarchy
// separately from app_settings/UI state so ownership, IDs and audit history are durable.
const crypto = require('crypto');
const db = require('../db');

const id = () => crypto.randomUUID();
const json = (value) => JSON.stringify(value || {});

async function upsert(sqlPostgres, sqlMySql, params) {
  return db.query(db.client === 'mysql' ? sqlMySql : sqlPostgres, params);
}

async function recordDeployment({ tenantId, adAccountId, campaign = {}, deployment, idempotencyKey = null }) {
  if (!tenantId || !deployment?.campaignId || !deployment?.adsetId || !deployment?.creativeId || !deployment?.adId) {
    throw new Error('A complete Meta campaign, ad set, creative and ad hierarchy is required for ledger persistence.');
  }
  const now = new Date();
  const payload = { campaign, deployment };
  const campaignId = deployment.campaignId;
  const adsetId = deployment.adsetId;
  const creativeId = deployment.creativeId;
  const adId = deployment.adId;
  const configuredStatus = deployment.status || 'PAUSED';

  await upsert(
    `INSERT INTO meta_campaigns (id, tenant_id, ad_account_id, meta_campaign_id, name, objective, configured_status, effective_status, lifecycle_status, version_no, idempotency_key, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'SYNCED',1,$9,$10,$11,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, meta_campaign_id) DO UPDATE SET name=EXCLUDED.name, objective=EXCLUDED.objective, configured_status=EXCLUDED.configured_status, effective_status=EXCLUDED.effective_status, lifecycle_status='SYNCED', payload_json=EXCLUDED.payload_json, last_synced_at=EXCLUDED.last_synced_at, version_no=meta_campaigns.version_no+1, updated_at=CURRENT_TIMESTAMP`,
    `INSERT INTO meta_campaigns (id, tenant_id, ad_account_id, meta_campaign_id, name, objective, configured_status, effective_status, lifecycle_status, version_no, idempotency_key, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'SYNCED',1,$9,$10,$11,NOW(),NOW())
     ON DUPLICATE KEY UPDATE name=VALUES(name), objective=VALUES(objective), configured_status=VALUES(configured_status), effective_status=VALUES(effective_status), lifecycle_status='SYNCED', payload_json=VALUES(payload_json), last_synced_at=VALUES(last_synced_at), version_no=version_no+1, updated_at=NOW()`,
    [id(), tenantId, adAccountId, campaignId, campaign.campaignName || campaign.name || 'Untitled Campaign', campaign.objective || null, configuredStatus, configuredStatus, idempotencyKey, json(payload), now]
  );
  await upsert(
    `INSERT INTO meta_ad_sets (id, tenant_id, meta_campaign_id, meta_adset_id, name, configured_status, effective_status, daily_budget_minor, targeting_json, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, meta_adset_id) DO UPDATE SET configured_status=EXCLUDED.configured_status, effective_status=EXCLUDED.effective_status, daily_budget_minor=EXCLUDED.daily_budget_minor, targeting_json=EXCLUDED.targeting_json, payload_json=EXCLUDED.payload_json, last_synced_at=EXCLUDED.last_synced_at, updated_at=CURRENT_TIMESTAMP`,
    `INSERT INTO meta_ad_sets (id, tenant_id, meta_campaign_id, meta_adset_id, name, configured_status, effective_status, daily_budget_minor, targeting_json, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW(),NOW())
     ON DUPLICATE KEY UPDATE configured_status=VALUES(configured_status), effective_status=VALUES(effective_status), daily_budget_minor=VALUES(daily_budget_minor), targeting_json=VALUES(targeting_json), payload_json=VALUES(payload_json), last_synced_at=VALUES(last_synced_at), updated_at=NOW()`,
    [id(), tenantId, campaignId, adsetId, `${campaign.campaignName || campaign.name || 'Campaign'}_adset`, configuredStatus, configuredStatus, Math.round(Number(campaign.dailyBudget || 0) * 100), json(campaign.targeting || {}), json(payload), now]
  );
  await upsert(
    `INSERT INTO meta_creatives (id, tenant_id, meta_creative_id, name, media_type, preview_url, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, meta_creative_id) DO UPDATE SET name=EXCLUDED.name, media_type=EXCLUDED.media_type, preview_url=EXCLUDED.preview_url, payload_json=EXCLUDED.payload_json, last_synced_at=EXCLUDED.last_synced_at, updated_at=CURRENT_TIMESTAMP`,
    `INSERT INTO meta_creatives (id, tenant_id, meta_creative_id, name, media_type, preview_url, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW(),NOW())
     ON DUPLICATE KEY UPDATE name=VALUES(name), media_type=VALUES(media_type), preview_url=VALUES(preview_url), payload_json=VALUES(payload_json), last_synced_at=VALUES(last_synced_at), updated_at=NOW()`,
    [id(), tenantId, creativeId, `${campaign.campaignName || campaign.name || 'Campaign'}_creative`, campaign.videoUrl ? 'VIDEO' : 'IMAGE', deployment.previewUrl || null, json(payload), now]
  );
  await upsert(
    `INSERT INTO meta_ads (id, tenant_id, meta_adset_id, meta_creative_id, meta_ad_id, name, configured_status, effective_status, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, meta_ad_id) DO UPDATE SET configured_status=EXCLUDED.configured_status, effective_status=EXCLUDED.effective_status, payload_json=EXCLUDED.payload_json, last_synced_at=EXCLUDED.last_synced_at, updated_at=CURRENT_TIMESTAMP`,
    `INSERT INTO meta_ads (id, tenant_id, meta_adset_id, meta_creative_id, meta_ad_id, name, configured_status, effective_status, payload_json, last_synced_at, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW())
     ON DUPLICATE KEY UPDATE configured_status=VALUES(configured_status), effective_status=VALUES(effective_status), payload_json=VALUES(payload_json), last_synced_at=VALUES(last_synced_at), updated_at=NOW()`,
    [id(), tenantId, adsetId, creativeId, adId, `${campaign.campaignName || campaign.name || 'Campaign'}_ad`, configuredStatus, configuredStatus, json(payload), now]
  );
  return { tenantId, campaignId, adsetId, creativeId, adId };
}

async function recordAction({ tenantId, actorId = null, action, entityType, entityMetaId = null, idempotencyKey = null, request = null, response = null, outcome = 'SUCCESS' }) {
  return db.query(
    `INSERT INTO meta_action_audits (id, tenant_id, actor_id, action, entity_type, entity_meta_id, idempotency_key, request_json, response_json, outcome, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,CURRENT_TIMESTAMP)`,
    [id(), tenantId, actorId, action, entityType, entityMetaId, idempotencyKey, request ? json(request) : null, response ? json(response) : null, outcome]
  );
}

async function recordConversionEvent({ tenantId, event = {} }) {
  const eventId = String(event.event_id || event.id || id());
  const eventName = String(event.event_name || event.type || 'UNKNOWN').toUpperCase();
  await upsert(
    `INSERT INTO meta_conversion_events (id, tenant_id, event_id, event_name, meta_campaign_id, meta_adset_id, meta_ad_id, ctwa_clid, lead_id, order_id, value_amount, currency, delivery_status, payload_json, occurred_at, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,CURRENT_TIMESTAMP)
     ON CONFLICT (tenant_id, event_id) DO NOTHING`,
    `INSERT INTO meta_conversion_events (id, tenant_id, event_id, event_name, meta_campaign_id, meta_adset_id, meta_ad_id, ctwa_clid, lead_id, order_id, value_amount, currency, delivery_status, payload_json, occurred_at, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,NOW())
     ON DUPLICATE KEY UPDATE delivery_status=VALUES(delivery_status)`,
    [id(), tenantId, eventId, eventName, event.meta_campaign_id || null, event.meta_adset_id || null, event.meta_ad_id || null, event.ctwa_clid || event.referral?.ctwa_clid || null, event.lead_id || event.contact_id || null, event.order_id || null, Number(event.value || event.value_amount || 0) || null, event.currency || 'INR', event.delivery_status || 'RECEIVED', json(event), event.occurred_at || event.timestamp || new Date()]
  );
  return { eventId, eventName };
}

async function startSyncRun(tenantId, runType = 'RECONCILE') {
  const runId = id();
  await db.query(
    `INSERT INTO meta_sync_runs (id, tenant_id, run_type, status, started_at, records_seen, records_changed, created_at)
     VALUES ($1,$2,$3,'RUNNING',CURRENT_TIMESTAMP,0,0,CURRENT_TIMESTAMP)`, [runId, tenantId, runType]
  );
  return runId;
}

async function finishSyncRun(runId, { status = 'COMPLETED', recordsSeen = 0, recordsChanged = 0, error = null } = {}) {
  return db.query(
    `UPDATE meta_sync_runs SET status=$1, completed_at=CURRENT_TIMESTAMP, records_seen=$2, records_changed=$3, error_json=$4 WHERE id=$5`,
    [status, recordsSeen, recordsChanged, error ? json(error) : null, runId]
  );
}

async function listCampaigns(tenantId, { limit = 100, offset = 0 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const safeOffset = Math.max(Number(offset) || 0, 0);
  const rows = await db.query(
    `SELECT c.meta_campaign_id, c.name, c.objective, c.configured_status, c.effective_status, c.lifecycle_status, c.version_no, c.last_synced_at,
      COUNT(DISTINCT s.meta_adset_id) AS adset_count, COUNT(DISTINCT a.meta_ad_id) AS ad_count
     FROM meta_campaigns c LEFT JOIN meta_ad_sets s ON s.tenant_id=c.tenant_id AND s.meta_campaign_id=c.meta_campaign_id
     LEFT JOIN meta_ads a ON a.tenant_id=c.tenant_id AND a.meta_adset_id=s.meta_adset_id
     WHERE c.tenant_id=$1 GROUP BY c.meta_campaign_id, c.name, c.objective, c.configured_status, c.effective_status, c.lifecycle_status, c.version_no, c.last_synced_at
     ORDER BY c.updated_at DESC LIMIT $2 OFFSET $3`, [tenantId, safeLimit, safeOffset]
  );
  return rows.rows || [];
}

async function getHierarchy(tenantId, metaCampaignId) {
  const campaign = await db.query(
    `SELECT meta_campaign_id, ad_account_id, name, configured_status, effective_status FROM meta_campaigns WHERE tenant_id=$1 AND meta_campaign_id=$2 LIMIT 1`,
    [tenantId, metaCampaignId]
  );
  if (!campaign.rows?.[0]) return null;
  const adset = await db.query(
    `SELECT meta_adset_id FROM meta_ad_sets WHERE tenant_id=$1 AND meta_campaign_id=$2 ORDER BY updated_at DESC LIMIT 1`, [tenantId, metaCampaignId]
  );
  const adsetId = adset.rows?.[0]?.meta_adset_id || null;
  const ad = adsetId ? await db.query(
    `SELECT meta_ad_id FROM meta_ads WHERE tenant_id=$1 AND meta_adset_id=$2 ORDER BY updated_at DESC LIMIT 1`, [tenantId, adsetId]
  ) : { rows: [] };
  return { campaignId: metaCampaignId, adsetId, adId: ad.rows?.[0]?.meta_ad_id || null, campaign: campaign.rows[0] };
}

module.exports = { recordDeployment, recordAction, recordConversionEvent, startSyncRun, finishSyncRun, listCampaigns, getHierarchy };
