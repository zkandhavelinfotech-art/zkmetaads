// SaaS Multi-Tenant Manager & Subscription Store
// Supports multi-client workspaces, orders, subscriptions, and global platform analytics.
const db = require('../db');
const config = require('../config');
const meta = require('./meta');
const aisensy = require('./aisensy');

const SAAS_CLIENTS_KEY = 'saas_tenants_registry';
const SAAS_ORDERS_KEY = 'saas_orders_registry';

// Default seeded tenant: Recruitment Training Academy (RTA)
const DEFAULT_CLIENTS = [
  {
    id: 'cli_rta_001',
    code: 'rta',
    name: 'Recruitment Training Academy',
    contactPerson: 'Director of Growth',
    email: 'admin@rta.academy',
    phone: '+919876543210',
    plan: 'Enterprise (Growth)',
    status: 'ACTIVE',
    monthlyBudget: 45000,
    aisensyStatus: 'CONNECTED_LIVE',
    metaStatus: 'CONNECTED_SIM',
    activeStreams: ['FRESHER', 'EXPERIENCED', 'SENIOR'],
    leadCount: 1248,
    messagesSent: 4892,
    adminUrl: '/client/admin',
    portalUrl: '/client/home',
    createdAt: '2026-09-01T10:00:00.000Z',
    notes: 'Flagship client running 3-stream CTWA campaigns for HR Freshers and TA Professionals.'
  },
  {
    id: 'cli_talenthire_002',
    code: 'talenthire',
    name: 'TalentHire Global Solutions',
    contactPerson: 'Aditi Sharma',
    email: 'aditi@talenthire.io',
    phone: '+919811223344',
    plan: 'Growth Pro',
    status: 'ONBOARDING',
    monthlyBudget: 25000,
    aisensyStatus: 'CONFIGURING',
    metaStatus: 'CONNECTED_LIVE',
    activeStreams: ['EXPERIENCED'],
    leadCount: 312,
    messagesSent: 940,
    adminUrl: '/client/admin?tenant=talenthire',
    portalUrl: '/client/home?tenant=talenthire',
    createdAt: '2026-10-10T14:30:00.000Z',
    notes: 'Recruitment agency piloting WhatsApp CTWA lead qualification.'
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-2026-8901',
    clientId: 'cli_rta_001',
    clientName: 'Recruitment Training Academy',
    plan: 'Enterprise (Growth)',
    amount: 29999,
    currency: 'INR',
    interval: 'monthly',
    status: 'PAID',
    paymentMethod: 'Razorpay / Bank Transfer',
    date: '2026-10-01T00:00:00.000Z',
    renewalDate: '2026-11-01T00:00:00.000Z',
    invoiceUrl: '#'
  },
  {
    id: 'ORD-2026-8742',
    clientId: 'cli_rta_001',
    clientName: 'Recruitment Training Academy',
    plan: 'Enterprise (Growth)',
    amount: 29999,
    currency: 'INR',
    interval: 'monthly',
    status: 'PAID',
    paymentMethod: 'Razorpay / Auto-Debit',
    date: '2026-09-01T00:00:00.000Z',
    renewalDate: '2026-10-01T00:00:00.000Z',
    invoiceUrl: '#'
  },
  {
    id: 'ORD-2026-9045',
    clientId: 'cli_talenthire_002',
    clientName: 'TalentHire Global Solutions',
    plan: 'Growth Pro',
    amount: 12999,
    currency: 'INR',
    interval: 'monthly',
    status: 'PAID',
    paymentMethod: 'Credit Card',
    date: '2026-10-10T00:00:00.000Z',
    renewalDate: '2026-11-10T00:00:00.000Z',
    invoiceUrl: '#'
  }
];

async function getStored(key, fallback) {
  try {
    const r = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
    if (r.rows && r.rows.length && r.rows[0].setting_value) {
      return JSON.parse(r.rows[0].setting_value);
    }
  } catch (err) {
    // If table doesn't exist yet or query fails, return fallback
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
    console.error(`Failed to persist ${key} in app_settings:`, err.message);
  }
}

const tenantsService = require('./tenants');

async function listClients() {
  try {
    const dbTenants = await tenantsService.listTenants();
    if (dbTenants && dbTenants.length > 0) {
      return dbTenants.map(t => ({
        id: t.id,
        code: t.code,
        name: t.name,
        contactPerson: t.contact_person,
        email: t.email,
        phone: t.phone,
        plan: t.plan,
        status: t.status,
        monthlyBudget: t.monthly_budget,
        aisensyStatus: t.aisensy_status || 'PENDING_CONFIG',
        metaStatus: t.meta_status || 'READY_TO_CONNECT',
        activeStreams: ['FRESHER', 'EXPERIENCED', 'SENIOR'],
        leadCount: t.leadCount || 0,
        messagesSent: t.messagesSent || 0,
        adminUrl: `/client/admin?tenant=${t.code}`,
        portalUrl: `/client/home?tenant=${t.code}`,
        createdAt: t.created_at,
        notes: `Relational workspace for ${t.name}`,
        raw: t,
      }));
    }
  } catch (err) {
    console.warn('Could not query tenants table, falling back to stored registry:', err.message);
  }
  return getStored(SAAS_CLIENTS_KEY, DEFAULT_CLIENTS);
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
  try {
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
  } catch (err) {
    // Fallback if DB table not present
    const clients = await listClients();
    const id = `cli_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const code = (payload.code || payload.name.toLowerCase().replace(/[^a-z0-9]/g, '')).substring(0, 20);
    const newClient = {
      id,
      code,
      name: payload.name || 'New Client',
      contactPerson: payload.contactPerson || 'Account Owner',
      email: payload.email || '',
      phone: payload.phone || '',
      plan: payload.plan || 'Growth Pro',
      status: payload.status || 'ACTIVE',
      monthlyBudget: Number(payload.monthlyBudget || 15000),
      aisensyStatus: payload.aisensyApiKey ? 'CONNECTED_LIVE' : 'PENDING_CONFIG',
      metaStatus: 'READY_TO_CONNECT',
      activeStreams: payload.activeStreams || ['FRESHER', 'EXPERIENCED'],
      leadCount: 0,
      messagesSent: 0,
      adminUrl: `/client/admin?tenant=${code}`,
      portalUrl: `/client/home?tenant=${code}`,
      createdAt: new Date().toISOString(),
      notes: payload.notes || ''
    };
    clients.push(newClient);
    await saveStored(SAAS_CLIENTS_KEY, clients);
    return newClient;
  }
}

async function updateClient(id, updates) {
  try {
    const updated = await tenantsService.updateTenant(id, updates);
    return updated;
  } catch (err) {
    const clients = await listClients();
    const idx = clients.findIndex(c => c.id === id || c.code === id);
    if (idx === -1) throw new Error('Client not found');
    clients[idx] = { ...clients[idx], ...updates, updatedAt: new Date().toISOString() };
    await saveStored(SAAS_CLIENTS_KEY, clients);
    return clients[idx];
  }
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
  const totalMrr = orders
    .filter(o => o.status === 'PAID')
    .slice(0, clients.length)
    .reduce((sum, o) => sum + (o.amount || 0), 0);
  const totalLeads = clients.reduce((sum, c) => sum + (c.leadCount || 0), 0);
  const totalMessages = clients.reduce((sum, c) => sum + (c.messagesSent || 0), 0);

  return {
    mrr: totalMrr,
    activeClients: clients.filter(c => c.status === 'ACTIVE').length,
    totalClients: clients.length,
    totalLeads,
    totalMessages,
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
  DEFAULT_CLIENTS,
  DEFAULT_ORDERS
};
