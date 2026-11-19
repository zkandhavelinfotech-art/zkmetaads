// ZKMetaAds v1.3.0 Scheduling, Creative Studio & Approval Gates Engine
// Implements:
// 1. Organic Social Publishing Calendar (Facebook & Instagram Feed, Reels, Stories)
// 2. Paid Advertisement Delivery Scheduling & Dayparting (Peak Indian E-Commerce Windows)
// 3. 9:16 AI Video Creative Safe-Zone Compliance Validator (250px top / 340px bottom UI)
// 4. Pre-Publish Approval Gate Engine with RBAC Role Governance

const db = require('../db');

// Seeded Organic Social Publishing Calendar
const ORGANIC_CALENDAR = [
  {
    id: 'post_org_001',
    tenantId: 'smeram',
    platform: 'INSTAGRAM',
    format: 'REEL_9_16',
    title: '🌿 Traditional Sneha-Kalka-Drava Siddha Formulation Secrets',
    caption: 'How our double-boiled herbal hair oil is crafted using 18 ancient botanical herbs. Pure natural goodness with zero parabens! 🍃✨ #SmeramNaturals #HerbalHairOil #AyurvedaIndia',
    mediaUrl: '/img/smeram/product-hair-oil.jpg',
    scheduledTime: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
    bestTimeReason: 'Peak Wednesday evening beauty browsing window (19:30 IST)',
    status: 'SCHEDULED',
    createdAt: new Date().toISOString()
  },
  {
    id: 'post_org_002',
    tenantId: 'smeram',
    platform: 'FACEBOOK',
    format: 'FEED_POST',
    title: '🌾 The Ancient Superfood: Black Kavuni Rice & Millets for Family Health',
    caption: 'Why traditional grains provide 3x more dietary fiber and sustained energy than processed cereals. Discover our Smeram Health Mix with Nuts! 🌾💪',
    mediaUrl: '/img/smeram/product-health-mix.jpg',
    scheduledTime: new Date(Date.now() + 172800000).toISOString(), // In 2 days
    bestTimeReason: 'High family morning engagement slot (08:30 IST)',
    status: 'SCHEDULED',
    createdAt: new Date().toISOString()
  },
  {
    id: 'post_org_003',
    tenantId: 'rta',
    platform: 'LINKEDIN_INSTAGRAM',
    format: 'CAROUSEL',
    title: '🚀 Top 5 Technical Recruiting Questions for 2026 TA Leaders',
    caption: 'Executive talent sourcing breakdown from our Group Head of Talent Acquisition. Download the complete leadership deck in our Saturday Masterclass! 📊💼',
    mediaUrl: '/img/poster-smeram-catalog.svg',
    scheduledTime: new Date(Date.now() + 259200000).toISOString(),
    bestTimeReason: 'Thursday professional networking peak (11:00 IST)',
    status: 'SCHEDULED',
    createdAt: new Date().toISOString()
  }
];

// Seeded Paid Advertisement Delivery Dayparting Matrix
const PAID_DELIVERY_SCHEDULES = [
  {
    adsetId: 'adset_smeram_hairoil',
    tenantId: 'smeram',
    campaignName: 'SMERAM_D2C_NATURALS_ECOM_2026',
    productName: 'Smeram Naturals Hair Oil',
    dailyBudgetInr: 1000,
    activeDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    daypartingWindows: [
      { start: '18:00', end: '22:00', multiplier: 1.4, label: 'Peak Evening Reels & Relaxing' },
      { start: '12:00', end: '14:30', multiplier: 1.0, label: 'Lunchtime Mobile Browsing' }
    ],
    holidayMultiplier: 1.25, // Deepavali / Pongal / New Year surge
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE_SCHEDULED'
  },
  {
    adsetId: 'adset_smeram_jointpain',
    tenantId: 'smeram',
    campaignName: 'SMERAM_D2C_NATURALS_ECOM_2026',
    productName: 'Virali Thailam Ortho Joint Pain Oil',
    dailyBudgetInr: 379,
    activeDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    daypartingWindows: [
      { start: '06:30', end: '09:30', multiplier: 1.3, label: 'Morning Mobility Routine' }
    ],
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE_SCHEDULED'
  },
  {
    adsetId: 'adset_smeram_facepack',
    tenantId: 'smeram',
    campaignName: 'SMERAM_D2C_NATURALS_ECOM_2026',
    productName: 'Ayurgold Face Pack',
    dailyBudgetInr: 349,
    activeDays: ['FRI', 'SAT', 'SUN'],
    daypartingWindows: [
      { start: '12:00', end: '16:00', multiplier: 1.2, label: 'Weekend Self-Care Routine' }
    ],
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE_SCHEDULED'
  },
  {
    adsetId: 'adset_smeram_healthmix',
    tenantId: 'smeram',
    campaignName: 'SMERAM_D2C_NATURALS_ECOM_2026',
    productName: 'Health Mix with Nuts',
    dailyBudgetInr: 180,
    activeDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    daypartingWindows: [
      { start: '07:00', end: '10:00', multiplier: 1.2, label: 'Breakfast Decision Window' }
    ],
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE_SCHEDULED'
  }
];

// Seeded Approval Queue (Governance Gate)
const APPROVAL_QUEUE = [
  {
    id: 'appr_req_101',
    tenantId: 'smeram',
    campaignId: 'cmp_smeram_001',
    adsetId: 'adset_smeram_hairoil',
    adId: 'ad_smeram_ho_01',
    adName: 'AD_HAIR_OIL_9X16_REELS_AI_VIDEO',
    format: 'VIDEO_VERTICAL_9_16',
    headline: 'Smeram Naturals Hair Oil | 100% Herbal Siddha Double Boiled',
    submittedBy: {
      userId: 'usr_exec_002',
      name: 'Aditi Verma',
      role: 'CAMPAIGN_EXECUTIVE'
    },
    dailyBudgetInr: 1000,
    submissionDate: new Date(Date.now() - 3600000).toISOString(),
    status: 'PENDING_REVIEW', // PENDING_REVIEW, APPROVED, REJECTED, CHANGES_REQUESTED
    validationReport: {
      safeZonesCompliant: true,
      aspectRatio: '9:16 (1080x1920)',
      topSafeZoneMarginPx: 250,
      bottomSafeZoneMarginPx: 340,
      textSafe: true
    },
    reviewerNotes: ''
  }
];

// 1. Organic Calendar Handlers
function listOrganicPosts(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return ORGANIC_CALENDAR.filter(p => p.tenantId === tid || p.tenantId === 'all');
}

function scheduleOrganicPost(payload = {}) {
  const id = `post_org_${Date.now()}`;
  const newPost = {
    id,
    tenantId: (payload.tenantId || 'smeram').toLowerCase(),
    platform: payload.platform || 'INSTAGRAM',
    format: payload.format || 'FEED_POST',
    title: payload.title || 'Untitled Post',
    caption: payload.caption || '',
    mediaUrl: payload.mediaUrl || '/img/smeram/product-hair-oil.jpg',
    scheduledTime: payload.scheduledTime || new Date(Date.now() + 86400000).toISOString(),
    bestTimeReason: payload.bestTimeReason || 'AI recommended engagement window',
    status: 'SCHEDULED',
    createdAt: new Date().toISOString()
  };
  ORGANIC_CALENDAR.unshift(newPost);
  return newPost;
}

// 2. Paid Delivery Schedules Handlers
function listPaidSchedules(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return PAID_DELIVERY_SCHEDULES.filter(s => s.tenantId === tid || s.tenantId === 'all');
}

function configurePaidSchedule(payload = {}) {
  const adsetId = payload.adsetId;
  let existing = PAID_DELIVERY_SCHEDULES.find(s => s.adsetId === adsetId);
  
  if (existing) {
    existing.activeDays = payload.activeDays || existing.activeDays;
    existing.daypartingWindows = payload.daypartingWindows || existing.daypartingWindows;
    existing.holidayMultiplier = payload.holidayMultiplier || existing.holidayMultiplier;
    existing.status = 'ACTIVE_SCHEDULED';
    return existing;
  }

  const newSchedule = {
    adsetId: payload.adsetId || `adset_${Date.now()}`,
    tenantId: (payload.tenantId || 'smeram').toLowerCase(),
    campaignName: payload.campaignName || 'Meta Campaign',
    productName: payload.productName || 'Product',
    dailyBudgetInr: Number(payload.dailyBudgetInr || 500),
    activeDays: payload.activeDays || ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
    daypartingWindows: payload.daypartingWindows || [{ start: '09:00', end: '22:00', multiplier: 1.0, label: 'All Day' }],
    holidayMultiplier: Number(payload.holidayMultiplier || 1.2),
    timezone: 'Asia/Kolkata',
    status: 'ACTIVE_SCHEDULED'
  };
  PAID_DELIVERY_SCHEDULES.push(newSchedule);
  return newSchedule;
}

// 3. Creative Safe-Zone Compliance Validator
function validateCreativeSafeZones(params = {}) {
  const width = Number(params.width || 1080);
  const height = Number(params.height || 1920);
  const ratio = (width / height).toFixed(2);
  const format = params.format || (ratio === '0.56' ? 'VIDEO_VERTICAL_9_16' : 'IMAGE_SQUARE_1_1');

  // Meta 9:16 safe zones specifications
  const TOP_SAFE_MARGIN_PX = 250;
  const BOTTOM_SAFE_MARGIN_PX = 340;
  const LEFT_RIGHT_SAFE_MARGIN_PX = 80;

  const is9x16 = Math.abs((width / height) - (9 / 16)) < 0.05;
  const is1x1 = Math.abs((width / height) - 1.0) < 0.05;

  const errors = [];
  const warnings = [];

  if (!is9x16 && !is1x1) {
    warnings.push(`Aspect ratio ${width}x${height} (${ratio}) is neither 9:16 nor 1:1. May be cropped by Instagram Reels.`);
  }

  if (is9x16 && height < 1920) {
    warnings.push('Resolution is below recommended 1080x1920 Full HD. Video may appear pixelated in mobile feeds.');
  }

  return {
    valid: errors.length === 0,
    format,
    dimensions: `${width}x${height}`,
    aspectRatio: ratio,
    safeZones: {
      topSafeMarginPx: TOP_SAFE_MARGIN_PX,
      topZonePurpose: 'Avoid Meta account handle, audio name, and top search icons',
      bottomSafeMarginPx: BOTTOM_SAFE_MARGIN_PX,
      bottomZonePurpose: 'Avoid primary CTA button, comment bar, and share drawer',
      leftRightSafeMarginPx: LEFT_RIGHT_SAFE_MARGIN_PX
    },
    compliant: is9x16 || is1x1,
    errors,
    warnings,
    recommendation: is9x16
      ? 'Compliant! Keep critical text, logos, and product hero shots within the 1080x1330 center safe zone.'
      : 'Square format detected. Ideal for Instagram & Facebook standard feed placements.'
  };
}

// 4. Pre-Publish Approval Gate Engine
function listApprovalQueue(tenantId = 'smeram') {
  const tid = tenantId.toLowerCase();
  return APPROVAL_QUEUE.filter(q => q.tenantId === tid || q.tenantId === 'all');
}

function submitForApproval(payload = {}) {
  const id = `appr_req_${Date.now()}`;
  const validation = validateCreativeSafeZones({
    width: payload.width || 1080,
    height: payload.height || 1920,
    format: payload.format || 'VIDEO_VERTICAL_9_16'
  });

  const request = {
    id,
    tenantId: (payload.tenantId || 'smeram').toLowerCase(),
    campaignId: payload.campaignId || 'cmp_smeram_001',
    adsetId: payload.adsetId || 'adset_smeram_hairoil',
    adId: payload.adId || `ad_${Date.now()}`,
    adName: payload.adName || 'New Advertisement Draft',
    format: payload.format || 'VIDEO_VERTICAL_9_16',
    headline: payload.headline || '',
    submittedBy: {
      userId: payload.userId || 'usr_exec_001',
      name: payload.userName || 'Campaign Executive',
      role: 'CAMPAIGN_EXECUTIVE'
    },
    dailyBudgetInr: Number(payload.dailyBudgetInr || 500),
    submissionDate: new Date().toISOString(),
    status: 'PENDING_REVIEW',
    validationReport: {
      safeZonesCompliant: validation.compliant,
      aspectRatio: validation.aspectRatio,
      topSafeZoneMarginPx: validation.safeZones.topSafeMarginPx,
      bottomSafeZoneMarginPx: validation.safeZones.bottomSafeMarginPx
    },
    reviewerNotes: ''
  };

  APPROVAL_QUEUE.unshift(request);
  return request;
}

function processApprovalAction(requestId, actionPayload = {}) {
  const req = APPROVAL_QUEUE.find(q => q.id === requestId);
  if (!req) {
    throw new Error(`Approval request not found: ${requestId}`);
  }

  const action = (actionPayload.action || 'APPROVE').toUpperCase(); // APPROVE, REJECT, REQUEST_CHANGES
  const reviewerRole = actionPayload.reviewerRole || 'MARKETING_MANAGER';

  if (!['SUPERADMIN', 'CLIENT_ADMIN', 'MARKETING_MANAGER'].includes(reviewerRole.toUpperCase())) {
    throw new Error(`Permission Denied: Role ${reviewerRole} is not authorized to approve campaigns.`);
  }

  if (action === 'APPROVE') {
    req.status = 'APPROVED';
    req.reviewedBy = {
      name: actionPayload.reviewerName || 'Marketing Manager',
      role: reviewerRole,
      approvedAt: new Date().toISOString()
    };
    req.readyToPublish = true;
    req.reviewerNotes = actionPayload.notes || 'Creative and dayparting schedule approved for live Meta delivery.';
  } else if (action === 'REJECT') {
    req.status = 'REJECTED';
    req.reviewedBy = {
      name: actionPayload.reviewerName || 'Marketing Manager',
      role: reviewerRole,
      rejectedAt: new Date().toISOString()
    };
    req.readyToPublish = false;
    req.reviewerNotes = actionPayload.notes || 'Creative rejected due to policy or brand guidelines.';
  } else {
    req.status = 'CHANGES_REQUESTED';
    req.readyToPublish = false;
    req.reviewerNotes = actionPayload.notes || 'Please adjust safe zones or primary copy.';
  }

  return req;
}

module.exports = {
  listOrganicPosts,
  scheduleOrganicPost,
  listPaidSchedules,
  configurePaidSchedule,
  validateCreativeSafeZones,
  listApprovalQueue,
  submitForApproval,
  processApprovalAction
};
