const fs = require('fs');

// Patch public/ads.js
let adsCode = fs.readFileSync('public/ads.js', 'utf8');

const oldCreativeMap = `const CREATIVE_MAP = {
  // Smeram Naturals D2C streams (E-Commerce Product Catalog)
  HAIR_OIL: {
    name: '🌿 Smeram Hair Oil (₹349)',
    fullName: '🌿 Smeram Traditional Hair Oil (₹349)',
    icon: 'fa-solid fa-leaf text-emerald-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  ORTHO_OIL: {
    name: '🩹 Virali Ortho Pain Oil (₹379)',
    fullName: '🩹 Virali Ortho Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  FACE_PACK: {
    name: '✨ Ayurgold Face Pack (₹349)',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX: {
    name: '🌾 Health Mix with Nuts (₹378)',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },`;

const newCreativeMap = `const CREATIVE_MAP = {
  // Smeram Naturals 5 E-Commerce Products
  HAIR_OIL_AI_VIDEO: {
    name: '🌿 Hair Oil (AI Video)',
    fullName: '🌿 Hair Oil – AI Video (Hero SKU • ₹999.99 Budget)',
    icon: 'fa-solid fa-video text-emerald-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 999.99,
    amountSpent: 999.99,
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  HAIR_OIL_POST: {
    name: '🌿 Hair Oil (Promo Post)',
    fullName: '🌿 Hair Oil – Promotional Post (₹349)',
    icon: 'fa-solid fa-image text-emerald-300',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg'
  },
  VIRALI_THAILAM: {
    name: '🩹 Virali Thailam',
    fullName: '🩹 Virali Thailam Ortho Joint Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  AYURGOLD_FACE_PACK: {
    name: '✨ Ayurgold Face Pack',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX_NUTS: {
    name: '🌾 Health Mix with Nuts',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    cta: 'Shop Now',
    objective: 'Sales / Website conversion',
    budget: 500,
    amountSpent: 0,
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },
  // Aliases for backward compatibility
  HAIR_OIL: {
    name: '🌿 Hair Oil (AI Video)',
    fullName: '🌿 Hair Oil – AI Video (Hero SKU • ₹999.99 Budget)',
    icon: 'fa-solid fa-video text-emerald-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/smeram-hair-oil-official.jpg',
    s1x1: '/img/smeram/product-hair-oil.jpg',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4'
  },
  ORTHO_OIL: {
    name: '🩹 Virali Thailam',
    fullName: '🩹 Virali Thailam Ortho Joint Pain Oil (₹379)',
    icon: 'fa-solid fa-bone text-amber-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-virali-thailam.jpg',
    s1x1: '/img/smeram/product-virali-thailam.jpg'
  },
  FACE_PACK: {
    name: '✨ Ayurgold Face Pack',
    fullName: '✨ Ayurgold Face Pack (₹349)',
    icon: 'fa-solid fa-sparkles text-pink-400',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-ayurgold-facepack.jpg',
    s1x1: '/img/smeram/product-ayurgold-facepack.jpg'
  },
  HEALTH_MIX: {
    name: '🌾 Health Mix with Nuts',
    fullName: '🌾 Health Mix with Nuts (₹378)',
    icon: 'fa-solid fa-bowl-rice text-amber-300',
    icebreaker: 'ORDER_NOW',
    v9x16: '/img/smeram/product-health-mix.jpg',
    s1x1: '/img/smeram/product-health-mix.jpg'
  },`;

const normOldMap = oldCreativeMap.replace(/\r\n/g, '\n');
const normAds = adsCode.replace(/\r\n/g, '\n');
if (normAds.includes(normOldMap)) {
  adsCode = normAds.replace(normOldMap, newCreativeMap.replace(/\r\n/g, '\n'));
  console.log('Patched CREATIVE_MAP in ads.js');
}

// Also update smeramStreams in adsRenderCreatives
const oldSmeramStreamArr = "const smeramStreams = ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'];";
const newSmeramStreamArr = "const smeramStreams = ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS'];";
if (adsCode.includes(oldSmeramStreamArr)) {
  adsCode = adsCode.replace(oldSmeramStreamArr, newSmeramStreamArr);
  console.log('Patched smeramStreams array in ads.js');
}

// Update defaultStream for Smeram
adsCode = adsCode.replace(
  "const defaultStream = isSmeram ? 'HAIR_OIL' : 'FRESHER';",
  "const defaultStream = isSmeram ? 'HAIR_OIL_AI_VIDEO' : 'FRESHER';"
);

// Update CREATIVE_STATE initial stream
adsCode = adsCode.replace(
  "stream: isCurrentTenantSmeram() ? 'HAIR_OIL' : 'FRESHER',",
  "stream: isCurrentTenantSmeram() ? 'HAIR_OIL_AI_VIDEO' : 'FRESHER',"
);

fs.writeFileSync('public/ads.js', adsCode, 'utf8');
console.log('public/ads.js successfully updated.');
