const axios = require('axios');
const db = require('../db');
const plans = require('./saas-subscriptions');

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keyId || !keySecret) throw Object.assign(new Error('Recurring billing is not configured. Add Razorpay API credentials.'), { status: 503 });
  return { username: keyId, password: keySecret };
}

async function providerRequest(method, path, data) {
  try {
    const response = await axios({ method, url: `https://api.razorpay.com/v1${path}`, auth: credentials(), data, timeout: 20000 });
    return response.data;
  } catch (error) {
    const description = error.response?.data?.error?.description;
    throw Object.assign(new Error(description || 'Razorpay could not complete the subscription request.'), { status: error.response?.status >= 400 && error.response?.status < 500 ? 422 : 502 });
  }
}

async function ensureProviderPlan(plan, interval) {
  const amountRupees = interval === 'annual' ? plan.annualPrice : plan.monthlyPrice;
  if (!(amountRupees > 0)) throw Object.assign(new Error('Choose a paid plan to start recurring billing.'), { status: 400 });
  const idField = interval === 'annual' ? 'razorpay_annual_plan_id' : 'razorpay_monthly_plan_id';
  const row = (await db.query(`SELECT ${idField} AS provider_plan_id FROM saas_plans WHERE code=$1 LIMIT 1`, [plan.code])).rows?.[0];
  if (row?.provider_plan_id) return row.provider_plan_id;
  const providerPlan = await providerRequest('post', '/plans', {
    period: interval === 'annual' ? 'yearly' : 'monthly', interval: 1,
    item: { name: `${plan.name} (${interval})`, amount: Math.round(amountRupees * 100), currency: 'INR', description: String(plan.description || `${plan.name} recurring subscription`).slice(0, 255) },
    notes: { zkads_plan_code: plan.code, billing_interval: interval },
  });
  await plans.saveProviderPlanId(plan.code, interval, providerPlan.id);
  return providerPlan.id;
}

async function createCheckout({ tenantId, planCode, billingInterval }) {
  const interval = String(billingInterval || 'monthly').toLowerCase();
  if (!['monthly', 'annual'].includes(interval)) throw Object.assign(new Error('Choose monthly or annual billing.'), { status: 400 });
  const plan = (await plans.listPlans()).find(item => item.code === String(planCode || '').toUpperCase());
  if (!plan) throw Object.assign(new Error('An active subscription plan is required.'), { status: 404 });
  const current = (await plans.listSubscriptions()).find(item => String(item.tenantId) === String(tenantId));
  if (plan.monthlyPrice <= 0 && plan.annualPrice <= 0) {
    if (current?.externalSubscriptionId && current.paymentProvider === 'RAZORPAY' && current.status === 'ACTIVE') {
      await cancelAtPeriodEnd(current.externalSubscriptionId);
      await plans.setPendingSubscription(tenantId, { planCode: 'FREE', billingInterval: 'monthly', externalSubscriptionId: current.externalSubscriptionId });
      await plans.markCancelAtPeriodEnd(tenantId);
      return { provider: 'RAZORPAY', status: 'DOWNGRADE_SCHEDULED', planCode: 'FREE', billingInterval: 'monthly', effectiveAt: current.currentPeriodEnd || null };
    }
    await plans.assignSubscription(tenantId, { planCode: 'FREE', billingInterval: 'monthly', status: 'ACTIVE' });
    return { provider: null, status: 'ACTIVE', planCode: 'FREE', billingInterval: 'monthly' };
  }
  if (current?.planCode === plan.code && current?.billingInterval === interval && current?.status === 'ACTIVE') throw Object.assign(new Error('This workspace already has this active plan.'), { status: 409 });
  const providerPlanId = await ensureProviderPlan(plan, interval);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const trialDays = current ? 0 : plan.trialDays;
  const data = {
    plan_id: providerPlanId, total_count: 100, quantity: 1, customer_notify: 1,
    notes: { zkads_tenant_id: String(tenantId), zkads_plan_code: plan.code, billing_interval: interval, previous_subscription_id: current?.externalSubscriptionId || '' },
  };
  if (trialDays > 0) data.start_at = nowSeconds + trialDays * 86400;
  const subscription = await providerRequest('post', '/subscriptions', data);
  try { await plans.setPendingSubscription(tenantId, { planCode: plan.code, billingInterval: interval, externalSubscriptionId: subscription.id }); }
  catch (error) { cancelImmediately(subscription.id).catch(() => {}); throw error; }
  return { provider: 'RAZORPAY', subscriptionId: subscription.id, checkoutUrl: subscription.short_url, status: subscription.status, planCode: plan.code, billingInterval: interval, trialDays, replacesSubscriptionId: current?.externalSubscriptionId || null };
}

async function cancelAtPeriodEnd(subscriptionId) {
  if (!subscriptionId) throw Object.assign(new Error('No active Razorpay subscription is linked to this workspace.'), { status: 409 });
  return providerRequest('post', `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, { cancel_at_cycle_end: 1 });
}

async function cancelImmediately(subscriptionId) {
  if (!subscriptionId) return null;
  return providerRequest('post', `/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, { cancel_at_cycle_end: 0 });
}

module.exports = { createCheckout, cancelAtPeriodEnd, cancelImmediately };
