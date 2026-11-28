/**
 * Smeram Naturals Tracking, Meta Pixel & Conversions API (CAPI) Integration
 * 
 * Redirects advertisement clicks to https://smeram-naturals.in/
 * Records link clicks and website visits against respective Meta campaign.
 * Dispatches deduplicated Meta CAPI events (ViewContent / PageView / Purchase).
 */

const smeramCampaigns = require('./smeram-campaigns');
const smeramCrm = require('./smeram-crm');
const smeramWorkflows = require('./smeram-workflows');
const capi = require('./capi');

const SMERAM_PIXEL_ID = '1439741722551615';

/**
 * Handle Ad Click & Website Visit Redirection
 * URL structure: /track/smeram?camp=smeram_camp_01&product=HAIR_OIL_AI_VIDEO&source=fb
 */
async function handleAdClickAndRedirect(req, res) {
  const campId = req.query.camp || 'smeram_camp_01';
  const productKey = req.query.product || 'HAIR_OIL_AI_VIDEO';
  const source = req.query.source || 'meta_ad';
  const targetUrl = req.query.url || 'https://smeram-naturals.in/';

  // 1. Record Link Click & Website Visit against Smeram Campaign
  await smeramCampaigns.recordWebsiteVisit(campId, {
    source,
    product: productKey,
    ip: req.ip,
    userAgent: req.headers['user-agent']
  }).catch(() => {});

  // 2. Dispatch Meta Conversions API (CAPI) ViewContent event
  const eventId = `smn_view_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await capi.sendEvent({
      eventName: 'ViewContent',
      eventId,
      eventSourceUrl: targetUrl,
      tenantId: 'smeram',
      userData: {
        clientIpAddress: req.ip,
        clientUserAgent: req.headers['user-agent']
      },
      customData: {
        currency: 'INR',
        value: 349,
        content_name: productKey,
        content_category: 'Herbal Wellness'
      }
    }).catch(() => {});
  } catch (_) {}

  // 3. Redirect customer directly to Smeram Naturals Storefront
  res.redirect(302, targetUrl);
}

/**
 * Handle Opt-in from Website Lead Capture / Click-to-WhatsApp
 */
async function handleWebsiteOptIn(req, res) {
  const { customerName, phone, product, location, campaignName, platform } = req.body || {};
  if (!phone) {
    return res.status(400).json({ error: 'WhatsApp number is required for opt-in.' });
  }

  // 1. Add / update customer in Smeram CRM
  const lead = await smeramCrm.addOrUpdateLead({
    customerName,
    whatsappNumber: phone,
    location,
    campaignName: campaignName || 'Smeram Hair Oil – Sneha Kalka Drava Formulation (AI Video Ad)',
    platform: platform || 'Instagram',
    productInterestedIn: product || 'Hair Oil – AI-generated promotional video',
    tags: ['SMN_WEBSITE_VISITOR'],
    interactionStatus: 'Opted-In'
  });

  // 2. Trigger WF03 – Website Visit WhatsApp Thank You workflow
  const wfResult = await smeramWorkflows.executeWF03WebsiteVisit({
    customerName,
    phone,
    product
  });

  return res.json({
    success: true,
    message: 'Opt-in recorded and WF03 thank-you follow-up scheduled.',
    lead,
    workflow: wfResult
  });
}

/**
 * Handle Purchase / Conversion verification from Storefront
 */
async function handlePurchaseConversion(req, res) {
  const { phone, orderId, amount, product, campId } = req.body || {};
  
  // 1. Record purchase against Smeram campaign
  const updatedCamp = await smeramCampaigns.recordPurchase(campId || 'smeram_camp_01', Number(amount || 349));
  
  // 2. Update CRM lead if phone provided
  let lead = null;
  if (phone) {
    lead = await smeramCrm.recordLeadPurchase(phone, { orderId, amount });
  }

  // 3. Dispatch Meta CAPI Purchase event
  const eventId = `smn_pur_${orderId || Date.now()}`;
  try {
    await capi.sendEvent({
      eventName: 'Purchase',
      eventId,
      tenantId: 'smeram',
      customData: {
        currency: 'INR',
        value: Number(amount || 349),
        order_id: orderId,
        content_name: product || 'Smeram Natural Products'
      }
    }).catch(() => {});
  } catch (_) {}

  return res.json({
    success: true,
    orderId,
    amount,
    campaign: updatedCamp,
    lead
  });
}

module.exports = {
  SMERAM_PIXEL_ID,
  handleAdClickAndRedirect,
  handleWebsiteOptIn,
  handlePurchaseConversion
};
