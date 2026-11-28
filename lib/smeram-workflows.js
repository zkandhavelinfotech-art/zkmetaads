/**
 * Smeram Naturals Dedicated WhatsApp Workflows & Templates Engine
 * 
 * Strict separation: Zero RTA / Masterclass templates reused.
 * Implements WF03 – Website Visit and E-Commerce Icebreakers.
 */

const smeramCrm = require('./smeram-crm');
const zkwaconnect = require('./zkwaconnect');

const SMERAM_TEMPLATES = {
  smeram_website_visit_thank_you: {
    name: 'smeram_website_visit_thank_you',
    title: 'Template 3 – Website Visit Thank You',
    workflowCode: 'WF03',
    category: 'MARKETING',
    language: 'en',
    status: 'APPROVED',
    body: `Hi {{1}}! 🌿\n\nThank you for visiting Smeram Naturals.\n\nWe hope you enjoyed exploring our products.\n\nLooking for more information about any product? Just reply to this message. Our team will be happy to assist you!\n\nVisit our online store: {{2}}`,
    params: ['Customer Name', 'Storefront URL'],
    defaultParams: ['Customer', 'https://smeram-naturals.in/'],
    buttons: [
      { type: 'URL', text: 'Visit Store 🌿', url: 'https://smeram-naturals.in/' },
      { type: 'QUICK_REPLY', text: 'Ask a Question' }
    ]
  },
  smeram_order_confirmation: {
    name: 'smeram_order_confirmation',
    title: 'Template 4 – Order Confirmation',
    workflowCode: 'WF04',
    category: 'UTILITY',
    language: 'en',
    status: 'APPROVED',
    body: `Hi {{1}}! 🌿\n\nYour Smeram Naturals order #{{2}} for {{3}} has been confirmed!\n\nWe are preparing your traditional natural wellness products with care.\n\nTrack your order anytime: {{4}}`,
    params: ['Customer Name', 'Order ID', 'Product Name', 'Tracking Link'],
    defaultParams: ['Customer', 'SMN-ORD-01', 'Traditional Hair Oil', 'https://smeram-naturals.in/track']
  },
  smeram_hair_oil_lead_nurture: {
    name: 'smeram_hair_oil_lead_nurture',
    title: 'Template 5 – Hair Oil Click-to-WhatsApp Inquiry',
    workflowCode: 'WF05',
    category: 'MARKETING',
    language: 'en',
    status: 'APPROVED',
    body: `Hi {{1}}! 🌿\n\nThank you for reaching out about Smeram Traditional Hair Oil.\n\nOur ancient Sneha Kalka Drava herbal formulation contains 18 medicinal herbs to stop hair fall and trigger natural regrowth.\n\nReady to place an order? Special offer ₹349 with Free Delivery & COD.\n\nOrder directly here: {{2}}`,
    params: ['Customer Name', 'Order Link'],
    defaultParams: ['Customer', 'https://smeram-naturals.in/product/hair-oil'],
    buttons: [
      { type: 'URL', text: 'Order Now (₹349) 🌿', url: 'https://smeram-naturals.in/product/hair-oil' },
      { type: 'QUICK_REPLY', text: 'Ask Ayurvedic Expert' }
    ]
  },
  smeram_product_inquiry: {
    name: 'smeram_product_inquiry',
    title: 'Template 6 – Product Support & Icebreaker',
    workflowCode: 'WF06',
    category: 'UTILITY',
    language: 'en',
    status: 'APPROVED',
    body: `Hi {{1}}! 🌿\n\nThank you for asking about {{2}}.\n\n{{3}}\n\nExplore our entire authentic Ayurvedic range: {{4}}`,
    params: ['Customer Name', 'Product Name', 'Product Information', 'Store URL'],
    defaultParams: ['Customer', 'Smeram Naturals Collection', 'All products 100% authentic and handcrafted.', 'https://smeram-naturals.in/'],
    buttons: [
      { type: 'URL', text: 'Explore Store 🌿', url: 'https://smeram-naturals.in/' }
    ]
  }
};

const SMERAM_ICEBREAKERS = [
  {
    id: 'ib_smn_hair_oil',
    question: 'How do I order Smeram Herbal Hair Oil?',
    product: 'Hair Oil – AI-generated promotional video',
    cta: 'Shop Now',
    destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
    replyMessage: '🌿 Smeram Traditional Hair Oil (₹349) is prepared using the ancient Sneha Kalka Drava herbal method to fight hair fall and promote thick regrowth. Tap below to order now directly from our store: https://smeram-naturals.in/product/hair-oil'
  },
  {
    id: 'ib_smn_virali_thailam',
    question: 'Tell me about Virali Thailam for Ortho Joint Pain',
    product: 'Virali Thailam',
    cta: 'Shop Now',
    destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
    replyMessage: '🩹 Virali Thailam (₹379) contains pure medicinal herbs tailored for knee, joint, and muscular pain relief. Order directly here: https://smeram-naturals.in/product/virali-thailam'
  },
  {
    id: 'ib_smn_ayurgold_facepack',
    question: 'How to use Ayurgold Herbal Face Pack?',
    product: 'Ayurgold Face Pack',
    cta: 'Shop Now',
    destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
    replyMessage: '✨ Ayurgold Face Pack (₹349) restores natural skin radiance and removes blemishes. Mix with rosewater or milk, apply for 15 minutes, and wash with warm water. Explore at: https://smeram-naturals.in/product/ayurgold-facepack'
  },
  {
    id: 'ib_smn_health_mix',
    question: 'What are the ingredients in Health Mix with Nuts?',
    product: 'Health Mix with Nuts',
    cta: 'Shop Now',
    destinationUrl: 'https://smeram-naturals.in/product/health-mix',
    replyMessage: '🌾 Smeram Health Mix (₹378, 450g) is packed with roasted millets, cereals, pulses, almonds, cashews, and walnuts with zero preservatives. Order fresh batches: https://smeram-naturals.in/product/health-mix'
  },
  {
    id: 'ib_smn_order_track',
    question: 'Track my Smeram Naturals order',
    product: 'Customer Support',
    cta: 'Order Now',
    destinationUrl: 'https://smeram-naturals.in/',
    replyMessage: '📦 Please share your 5-digit Order ID (e.g. SMN-88214) or registered phone number, and our team will provide instant courier tracking details!'
  }
];

const SMERAM_WORKFLOWS = {
  WF03: {
    code: 'WF03',
    title: 'WF03 – Website Visit Follow-up',
    trigger: 'Identified and opted-in visitor',
    action: 'Send thank-you message (Template 3)',
    template: 'smeram_website_visit_thank_you',
    targetTag: 'SMN_WEBSITE_VISITOR',
    status: 'ACTIVE'
  },
  WF04: {
    code: 'WF04',
    title: 'WF04 – Order Confirmation Notification',
    trigger: 'Online purchase verified on storefront',
    action: 'Send order confirmation (Template 4)',
    template: 'smeram_order_confirmation',
    targetTag: 'SMN_PURCHASE_VERIFIED',
    status: 'ACTIVE'
  }
};

/**
 * Execute WF03 – Website Visit Workflow
 * Triggers when an identified visitor opts in for WhatsApp communication.
 */
async function executeWF03WebsiteVisit({ customerName, phone, product = 'Hair Oil', storeUrl = 'https://smeram-naturals.in/' }) {
  const tpl = SMERAM_TEMPLATES.smeram_website_visit_thank_you;
  const name = customerName || 'Valued Visitor';
  const url = storeUrl || 'https://smeram-naturals.in/';

  const renderedMessage = tpl.body
    .replace('{{1}}', name)
    .replace('{{2}}', url);

  // Dispatch via ZKWAConnect WhatsApp Developer API
  let dispatchResult = null;
  if (phone) {
    try {
      dispatchResult = await zkwaconnect.sendTemplate({
        destination: phone,
        campaignName: tpl.name,
        userName: name,
        templateParams: [name, url],
        force: false,
      });
    } catch (err) {
      dispatchResult = { error: err.message, simulated: true };
    }
  }

  // Record / update lead with SMN_WEBSITE_VISITOR tag
  const lead = await smeramCrm.addOrUpdateLead({
    customerName: name,
    whatsappNumber: phone,
    productInterestedIn: product,
    interactionStatus: 'Opted-In',
    tags: ['SMN_WEBSITE_VISITOR'],
    lastMessageSent: 'smeram_website_visit_thank_you'
  });

  return {
    success: true,
    workflow: 'WF03',
    workflowTitle: 'WF03 – Website Visit',
    lead,
    template: tpl.name,
    recipientPhone: phone,
    renderedMessage,
    dispatchResult,
    timestamp: new Date().toISOString()
  };
}

/**
 * Execute WF04 – Order Confirmation Workflow
 * Dispatched when an online order is completed for Smeram Naturals products.
 */
async function executeOrderConfirmationNotification({
  customerName,
  phone,
  orderId = 'SMN-ORD-01',
  productName = 'Smeram Traditional Hair Oil (₹349)',
  trackingLink = 'https://smeram-naturals.in/track'
} = {}) {
  const tpl = SMERAM_TEMPLATES.smeram_order_confirmation;
  const name = customerName || 'Valued Customer';

  const renderedMessage = tpl.body
    .replace('{{1}}', name)
    .replace('{{2}}', orderId)
    .replace('{{3}}', productName)
    .replace('{{4}}', trackingLink);

  let dispatchResult = null;
  if (phone) {
    try {
      dispatchResult = await zkwaconnect.sendTemplate({
        destination: phone,
        campaignName: tpl.name,
        userName: name,
        templateParams: [name, orderId, productName, trackingLink],
        force: false,
      });
    } catch (err) {
      dispatchResult = { error: err.message, simulated: true };
    }
  }

  const lead = await smeramCrm.addOrUpdateLead({
    customerName: name,
    whatsappNumber: phone,
    productInterestedIn: productName,
    interactionStatus: 'Customer (Purchased)',
    tags: ['SMN_PURCHASE_VERIFIED'],
    lastMessageSent: 'smeram_order_confirmation'
  });

  return {
    success: true,
    workflow: 'WF04',
    workflowTitle: 'WF04 – Order Confirmation',
    orderId,
    lead,
    template: tpl.name,
    recipientPhone: phone,
    renderedMessage,
    dispatchResult,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  SMERAM_TEMPLATES,
  SMERAM_ICEBREAKERS,
  SMERAM_WORKFLOWS,
  executeWF03WebsiteVisit,
  executeOrderConfirmationNotification
};
