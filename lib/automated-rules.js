const crypto = require('crypto');
const db = require('../db');
const meta = require('./meta');

const RULE_KIND = 'META_METRIC_CONDITIONS';
const RULE_ACTION = 'PAUSE_CAMPAIGN';
const RULE_ROLES = new Set(['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN', 'CAMPAIGN_MANAGER']);
const METRIC_FIELDS = new Set(['spend', 'conversions', 'clicks', 'impressions', 'reach', 'ctr', 'cpc', 'cpm']);
const COMPARATORS = new Set(['GT', 'GTE', 'LT', 'LTE', 'EQ']);

function assertRuleRole(user) {
  if (!user || !RULE_ROLES.has(String(user.role || '').toUpperCase())) {
    throw Object.assign(new Error('Campaign automation requires workspace administrator or campaign manager permissions.'), { status: 403 });
  }
}

function mapRule(row) {
  let conditions = [];
  try { conditions = JSON.parse(row.conditions_json || '[]'); } catch (e) {}
  if (!Array.isArray(conditions) || !conditions.length) {
    conditions = [
      { metric: 'spend', comparator: 'GTE', value: Number(row.spend_threshold) },
      { metric: 'conversions', comparator: 'EQ', value: 0 },
    ];
  }
  return {
    id: row.id,
    tenantId: row.tenant_id,
    adAccountId: row.ad_account_id,
    campaignId: row.campaign_id,
    spendThreshold: Number(row.spend_threshold),
    conditions,
    conditionOperator: String(row.condition_operator || 'AND').toUpperCase() === 'OR' ? 'OR' : 'AND',
    condition: RULE_KIND,
    action: RULE_ACTION,
    enabled: row.enabled === true || row.enabled === 1 || String(row.enabled).toLowerCase() === 'true',
    createdBy: row.created_by || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeConditions(input, spendThreshold) {
  const conditions = Array.isArray(input) && input.length
    ? input
    : [
      { metric: 'spend', comparator: 'GTE', value: spendThreshold },
      { metric: 'conversions', comparator: 'EQ', value: 0 },
    ];
  if (conditions.length > 5) throw Object.assign(new Error('Use up to five conditions in one automation rule.'), { status: 400 });
  return conditions.map((condition) => {
    const metric = String(condition?.metric || '').toLowerCase();
    const comparator = String(condition?.comparator || '').toUpperCase();
    const value = Number(condition?.value);
    if (!METRIC_FIELDS.has(metric)) throw Object.assign(new Error(`Unsupported Meta metric: ${metric || 'empty'}.`), { status: 400 });
    if (!COMPARATORS.has(comparator)) throw Object.assign(new Error('Choose a supported metric comparison.'), { status: 400 });
    if (condition?.value === undefined || condition?.value === null || String(condition.value).trim() === '' || !Number.isFinite(value) || Math.abs(value) > 1000000000000) throw Object.assign(new Error('Condition values must be finite numbers within the supported range.'), { status: 400 });
    if (metric === 'ctr' && (value < 0 || value > 100)) throw Object.assign(new Error('CTR condition values must be between 0 and 100.'), { status: 400 });
    return { metric, comparator, value };
  });
}

function conditionMatches(metrics, condition) {
  const actual = Number(metrics[condition.metric]);
  const expected = Number(condition.value);
  if (!Number.isFinite(actual)) return false;
  if (condition.comparator === 'GT') return actual > expected;
  if (condition.comparator === 'GTE') return actual >= expected;
  if (condition.comparator === 'LT') return actual < expected;
  if (condition.comparator === 'LTE') return actual <= expected;
  return actual === expected;
}

async function createRule({ tenantId, adAccountId, campaignId, spendThreshold, conditions, conditionOperator = 'AND', createdBy, user } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const account = String(adAccountId || '').replace(/^act_/, '');
  const campaign = String(campaignId || '');
  const threshold = Number(spendThreshold ?? conditions?.find((condition) => condition.metric === 'spend')?.value ?? 100);
  if (!tid || tid === 'all') throw Object.assign(new Error('A tenant workspace is required.'), { status: 400 });
  assertRuleRole(user);
  if (!/^\d+$/.test(account) || !/^\d+$/.test(campaign)) throw Object.assign(new Error('Select a valid Meta ad account and campaign.'), { status: 400 });
  if (!Number.isFinite(threshold) || threshold < 100 || threshold > 10000000) throw Object.assign(new Error('Stop-loss spend must be between 100 and 10,000,000 in the account currency.'), { status: 400 });
  const normalizedConditions = normalizeConditions(conditions, threshold);
  const operator = String(conditionOperator).toUpperCase();
  if (!['AND', 'OR'].includes(operator)) throw Object.assign(new Error('Conditions must match with AND or OR.'), { status: 400 });
  await require('./access-control').assertAdAccountAccess({ tenantId: tid, user, adAccountId: `act_${account}`, action: 'publish' });

  // Verify the campaign against the selected live account before storing an
  // enabled action. The final mutation re-verifies ownership again.
  const profile = await require('./metalogin').getStatus(tid);
  const token = profile?.accessToken || profile?.metaAccessToken;
  if (!profile?.connected || !token) throw Object.assign(new Error('Connect and verify this workspace’s Meta account before creating automation.'), { status: 412 });
  const sync = await meta.pullAccountCampaignsWithInsights({ tenantId: tid, adAccountId: `act_${account}`, accessToken: token, datePreset: 'last_7d', limit: 500 });
  const found = (sync.campaigns || []).find(item => String(item.metaCampaignId || item.id) === campaign);
  if (!found) throw Object.assign(new Error('Campaign was not returned by the selected client ad account.'), { status: 404 });

  const id = `ar_${crypto.randomUUID()}`;
  await db.query(
    `INSERT INTO campaign_automation_rules (id,tenant_id,ad_account_id,campaign_id,spend_threshold,conditions_json,condition_operator,enabled,created_by,created_at,updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,FALSE,$8,NOW(),NOW())`,
    [id, tid, `act_${account}`, campaign, threshold, JSON.stringify(normalizedConditions), operator, createdBy ? String(createdBy) : null]
  );
  return { success: true, mode: 'LIVE_META_GUARDRAIL', rule: mapRule((await db.query('SELECT * FROM campaign_automation_rules WHERE id=$1 AND tenant_id=$2', [id, tid])).rows[0]), message: 'Rule saved paused. It will check fresh Meta metrics and pause the campaign only when the configured conditions match.' };
}

async function listRules(tenantId) {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid || tid === 'all') throw Object.assign(new Error('A tenant workspace is required.'), { status: 400 });
  const result = await db.query('SELECT * FROM campaign_automation_rules WHERE tenant_id=$1 ORDER BY created_at DESC', [tid]);
  const rules = (result.rows || []).map(mapRule);
  return { success: true, dataMode: 'TENANT_DATABASE', executionMode: 'LIVE_META_PAUSE_ONLY', rules, activeCount: rules.filter(rule => rule.enabled).length };
}

async function toggleRule(ruleId, enabled, tenantId, user) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const current = await db.query('SELECT id,ad_account_id FROM campaign_automation_rules WHERE id=$1 AND tenant_id=$2 LIMIT 1', [String(ruleId), tid]);
  if (!current.rows?.[0]) throw Object.assign(new Error('Automation rule was not found in this workspace.'), { status: 404 });
  if (enabled) {
    assertRuleRole(user);
    await require('./access-control').assertAdAccountAccess({ tenantId: tid, user, adAccountId: current.rows[0].ad_account_id, action: 'publish' });
  }
  await db.query('UPDATE campaign_automation_rules SET enabled=$1,updated_at=NOW() WHERE id=$2 AND tenant_id=$3', [Boolean(enabled), String(ruleId), tid]);
  const updated = await db.query('SELECT * FROM campaign_automation_rules WHERE id=$1 AND tenant_id=$2 LIMIT 1', [String(ruleId), tid]);
  return { success: true, dataMode: 'TENANT_DATABASE', executionMode: 'LIVE_META_PAUSE_ONLY', rule: mapRule(updated.rows[0]) };
}

async function executeRule(rule) {
  const actor = rule.created_by ? (await db.query('SELECT id,role,status,tenant_id FROM admin_users WHERE id=$1 AND tenant_id=$2 LIMIT 1', [rule.created_by, rule.tenant_id])).rows?.[0] : null;
  if (!actor || String(actor.status).toUpperCase() !== 'ACTIVE') throw Object.assign(new Error('Rule creator is no longer an active workspace member; disable and reassign this rule.'), { status: 403 });
  assertRuleRole(actor);
  await require('./access-control').assertAdAccountAccess({ tenantId: rule.tenant_id, user: actor, adAccountId: rule.ad_account_id, action: 'publish' });
  const profile = await require('./metalogin').getStatus(rule.tenant_id);
  const token = profile?.accessToken || profile?.metaAccessToken;
  if (!profile?.connected || !token) throw Object.assign(new Error('Meta connection is expired or disconnected.'), { status: 412 });
  const synced = await meta.syncSingleCampaignFromMeta({ tenantId: rule.tenant_id, metaCampaignId: rule.campaign_id, accessToken: token, datePreset: 'last_7d' });
  const campaign = synced.campaign;
  const metrics = {
    spend: Number(campaign.spend) || 0,
    conversions: Number(campaign.conversions) || 0,
    clicks: Number(campaign.clicks) || 0,
    impressions: Number(campaign.impressions) || 0,
    reach: Number(campaign.reach) || 0,
    ctr: Number(campaign.ctr) || 0,
    cpc: Number(campaign.cpc) || 0,
    cpm: Number(campaign.cpm) || 0,
    effectiveStatus: campaign.effectiveStatus,
    syncedAt: synced.syncedAt,
  };
  if (String(campaign.effectiveStatus).toUpperCase() !== 'ACTIVE') {
    await recordCheck(rule, 'NO_ACTION', metrics, 'Campaign is not currently delivering as ACTIVE.');
    return { status: 'NO_ACTION', metrics, message: 'Campaign is not currently delivering as ACTIVE.' };
  }
  const conditions = mapRule(rule).conditions;
  const checks = conditions.map((condition) => ({ condition, matches: conditionMatches(metrics, condition) }));
  const conditionOperator = String(rule.condition_operator || 'AND').toUpperCase() === 'OR' ? 'OR' : 'AND';
  const matched = conditionOperator === 'OR' ? checks.some((check) => check.matches) : checks.every((check) => check.matches);
  if (!matched) {
    const message = `Conditions did not match (${checks.filter((check) => check.matches).length}/${checks.length}); no campaign change was made.`;
    await recordCheck(rule, 'NO_ACTION', { ...metrics, conditionResults: checks }, message);
    return { status: 'NO_ACTION', metrics, conditionResults: checks, message };
  }

  const day = new Date().toISOString().slice(0, 10);
  const idem = `${rule.id}:${rule.campaign_id}:${day}`;
  const executionId = `are_${crypto.randomUUID()}`;
  try {
    await db.query(
      `INSERT INTO campaign_automation_executions (id,rule_id,tenant_id,idempotency_key,status,metrics_json,message,executed_at)
       VALUES ($1,$2,$3,$4,'RUNNING',$5,'Live Meta pause requested.',NOW())`,
      [executionId, rule.id, rule.tenant_id, idem, JSON.stringify({ ...metrics, conditionResults: checks })]
    );
  } catch (error) {
    const existing = await db.query('SELECT status,message FROM campaign_automation_executions WHERE idempotency_key=$1 LIMIT 1', [idem]).catch(() => ({ rows: [] }));
    if (existing.rows?.[0]) return { status: 'DUPLICATE_SKIPPED', metrics, message: 'This rule already ran for the campaign today.' };
    throw error;
  }
  try {
    const changed = await meta.updateMetaCampaign({ tenantId: rule.tenant_id, campaignId: rule.campaign_id, adAccountId: rule.ad_account_id, changes: { status: 'PAUSED' } });
    await db.query(`UPDATE campaign_automation_executions SET status='EXECUTED',message=$1 WHERE id=$2`, ['Campaign paused in Meta by the configured stop-loss rule.', executionId]);
    return { status: 'EXECUTED', metrics, conditionResults: checks, meta: changed, message: 'Campaign paused in Meta after all configured safety conditions matched.' };
  } catch (error) {
    await db.query('UPDATE campaign_automation_executions SET status=$1,message=$2 WHERE id=$3', ['FAILED', String(error.message || 'Meta action failed').slice(0, 1000), executionId]).catch(() => {});
    throw error;
  }
}

async function recordCheck(rule, status, metrics, message) {
  const interval = Math.floor(Date.now() / (15 * 60 * 1000));
  const idem = `${rule.id}:${rule.campaign_id}:CHECK:${interval}`;
  await db.query(
    `INSERT INTO campaign_automation_executions (id,rule_id,tenant_id,idempotency_key,status,metrics_json,message,executed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,NOW())`,
    [`are_${crypto.randomUUID()}`, rule.id, rule.tenant_id, idem, status, JSON.stringify(metrics || {}), String(message || '').slice(0, 1000)]
  ).catch(() => {});
}

async function evaluateRules(tenantId) {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid || tid === 'all') throw Object.assign(new Error('A tenant workspace is required.'), { status: 400 });
  const found = await db.query('SELECT * FROM campaign_automation_rules WHERE tenant_id=$1 AND enabled=TRUE ORDER BY created_at ASC', [tid]);
  const results = [];
  for (const rule of found.rows || []) {
    try { results.push({ ruleId: rule.id, campaignId: rule.campaign_id, ...(await executeRule(rule)) }); }
    catch (error) {
      const message = error.response?.data?.error?.message || error.message;
      await recordCheck(rule, 'FAILED', null, message);
      results.push({ ruleId: rule.id, campaignId: rule.campaign_id, status: 'FAILED', message });
    }
  }
  return { success: true, dataMode: 'LIVE_META_API', executionMode: 'LIVE_META_PAUSE_ONLY', tenantId: tid, rulesEvaluatedCount: (found.rows || []).length, results, evaluatedAt: new Date().toISOString() };
}

async function getRuleExecutionLogs(tenantId, { limit = 100 } = {}) {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid || tid === 'all') throw Object.assign(new Error('A tenant workspace is required.'), { status: 400 });
  const safeLimit = Math.max(1, Math.min(250, Number(limit) || 100));
  const result = await db.query(
    `SELECT e.*,r.campaign_id,r.ad_account_id FROM campaign_automation_executions e
     LEFT JOIN campaign_automation_rules r ON r.id=e.rule_id WHERE e.tenant_id=$1 ORDER BY e.executed_at DESC LIMIT ${safeLimit}`,
    [tid]
  );
  return { dataMode: 'TENANT_DATABASE', executionMode: 'LIVE_META_PAUSE_ONLY', logs: result.rows || [] };
}

module.exports = { RULE_KIND, RULE_ACTION, createRule, listRules, toggleRule, evaluateRules, getRuleExecutionLogs };
