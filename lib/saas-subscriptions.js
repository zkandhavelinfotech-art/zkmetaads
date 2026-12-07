const crypto = require('crypto');
const db = require('../db');

const DEFAULT_PLANS = [
  { code: 'FREE', name: 'Free', description: 'Explore the client advertising portal.', monthlyPrice: 0, annualPrice: 0, trialDays: 0, maxUsers: 2, maxClients: 1, maxAdAccounts: 1, agencyPlan: false, active: true, features: ['Client portal', 'Basic Meta reporting'] },
  { code: 'STARTER', name: 'Starter', description: 'Advertising management for a growing business.', monthlyPrice: 4999, annualPrice: 49990, trialDays: 14, maxUsers: 5, maxClients: 1, maxAdAccounts: 3, agencyPlan: false, active: true, features: ['Meta campaign management', 'Reports', 'In-app alerts'] },
  { code: 'GROWTH', name: 'Growth', description: 'Manage multiple advertising workspaces.', monthlyPrice: 19999, annualPrice: 199990, trialDays: 14, maxUsers: 20, maxClients: 10, maxAdAccounts: 30, agencyPlan: true, active: true, features: ['Multi-client workspaces', 'Consolidated reporting', 'Team roles'] },
  { code: 'AGENCY', name: 'Agency', description: 'Higher limits for multi-client agency operations.', monthlyPrice: 49999, annualPrice: 499990, trialDays: 30, maxUsers: 100, maxClients: 100, maxAdAccounts: 250, agencyPlan: true, active: true, features: ['Agency workspace', 'Client workspaces', 'Priority reporting'] },
];

const bool = (value) => value === true || value === 1 || value === '1';
const mapPlan = (row) => ({
  code: row.code, name: row.name, description: row.description || '', monthlyPrice: Number(row.monthly_price || 0),
  annualPrice: Number(row.annual_price || 0), trialDays: Number(row.trial_days || 0), maxUsers: Number(row.max_users || 0),
  maxClients: Number(row.max_clients || 0), maxAdAccounts: Number(row.max_ad_accounts || 0), agencyPlan: bool(row.agency_plan),
  active: bool(row.active), razorpayMonthlyPlanId: row.razorpay_monthly_plan_id || null, razorpayAnnualPlanId: row.razorpay_annual_plan_id || null,
  features: (() => { try { return JSON.parse(row.features_json || '[]'); } catch { return []; } })(),
});

async function listPlans({ includeInactive = false } = {}) {
  let result;
  try {
    result = await db.query(`SELECT * FROM saas_plans ${includeInactive ? '' : 'WHERE active = TRUE'} ORDER BY monthly_price ASC, code ASC`);
  } catch (error) {
    if (!/saas_plans|does not exist|unknown table|no such table/i.test(error.message || '')) throw error;
    return DEFAULT_PLANS;
  }
  if (!result.rows?.length) {
    for (const plan of DEFAULT_PLANS) await savePlan(plan);
    result = await db.query(`SELECT * FROM saas_plans ${includeInactive ? '' : 'WHERE active = TRUE'} ORDER BY monthly_price ASC, code ASC`);
  }
  return (result.rows || []).map(mapPlan);
}

async function savePlan(input = {}) {
  const code = String(input.code || '').trim().toUpperCase();
  const name = String(input.name || '').trim();
  if (!/^[A-Z][A-Z0-9_]{1,39}$/.test(code) || !name) throw Object.assign(new Error('Plan code and name are required.'), { status: 400 });
  const limits = {};
  for (const field of ['monthlyPrice', 'annualPrice', 'trialDays', 'maxUsers', 'maxClients', 'maxAdAccounts']) {
    const value = Number(input[field]);
    if (!Number.isFinite(value) || value < 0 || (field !== 'monthlyPrice' && field !== 'annualPrice' && !Number.isInteger(value))) {
      throw Object.assign(new Error(`${field} must be a non-negative ${field.includes('Price') ? 'amount' : 'integer'}.`), { status: 400 });
    }
    limits[field] = value;
  }
  const plan = {
    code, name: name.slice(0, 120), description: String(input.description || '').slice(0, 500),
    monthlyPrice: limits.monthlyPrice, annualPrice: limits.annualPrice, trialDays: limits.trialDays,
    maxUsers: limits.maxUsers, maxClients: limits.maxClients, maxAdAccounts: limits.maxAdAccounts,
    agencyPlan: Boolean(input.agencyPlan), active: input.active !== false,
    features: Array.isArray(input.features) ? input.features.map(value => String(value).slice(0, 100)).slice(0, 30) : [],
  };
  const values = [plan.code, plan.name, plan.description, plan.monthlyPrice, plan.annualPrice, plan.trialDays, plan.maxUsers, plan.maxClients, plan.maxAdAccounts, plan.agencyPlan, plan.active, JSON.stringify(plan.features)];
  const existing = await db.query('SELECT code FROM saas_plans WHERE code = $1 LIMIT 1', [code]);
  if (existing.rows?.length) {
    await db.query(`UPDATE saas_plans SET name=$1, description=$2, monthly_price=$3, annual_price=$4, trial_days=$5, max_users=$6, max_clients=$7, max_ad_accounts=$8, agency_plan=$9, active=$10, features_json=$11, razorpay_monthly_plan_id=NULL, razorpay_annual_plan_id=NULL, updated_at=NOW() WHERE code=$12`, [...values.slice(1), code]);
  } else {
    await db.query(`INSERT INTO saas_plans (code, name, description, monthly_price, annual_price, trial_days, max_users, max_clients, max_ad_accounts, agency_plan, active, features_json, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())`, values);
  }
  return plan;
}

async function listSubscriptions() {
  const result = await db.query(`SELECT t.id AS tenant_id, t.name AS tenant_name, t.agency_id, t.plan AS tenant_plan,
      s.id AS subscription_id, s.plan_code, s.status AS subscription_status, s.billing_interval, s.trial_started_at, s.trial_ends_at,
      s.current_period_start, s.current_period_end, s.cancel_at_period_end, s.payment_provider, s.external_subscription_id,
      s.last_payment_status, s.created_at, s.updated_at,
      s.pending_plan_code, s.pending_billing_interval, s.pending_external_subscription_id,
      (SELECT COUNT(*) FROM admin_users u WHERE u.tenant_id=t.id AND u.status='ACTIVE') AS users_used,
      (SELECT COUNT(*) FROM meta_ad_accounts a WHERE a.tenant_id=t.id) AS ad_accounts_used,
      (SELECT COUNT(*) FROM tenants c WHERE c.agency_id=t.id) AS clients_used
    FROM tenants t LEFT JOIN saas_subscriptions s ON s.tenant_id=t.id ORDER BY t.name ASC`);
  const plans = await listPlans({ includeInactive: true });
  const byCode = new Map(plans.map(plan => [plan.code, plan]));
  return (result.rows || []).map(row => {
    const plan = byCode.get(row.plan_code);
    return {
      tenantId: row.tenant_id, tenantName: row.tenant_name, agencyId: row.agency_id || null,
      planCode: row.plan_code || null, planName: plan?.name || row.tenant_plan || 'Unassigned',
      status: row.subscription_status || 'LEGACY', billingInterval: row.billing_interval || 'monthly',
      trialStartedAt: row.trial_started_at || null, trialEndsAt: row.trial_ends_at || null,
      currentPeriodStart: row.current_period_start || null, currentPeriodEnd: row.current_period_end || null,
      cancelAtPeriodEnd: bool(row.cancel_at_period_end), paymentProvider: row.payment_provider || null,
      externalSubscriptionId: row.external_subscription_id || null, lastPaymentStatus: row.last_payment_status || null,
      pendingPlanCode: row.pending_plan_code || null, pendingBillingInterval: row.pending_billing_interval || null, pendingExternalSubscriptionId: row.pending_external_subscription_id || null,
      usage: { users: Number(row.users_used || 0), clients: Number(row.clients_used || 0), adAccounts: Number(row.ad_accounts_used || 0) },
      limits: plan ? { users: plan.maxUsers, clients: plan.maxClients, adAccounts: plan.maxAdAccounts } : null,
    };
  });
}

function periodEnd(start, interval) {
  const end = new Date(start);
  if (interval === 'annual') end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

async function assignSubscription(tenantId, input = {}) {
  const tenant = await db.query('SELECT id FROM tenants WHERE id=$1 LIMIT 1', [tenantId]);
  if (!tenant.rows?.length) throw Object.assign(new Error('Client workspace not found.'), { status: 404 });
  const planCode = String(input.planCode || '').toUpperCase();
  const billingInterval = String(input.billingInterval || 'monthly').toLowerCase();
  const status = String(input.status || 'ACTIVE').toUpperCase();
  if (!['monthly', 'annual'].includes(billingInterval)) throw Object.assign(new Error('Billing interval must be monthly or annual.'), { status: 400 });
  if (!['TRIALING', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED', 'EXPIRED'].includes(status)) throw Object.assign(new Error('Unsupported subscription status.'), { status: 400 });
  const plan = (await listPlans({ includeInactive: true })).find(item => item.code === planCode);
  if (!plan) throw Object.assign(new Error('Subscription plan was not found.'), { status: 404 });
  if (!plan.active && status !== 'CANCELLED' && status !== 'EXPIRED') throw Object.assign(new Error('Inactive plans cannot be assigned.'), { status: 409 });
  const now = new Date();
  const existing = await db.query('SELECT id, trial_started_at, trial_ends_at FROM saas_subscriptions WHERE tenant_id = $1 LIMIT 1', [tenantId]);
  const trialing = status === 'TRIALING' && plan.trialDays > 0;
  const effectiveStatus = status === 'TRIALING' && !trialing ? 'ACTIVE' : status;
  const trialStartedAt = trialing ? (existing.rows?.[0]?.trial_started_at || now) : null;
  const trialEndsAt = trialing ? (existing.rows?.[0]?.trial_ends_at || new Date(now.getTime() + plan.trialDays * 86400000)) : null;
  const startsAt = now;
  const endsAt = new Date(trialing ? trialEndsAt : periodEnd(now, billingInterval));
  const values = [planCode, effectiveStatus, billingInterval, trialStartedAt, trialEndsAt, startsAt, endsAt, Boolean(input.cancelAtPeriodEnd), input.paymentProvider || null, input.externalSubscriptionId || null, input.lastPaymentStatus || null, tenantId];
  if (existing.rows?.length) {
    await db.query(`UPDATE saas_subscriptions SET plan_code=$1, status=$2, billing_interval=$3, trial_started_at=$4, trial_ends_at=$5, current_period_start=$6, current_period_end=$7, cancel_at_period_end=$8, payment_provider=$9, external_subscription_id=$10, last_payment_status=$11, updated_at=NOW() WHERE tenant_id=$12`, values);
  } else {
    await db.query(`INSERT INTO saas_subscriptions (id, tenant_id, plan_code, status, billing_interval, trial_started_at, trial_ends_at, current_period_start, current_period_end, cancel_at_period_end, payment_provider, external_subscription_id, last_payment_status, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW(),NOW())`, [crypto.randomUUID(), tenantId, planCode, effectiveStatus, billingInterval, trialStartedAt, trialEndsAt, startsAt, endsAt, Boolean(input.cancelAtPeriodEnd), input.paymentProvider || null, input.externalSubscriptionId || null, input.lastPaymentStatus || null]);
  }
  await db.query('UPDATE tenants SET plan=$1, updated_at=NOW() WHERE id=$2', [plan.name, tenantId]);
  return (await listSubscriptions()).find(row => row.tenantId === tenantId);
}

async function getTenantPlan(tenantId) {
  const result = await db.query(`SELECT s.plan_code, s.status, s.billing_interval, s.trial_started_at, s.trial_ends_at, s.current_period_start, s.current_period_end, s.cancel_at_period_end,
      p.max_users, p.max_clients, p.max_ad_accounts, p.agency_plan
    FROM saas_subscriptions s JOIN saas_plans p ON p.code=s.plan_code WHERE s.tenant_id=$1 LIMIT 1`, [tenantId]);
  const row = result.rows?.[0];
  return row ? { planCode: row.plan_code, status: row.status, billingInterval: row.billing_interval, trialStartedAt: row.trial_started_at, trialEndsAt: row.trial_ends_at, currentPeriodStart: row.current_period_start, currentPeriodEnd: row.current_period_end, cancelAtPeriodEnd: bool(row.cancel_at_period_end), limits: { users: Number(row.max_users), clients: Number(row.max_clients), adAccounts: Number(row.max_ad_accounts) }, agencyPlan: bool(row.agency_plan) } : null;
}

async function saveProviderPlanId(code, interval, planId) {
  const column = interval === 'annual' ? 'razorpay_annual_plan_id' : 'razorpay_monthly_plan_id';
  await db.query(`UPDATE saas_plans SET ${column}=$1, updated_at=NOW() WHERE code=$2`, [planId, code]);
  return planId;
}

async function setPendingSubscription(tenantId, { planCode, billingInterval, externalSubscriptionId }) {
  const current = await db.query('SELECT id FROM saas_subscriptions WHERE tenant_id=$1 LIMIT 1', [tenantId]);
  if (current.rows?.length) {
    await db.query(`UPDATE saas_subscriptions SET pending_plan_code=$1, pending_billing_interval=$2, pending_external_subscription_id=$3, updated_at=NOW() WHERE tenant_id=$4`, [planCode,billingInterval,externalSubscriptionId,tenantId]);
  } else {
    await db.query(`INSERT INTO saas_subscriptions (id,tenant_id,plan_code,status,billing_interval,payment_provider,pending_plan_code,pending_billing_interval,pending_external_subscription_id,created_at,updated_at)
      VALUES ($1,$2,$3,'PENDING',$4,'RAZORPAY',$3,$4,$5,NOW(),NOW())`, [crypto.randomUUID(),tenantId,planCode,billingInterval,externalSubscriptionId]);
  }
  return { tenantId, planCode, billingInterval, externalSubscriptionId };
}

async function markCancelAtPeriodEnd(tenantId) {
  await db.query(`UPDATE saas_subscriptions SET cancel_at_period_end=TRUE,updated_at=NOW() WHERE tenant_id=$1`, [tenantId]);
}

async function applyFreeDowngrade(tenantId) {
  const plan = (await listPlans({ includeInactive: true })).find(item => item.code === 'FREE');
  if (!plan) throw Object.assign(new Error('The Free plan is not configured.'), { status: 404 });
  await db.query(`UPDATE saas_subscriptions SET plan_code='FREE',status='ACTIVE',billing_interval='monthly',current_period_start=NOW(),current_period_end=NULL,cancel_at_period_end=FALSE,payment_provider=NULL,external_subscription_id=NULL,last_payment_status='CANCELLED',pending_plan_code=NULL,pending_billing_interval=NULL,pending_external_subscription_id=NULL,updated_at=NOW() WHERE tenant_id=$1`, [tenantId]);
  await db.query('UPDATE tenants SET plan=$1,updated_at=NOW() WHERE id=$2', [plan.name,tenantId]);
  return { tenantId, planCode: 'FREE', status: 'ACTIVE' };
}

async function applyProviderSubscription({ tenantId, planCode, billingInterval, externalSubscriptionId, status, paymentStatus = null, periodStart = null, periodEnd = null }) {
  const tenant = await db.query('SELECT id FROM tenants WHERE id=$1 LIMIT 1', [tenantId]);
  if (!tenant.rows?.length) throw Object.assign(new Error('Workspace linked to the billing subscription was not found.'), { status: 404 });
  const current = (await db.query('SELECT * FROM saas_subscriptions WHERE tenant_id=$1 LIMIT 1', [tenantId])).rows?.[0];
  const activating = ['ACTIVE','TRIALING'].includes(status);
  if (activating && planCode) {
    const plan = (await listPlans({ includeInactive: true })).find(item => item.code === planCode);
    if (!plan) throw Object.assign(new Error('Subscription plan was not found.'), { status: 404 });
    const now = new Date(); const end = periodEnd ? new Date(Number(periodEnd) * 1000) : periodEndDate(now, billingInterval);
    const start = periodStart ? new Date(Number(periodStart) * 1000) : now;
    const existing = current;
    if (existing) await db.query(`UPDATE saas_subscriptions SET plan_code=$1,status=$2,billing_interval=$3,current_period_start=$4,current_period_end=$5,cancel_at_period_end=FALSE,payment_provider='RAZORPAY',external_subscription_id=$6,last_payment_status=$7,pending_plan_code=NULL,pending_billing_interval=NULL,pending_external_subscription_id=NULL,updated_at=NOW() WHERE tenant_id=$8`, [planCode,status,billingInterval,start,end,externalSubscriptionId,paymentStatus,tenantId]);
    else await db.query(`INSERT INTO saas_subscriptions (id,tenant_id,plan_code,status,billing_interval,current_period_start,current_period_end,payment_provider,external_subscription_id,last_payment_status,created_at,updated_at) VALUES ($1,$2,$3,$4,$5,$6,$7,'RAZORPAY',$8,$9,NOW(),NOW())`, [crypto.randomUUID(),tenantId,planCode,status,billingInterval,start,end,externalSubscriptionId,paymentStatus]);
    await db.query('UPDATE tenants SET plan=$1,updated_at=NOW() WHERE id=$2', [plan.name,tenantId]);
  } else if (current && current.external_subscription_id === externalSubscriptionId) {
    await db.query(`UPDATE saas_subscriptions SET status=$1,last_payment_status=$2,updated_at=NOW() WHERE tenant_id=$3`, [status,paymentStatus,tenantId]);
  } else if (current && current.pending_external_subscription_id === externalSubscriptionId) {
    await db.query(`UPDATE saas_subscriptions SET pending_plan_code=NULL,pending_billing_interval=NULL,pending_external_subscription_id=NULL,last_payment_status=$1,updated_at=NOW() WHERE tenant_id=$2`, [paymentStatus,tenantId]);
  }
  return (await db.query('SELECT * FROM saas_subscriptions WHERE tenant_id=$1 LIMIT 1', [tenantId])).rows?.[0] || null;
}

function periodEndDate(start, interval) {
  const end = new Date(start);
  if (interval === 'annual') end.setUTCFullYear(end.getUTCFullYear() + 1); else end.setUTCMonth(end.getUTCMonth() + 1);
  return end;
}

async function assertWithinLimit(tenantId, metric) {
  let scopeTenantId = tenantId;
  let agencyScoped = false;
  try {
    const workspace = await db.query('SELECT agency_id FROM tenants WHERE id=$1 LIMIT 1', [tenantId]);
    if (workspace.rows?.[0]?.agency_id) { scopeTenantId = workspace.rows[0].agency_id; agencyScoped = true; }
  } catch (error) {
    if (!/agency_id|does not exist|unknown column|no such column/i.test(error.message || '')) throw error;
  }
  let subscription;
  try { subscription = await getTenantPlan(scopeTenantId); }
  catch (error) {
    if (/saas_subscriptions|saas_plans|does not exist|unknown table|no such table/i.test(error.message || '')) return;
    throw error;
  }
  if (!subscription) return;
  const now = Date.now();
  if (['SUSPENDED', 'EXPIRED', 'CANCELLED'].includes(String(subscription.status).toUpperCase()) || (subscription.status === 'TRIALING' && subscription.trialEndsAt && new Date(subscription.trialEndsAt).getTime() < now)) {
    throw Object.assign(new Error('This subscription is inactive or expired. Contact the account owner to renew the plan.'), { status: 402, code: 'SUBSCRIPTION_INACTIVE' });
  }
  const limit = subscription.limits[metric];
  if (!Number.isFinite(limit)) return;
  let count = 0;
  if (metric === 'users') count = Number((await db.query(agencyScoped
    ? "SELECT COUNT(*) AS n FROM admin_users WHERE status='ACTIVE' AND tenant_id IN (SELECT id FROM tenants WHERE id=$1 OR agency_id=$1)"
    : "SELECT COUNT(*) AS n FROM admin_users WHERE tenant_id=$1 AND status='ACTIVE'", [scopeTenantId])).rows?.[0]?.n || 0);
  if (metric === 'adAccounts') count = Number((await db.query(agencyScoped
    ? 'SELECT COUNT(*) AS n FROM meta_ad_accounts WHERE tenant_id IN (SELECT id FROM tenants WHERE id=$1 OR agency_id=$1)'
    : 'SELECT COUNT(*) AS n FROM meta_ad_accounts WHERE tenant_id=$1', [scopeTenantId])).rows?.[0]?.n || 0);
  if (metric === 'clients') count = Number((await db.query('SELECT COUNT(*) AS n FROM tenants WHERE agency_id=$1', [scopeTenantId])).rows?.[0]?.n || 0);
  if (count >= limit) throw Object.assign(new Error(`The subscription ${metric} limit (${limit}) has been reached. Upgrade the plan to add more.`), { status: 402, code: 'SUBSCRIPTION_LIMIT_REACHED', metric, limit, usage: count });
}

async function expireDueSubscriptions() {
  const now = new Date();
  try {
    const result = await db.query(`UPDATE saas_subscriptions SET status='EXPIRED', updated_at=NOW()
      WHERE (status='TRIALING' AND trial_ends_at IS NOT NULL AND trial_ends_at < $1)
         OR (status IN ('ACTIVE', 'PAST_DUE') AND current_period_end IS NOT NULL AND current_period_end < $1)
         OR (cancel_at_period_end=TRUE AND current_period_end IS NOT NULL AND current_period_end < $1)`, [now]);
    return result.rowCount || 0;
  } catch (error) {
    if (/saas_subscriptions|does not exist|unknown table|no such table/i.test(error.message || '')) return 0;
    throw error;
  }
}

module.exports = { DEFAULT_PLANS, listPlans, savePlan, listSubscriptions, assignSubscription, getTenantPlan, assertWithinLimit, expireDueSubscriptions, saveProviderPlanId, setPendingSubscription, applyProviderSubscription, markCancelAtPeriodEnd, applyFreeDowngrade };
