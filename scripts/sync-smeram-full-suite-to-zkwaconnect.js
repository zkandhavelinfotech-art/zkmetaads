/**
 * Smeram Full-Suite Synchronization to ZKWAConnect
 * 
 * Synchronizes:
 *  1. E-Commerce Product Catalog (5 Smeram Ayurvedic SKUs)
 *  2. CRM Contacts & Leads (with D2C tags & UTM source attribution)
 *  3. WABA Icebreakers & Quick Replies (Chat starters & Shortcuts)
 *  4. Retargeting Audience Segments (Dynamic audience filters)
 *  5. D2C Orders (Sample order lifecycle & COD confirmation)
 *  6. Storefront & WABA Profile Metadata
 */

const { Client } = require('pg');
const crypto = require('crypto');

function cuid() {
  return 'c' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

async function syncFullSuite() {
  const connectionString = process.env.ZKWA_DATABASE_URL || 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev';
  const client = new Client({ connectionString });
  await client.connect();

  console.log('===============================================================');
  console.log('  SMERAM NATURALS FULL-SUITE SYNC TO ZKWACONNECT');
  console.log('===============================================================');
  console.log('Database:       zkwaconnect_dev');
  console.log('Organization:   Smeram Industries (cmvo20bjh0003swv9gl8v6ozf)');
  console.log('WABA ID:        106240309139059');
  console.log('Phone Number:   1169391638991834');
  console.log('---------------------------------------------------------------\n');

  const smeramOrgId = 'cmvo20bjh0003swv9gl8v6ozf';
  const now = new Date();

  // =========================================================================
  // 1. E-COMMERCE PRODUCT CATALOG SYNC
  // =========================================================================
  console.log('1. Synchronizing E-Commerce Products & Catalog...');
  const smeramProducts = [
    {
      id: 'prod_sm_001',
      retailer_id: 'SN-HO-001',
      name: 'Smeram Traditional Herbal Hair Oil (200ml)',
      description: 'Authentic 18-herb Ayurvedic hair oil formulated via traditional Sneha Kalka Drava method in pure cold-pressed coconut oil. Stops hair fall and stimulates natural regrowth.',
      price: '349.00',
      currency: 'INR',
      image_url: 'https://smeram-naturals.in/img/hair-oil-200ml.png',
      url: 'https://smeram-naturals.in/product/hair-oil',
      availability: 'in stock',
      category: 'Hair Care',
      in_stock: true
    },
    {
      id: 'prod_sm_002',
      retailer_id: 'SN-HO-002',
      name: 'Smeram Traditional Herbal Hair Oil (100ml)',
      description: 'Travel size authentic Sneha Kalka Drava Ayurvedic hair oil for healthy, lustrous and nourished hair roots.',
      price: '199.00',
      currency: 'INR',
      image_url: 'https://smeram-naturals.in/img/hair-oil-100ml.png',
      url: 'https://smeram-naturals.in/product/hair-oil',
      availability: 'in stock',
      category: 'Hair Care',
      in_stock: true
    },
    {
      id: 'prod_sm_003',
      retailer_id: 'SN-JPO-101',
      name: 'Smeram Virali Thailam – Ortho & Knee Joint Pain Relief (100ml)',
      description: 'Traditional Siddha & Ayurvedic medicated oil for fast knee, back, neck and shoulder joint pain relief with deep tissue penetration.',
      price: '379.00',
      currency: 'INR',
      image_url: 'https://smeram-naturals.in/img/virali-thailam.png',
      url: 'https://smeram-naturals.in/product/virali-thailam',
      availability: 'in stock',
      category: 'Pain Relief & Ortho',
      in_stock: true
    },
    {
      id: 'prod_sm_004',
      retailer_id: 'SN-FP-101',
      name: 'Smeram Ayurgold Face Pack – Red Sanders & Wild Turmeric (100g)',
      description: 'Natural radiance & Ayurvedic glow face pack infused with pure Red Sandalwood, Kasturi Manjal, and Multani Mitti for clear, blemish-free skin.',
      price: '349.00',
      currency: 'INR',
      image_url: 'https://smeram-naturals.in/img/ayurgold-facepack.png',
      url: 'https://smeram-naturals.in/product/ayurgold-facepack',
      availability: 'in stock',
      category: 'Ayurvedic Skincare',
      in_stock: true
    },
    {
      id: 'prod_sm_005',
      retailer_id: 'SN-HM-101',
      name: 'Smeram Health Mix with Nuts (450g) – Sprouted Ancient Millets',
      description: 'Nutrient-dense traditional porridge mix formulated with 24 sprouted grains, pulses, and premium dry fruits (Almonds, Cashews, Walnuts) for family nutrition.',
      price: '250.00',
      currency: 'INR',
      image_url: 'https://smeram-naturals.in/img/health-mix.png',
      url: 'https://smeram-naturals.in/product/health-mix',
      availability: 'in stock',
      category: 'Nutrition & Health Foods',
      in_stock: true
    }
  ];

  const prodJson = JSON.stringify(smeramProducts);
  await client.query(`
    INSERT INTO platform_settings (key, value, "updatedAt")
    VALUES ($1, $2, $3)
    ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value, "updatedAt" = EXCLUDED."updatedAt"
  `, ['smeram_commerce_catalog', prodJson, now]);

  await client.query(`
    INSERT INTO platform_settings (key, value, "updatedAt")
    VALUES ($1, $2, $3)
    ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value, "updatedAt" = EXCLUDED."updatedAt"
  `, [`commerce_catalog_${smeramOrgId}`, prodJson, now]);
  console.log(`   ✓ Synced 5 SKUs into ZKWAConnect Commerce Catalog (smeram_commerce_catalog)`);

  // =========================================================================
  // 2. CRM CONTACTS & LEADS SYNC
  // =========================================================================
  console.log('\n2. Synchronizing CRM Contacts & Smeram Leads...');
  const smeramContacts = [
    {
      phone: '+919876543210',
      name: 'Ananya Krishnan',
      email: 'ananya.k@gmail.com',
      source: 'META_ADS',
      tags: ['smeram-d2c', 'hair-oil-lead', 'meta-ctwa-ad', 'tamilnadu'],
      metadata: {
        campaignId: 'smeram_camp_01',
        campaignName: 'Smeram Hair Oil - AI Video Ad',
        adId: 'ad_sm_01_hero',
        productKey: 'HAIR_OIL_AI_VIDEO',
        inquiryTopic: 'Hair Fall & Regrowth',
        location: 'Chennai, Tamil Nadu'
      }
    },
    {
      phone: '+919840112233',
      name: 'Rajesh Subramanian',
      email: 'rajesh.sub@yahoo.co.in',
      source: 'META_ADS',
      tags: ['smeram-d2c', 'virali-buyer', 'ortho-pain-lead'],
      metadata: {
        campaignId: 'smeram_camp_03',
        campaignName: 'Smeram Virali Thailam – Ortho & Knee Joint Pain Relief (100ml)',
        productKey: 'VIRALI_THAILAM',
        inquiryTopic: 'Knee Joint Pain Relief',
        location: 'Coimbatore, Tamil Nadu'
      }
    },
    {
      phone: '+919443223344',
      name: 'Deepa Natarajan',
      email: 'deepa.n@outlook.com',
      source: 'WEBSITE_VISIT',
      tags: ['smeram-d2c', 'high-intent-cart', 'ayurgold-lead'],
      metadata: {
        campaignId: 'smeram_camp_04',
        productKey: 'AYURGOLD_FACE_PACK',
        cartItem: 'Ayurgold Face Pack (100g)',
        cartValue: 349,
        location: 'Bangalore, Karnataka'
      }
    },
    {
      phone: '+919789055667',
      name: 'Kavitha Ramesh',
      email: 'kavitha.ramesh@gmail.com',
      source: 'WHATSAPP_INQUIRY',
      tags: ['smeram-d2c', 'health-mix-lead', 'family-nutrition'],
      metadata: {
        campaignId: 'smeram_camp_05',
        productKey: 'HEALTH_MIX_NUTS',
        inquiryTopic: 'Sprouted Millets for Kids',
        location: 'Madurai, Tamil Nadu'
      }
    },
    {
      phone: '+919940334455',
      name: 'Venkatesh Murthy',
      email: 'venkat.murthy@gmail.com',
      source: 'META_ADS',
      tags: ['smeram-d2c', 'hair-oil-buyer', 'repeat-shopper', 'cod-verified'],
      metadata: {
        campaignId: 'smeram_camp_01',
        totalOrders: 2,
        lifetimeValueINR: 698,
        favoriteProduct: 'Hair Oil 200ml'
      }
    }
  ];

  let contactsUpserted = 0;
  for (const c of smeramContacts) {
    const existing = await client.query(
      'SELECT id FROM contacts WHERE "organizationId" = $1 AND phone = $2',
      [smeramOrgId, c.phone]
    );

    const tagsJson = JSON.stringify(c.tags);
    const metaJson = JSON.stringify(c.metadata);

    if (existing.rows.length > 0) {
      await client.query(`
        UPDATE contacts 
        SET name = $1, email = $2, source = $3, tags = $4, metadata = $5, "updatedAt" = $6 
        WHERE id = $7
      `, [c.name, c.email, c.source, tagsJson, metaJson, now, existing.rows[0].id]);
    } else {
      const contactId = cuid();
      await client.query(`
        INSERT INTO contacts (id, "organizationId", phone, name, email, source, tags, metadata, "optedIn", "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9, $9)
      `, [contactId, smeramOrgId, c.phone, c.name, c.email, c.source, tagsJson, metaJson, now]);
    }
    contactsUpserted++;
  }
  console.log(`   ✓ Upserted ${contactsUpserted} Smeram contacts/leads with tags & metadata into ZKWAConnect CRM`);

  // =========================================================================
  // 3. WABA QUICK REPLIES & ICEBREAKERS SYNC
  // =========================================================================
  console.log('\n3. Synchronizing Quick Replies & Ad Icebreaker Shortcuts...');
  const quickReplies = [
    {
      shortcut: 'hairoil',
      content: '🌿 Smeram Traditional Herbal Hair Oil (200ml) is made via authentic Sneha Kalka Drava method with 18 rare Ayurvedic herbs. Price: ₹349 with Free Delivery & COD. Order here: https://smeram-naturals.in/product/hair-oil'
    },
    {
      shortcut: 'virali',
      content: '🌿 Smeram Virali Thailam (100ml) provides fast, natural relief for knee, joint and muscle pain. Traditional medicated formula for ₹379. Order here: https://smeram-naturals.in/product/virali-thailam'
    },
    {
      shortcut: 'ayurgold',
      content: '✨ Ayurgold Face Pack is made with Wild Turmeric & Red Sandalwood for radiant, blemish-free skin. Special price ₹349. Shop now: https://smeram-naturals.in/product/ayurgold-facepack'
    },
    {
      shortcut: 'healthmix',
      content: '🥣 Smeram Health Mix with Nuts (450g) contains 24 sprouted ancient millets and almonds/cashews/walnuts for complete family nutrition. Price ₹250. Order: https://smeram-naturals.in/product/health-mix'
    },
    {
      shortcut: 'track',
      content: '📦 Track your Smeram Naturals order anytime! Simply send us your Order ID or track live at: https://smeram-naturals.in/track'
    },
    {
      shortcut: 'support',
      content: '🙏 Namaste! Welcome to Smeram Naturals Ayurvedic Wellness. How can our herbal wellness expert assist you today?'
    }
  ];

  let qrCount = 0;
  for (const qr of quickReplies) {
    await client.query(`
      INSERT INTO quick_replies (id, "organizationId", shortcut, content, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $5)
      ON CONFLICT ("organizationId", shortcut) DO UPDATE
      SET content = EXCLUDED.content, "updatedAt" = EXCLUDED."updatedAt"
    `, [cuid(), smeramOrgId, qr.shortcut, qr.content, now]);
    qrCount++;
  }
  console.log(`   ✓ Synced ${qrCount} Quick Reply shortcuts into ZKWAConnect (/hairoil, /virali, /ayurgold, /healthmix, /track, /support)`);

  // =========================================================================
  // 4. RETARGETING AUDIENCE SEGMENTS SYNC
  // =========================================================================
  console.log('\n4. Synchronizing Dynamic Audience Segments...');
  const segments = [
    {
      name: 'Hair Oil Video & CTWA Leads',
      filters: {
        condition: 'AND',
        rules: [
          { field: 'tags', operator: 'contains', value: 'hair-oil-lead' }
        ]
      }
    },
    {
      name: 'High-Intent Cart Abandoners (30-Day Recovery)',
      filters: {
        condition: 'AND',
        rules: [
          { field: 'tags', operator: 'contains', value: 'high-intent-cart' }
        ]
      }
    },
    {
      name: 'Verified Smeram Buyers (Repeat Replenishment)',
      filters: {
        condition: 'OR',
        rules: [
          { field: 'tags', operator: 'contains', value: 'hair-oil-buyer' },
          { field: 'tags', operator: 'contains', value: 'virali-buyer' }
        ]
      }
    },
    {
      name: 'All Smeram Naturals D2C Contacts',
      filters: {
        condition: 'AND',
        rules: [
          { field: 'tags', operator: 'contains', value: 'smeram-d2c' }
        ]
      }
    }
  ];

  let segCount = 0;
  for (const seg of segments) {
    const filtersJson = JSON.stringify(seg.filters);
    await client.query(`
      INSERT INTO segments (id, "organizationId", name, filters, "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, $5, $5)
      ON CONFLICT ("organizationId", name) DO UPDATE
      SET filters = EXCLUDED.filters, "updatedAt" = EXCLUDED."updatedAt"
    `, [cuid(), smeramOrgId, seg.name, filtersJson, now]);
    segCount++;
  }
  console.log(`   ✓ Created ${segCount} retargeting segments in ZKWAConnect for broadcast automation`);

  // =========================================================================
  // 5. SAMPLE D2C ORDERS SYNC
  // =========================================================================
  console.log('\n5. Synchronizing D2C Orders & Purchase Telemetry...');
  const sampleOrders = [
    {
      externalId: 'ORD-SM-1001',
      orderNumber: '#1001',
      source: 'WHATSAPP',
      status: 'CONFIRMED',
      paymentMethod: 'COD',
      codStatus: 'CONFIRMED',
      currency: 'INR',
      total: 349.00,
      customerName: 'Ananya Krishnan',
      customerPhone: '+919876543210',
      customerEmail: 'ananya.k@gmail.com',
      trackingNumber: 'TRK-IND-99124',
      trackingUrl: 'https://smeram-naturals.in/track/ORD-SM-1001',
      items: [
        { sku: 'SN-HO-001', name: 'Smeram Traditional Herbal Hair Oil (200ml)', quantity: 1, price: 349.00 }
      ]
    },
    {
      externalId: 'ORD-SM-1002',
      orderNumber: '#1002',
      source: 'WEBSITE',
      status: 'PAID',
      paymentMethod: 'PREPAID_UPI',
      codStatus: null,
      currency: 'INR',
      total: 379.00,
      customerName: 'Rajesh Subramanian',
      customerPhone: '+919840112233',
      customerEmail: 'rajesh.sub@yahoo.co.in',
      trackingNumber: 'TRK-IND-99125',
      trackingUrl: 'https://smeram-naturals.in/track/ORD-SM-1002',
      items: [
        { sku: 'SN-JPO-101', name: 'Smeram Virali Thailam – Ortho Joint Relief (100ml)', quantity: 1, price: 379.00 }
      ]
    }
  ];

  let orderCount = 0;
  for (const ord of sampleOrders) {
    const existing = await client.query(
      'SELECT id FROM orders WHERE "organizationId" = $1 AND "externalId" = $2',
      [smeramOrgId, ord.externalId]
    );

    const itemsJson = JSON.stringify(ord.items);

    if (existing.rows.length === 0) {
      await client.query(`
        INSERT INTO orders (
          id, "organizationId", source, "externalId", "orderNumber", status, "paymentMethod",
          "codStatus", currency, total, items, "customerName", "customerPhone", "customerEmail",
          "trackingNumber", "trackingUrl", "createdAt", "updatedAt"
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $17
        )
      `, [
        cuid(), smeramOrgId, ord.source, ord.externalId, ord.orderNumber, ord.status,
        ord.paymentMethod, ord.codStatus, ord.currency, ord.total, itemsJson,
        ord.customerName, ord.customerPhone, ord.customerEmail, ord.trackingNumber, ord.trackingUrl, now
      ]);
      orderCount++;
    }
  }
  console.log(`   ✓ Synced ${orderCount} D2C orders with COD status & tracking links into ZKWAConnect Orders`);

  // =========================================================================
  // 6. STOREFRONT & WABA PROFILE METADATA
  // =========================================================================
  console.log('\n6. Synchronizing Storefront Profile & WABA Branding...');
  const smeramProfile = {
    brandName: 'Smeram Naturals',
    companyName: 'Smeram Industries',
    tagline: '100% Traditional Ayurvedic Formulation - Sneha Kalka Drava Method',
    category: 'Health & Beauty / Ayurvedic Wellness',
    websiteUrl: 'https://smeram-naturals.in',
    supportPhone: '+918072979848',
    supportEmail: 'care@smeram-naturals.in',
    metaPixelId: '1439741722551615',
    metaDatasetName: 'Dataset-HairOil-AIVideo-AD',
    adAccountId: 'act_1188979787029754',
    wabaId: '106240309139059',
    phoneNumberId: '1169391638991834',
    businessHours: 'Mon - Sat: 9:00 AM - 7:00 PM IST',
    address: 'Smeram Industries, Chennai, Tamil Nadu, India'
  };

  await client.query(`
    INSERT INTO platform_settings (key, value, "updatedAt")
    VALUES ($1, $2, $3)
    ON CONFLICT (key) DO UPDATE
    SET value = EXCLUDED.value, "updatedAt" = EXCLUDED."updatedAt"
  `, ['smeram_storefront_profile', JSON.stringify(smeramProfile), now]);
  console.log('   ✓ Saved Smeram Naturals verified storefront profile & WABA metadata');

  await client.end();
  console.log('\n===============================================================');
  console.log('✅ ALL SMERAM COMPONENTS SYNCHRONIZED TO ZKWACONNECT SUCCESSFULLY!');
  console.log('===============================================================');
}

if (require.main === module) {
  syncFullSuite().catch(err => {
    console.error('Full-suite sync failed:', err);
    process.exit(1);
  });
}

module.exports = { syncFullSuite };
