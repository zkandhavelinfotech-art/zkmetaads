const { Client } = require('pg');

async function testCapiDirectly() {
  console.log('Testing Meta Conversions API (CAPI) Engine...');
  const connectionString = process.env.ZKWA_DATABASE_URL || 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev';
  const client = new Client({ connectionString });
  await client.connect();

  const smeramOrgId = 'cmvo20bjh0003swv9gl8v6ozf';
  const pixelId = '1439741722551615';

  // 1. Ensure meta_pixel_id setting is present
  await client.query(`
    INSERT INTO platform_settings (key, value, "updatedAt")
    VALUES ($1, $2, NOW())
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, "updatedAt" = NOW()
  `, [`meta_pixel_id_${smeramOrgId}`, pixelId]);
  console.log(`✓ Pixel ID configured: ${pixelId} for org ${smeramOrgId}`);

  // 2. Query meta connection token
  const connRes = await client.query('SELECT "accessTokenEncrypted" FROM meta_connections WHERE "organizationId" = $1', [smeramOrgId]);
  console.log(`✓ Meta connection found: ${connRes.rows.length > 0 ? 'YES' : 'NO'}`);

  // 3. Test CAPI route via HTTP POST
  try {
    const fetch = global.fetch || require('node-fetch');
    const res = await fetch('http://localhost:3002/api/meta/capi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'test_event', pixelId })
    });

    const body = await res.json();
    console.log(`✓ POST /api/meta/capi Response Status: ${res.status}`);
    console.log('  Response Body:', JSON.stringify(body, null, 2));

    // 4. Test CAPI GET route
    const getRes = await fetch('http://localhost:3002/api/meta/capi');
    const getBody = await getRes.json();
    console.log(`✓ GET /api/meta/capi Status: ${getRes.status}`);
    console.log(`  Pixel: ${getBody.pixelId}`);
    console.log(`  Total Sent: ${getBody.stats?.totalSent}`);
    console.log(`  Recent Event: ${getBody.stats?.lastEvent?.eventName} (${getBody.stats?.lastEvent?.status})`);
  } catch (httpErr) {
    console.warn('HTTP request notice:', httpErr.message);
  }

  // 5. Inspect logged telemetry from platform_settings
  const logRes = await client.query('SELECT value FROM platform_settings WHERE key = $1', [`meta_capi_logs_${smeramOrgId}`]);
  if (logRes.rows[0]) {
    const logs = typeof logRes.rows[0].value === 'string' ? JSON.parse(logRes.rows[0].value) : logRes.rows[0].value;
    console.log(`✓ Telemetry in DB: ${logs.length} events logged.`);
    if (logs[0]) {
      console.log('  Latest Log Entry:', logs[0]);
    }
  }

  await client.end();
  console.log('\n✅ Conversions API (CAPI) Engine verification complete!');
}

testCapiDirectly().catch(console.error);
