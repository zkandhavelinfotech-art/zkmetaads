/**
 * Smeram Workflows, Templates, Attributes & Tags Sync to ZKWAConnect
 */

const { Client } = require('pg');
const crypto = require('crypto');

function cuid() {
  return 'c' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

async function syncWorkflowsAndTemplates() {
  const connectionString = process.env.ZKWA_DATABASE_URL || 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev';
  const client = new Client({ connectionString });
  await client.connect();

  const orgId = 'cmvo20bjh0003swv9gl8v6ozf'; // Smeram Industries
  const wabaInternalId = 'cmvze3mf00000isv9uz5qpzyl'; // references wabas.id
  const now = new Date();

  console.log('===============================================================');
  console.log('  SYNCHRONIZING SMERAM WORKFLOWS, TEMPLATES, TAGS & ATTRIBUTES');
  console.log('===============================================================');
  console.log('Database:       zkwaconnect_dev');
  console.log('Organization:   Smeram Industries (' + orgId + ')');
  console.log('WABA Record ID: ' + wabaInternalId + ' (WABA ID: 106240309139059)');
  console.log('---------------------------------------------------------------\n');

  // =========================================================================
  // 1. WORKFLOWS SYNCHRONIZATION (7 Smeram D2C Automated Flows)
  // =========================================================================
  console.log('1. Synchronizing Automated D2C Workflows...');
  const workflows = [
    {
      name: 'Smeram Hair Oil Order Now & Direct Checkout',
      triggerType: 'KEYWORD',
      triggerValue: '/hairoil',
      replyText: '🌿 *Smeram Traditional Herbal Hair Oil (200ml)*\nPrepared via the authentic Sneha-Kalka-Drava Siddha method with 18 wild-harvested herbs.\n\n💰 *Price:* ₹349 (MRP: ₹353 - 100% Free Shipping)\n🚚 *Payment:* Cash on Delivery (COD) Available\n\nReply with your *Name & Delivery Address* to confirm order, or tap below to buy instantly.',
      status: 'ACTIVE',
      priority: 10,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'send_message', text: 'Welcome to Smeram Naturals! 🌿 Authentic cold-pressed Ayurvedic formulations.' },
          { type: 'product_card', sku: 'SN-HO-001', price: 349, url: 'https://smeram-naturals.in/product/hair-oil' },
          { type: 'collect_attribute', attribute: 'shipping_address', prompt: 'Please reply with your shipping address & pincode:' },
          { type: 'add_tag', tag: 'hair-oil-lead' }
        ]
      }
    },
    {
      name: 'Smeram Virali Thailam Joint Pain Relief Consultation',
      triggerType: 'KEYWORD',
      triggerValue: '/virali',
      replyText: '🩹 *Virali Thailam Ortho & Joint Pain Oil (100ml)*\nAuthentic medicated oil for fast knee, back, and muscular pain relief.\n\n💰 *Price:* ₹379 (Free Shipping across India)\n\nApply 5ml to affected joint and gently massage for 5 minutes. Reply with *Address* to order via COD.',
      status: 'ACTIVE',
      priority: 20,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'send_message', text: 'Welcome to Smeram Joint Pain Care. Fast-absorbing Siddha herbal oil.' },
          { type: 'product_card', sku: 'SN-JPO-101', price: 379, url: 'https://smeram-naturals.in/product/virali-thailam' },
          { type: 'add_tag', tag: 'virali-lead' }
        ]
      }
    },
    {
      name: 'Smeram Ayurgold Face Pack Glow & Radiance',
      triggerType: 'KEYWORD',
      triggerValue: '/ayurgold',
      replyText: '✨ *Smeram Ayurgold Ayurvedic Face Pack (100g)*\nHandcrafted with pure Red Sandalwood, Kasturi Manjal & Multani Mitti for natural radiance and blemish control.\n\n💰 *Price:* ₹349\n\nReply with *Order* to get free shipping!',
      status: 'ACTIVE',
      priority: 30,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'send_message', text: '100% natural facial glow without parabens or harsh chemicals.' },
          { type: 'product_card', sku: 'SN-FP-101', price: 349, url: 'https://smeram-naturals.in/product/ayurgold-facepack' },
          { type: 'add_tag', tag: 'ayurgold-lead' }
        ]
      }
    },
    {
      name: 'Smeram Health Mix Nutrition & Porridge Guide',
      triggerType: 'KEYWORD',
      triggerValue: '/healthmix',
      replyText: '🌾 *Smeram Health Mix with Nuts (450g)*\nSprouted 24-grain traditional nutrition mix with Almonds, Cashews & Walnuts for healthy family breakfast.\n\n💰 *Price:* ₹250\n\nReply with *Order* to order fresh batches!',
      status: 'ACTIVE',
      priority: 40,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'send_message', text: 'Nutrient-dense ancient millets and dry fruits for whole family.' },
          { type: 'product_card', sku: 'SN-HM-101', price: 250, url: 'https://smeram-naturals.in/product/health-mix' },
          { type: 'add_tag', tag: 'health-mix-lead' }
        ]
      }
    },
    {
      name: 'Smeram Cash on Delivery (COD) Order Verification',
      triggerType: 'KEYWORD',
      triggerValue: '/confirm_cod',
      replyText: '✅ *Cash on Delivery Verification*\nThank you! Your COD order is verified and queued for express dispatch today via Delhivery. You will receive an AWB tracking code shortly.',
      status: 'ACTIVE',
      priority: 5,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'set_attribute', attribute: 'cod_confirmed', value: true },
          { type: 'add_tag', tag: 'cod-verified' }
        ]
      }
    },
    {
      name: 'Smeram Real-time Order & Shipment Tracking',
      triggerType: 'KEYWORD',
      triggerValue: '/track',
      replyText: '🚚 *Order Tracking & Status*\nPlease provide your 4-digit Order Number (e.g. ORD-SM-1001) or registered phone number to view live courier tracking.',
      status: 'ACTIVE',
      priority: 15,
      handoffToHuman: false,
      flow: {
        steps: [
          { type: 'send_message', text: 'Fetching your live shipment dispatch details from Delhivery / BlueDart...' },
          { type: 'track_order' }
        ]
      }
    },
    {
      name: 'Smeram Ayurvedic Doctor & Customer Support',
      triggerType: 'KEYWORD',
      triggerValue: '/support',
      replyText: '🙏 *Smeram Customer Care & Doctor Consultation*\nA team member will assist you within 5 minutes. You may also call us directly at +91 94432 23344.',
      status: 'ACTIVE',
      priority: 50,
      handoffToHuman: true,
      flow: {
        steps: [
          { type: 'handoff_agent', department: 'Ayurvedic Support' },
          { type: 'add_tag', tag: 'support-requested' }
        ]
      }
    }
  ];

  for (const w of workflows) {
    const existing = await client.query(
      'SELECT id FROM workflows WHERE "organizationId" = $1 AND name = $2',
      [orgId, w.name]
    );
    if (existing.rowCount > 0) {
      await client.query(
        'UPDATE workflows SET "triggerType" = $1, "triggerValue" = $2, "replyText" = $3, flow = $4, "handoffToHuman" = $5, status = $6, priority = $7, "updatedAt" = $8 WHERE id = $9',
        [w.triggerType, w.triggerValue, w.replyText, JSON.stringify(w.flow), w.handoffToHuman, w.status, w.priority, now, existing.rows[0].id]
      );
      console.log('   ✓ Updated Workflow: ' + w.name + ' (' + w.triggerValue + ')');
    } else {
      const newId = cuid();
      await client.query(
        'INSERT INTO workflows (id, "organizationId", name, "triggerType", "triggerValue", "replyText", flow, "handoffToHuman", status, priority, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)',
        [newId, orgId, w.name, w.triggerType, w.triggerValue, w.replyText, JSON.stringify(w.flow), w.handoffToHuman, w.status, w.priority, now, now]
      );
      console.log('   ✓ Created Workflow: ' + w.name + ' (' + w.triggerValue + ')');
    }
  }

  // =========================================================================
  // 2. WHATSAPP MESSAGE TEMPLATES (5 Meta-Approved Templates)
  // =========================================================================
  console.log('\n2. Synchronizing WhatsApp Message Templates...');
  const templates = [
    {
      name: 'smeram_order_confirmation',
      language: 'en_US',
      category: 'UTILITY',
      status: 'APPROVED',
      content: 'Hi {{1}}, thank you for ordering from Smeram Naturals! 🙏\n\nYour order *#{{2}}* for *{{3}}* has been received and confirmed via Cash on Delivery.\n\n*Amount:* ₹{{4}}\n*Delivery Address:* {{5}}\n\nWe will notify you with the tracking details once dispatched.',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Order Confirmed - Smeram Naturals' },
        { type: 'BODY', text: 'Hi {{1}}, thank you for ordering from Smeram Naturals! 🙏\n\nYour order *#{{2}}* for *{{3}}* has been received and confirmed via Cash on Delivery.\n\n*Amount:* ₹{{4}}\n*Delivery Address:* {{5}}\n\nWe will notify you with the tracking details once dispatched.' },
        { type: 'FOOTER', text: '100% Authentic Sneha Kalka Drava Formulations' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'QUICK_REPLY', text: 'Track Order', payload: '/track' },
            { type: 'URL', text: 'View Invoice', url: 'https://smeram-naturals.in/orders/{{2}}' }
          ]
        }
      ]
    },
    {
      name: 'smeram_shipping_update',
      language: 'en_US',
      category: 'UTILITY',
      status: 'APPROVED',
      content: 'Hi {{1}}, great news! 📦 Your Smeram Naturals package for order *#{{2}}* is on its way via *{{3}}*.\n\n*AWB Tracking Number:* {{4}}\n*Expected Delivery:* 2-3 business days.\n\nTrack your shipment in real-time below.',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Your Order is Dispatched 🚚' },
        { type: 'BODY', text: 'Hi {{1}}, great news! 📦 Your Smeram Naturals package for order *#{{2}}* is on its way via *{{3}}*.\n\n*AWB Tracking Number:* {{4}}\n*Expected Delivery:* 2-3 business days.\n\nTrack your shipment in real-time below.' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'URL', text: 'Track Live Package', url: 'https://track.smeram-naturals.in/{{4}}' }
          ]
        }
      ]
    },
    {
      name: 'smeram_abandoned_cart_recovery',
      language: 'en_US',
      category: 'MARKETING',
      status: 'APPROVED',
      content: 'Hello {{1}}, we noticed you left *{{2}}* in your cart! 🌿\n\nComplete your order in the next 2 hours to get *Free Express Delivery + Free Ayurvedic Sample*.\n\nTap below to complete your order with 1-click Cash on Delivery.',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Still thinking about healthy hair? 💆‍♀️' },
        { type: 'BODY', text: 'Hello {{1}}, we noticed you left *{{2}}* in your cart! 🌿\n\nComplete your order in the next 2 hours to get *Free Express Delivery + Free Ayurvedic Sample*.\n\nTap below to complete your order with 1-click Cash on Delivery.' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'URL', text: 'Complete Order Now', url: 'https://smeram-naturals.in/cart/{{3}}' }
          ]
        }
      ]
    },
    {
      name: 'smeram_hair_oil_usage_guide',
      language: 'en_US',
      category: 'UTILITY',
      status: 'APPROVED',
      content: 'Hi {{1}}, here is your recommended Smeram Herbal Hair Oil routine for fastest hair regrowth results: 🌿\n\n1. Take 5-10ml of oil and warm it slightly in your palms.\n2. Gently massage into scalp using fingertips for 5 minutes.\n3. Leave overnight or for at least 45 minutes before washing.\n4. Use 3-4 times weekly.\n\nHave questions? Reply /support anytime to chat with our wellness team.',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Daily Wellness Guide 🌿' },
        { type: 'BODY', text: 'Hi {{1}}, here is your recommended Smeram Herbal Hair Oil routine for fastest hair regrowth results: 🌿\n\n1. Take 5-10ml of oil and warm it slightly in your palms.\n2. Gently massage into scalp using fingertips for 5 minutes.\n3. Leave overnight or for at least 45 minutes before washing.\n4. Use 3-4 times weekly.\n\nHave questions? Reply /support anytime to chat with our wellness team.' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'QUICK_REPLY', text: 'Ask Doctor', payload: '/support' }
          ]
        }
      ]
    },
    {
      name: 'smeram_reorder_replenishment',
      language: 'en_US',
      category: 'MARKETING',
      status: 'APPROVED',
      content: 'Hi {{1}}, it has been 4 weeks since your Smeram Hair Oil order! 🌿\n\nAre you running low on your bottle? Reorder today to maintain your hair regrowth cycle and enjoy *10% loyalty discount*.\n\nUse Code: *SMERAM10* at checkout.',
      components: [
        { type: 'HEADER', format: 'TEXT', text: 'Replenish Your Ayurvedic Ritual ✨' },
        { type: 'BODY', text: 'Hi {{1}}, it has been 4 weeks since your Smeram Hair Oil order! 🌿\n\nAre you running low on your bottle? Reorder today to maintain your hair regrowth cycle and enjoy *10% loyalty discount*.\n\nUse Code: *SMERAM10* at checkout.' },
        {
          type: 'BUTTONS',
          buttons: [
            { type: 'URL', text: 'Reorder with 10% Off', url: 'https://smeram-naturals.in/reorder?code=SMERAM10' }
          ]
        }
      ]
    }
  ];

  for (const t of templates) {
    const existing = await client.query(
      'SELECT id FROM templates WHERE "organizationId" = $1 AND name = $2 AND language = $3',
      [orgId, t.name, t.language]
    );
    if (existing.rowCount > 0) {
      await client.query(
        'UPDATE templates SET category = $1, status = $2, content = $3, components = $4, "updatedAt" = $5 WHERE id = $6',
        [t.category, t.status, t.content, JSON.stringify(t.components), now, existing.rows[0].id]
      );
      console.log('   ✓ Updated Template: ' + t.name + ' (' + t.category + ' - ' + t.status + ')');
    } else {
      const newId = cuid();
      await client.query(
        'INSERT INTO templates (id, "organizationId", "wabaId", name, language, category, status, content, components, "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)',
        [newId, orgId, wabaInternalId, t.name, t.language, t.category, t.status, t.content, JSON.stringify(t.components), now, now]
      );
      console.log('   ✓ Created Template: ' + t.name + ' (' + t.category + ' - ' + t.status + ')');
    }
  }

  // =========================================================================
  // 3. ATTRIBUTES & TAGS METADATA CATALOG (Registry in platform_settings)
  // =========================================================================
  console.log('\n3. Synchronizing Attributes Schema & Tags Catalog...');
  const attributesCatalog = [
    { key: 'preferred_product', label: 'Preferred Product', type: 'string', description: 'Hero SKU preferred by lead (Hair Oil, Virali Thailam, Ayurgold, Health Mix)' },
    { key: 'inquiry_topic', label: 'Inquiry Topic', type: 'string', description: 'Primary hair or health concern (Hair Fall, Joint Pain, Radiance, Family Nutrition)' },
    { key: 'location', label: 'Location / City', type: 'string', description: 'Shipping city and state derived from WhatsApp conversation' },
    { key: 'total_orders', label: 'Total Orders', type: 'number', description: 'Lifetime count of successful D2C orders' },
    { key: 'lifetime_value_inr', label: 'Lifetime Value (INR)', type: 'number', description: 'Total cumulative revenue generated in INR' },
    { key: 'cart_item', label: 'Cart Item', type: 'string', description: 'Item added to high-intent checkout cart' },
    { key: 'cart_value', label: 'Cart Value (INR)', type: 'number', description: 'Value of currently pending checkout cart' },
    { key: 'cod_confirmed', label: 'COD Confirmed', type: 'boolean', description: 'Whether Cash on Delivery was verified via WhatsApp reply' },
    { key: 'campaign_id', label: 'Ad Campaign ID', type: 'string', description: 'Attributed Meta Ads Campaign ID' },
    { key: 'campaign_name', label: 'Ad Campaign Name', type: 'string', description: 'Attributed Meta Ads Campaign Name' },
    { key: 'lead_stage', label: 'Lead Stage', type: 'string', description: 'CRM funnel stage (New Lead, Cart Abandoned, Verified COD, Repeat Customer)' }
  ];

  const tagsCatalog = [
    { tag: 'smeram-d2c', label: 'Smeram D2C Lead', color: '#10B981', category: 'General' },
    { tag: 'hair-oil-lead', label: 'Hair Oil Inquiry', color: '#059669', category: 'Product' },
    { tag: 'hair-oil-buyer', label: 'Hair Oil Buyer', color: '#047857', category: 'Customer' },
    { tag: 'virali-buyer', label: 'Virali Thailam Buyer', color: '#3B82F6', category: 'Customer' },
    { tag: 'ayurgold-lead', label: 'Ayurgold Glow Lead', color: '#F59E0B', category: 'Product' },
    { tag: 'health-mix-lead', label: 'Health Mix Lead', color: '#8B5CF6', category: 'Product' },
    { tag: 'repeat-shopper', label: 'Repeat Customer', color: '#EC4899', category: 'Segment' },
    { tag: 'cod-verified', label: 'COD Verified', color: '#14B8A6', category: 'Status' },
    { tag: 'high-intent-cart', label: 'Cart Abandoned', color: '#EF4444', category: 'Funnel' },
    { tag: 'meta-ctwa-ad', label: 'Meta CTWA Ad Traffic', color: '#6366F1', category: 'Source' }
  ];

  // Upsert to platform_settings for organization and global keys
  const settingKeys = [
    { key: 'smeram_custom_attributes', val: attributesCatalog },
    { key: `custom_attributes_${orgId}`, val: attributesCatalog },
    { key: 'smeram_tags_catalog', val: tagsCatalog },
    { key: `tags_catalog_${orgId}`, val: tagsCatalog }
  ];

  for (const s of settingKeys) {
    await client.query(
      `INSERT INTO platform_settings (key, value, "updatedAt")
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = EXCLUDED."updatedAt"`,
      [s.key, JSON.stringify(s.val), now]
    );
    console.log('   ✓ Synced Platform Setting: ' + s.key);
  }

  // =========================================================================
  // 4. VERIFY RESULTS
  // =========================================================================
  console.log('\n---------------------------------------------------------------');
  console.log('VERIFICATION SUMMARY IN ZKWACONNECT DATABASE:');
  const wfCount = await client.query('SELECT count(*) FROM workflows WHERE "organizationId" = $1', [orgId]);
  const tplCount = await client.query('SELECT count(*) FROM templates WHERE "organizationId" = $1', [orgId]);
  const contactCount = await client.query('SELECT count(*) FROM contacts WHERE "organizationId" = $1', [orgId]);

  console.log('✓ Total Workflows in ZKWAConnect: ' + wfCount.rows[0].count);
  console.log('✓ Total Templates in ZKWAConnect: ' + tplCount.rows[0].count);
  console.log('✓ Total Contacts with Tags/Attributes: ' + contactCount.rows[0].count);
  console.log('✓ Custom Attributes Registered: ' + attributesCatalog.length);
  console.log('✓ Tags in Catalog: ' + tagsCatalog.length);
  console.log('===============================================================\n');

  await client.end();
  return {
    success: true,
    workflowsCount: wfCount.rows[0].count,
    templatesCount: tplCount.rows[0].count,
    contactsCount: contactCount.rows[0].count,
    attributesCount: attributesCatalog.length,
    tagsCount: tagsCatalog.length
  };
}

module.exports = { syncWorkflowsAndTemplates };

if (require.main === module) {
  syncWorkflowsAndTemplates().catch(console.error);
}
