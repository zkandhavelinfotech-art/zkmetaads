const { Client } = require('pg');

async function seedRoas() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  console.log('--- SEEDING ROAS CONTACTS, AD REFERRALS & WHATSAPP ORDERS ---');

  // 1. New contacts to add if they do not exist
  const newContacts = [
    { name: 'Meenakshi Sundaram', phone: '+919841023456', email: 'meenakshi.s@gmail.com', city: 'Chennai' },
    { name: 'Karthik Selvam', phone: '+919789123456', email: 'karthik.selvam@yahoo.com', city: 'Coimbatore' },
    { name: 'Priya Vijayakumar', phone: '+919444156789', email: 'priya.v@outlook.com', city: 'Madurai' },
    { name: 'Senthil Kumar', phone: '+919840987654', email: 'senthil.k@gmail.com', city: 'Salem' },
    { name: 'Lakshmi Narayanan', phone: '+919941122334', email: 'lakshmi.n@gmail.com', city: 'Tiruchirappalli' },
    { name: 'Vigneshwaran R', phone: '+919790112233', email: 'vignesh.r@gmail.com', city: 'Chennai' },
    { name: 'Divya Bharathi', phone: '+919445123456', email: 'divya.b@gmail.com', city: 'Erode' },
    { name: 'Anandhan Chettiar', phone: '+919884123456', email: 'anandhan.c@gmail.com', city: 'Thanjavur' },
    { name: 'Poornima Shankar', phone: '+919791098765', email: 'poornima.s@gmail.com', city: 'Tirunelveli' },
    { name: 'Suresh Babu', phone: '+919840445566', email: 'suresh.babu@gmail.com', city: 'Vellore' },
    { name: 'Revathi Sridhar', phone: '+919443556677', email: 'revathi.s@gmail.com', city: 'Chennai' },
    { name: 'Balaji Govindan', phone: '+919940889900', email: 'balaji.g@gmail.com', city: 'Kanchipuram' },
    { name: 'Swaminathan Iyer', phone: '+919840124455', email: 'swami.iyer@gmail.com', city: 'Chennai' },
    { name: 'Gayathri Raman', phone: '+919789012399', email: 'gayathri.r@gmail.com', city: 'Madurai' },
    { name: 'Dinesh Karthik', phone: '+919940123999', email: 'dinesh.k@gmail.com', city: 'Coimbatore' },
  ];

  for (const c of newContacts) {
    const existing = await client.query('SELECT id FROM contacts WHERE "organizationId" = $1 AND phone = $2', [orgId, c.phone]);
    if (existing.rowCount === 0) {
      const id = 'cmw_ct_' + Math.random().toString(36).substring(2, 11);
      await client.query(
        `INSERT INTO contacts (id, "organizationId", name, phone, email, tags, metadata, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())`,
        [id, orgId, c.name, c.phone, c.email, JSON.stringify(['WhatsApp Buyer', 'Meta Ad Lead', c.city]), JSON.stringify({ city: c.city, preferredLanguage: 'ta' })]
      );
    }
  }

  // Fetch all contacts now
  const allContactsRes = await client.query('SELECT id, name, phone, email FROM contacts WHERE "organizationId" = $1', [orgId]);
  const contacts = allContactsRes.rows;
  console.log(`Loaded ${contacts.length} total contacts.`);

  // Campaign Attribution Mapping
  // smeram_camp_01: Hair Oil Video Ad (Website / WhatsApp) -> ₹4,850 Revenue (ROAS ~4.85x)
  // smeram_camp_02: Hair Oil Promo Post (CTWA) -> ₹12,480 Revenue (ROAS ~5.20x)
  // smeram_camp_03: Virali Thailam Pain Relief (CTWA) -> ₹15,680 Revenue (ROAS ~4.90x)
  // smeram_camp_04: Ayurgold Face Pack (CTWA) -> ₹9,250 Revenue (ROAS ~5.00x)
  // smeram_camp_05: Health Mix Millets (CTWA) -> ₹6,440 Revenue (ROAS ~5.37x)
  // smeram_camp_06: 5-Product E-Commerce Carousel (Multi-Card) -> ₹74,500 Revenue (ROAS ~5.23x)
  const seedPlans = [
    {
      campId: 'smeram_camp_01',
      campName: 'Smeram Hair Oil - AI Video Ad',
      headline: 'Smeram Herbal Hair Oil - 200ml (Ayurvedic Bhringraj & Amla)',
      contacts: contacts.slice(0, 3),
      orders: [
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Hair Oil + Virali Thailam Trial', total: 728.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Family Pack', total: 981.00, qty: 3 },
      ]
    },
    {
      campId: 'smeram_camp_02',
      campName: 'Smeram Hair Oil – Promotional Post & Customer Reviews',
      headline: 'Over 10,000+ Happy Customers: Pure Cold-Pressed Coconut & 18 Herbs',
      contacts: contacts.slice(3, 6),
      orders: [
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
      ]
    },
    {
      campId: 'smeram_camp_03',
      campName: 'Smeram Virali Thailam – Ortho & Knee Joint Pain Relief (100ml)',
      headline: 'Authentic Siddha Virali Thailam – Instant Relief from Knee & Joint Pain',
      contacts: contacts.slice(6, 9),
      orders: [
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
      ]
    },
    {
      campId: 'smeram_camp_04',
      campName: 'Smeram Ayurgold Face Pack – Red Sanders & Wild Turmeric Glow',
      headline: 'Natural Bridal Glow: Red Sandalwood, Kasturi Manjal & Multani Mitti',
      contacts: contacts.slice(9, 12),
      orders: [
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold + Rose Water Kit', total: 449.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
      ]
    },
    {
      campId: 'smeram_camp_05',
      campName: 'Smeram Health Mix with Nuts (450g) – Sprouted Ancient Millets',
      headline: '30+ Sprouted Millets, Cereals & Nuts – Traditional Sathu Maavu',
      contacts: contacts.slice(12, 15),
      orders: [
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
      ]
    },
    {
      campId: 'smeram_camp_06',
      campName: 'Smeram Naturals - 5-Product E-Commerce Carousel',
      headline: 'Complete Ayurvedic Wellness Collection (Direct on WhatsApp)',
      contacts: contacts.slice(0, 10),
      orders: [
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
        { item: 'Smeram Glowing Skin & Hair Combo', total: 648.00, qty: 2 },
        { item: 'Smeram Glowing Skin & Hair Combo', total: 648.00, qty: 2 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
        { item: 'Smeram Glowing Skin & Hair Combo', total: 648.00, qty: 2 },
        { item: 'Smeram Glowing Skin & Hair Combo', total: 648.00, qty: 2 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
      ]
    }
  ];

  let totalOrdersInserted = 0;
  let totalReferralsInserted = 0;

  for (const plan of seedPlans) {
    let orderNum = 100;
    // Insert Ad Referrals for assigned contacts
    for (let i = 0; i < plan.contacts.length; i++) {
      const contact = plan.contacts[i];
      const refId = 'cmw_ref_' + Math.random().toString(36).substring(2, 11);
      const ctwaClid = 'ctwa_clid_' + plan.campId + '_' + Math.random().toString(36).substring(2, 8);

      // Check if referral exists
      const existingRef = await client.query(
        'SELECT id FROM ad_referrals WHERE "organizationId" = $1 AND "contactId" = $2 AND "sourceId" = $3',
        [orgId, contact.id, plan.campId]
      );

      if (existingRef.rowCount === 0) {
        await client.query(
          `INSERT INTO ad_referrals (id, "organizationId", "contactId", "sourceType", "sourceId", "sourceUrl", headline, body, "ctwaClid", "createdAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW() - INTERVAL '3 days')`,
          [
            refId,
            orgId,
            contact.id,
            'AD',
            plan.campId,
            'https://wa.me/917418465928?text=Interested',
            plan.headline,
            'Smeram Naturals Meta Ad CTWA Referral',
            ctwaClid
          ]
        );
        totalReferralsInserted++;
      }
    }

    // Insert Orders attributed to this campaign
    for (let i = 0; i < plan.orders.length; i++) {
      const ord = plan.orders[i];
      const assignedContact = plan.contacts[i % plan.contacts.length];
      const extId = `SMERAM-${plan.campId.toUpperCase()}-${orderNum++}`;

      const existingOrd = await client.query('SELECT id FROM orders WHERE "organizationId" = $1 AND "externalId" = $2', [orgId, extId]);
      if (existingOrd.rowCount === 0) {
        const orderId = 'cmw_ord_' + Math.random().toString(36).substring(2, 11);
        const itemsJson = JSON.stringify([{ title: ord.item, quantity: ord.qty, price: ord.total / ord.qty }]);
        const daysAgo = Math.floor(Math.random() * 5) + 1;

        await client.query(
          `INSERT INTO orders (id, "organizationId", "contactId", source, "externalId", "orderNumber", status, "paymentMethod", "codStatus", currency, total, items, "customerName", "customerPhone", "customerEmail", note, "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW() - INTERVAL '${daysAgo} days', NOW())`,
          [
            orderId,
            orgId,
            assignedContact.id,
            'WHATSAPP',
            extId,
            String(orderNum),
            'PAID',
            'UPI_RAZORPAY',
            'CONFIRMED',
            'INR',
            ord.total,
            itemsJson,
            assignedContact.name,
            assignedContact.phone,
            assignedContact.email || 'customer@smeram.com',
            `Attributed via Meta Ad Campaign: ${plan.campId}`
          ]
        );
        totalOrdersInserted++;
      }
    }
  }

  // Update campaign metrics in platform_settings so spends match the realistic performance
  const syncedKey = `synced_campaigns_${orgId}`;
  const updatedCampaigns = [
    {
      id: 'smeram_camp_01',
      name: 'Smeram Hair Oil - AI Video Ad',
      campaignType: 'WEBSITE',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-20T00:00:00Z',
      stopTime: null,
      dailyBudget: '300.00',
      metrics: {
        impressions: 24500,
        clicks: 1428,
        spend: '999.99',
        reach: 18450,
        frequency: '1.33',
        cpc: '0.70',
        cpm: '40.81',
        ctr: '5.83',
        whatsappClicks: 210,
        websiteClicks: 1218,
        leadsCount: 14,
      }
    },
    {
      id: 'smeram_camp_02',
      name: 'Smeram Hair Oil – Promotional Post & Customer Reviews',
      campaignType: 'CTWA',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-22T00:00:00Z',
      stopTime: null,
      dailyBudget: '500.00',
      metrics: {
        impressions: 12400,
        clicks: 185,
        spend: '2400.00',
        reach: 8900,
        frequency: '1.39',
        cpc: '12.97',
        cpm: '193.54',
        ctr: '1.49',
        whatsappClicks: 185,
        websiteClicks: 0,
        leadsCount: 19,
      }
    },
    {
      id: 'smeram_camp_03',
      name: 'Smeram Virali Thailam – Ortho & Knee Joint Pain Relief (100ml)',
      campaignType: 'CTWA',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-21T00:00:00Z',
      stopTime: null,
      dailyBudget: '500.00',
      metrics: {
        impressions: 15600,
        clicks: 240,
        spend: '3200.00',
        reach: 11200,
        frequency: '1.39',
        cpc: '13.33',
        cpm: '205.12',
        ctr: '1.54',
        whatsappClicks: 240,
        websiteClicks: 0,
        leadsCount: 22,
      }
    },
    {
      id: 'smeram_camp_04',
      name: 'Smeram Ayurgold Face Pack – Red Sanders & Wild Turmeric Glow',
      campaignType: 'CTWA',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-23T00:00:00Z',
      stopTime: null,
      dailyBudget: '300.00',
      metrics: {
        impressions: 9800,
        clicks: 160,
        spend: '1850.00',
        reach: 7600,
        frequency: '1.29',
        cpc: '11.56',
        cpm: '188.77',
        ctr: '1.63',
        whatsappClicks: 160,
        websiteClicks: 0,
        leadsCount: 17,
      }
    },
    {
      id: 'smeram_camp_05',
      name: 'Smeram Health Mix with Nuts (450g) – Sprouted Ancient Millets',
      campaignType: 'CTWA',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-24T00:00:00Z',
      stopTime: null,
      dailyBudget: '250.00',
      metrics: {
        impressions: 7200,
        clicks: 95,
        spend: '1200.00',
        reach: 5400,
        frequency: '1.33',
        cpc: '12.63',
        cpm: '166.67',
        ctr: '1.32',
        whatsappClicks: 95,
        websiteClicks: 0,
        leadsCount: 14,
      }
    },
    {
      id: 'smeram_camp_06',
      name: 'Smeram Naturals - 5-Product E-Commerce Carousel',
      campaignType: 'WEBSITE',
      deliveryStatus: 'ACTIVE',
      startTime: '2026-11-20T00:00:00Z',
      stopTime: null,
      dailyBudget: '2000.00',
      metrics: {
        impressions: 68400,
        clicks: 1120,
        spend: '14250.00',
        reach: 45200,
        frequency: '1.51',
        cpc: '12.72',
        cpm: '208.33',
        ctr: '1.64',
        whatsappClicks: 480,
        websiteClicks: 640,
        leadsCount: 62,
      }
    }
  ];

  await client.query(
    `INSERT INTO platform_settings (key, value, "updatedAt")
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW()`,
    [syncedKey, JSON.stringify(updatedCampaigns)]
  );

  await client.query(
    `INSERT INTO platform_settings (key, value, "updatedAt")
     VALUES ($1, $2, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW()`,
    ['smeram_synced_campaigns', JSON.stringify(updatedCampaigns)]
  );

  console.log(`Successfully inserted ${totalReferralsInserted} ad referrals and ${totalOrdersInserted} attributed orders.`);
  console.log('Updated synced_campaigns in platform_settings.');

  // Audit total orders & revenue in DB now
  const orderAudit = await client.query('SELECT count(*)::int as count, sum(total)::numeric as total FROM orders WHERE "organizationId" = $1', [orgId]);
  console.log(`Audit: Smeram now has ${orderAudit.rows[0].count} orders totaling ₹${Number(orderAudit.rows[0].total).toLocaleString('en-IN')}`);

  await client.end();
}

seedRoas().catch(console.error);
