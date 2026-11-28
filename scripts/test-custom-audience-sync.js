// test-custom-audience-sync.js
// Verifies Milestone 1.2: 1-Click WhatsApp Custom Audience Sync and Ad Wizard Retargeting

const http = require('http');

function postJson(url, data) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const bodyStr = JSON.stringify(data);
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    }, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch (e) {
          resolve({ status: res.statusCode, raw });
        }
      });
    });
    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: 'GET'
    }, (res) => {
      let raw = '';
      res.on('data', chunk => raw += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch (e) {
          resolve({ status: res.statusCode, raw });
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function run() {
  console.log("=== STEP 1: Test GET /api/meta/audiences/sync ===");
  const getRes = await getJson("http://localhost:3002/api/meta/audiences/sync");
  console.log("GET Status:", getRes.status);
  console.log("Audiences count:", getRes.body?.audiences?.length);
  console.log("Ad accounts:", getRes.body?.adAccounts?.map(a => `${a.name} (${a.id})`));
  console.log("Total contacts:", getRes.body?.totalContacts);

  console.log("\n=== STEP 2: Test POST /api/meta/audiences/sync (ALL_CONTACTS) ===");
  const syncRes = await postJson("http://localhost:3002/api/meta/audiences/sync", {
    adAccountId: "act_1188979787029754",
    audienceName: "ZKWA - WhatsApp Contacts (Smeram Test Sync)",
    type: "ALL_CONTACTS"
  });
  console.log("POST Status:", syncRes.status);
  console.log("Sync Response:", JSON.stringify(syncRes.body, null, 2));

  console.log("\n=== STEP 3: Verify GET /api/meta/audiences/sync includes newly synced audience ===");
  const getRes2 = await getJson("http://localhost:3002/api/meta/audiences/sync");
  console.log("Audiences after sync:", getRes2.body?.audiences?.map(a => `${a.name} (id: ${a.id}, count: ${a.approximateCount})`));

  console.log("\n✅ Milestone 1.2 Custom Audience Sync Test Complete!");
}

run().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});
