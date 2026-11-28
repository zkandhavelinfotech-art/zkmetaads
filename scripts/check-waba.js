const { Client } = require('pg');

async function check() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const wabas = await client.query('SELECT * FROM wabas WHERE "organizationId" = $1', ['cmvo20bjh0003swv9gl8v6ozf']);
  console.log('Smeram WABAs in DB:', wabas.rows);
  const org = await client.query('SELECT id, name, slug FROM organizations WHERE id = $1', ['cmvo20bjh0003swv9gl8v6ozf']);
  console.log('Organization:', org.rows[0]);
  await client.end();
}

check().catch(console.error);
