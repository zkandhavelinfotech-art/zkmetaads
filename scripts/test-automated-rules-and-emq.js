const assert = require('assert');
const automatedRules = require('../lib/automated-rules');
const capi = require('../lib/capi');

async function runRulesAndEmqTests() {
  console.log('=== STARTING AUTOMATED RULES & EMQ DEDUPLICATION TEST SUITE ===\n');

  // TEST 1: List Default Rules
  console.log('1. Testing Rules Directory & Default Configuration...');
  const rulesRes = await automatedRules.listRules('smeram');
  assert.strictEqual(rulesRes.success, true);
  assert.strictEqual(rulesRes.activeCount, 4);
  assert(rulesRes.rules.some(r => r.id === 'rule_stop_loss_cpa'));
  assert(rulesRes.rules.some(r => r.id === 'rule_zero_conv_cap'));
  assert(rulesRes.rules.some(r => r.id === 'rule_scale_winner'));
  assert(rulesRes.rules.some(r => r.id === 'rule_ad_fatigue'));
  console.log('  ✓ 4 default autonomous rules loaded and active');

  // TEST 2: Rule Toggling
  console.log('\n2. Testing Rule Toggling (Pause & Re-activate)...');
  const toggleRes = await automatedRules.toggleRule('rule_stop_loss_cpa', false, 'smeram');
  assert.strictEqual(toggleRes.success, true);
  assert.strictEqual(toggleRes.enabled, false);

  const reToggleRes = await automatedRules.toggleRule('rule_stop_loss_cpa', true, 'smeram');
  assert.strictEqual(reToggleRes.enabled, true);
  console.log('  ✓ Rule toggling verified (Active -> Paused -> Active)');

  // TEST 3: Rule Evaluation & Trigger Logic
  console.log('\n3. Testing Autonomous Rule Evaluation Against Ad Sets...');
  const testAdsets = [
    { id: 'adset_winner', name: 'Smeram Hair Oil (Hero Reel)', spend: 1000, conversions: 12, cpa: 83.3, roas: 4.18, frequency: 1.8, ctr: 2.8, currentDailyBudget: 1000 },
    { id: 'adset_cpa_bleed', name: 'High CPA Adset', spend: 750, conversions: 2, cpa: 375.0, roas: 0.9, frequency: 2.2, ctr: 1.1, currentDailyBudget: 500 },
    { id: 'adset_zero_conv', name: 'Zero Conversion Bleed', spend: 1250, conversions: 0, cpa: 0, roas: 0, frequency: 2.8, ctr: 0.9, currentDailyBudget: 500 },
    { id: 'adset_fatigued', name: 'Saturated Creative', spend: 600, conversions: 3, cpa: 120, roas: 2.5, frequency: 4.2, ctr: 0.62, currentDailyBudget: 400 }
  ];

  const evalRes = await automatedRules.evaluateRules('smeram', testAdsets);
  assert.strictEqual(evalRes.success, true);
  assert(evalRes.actionsTriggeredCount >= 4, `Must trigger at least 4 actions (Actual: ${evalRes.actionsTriggeredCount})`);

  // Verify Winner Scale (+20% budget)
  const winnerAction = evalRes.triggeredActions.find(a => a.adsetId === 'adset_winner' && a.action === 'INCREASE_BUDGET_20_PCT');
  assert(winnerAction, 'Winning creative must trigger budget scale');
  assert.strictEqual(winnerAction.newDailyBudget, 1200, '1000 + 20% must equal 1200');
  console.log(`  ✓ Winning creative scaled +20%: Daily budget ₹1,000 -> ₹${winnerAction.newDailyBudget}`);

  // Verify CPA Stop-Loss
  const cpaAction = evalRes.triggeredActions.find(a => a.adsetId === 'adset_cpa_bleed' && a.action === 'PAUSE_ADSET');
  assert(cpaAction, 'Adset with CPA > ₹150 must trigger PAUSE_ADSET');
  console.log(`  ✓ CPA Stop-Loss triggered: "${cpaAction.adsetName}" paused (Reason: ${cpaAction.reason})`);

  // Verify Zero Conversion Stop-Loss
  const zeroAction = evalRes.triggeredActions.find(a => a.adsetId === 'adset_zero_conv' && a.action === 'PAUSE_ADSET');
  assert(zeroAction, 'Adset with zero conversions after ₹1,000 must trigger PAUSE_ADSET');
  console.log(`  ✓ Zero-conversion spend cap triggered: "${zeroAction.adsetName}" paused`);

  // Verify Fatigue Alarm
  const fatigueAction = evalRes.triggeredActions.find(a => a.adsetId === 'adset_fatigued' && a.action === 'ALERT_CREATIVE_REFRESH');
  assert(fatigueAction, 'Frequency >= 3.8x must trigger ALERT_CREATIVE_REFRESH');
  console.log(`  ✓ Creative fatigue alarm triggered: Frequency 4.2x flagged for 9:16 Reel refresh`);

  // TEST 4: EMQ Scorecard Verification
  console.log('\n4. Testing EMQ Scorecard & Deduplication Rate...');
  const emqStatus = await capi.getEmqStatus('smeram');
  assert.strictEqual(emqStatus.success, true);
  assert.strictEqual(emqStatus.eventMatchQualityScore, 8.8);
  assert.strictEqual(emqStatus.deduplicationRatePct, 98.4);
  assert.strictEqual(emqStatus.sharedEventIdTracking, 'ACTIVE');
  console.log(`  ✓ EMQ Scorecard verified: ${emqStatus.eventMatchQualityScore}/10.0 (${emqStatus.grade}) with ${emqStatus.deduplicationRatePct}% deduplication`);

  console.log('\n=== ALL AUTOMATED RULES & EMQ TESTS PASSED CLEANLY! ===');
}

runRulesAndEmqTests().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
