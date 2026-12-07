// SaaS Multi-Tenant Manager & Subscription Store
// Supports multi-client workspaces, orders, subscriptions, and global platform analytics.
const db = require('../db');
const config = require('../config');
const meta = require('./meta');
const aisensy = require('./aisensy');

const SAAS_CLIENTS_KEY = 'saas_tenants_registry';
const SAAS_ORDERS_KEY = 'saas_orders_registry';

// Default seeded tenant: Recruitment Training Academy (RTA) & Smeram Retail (Meta Ads Only)
const DEFAULT_CLIENTS = [
  {
    id: 'cli_rta_001',
    code: 'rta',
    name: 'Recruitment Training Academy',
    clientType: 'META_ADS_WHATSAPP', // Omnichannel Meta Ads + WhatsApp API (Full Funnel)
    contactPerson: 'Director of Growth',
    email: 'admin@rta.academy',
    phone: '+919876543210',
    plan: 'Enterprise (Growth)',
    status: 'ACTIVE',
    monthlyBudget: 45000,
    aisensyStatus: 'CONNECTED_LIVE',
    metaStatus: 'CONNECTED_SIM',
    facebookPage: 'Recruitment Training Academy',
    facebookPageId: '109283746592019',
    instagramHandle: '@rta_academy',
    activeStreams: ['FRESHER', 'EXPERIENCED', 'SENIOR'],
    leadCount: 1248,
    messagesSent: 4892,
    adminUrl: '/client/admin?tenant=rta',
    portalUrl: '/client/home?tenant=rta',
    createdAt: '2026-09-01T10:00:00.000Z',
    notes: 'Flagship omnichannel client running 3-stream CTWA campaigns for HR Freshers and TA Professionals.'
  },
  {
    id: 'cli_smeram_003',
    code: 'smeram',
    name: 'Smeram Naturals',
    clientType: 'META_ADS_ONLY', // Meta Ads Direct (Facebook & Instagram Only - No WhatsApp API)
    contactPerson: 'Smeram Industries',
    email: 'smeramindustries@gmail.com',
    phone: '+917539972026',
    brandLogoUrl: '/img/smeram/smeram-logo.jpg',
    company: 'Smeram Industries',
    tagline: "Nature's Goodness, Tradition's Touch.",
    website: 'https://smeram-naturals.in/',
    plan: 'Meta Ads Direct Pro',
    status: 'ACTIVE',
    monthlyBudget: 35000,
    aisensyStatus: 'NOT_REQUIRED',
    metaStatus: 'CONNECTED_LIVE',
    facebookPage: 'Smeram Naturals',
    facebookPageId: '108492019482910',
    instagramHandle: '@smeram_naturals',
    instagramActorId: '178414059281729',
    activeStreams: ['E_COMMERCE', 'BRAND_AWARENESS'],
    leadCount: 0,
    messagesSent: 0,
    adminUrl: '/client/admin?tenant=smeram',
    portalUrl: '/client/home?tenant=smeram',
    createdAt: '2026-11-01T10:00:00.000Z',
    notes: 'Direct Meta Ads E-Commerce Store on Facebook Page & Instagram (Feed/Reels/Catalog) without WhatsApp API.'
  },
  {
    id: 'cli_talenthire_002',
    code: 'talenthire',
    name: 'TalentHire Global Solutions',
    clientType: 'META_ADS_WHATSAPP',
    contactPerson: 'Aditi Sharma',
    email: 'aditi@talenthire.io',
    phone: '+919811223344',
    plan: 'Growth Pro',
    status: 'ONBOARDING',
    monthlyBudget: 25000,
    aisensyStatus: 'CONFIGURING',
    metaStatus: 'CONNECTED_LIVE',
    facebookPage: 'TalentHire Global',
    facebookPageId: '104829104928172',
    instagramHandle: '@talenthire_jobs',
    activeStreams: ['EXPERIENCED'],
    leadCount: 312,
    messagesSent: 940,
    adminUrl: '/client/admin?tenant=talenthire',
    portalUrl: '/client/home?tenant=talenthire',
    createdAt: '2026-10-10T14:30:00.000Z',
    notes: 'Recruitment agency piloting WhatsApp CTWA lead qualification.'
  },
  {
    id: 'muruga-homecare',
    code: 'muruga-homecare',
    name: 'Muruga Homecare Service',
    clientType: 'META_ADS_WHATSAPP',
    contactPerson: 'Muruga Homecare Service',
    email: 'murugahomecareservice@gmail.com',
    phone: '+91 8925677119',
    website: 'https://murugahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    status: 'ACTIVE',
    monthlyBudget: 25000,
    aisensyStatus: 'READY_TO_CONNECT',
    metaStatus: 'READY_TO_CONNECT',
    activeStreams: ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'],
    leadCount: 0,
    messagesSent: 0,
    adminUrl: '/client/admin?tenant=muruga-homecare',
    portalUrl: '/client/home?tenant=muruga-homecare',
    createdAt: '2026-12-03T15:00:00.000Z',
    notes: 'Isolated homecare agency workspace: Cook, Baby Care, Maid, Elderly Care, Home Nursing & part-time Physiotherapy.'
  },
  {
    id: 'sai-mangala-homecare',
    code: 'sai-mangala-homecare',
    name: 'Sai Mangala Homecare Service',
    clientType: 'META_ADS_WHATSAPP',
    contactPerson: 'Sai Mangala Homecare Service',
    email: 'saimangalahomecare@gmail.com',
    phone: '+91 7358120119',
    website: 'https://saimangalahomecare.com',
    plan: 'Professional (No Charge)',
    billingExempt: true,
    status: 'ACTIVE',
    monthlyBudget: 25000,
    aisensyStatus: 'READY_TO_CONNECT',
    metaStatus: 'READY_TO_CONNECT',
    activeStreams: ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER'],
    leadCount: 0,
    messagesSent: 0,
    adminUrl: '/client/admin?tenant=sai-mangala-homecare',
    portalUrl: '/client/home?tenant=sai-mangala-homecare',
    createdAt: '2026-12-03T15:00:00.000Z',
    notes: 'Isolated homecare agency workspace: Cook, Baby Care, Maid, Elderly Care, Home Nursing & part-time Physiotherapy.'
  }
];

const DEFAULT_ORDERS = [
  {
    id: 'ORD-2026-8901',
    clientId: 'cli_rta_001',
    clientName: 'Recruitment Training Academy',
    clientType: 'META_ADS_WHATSAPP',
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
    id: 'ORD-2026-9120',
    clientId: 'cli_smeram_003',
    clientName: 'Smeram Retail & E-Commerce',
    clientType: 'META_ADS_ONLY',
    plan: 'Meta Ads Direct Pro',
    amount: 8999,
    currency: 'INR',
    interval: 'monthly',
    status: 'PAID',
    paymentMethod: 'Razorpay / Credit Card',
    date: '2026-11-01T00:00:00.000Z',
    renewalDate: '2026-12-01T00:00:00.000Z',
    invoiceUrl: '#'
  },
  {
    id: 'ORD-2026-8742',
    clientId: 'cli_rta_001',
    clientName: 'Recruitment Training Academy',
    clientType: 'META_ADS_WHATSAPP',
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
    clientType: 'META_ADS_WHATSAPP',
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
      const mapped = dbTenants.map(t => ({
        id: t.id,
        code: t.code,
        name: t.name,
        clientType: t.client_type || (t.code === 'smeram' ? 'META_ADS_ONLY' : 'META_ADS_WHATSAPP'),
        contactPerson: t.contact_person,
        email: t.email,
        phone: t.phone,
        plan: t.plan,
        status: t.status,
        monthlyBudget: t.monthly_budget,
        facebookPage: t.facebook_page || (t.code === 'smeram' ? 'Smeram Naturals' : (t.code === 'rta' ? 'Recruitment Training Academy' : (t.name || t.code))),
        instagramHandle: t.instagram_handle || (t.code === 'smeram' ? '@smeram_naturals' : (t.code === 'rta' ? '@rta_academy' : `@${String(t.code || 'brand').replace(/[^a-z0-9]/gi, '_')}`)),
        aisensyStatus: t.aisensy_status || (t.code === 'smeram' ? 'NOT_REQUIRED' : 'PENDING_CONFIG'),
        metaStatus: t.meta_status || 'READY_TO_CONNECT',
        activeStreams: t.code === 'smeram'
          ? ['E_COMMERCE', 'BRAND_AWARENESS']
          : (t.code === 'rta'
            ? ['FRESHER', 'EXPERIENCED', 'SENIOR']
            : ((t.code === 'muruga-homecare' || t.code === 'sai-mangala-homecare')
              ? ['HOME_CARE', 'HOME_NURSING', 'JOB_SEEKER']
              : ['GENERAL', 'LEADS'])),
        leadCount: t.leadCount || 0,
        messagesSent: t.messagesSent || 0,
        adminUrl: `/client/admin?tenant=${t.code}`,
        portalUrl: `/client/home?tenant=${t.code}`,
        createdAt: t.created_at,
        notes: t.notes || (t.code === 'smeram' ? 'Client running Meta Ads on Facebook Page & Instagram without WhatsApp API.' : `Relational workspace for ${t.name}`),
        raw: t,
      }));

      // Ensure smeram is present in clients list for demonstration
      if (!mapped.some(c => c.code === 'smeram')) {
        mapped.push(DEFAULT_CLIENTS.find(c => c.code === 'smeram'));
      }
      return mapped;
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
    if (err.status || /subscription|limit reached|agency workspace|client workspace/i.test(err.message || '')) throw err;
    // Fallback if DB table not present
    const clients = await listClients();
    const id = `cli_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const code = (payload.code || payload.name.toLowerCase().replace(/[^a-z0-9]/g, '')).substring(0, 20);
    const isMetaOnly = (payload.clientType === 'META_ADS_ONLY') || (payload.plan && payload.plan.includes('Meta Ads'));
    const newClient = {
      id,
      code,
      name: payload.name || 'New Client',
      clientType: isMetaOnly ? 'META_ADS_ONLY' : (payload.clientType || 'META_ADS_WHATSAPP'),
      contactPerson: payload.contactPerson || 'Account Owner',
      email: payload.email || '',
      phone: payload.phone || '',
      plan: payload.plan || (isMetaOnly ? 'Meta Ads Direct Pro' : 'Growth Pro'),
      status: payload.status || 'ACTIVE',
      monthlyBudget: Number(payload.monthlyBudget || 15000),
      facebookPage: payload.facebookPage || (payload.name ? `${payload.name} Official` : ''),
      instagramHandle: payload.instagramHandle || (payload.name ? `@${payload.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}` : ''),
      aisensyStatus: isMetaOnly ? 'NOT_REQUIRED' : (payload.aisensyApiKey ? 'CONNECTED_LIVE' : 'PENDING_CONFIG'),
      metaStatus: 'READY_TO_CONNECT',
      activeStreams: isMetaOnly ? ['BRAND_AWARENESS', 'LEAD_GENERATION'] : (payload.activeStreams || ['GENERAL', 'LEADS']),
      leadCount: 0,
      messagesSent: 0,
      adminUrl: `/client/admin?tenant=${code}`,
      portalUrl: `/client/home?tenant=${code}`,
      createdAt: new Date().toISOString(),
      notes: payload.notes || (isMetaOnly ? 'Direct Meta Ads on Facebook & Instagram Page without WhatsApp API.' : '')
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
