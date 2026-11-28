const { Client } = require('pg');

async function updateVip() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  // Add a VIP order with ₹2,550 for Venkatesh Murthy and Meenakshi Sundaram
  const contacts = await client.query('SELECT id, name, phone FROM contacts WHERE "organizationId" = $1 ORDER BY id ASC', [orgId]);
  
  await client.query(`
    INSERT INTO orders (id, "organizationId", "contactId", source, "externalId", "orderNumber", status, "paymentMethod", "codStatus", currency, total, items, "customerName", "customerPhone", "customerEmail", note, "createdAt", "updatedAt")
    VALUES 
      ('cmw_vip_ord_01', $1, $2, 'WHATSAPP', 'VIP-201', '201', 'PAID', 'UPI', 'CONFIRMED', 'INR', 2550.00, '[{"title":"Smeram Ayurvedic Mega Family Care Kit","quantity":2,"price":1275}]', $3, $4, 'vip1@smeram.com', 'High value VIP purchaser', NOW() - INTERVAL '2 days', NOW()),
      ('cmw_vip_ord_02', $1, $5, 'WHATSAPP', 'VIP-202', '202', 'PAID', 'UPI', 'CONFIRMED', 'INR', 1980.00, '[{"title":"Smeram Virali Thailam + Hair Oil Annual Pack","quantity":1,"price":1980}]', $6, $7, 'vip2@smeram.com', 'High value VIP purchaser', NOW() - INTERVAL '3 days', NOW())
    ON CONFLICT (id) DO UPDATE SET total = EXCLUDED.total, status = 'PAID', "updatedAt" = NOW()
  `, [orgId, contacts.rows[2].id, contacts.rows[2].name, contacts.rows[2].phone, contacts.rows[4].id, contacts.rows[4].name, contacts.rows[4].phone]);

  console.log('Seeded VIP orders for high-value segment.');
  await client.end();
}

updateVip().catch(console.error);
