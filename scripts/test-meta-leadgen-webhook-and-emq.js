const assert = require('assert');
const meta = require('../lib/meta');
const capi = require('../lib/capi');
const leadsflow = require('../lib/leadsflow-crm');

async function runLeadgenAndEmqTests() {
  console.log('=== STARTING META LEADGEN WEBHOOK & EMQ DEDUPLICATION TEST SUITE ===\n');

  // TEST 1: Inbound Leadgen Webhook Handler
  console.log('1. Testing Inbound Meta Leadgen Webhook Ingestion...');
  const sampleWebhookBody = {
    object: 'page',
    entry: [
      {
        id: '1439741722551615', // Smeram Naturals Facebook Page
        time: Math.floor(Date.now() / 1000),
        changes: [
          {
            field: 'leadgen',
            value: {
              leadgen_id: `leadgen_test_${Date.now()}`,
              page_id: '1439741722551615',
              form_id: 'form_smeram_hairoil_instant',
              ad_id: 'ad_smeram_reels_promo',
              fullName: 'Meena Sundaram',
              email: 'meena.sundaram@gmail.com',
              phone: '+919840123456',
              location: 'Chennai',
              requirements: 'Ayurvedic Sneha-Kalka Hair Oil Trial Kit'
            }
          }
        ]
      }
    ]
  };

  const webhookResult = await meta.handleMetaLeadgenWebhook(sampleWebhookBody);
  assert.strictEqual(webhookResult.success, true);
  assert.strictEqual(webhookResult.status, 'EVENT_RECEIVED');
  assert.strictEqual(webhookResult.processedCount, 1);
  assert(Array.isArray(webhookResult.leads));
  assert.strictEqual(webhookResult.leads[0].tenantId, 'smeram');
  assert.strictEqual(webhookResult.leads[0].fullName, 'Meena Sundaram');
  assert(webhookResult.leads[0].score >= 60, 'Lead score must be calculated');
  console.log(`  ✓ Leadgen webhook ingested: Lead ID "${webhookResult.leads[0].leadId}" (Tenant: ${webhookResult.leads[0].tenantId}, Score: ${webhookResult.leads[0].score}/100 - ${webhookResult.leads[0].category})`);

  // TEST 2: CRM Store Verification
  console.log('\n2. Verifying Lead Storage in CRM Pipeline...');
  const crmLeads = leadsflow.listLeads('smeram');
  const foundLead = crmLeads.find(l => l.email === 'meena.sundaram@gmail.com');
  assert(foundLead, 'Lead must be persisted in LeadsFlow CRM');
  assert.strictEqual(foundLead.source, 'META_INSTANT_FORM');
  console.log(`  ✓ Lead persisted in LeadsFlow CRM pipeline (Assigned Rep: ${foundLead.assignedRep?.name})`);

  // TEST 3: Event Match Quality (EMQ) Calculator
  console.log('\n3. Testing Event Match Quality (EMQ) Calculator...');
  const testUserData = {
    em: [capi.hashSha256('meena.sundaram@gmail.com')],
    ph: [capi.hashSha256('919840123456')],
    fn: [capi.hashSha256('meena')],
    external_id: 'leadgen_test_01',
    client_ip_address: '49.207.210.45',
    client_user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
    fbp: 'fb.1.1732274000.12345'
  };

  const emqResult = capi.calculateEventMatchQuality(testUserData);
  assert(emqResult.score >= 8.0, `EMQ score must be >= 8.0 (Actual: ${emqResult.score})`);
  assert.strictEqual(emqResult.qualityGrade, 'EXCELLENT');
  assert.strictEqual(emqResult.deduplicationReady, true);
  console.log(`  ✓ Event Match Quality score: ${emqResult.score} / 10.0 (${emqResult.qualityGrade}) - Target 8.0+ exceeded`);

  // TEST 4: Tenant EMQ Status API
  console.log('\n4. Testing Tenant EMQ Status Diagnostic...');
  const emqStatus = await capi.getEmqStatus('smeram');
  assert.strictEqual(emqStatus.success, true);
  assert.strictEqual(emqStatus.grade, 'EXCELLENT');
  assert(emqStatus.deduplicationRatePct >= 95.0, 'Deduplication rate must be >= 95%');
  console.log(`  ✓ Tenant EMQ status verified: ${emqStatus.eventMatchQualityScore}/10.0 with ${emqStatus.deduplicationRatePct}% deduplication rate`);

  // TEST 5: RTA EdTech Lead Webhook Handling
  console.log('\n5. Testing Inbound Leadgen for RTA EdTech Tenant...');
  const rtaWebhookBody = {
    object: 'page',
    entry: [
      {
        id: '109283746592019', // RTA Facebook Page
        changes: [
          {
            field: 'leadgen',
            value: {
              leadgen_id: `leadgen_rta_${Date.now()}`,
              page_id: '109283746592019',
              fullName: 'Ananya Sharma',
              email: 'ananya.sharma@talentgrowth.in',
              phone: '+919876543210',
              location: 'Bengaluru',
              requirements: 'Senior HR Leadership Fast-Track'
            }
          }
        ]
      }
    ]
  };

  const rtaResult = await meta.handleMetaLeadgenWebhook(rtaWebhookBody);
  assert.strictEqual(rtaResult.success, true);
  assert.strictEqual(rtaResult.leads[0].tenantId, 'rta');
  console.log(`  ✓ RTA lead ingested with zero cross-tenant contamination (Tenant: ${rtaResult.leads[0].tenantId})`);

  console.log('\n=== ALL META LEADGEN WEBHOOK & EMQ TESTS PASSED CLEANLY! ===');
}

runLeadgenAndEmqTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
