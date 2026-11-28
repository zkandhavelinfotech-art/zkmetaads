const { Client } = require('pg');

async function testRoas() {
  const client = new Client({ connectionString: 'postgresql://postgres:Admin%40123@localhost:5432/zkwaconnect_dev' });
  await client.connect();
  const orgId = 'cmvo20bjh0003swv9gl8v6ozf';

  // 1. Load Campaigns
  const settingRes = await client.query('SELECT value FROM platform_settings WHERE key = $1', [`synced_campaigns_${orgId}`]);
  const campaigns = settingRes.rows[0].value;

  // 2. Load Referrals
  const refRes = await client.query('SELECT id, "contactId", "sourceId", "headline", "ctwaClid" FROM ad_referrals WHERE "organizationId" = $1', [orgId]);
  const referrals = refRes.rows;

  // 3. Load Orders
  const ordRes = await client.query('SELECT id, "contactId", total, status, "customerName", "customerPhone", "createdAt" FROM orders WHERE "organizationId" = $1', [orgId]);
  const orders = ordRes.rows;

  console.log(`Total Campaigns: ${campaigns.length}`);
  console.log(`Total Referrals: ${referrals.length}`);
  console.log(`Total Orders: ${orders.length}`);

  // Contact to referral
  const contactToCamp = {};
  referrals.forEach(r => {
    contactToCamp[r.contactId] = r.sourceId;
  });

  const attribution = {};
  campaigns.forEach(c => {
    attribution[c.id] = { name: c.name, spend: Number(c.metrics.spend), count: 0, revenue: 0 };
  });

  orders.forEach(o => {
    const campId = contactToCamp[o.contactId];
    if (campId && attribution[campId]) {
      attribution[campId].count++;
      attribution[campId].revenue += Number(o.total);
    }
  });

  console.log('\n=== CLOSED-LOOP ROAS BREAKDOWN ===');
  let totalSpend = 0;
  let totalRevenue = 0;
  let totalOrders = 0;

  for (const [id, a] of Object.entries(attribution)) {
    const roas = a.spend > 0 ? (a.revenue / a.spend).toFixed(2) : '0.00';
    console.log(`• [${id}] ${a.name}`);
    console.log(`  Spend: ₹${a.spend.toLocaleString()} | Orders: ${a.count} | Attributed Revenue: ₹${a.revenue.toLocaleString()} | ROAS: ${roas}x`);
    totalSpend += a.spend;
    totalRevenue += a.revenue;
    totalOrders += a.count;
  }

  const blendedRoas = totalSpend > 0 ? (totalRevenue / totalSpend).toFixed(2) : '0.00';
  console.log('\n=== CONSOLIDATED BLENDED ROAS ===');
  console.log(`Total Ad Spend: ₹${totalSpend.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
  console.log(`Total Attributed Revenue: ₹${totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`);
  console.log(`Total Attributed Orders: ${totalOrders}`);
  console.log(`Blended Closed-Loop ROAS: ${blendedRoas}x`);
  console.log(`Average Order Value (AOV): ₹${(totalRevenue / totalOrders).toFixed(2)}`);
  console.log(`Cost Per Acquisition (CPA): ₹${(totalSpend / totalOrders).toFixed(2)}`);

  await client.end();
}

testRoas().catch(console.error);
