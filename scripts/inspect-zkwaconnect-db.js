const { Client } = require('pg');

async function main() {
  const client = new Client({
    connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev'
  });
  await client.connect();

  console.log('--- COLUMNS IN campaigns TABLE ---');
  const cols = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'campaigns'
  `);
  console.log(cols.rows);

  const smeramCamps = await client.query('SELECT * FROM campaigns WHERE "organizationId" = $1', ['cmvo20bjh0003swv9gl8v6ozf']);
  console.log('Existing Smeram campaigns in DB:', smeramCamps.rows);

  await client.end();
}

main().catch(console.error);
