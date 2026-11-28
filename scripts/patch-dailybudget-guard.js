const fs = require('fs');

// 1. Update lib/ads.js DEFAULT_SMERAM_PLANS
let adsLibCode = fs.readFileSync('lib/ads.js', 'utf8');

const oldSmeramPlansBlock = `const DEFAULT_SMERAM_PLANS = {
  HAIR_OIL: {`;

const newSmeramPlansBlock = `const DEFAULT_SMERAM_PLANS = {
  HAIR_OIL_AI_VIDEO: {
    campaignName: 'Smeram_Hair_Oil_Growth_AI_Video_D2C',
    primaryText: '🌿 Struggling with hair fall & stubborn dandruff? Discover Smeram Naturals Traditional Hair Oil, prepared via the ancient Siddha Sneha-Kalka-Drava method! Double boiled & double infused with cold-pressed virgin coconut oil, amla, bhringaraj & vetiver. 100% natural, chemical-free & paraben-free. Shop now for thick, radiant hair with Free Shipping!',
    headline: 'Smeram Hair Oil - Sneha Kalka Drava Formulation',
    objective: 'Traffic',
    performanceGoal: 'Maximise number of link clicks',
    adDestination: 'website',
    destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
    callToAction: 'SHOP_NOW',
    audienceType: 'Public',
    customAudiences: 'Women Health & Hair Care Shoppers (18-40)',
    locations: 'India',
    gender: 'Women',
    ageMin: 18,
    ageMax: 40,
    platforms: ['Instagram', 'Facebook'],
    interests: 'Hair care, Natural hair, Ayurveda, Herbalism, Hair growth, Coconut oil, Personal care',
    demographics: 'Gender: Female, Age: 18-40',
    behaviors: 'Engaged Shoppers, Online Shoppers',
    audienceExpansion: true,
    dailyBudget: 999.99,
    durationDays: 1,
    posterUrl: '/img/smeram/smeram-hair-oil-official.jpg',
    posterVerticalUrl: '/img/smeram/smeram-hair-oil-official.jpg',
    creativeType: 'AI_VIDEO',
    videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
    sku: 'SN-HO-001',
    price: 349,
    mrp: 353,
    stock: 380,
    category: 'Hair Care Oil',
    greeting: 'Hi! 🙏 Thank you for visiting Smeram Naturals store. Handcrafted authentic Ayurvedic formulations. Tap below to order our Traditional Hair Oil (₹349) with Free Delivery & COD.',
    icebreakers: [
      { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ],
  },
  HAIR_OIL_POST: {
    campaignName: 'Smeram_Hair_Oil_Growth_Feed_Post_D2C',
    primaryText: '🌿 100% Pure Herbal Goodness! Smeram Naturals Traditional Hair Oil nourishes roots, stops excessive shedding, and brings back healthy shine.',
    headline: 'Smeram Hair Oil - Traditional Ayurvedic Formula',
    objective: 'Traffic',
    performanceGoal: 'Maximise number of link clicks',
    adDestination: 'website',
    destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
    callToAction: 'SHOP_NOW',
    audienceType: 'Public',
    locations: 'India',
    gender: 'Women',
    ageMin: 18,
    ageMax: 40,
    platforms: ['Instagram', 'Facebook'],
    dailyBudget: 500,
    durationDays: 7,
    posterUrl: '/img/smeram/product-hair-oil.jpg',
    posterVerticalUrl: '/img/smeram/product-hair-oil.jpg',
    creativeType: 'IMAGE_POST',
    sku: 'SN-HO-002',
    price: 349,
    mrp: 353,
    stock: 380,
    category: 'Hair Care Oil',
    icebreakers: [
      { text: 'Order Now - Smeram Traditional Hair Oil (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ],
  },
  VIRALI_THAILAM: {
    campaignName: 'Smeram_Virali_Thailam_Joint_Pain_Relief',
    primaryText: '🩹 Fast herbal relief for knee joint pain, neck stiffness, arthritic ache & back pain! Smeram Naturals Virali Thailam Ortho Joint Pain Oil is deeply absorbed to soothe inflammation and restore easy joint mobility. 100ml Siddha therapeutic formulation. Order today with Free Shipping across India!',
    headline: 'Virali Thailam Joint Pain & Ortho Oil (100ml)',
    objective: 'Traffic',
    performanceGoal: 'Maximise number of link clicks',
    adDestination: 'website',
    destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
    callToAction: 'SHOP_NOW',
    audienceType: 'Public',
    locations: 'India',
    gender: 'Women',
    ageMin: 18,
    ageMax: 40,
    platforms: ['Instagram', 'Facebook'],
    dailyBudget: 500,
    durationDays: 14,
    posterUrl: '/img/smeram/product-virali-thailam.jpg',
    posterVerticalUrl: '/img/smeram/product-virali-thailam.jpg',
    sku: 'SN-JPO-101',
    price: 379,
    mrp: 450,
    stock: 99,
    category: 'Joint Pain & Orthocare',
    icebreakers: [
      { text: 'Order Now - Virali Thailam Ortho Joint Pain Oil (₹379)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ],
  },
  AYURGOLD_FACE_PACK: {
    campaignName: 'Smeram_Ayurgold_Facepack_Glow_Acne_Care',
    primaryText: '✨ Experience pure Ayurvedic radiance! Smeram Naturals Ayurgold Face Pack is handcrafted in small batches with Red Sanders, Manjistha, Wild Turmeric, Lodhra & Licorice. Purifies pores, fades dark spots, reduces active acne, and tightens skin naturally without chemicals. Shop online now!',
    headline: 'Ayurgold Ayurvedic Face Pack - 100% Herbal Glow',
    objective: 'Traffic',
    performanceGoal: 'Maximise number of link clicks',
    adDestination: 'website',
    destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
    callToAction: 'SHOP_NOW',
    audienceType: 'Public',
    locations: 'India',
    gender: 'Women',
    ageMin: 18,
    ageMax: 40,
    platforms: ['Instagram', 'Facebook'],
    dailyBudget: 500,
    durationDays: 14,
    posterUrl: '/img/smeram/product-ayurgold-facepack.jpg',
    posterVerticalUrl: '/img/smeram/product-ayurgold-facepack.jpg',
    sku: 'SN-FP-101',
    price: 349,
    mrp: 499,
    stock: 96,
    category: 'Ayurgold Face Care',
    icebreakers: [
      { text: 'Order Now - AyurGold Herbal Glow Face Pack (₹349)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ],
  },
  HEALTH_MIX_NUTS: {
    campaignName: 'Smeram_Health_Mix_Nuts_Family_Nutrition',
    primaryText: '🌾 Wholesome ancient grains & dry fruits nutrition in every spoonful! Smeram Naturals Health Mix with Nuts (450g) combines sprouted ragi, kambu, black kavuni rice, almonds, cashews, and flax seeds. Ideal wholesome breakfast & immunity drink for kids & adults. Order yours now with Free Delivery!',
    headline: 'Health Mix with Nuts (450g) - Sprouted Millets & Nuts',
    objective: 'Traffic',
    performanceGoal: 'Maximise number of link clicks',
    adDestination: 'website',
    destinationUrl: 'https://smeram-naturals.in/product/health-mix',
    callToAction: 'SHOP_NOW',
    audienceType: 'Public',
    locations: 'India',
    gender: 'Women',
    ageMin: 18,
    ageMax: 40,
    platforms: ['Instagram', 'Facebook'],
    dailyBudget: 500,
    durationDays: 14,
    posterUrl: '/img/smeram/product-health-mix.jpg',
    posterVerticalUrl: '/img/smeram/product-health-mix.jpg',
    sku: 'SN-HM-101',
    price: 378,
    mrp: 564,
    stock: 99,
    category: 'Health Foods',
    icebreakers: [
      { text: 'Order Now - Smeram Health Mix with Nuts (₹378)', workflowTemplate: 'ORDER_NOW', workflowBlock: 'direct_checkout' },
    ],
  },
  HAIR_OIL: {`;

if (adsLibCode.includes(oldSmeramPlansBlock)) {
  adsLibCode = adsLibCode.replace(oldSmeramPlansBlock, newSmeramPlansBlock);
  fs.writeFileSync('lib/ads.js', adsLibCode, 'utf8');
  console.log('Successfully updated DEFAULT_SMERAM_PLANS in lib/ads.js');
}

// 2. Update public/ads.js adsRender() to add defensive guard
let adsFrontCode = fs.readFileSync('public/ads.js', 'utf8');

const oldFrontCodeP = `  const code = ADS.stream;
  const p = ADS.plans[code];
  const s = ADS.data.streams[code];
  const o = ADS.data.options;`;

const newFrontCodeP = `  const code = ADS.stream;
  const p = (ADS.plans && ADS.plans[code]) || (ADS.data?.plans && ADS.data.plans[code]) || (ADS.data?.defaults && ADS.data.defaults[code]) || (ADS.plans && Object.values(ADS.plans)[0]) || { dailyBudget: 1000, durationDays: 1, primaryText: '', headline: '', campaignName: '', objective: 'Traffic', performanceGoal: 'Maximise number of link clicks', audienceType: 'Public', locations: 'India', gender: 'All', ageMin: 18, ageMax: 65, daypartingSchedule: [], icebreakers: [] };
  const s = (ADS.data?.streams && ADS.data.streams[code]) || (ADS.data?.streams && Object.values(ADS.data.streams)[0]) || { name: code, program: code, prefilledMessage: '', nextWebinar: '-' };
  const o = ADS.data?.options || { objectives: ['Traffic', 'Engagement', 'Sales'], goals: ['Maximise number of link clicks', 'Maximise number of conversations'], platforms: ['Instagram', 'Facebook'] };`;

const normOldFront = oldFrontCodeP.replace(/\r\n/g, '\n');
const normFront = adsFrontCode.replace(/\r\n/g, '\n');
if (normFront.includes(normOldFront)) {
  adsFrontCode = normFront.replace(normOldFront, newFrontCodeP.replace(/\r\n/g, '\n'));
  fs.writeFileSync('public/ads.js', adsFrontCode, 'utf8');
  console.log('Successfully added defensive guards in public/ads.js adsRender()');
} else {
  console.log('Could not find adsRender code in public/ads.js');
}
