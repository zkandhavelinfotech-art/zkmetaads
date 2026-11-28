/**
 * Smeram Naturals Dedicated CRM & Customer Database
 * 
 * Strict isolation from RTA student/webinar database.
 * Stores customer interactions, website visits, and opt-ins with required attributes.
 */

const settings = require('./settings');

const SMERAM_TAGS = {
  SMN_WEBSITE_VISITOR: {
    code: 'SMN_WEBSITE_VISITOR',
    name: 'Website visitor identified',
    color: 'emerald',
    description: 'Triggered when visitor lands from Meta Ad and opts in for WhatsApp follow-up'
  },
  SMN_HERO_HAIR_OIL: {
    code: 'SMN_HERO_HAIR_OIL',
    name: 'Interested in Hair Oil',
    color: 'teal',
    description: 'Visited or opted-in via Hair Oil AI Video / Post campaign'
  },
  SMN_VIRALI_THAILAM: {
    code: 'SMN_VIRALI_THAILAM',
    name: 'Interested in Virali Thailam',
    color: 'amber',
    description: 'Visited or opted-in via Virali Ortho Pain Oil ad'
  },
  SMN_AYURGOLD_FACEPACK: {
    code: 'SMN_AYURGOLD_FACEPACK',
    name: 'Interested in Ayurgold Face Pack',
    color: 'pink',
    description: 'Visited or opted-in via Ayurgold Face Pack ad'
  },
  SMN_HEALTH_MIX: {
    code: 'SMN_HEALTH_MIX',
    name: 'Interested in Health Mix with Nuts',
    color: 'indigo',
    description: 'Visited or opted-in via Health Mix ad'
  },
  SMN_PURCHASE_VERIFIED: {
    code: 'SMN_PURCHASE_VERIFIED',
    name: 'Order Placed on Store',
    color: 'sky',
    description: 'Customer completed direct order on smeram-naturals.in'
  }
};

const DEFAULT_SMERAM_LEADS = [
  {
    id: 'smn_lead_01',
    customerName: 'Ananya Sundaram',
    whatsappNumber: '+919840123456',
    location: 'Chennai, Tamil Nadu',
    campaignName: 'Smeram Hair Oil – Sneha Kalka Drava Formulation (AI Video Ad)',
    adsetName: 'Hair Care Shoppers & Ayurvedic Wellness (Women 18-40)',
    adName: 'Hair Oil 9:16 AI Video Reel (Sneha Kalka Drava)',
    platform: 'Instagram',
    websiteVisitDate: new Date(Date.now() - 3600000 * 2).toISOString(),
    productInterestedIn: 'Hair Oil – AI-generated promotional video',
    adClickTimestamp: new Date(Date.now() - 3600000 * 2.1).toISOString(),
    interactionStatus: 'Opted-In',
    leadSource: 'Instagram Reels',
    purchaseStatus: 'Ordered',
    orderId: 'SMN-ORD-88214',
    orderAmount: 349,
    tags: ['SMN_WEBSITE_VISITOR', 'SMN_HERO_HAIR_OIL', 'SMN_PURCHASE_VERIFIED'],
    lastMessageSent: 'smeram_website_visit_thank_you',
    createdAt: new Date(Date.now() - 3600000 * 2.1).toISOString()
  },
  {
    id: 'smn_lead_02',
    customerName: 'Karthik Raja',
    whatsappNumber: '+919789012345',
    location: 'Coimbatore, Tamil Nadu',
    campaignName: 'Virali Thailam – Traditional Pain Relief',
    adsetName: 'Joint Pain & Ortho Care',
    adName: 'Virali Thailam Ortho Pain Post (1:1 Feed)',
    platform: 'Facebook',
    websiteVisitDate: new Date(Date.now() - 3600000 * 12).toISOString(),
    productInterestedIn: 'Virali Thailam',
    adClickTimestamp: new Date(Date.now() - 3600000 * 12.2).toISOString(),
    interactionStatus: 'Identified',
    leadSource: 'Facebook Feed',
    purchaseStatus: 'Pending',
    tags: ['SMN_WEBSITE_VISITOR', 'SMN_VIRALI_THAILAM'],
    lastMessageSent: 'smeram_website_visit_thank_you',
    createdAt: new Date(Date.now() - 3600000 * 12.2).toISOString()
  },
  {
    id: 'smn_lead_03',
    customerName: 'Pooja Ramanathan',
    whatsappNumber: '+919444123890',
    location: 'Bengaluru, Karnataka',
    campaignName: 'Ayurgold Face Pack – Herbal Radiance',
    adsetName: 'Ayurvedic Skincare Enthusiasts',
    adName: 'Ayurgold 1:1 Glow Reel',
    platform: 'Instagram',
    websiteVisitDate: new Date(Date.now() - 86400000).toISOString(),
    productInterestedIn: 'Ayurgold Face Pack',
    adClickTimestamp: new Date(Date.now() - 86400000 * 1.05).toISOString(),
    interactionStatus: 'Opted-In',
    leadSource: 'Instagram Stories',
    purchaseStatus: 'Ordered',
    orderId: 'SMN-ORD-88192',
    orderAmount: 349,
    tags: ['SMN_WEBSITE_VISITOR', 'SMN_AYURGOLD_FACEPACK', 'SMN_PURCHASE_VERIFIED'],
    lastMessageSent: 'smeram_website_visit_thank_you',
    createdAt: new Date(Date.now() - 86400000 * 1.05).toISOString()
  }
];

let inMemoryLeads = JSON.parse(JSON.stringify(DEFAULT_SMERAM_LEADS));

async function getLeadsStore() {
  try {
    const stored = await settings.getValue('smeram_crm_leads', null);
    if (Array.isArray(stored) && stored.length > 0) return stored;
  } catch (e) {}
  return inMemoryLeads;
}

async function saveLeadsStore(leads) {
  inMemoryLeads = leads;
  try {
    await settings.setValue('smeram_crm_leads', leads);
  } catch (e) {}
}

async function listLeads(filters = {}) {
  const leads = await getLeadsStore();
  return leads.filter(l => {
    if (filters.tag && !l.tags?.includes(filters.tag)) return false;
    if (filters.platform && l.platform?.toLowerCase() !== filters.platform.toLowerCase()) return false;
    if (filters.product && !l.productInterestedIn?.toLowerCase().includes(filters.product.toLowerCase())) return false;
    if (filters.purchaseStatus && l.purchaseStatus?.toLowerCase() !== filters.purchaseStatus.toLowerCase()) return false;
    return true;
  });
}

async function getLeadByPhone(phone) {
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  const leads = await getLeadsStore();
  return leads.find(l => l.whatsappNumber?.replace(/[^\d+]/g, '') === cleanPhone) || null;
}

async function addOrUpdateLead(leadData = {}) {
  const leads = await getLeadsStore();
  const phone = leadData.whatsappNumber ? String(leadData.whatsappNumber).trim() : '';
  const cleanPhone = phone.replace(/[^\d+]/g, '');
  
  let existingIndex = -1;
  if (cleanPhone) {
    existingIndex = leads.findIndex(l => l.whatsappNumber?.replace(/[^\d+]/g, '') === cleanPhone);
  }

  const tags = Array.isArray(leadData.tags) ? [...new Set(leadData.tags)] : ['SMN_WEBSITE_VISITOR'];
  if (!tags.includes('SMN_WEBSITE_VISITOR')) tags.push('SMN_WEBSITE_VISITOR');

  const leadRecord = {
    id: existingIndex >= 0 ? leads[existingIndex].id : `smn_lead_${Date.now()}`,
    customerName: leadData.customerName || (existingIndex >= 0 ? leads[existingIndex].customerName : 'Valued Visitor'),
    whatsappNumber: phone || (existingIndex >= 0 ? leads[existingIndex].whatsappNumber : ''),
    location: leadData.location || (existingIndex >= 0 ? leads[existingIndex].location : 'Tamil Nadu, India'),
    campaignName: leadData.campaignName || (existingIndex >= 0 ? leads[existingIndex].campaignName : 'Smeram Hair Oil – Sneha Kalka Drava Formulation (AI Video Ad)'),
    adsetName: leadData.adsetName || (existingIndex >= 0 ? leads[existingIndex].adsetName : 'Direct Meta Ads Traffic'),
    adName: leadData.adName || (existingIndex >= 0 ? leads[existingIndex].adName : 'Hair Oil 9:16 AI Video Reel'),
    platform: leadData.platform || (existingIndex >= 0 ? leads[existingIndex].platform : 'Instagram'),
    websiteVisitDate: leadData.websiteVisitDate || new Date().toISOString(),
    productInterestedIn: leadData.productInterestedIn || (existingIndex >= 0 ? leads[existingIndex].productInterestedIn : 'Hair Oil – AI-generated promotional video'),
    adClickTimestamp: leadData.adClickTimestamp || new Date().toISOString(),
    interactionStatus: leadData.interactionStatus || 'Opted-In',
    leadSource: leadData.leadSource || 'Meta Direct',
    purchaseStatus: leadData.purchaseStatus || (existingIndex >= 0 ? leads[existingIndex].purchaseStatus : 'Pending'),
    orderId: leadData.orderId || (existingIndex >= 0 ? leads[existingIndex].orderId : undefined),
    orderAmount: leadData.orderAmount || (existingIndex >= 0 ? leads[existingIndex].orderAmount : undefined),
    tags,
    lastMessageSent: leadData.lastMessageSent || (existingIndex >= 0 ? leads[existingIndex].lastMessageSent : null),
    createdAt: existingIndex >= 0 ? leads[existingIndex].createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    leads[existingIndex] = { ...leads[existingIndex], ...leadRecord };
  } else {
    leads.unshift(leadRecord);
  }

  await saveLeadsStore(leads);
  return leadRecord;
}

async function recordLeadPurchase(phone, orderDetails = {}) {
  const lead = await getLeadByPhone(phone);
  if (!lead) return null;
  
  lead.purchaseStatus = 'Ordered';
  lead.orderId = orderDetails.orderId || `SMN-ORD-${Date.now().toString().slice(-5)}`;
  lead.orderAmount = Number(orderDetails.amount || 349);
  if (!lead.tags.includes('SMN_PURCHASE_VERIFIED')) lead.tags.push('SMN_PURCHASE_VERIFIED');
  lead.updatedAt = new Date().toISOString();

  await addOrUpdateLead(lead);
  return lead;
}

module.exports = {
  SMERAM_TAGS,
  DEFAULT_SMERAM_LEADS,
  listLeads,
  getLeadByPhone,
  addOrUpdateLead,
  recordLeadPurchase
};
