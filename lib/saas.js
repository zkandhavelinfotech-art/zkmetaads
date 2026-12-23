// SaaS Multi-Tenant Manager & Subscription Store
// Supports multi-client workspaces, orders, subscriptions, and global platform analytics.
const db = require('../db');
const config = require('../config');
const meta = require('./meta');
const aisensy = require('./aisensy');

const SAAS_ORDERS_KEY = 'saas_orders_registry';

const DEFAULT_ORDERS = [];

async function getStored(key, fallback) {
  try {
    const r = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
    if (r.rows && r.rows.length && r.rows[0].setting_value) {
      return JSON.parse(r.rows[0].setting_value);
    }
  } catch (err) {
    throw new Error(`Could not read ${key}: ${err.message}`);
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
    throw new Error(`Could not persist ${key}: ${err.message}`);
  }
}

const tenantsService = require('./tenants');

async function listClients() {
  const dbTenants = await tenantsService.listTenants();
  return (dbTenants || []).map(t => ({
        id: t.id,
        code: t.code,
        name: t.name,
        clientType: t.client_type || null,
        contactPerson: t.contact_person,
        email: t.email,
        phone: t.phone,
        plan: t.plan,
        status: t.status,
        monthlyBudget: t.monthly_budget,
        facebookPage: t.facebook_page || null,
        instagramHandle: t.instagram_handle || null,
        aisensyStatus: t.aisensy_status || null,
        metaStatus: t.meta_status || null,
        activeStreams: Array.isArray(t.active_streams) ? t.active_streams : [],
        leadCount: null,
        messagesSent: null,
        adminUrl: `/client/admin?tenant=${t.code}`,
        portalUrl: `/client/home?tenant=${t.code}`,
        createdAt: t.created_at,
        notes: t.notes || null,
        raw: t,
      }));
}

async function getClient(idOrCode) {
  try {
    const t = await tenantsService.getTenant(idOrCode);
    if (t) {
      return {
        id: t.id,
        code: t.code,
        name: t.name,
        contactPerson: t.contact_person,
        email: t.email,
        phone: t.phone,
        plan: t.plan,
        status: t.status,
        monthlyBudget: t.monthly_budget,
        aisensyStatus: t.aisensy_status,
        metaStatus: t.meta_status,
        adminUrl: `/client/admin?tenant=${t.code}`,
        portalUrl: `/client/home?tenant=${t.code}`,
        createdAt: t.created_at,
        raw: t
      };
    }
  } catch (e) {}
  const clients = await listClients();
  return clients.find(c => c.id === idOrCode || c.code === idOrCode) || null;
}

async function addClient(payload) {
  const t = await tenantsService.createTenant(payload);
  return {
    id: t.id,
    code: t.code,
    name: t.name,
    contactPerson: t.contact_person,
    email: t.email,
    phone: t.phone,
    plan: t.plan,
    status: t.status,
    monthlyBudget: t.monthly_budget,
    adminUrl: `/client/admin?tenant=${t.code}`,
    portalUrl: `/client/home?tenant=${t.code}`,
    createdAt: t.created_at
  };
}

async function updateClient(id, updates) {
  return tenantsService.updateTenant(id, updates);
}

async function listOrders() {
  return getStored(SAAS_ORDERS_KEY, DEFAULT_ORDERS);
}

async function addOrder(payload) {
  const orders = await listOrders();
  const newOrder = {
    id: `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    clientId: payload.clientId,
    clientName: payload.clientName,
    plan: payload.plan || 'Growth Pro',
    amount: Number(payload.amount || 12999),
    currency: payload.currency || 'INR',
    interval: payload.interval || 'monthly',
    status: payload.status || 'PAID',
    paymentMethod: payload.paymentMethod || 'Razorpay',
    date: new Date().toISOString(),
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString(),
    invoiceUrl: '#'
  };
  orders.unshift(newOrder);
  await saveStored(SAAS_ORDERS_KEY, orders);
  return newOrder;
}

async function getSuperadminOverview() {
  const clients = await listClients();
  const orders = await listOrders();

  return {
    // Historical/manual order rows are not reconciled recurring subscriptions.
    // Do not present them as MRR or infer tenant funnel totals from registry fields.
    mrr: null,
    activeClients: clients.filter(c => c.status === 'ACTIVE').length,
    totalClients: clients.length,
    totalLeads: null,
    totalMessages: null,
    gateways: {
      aisensy: {
        status: aisensy.isLive() ? 'LIVE' : (aisensy.hasApiKey() ? 'SIMULATION' : 'NOT_CONFIGURED'),
        label: 'AiSensy WhatsApp API',
        number: config.WHATSAPP_NUMBER || process.env.WHATSAPP_BUSINESS_NUMBER || ''
      },
      meta: {
        status: meta.isLive() ? 'LIVE' : 'SIMULATION',
        label: 'Meta Marketing API',
        accountId: meta.getAdAccountId() || ''
      },
      database: { status: 'CONNECTED', type: process.env.DB_CLIENT || 'mysql' }
    },
    clients,
    recentOrders: orders.slice(0, 5)
  };
}

module.exports = {
  listClients,
  getClient,
  addClient,
  updateClient,
  listOrders,
  addOrder,
  getSuperadminOverview,
  DEFAULT_ORDERS
};
