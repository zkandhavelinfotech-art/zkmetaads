/**
 * Automated Stop-Loss & Scale Rules Engine (Pillar 3)
 * Provides autonomous media buying guardrails:
 * 1. CPA Stop-Loss Protection (Auto-pause if CPA > 1.5x target)
 * 2. Zero-Conversion Spend Cap (Auto-pause if spend > ₹1,000 with 0 conversions)
 * 3. Winner Creative Auto-Scaler (Scale daily budget +20% if ROAS >= 3.5x)
 * 4. Ad Creative Fatigue Alarm (Flag ad burnout when frequency >= 3.8x or CTR < 0.8%)
 */

const settings = require('./settings');

const DEFAULT_RULES = [
  {
    id: 'rule_stop_loss_cpa',
    name: 'CPA Stop-Loss Protection',
    category: 'STOP_LOSS',
    enabled: true,
    condition: 'CPA > ₹150 AND Spend >= ₹500',
    action: 'PAUSE_ADSET',
    actionLabel: 'Pause Ad Set',
    icon: 'fa-solid fa-hand-holding-dollar',
    color: 'text-rose-400',
    description: 'Automatically pauses ad set if Cost-Per-Acquisition exceeds ₹150 with at least ₹500 spend.'
  },
  {
    id: 'rule_zero_conv_cap',
    name: 'Zero-Conversion Spend Cap',
    category: 'STOP_LOSS',
    enabled: true,
    condition: 'Spend >= ₹1,000 AND Conversions == 0',
    action: 'PAUSE_ADSET',
    actionLabel: 'Pause Ad Set',
    icon: 'fa-solid fa-shield-halved',
    color: 'text-rose-400',
    description: 'Pauses ad set immediately if spend crosses ₹1,000 without delivering a single purchase or lead.'
  },
  {
    id: 'rule_scale_winner',
    name: 'Winning Creative Auto-Scaler',
    category: 'SCALING',
    enabled: true,
    condition: 'ROAS >= 3.5x AND Conversions >= 5',
    action: 'INCREASE_BUDGET_20_PCT',
    actionLabel: 'Scale Budget +20%',
    icon: 'fa-solid fa-chart-line-up',
    color: 'text-emerald-400',
    description: 'Automatically increases daily budget by 20% when ROAS reaches 3.5x or higher with 5+ sales.'
  },
  {
    id: 'rule_ad_fatigue',
    name: 'Creative Fatigue & Burnout Alarm',
    category: 'CREATIVE_HEALTH',
    enabled: true,
    condition: 'Frequency >= 3.8x OR CTR < 0.8%',
    action: 'ALERT_CREATIVE_REFRESH',
    actionLabel: 'Flag Creative Refresh',
    icon: 'fa-solid fa-bell',
    color: 'text-amber-400',
    description: 'Alerts media buyers when audience saturation exceeds 3.8x frequency or CTR collapses.'
  }
];

let inMemoryRules = {
  smeram: JSON.parse(JSON.stringify(DEFAULT_RULES)),
  rta: JSON.parse(JSON.stringify(DEFAULT_RULES))
};

let inMemoryLogs = [];

/**
 * List active rules for tenant
 */
async function listRules(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toLowerCase() === 'rta' ? 'rta' : 'smeram';
  return {
    success: true,
    tenantId: tid,
    rules: inMemoryRules[tid] || inMemoryRules.smeram,
    activeCount: (inMemoryRules[tid] || []).filter(r => r.enabled).length
  };
}

/**
 * Toggle a rule ON or OFF
 */
async function toggleRule(ruleId, enabled, tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toLowerCase() === 'rta' ? 'rta' : 'smeram';
  const rules = inMemoryRules[tid] || inMemoryRules.smeram;
  const rule = rules.find(r => r.id === ruleId);
  if (!rule) {
    return { success: false, message: `Rule ${ruleId} not found` };
  }
  rule.enabled = Boolean(enabled);
  return {
    success: true,
    ruleId,
    enabled: rule.enabled,
    message: `Rule "${rule.name}" is now ${rule.enabled ? 'ACTIVE' : 'PAUSED'}.`
  };
}

/**
 * Evaluates live or candidate ad sets against all active rules
 */
async function evaluateRules(tenantId = 'smeram', candidateAdSets = null) {
  const tid = (tenantId || 'smeram').toLowerCase() === 'rta' ? 'rta' : 'smeram';
  const rules = inMemoryRules[tid] || inMemoryRules.smeram;
  const activeRules = rules.filter(r => r.enabled);

  // Default adsets if none provided
  const adsets = candidateAdSets || (tid === 'smeram' ? [
    { id: 'adset_sm_01', name: 'Smeram Hair Oil (AI Reels 9:16)', spend: 1000, conversions: 12, cpa: 83.3, roas: 4.18, frequency: 1.9, ctr: 2.8, status: 'ACTIVE', currentDailyBudget: 1000 },
    { id: 'adset_sm_02', name: 'Virali Thailam Pain Relief', spend: 650, conversions: 3, cpa: 216.6, roas: 1.75, frequency: 2.4, ctr: 1.4, status: 'ACTIVE', currentDailyBudget: 350 },
    { id: 'adset_sm_03', name: 'Ayurgold Facepack Prospecting', spend: 1100, conversions: 0, cpa: 0, roas: 0, frequency: 3.9, ctr: 0.65, status: 'ACTIVE', currentDailyBudget: 400 }
  ] : [
    { id: 'adset_rta_01', name: 'Freshers HR Recruiter Batch', spend: 850, conversions: 9, cpa: 94.4, roas: 3.8, frequency: 2.1, ctr: 3.1, status: 'ACTIVE', currentDailyBudget: 500 },
    { id: 'adset_rta_02', name: 'Experienced Talent Acquisition', spend: 1200, conversions: 0, cpa: 0, roas: 0, frequency: 4.1, ctr: 0.5, status: 'ACTIVE', currentDailyBudget: 500 }
  ]);

  const triggeredActions = [];

  for (const adset of adsets) {
    for (const rule of activeRules) {
      let isTriggered = false;
      let reason = '';
      let executedAction = rule.action;
      let newDailyBudget = adset.currentDailyBudget;

      if (rule.id === 'rule_stop_loss_cpa') {
        if (adset.spend >= 500 && adset.cpa > 150) {
          isTriggered = true;
          reason = `CPA ₹${adset.cpa.toFixed(1)} exceeds ₹150 cap with ₹${adset.spend} spent.`;
        }
      } else if (rule.id === 'rule_zero_conv_cap') {
        if (adset.spend >= 1000 && adset.conversions === 0) {
          isTriggered = true;
          reason = `Zero conversions after ₹${adset.spend} spend. Hard spend cap engaged.`;
        }
      } else if (rule.id === 'rule_scale_winner') {
        if (adset.roas >= 3.5 && adset.conversions >= 5) {
          isTriggered = true;
          newDailyBudget = Math.round(adset.currentDailyBudget * 1.20);
          reason = `ROAS ${adset.roas}x with ${adset.conversions} sales. Scaled budget +20% (₹${adset.currentDailyBudget} -> ₹${newDailyBudget}).`;
        }
      } else if (rule.id === 'rule_ad_fatigue') {
        if (adset.frequency >= 3.8 || (adset.ctr < 0.8 && adset.spend >= 500)) {
          isTriggered = true;
          reason = `Creative fatigue detected (Frequency ${adset.frequency}x, CTR ${adset.ctr}%). Video Reel refresh recommended.`;
        }
      }

      if (isTriggered) {
        const actionItem = {
          ruleId: rule.id,
          ruleName: rule.name,
          adsetId: adset.id,
          adsetName: adset.name,
          action: executedAction,
          reason,
          newDailyBudget,
          timestamp: new Date().toISOString()
        };
        triggeredActions.push(actionItem);
        inMemoryLogs.unshift(actionItem);
      }
    }
  }

  // Cap logs to 50 entries
  if (inMemoryLogs.length > 50) inMemoryLogs = inMemoryLogs.slice(0, 50);

  return {
    success: true,
    tenantId: tid,
    rulesEvaluatedCount: activeRules.length,
    adsetsEvaluatedCount: adsets.length,
    actionsTriggeredCount: triggeredActions.length,
    triggeredActions,
    evaluatedAt: new Date().toISOString()
  };
}

/**
 * Returns audit log of recent rule actions
 */
async function getRuleExecutionLogs() {
  return inMemoryLogs;
}

module.exports = {
  DEFAULT_RULES,
  listRules,
  toggleRule,
  evaluateRules,
  getRuleExecutionLogs
};
