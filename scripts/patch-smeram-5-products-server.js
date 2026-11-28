const fs = require('fs');

// Patch server.js to include all 5 Smeram products in /ads endpoint
let serverCode = fs.readFileSync('server.js', 'utf8');

const oldSmeramStreams = `    const streamOrder = isMetaOnly ? ['HAIR_OIL', 'ORTHO_OIL', 'FACE_PACK', 'HEALTH_MIX'] : config.STREAM_ORDER;

    if (isMetaOnly) {
      streams.HAIR_OIL = {
        name: 'Smeram Naturals Hair Oil (AI Video)',
        program: 'Hair Care Oil (D2C)',
        sku: 'SN-HO-101',
        price: 349,
        mrp: 353,
        stock: 380,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
        posterUrl: '/img/smeram/product-hair-oil.jpg',
        creativeType: 'AI_VIDEO',
        dailyBudget: 1000
      };
      streams.ORTHO_OIL = {
        name: 'Virali Thailam Ortho Joint Pain Oil',
        program: 'Joint Pain & Orthocare',
        sku: 'SN-JPO-101',
        price: 379,
        mrp: 450,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
        posterUrl: '/img/smeram/product-virali-thailam.jpg',
        dailyBudget: 500
      };
      streams.FACE_PACK = {
        name: 'Ayurgold Face Pack',
        program: 'Ayurgold Face Care',
        sku: 'SN-FP-101',
        price: 349,
        mrp: 499,
        stock: 96,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
        posterUrl: '/img/smeram/product-ayurgold-facepack.jpg',
        dailyBudget: 500
      };
      streams.HEALTH_MIX = {
        name: 'Health Mix with Nuts (450g)',
        program: 'Health Foods',
        sku: 'SN-HM-101',
        price: 378,
        mrp: 564,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/health-mix',
        posterUrl: '/img/smeram/product-health-mix.jpg',
        dailyBudget: 500
      };`;

const newSmeramStreams = `    const streamOrder = isMetaOnly ? ['HAIR_OIL_AI_VIDEO', 'HAIR_OIL_POST', 'VIRALI_THAILAM', 'AYURGOLD_FACE_PACK', 'HEALTH_MIX_NUTS'] : config.STREAM_ORDER;

    if (isMetaOnly) {
      streams.HAIR_OIL_AI_VIDEO = {
        name: 'Hair Oil – AI-Generated Video (Hero SKU)',
        program: 'Hair Care Oil (D2C)',
        sku: 'SN-HO-101',
        price: 349,
        mrp: 353,
        stock: 380,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
        posterUrl: '/img/smeram/smeram-hair-oil-official.jpg',
        videoUrl: '/img/smeram/AI_Marketing_Video_-_Hair_Oil.mp4',
        creativeType: 'AI_VIDEO',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 999.99
      };
      streams.HAIR_OIL_POST = {
        name: 'Hair Oil – Promotional Post',
        program: 'Hair Care Oil (D2C)',
        sku: 'SN-HO-102',
        price: 349,
        mrp: 353,
        stock: 380,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/hair-oil',
        posterUrl: '/img/smeram/product-hair-oil.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.VIRALI_THAILAM = {
        name: 'Virali Thailam Ortho Joint Pain Oil',
        program: 'Joint Pain & Orthocare',
        sku: 'SN-JPO-101',
        price: 379,
        mrp: 450,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/virali-thailam',
        posterUrl: '/img/smeram/product-virali-thailam.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.AYURGOLD_FACE_PACK = {
        name: 'Ayurgold Face Pack',
        program: 'Ayurgold Face Care',
        sku: 'SN-FP-101',
        price: 349,
        mrp: 499,
        stock: 96,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/ayurgold-facepack',
        posterUrl: '/img/smeram/product-ayurgold-facepack.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      streams.HEALTH_MIX_NUTS = {
        name: 'Health Mix with Nuts (450g)',
        program: 'Health Foods',
        sku: 'SN-HM-101',
        price: 378,
        mrp: 564,
        stock: 99,
        prefilledMessage: '',
        nextWebinar: 'N/A (Direct Meta Traffic)',
        adDestination: 'website',
        destinationUrl: 'https://smeram-naturals.in/product/health-mix',
        posterUrl: '/img/smeram/product-health-mix.jpg',
        creativeType: 'IMAGE_POST',
        cta: 'Shop Now',
        objective: 'Sales / Website conversion',
        dailyBudget: 500
      };
      // Backward-compatibility aliases
      streams.HAIR_OIL = streams.HAIR_OIL_AI_VIDEO;
      streams.ORTHO_OIL = streams.VIRALI_THAILAM;
      streams.FACE_PACK = streams.AYURGOLD_FACE_PACK;
      streams.HEALTH_MIX = streams.HEALTH_MIX_NUTS;`;

const normOld = oldSmeramStreams.replace(/\r\n/g, '\n');
const normServer = serverCode.replace(/\r\n/g, '\n');
if (normServer.includes(normOld)) {
  serverCode = normServer.replace(normOld, newSmeramStreams.replace(/\r\n/g, '\n'));
  fs.writeFileSync('server.js', serverCode, 'utf8');
  console.log('Successfully updated server.js with 5 Smeram products');
} else {
  console.log('Old smeram streams block not found in server.js');
}
