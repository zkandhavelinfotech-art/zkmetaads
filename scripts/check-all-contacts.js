const { Client } = require('pg');

async function check() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const contacts = await client.query('SELECT id, name, phone, email FROM contacts WHERE "organizationId" = \'cmvo20bjh0003swv9gl8v6ozf\'');
  console.log(`Total Contacts for Smeram: ${contacts.rowCount}`);
  contacts.rows.forEach((c, idx) => {
    console.log(`${idx + 1}. [${c.id}] ${c.name} (${c.phone}) - ${c.email || 'no email'}`);
  });
  await client.end();
}

check().catch(console.error);
