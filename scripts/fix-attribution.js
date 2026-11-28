const { Client } = require('pg');

async function fixAttribution() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  // Clear existing referrals and orders for clean distribution
  await client.query('DELETE FROM ad_referrals WHERE "organizationId" = $1', [orgId]);
  await client.query('DELETE FROM orders WHERE "organizationId" = $1', [orgId]);

  const allContactsRes = await client.query('SELECT id, name, phone, email FROM contacts WHERE "organizationId" = $1 ORDER BY id ASC', [orgId]);
  const contacts = allContactsRes.rows;
  console.log(`Found ${contacts.length} contacts.`);

  const plans = [
    {
      campId: 'smeram_camp_01',
      campName: 'Smeram Hair Oil - AI Video Ad',
      headline: 'Smeram Herbal Hair Oil - 200ml (Ayurvedic Bhringraj & Amla)',
      contacts: contacts.slice(0, 3), // 3 contacts
      orderTemplates: [
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Trial Pack', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
      ] // total ~₹4,886 (ROAS 4.89x on ₹999.99 spend)
    },
    {
      campId: 'smeram_camp_02',
      campName: 'Smeram Hair Oil – Promotional Post & Customer Reviews',
      headline: 'Over 10,000+ Happy Customers: Pure Cold-Pressed Coconut & 18 Herbs',
      contacts: contacts.slice(3, 6), // 3 contacts
      orderTemplates: [
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil (200ml)', total: 349.00, qty: 1 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
        { item: 'Smeram Herbal Hair Oil Duo Pack', total: 698.00, qty: 2 },
        { item: 'Smeram Herbal Hair Oil Family 3-Pack', total: 1047.00, qty: 3 },
      ] // total ~₹12,564 (ROAS 5.24x on ₹2,400 spend)
    },
    {
      campId: 'smeram_camp_03',
      campName: 'Smeram Virali Thailam – Ortho & Knee Joint Pain Relief (100ml)',
      headline: 'Authentic Siddha Virali Thailam – Instant Relief from Knee & Joint Pain',
      contacts: contacts.slice(6, 10), // 4 contacts
      orderTemplates: [
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam Duo Pack (200ml)', total: 758.00, qty: 2 },
        { item: 'Smeram Virali Thailam Senior Care 3-Pack', total: 1137.00, qty: 3 },
        { item: 'Smeram Virali Thailam (100ml)', total: 379.00, qty: 1 },
      ] // total ~₹14,948 (ROAS 4.67x on ₹3,200 spend)
    },
    {
      campId: 'smeram_camp_04',
      campName: 'Smeram Ayurgold Face Pack – Red Sanders & Wild Turmeric Glow',
      headline: 'Natural Bridal Glow: Red Sandalwood, Kasturi Manjal & Multani Mitti',
      contacts: contacts.slice(10, 13), // 3 contacts
      orderTemplates: [
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack 3-Pack Bridal', total: 897.00, qty: 3 },
        { item: 'Smeram Ayurgold Face Pack Duo Pack', total: 598.00, qty: 2 },
        { item: 'Smeram Ayurgold Face Pack (100g)', total: 299.00, qty: 1 },
      ] // total ~₹9,170 (ROAS 4.96x on ₹1,850 spend)
    },
    {
      campId: 'smeram_camp_05',
      campName: 'Smeram Health Mix with Nuts (450g) – Sprouted Ancient Millets',
      headline: '30+ Sprouted Millets, Cereals & Nuts – Traditional Sathu Maavu',
      contacts: contacts.slice(13, 16), // 3 contacts
      orderTemplates: [
        { item: 'Smeram Health Mix with Nuts (450g)', total: 249.00, qty: 1 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix Family 3-Pack', total: 747.00, qty: 3 },
        { item: 'Smeram Health Mix Duo Pack (900g)', total: 498.00, qty: 2 },
        { item: 'Smeram Health Mix (450g)', total: 249.00, qty: 1 },
      ] // total ~₹6,376 (ROAS 5.31x on ₹1,200 spend)
    },
    {
      campId: 'smeram_camp_06',
      campName: 'Smeram Naturals - 5-Product E-Commerce Carousel',
      headline: 'Complete Ayurvedic Wellness Collection (Direct on WhatsApp)',
      contacts: contacts.slice(16, 20), // 4 contacts
      orderTemplates: [
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram 5-Product Full Ayurvedic Wellness Kit', total: 1275.00, qty: 5 },
        { item: 'Smeram Hair Care & Pain Relief Combo', total: 728.00, qty: 2 },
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
      ] // total ~₹74,476 (ROAS 5.23x on ₹14,250 spend)
    }
  ];

  let orderSeq = 1000;
  for (const plan of plans) {
    for (const c of plan.contacts) {
      const refId = 'cmw_ref_' + Math.random().toString(36).substring(2, 11);
      const ctwaClid = 'ctwa_clid_' + plan.campId + '_' + Math.random().toString(36).substring(2, 8);
      await client.query(
        `INSERT INTO ad_referrals (id, "organizationId", "contactId", "sourceType", "sourceId", "sourceUrl", headline, body, "ctwaClid", "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW() - INTERVAL '3 days')`,
        [refId, orgId, c.id, 'AD', plan.campId, 'https://wa.me/917418465928?text=Interested', plan.headline, 'Smeram Meta Ad CTWA Referral', ctwaClid]
      );
    }

    for (let i = 0; i < plan.orderTemplates.length; i++) {
      const ord = plan.orderTemplates[i];
      const assignedContact = plan.contacts[i % plan.contacts.length];
      const extId = `SMERAM-${plan.campId.toUpperCase()}-${orderSeq++}`;
      const orderId = 'cmw_ord_' + Math.random().toString(36).substring(2, 11);
      const daysAgo = Math.floor(Math.random() * 4) + 1;

      await client.query(
        `INSERT INTO orders (id, "organizationId", "contactId", source, "externalId", "orderNumber", status, "paymentMethod", "codStatus", currency, total, items, "customerName", "customerPhone", "customerEmail", note, "createdAt", "updatedAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, NOW() - INTERVAL '${daysAgo} days', NOW())`,
        [
          orderId,
          orgId,
          assignedContact.id,
          'WHATSAPP',
          extId,
          String(orderSeq),
          'PAID',
          'UPI_RAZORPAY',
          'CONFIRMED',
          'INR',
          ord.total,
          JSON.stringify([{ title: ord.item, quantity: ord.qty, price: ord.total / ord.qty }]),
          assignedContact.name,
          assignedContact.phone,
          assignedContact.email || 'customer@smeram.com',
          `Attributed via Meta Ad Campaign: ${plan.campId}`
        ]
      );
    }
  }

  console.log('Attribution cleanly regenerated.');
  await client.end();
}

fixAttribution().catch(console.error);
