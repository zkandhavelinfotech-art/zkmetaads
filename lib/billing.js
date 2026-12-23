/**
 * Multi-Tenant SaaS Metering & Billing Engine (lib/billing.js)
 * Roadmap v0.9.0 Core Feature
 *
 * Provides real-time usage metering across:
 * 1. Meta Ad Spend Management Surcharge (% based on tracked campaign spend)
 * 2. WhatsApp Conversation Units (Marketing vs Utility conversations via ZKWAConnect / AiSensy)
 * 3. Active Student LMS Enrollments (Platform fee per enrolled student)
 * 4. Automated Tier Subscriptions & Monthly Invoicing with Razorpay / Stripe integration
 */

const db = require('../db');
const config = require('../config');
const runtime = require('./runtime');

const BILLING_METERS_KEY = 'saas_billing_meters';
const BILLING_INVOICES_KEY = 'saas_invoices_registry';

// Standard Subscription Tiers
const SUBSCRIPTION_PLANS = {
  // Plan Type 1: Meta Ads Only (Facebook & Instagram Direct - E.g. Smeram Client)
  META_ADS_STARTER: {
    code: 'META_ADS_STARTER',
    name: 'Meta Ads Direct Starter (FB + IG)',
    clientType: 'META_ADS_ONLY',
    basePriceMonthly: 4999,
    includedWhatsAppUnits: 0,
    includedStudents: 0,
    adSpendSurchargePct: 2.5, // 2.5% fee on Meta ad spend
    excessWhatsAppRate: 0,   // No WhatsApp fee
    excessStudentRate: 0,
    features: ['Facebook Feed & Stories', 'Instagram Reels & Feed', 'Instant Lead Forms', 'CAPI Server Tracking', 'Product Catalog Feeds']
  },
  META_ADS_PRO: {
    code: 'META_ADS_PRO',
    name: 'Meta Ads Direct Pro (FB + IG)',
    clientType: 'META_ADS_ONLY',
    basePriceMonthly: 8999,
    includedWhatsAppUnits: 0,
    includedStudents: 0,
    adSpendSurchargePct: 2.0, // 2% fee on Meta ad spend
    excessWhatsAppRate: 0,
    excessStudentRate: 0,
    features: ['Unlimited FB & IG Pages', '9:16 Creative Safe-Zone Auto-Generator', 'Advantage+ Shopping Feeds', 'Lookalike Audiences 1-3%', 'Budget Auto-Balancer']
  },
  // Plan Type 2: Omnichannel Meta Ads + WhatsApp API (Full Funnel - E.g. RTA Client)
  STARTER: {
    code: 'STARTER',
    name: 'Starter Funnel',
    clientType: 'META_ADS_WHATSAPP',
    basePriceMonthly: 9999,
    includedWhatsAppUnits: 2500,
    includedStudents: 50,
    adSpendSurchargePct: 5.0, // 5% fee on Meta ad spend
    excessWhatsAppRate: 0.85, // ₹0.85 per extra conversation
    excessStudentRate: 99,   // ₹99 per extra enrolled student
  },
  GROWTH: {
    code: 'GROWTH',
    name: 'Growth Pro',
    clientType: 'META_ADS_WHATSAPP',
    basePriceMonthly: 19999,
    includedWhatsAppUnits: 10000,
    includedStudents: 250,
    adSpendSurchargePct: 4.0, // 4% fee on Meta ad spend
    excessWhatsAppRate: 0.70, // ₹0.70 per extra conversation
    excessStudentRate: 79,   // ₹79 per extra enrolled student
  },
  ENTERPRISE: {
    code: 'ENTERPRISE',
    name: 'Enterprise Scale',
    clientType: 'META_ADS_WHATSAPP',
    basePriceMonthly: 39999,
    includedWhatsAppUnits: 50000,
    includedStudents: 1000,
    adSpendSurchargePct: 3.0, // 3% fee on Meta ad spend
    excessWhatsAppRate: 0.55, // ₹0.55 per extra conversation
    excessStudentRate: 59,   // ₹59 per extra enrolled student
  },
};

// Start at zero until actual tenant usage events have been persisted.
const defaultMeters = {};

async function getStored(key, fallback) {
  try {
    const r = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
    if (r.rows && r.rows.length && r.rows[0].setting_value) {
      return JSON.parse(r.rows[0].setting_value);
    }
  } catch (err) {
    if (runtime.isProduction()) throw err;
  }
  return fallback;
}

async function saveStored(key, val) {
  try {
    const json = JSON.stringify(val);
    const existing = await db.query('SELECT setting_key FROM app_settings WHERE setting_key = $1', [key]);
    if (existing.rows && existing.rows.length) {
      await db.query('UPDATE app_settings SET setting_value = $1, updated_at = NOW() WHERE setting_key = $2', [json, key]);
    } else {
      await db.query('INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ($1, $2, NOW())', [key, json]);
    }
  } catch (err) {
    console.error(`Failed to persist billing data [${key}]:`, err.message);
    if (runtime.isProduction()) throw err;
  }
}

/**
 * Record usage event for a tenant (e.g. ad spend update, whatsapp message sent, student enrolled)
 */
async function recordUsage({ tenantId = 'rta', metric, amount = 1, metadata = {} } = {}) {
  const tid = (tenantId || 'rta').toLowerCase();
  const allMeters = await getStored(BILLING_METERS_KEY, defaultMeters);

  if (!allMeters[tid]) {
    allMeters[tid] = {
      tenantId: tid,
      planCode: null,
      cycleStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
      cycleEnd: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59).toISOString(),
      adSpendTotal: 0,
      whatsappMarketingUnits: 0,
      whatsappUtilityUnits: 0,
      studentsEnrolled: 0,
      customAudienceSyncs: 0,
      counsellorVoiceMemos: 0,
      lastCalculatedAt: new Date().toISOString(),
    };
  }

  const m = allMeters[tid];
  const num = Number(amount) || 0;

  switch (metric) {
    case 'ad_spend':
      m.adSpendTotal = Math.round((m.adSpendTotal + num) * 100) / 100;
      break;
    case 'whatsapp_marketing':
      m.whatsappMarketingUnits += num;
      break;
    case 'whatsapp_utility':
      m.whatsappUtilityUnits += num;
      break;
    case 'student_enrolled':
      m.studentsEnrolled += num;
      break;
    case 'custom_audience_sync':
      m.customAudienceSyncs += num;
      break;
    case 'voice_memo':
      m.counsellorVoiceMemos += num;
      break;
    default:
      console.warn(`[Billing Engine] Unknown metric '${metric}' ignored.`);
      return { ok: false, error: `Unknown metric '${metric}'` };
  }

  m.lastCalculatedAt = new Date().toISOString();
  await saveStored(BILLING_METERS_KEY, allMeters);

  return {
    ok: true,
    tenantId: tid,
    metric,
    increment: num,
    updatedMeters: m,
  };
}

/**
 * Calculate current billing cycle usage breakdown and estimated charges
 */
async function getCycleUsage(tenantId = 'rta') {
  const tid = (tenantId || 'rta').toLowerCase();
  const allMeters = await getStored(BILLING_METERS_KEY, defaultMeters);
  const meter = allMeters[tid] || {
    tenantId: tid,
    planCode: null,
    cycleStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
    cycleEnd: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59).toISOString(),
    adSpendTotal: 0,
    whatsappMarketingUnits: 0,
    whatsappUtilityUnits: 0,
    studentsEnrolled: 0,
    customAudienceSyncs: 0,
    counsellorVoiceMemos: 0,
  };

  const plan = SUBSCRIPTION_PLANS[meter.planCode] || null;
  let subscriptionPlan = null;
  let subscription = null;
  try {
    const subscriptions = require('./saas-subscriptions');
    subscription = await subscriptions.getTenantPlan(tid);
    if (subscription) subscriptionPlan = (await subscriptions.listPlans({ includeInactive: true })).find(item => item.code === subscription.planCode) || null;
  } catch (error) {
    if (!/saas_subscriptions|saas_plans|does not exist|unknown table|no such table/i.test(error.message || '')) throw error;
  }

  // 1. Base Subscription
  const basePrice = subscriptionPlan
    ? (subscription?.billingInterval === 'annual' ? subscriptionPlan.annualPrice : subscriptionPlan.monthlyPrice)
    : (plan?.basePriceMonthly || 0);

  // 2. Meta Ad Spend Management Surcharge
  const adSpendFee = Math.round((meter.adSpendTotal * ((plan?.adSpendSurchargePct || 0) / 100)));

  // 3. WhatsApp Conversations Metering
  const totalWaUnits = (meter.whatsappMarketingUnits || 0) + (meter.whatsappUtilityUnits || 0);
  const excessWaUnits = Math.max(0, totalWaUnits - (plan?.includedWhatsAppUnits || 0));
  const excessWaFee = Math.round(excessWaUnits * (plan?.excessWhatsAppRate || 0));

  // 4. Student Enrollment Platform Fee
  const excessStudents = Math.max(0, (meter.studentsEnrolled || 0) - (plan?.includedStudents || 0));
  const excessStudentFee = excessStudents * (plan?.excessStudentRate || 0);

  // Subtotal & GST (18% in India)
  const subtotal = basePrice + adSpendFee + excessWaFee + excessStudentFee;
  const gst = Math.round(subtotal * 0.18);
  const totalDue = subtotal + gst;

  // Quota usage percentages
  const waQuotaUsedPct = plan?.includedWhatsAppUnits ? Math.min(100, Math.round((totalWaUnits / plan.includedWhatsAppUnits) * 100)) : 0;
  const studentQuotaUsedPct = plan?.includedStudents ? Math.min(100, Math.round(((meter.studentsEnrolled || 0) / plan.includedStudents) * 100)) : 0;

  return {
    tenantId: tid,
    plan: {
      code: subscriptionPlan?.code || plan?.code || null,
      name: subscriptionPlan?.name || plan?.name || 'No active plan',
      billingInterval: subscription?.billingInterval || 'monthly',
      basePriceMonthly: subscriptionPlan?.monthlyPrice ?? plan?.basePriceMonthly ?? 0,
      adSpendSurchargePct: plan?.adSpendSurchargePct || 0,
      includedWhatsAppUnits: plan?.includedWhatsAppUnits || 0,
      includedStudents: plan?.includedStudents || 0,
    },
    cycle: {
      start: subscription?.currentPeriodStart || meter.cycleStart,
      end: subscription?.currentPeriodEnd || meter.cycleEnd,
      daysRemaining: Math.max(0, Math.ceil((new Date(subscription?.currentPeriodEnd || meter.cycleEnd) - new Date()) / (1000 * 60 * 60 * 24))),
    },
    meters: {
      adSpendTotal: meter.adSpendTotal,
      whatsappMarketingUnits: meter.whatsappMarketingUnits || 0,
      whatsappUtilityUnits: meter.whatsappUtilityUnits || 0,
      totalWhatsAppUnits: totalWaUnits,
      studentsEnrolled: meter.studentsEnrolled || 0,
      customAudienceSyncs: meter.customAudienceSyncs || 0,
      counsellorVoiceMemos: meter.counsellorVoiceMemos || 0,
    },
    quotas: {
      whatsappUnits: {
        used: totalWaUnits,
        included: plan?.includedWhatsAppUnits || 0,
        excess: excessWaUnits,
        pct: waQuotaUsedPct,
        status: waQuotaUsedPct >= 100 ? 'EXCEEDED' : (waQuotaUsedPct >= 80 ? 'WARNING' : 'HEALTHY'),
      },
      students: {
        used: meter.studentsEnrolled || 0,
        included: plan?.includedStudents || 0,
        excess: excessStudents,
        pct: studentQuotaUsedPct,
        status: studentQuotaUsedPct >= 100 ? 'EXCEEDED' : (studentQuotaUsedPct >= 80 ? 'WARNING' : 'HEALTHY'),
      },
    },
    charges: {
      baseSubscription: basePrice,
      adSpendManagementFee: adSpendFee,
      excessWhatsAppFee: excessWaFee,
      excessStudentFee: excessStudentFee,
      subtotal,
      gstRate: '18% GST',
      gstAmount: gst,
      totalDue,
      estimate: true,
      source: subscriptionPlan ? 'SUBSCRIPTION_USAGE_ESTIMATE' : 'NO_ACTIVE_BILLING_PLAN',
      currency: 'INR',
    },
  };
}

/**
 * Generate official itemized monthly tax invoice
 */
async function generateInvoice({ tenantId = 'rta', notes = '' } = {}) {
  const usage = await getCycleUsage(tenantId);
  if (!usage.plan.code || usage.charges.source === 'NO_ACTIVE_BILLING_PLAN') {
    throw Object.assign(new Error('An invoice cannot be issued until this workspace has an active, verified subscription plan.'), { status: 409, code: 'BILLING_PLAN_REQUIRED' });
  }
  if (usage.charges.estimate) {
    throw Object.assign(new Error('Provider-reconciled billing is not configured, so this estimated usage cannot be issued as a tax invoice.'), { status: 409, code: 'BILLING_RECONCILIATION_REQUIRED' });
  }
  const invoices = await getStored(BILLING_INVOICES_KEY, []);

  const invoiceNumber = `INV-${new Date().getFullYear()}-${tenantId.toUpperCase()}-${String(invoices.length + 1).padStart(4, '0')}`;
  const now = new Date();

  const newInvoice = {
    id: `inv_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
    invoiceNumber,
    tenantId: usage.tenantId,
    planCode: usage.plan.code,
    planName: usage.plan.name,
    billingPeriod: `${new Date(usage.cycle.start).toLocaleDateString('en-IN')} - ${new Date(usage.cycle.end).toLocaleDateString('en-IN')}`,
    createdAt: now.toISOString(),
    dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'ISSUED',
    currency: 'INR',
    lineItems: [
      {
        description: `Base SaaS Platform Subscription (${usage.plan.name})`,
        qty: 1,
        unitPrice: usage.charges.baseSubscription,
        amount: usage.charges.baseSubscription,
      },
      {
        description: `Meta Ad Spend Management Surcharge (${usage.plan.adSpendSurchargePct}% on ₹${usage.meters.adSpendTotal.toLocaleString('en-IN')} tracked spend)`,
        qty: 1,
        unitPrice: usage.charges.adSpendManagementFee,
        amount: usage.charges.adSpendManagementFee,
      },
      {
        description: `Excess WhatsApp Conversation Units (${usage.quotas.whatsappUnits.excess} units above ${usage.plan.includedWhatsAppUnits.toLocaleString()} quota)`,
        qty: usage.quotas.whatsappUnits.excess,
        unitPrice: SUBSCRIPTION_PLANS[usage.plan.code]?.excessWhatsAppRate || 0.70,
        amount: usage.charges.excessWhatsAppFee,
      },
      {
        description: `Student LMS Enrollment Platform Surcharge (${usage.quotas.students.excess} students above ${usage.plan.includedStudents} quota)`,
        qty: usage.quotas.students.excess,
        unitPrice: SUBSCRIPTION_PLANS[usage.plan.code]?.excessStudentRate || 79,
        amount: usage.charges.excessStudentFee,
      },
    ],
    subtotal: usage.charges.subtotal,
    gst: usage.charges.gstAmount,
    total: usage.charges.totalDue,
    notes: notes || 'Automated monthly settlement for AI Meta Ads & WhatsApp Automation Engine.',
  };

  invoices.unshift(newInvoice);
  await saveStored(BILLING_INVOICES_KEY, invoices);

  return newInvoice;
}

/**
 * List historical invoices for a tenant or all tenants
 */
async function listInvoices(tenantId = null) {
  const invoices = await getStored(BILLING_INVOICES_KEY, []);
  if (!tenantId || tenantId === 'all') return invoices;
  return invoices.filter(inv => inv.tenantId.toLowerCase() === tenantId.toLowerCase());
}

async function attachCheckoutOrder({ tenantId, invoiceId, orderId }) {
  const invoices = await getStored(BILLING_INVOICES_KEY, []);
  const invoice = invoices.find(item => item.tenantId === tenantId && (item.id === invoiceId || item.invoiceNumber === invoiceId));
  if (!invoice) throw Object.assign(new Error('Invoice was not found in this workspace.'), { status: 404 });
  invoice.razorpayOrderId = orderId;
  await saveStored(BILLING_INVOICES_KEY, invoices);
  return invoice;
}

/**
 * Mark invoice as paid (called after Razorpay / Stripe webhook confirmation)
 */
async function markInvoicePaid(invoiceId, paymentDetails = {}) {
  const invoices = await getStored(BILLING_INVOICES_KEY, []);
  const idx = invoices.findIndex(i => i.id === invoiceId || i.invoiceNumber === invoiceId);
  if (idx === -1) throw new Error(`Invoice '${invoiceId}' not found.`);

  invoices[idx].status = 'PAID';
  invoices[idx].paidAt = new Date().toISOString();
  invoices[idx].paymentMethod = paymentDetails.method || 'Razorpay Auto-Debit';
  invoices[idx].transactionId = paymentDetails.transactionId || `txn_${Date.now()}`;

  await saveStored(BILLING_INVOICES_KEY, invoices);
  return invoices[idx];
}

/**
 * Create Razorpay Order / Subscription session for monthly billing payment
 */
async function createBillingCheckoutSession({ tenantId = 'rta', invoiceId = null } = {}) {
  let targetInvoice;
  if (invoiceId) {
    const invoices = await listInvoices(tenantId);
    targetInvoice = invoices.find(i => i.id === invoiceId || i.invoiceNumber === invoiceId);
  }

  if (!targetInvoice) {
    targetInvoice = await generateInvoice({ tenantId });
  }

  const razorpayKey = process.env.RAZORPAY_KEY_ID || '';
  const amountPaise = Math.round(targetInvoice.total * 100);
  let orderId;
  let mode = 'LIVE_RAZORPAY';
  if (razorpayKey && process.env.RAZORPAY_KEY_SECRET) {
    try {
      const axios = require('axios');
      const response = await axios.post('https://api.razorpay.com/v1/orders', {
        amount: amountPaise,
        currency: 'INR',
        receipt: String(targetInvoice.invoiceNumber).slice(0, 40),
        notes: { invoice_id: targetInvoice.id, tenant_id: tenantId, plan_code: targetInvoice.planCode || '' },
      }, { auth: { username: razorpayKey, password: process.env.RAZORPAY_KEY_SECRET }, timeout: 15000 });
      orderId = response.data?.id;
      if (!orderId) throw new Error('Razorpay did not return an order ID.');
    } catch (error) {
      throw Object.assign(new Error(error.response?.data?.error?.description || error.message || 'Could not create a Razorpay order.'), { status: 502 });
    }
  } else if (runtime.isProduction()) {
    throw Object.assign(new Error('Razorpay checkout is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.'), { status: 503 });
  } else {
    mode = 'SIMULATION';
    orderId = `order_preview_${Date.now()}`;
  }
  let tenant = null;
  try { tenant = await require('./tenants').getTenant(tenantId); } catch (e) {}
  if (mode === 'LIVE_RAZORPAY') await attachCheckoutOrder({ tenantId, invoiceId: targetInvoice.id, orderId });

  return {
    ok: true,
    mode,
    invoiceId: targetInvoice.id,
    invoiceNumber: targetInvoice.invoiceNumber,
    amount: targetInvoice.total,
    currency: 'INR',
    razorpay: {
      key: razorpayKey,
      orderId,
      amount: amountPaise,
      name: 'ZK MetaAds SaaS Platform',
      description: `Subscription billing: ${targetInvoice.invoiceNumber}`,
      prefill: {
        name: tenant?.contact_person || 'Account Administrator',
        email: tenant?.email || '',
        contact: tenant?.phone || '',
      },
    },
  };
}

module.exports = {
  SUBSCRIPTION_PLANS,
  recordUsage,
  getCycleUsage,
  generateInvoice,
  listInvoices,
  attachCheckoutOrder,
  markInvoicePaid,
  createBillingCheckoutSession,
};


async function resetMetaAdCredit() {
  throw Object.assign(new Error('ZKAds cannot reset or top up Meta ad account funds. Manage payment and credit settings in Meta Ads Manager.'), { status: 501, code: 'META_AD_CREDIT_MANAGEMENT_UNSUPPORTED' });
}

async function getMetaAdAccountBilling(tenantId = '') {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid) throw Object.assign(new Error('A client workspace is required.'), { status: 400 });
  const meta = require('./meta');
  return {
    tenantId: tid,
    adAccountId: meta.getAdAccountId(tid) || null,
    adAccountName: null,
    currency: null,
    adCreditBalance: null,
    spendingLimit: null,
    currentSpend: null,
    headroomRemaining: null,
    spendPercentage: null,
    paymentMethods: [],
    transactions: [],
    source: 'LIVE_SYNC_REQUIRED',
  };
}

async function addMetaAdCredit() {
  throw Object.assign(new Error('ZKAds does not collect or add funds to Meta ad accounts. Manage ad account payments directly in Meta Ads Manager.'), { status: 501, code: 'META_AD_CREDIT_MANAGEMENT_UNSUPPORTED' });
}

async function updateMetaSpendingLimit() {
  throw Object.assign(new Error('Manage Meta account spending caps in Meta Ads Manager. ZKAds does not currently publish account-level spending-cap changes.'), { status: 501, code: 'META_SPEND_CAP_UPDATE_UNSUPPORTED' });
}

/**
 * Inspects Ad Account Primary Funding Source & Live Billing Health
 */
async function inspectAdAccountPaymentStatus(tenantId = '') {
  const sync = await syncMetaGraphBilling(tenantId);
  return {
    success: true,
    tenantId: sync.tenantId,
    adAccountId: sync.adAccountId,
    source: sync.source,
    isLiveApiConnected: sync.isLiveApiConnected,
    fundingSourceStatus: sync.realMetaStatus?.fundingSource ? 'LIVE_DATA_AVAILABLE' : 'UNVERIFIED',
    fundingSource: sync.realMetaStatus?.fundingSource || null,
    balance: sync.realMetaStatus?.balance ?? null,
    spendingLimit: sync.realMetaStatus?.spendCap ?? null,
    currentSpend: sync.realMetaStatus?.amountSpent ?? null,
    liveApiError: sync.liveApiError,
    message: sync.message
  };
}

/** Meta ad charges are billed by Meta; ZKAds cannot issue its invoice. */
async function generateGSTInvoice() {
  throw Object.assign(new Error('Meta bills advertising charges directly. ZKAds cannot issue or mark an advertising GST invoice as paid.'), { status: 501, code: 'META_GST_INVOICE_UNSUPPORTED' });
}

async function getMetaBillingHubUrl(tenantId = '') {
  const data = await getMetaAdAccountBilling(tenantId);
  if (!data.adAccountId) return null;
  const rawActId = String(data.adAccountId).replace(/^act_/, '');
  return `https://adsmanager.facebook.com/billing_hub/payment_settings?act=${encodeURIComponent(rawActId)}`;
}

async function listPaymentMethods(tenantId = '') {
  const data = await getMetaAdAccountBilling(tenantId);
  return { success: true, tenantId: data.tenantId, adAccountId: data.adAccountId, metaBillingHubUrl: await getMetaBillingHubUrl(data.tenantId), source: data.source, paymentMethods: [] };
}

async function addPaymentMethod() {
  throw Object.assign(new Error('Meta payment methods are managed in Meta Ads Manager and cannot be added in ZKAds.'), { status: 501, code: 'META_PAYMENT_METHOD_MANAGEMENT_UNSUPPORTED' });
}

async function deletePaymentMethod() {
  throw Object.assign(new Error('Meta payment methods are managed in Meta Ads Manager and cannot be removed in ZKAds.'), { status: 501, code: 'META_PAYMENT_METHOD_MANAGEMENT_UNSUPPORTED' });
}

async function syncMetaGraphBilling(tenantId = '') {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid) throw Object.assign(new Error('A client workspace is required to sync Meta account status.'), { status: 400 });
  const meta = require('./meta');
  const data = await getMetaAdAccountBilling(tid);
  const adAccountId = meta.getAdAccountId(tid) || data.adAccountId || '';
  const token = meta.getToken(tid);
  if (!adAccountId || !token) return { success: true, tenantId: tid, syncedAt: new Date().toISOString(), source: 'NOT_CONNECTED', adAccountId: adAccountId || null, isLiveApiConnected: false, liveApiError: null, graphApiResponse: null, realMetaStatus: null, paymentMethods: [], adCreditBalance: null, spendingLimit: null, currentSpend: null, message: 'Connect this workspace Meta account before reading its account status.' };
  let liveMetaResponse = null;
  let liveApiError = null;
  try {
    const axios = require('axios');
    const rawActId = String(adAccountId).replace(/^act_/, '');
    const response = await axios.get('https://graph.facebook.com/' + (process.env.META_GRAPH_VERSION || 'v27.0') + '/act_' + rawActId, { params: { fields: 'id,name,account_status,currency,balance,spend_cap,amount_spent,funding_source_details', access_token: token }, timeout: 10000 });
    liveMetaResponse = response.data || null;
  } catch (error) { liveApiError = error.response?.data?.error?.message || error.message; }
  const liveBalance = liveMetaResponse?.balance != null ? Number(liveMetaResponse.balance) / 100 : null;
  const spendingLimit = liveMetaResponse?.spend_cap != null ? Number(liveMetaResponse.spend_cap) / 100 : null;
  const currentSpend = liveMetaResponse?.amount_spent != null ? Number(liveMetaResponse.amount_spent) / 100 : null;
  return {
    success: true,
    tenantId: tid,
    syncedAt: new Date().toISOString(),
    source: liveMetaResponse ? 'META_GRAPH_API' : 'LIVE_SYNC_FAILED',
    adAccountId,
    metaBillingHubUrl: await getMetaBillingHubUrl(tid),
    isLiveApiConnected: Boolean(liveMetaResponse),
    liveApiError,
    graphApiResponse: liveMetaResponse,
    realMetaStatus: liveMetaResponse ? { accountStatus: liveMetaResponse.account_status ?? null, currency: liveMetaResponse.currency || null, fundingSource: liveMetaResponse.funding_source_details?.display_string || null, balance: liveBalance, spendCap: spendingLimit, amountSpent: currentSpend } : null,
    paymentMethods: [],
    adCreditBalance: liveBalance,
    spendingLimit,
    currentSpend,
    message: liveMetaResponse ? 'Meta account status was read from the authorized Graph API connection.' : 'Meta account status could not be verified: ' + (liveApiError || 'No response from Meta.')
  };
}
module.exports = {
  SUBSCRIPTION_PLANS,
  recordUsage,
  getCycleUsage,
  generateInvoice,
  listInvoices,
  markInvoicePaid,
  createBillingCheckoutSession,
  getMetaAdAccountBilling,
  addMetaAdCredit,
  updateMetaSpendingLimit,
  inspectAdAccountPaymentStatus,
  generateGSTInvoice,
  resetMetaAdCredit,
  getMetaBillingHubUrl,
  listPaymentMethods,
  addPaymentMethod,
  deletePaymentMethod,
  syncMetaGraphBilling,
};

