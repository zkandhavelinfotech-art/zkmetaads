/**
 * Universal Meta Ads Best-Practice Campaign Setup & Analyzer
 * Applies across ALL clients (Smeram, Zkandhavel Infotech, Homecare, RTA, custom tenants).
 * Encodes Meta's recommended launch architecture for Sales / Purchases, CTWA, AI Video Traffic, and Catalog Retargeting.
 */

const CAMPAIGN_PRESETS = {
  NEW_PRODUCT_LAUNCH_SALES: {
    id: 'NEW_PRODUCT_LAUNCH_SALES',
    adSetTypeName: 'New Product Launch — Sales (Advantage+)',
    shortLabel: 'New Product Launch (Sales)',
    recommendedFor: 'Online shop purchases & new D2C product launches',
    campaign: {
      objective: 'OUTCOME_SALES',
      objectiveLabel: 'Sales',
      buyingType: 'AUCTION',
      specialAdCategories: ['NONE'],
      advantageCampaignBudget: true,
      bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
      bidStrategyLabel: 'Highest volume (automatic)',
      recommendedDailyBudgetInr: 1000,
      minLearningDays: 7,
    },
    adSet: {
      conversionLocation: 'WEBSITE',
      performanceGoal: 'OFFSITE_CONVERSIONS',
      performanceGoalLabel: 'Maximize number of Purchases',
      conversionEvent: 'PURCHASE',
      requiredPixelEvents: ['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'],
      requireConversionsApi: true,
      attributionSetting: '7_DAY_CLICK',
      supportedAttributionSettings: ['1_DAY_CLICK', '2_DAY_CLICK', '3_DAY_CLICK', '5_DAY_CLICK', '7_DAY_CLICK'],
      advantagePlusAudience: true,
      audienceMode: 'Broad (Advantage+ Audience with optional interest suggestions)',
      advantagePlusPlacements: true,
      placementsSummary: 'Facebook Reels, Instagram Reels, Feed, Stories',
    },
    ad: {
      format: '9:16 Vertical Video (AI Video)',
      aspectRatio: '9:16',
      minCreativeVariations: 2,
      maxCreativeVariations: 3,
      advantageCreativeEnhancements: {
        enabledCount: 6,
        totalCount: 8,
        expandImage: false,
        addMusic: false,
      },
      requireSpecificProductUrl: true,
      callToAction: 'SHOP_NOW',
      callToActionLabel: 'Shop Now',
      utmTrackingRecommended: true,
      catalogConnectedRecommended: true,
    },
    proTips: [
      'Run for at least 3-5 days without major edits to let the learning phase stabilize.',
      'Start with a sustainable daily budget (at least 20-30x your target Cost per Purchase for 7 days).',
      'Install Conversions API alongside Meta Pixel for stronger Purchase attribution.',
      'After 50 purchases in 7 days, test an Advantage+ Shopping Campaign for scaling.',
    ],
  },

  CTWA_WHATSAPP_CONVERSATIONS: {
    id: 'CTWA_WHATSAPP_CONVERSATIONS',
    adSetTypeName: 'Click-to-WhatsApp Conversations (CTWA)',
    shortLabel: 'WhatsApp Lead / Chat (CTWA)',
    recommendedFor: 'Service businesses, B2B enquiries & WhatsApp Auto-Chatbot funnels',
    campaign: {
      objective: 'OUTCOME_ENGAGEMENT',
      objectiveLabel: 'Engagement',
      buyingType: 'AUCTION',
      specialAdCategories: ['NONE'],
      advantageCampaignBudget: true,
      bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
      bidStrategyLabel: 'Highest volume (automatic)',
      recommendedDailyBudgetInr: 500,
      minLearningDays: 7,
    },
    adSet: {
      conversionLocation: 'WHATSAPP',
      performanceGoal: 'CONVERSATIONS',
      performanceGoalLabel: 'Maximize number of conversations',
      conversionEvent: 'MESSAGING_CONVERSATION_STARTED_7D',
      requiredPixelEvents: [],
      requireConversionsApi: true,
      attributionSetting: '7_DAY_CLICK',
      supportedAttributionSettings: ['1_DAY_CLICK', '7_DAY_CLICK'],
      advantagePlusAudience: true,
      audienceMode: 'Broad / City-targeted Advantage+ Audience',
      advantagePlusPlacements: true,
      placementsSummary: 'Facebook Feed, Instagram Feed, Facebook Reels, Instagram Reels, Stories',
    },
    ad: {
      format: '9:16 Vertical Video or 1:1 Feed Card',
      aspectRatio: '9:16',
      minCreativeVariations: 2,
      maxCreativeVariations: 3,
      advantageCreativeEnhancements: {
        enabledCount: 6,
        totalCount: 8,
        expandImage: false,
        addMusic: false,
      },
      requireSpecificProductUrl: false,
      callToAction: 'SEND_WHATSAPP_MESSAGE',
      callToActionLabel: 'Send WhatsApp Message',
      utmTrackingRecommended: false,
      catalogConnectedRecommended: false,
    },
    proTips: [
      'Attach 2-4 WhatsApp Icebreaker buttons matching your Auto-Chatbot workflows.',
      'Keep Advantage+ Placements on so vertical Reels and Stories deliver smoothly.',
    ],
  },

  TRAFFIC_AI_VIDEO_AWARENESS: {
    id: 'TRAFFIC_AI_VIDEO_AWARENESS',
    adSetTypeName: 'AI Video Traffic & Warm-Up',
    shortLabel: 'AI Video Traffic',
    recommendedFor: 'Top-of-funnel video views & product page visits (switch to Sales for Purchases)',
    campaign: {
      objective: 'OUTCOME_TRAFFIC',
      objectiveLabel: 'Traffic',
      buyingType: 'AUCTION',
      specialAdCategories: ['NONE'],
      advantageCampaignBudget: true,
      bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
      bidStrategyLabel: 'Highest volume (automatic)',
      recommendedDailyBudgetInr: 500,
      minLearningDays: 5,
    },
    adSet: {
      conversionLocation: 'WEBSITE',
      performanceGoal: 'LANDING_PAGE_VIEWS',
      performanceGoalLabel: 'Maximize landing page views',
      conversionEvent: 'VIEW_CONTENT',
      requiredPixelEvents: ['ViewContent'],
      requireConversionsApi: false,
      attributionSetting: '1_DAY_CLICK',
      supportedAttributionSettings: ['1_DAY_CLICK', '7_DAY_CLICK'],
      advantagePlusAudience: true,
      audienceMode: 'Broad (Advantage+ Audience)',
      advantagePlusPlacements: true,
      placementsSummary: 'Facebook Reels, Instagram Reels, Feed, Stories',
    },
    ad: {
      format: '9:16 Vertical Video (AI Video)',
      aspectRatio: '9:16',
      minCreativeVariations: 2,
      maxCreativeVariations: 3,
      advantageCreativeEnhancements: {
        enabledCount: 6,
        totalCount: 8,
        expandImage: false,
        addMusic: false,
      },
      requireSpecificProductUrl: true,
      callToAction: 'LEARN_MORE',
      callToActionLabel: 'Learn More',
      utmTrackingRecommended: true,
      catalogConnectedRecommended: false,
    },
    proTips: [
      'If your goal is online purchases, upgrade Objective from Traffic to Sales (Purchase optimization).',
      'Keep Expand image and Add music OFF for AI video creatives.',
    ],
  },

  RETARGETING_CATALOG_SALES: {
    id: 'RETARGETING_CATALOG_SALES',
    adSetTypeName: 'Dynamic Catalog & Retargeting (Sales)',
    shortLabel: 'Catalog Retargeting (Sales)',
    recommendedFor: 'Cart abandoners & product viewers (after Pixel ViewContent/AddToCart volume)',
    campaign: {
      objective: 'OUTCOME_SALES',
      objectiveLabel: 'Sales',
      buyingType: 'AUCTION',
      specialAdCategories: ['NONE'],
      advantageCampaignBudget: true,
      bidStrategy: 'LOWEST_COST_WITHOUT_CAP',
      bidStrategyLabel: 'Highest volume (automatic)',
      recommendedDailyBudgetInr: 750,
      minLearningDays: 7,
    },
    adSet: {
      conversionLocation: 'WEBSITE',
      performanceGoal: 'OFFSITE_CONVERSIONS',
      performanceGoalLabel: 'Maximize number of Purchases',
      conversionEvent: 'PURCHASE',
      requiredPixelEvents: ['ViewContent', 'AddToCart', 'InitiateCheckout', 'Purchase'],
      requireConversionsApi: true,
      attributionSetting: '7_DAY_CLICK',
      supportedAttributionSettings: ['1_DAY_CLICK', '2_DAY_CLICK', '3_DAY_CLICK', '5_DAY_CLICK', '7_DAY_CLICK'],
      advantagePlusAudience: true,
      audienceMode: 'Catalog Retargeting + Advantage+ Audience',
      advantagePlusPlacements: true,
      placementsSummary: 'Advantage+ Placements (All Reels, Feed, Stories)',
    },
    ad: {
      format: 'Dynamic Product Catalog + 9:16 Video',
      aspectRatio: '9:16',
      minCreativeVariations: 2,
      maxCreativeVariations: 3,
      advantageCreativeEnhancements: {
        enabledCount: 6,
        totalCount: 8,
        expandImage: false,
        addMusic: false,
      },
      requireSpecificProductUrl: true,
      callToAction: 'SHOP_NOW',
      callToActionLabel: 'Shop Now',
      utmTrackingRecommended: true,
      catalogConnectedRecommended: true,
    },
    proTips: [
      'Connect your Meta Product Catalog and ensure ViewContent + AddToCart + Purchase match catalog IDs.',
    ],
  },
};

function listPresets() {
  return Object.values(CAMPAIGN_PRESETS);
}

function getPreset(presetId = 'NEW_PRODUCT_LAUNCH_SALES') {
  return CAMPAIGN_PRESETS[String(presetId || '').toUpperCase()] || CAMPAIGN_PRESETS.NEW_PRODUCT_LAUNCH_SALES;
}

function isHomepageUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return true;
  try {
    const u = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    const p = u.pathname.replace(/\/+$/, '');
    return p === '' || p === '/';
  } catch (_) {
    return false;
  }
}

function normalizeObjectiveCode(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (s.includes('SALE') || s === 'CONVERSIONS') return 'OUTCOME_SALES';
  if (s.includes('TRAFFIC') || s === 'LINK_CLICKS') return 'OUTCOME_TRAFFIC';
  if (s.includes('ENGAGEMENT') || s.includes('MESSAGE') || s.includes('WHATSAPP')) return 'OUTCOME_ENGAGEMENT';
  if (s.includes('LEAD')) return 'OUTCOME_LEADS';
  return s || 'OUTCOME_TRAFFIC';
}

/**
 * Analyze any synced Meta campaign or local draft campaign against Meta best practices.
 */
function analyzeCampaignBestPractices(campaign = {}, options = {}) {
  const intent = String(options.goalType || campaign.presetId || '').toUpperCase();
  const nameLower = String(campaign.name || campaign.campaignName || '').toLowerCase();
  const objective = normalizeObjectiveCode(campaign.objective);
  const dailyBudget = Number(campaign.dailyBudgetInr ?? campaign.dailyBudget ?? (Number(campaign.daily_budget || 0) / 100) ?? 0);
  const adSets = Array.isArray(campaign.adSets) ? campaign.adSets : (Array.isArray(campaign.adsets) ? campaign.adsets : []);
  const firstAdSet = adSets[0] || {};
  const adsList = Array.isArray(campaign.ads) ? campaign.ads : [];
  const firstAd = adsList[0] || {};

  const conversionLocation = String(
    campaign.conversionLocation || firstAdSet.destination_type || (campaign.adDestination === 'click_to_whatsapp' ? 'WHATSAPP' : 'WEBSITE')
  ).toUpperCase();

  const isCtwa = conversionLocation === 'WHATSAPP' || objective === 'OUTCOME_ENGAGEMENT' || intent === 'CTWA_WHATSAPP_CONVERSATIONS';
  const expectsEcommerceSales = !isCtwa && (
    intent === 'NEW_PRODUCT_LAUNCH_SALES' ||
    intent === 'RETARGETING_CATALOG_SALES' ||
    nameLower.includes('ai video') ||
    nameLower.includes('traffic') ||
    nameLower.includes('sales') ||
    nameLower.includes('launch') ||
    nameLower.includes('product') ||
    conversionLocation === 'WEBSITE'
  );

  const issues = [];
  const checklist = [];
  let score = 100;

  // 1. Objective check
  if (expectsEcommerceSales && objective !== 'OUTCOME_SALES') {
    score -= 18;
    issues.push({
      severity: 'high',
      level: 'Campaign',
      field: 'objective',
      title: `Objective is "${campaign.objective || 'Traffic'}" instead of "Sales"`,
      detail: 'For online shop purchases and new product launches, Meta recommends Objective: Sales optimized for Purchases rather than Traffic.',
      autoFix: { objective: 'OUTCOME_SALES', objectiveLabel: 'Sales', performanceGoal: 'OFFSITE_CONVERSIONS', conversionEvent: 'PURCHASE' },
    });
    checklist.push({ item: 'Campaign Objective: Sales', ok: false });
  } else {
    checklist.push({ item: `Campaign Objective: ${isCtwa ? 'Engagement (CTWA)' : 'Sales'}`, ok: true });
  }

  // 2. Budget & CBO + Bid strategy
  const hasCbo = Boolean(campaign.advantageCampaignBudget ?? (dailyBudget > 0 && !firstAdSet.daily_budget));
  const bidStrategy = String(campaign.bidStrategy || campaign.bid_strategy || 'LOWEST_COST_WITHOUT_CAP').toUpperCase();
  if (!hasCbo || dailyBudget < 300) {
    score -= 8;
    issues.push({
      severity: 'medium',
      level: 'Campaign',
      field: 'budget',
      title: 'Enable Advantage+ Campaign Budget (CBO) with sustainable 7-day budget',
      detail: 'Set Advantage+ Campaign Budget ON with Highest Volume bid strategy (no cost cap at launch) and sustainable daily budget (e.g., ₹1,000/day).',
      autoFix: { advantageCampaignBudget: true, bidStrategy: 'LOWEST_COST_WITHOUT_CAP', dailyBudgetInr: Math.max(dailyBudget || 0, 1000) },
    });
    checklist.push({ item: 'Advantage+ Campaign Budget (CBO) + Highest Volume', ok: false });
  } else {
    checklist.push({ item: `Advantage+ Campaign Budget (₹${dailyBudget}/day, ${bidStrategy})`, ok: true });
  }

  // 3. Conversion location + Purchase event + Attribution
  const optGoal = String(campaign.performanceGoal || firstAdSet.optimization_goal || '').toUpperCase();
  const customEvent = String(campaign.conversionEvent || firstAdSet.promoted_object?.custom_event_type || '').toUpperCase();
  if (expectsEcommerceSales && (optGoal !== 'OFFSITE_CONVERSIONS' || (customEvent && customEvent !== 'PURCHASE'))) {
    score -= 12;
    issues.push({
      severity: 'high',
      level: 'Ad Set',
      field: 'conversionEvent',
      title: 'Optimize Ad Set for Website > Pixel > Purchase event',
      detail: 'Ensure Conversion Location is Website, Performance Goal is Maximize number of Purchases, Pixel + Conversions API are active, and Attribution is 7-day click.',
      autoFix: { conversionLocation: 'WEBSITE', performanceGoal: 'OFFSITE_CONVERSIONS', conversionEvent: 'PURCHASE', attributionSetting: '7_DAY_CLICK' },
    });
    checklist.push({ item: 'Website > Pixel > Purchase (7-day click)', ok: false });
  } else {
    checklist.push({ item: isCtwa ? 'WhatsApp Conversations Goal' : 'Website > Pixel > Purchase', ok: true });
  }

  // 4. Advantage+ Audience & Advantage+ Placements
  const targeting = firstAdSet.targeting || {};
  const hasRestrictedPlacements = Boolean(
    targeting.publisher_platforms &&
    Array.isArray(targeting.publisher_platforms) &&
    targeting.publisher_platforms.length > 0 &&
    (!targeting.publisher_platforms.includes('instagram') || !targeting.publisher_platforms.includes('facebook'))
  );
  if (hasRestrictedPlacements || campaign.advantagePlusPlacements === false) {
    score -= 10;
    issues.push({
      severity: 'high',
      level: 'Ad Set',
      field: 'placements',
      title: 'Enable Advantage+ Placements (fixes Instagram Reels delivery)',
      detail: 'Restricting placements hurts Reels delivery. Use Advantage+ Placements so 9:16 AI Video runs across Facebook Reels, Instagram Reels, Feed, and Stories.',
      autoFix: { advantagePlusPlacements: true },
    });
    checklist.push({ item: 'Advantage+ Placements (FB & IG Reels)', ok: false });
  } else {
    checklist.push({ item: 'Advantage+ Placements Enabled', ok: true });
  }

  const narrowTargeting = Boolean(targeting.flexible_spec && targeting.flexible_spec.length > 2);
  if (narrowTargeting || campaign.advantagePlusAudience === false) {
    score -= 6;
    issues.push({
      severity: 'medium',
      level: 'Ad Set',
      field: 'audience',
      title: 'Use Broad Advantage+ Audience at launch',
      detail: 'Avoid narrow interest stacking at launch; keep Advantage+ Audience broad with optional light suggestions.',
      autoFix: { advantagePlusAudience: true },
    });
    checklist.push({ item: 'Advantage+ Audience (Broad)', ok: false });
  } else {
    checklist.push({ item: 'Advantage+ Audience (Broad)', ok: true });
  }

  // 5. Ad Creative: Destination URL, CTA, 9:16 Video, 6/8 Enhancements (Expand image & Add music OFF)
  const destUrl = campaign.destinationUrl || campaign.landingPageUrl || firstAd.creative?.object_story_spec?.link_data?.link || firstAd.creative?.object_story_spec?.video_data?.call_to_action?.value?.link || '';
  if (expectsEcommerceSales && isHomepageUrl(destUrl)) {
    score -= 8;
    issues.push({
      severity: 'medium',
      level: 'Ad',
      field: 'destinationUrl',
      title: 'Send traffic to a specific product page URL (not homepage)',
      detail: 'Directing users to the specific product page reduces purchase friction and improves conversion rate.',
      autoFix: { requireSpecificProductUrl: true },
    });
    checklist.push({ item: 'Specific Product Page URL (with UTMs)', ok: false });
  } else {
    checklist.push({ item: 'Destination URL Configured', ok: true });
  }

  const cta = String(campaign.callToAction || firstAd.creative?.object_story_spec?.video_data?.call_to_action?.type || firstAd.creative?.object_story_spec?.link_data?.call_to_action?.type || '').toUpperCase();
  if (expectsEcommerceSales && cta && cta !== 'SHOP_NOW') {
    score -= 5;
    issues.push({
      severity: 'medium',
      level: 'Ad',
      field: 'callToAction',
      title: `Change Call to Action from "${cta}" to "Shop Now"`,
      detail: 'Use SHOP_NOW for purchase-optimized campaigns.',
      autoFix: { callToAction: 'SHOP_NOW' },
    });
    checklist.push({ item: 'Call to Action: Shop Now', ok: false });
  } else {
    checklist.push({ item: `Call to Action: ${cta || (isCtwa ? 'SEND_WHATSAPP_MESSAGE' : 'SHOP_NOW')}`, ok: true });
  }

  const enh = campaign.advantageCreativeEnhancements || {};
  if (enh.expandImage === true || enh.addMusic === true) {
    score -= 5;
    issues.push({
      severity: 'medium',
      level: 'Ad',
      field: 'advantageCreativeEnhancements',
      title: 'Turn OFF "Expand image" and "Add music" in Advantage+ Creative',
      detail: 'Keep 6 of 8 Advantage+ creative enhancements ON and leave Expand image and Add music OFF for AI Video ads.',
      autoFix: { advantageCreativeEnhancements: { enabledCount: 6, totalCount: 8, expandImage: false, addMusic: false } },
    });
    checklist.push({ item: 'Advantage+ Creative (6/8 ON, Expand/Music OFF)', ok: false });
  } else {
    checklist.push({ item: 'Advantage+ Creative (Expand Image & Music OFF)', ok: true });
  }

  score = Math.max(0, Math.min(100, score));
  const grade = score >= 90 ? 'OPTIMAL' : score >= 75 ? 'NEEDS_TUNING' : 'CRITICAL';

  return {
    score,
    grade,
    recommendedPresetId: isCtwa ? 'CTWA_WHATSAPP_CONVERSATIONS' : 'NEW_PRODUCT_LAUNCH_SALES',
    issues,
    checklist,
    summary: issues.length
      ? `${issues.length} optimization(s) found to raise campaign score from ${score}/100 to 100/100.`
      : 'Campaign matches Meta Best-Practice setup (100/100).',
  };
}

/**
 * Apply a named Best-Practice preset to any client campaign/draft.
 */
function applyBestPracticePreset(campaign = {}, presetId = 'NEW_PRODUCT_LAUNCH_SALES', overrides = {}) {
  const preset = getPreset(presetId);
  const updated = {
    ...campaign,
    presetId: preset.id,
    adSetTypeName: preset.adSetTypeName,
    objective: overrides.objective || preset.campaign.objective,
    objectiveLabel: preset.campaign.objectiveLabel,
    buyingType: preset.campaign.buyingType,
    specialAdCategories: preset.campaign.specialAdCategories,
    advantageCampaignBudget: preset.campaign.advantageCampaignBudget,
    bidStrategy: preset.campaign.bidStrategy,
    dailyBudgetInr: Number(overrides.dailyBudgetInr || campaign.dailyBudgetInr || campaign.dailyBudget || preset.campaign.recommendedDailyBudgetInr),
    dailyBudget: Number(overrides.dailyBudgetInr || campaign.dailyBudgetInr || campaign.dailyBudget || preset.campaign.recommendedDailyBudgetInr),
    conversionLocation: overrides.conversionLocation || preset.adSet.conversionLocation,
    performanceGoal: overrides.performanceGoal || preset.adSet.performanceGoal,
    conversionEvent: overrides.conversionEvent || preset.adSet.conversionEvent,
    attributionSetting: overrides.attributionSetting || preset.adSet.attributionSetting,
    advantagePlusAudience: preset.adSet.advantagePlusAudience,
    advantagePlusPlacements: preset.adSet.advantagePlusPlacements,
    format: preset.ad.format,
    aspectRatio: preset.ad.aspectRatio,
    advantageCreativeEnhancements: { ...preset.ad.advantageCreativeEnhancements },
    callToAction: overrides.callToAction || preset.ad.callToAction,
    destinationUrl: overrides.destinationUrl || campaign.destinationUrl || campaign.landingPageUrl || '',
    updatedAt: new Date().toISOString(),
  };

  updated.audit = analyzeCampaignBestPractices(updated, { goalType: preset.id });
  return updated;
}

module.exports = {
  CAMPAIGN_PRESETS,
  listPresets,
  getPreset,
  analyzeCampaignBestPractices,
  applyBestPracticePreset,
};
