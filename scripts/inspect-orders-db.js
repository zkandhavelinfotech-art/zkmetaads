const { Client } = require('pg');

async function check() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orders = await client.query('SELECT id, "organizationId", "contactId", source, status, total, "customerName", "customerPhone", "createdAt" FROM orders');
  console.log('Orders in DB count:', orders.rowCount);
  console.log('Orders:', orders.rows);

  const referrals = await client.query('SELECT * FROM ad_referrals');
  console.log('Ad referrals count:', referrals.rowCount);
  console.log('Referrals:', referrals.rows);

  const contacts = await client.query('SELECT id, name, phone FROM contacts WHERE "organizationId" = \'cmvo20bjh0003swv9gl8v6ozf\' LIMIT 10');
  console.log('Contacts count:', contacts.rowCount);
  console.log('Contacts:', contacts.rows);

  // Check campaigns in platform_settings
  const syncedCamp = await client.query('SELECT value FROM platform_settings WHERE key = \'synced_campaigns_cmvo20bjh0003swv9gl8v6ozf\' OR key = \'smeram_synced_campaigns\'');
  console.log('Synced campaigns in platform_settings:', syncedCamp.rows);

  await client.end();
}

check().catch(console.error);
