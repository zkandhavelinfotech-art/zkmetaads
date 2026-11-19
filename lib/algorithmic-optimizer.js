// ZKMetaAds v1.5.0 Algorithmic Campaign Optimizer & Performance Copilot (No AI)
// Pure deterministic mathematics, statistical pacing, template-based copywriting frameworks (AIDA, PAS, Urgency),
// and CPQL-weighted budget rebalancing with zero external LLM dependencies.

const db = require('../db');

// Copywriting Framework Templates (AIDA, PAS, Urgency, Benefit-Driven)
const COPY_FRAMEWORKS = {
  AIDA: {
    name: 'Attention - Interest - Desire - Action',
    generate: ({ product, audience, benefit, cta, offer, price }) => ({
      framework: 'AIDA',
      headline: `Stop Struggling with ${benefit.painPoint}. Try ${product}!`,
      primaryText: `Attention ${audience}: If you are dealing with ${benefit.painPoint}, you are not alone.\n\n${product} is specially formulated with ${benefit.keyIngredient} to deliver ${benefit.primaryResult}.\n\nJoin thousands of verified customers across India who have transformed their routine.\n\n${offer ? `Special Offer: ${offer} at ₹${price}!` : 'Order today with Free Shipping!'}`,
      description: `Fast Pan-India Delivery &middot; 100% Guaranteed`,
      cta: cta || 'ORDER_NOW'
    })
  },
  PAS: {
    name: 'Problem - Agitate - Solution',
    generate: ({ product, audience, benefit, cta, offer, price }) => ({
      framework: 'PAS',
      headline: `Tired of ${benefit.painPoint}? Here is the Natural Solution.`,
      primaryText: `Every day you ignore ${benefit.painPoint}, the problem only gets worse.\n\nChemical-laden alternatives promise quick fixes but leave you frustrated with zero lasting relief.\n\nIntroducing ${product}: Rooted in traditional Siddhic formulation, tested for pure natural potency.\n\n${offer || 'Get yours today!'}`,
      description: `Pure Herbal Goodness &middot; ₹${price}`,
      cta: cta || 'SHOP_NOW'
    })
  },
  URGENCY: {
    name: 'Limited Availability & Urgency',
    generate: ({ product, audience, benefit, cta, offer, price }) => ({
      framework: 'URGENCY',
      headline: `Limited Batch Available: ${product} ₹${price}`,
      primaryText: `Freshly crafted in small batches with premium natural herbs.\n\nStocks for ${product} are selling out rapidly across ${audience}.\n\nLock in your order before current batch runs out.\n\n${offer || 'Free shipping on all pre-orders today.'}`,
      description: `Selling Fast &middot; Order Before Stock Ends`,
      cta: cta || 'ORDER_NOW'
    })
  },
  SOCIAL_PROOF: {
    name: 'Social Proof & Authority',
    generate: ({ product, audience, benefit, cta, offer, price }) => ({
      framework: 'SOCIAL_PROOF',
      headline: `Rated 4.9/5 by 10,000+ Customers Across India`,
      primaryText: `See why ${audience} recommend ${product}.\n\n"Double-boiled, chemical-free, and remarkably effective."\n\nExperience genuine ${benefit.primaryResult} without harmful additives.\n\nOrder today for ₹${price}.`,
      description: `Verified Reviews &middot; Free Express Shipping`,
      cta: cta || 'SHOP_NOW'
    })
  }
};

// Seeded Product Attributes for Template Copy Generation
const PRODUCT_CATALOG_ATTRIBUTES = {
  'hair-oil': {
    product: 'Smeram Naturals Hair Oil',
    audience: 'Women across India seeking hair growth and dandruff relief',
    benefit: {
      painPoint: 'hair fall and persistent dandruff',
      keyIngredient: '18 ancient botanical Siddha herbs double-infused in virgin coconut oil',
      primaryResult: 'rapid hair growth and clean, healthy scalp'
    },
    offer: 'Limited Stock - 380 Units Left at ₹349',
    price: 349,
    cta: 'ORDER_NOW'
  },
  'virali-thailam': {
    product: 'Virali Thailam Ortho Joint Pain Oil',
    audience: 'Individuals suffering from joint stiffness & muscle aches',
    benefit: {
      painPoint: 'chronic joint pain and morning knee stiffness',
      keyIngredient: 'traditional healing botanical extracts and camphor roots',
      primaryResult: 'fast-acting soothing relief and restored joint flexibility'
    },
    offer: 'Special Introductory Price ₹379',
    price: 379,
    cta: 'SHOP_NOW'
  },
  'ayurgold-facepack': {
    product: 'Smeram Naturals Ayurgold Face Pack',
    audience: 'Women looking for natural radiant skincare',
    benefit: {
      painPoint: 'dull skin, blemishes, and uneven skin tone',
      keyIngredient: 'Red Sanders, Wild Turmeric, Licorice and Vetiver',
      primaryResult: 'natural radiance, tightened pores, and glowing skin'
    },
    offer: 'Fresh Batch ₹349',
    price: 349,
    cta: 'ORDER_NOW'
  },
  'health-mix': {
    product: 'Smeram Naturals Health Mix with Nuts',
    audience: 'Health-conscious families and breakfast lovers',
    benefit: {
      painPoint: 'unhealthy breakfast cereals and lack of sustained energy',
      keyIngredient: 'Sprouted Ragi, Millets, Black Kavuni Rice and Roasted Almonds',
      primaryResult: '3x more dietary fiber and wholesome all-day energy'
    },
    offer: '450g Pack at ₹378',
    price: 378,
    cta: 'SHOP_NOW'
  },
  'rta-fresher': {
    product: 'RTA HR Fresher Placement Accelerator',
    audience: 'Graduates looking to break into Talent Acquisition and HR',
    benefit: {
      painPoint: 'lack of recruiter interview calls and ATS rejections',
      keyIngredient: 'hands-on LinkedIn Recruiter & ATS project training',
      primaryResult: '100% placement interview assistance and resume qualification'
    },
    offer: 'Free Masterclass Registration & Leadership Deck',
    price: 0,
    cta: 'SEND_WHATSAPP_MESSAGE'
  }
};

// 1. Generate Algorithmic Copy Templates (No AI)
function generateCopyTemplates(productKey = 'hair-oil', frameworks = ['AIDA', 'PAS', 'URGENCY', 'SOCIAL_PROOF']) {
  const attrs = PRODUCT_CATALOG_ATTRIBUTES[productKey] || PRODUCT_CATALOG_ATTRIBUTES['hair-oil'];
  const results = [];

  for (const fw of frameworks) {
    if (COPY_FRAMEWORKS[fw]) {
      results.push(COPY_FRAMEWORKS[fw].generate(attrs));
    }
  }

  return {
    productKey,
    productName: attrs.product,
    generatedVariationsCount: results.length,
    variations: results
  };
}

// 2. 100-Point Campaign Health Diagnostic Score (Deterministic Formula)
function calculateCampaignHealthScore(metrics = {}) {
  const {
    ctr = 2.4,                  // % Click-Through Rate
    cpc = 4.8,                  // INR Cost Per Click
    frequency = 1.8,            // Average ad exposure
    conversionRate = 3.8,       // % Conversion Rate
    cpql = 135.0,               // Cost Per Qualified Lead (INR)
    targetCpqlCap = 150.0,      // Max acceptable CPQL (INR)
    safeZonesCompliant = true   // Meta 9:16 safe zones check
  } = metrics;

  let scoreCtr = 0;
  let scoreFrequency = 0;
  let scoreSafeZones = safeZonesCompliant ? 20 : 5;
  let scoreConversion = 0;
  let scoreCpql = 0;

  // 1. CTR Benchmark (Max 20 pts)
  if (ctr >= 2.5) scoreCtr = 20;
  else if (ctr >= 1.8) scoreCtr = 16;
  else if (ctr >= 1.2) scoreCtr = 12;
  else scoreCtr = 6;

  // 2. Frequency Fatigue (Max 20 pts - Lower is better for cold traffic)
  if (frequency <= 2.0) scoreFrequency = 20;
  else if (frequency <= 2.8) scoreFrequency = 15;
  else if (frequency <= 3.5) scoreFrequency = 10;
  else scoreFrequency = 4; // Severe ad fatigue

  // 3. Conversion Rate Benchmark (Max 20 pts)
  if (conversionRate >= 4.0) scoreConversion = 20;
  else if (conversionRate >= 2.5) scoreConversion = 16;
  else if (conversionRate >= 1.5) scoreConversion = 10;
  else scoreConversion = 5;

  // 4. CPQL vs Target Ceiling (Max 20 pts)
  if (cpql <= targetCpqlCap * 0.8) scoreCpql = 20; // 20% below cap = excellent
  else if (cpql <= targetCpqlCap) scoreCpql = 16;
  else if (cpql <= targetCpqlCap * 1.2) scoreCpql = 10;
  else scoreCpql = 4; // Exceeding allowable acquisition cost

  const totalHealth = scoreCtr + scoreFrequency + scoreSafeZones + scoreConversion + scoreCpql;

  const recommendations = [];
  if (frequency > 2.8) {
    recommendations.push('Creative Fatigue Detected: Frequency exceeds 2.8. Refresh visual creatives or expand audience radius.');
  }
  if (ctr < 1.8) {
    recommendations.push('Low Click-Through Rate: Test PAS or Urgency headline variations to improve hook rate.');
  }
  if (cpql > targetCpqlCap) {
    recommendations.push(`CPQL Alert: Current CPQL (₹${cpql}) exceeds ceiling (₹${targetCpqlCap}). Engage Cost Cap bidding.`);
  }
  if (!safeZonesCompliant) {
    recommendations.push('Safe Zone Warning: Text elements overlap top 250px or bottom 340px Meta UI zones.');
  }
  if (!recommendations.length) {
    recommendations.push('Optimal Performance: All 5 health indicators within peak benchmarks. Safe to scale budget +20%.');
  }

  let grade = 'NEEDS_OPTIMIZATION';
  if (totalHealth >= 85) grade = 'EXCELLENT';
  else if (totalHealth >= 70) grade = 'GOOD';
  else if (totalHealth >= 50) grade = 'MODERATE';

  return {
    totalHealthScore: totalHealth,
    grade,
    breakdown: {
      clickThroughRate: { score: scoreCtr, max: 20, metric: `${ctr}%` },
      adFatiguePacing: { score: scoreFrequency, max: 20, metric: `${frequency}x freq` },
      creativeSafeZones: { score: scoreSafeZones, max: 20, metric: safeZonesCompliant ? '100% Compliant' : 'Overlap detected' },
      conversionEfficiency: { score: scoreConversion, max: 20, metric: `${conversionRate}%` },
      costPerQualifiedLead: { score: scoreCpql, max: 20, metric: `₹${cpql} (Cap: ₹${targetCpqlCap})` }
    },
    recommendations,
    diagnosedAt: new Date().toISOString()
  };
}

// 3. Mathematical ROAS & Pacing Predictor (Deterministic Formula)
function predictRoasAndPacing(inputs = {}) {
  const {
    dailyBudgetInr = 1908,
    averageOrderValueInr = 420,
    expectedCtr = 0.024,
    expectedConversionRate = 0.038,
    cpmInr = 110,
    daysInMonth = 30
  } = inputs;

  const monthlyBudget = dailyBudgetInr * daysInMonth;
  const monthlyImpressions = Math.round((monthlyBudget / cpmInr) * 1000);
  const monthlyClicks = Math.round(monthlyImpressions * expectedCtr);
  const monthlyOrders = Math.round(monthlyClicks * expectedConversionRate);
  const projectedRevenueInr = Math.round(monthlyOrders * averageOrderValueInr);
  const projectedRoas = (projectedRevenueInr / (monthlyBudget || 1)).toFixed(2);
  const projectedCacInr = (monthlyBudget / (monthlyOrders || 1)).toFixed(2);
  const breakEvenRoas = (1.0).toFixed(2);

  return {
    inputs: { dailyBudgetInr, averageOrderValueInr, cpmInr, expectedCtr, expectedConversionRate },
    monthlyProjections: {
      budgetInr: `₹${monthlyBudget.toLocaleString('en-IN')}`,
      impressions: monthlyImpressions.toLocaleString('en-IN'),
      clicks: monthlyClicks.toLocaleString('en-IN'),
      ordersGenerated: monthlyOrders.toLocaleString('en-IN'),
      grossRevenueInr: `₹${projectedRevenueInr.toLocaleString('en-IN')}`
    },
    unitEconomics: {
      projectedRoas: `${projectedRoas}x`,
      costPerAcquisitionInr: `₹${projectedCacInr}`,
      breakEvenRoas: `${breakEvenRoas}x`,
      profitMarginFactor: ((Number(projectedRoas) - 1.0) / Number(projectedRoas) * 100).toFixed(1) + '%'
    },
    pacingStatus: 'ON_TRACK',
    calculatedAt: new Date().toISOString()
  };
}

// 4. Algorithmic CPQL-Weighted Budget Rebalancer (Deterministic Shift)
function rebalanceBudgetsAlgorithmically(adsets = []) {
  if (!adsets || !adsets.length) {
    // Default fallback adsets for Smeram
    adsets = [
      { id: 'adset_smeram_hairoil', name: 'Hair Oil (Reels)', currentBudget: 1000, cpql: 92.5, leads: 14, qualRate: 0.78 },
      { id: 'adset_smeram_jointpain', name: 'Virali Thailam', currentBudget: 379, cpql: 145.0, leads: 4, qualRate: 0.50 },
      { id: 'adset_smeram_facepack', name: 'Ayurgold Facepack', currentBudget: 349, cpql: 110.0, leads: 6, qualRate: 0.66 },
      { id: 'adset_smeram_healthmix', name: 'Health Mix Nuts', currentBudget: 180, cpql: 175.0, leads: 2, qualRate: 0.33 }
    ];
  }

  const totalBudget = adsets.reduce((sum, a) => sum + (Number(a.currentBudget) || 0), 0);

  // Compute efficiency weight for each adset: Inverse of CPQL multiplied by qualRate
  const weighted = adsets.map(a => {
    const cpql = Math.max(10, Number(a.cpql || 150));
    const qualRate = Math.max(0.1, Number(a.qualRate || 0.5));
    const efficiencyWeight = (1000 / cpql) * (qualRate * 1.5);
    return { ...a, efficiencyWeight };
  });

  const totalWeight = weighted.reduce((sum, a) => sum + a.efficiencyWeight, 0);

  const rebalanced = weighted.map(a => {
    const share = a.efficiencyWeight / (totalWeight || 1);
    const newBudget = Math.round(totalBudget * share);
    const delta = newBudget - a.currentBudget;
    return {
      id: a.id,
      name: a.name,
      oldDailyBudgetInr: a.currentBudget,
      newDailyBudgetInr: newBudget,
      deltaInr: delta > 0 ? `+₹${delta}` : `-₹${Math.abs(delta)}`,
      reason: delta > 0
        ? `Superior CPQL (₹${a.cpql}) & high qualification rate (${(a.qualRate * 100).toFixed(0)}%). Shifted +₹${delta}.`
        : `High CPQL (₹${a.cpql}). Shifted funds to higher-converting adsets.`
    };
  });

  return {
    totalBudgetRebalancedInr: totalBudget,
    adsetCount: rebalanced.length,
    rebalancedAllocations: rebalanced,
    algorithm: 'Deterministic Inverse-CPQL Efficiency Weighting (Zero AI)',
    rebalancedAt: new Date().toISOString()
  };
}

module.exports = {
  COPY_FRAMEWORKS,
  PRODUCT_CATALOG_ATTRIBUTES,
  generateCopyTemplates,
  calculateCampaignHealthScore,
  predictRoasAndPacing,
  rebalanceBudgetsAlgorithmically
};
