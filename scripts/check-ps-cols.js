const { Client } = require('pg');

async function check() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const cols = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'platform_settings'
  `);
  console.log('platform_settings columns:', cols.rows);
  await client.end();
}

check().catch(console.error);
