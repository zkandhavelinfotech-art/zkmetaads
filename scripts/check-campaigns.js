const { Client } = require('pg');

async function check() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const syncedCamp = await client.query('SELECT value FROM platform_settings WHERE key = \'synced_campaigns_cmvo20bjh0003swv9gl8v6ozf\'');
  const camps = syncedCamp.rows[0].value;
  console.log('Campaigns:');
  camps.forEach(c => {
    console.log(`ID: ${c.id} | Name: ${c.name} | Type: ${c.campaignType} | Spend: ₹${c.metrics?.spend} | Clicks: ${c.metrics?.clicks}`);
  });
  await client.end();
}

check().catch(console.error);
