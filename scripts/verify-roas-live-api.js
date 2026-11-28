const http = require('http');

async function test() {
  const res = await fetch('http://localhost:3002/api/meta/roas');
  console.log('HTTP Status:', res.status, res.statusText);
  const json = await res.json();
  console.log('=== CLOSED-LOOP ROAS LIVE ENDPOINT AUDIT ===');
  console.log(`Ad Account: ${json.data.adAccountId}`);
  console.log(`Total Spend: ₹${json.data.totalSpend.toLocaleString('en-IN')}`);
  console.log(`Total Attributed Revenue: ₹${json.data.totalAttributedRevenue.toLocaleString('en-IN')}`);
  console.log(`Blended ROAS: ${json.data.blendedRoasFormatted}`);
  console.log(`Attributed Orders: ${json.data.totalOrdersCount}`);
  console.log(`Blended AOV: ₹${json.data.blendedAov}`);
  console.log(`Blended CPA: ₹${json.data.blendedCpa}`);
  console.log(`Ad Clicks: ${json.data.totalClicks}`);
  console.log(`Audience Reach: ${json.data.totalReach}`);
  console.log(`Conversion Rate: ${json.data.conversionRate}%\n`);

  console.log('=== PER-CAMPAIGN ATTRIBUTION ===');
  json.data.campaigns.forEach((c, idx) => {
    console.log(`${idx + 1}. [${c.campaignId}] ${c.campaignName} (${c.campaignType})`);
    console.log(`   Spend: ₹${c.spend.toLocaleString('en-IN')} | Orders: ${c.attributedOrdersCount} | Revenue: ₹${c.attributedRevenue.toLocaleString('en-IN')} | ROAS: ${c.roasFormatted} | CPA: ₹${c.cpa}`);
    console.log(`   Sample Attributed Order: Order #${c.orders[0]?.orderNumber} - ${c.orders[0]?.customerName} (${c.orders[0]?.customerPhone}) - ₹${c.orders[0]?.total} [${c.orders[0]?.status}]`);
  });

  console.log('\n=== ATTRIBUTION FUNNEL ===');
  console.log(`1. Impressions: ${json.data.funnel.impressions.toLocaleString()}`);
  console.log(`2. Clicks: ${json.data.funnel.clicks.toLocaleString()}`);
  console.log(`3. WhatsApp Conversations: ${json.data.funnel.conversations.toLocaleString()}`);
  console.log(`4. Checkouts Initiated: ${json.data.funnel.checkouts.toLocaleString()}`);
  console.log(`5. Paid Orders: ${json.data.funnel.paidOrders.toLocaleString()}`);
}

test().catch(console.error);
