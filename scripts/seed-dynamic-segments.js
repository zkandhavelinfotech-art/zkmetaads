const { Client } = require('pg');

async function seedSegments() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  console.log('=== SEEDING DYNAMIC RETARGETING SEGMENTS & CONTACT DATA ===');

  // 1. Fetch contacts
  const contactsRes = await client.query('SELECT id, name, phone FROM contacts WHERE "organizationId" = $1 ORDER BY id ASC', [orgId]);
  const contacts = contactsRes.rows;
  console.log(`Found ${contacts.length} contacts.`);

  // 2. Insert abandoned cart orders for contacts[0] and contacts[1] (New/Checkout without paid)
  // First ensure contacts[0] and contacts[1] have abandoned carts
  const abandonedOrderId1 = 'cmw_cart_ab_01';
  const abandonedOrderId2 = 'cmw_cart_ab_02';
  await client.query(`
    INSERT INTO orders (id, "organizationId", "contactId", source, "externalId", "orderNumber", status, "paymentMethod", "codStatus", currency, total, items, "customerName", "customerPhone", "customerEmail", note, "createdAt", "updatedAt")
    VALUES 
      ($1, $2, $3, 'WHATSAPP', 'AB-CART-101', '101', 'CHECKOUT', NULL, 'PENDING', 'INR', 698.00, '[{"title":"Smeram Herbal Hair Oil Duo Pack","quantity":2,"price":349}]', 'Abandoned Cart Lead 1', '+919876543210', 'cart1@smeram.com', 'Abandoned checkout on WhatsApp', NOW() - INTERVAL '1 day', NOW()),
      ($4, $5, $6, 'WHATSAPP', 'AB-CART-102', '102', 'NEW', NULL, 'PENDING', 'INR', 1275.00, '[{"title":"Smeram 5-Product Full Ayurvedic Wellness Kit","quantity":1,"price":1275}]', 'Abandoned Cart Lead 2', '+919840112233', 'cart2@smeram.com', 'Added to cart in chat but left', NOW() - INTERVAL '2 days', NOW())
    ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, "updatedAt" = NOW()
  `, [abandonedOrderId1, orgId, contacts[0].id, abandonedOrderId2, orgId, contacts[1].id]);

  // Make sure contacts[0] and contacts[1] don't have PAID orders so they are pure cart abandoners
  await client.query('DELETE FROM orders WHERE "organizationId" = $1 AND "contactId" IN ($2, $3) AND status = \'PAID\'', [orgId, contacts[0].id, contacts[1].id]);

  // 3. Create 2 cold/inactive contacts from 45 days ago with no inbound messages
  const coldContact1 = 'cmw_cold_01';
  const coldContact2 = 'cmw_cold_02';
  await client.query(`
    INSERT INTO contacts (id, "organizationId", name, phone, email, tags, metadata, "optedIn", "createdAt", "updatedAt")
    VALUES 
      ($1, $3, 'Nandhini Prakash', '+919840998811', 'nandhini.p@gmail.com', '["Cold Lead","Diwali 2025"]', '{"city":"Chennai"}', true, NOW() - INTERVAL '45 days', NOW() - INTERVAL '45 days'),
      ($2, $3, 'Saravanan Muthu', '+919789776622', 'saravanan.m@yahoo.com', '["Cold Lead","Pongal Promo"]', '{"city":"Salem"}', true, NOW() - INTERVAL '60 days', NOW() - INTERVAL '60 days')
    ON CONFLICT (id) DO NOTHING
  `, [coldContact1, coldContact2, orgId]);

  // 4. Create contacts who clicked ad but did NOT reply (they have an ad referral, but 0 conversations)
  const adClickerNoReply1 = 'cmw_adclick_01';
  const adClickerNoReply2 = 'cmw_adclick_02';
  await client.query(`
    INSERT INTO contacts (id, "organizationId", name, phone, email, tags, metadata, "optedIn", "createdAt", "updatedAt")
    VALUES 
      ($1, $3, 'Aravind Swamy', '+919940551122', 'aravind.s@gmail.com', '["Meta Ad Clicker","No Reply"]', '{"city":"Chennai"}', true, NOW() - INTERVAL '2 days', NOW()),
      ($2, $3, 'Bhavani Shankar', '+919443662233', 'bhavani.s@gmail.com', '["Meta Ad Clicker","No Reply"]', '{"city":"Madurai"}', true, NOW() - INTERVAL '3 days', NOW())
    ON CONFLICT (id) DO NOTHING
  `, [adClickerNoReply1, adClickerNoReply2, orgId]);

  await client.query(`
    INSERT INTO ad_referrals (id, "organizationId", "contactId", "sourceType", "sourceId", "sourceUrl", headline, body, "ctwaClid", "createdAt")
    VALUES 
      ('cmw_ref_nr_01', $1, $2, 'AD', 'smeram_camp_01', 'https://wa.me/917418465928', 'Smeram Herbal Hair Oil - 200ml', 'Clicked ad, opened WhatsApp chat', 'ctwa_clid_nr_01', NOW() - INTERVAL '2 days'),
      ('cmw_ref_nr_02', $1, $3, 'AD', 'smeram_camp_03', 'https://wa.me/917418465928', 'Smeram Virali Thailam Pain Relief', 'Clicked ad, opened WhatsApp chat', 'ctwa_clid_nr_02', NOW() - INTERVAL '3 days')
    ON CONFLICT (id) DO NOTHING
  `, [orgId, adClickerNoReply1, adClickerNoReply2]);

  // Ensure these contacts have NO conversations
  await client.query('DELETE FROM "conversations" WHERE "organizationId" = $1 AND "contactId" IN ($2, $3)', [orgId, adClickerNoReply1, adClickerNoReply2]).catch(() => null);

  // 5. Replace existing segments with the 6 standard Smart Auto-Segments + custom segments
  await client.query('DELETE FROM segments WHERE "organizationId" = $1', [orgId]);

  const smartSegments = [
    {
      name: "🎯 Clicked Ad but did not reply",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "CLICKED_AD_NO_REPLY",
        commerceStatus: "ALL",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: null,
      },
    },
    {
      name: "🛒 Abandoned WhatsApp Cart",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "ALL",
        commerceStatus: "ABANDONED_CART",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: null,
      },
    },
    {
      name: "💤 Inactive 30+ Days (Win-Back)",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "OPTED_IN",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "ALL",
        commerceStatus: "ALL",
        minOrderValue: null,
        inactiveDays: 30,
        metaAdCampaignId: null,
      },
    },
    {
      name: "👑 High-Value VIP Buyers (₹1,500+)",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "ALL",
        commerceStatus: "PURCHASED",
        minOrderValue: 1500,
        inactiveDays: null,
        metaAdCampaignId: null,
      },
    },
    {
      name: "🔁 Repeat WhatsApp Purchasers",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "ALL",
        commerceStatus: "REPEAT_BUYER",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: null,
      },
    },
    {
      name: "🌿 Meta Ad Leads (All CTWA Inbound)",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "CLICKED_AD_ANY",
        commerceStatus: "ALL",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: null,
      },
    },
    {
      name: "🌟 Hair Oil Video Ad Retargeting Audience",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "CLICKED_AD_ANY",
        commerceStatus: "ALL",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: "smeram_camp_01",
      },
    },
    {
      name: "🌾 Virali Thailam Pain Relief Audience",
      filters: {
        tagsAny: [],
        tagsAll: [],
        tagsNone: [],
        consent: "ALL",
        sources: [],
        addedWithinDays: null,
        messagedWithinDays: null,
        attributes: [],
        campaign: null,
        adInteraction: "CLICKED_AD_ANY",
        commerceStatus: "ALL",
        minOrderValue: null,
        inactiveDays: null,
        metaAdCampaignId: "smeram_camp_03",
      },
    },
  ];

  for (const s of smartSegments) {
    const segId = 'cmw_seg_' + Math.random().toString(36).substring(2, 10);
    await client.query(
      `INSERT INTO segments (id, "organizationId", name, filters, "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, NOW(), NOW())`,
      [segId, orgId, s.name, JSON.stringify(s.filters)]
    );
  }

  console.log(`Successfully created ${smartSegments.length} Smart Auto-Segments in DB.`);
  await client.end();
}

seedSegments().catch(console.error);
