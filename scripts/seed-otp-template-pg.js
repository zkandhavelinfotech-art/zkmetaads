const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev'
});

async function run() {
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';
  let wabaRes = await client.query('SELECT id FROM wabas LIMIT 1');
  let wabaId = wabaRes.rows.length > 0 ? wabaRes.rows[0].id : 'smeram_waba_01';

  const templateName = 'smeram_auth_otp';
  const language = 'en_US';
  const components = [
    { type: 'BODY', add_security_recommendation: true },
    { type: 'FOOTER', code_expiration_minutes: 10 },
    {
      type: 'BUTTONS',
      buttons: [
        {
          type: 'OTP',
          otp_type: 'ONE_TAP',
          text: 'Autofill Code',
          supported_apps: [
            {
              package_name: 'com.smeram.naturals',
              signature_hash: '4Za3kK+59jA'
            }
          ]
        }
      ]
    }
  ];

  const content = '{{1}} is your verification code. For your security, do not share this code.';
  const id = 'tpl_otp_' + Date.now();

  await client.query(`
    INSERT INTO templates ("id", "organizationId", "wabaId", "metaTemplateId", "name", "language", "category", "status", "content", "components", "updatedAt")
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
    ON CONFLICT ("organizationId", "name", "language")
    DO UPDATE SET "category" = $7, "status" = $8, "content" = $9, "components" = $10, "updatedAt" = NOW()
  `, [id, orgId, wabaId, 'meta_otp_' + Date.now(), templateName, language, 'AUTHENTICATION', 'APPROVED', content, JSON.stringify(components)]);

  console.log('Successfully upserted OTP template into PostgreSQL:', templateName);
  await client.end();
}

run().catch(console.error);
