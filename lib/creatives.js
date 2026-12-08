/**
 * Priority 5: Reels & Stories Creative Optimizer Engine
 * Generates and validates dynamic 9:16 vertical poster creatives (1080 x 1920)
 * optimized for Instagram Reels, Facebook Reels, and WhatsApp Status ads.
 * Incorporates Meta's official safe zone rules (250px top header, 340px bottom overlay).
 */

const fs = require('fs');
const path = require('path');
const config = require('../config');

// Safe Zone dimensions for 1080 x 1920 (9:16 vertical placement)
const SAFE_ZONE_SPECS = {
  width: 1080,
  height: 1920,
  aspectRatio: '9:16',
  topMarginSafe: 250,    // Top UI overlay (username, profile photo, sound/time)
  bottomMarginSafe: 340, // Bottom UI overlay (caption, engagement icons, CTA button)
  sideMarginSafe: 60,    // Left & right safe margins
};

// Placement specifications for Meta multi-placement compliance
const PLACEMENT_SPECS = {
  REELS_STORIES: {
    name: 'Instagram & Facebook Reels / Stories / WhatsApp Status',
    aspectRatio: '9:16',
    ratioValue: 9 / 16, // 0.5625
    minWidth: 540,
    minHeight: 960,
    recommendedWidth: 1080,
    recommendedHeight: 1920,
    maxFileSizeMb: 30,
    safeZone: true,
  },
  FEED_SQUARE: {
    name: 'Instagram & Facebook Feeds (Square 1:1)',
    aspectRatio: '1:1',
    ratioValue: 1.0,
    minWidth: 600,
    minHeight: 600,
    recommendedWidth: 1080,
    recommendedHeight: 1080,
    maxFileSizeMb: 30,
    safeZone: false,
  },
  FEED_PORTRAIT: {
    name: 'Mobile Feed Portrait (4:5)',
    aspectRatio: '4:5',
    ratioValue: 4 / 5, // 0.8
    minWidth: 480,
    minHeight: 600,
    recommendedWidth: 1080,
    recommendedHeight: 1350,
    maxFileSizeMb: 30,
    safeZone: false,
  },
  LANDSCAPE: {
    name: 'Audience Network & Desktop Landscape (1.91:1)',
    aspectRatio: '1.91:1',
    ratioValue: 1.91,
    minWidth: 600,
    minHeight: 314,
    recommendedWidth: 1200,
    recommendedHeight: 628,
    maxFileSizeMb: 30,
    safeZone: false,
  },
};

/**
 * Validates any image dimensions, aspect ratio, and placement against Meta standards.
 */
function validateCreativePlacement({
  width,
  height,
  placement = 'REELS_STORIES',
  fileSizeMb = 1.0,
  mimeType = 'image/svg+xml',
} = {}) {
  const w = Number(width);
  const h = Number(height);
  const spec = PLACEMENT_SPECS[placement] || PLACEMENT_SPECS.REELS_STORIES;

  const errors = [];
  const warnings = [];
  const recommendations = [];

  if (!w || !h || w <= 0 || h <= 0) {
    return {
      valid: false,
      status: 'FAIL',
      score: 0,
      placement: spec.name,
      errors: ['Invalid width or height specified.'],
      warnings: [],
      recommendations: [`Use recommended dimensions ${spec.recommendedWidth}x${spec.recommendedHeight} px.`],
    };
  }

  const actualRatio = w / h;
  const targetRatio = spec.ratioValue;
  const ratioDiff = Math.abs(actualRatio - targetRatio);

  // Aspect ratio validation (allow 5% tolerance)
  if (ratioDiff > 0.05) {
    if (placement === 'REELS_STORIES' && Math.abs(actualRatio - 1.0) < 0.05) {
      warnings.push('This is a 1:1 Square image. In Reels and Stories, Meta will add blurry pillarbox bars on top and bottom.');
      recommendations.push('Generate or upload a dedicated 9:16 (1080x1920 px) asset for 42% higher tap-through rate.');
    } else {
      errors.push(`Aspect ratio ${actualRatio.toFixed(2)} does not match ${spec.aspectRatio} requirement.`);
    }
  }

  // Dimension checks
  if (w < spec.minWidth || h < spec.minHeight) {
    warnings.push(`Dimensions ${w}x${h} are below minimum recommended ${spec.minWidth}x${spec.minHeight} px (may appear pixelated).`);
  }

  if (fileSizeMb > spec.maxFileSizeMb) {
    errors.push(`File size ${fileSizeMb.toFixed(1)}MB exceeds Meta max limit of ${spec.maxFileSizeMb}MB.`);
  }

  // Safe zone evaluation for Reels & Stories
  if (spec.safeZone) {
    recommendations.push(`Keep all vital headlines and badges inside the safe zone: between Y=${SAFE_ZONE_SPECS.topMarginSafe}px and Y=${1920 - SAFE_ZONE_SPECS.bottomMarginSafe}px.`);
  }

  const score = errors.length > 0 ? 30 : warnings.length > 0 ? 75 : 100;
  const status = errors.length > 0 ? 'FAIL' : warnings.length > 0 ? 'WARNING' : 'PASS';

  return {
    valid: errors.length === 0,
    status,
    score,
    placement: spec.name,
    targetAspectRatio: spec.aspectRatio,
    actualDimensions: `${w}x${h}`,
    errors,
    warnings,
    recommendations,
  };
}

/**
 * Generate 9:16 Vertical SVG for Instagram Reels / WhatsApp Status (1080 x 1920)
 */
function generateVerticalSVG({
  stream = 'FRESHER',
  category = 'FREE LIVE MASTERCLASS',
  headline = 'START YOUR CAREER IN',
  streamTitle = 'HR & RECRUITMENT',
  targetAudience = 'For College Students, Fresh Graduates & 0-1 Year Exp',
  bullets = [
    'Direct Recruiter Roadmap & Top Interview Strategies',
    'Learn Sourcing on LinkedIn & Naukri + Job Portal Secrets',
    'Professional Recruiter Program (PRP) Placement Details',
    '100% Practical Case Studies & Live Offer Negotiations',
  ],
  dateText = 'THIS SATURDAY · 11:00 AM IST · 2-HOUR LIVE WEBINAR',
  icebreaker = 'HR_FRESHER',
  gradientPrimary = '#00a884',
  gradientSecondary = '#25d366',
  bgDark = '#06141f',
} = {}) {
  // Color themes per stream
  const themeMap = {
    FRESHER: {
      bg1: '#05131e',
      bg2: '#0b263b',
      accent: '#00f2fe',
      pill: '#00a884',
      pillText: '★ FREE LIVE MASTERCLASS',
      pillBg: 'url(#goldGradV)',
      streamTitle: streamTitle || 'HR & RECRUITMENT',
      icebreaker: icebreaker || 'HR_FRESHER',
      target: targetAudience || 'For Students, Fresh Graduates & Early Seekers',
      badge: 'INDIA\'S #1 HR CAREER LAUNCHPAD',
    },
    EXPERIENCED: {
      bg1: '#0d1326',
      bg2: '#1e1b4b',
      accent: '#a855f7',
      pill: '#6366f1',
      pillText: '★ HIGH-PAID RECRUITER',
      pillBg: 'url(#goldGradV)',
      streamTitle: streamTitle || 'HIGH-PAID TA LEAD',
      icebreaker: icebreaker || 'EXP_TA',
      target: targetAudience || 'For Recruiters & TA Specialists with 2-6 Years Exp',
      badge: 'TALENT ACQUISITION ACCELERATOR',
    },
    SENIOR: {
      bg1: '#141416',
      bg2: '#27272a',
      accent: '#fbbf24',
      pill: '#d97706',
      pillText: '★ SENIOR LEADERSHIP',
      pillBg: 'url(#goldGradV)',
      streamTitle: streamTitle || 'SENIOR TA DIRECTOR',
      icebreaker: icebreaker || 'SR_LEAD',
      target: targetAudience || 'For HR Heads, Talent Directors & Search Consultants (7+ Yrs)',
      badge: 'EXECUTIVE LEADERSHIP & SEARCH',
    },
  };

  const theme = themeMap[stream] || themeMap.FRESHER;

  const bulletItems = bullets.slice(0, 4).map((b, idx) => {
    const yOffset = idx * 95;
    return `
    <!-- Bullet Item ${idx + 1} -->
    <g transform="translate(0, ${yOffset})">
      <rect width="900" height="74" rx="20" fill="#0d2434" stroke="#1d4057" stroke-width="1.5" />
      <circle cx="45" cy="37" r="18" fill="#005c4b" />
      <text x="45" y="44" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="900" fill="#25d366" text-anchor="middle">✓</text>
      <text x="82" y="44" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#ffffff">${escapeXml(b)}</text>
    </g>`;
  }).join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="bgGradVertical" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bg1}"/>
      <stop offset="50%" stop-color="${theme.bg2}"/>
      <stop offset="100%" stop-color="#02080d"/>
    </linearGradient>

    <!-- Metallic Gold Accent -->
    <linearGradient id="goldGradV" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f6d365"/>
      <stop offset="100%" stop-color="#fda085"/>
    </linearGradient>

    <!-- Cyan Glow -->
    <linearGradient id="cyanGradV" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f2fe"/>
      <stop offset="100%" stop-color="#4facfe"/>
    </linearGradient>

    <!-- WhatsApp Green Button Gradient -->
    <linearGradient id="waGradV" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00a884"/>
      <stop offset="100%" stop-color="#25d366"/>
    </linearGradient>

    <filter id="glowV" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="12" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Background Canvas -->
  <rect width="1080" height="1920" fill="url(#bgGradVertical)" />

  <!-- Ambient Decorative Light Flares (Outside Safe Zone) -->
  <circle cx="950" cy="300" r="280" fill="${theme.accent}" opacity="0.12" filter="url(#glowV)" />
  <circle cx="100" cy="1650" r="320" fill="#00a884" opacity="0.10" filter="url(#glowV)" />
  <circle cx="540" cy="960" r="450" fill="#1e3a5f" opacity="0.08" />

  <!-- Safe Zone Framing Border (Decorative) -->
  <rect x="50" y="80" width="980" height="1760" rx="36" fill="none" stroke="#1d4057" stroke-width="2" opacity="0.4" />

  <!-- ========================================================================= -->
  <!-- TOP SAFE ZONE: Brand & Category Header (Y: 260px)                          -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 270)">
    <!-- RTA Icon Badge -->
    <rect x="0" y="0" width="60" height="60" rx="16" fill="${theme.pill}" />
    <text x="30" y="39" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="900" fill="#ffffff" text-anchor="middle">RTA</text>

    <!-- Brand Text -->
    <text x="76" y="28" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="900" fill="#ffffff" letter-spacing="1">RECRUITMENT TRAINING ACADEMY</text>
    <text x="76" y="52" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#94a3b8" letter-spacing="1.5">${theme.badge}</text>

    <!-- Top Badge Pill -->
    <rect x="620" y="6" width="280" height="46" rx="23" fill="${theme.pillBg}" filter="url(#glowV)" />
    <text x="760" y="36" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="900" fill="#09141f" text-anchor="middle" letter-spacing="0.8">${theme.pillText}</text>
  </g>

  <!-- ========================================================================= -->
  <!-- MAIN HEADLINE & VALUE PROPOSITION (Y: 420px - 720px)                       -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 420)">
    <!-- Tagline -->
    <rect x="0" y="0" width="340" height="38" rx="8" fill="#0c2538" stroke="#1d4057" stroke-width="1.2" />
    <text x="170" y="25" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800" fill="${theme.accent}" text-anchor="middle" letter-spacing="2.5">
      ${escapeXml(headline)}
    </text>

    <!-- Giant Stream Title -->
    <text x="0" y="115" font-family="system-ui, -apple-system, sans-serif" font-size="74" font-weight="900" fill="#ffffff" letter-spacing="1">
      ${escapeXml(theme.streamTitle)}
    </text>

    <!-- Accent Underline -->
    <rect x="0" y="145" width="260" height="6" fill="#00a884" rx="3" />

    <!-- Subheadline / Target Audience -->
    <text x="0" y="200" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="600" fill="#94a3b8">
      ${escapeXml(theme.target)}
    </text>
  </g>

  <!-- ========================================================================= -->
  <!-- HIGH-IMPACT KEY TAKEAWAYS CARD (Y: 710px - 1140px)                         -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 710)">
    <!-- Section Header -->
    <text x="0" y="24" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="800" fill="#38bdf8" letter-spacing="1.5">
      WHAT YOU WILL LEARN IN THIS LIVE MASTERCLASS:
    </text>

    <!-- 4 Bullet items -->
    <g transform="translate(0, 45)">
      ${bulletItems}
    </g>
  </g>

  <!-- ========================================================================= -->
  <!-- DATE & WEBINAR SCHEDULE BANNER (Y: 1210px)                                 -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 1210)">
    <rect width="900" height="74" rx="20" fill="#0d2434" stroke="#25d366" stroke-width="2" stroke-dasharray="8,6" />
    <text x="450" y="46" font-family="system-ui, -apple-system, sans-serif" font-size="21" font-weight="800" fill="#f8fafc" text-anchor="middle" letter-spacing="0.5">
      📅 ${escapeXml(dateText)}
    </text>
  </g>

  <!-- ========================================================================= -->
  <!-- SOCIAL PROOF & RATING STRIP (Y: 1315px)                                    -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 1315)">
    <rect width="900" height="56" rx="16" fill="#071724" stroke="#173549" stroke-width="1.2" />
    <text x="450" y="36" font-family="system-ui, -apple-system, sans-serif" font-size="17" font-weight="700" fill="#94a3b8" text-anchor="middle">
      ⭐ <tspan fill="#fbbf24" font-weight="900">4.9/5 RATING</tspan> &bull; OVER <tspan fill="#ffffff" font-weight="900">25,000+ RECRUITERS</tspan> TRAINED NATIONWIDE
    </text>
  </g>

  <!-- ========================================================================= -->
  <!-- HIGH-CONVERTING WHATSAPP TAP-TO-CHAT BUTTON (Y: 1400px - 1500px)           -->
  <!-- ========================================================================= -->
  <g transform="translate(90, 1400)">
    <rect width="900" height="92" rx="24" fill="url(#waGradV)" filter="url(#glowV)" />

    <!-- WhatsApp White Circular Emblem -->
    <circle cx="60" cy="46" r="28" fill="#ffffff" />
    <path d="M60 28 C50.1 28 42 36.1 42 46 C42 49.3 42.9 52.4 44.5 55.1 L42.7 61.7 L49.6 59.9 C52.1 61.3 55.1 62 60 62 C69.9 62 78 53.9 78 46 C78 36.1 69.9 28 60 28 Z" fill="#00a884"/>

    <!-- Call to Action Text -->
    <text x="110" y="55" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="900" fill="#ffffff" letter-spacing="0.5">
      Send WhatsApp Message: <tspan fill="#fef08a" text-decoration="underline">${escapeXml(theme.icebreaker)}</tspan>
    </text>
  </g>

  <!-- Safe Zone Visual Guide Bar (for Reels/Stories bottom UI) -->
  <g transform="translate(90, 1515)">
    <text x="450" y="24" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="600" fill="#64748b" text-anchor="middle">
      👆 Tap Send to instantly receive Free Webinar Zoom link &amp; Syllabus on WhatsApp
    </text>
  </g>
</svg>`;
}

function escapeXml(unsafe) {
  if (!unsafe) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Returns available creative catalog for all streams with 1:1 and 9:16 assets
 */
function getCatalog(tenantId = 'rta') {
  const tid = String(tenantId || 'rta').toLowerCase().trim();
  const homecare = require('./homecare-agency');
  if (homecare.resolveHomecareClient(tid)) {
    return homecare.getHomecareCreatives(tid).map((group) => ({
      stream: group.stream,
      streamName: group.streamName,
      icebreaker: group.icebreaker,
      assets: (group.formats || []).map((f) => ({
        id: f.id,
        name: f.name,
        aspectRatio: f.aspectRatio,
        placement: f.aspectRatio === '9:16' ? 'REELS_STORIES' : 'FEED_SQUARE',
        placementName: f.aspectRatio === '9:16' ? 'Instagram Reels, FB Reels & WhatsApp Status' : 'Instagram & Facebook Feeds',
        width: f.aspectRatio === '9:16' ? 1080 : 1080,
        height: f.aspectRatio === '9:16' ? 1920 : 1080,
        url: f.url,
        fileType: 'image/svg+xml',
        badge: f.aspectRatio === '9:16' ? '9:16 Optimized' : 'Feed Ready',
        safeZoneCompliant: Boolean(f.safeZones),
      })),
    }));
  }
  const zkit = require('./zkandhavel-infotech');
  if (zkit.resolveZkinfotechClient(tid)) {
    return zkit.getZkinfotechCreatives().map((group) => ({
      stream: group.stream,
      streamName: group.streamName,
      icebreaker: group.icebreaker,
      assets: (group.formats || []).map((f) => ({
        id: f.id,
        name: f.name,
        aspectRatio: f.aspectRatio,
        placement: f.aspectRatio === '9:16' ? 'REELS_STORIES' : 'FEED_SQUARE',
        placementName: f.aspectRatio === '9:16' ? 'Instagram Reels, FB Reels & WhatsApp Status' : 'Instagram & Facebook Feeds',
        width: 1080,
        height: f.aspectRatio === '9:16' ? 1920 : 1080,
        url: f.url,
        fileType: 'image/svg+xml',
        badge: f.aspectRatio === '9:16' ? '9:16 Optimized' : 'Feed Ready',
        safeZoneCompliant: Boolean(f.safeZones),
      })),
    }));
  }
  if (tid === 'smeram') {
    return [
      {
        stream: 'HAIR_OIL',
        streamName: 'Smeram Traditional Hair Oil (AI Video & Feed)',
        icebreaker: 'ORDER_NOW',
        assets: [
          {
            id: 'smeram-hairoil-1x1',
            name: 'Smeram Hair Oil Feed Square',
            aspectRatio: '1:1',
            placement: 'FEED_SQUARE',
            placementName: 'Instagram & Facebook Feeds',
            width: 1080,
            height: 1080,
            url: '/img/smeram/product-hair-oil.jpg',
            fileType: 'image/jpeg',
            badge: 'Feed Ready',
          },
          {
            id: 'smeram-hairoil-9x16',
            name: 'Smeram Hair Oil Reels / AI Video',
            aspectRatio: '9:16',
            placement: 'REELS_STORIES',
            placementName: 'Instagram Reels & FB Reels',
            width: 1080,
            height: 1920,
            url: '/img/smeram/smeram-hair-oil-official.jpg',
            fileType: 'image/jpeg',
            badge: '9:16 Optimized',
            safeZoneCompliant: true,
          },
        ],
      },
    ];
  }
  if (tid !== 'rta') {
    return [];
  }
  return [
    {
      stream: 'FRESHER',
      streamName: 'Freshers (HR & Recruitment)',
      icebreaker: 'HR_FRESHER',
      assets: [
        {
          id: 'fresher-square-1x1',
          name: 'Fresher Masterclass Feed Square',
          aspectRatio: '1:1',
          placement: 'FEED_SQUARE',
          placementName: 'Instagram & Facebook Feeds',
          width: 800,
          height: 800,
          url: '/img/poster-fresher-masterclass.svg',
          fileType: 'image/svg+xml',
          badge: 'Feed Ready',
        },
        {
          id: 'fresher-vertical-9x16',
          name: 'Fresher Masterclass Reels / Stories Vertical',
          aspectRatio: '9:16',
          placement: 'REELS_STORIES',
          placementName: 'Instagram Reels, FB Reels & WhatsApp Status',
          width: 1080,
          height: 1920,
          url: '/img/poster-fresher-reels-9x16.svg',
          fileType: 'image/svg+xml',
          badge: '9:16 Optimized',
          safeZoneCompliant: true,
        },
      ],
    },
    {
      stream: 'EXPERIENCED',
      streamName: 'Experienced TA Specialists',
      icebreaker: 'EXP_TA',
      assets: [
        {
          id: 'expta-square-1x1',
          name: 'High-Paid Recruiter Feed Square',
          aspectRatio: '1:1',
          placement: 'FEED_SQUARE',
          placementName: 'Instagram & Facebook Feeds',
          width: 800,
          height: 800,
          url: '/img/poster-expta-masterclass.svg',
          fileType: 'image/svg+xml',
          badge: 'Feed Ready',
        },
        {
          id: 'expta-vertical-9x16',
          name: 'High-Paid Recruiter Reels / Stories Vertical',
          aspectRatio: '9:16',
          placement: 'REELS_STORIES',
          placementName: 'Instagram Reels, FB Reels & WhatsApp Status',
          width: 1080,
          height: 1920,
          url: '/img/poster-expta-reels-9x16.svg',
          fileType: 'image/svg+xml',
          badge: '9:16 Optimized',
          safeZoneCompliant: true,
        },
      ],
    },
    {
      stream: 'SENIOR',
      streamName: 'Senior Leadership (7+ Years)',
      icebreaker: 'SR_LEAD',
      assets: [
        {
          id: 'senior-square-1x1',
          name: '10X Executive Search Feed Square',
          aspectRatio: '1:1',
          placement: 'FEED_SQUARE',
          placementName: 'Instagram & Facebook Feeds',
          width: 800,
          height: 800,
          url: '/img/poster-senior-masterclass.svg',
          fileType: 'image/svg+xml',
          badge: 'Feed Ready',
        },
        {
          id: 'senior-vertical-9x16',
          name: '10X Executive Search Reels / Stories Vertical',
          aspectRatio: '9:16',
          placement: 'REELS_STORIES',
          placementName: 'Instagram Reels, FB Reels & WhatsApp Status',
          width: 1080,
          height: 1920,
          url: '/img/poster-senior-reels-9x16.svg',
          fileType: 'image/svg+xml',
          badge: '9:16 Optimized',
          safeZoneCompliant: true,
        },
      ],
    },
  ];
}

/**
 * Pre-generate default 9:16 SVG files into public/img/ directory
 */
function ensureDefaultVerticalCreatives() {
  const imgDir = path.join(__dirname, '..', 'public', 'img');
  if (!fs.existsSync(imgDir)) {
    fs.mkdirSync(imgDir, { recursive: true });
  }

  const streams = [
    {
      stream: 'FRESHER',
      filename: 'poster-fresher-reels-9x16.svg',
      headline: 'START YOUR CAREER IN',
      streamTitle: 'HR & RECRUITMENT',
      targetAudience: 'For Students, Fresh Graduates & Early Seekers',
      bullets: [
        'Direct Recruiter Roadmap & Top Interview Strategies',
        'Learn Sourcing on LinkedIn & Naukri + Job Portal Secrets',
        'Professional Recruiter Program (PRP) Placement Details',
        '100% Practical Case Studies & Live Offer Negotiations',
      ],
      icebreaker: 'HR_FRESHER',
    },
    {
      stream: 'EXPERIENCED',
      filename: 'poster-expta-reels-9x16.svg',
      headline: 'ACCELERATE YOUR CAREER',
      streamTitle: 'HIGH-PAID TA LEAD',
      targetAudience: 'For Recruiters & TA Specialists with 2-6 Years Experience',
      bullets: [
        'Advanced Sourcing via X-Ray Search, GitHub & Tech Stacks',
        'Salary Negotiation & Closing Passive 30-50 LPA Candidates',
        'Metrics that Matter: Time-to-Fill, Cost-per-Hire & Offer Drop Ratio',
        'Transition to International Tech Recruiting (US / EU / Gulf)',
      ],
      icebreaker: 'EXP_TA',
    },
    {
      stream: 'SENIOR',
      filename: 'poster-senior-reels-9x16.svg',
      headline: '10X EXECUTIVE SEARCH PLAYBOOK',
      streamTitle: 'SENIOR TA DIRECTOR',
      targetAudience: 'For HR Leaders, Talent Heads & Search Consultants (7+ Years Exp)',
      bullets: [
        'Strategic Workforce Planning & C-Suite Hiring Execution',
        'Setting Up In-House Executive Search & Retained Advisory',
        'AI-Powered Talent Intelligence & Boardroom Stakeholder Mgmt',
        'Building High-Performing Recruiting Pods & Employer Brand',
      ],
      icebreaker: 'SR_LEAD',
    },
  ];

  for (const s of streams) {
    const filePath = path.join(imgDir, s.filename);
    const svgContent = generateVerticalSVG(s);
    fs.writeFileSync(filePath, svgContent, 'utf8');
  }

  return true;
}

// ==========================================
// Dimension 4: Advantage+ Dynamic Creative Optimization (DCO)
// Multi-Asset Testing (Up to 5 Headlines, 5 Primary Texts, 3 Media Assets)
// ==========================================

const DCO_CREATIVES_REGISTRY = [
  {
    id: 'dco_smeram_hairoil_01',
    name: 'Smeram Hair Oil Advantage+ Dynamic Creative',
    tenantId: 'smeram',
    status: 'ACTIVE',
    assetFeedSpec: {
      titles: [
        { text: 'Stop Hair Fall in 14 Days with Siddha Herbal Formula' },
        { text: 'Double Boiled Virgin Coconut Hair Oil - 100% Natural' },
        { text: 'Ancient Siddha Kalka-Drava Secret for Thicker Hair' },
        { text: 'Chemical-Free & Paraben-Free Hair Growth Oil' },
        { text: 'Special Offer: Free Shipping Across India' }
      ],
      bodies: [
        { text: 'Crafted with cold-pressed virgin coconut oil, amla, bhringaraj, and vetiver roots.' },
        { text: 'Over 10,000+ happy customers across India trust Smeram for natural hair wellness.' },
        { text: 'Experience authentic Siddha wisdom in every drop. Zero artificial fragrances.' },
        { text: 'Treat dandruff, nourish roots, and stimulate new hair follicles naturally.' },
        { text: 'Order today on ZKCommerce for fast door-step delivery & COD availability.' }
      ],
      images: [
        { url: '/img/smeram/product-hair-oil.jpg', hash: 'hash_sn_ho_main' },
        { url: '/img/smeram/video-hair-oil-preview.html', hash: 'hash_sn_ho_reel_9x16' },
        { url: '/img/smeram/product-hair-oil.jpg', hash: 'hash_sn_ho_roots' }
      ],
      call_to_action_types: ['SHOP_NOW', 'ORDER_NOW', 'LEARN_MORE']
    },
    totalVariantsPossible: 75,
    optimizationGoal: 'MAXIMIZE_CONVERSIONS',
    winningVariant: {
      titleIndex: 0,
      bodyIndex: 1,
      imageIndex: 1,
      roas: 4.2,
      ctr: '3.8%'
    },
    createdAt: new Date().toISOString()
  },
  {
    id: 'dco_rta_masterclass_01',
    name: 'RTA HR Masterclass Dynamic Creative',
    tenantId: 'rta',
    status: 'ACTIVE',
    assetFeedSpec: {
      titles: [
        { text: 'Free 2-Hour Live HR & Recruitment Masterclass' },
        { text: 'Crack 6-12 LPA Tech Recruiting Roles in 2026' },
        { text: 'Master AI Sourcing, X-Ray Search & Talent Advisory' }
      ],
      bodies: [
        { text: 'Join top hiring leaders this Sunday live on Zoom. ATS resume templates included.' },
        { text: 'Learn the exact recruiter playbooks used at Google, Amazon, and top Indian unicorns.' },
        { text: 'Fast-track your HR career from campus fresher to high-paid Talent Acquisition specialist.' }
      ],
      images: [
        { url: '/img/poster-fresher-reels-9x16.svg', hash: 'hash_rta_fresher_9x16' },
        { url: '/img/poster-expta-reels-9x16.svg', hash: 'hash_rta_expta_9x16' }
      ],
      call_to_action_types: ['APPLY_NOW', 'SIGN_UP']
    },
    totalVariantsPossible: 18,
    optimizationGoal: 'MAXIMIZE_LEADS',
    createdAt: new Date().toISOString()
  }
];

function listDynamicCreativeAssets(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim();
  return DCO_CREATIVES_REGISTRY.filter(c => c.tenantId === tid || c.tenantId === 'all');
}

function getDynamicCreativeAsset(id) {
  return DCO_CREATIVES_REGISTRY.find(c => c.id === id) || null;
}

function createDynamicCreativeAsset(payload = {}) {
  const tid = (payload.tenantId || 'smeram').toString().toLowerCase().trim();
  const name = payload.name || `DCO Advantage+ Creative ${Date.now()}`;

  const titles = (Array.isArray(payload.headlines) ? payload.headlines : [payload.headline || 'Exclusive Offer'])
    .slice(0, 5)
    .filter(Boolean)
    .map(t => (typeof t === 'string' ? { text: t.trim() } : t));

  const bodies = (Array.isArray(payload.primaryTexts) ? payload.primaryTexts : [payload.primaryText || 'High converting copy'])
    .slice(0, 5)
    .filter(Boolean)
    .map(b => (typeof b === 'string' ? { text: b.trim() } : b));

  const images = (Array.isArray(payload.mediaUrls) ? payload.mediaUrls : [payload.mediaUrl || '/img/poster-fresher-reels-9x16.svg'])
    .slice(0, 3)
    .filter(Boolean)
    .map((m, idx) => (typeof m === 'string' ? { url: m, hash: `hash_dco_${idx}_${Date.now().toString(36)}` } : m));

  const callToActions = Array.isArray(payload.callToActions) && payload.callToActions.length > 0
    ? payload.callToActions.slice(0, 3)
    : (tid === 'smeram' ? ['SHOP_NOW', 'ORDER_NOW'] : ['APPLY_NOW', 'SIGN_UP']);

  const totalVariants = Math.max(1, titles.length) * Math.max(1, bodies.length) * Math.max(1, images.length);

  const assetId = `dco_${tid}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const newAsset = {
    id: assetId,
    name,
    tenantId: tid,
    status: 'ACTIVE',
    assetFeedSpec: {
      titles,
      bodies,
      images,
      call_to_action_types: callToActions
    },
    totalVariantsPossible: totalVariants,
    optimizationGoal: payload.optimizationGoal || (tid === 'smeram' ? 'MAXIMIZE_CONVERSIONS' : 'MAXIMIZE_LEADS'),
    createdAt: new Date().toISOString()
  };

  DCO_CREATIVES_REGISTRY.unshift(newAsset);
  return newAsset;
}

module.exports = {
  SAFE_ZONE_SPECS,
  PLACEMENT_SPECS,
  validateCreativePlacement,
  generateVerticalSVG,
  getCatalog,
  ensureDefaultVerticalCreatives,
  listDynamicCreativeAssets,
  getDynamicCreativeAsset,
  createDynamicCreativeAsset,
};
