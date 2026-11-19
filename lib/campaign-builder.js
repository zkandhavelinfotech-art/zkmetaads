// ZKMetaAds v1.1.0 3-Level Dynamic Campaign Builder Engine
// Implements Meta Ads Manager hierarchy: Level 1 Campaign -> Level 2 Ad Set -> Level 3 Ad
// Supports all 6 Meta Objectives, CBO/ABO toggles, and Dual Tenant profiles (Smeram & RTA).

const meta = require('./meta');
const db = require('../db');

// All 6 Official Meta Marketing Objectives
const META_OBJECTIVES = {
  OUTCOME_AWARENESS: {
    code: 'OUTCOME_AWARENESS',
    label: 'Awareness',
    purpose: 'Brand awareness, reach, and ad recall lift',
    recommendedFor: 'Top of funnel brand discovery'
  },
  OUTCOME_TRAFFIC: {
    code: 'OUTCOME_TRAFFIC',
    label: 'Traffic',
    purpose: 'Send people to website store, landing page, or app',
    recommendedFor: 'Website visitors & link clicks'
  },
  OUTCOME_ENGAGEMENT: {
    code: 'OUTCOME_ENGAGEMENT',
    label: 'Engagement',
    purpose: 'Messages (WhatsApp/Messenger/IG Direct), video views, page engagement',
    recommendedFor: 'Conversations & Click-to-WhatsApp'
  },
  OUTCOME_LEADS: {
    code: 'OUTCOME_LEADS',
    label: 'Leads',
    purpose: 'Generate high-intent qualified leads via Instant Forms, Messenger, or Phone calls',
    recommendedFor: 'Consultations, enrolments, enquiries (Primary Default)'
  },
  OUTCOME_APP_PROMOTION: {
    code: 'OUTCOME_APP_PROMOTION',
    label: 'App Promotion',
    purpose: 'App installs and in-app event actions',
    recommendedFor: 'Mobile app growth'
  },
  OUTCOME_SALES: {
    code: 'OUTCOME_SALES',
    label: 'Sales',
    purpose: 'Find people likely to purchase products or services (Catalog & Website)',
    recommendedFor: 'D2C E-Commerce & Product purchases'
  }
};

// Seeded 3-Level Hierarchy for Smeram & RTA
const DEFAULT_CAMPAIGN_TREES = {
  smeram: [
    {
      id: 'cmp_smeram_001',
      tenantId: 'smeram',
      name: 'SMERAM_D2C_NATURALS_ECOM_2026',
      objective: 'OUTCOME_SALES',
      objectiveLabel: 'Sales (D2C E-Commerce)',
      budgetStrategy: 'CBO', // Campaign Budget Optimization
      dailyBudgetInr: 1908,
      status: 'ACTIVE',
      currency: 'INR',
      destinationType: 'WEBSITE_STORE',
      destinationUrl: 'https://smeram-naturals.in/',
      createdAt: '2026-11-01T10:00:00.000Z',
      adsets: [
        {
          id: 'adset_smeram_hairoil',
          campaignId: 'cmp_smeram_001',
          name: 'ADSET_FEMALE_18_40_PAN_INDIA_HAIROIL',
          targeting: {
            geo: { country: 'IN', region: 'Pan-India (Tier 1 & 2)' },
            age: { min: 18, max: 40 },
            gender: 'FEMALE',
            interests: ['Hair Care', 'Ayurveda', 'Natural Products', 'Organic Beauty']
          },
          budgetControl: 'ABO_ALLOCATED',
          allocatedDailyBudgetInr: 1000,
          schedule: {
            dayparting: '18:00 - 22:00 IST',
            windowLabel: 'Peak Evening Reels'
          },
          placements: ['INSTAGRAM_REELS', 'INSTAGRAM_FEED', 'FACEBOOK_FEED'],
          status: 'ACTIVE',
          ads: [
            {
              id: 'ad_smeram_ho_01',
              adsetId: 'adset_smeram_hairoil',
              name: 'AD_HAIR_OIL_9X16_REELS_AI_VIDEO',
              format: 'VIDEO_VERTICAL_9_16',
              mediaUrl: '/img/smeram/product-hair-oil.jpg',
              headline: 'Smeram Naturals Hair Oil | 100% Herbal Siddha Double Boiled',
              primaryText: 'Experience natural hair growth & complete dandruff control. Rooted in tradition, inspired by nature. Free Shipping across India!',
              cta: 'ORDER_NOW',
              ctaLabel: 'Order Now',
              destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
              previewType: 'REELS_9_16',
              status: 'ACTIVE'
            }
          ]
        },
        {
          id: 'adset_smeram_jointpain',
          campaignId: 'cmp_smeram_001',
          name: 'ADSET_VIRALI_THAILAM_ORTHO_CARE',
          targeting: {
            geo: { country: 'IN', region: 'South & Western India' },
            age: { min: 25, max: 45 },
            gender: 'ALL',
            interests: ['Joint Pain Relief', 'Ayurvedic Medicine', 'Pain Management']
          },
          budgetControl: 'ABO_ALLOCATED',
          allocatedDailyBudgetInr: 379,
          schedule: {
            dayparting: '06:30 - 09:30 IST',
            windowLabel: 'Morning Health Routine'
          },
          placements: ['FACEBOOK_FEED', 'INSTAGRAM_FEED'],
          status: 'ACTIVE',
          ads: [
            {
              id: 'ad_smeram_jp_01',
              adsetId: 'adset_smeram_jointpain',
              name: 'AD_VIRALI_THAILAM_POSTER_1X1',
              format: 'IMAGE_SQUARE_1_1',
              mediaUrl: '/img/smeram/product-virali-thailam.jpg',
              headline: 'Virali Thailam Ortho Joint Pain Oil ₹379',
              primaryText: 'Traditional herbal formulation for rapid joint & muscle comfort. Made with natural botanical extracts.',
              cta: 'SHOP_NOW',
              ctaLabel: 'Shop Now',
              destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
              status: 'ACTIVE'
            }
          ]
        },
        {
          id: 'adset_smeram_facepack',
          campaignId: 'cmp_smeram_001',
          name: 'ADSET_AYURGOLD_FACEPACK_BEAUTY',
          targeting: {
            geo: { country: 'IN', region: 'Metro & Tier 1 Cities' },
            age: { min: 18, max: 35 },
            gender: 'FEMALE',
            interests: ['Skincare', 'Face Care', 'Glowing Skin', 'Natural Herbal']
          },
          budgetControl: 'ABO_ALLOCATED',
          allocatedDailyBudgetInr: 349,
          schedule: {
            dayparting: '12:00 - 15:30 IST',
            windowLabel: 'Afternoon Beauty Care'
          },
          placements: ['INSTAGRAM_STORIES', 'INSTAGRAM_REELS'],
          status: 'ACTIVE',
          ads: [
            {
              id: 'ad_smeram_fp_01',
              adsetId: 'adset_smeram_facepack',
              name: 'AD_AYURGOLD_FACEPACK_STORY',
              format: 'STORY_VERTICAL',
              mediaUrl: '/img/smeram/product-ayurgold-facepack.jpg',
              headline: 'Ayurgold Face Pack ₹349 | Natural Glow',
              primaryText: 'Enriched with Wild Turmeric, Red Sanders & Licorice. Pure natural nourishment for glowing skin.',
              cta: 'ORDER_NOW',
              ctaLabel: 'Order Now',
              destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
              status: 'ACTIVE'
            }
          ]
        },
        {
          id: 'adset_smeram_healthmix',
          campaignId: 'cmp_smeram_001',
          name: 'ADSET_HEALTH_MIX_NUTRITION',
          targeting: {
            geo: { country: 'IN', region: 'Pan-India' },
            age: { min: 22, max: 45 },
            gender: 'ALL',
            interests: ['Healthy Food', 'Millets', 'Nutritious Breakfast', 'Almonds']
          },
          budgetControl: 'ABO_ALLOCATED',
          allocatedDailyBudgetInr: 180,
          schedule: {
            dayparting: '07:00 - 10:00 IST',
            windowLabel: 'Breakfast & Nutrition'
          },
          placements: ['FACEBOOK_FEED', 'INSTAGRAM_FEED'],
          status: 'ACTIVE',
          ads: [
            {
              id: 'ad_smeram_hm_01',
              adsetId: 'adset_smeram_healthmix',
              name: 'AD_HEALTH_MIX_NUTS_FEED',
              format: 'IMAGE_SQUARE_1_1',
              mediaUrl: '/img/smeram/product-health-mix.jpg',
              headline: 'Health Mix with Nuts 450g ₹378',
              primaryText: 'Sprouted Ragi, Millets, Black Kavuni Rice & Roasted Almonds. Wholesome traditional health mix for the family.',
              cta: 'SHOP_NOW',
              ctaLabel: 'Shop Now',
              destinationUrl: 'https://smeram-naturals.in/product/health-mix',
              status: 'ACTIVE'
            }
          ]
        }
      ]
    }
  ],
  rta: [
    {
      id: 'cmp_rta_001',
      tenantId: 'rta',
      name: 'RTA_LEADS_CTWA_RECRUITMENT_FUNNEL',
      objective: 'OUTCOME_LEADS',
      objectiveLabel: 'Leads (Click-to-WhatsApp)',
      budgetStrategy: 'ABO',
      dailyBudgetInr: 1500,
      status: 'ACTIVE',
      currency: 'INR',
      destinationType: 'WHATSAPP_CHAT',
      destinationUrl: 'https://wa.me/917795783535',
      createdAt: '2026-09-01T10:00:00.000Z',
      adsets: [
        {
          id: 'adset_rta_freshers',
          campaignId: 'cmp_rta_001',
          name: 'ADSET_STREAM_A_FRESHERS_RECRUITMENT',
          targeting: {
            geo: { country: 'IN', region: 'India Tech Hubs' },
            age: { min: 20, max: 25 },
            gender: 'ALL',
            interests: ['HR Jobs', 'Campus Placement', 'Talent Acquisition']
          },
          budgetControl: 'ABO',
          allocatedDailyBudgetInr: 500,
          schedule: {
            dayparting: '09:00 - 21:00 IST',
            windowLabel: 'All Day Candidate Active'
          },
          placements: ['FACEBOOK_FEED', 'INSTAGRAM_REELS'],
          status: 'ACTIVE',
          ads: [
            {
              id: 'ad_rta_fr_01',
              adsetId: 'adset_rta_freshers',
              name: 'AD_FRESHER_HR_PRP_POSTER',
              format: 'IMAGE_SQUARE_1_1',
              mediaUrl: '/img/poster-smeram-catalog.svg',
              headline: 'Launch Your HR Career with RTA Professional Placement',
              primaryText: '100% Placement assistance. Hands-on ATS training & LinkedIn recruiting secrets.',
              cta: 'SEND_WHATSAPP_MESSAGE',
              ctaLabel: 'Send WhatsApp Message',
              destinationUrl: 'https://wa.me/917795783535?text=Hi%20RTA,%20I%20am%20interested%20in%20HR%20Fresher%20Placement',
              status: 'ACTIVE'
            }
          ]
        }
      ]
    }
  ]
};

// In-memory store initialized with defaults
const campaignStore = { ...DEFAULT_CAMPAIGN_TREES };

function getCampaignTree(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return campaignStore[tid] || campaignStore.smeram || [];
}

function getObjectives() {
  return Object.values(META_OBJECTIVES);
}

function createLevel1Campaign(payload = {}) {
  const tenantId = (payload.tenantId || 'smeram').toLowerCase();
  const id = `cmp_${tenantId}_${Date.now()}`;
  const objective = payload.objective || 'OUTCOME_LEADS';
  const objMeta = META_OBJECTIVES[objective] || META_OBJECTIVES.OUTCOME_LEADS;

  const newCampaign = {
    id,
    tenantId,
    name: payload.name || `NEW_CAMPAIGN_${Date.now()}`,
    objective,
    objectiveLabel: objMeta.label,
    budgetStrategy: payload.budgetStrategy || 'CBO',
    dailyBudgetInr: Number(payload.dailyBudgetInr || 1000),
    lifetimeBudgetInr: payload.lifetimeBudgetInr ? Number(payload.lifetimeBudgetInr) : null,
    status: payload.status || 'DRAFT',
    currency: 'INR',
    destinationType: payload.destinationType || (tenantId === 'smeram' ? 'WEBSITE_STORE' : 'WHATSAPP_CHAT'),
    destinationUrl: payload.destinationUrl || (tenantId === 'smeram' ? 'https://smeram-naturals.in/' : 'https://wa.me/917795783535'),
    createdAt: new Date().toISOString(),
    adsets: []
  };

  if (!campaignStore[tenantId]) {
    campaignStore[tenantId] = [];
  }
  campaignStore[tenantId].unshift(newCampaign);
  return newCampaign;
}

function createLevel2AdSet(campaignId, payload = {}) {
  let targetCampaign = null;
  for (const tid of Object.keys(campaignStore)) {
    const found = campaignStore[tid].find(c => c.id === campaignId);
    if (found) {
      targetCampaign = found;
      break;
    }
  }

  if (!targetCampaign) {
    throw new Error(`Parent Campaign not found: ${campaignId}`);
  }

  const id = `adset_${Date.now()}`;
  const newAdSet = {
    id,
    campaignId,
    name: payload.name || `ADSET_${Date.now()}`,
    targeting: payload.targeting || {
      geo: { country: 'IN', region: 'Pan-India' },
      age: { min: Number(payload.ageMin || 18), max: Number(payload.ageMax || 40) },
      gender: payload.gender || 'FEMALE',
      interests: payload.interests || ['Natural Beauty', 'E-Commerce']
    },
    budgetControl: payload.budgetControl || 'ABO_ALLOCATED',
    allocatedDailyBudgetInr: Number(payload.allocatedDailyBudgetInr || 500),
    schedule: {
      dayparting: payload.dayparting || '18:00 - 22:00 IST',
      windowLabel: payload.windowLabel || 'Peak Evening Window'
    },
    placements: payload.placements || ['INSTAGRAM_REELS', 'INSTAGRAM_FEED', 'FACEBOOK_FEED'],
    status: payload.status || 'DRAFT',
    ads: []
  };

  targetCampaign.adsets.push(newAdSet);
  return newAdSet;
}

function createLevel3Ad(adsetId, payload = {}) {
  let targetAdSet = null;
  for (const tid of Object.keys(campaignStore)) {
    for (const cmp of campaignStore[tid]) {
      const found = cmp.adsets.find(a => a.id === adsetId);
      if (found) {
        targetAdSet = found;
        break;
      }
    }
    if (targetAdSet) break;
  }

  if (!targetAdSet) {
    throw new Error(`Parent Ad Set not found: ${adsetId}`);
  }

  const id = `ad_${Date.now()}`;
  const newAd = {
    id,
    adsetId,
    name: payload.name || `AD_${Date.now()}`,
    format: payload.format || 'IMAGE_SQUARE_1_1',
    mediaUrl: payload.mediaUrl || '/img/smeram/product-hair-oil.jpg',
    headline: payload.headline || 'Exclusive Offer | Smeram Naturals',
    primaryText: payload.primaryText || 'Experience 100% natural goodness. Order now with free shipping.',
    cta: payload.cta || 'ORDER_NOW',
    ctaLabel: payload.ctaLabel || 'Order Now',
    destinationUrl: payload.destinationUrl || 'https://smeram-naturals.in/',
    previewType: payload.previewType || 'FEED_1_1',
    status: payload.status || 'DRAFT'
  };

  targetAdSet.ads.push(newAd);
  return newAd;
}

module.exports = {
  META_OBJECTIVES,
  getObjectives,
  getCampaignTree,
  createLevel1Campaign,
  createLevel2AdSet,
  createLevel3Ad
};
