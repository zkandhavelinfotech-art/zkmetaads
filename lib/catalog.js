/**
 * Native Meta Commerce Catalog & Advantage+ Creative Integration
 * Generates XML / JSON product feeds compliant with Meta Commerce Manager & Graph API
 * enabling Advantage+ Dynamic Catalog Ads and automatic product-to-creative pairing.
 * Supports both Multi-Tenant E-Commerce (e.g. Smeram Naturals) and EdTech Programs (e.g. RTA).
 */

const axios = require('axios');
const meta = require('./meta');
const settings = require('./settings');

const RTA_CATALOG_ITEMS = [
  {
    id: 'RTA_FREE_WEBINAR',
    sku: 'RTA-FW-001',
    hsn: '999293',
    title: 'RTA Free Live HR & Recruitment Masterclass',
    description: '2-Hour live interactive masterclass with top hiring leaders. Direct recruiter roadmap, LinkedIn sourcing secrets, and job offer blueprints.',
    availability: 'in stock',
    condition: 'new',
    price: '0.00 INR',
    mrp: '1999.00 INR',
    stock: 500,
    category: 'Educational Services',
    status: 'Active',
    instructions: 'Join via Zoom using personalized registration link sent on WhatsApp.',
    benefits: 'Certificate of participation, ATS resume templates, direct hiring manager intros.',
    free_shipping: true,
    link: '/#webinars',
    image_link: '/img/poster-fresher-masterclass.svg',
    additional_image_link: '/img/poster-fresher-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'FRESHER',
    fb_product_category: 'courses_and_training',
    daily_budget: 500
  },
  {
    id: 'RTA_PRP_FRESHER',
    sku: 'RTA-PRP-101',
    hsn: '999293',
    title: 'Professional Recruiter Program (PRP) - Fresher Track',
    description: 'Comprehensive 8-week HR career accelerator with guaranteed interview placement support for college graduates and 0-1 yr job seekers.',
    availability: 'in stock',
    condition: 'new',
    price: '4999.00 INR',
    mrp: '9999.00 INR',
    stock: 120,
    category: 'Educational Services',
    status: 'Active',
    instructions: 'Online cohort classes on Saturdays & Sundays with weekday capstone projects.',
    benefits: 'Placement support, 1-on-1 resume review, mock interviews.',
    free_shipping: true,
    link: '/#programs',
    image_link: '/img/poster-fresher-masterclass.svg',
    additional_image_link: '/img/poster-fresher-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'FRESHER',
    fb_product_category: 'courses_and_training',
    daily_budget: 500
  },
  {
    id: 'RTA_EXP_TA',
    sku: 'RTA-EXP-201',
    hsn: '999293',
    title: 'High-Paid Recruiter Program - Experienced TA Track',
    description: 'Advanced tech sourcing, international hiring, executive salary negotiation, and 30-50 LPA candidate placement mastery.',
    availability: 'in stock',
    condition: 'new',
    price: '9999.00 INR',
    mrp: '14999.00 INR',
    stock: 75,
    category: 'Educational Services',
    status: 'Active',
    instructions: 'Weekly mastermind sessions on technical recruitment & international sourcing.',
    benefits: 'Salary negotiation scripts, global sourcing booleans, private alumni network.',
    free_shipping: true,
    link: '/#programs',
    image_link: '/img/poster-expta-masterclass.svg',
    additional_image_link: '/img/poster-expta-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'EXPERIENCED',
    fb_product_category: 'courses_and_training',
    daily_budget: 500
  },
  {
    id: 'RTA_SR_LEAD',
    sku: 'RTA-SR-301',
    hsn: '999293',
    title: '10X Executive Search & Leadership Mastery',
    description: 'Strategic workforce planning, board-level search retainers, and building high-performing talent acquisition pods for 7+ years leaders.',
    availability: 'in stock',
    condition: 'new',
    price: '19999.00 INR',
    mrp: '29999.00 INR',
    stock: 40,
    category: 'Educational Services',
    status: 'Active',
    instructions: 'Executive cohort with monthly 1-on-1 strategic executive coaching.',
    benefits: 'Board-level retainers guide, TA pod blueprints, executive career advisory.',
    free_shipping: true,
    link: '/#programs',
    image_link: '/img/poster-senior-masterclass.svg',
    additional_image_link: '/img/poster-senior-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'SENIOR',
    fb_product_category: 'courses_and_training',
    daily_budget: 500
  },
];

// Official Smeram Naturals Products (D2C E-Commerce Catalog)
const SMERAM_CATALOG_ITEMS = [
  {
    id: 'SN-HO-101',
    sku: 'SN-HO-101',
    hsn: '33049990',
    title: 'Smeram Naturals Hair Oil',
    brand: 'Smeram Naturals',
    company: 'Smeram Industries',
    description: "Smeram Naturals Hair Oil - Sneha - Kalka - Drava Method Siddha Formulation. Double boiled and double infused with cold-pressed virgin coconut oil, amla, bhringaraj, vetiver, ratanjot roots, and henna. Hair growth promoter & 100% dandruff control.",
    availability: 'in stock',
    condition: 'new',
    price: '349.00 INR',
    mrp: '353.00 INR',
    stock: 380,
    category: 'Hair Care Oil',
    status: 'Draft',
    instructions: 'Apply gently to scalp and hair roots; massage in circular motions for 10 minutes. Leave on overnight or for at least 1 hour before wash.',
    benefits: 'Double boiled Siddha formulation, promotes healthy hair growth, 100% dandruff control, 100% natural, chemical free & paraben free.',
    free_shipping: true,
    link: 'https://smeram-naturals.in/product/hair-oil',
    image_link: '/img/smeram/product-hair-oil.jpg',
    additional_image_link: '/img/smeram/product-hair-oil.jpg',
    has_ai_video: true,
    ai_video_link: '/img/smeram/video-hair-oil-preview.html',
    google_product_category: 'Health & Beauty > Personal Care > Hair Care',
    fb_product_category: 'hair_care',
    stream: 'HAIR_OIL',
    daily_budget: 1000,
    dayparting: 'Morning Peak (07:00 - 10:30 IST) & Evening Prime (18:30 - 23:30 IST)',
    order_now_url: 'https://smeram-naturals.in/product/hair-oil',
    target_audience: 'Female, India, Age 18-40'
  },
  {
    id: 'SN-JPO-101',
    sku: 'SN-JPO-101',
    hsn: '33049990',
    title: 'Smeram Naturals - Virali Thailam Ortho Joint Pain Oil',
    brand: 'Smeram Naturals',
    company: 'Smeram Industries',
    description: "Smeram Naturals Virali Thailam Ortho Joint Pain Oil (100ml). Traditional Siddha therapeutic formulation for swift relief from knee joint pain, arthritis, stiffness, muscular aches, and backache with natural herbal extracts.",
    availability: 'in stock',
    condition: 'new',
    price: '379.00 INR',
    mrp: '450.00 INR',
    stock: 99,
    category: 'Joint Pain & Orthocare',
    status: 'Draft',
    instructions: 'Take 5-10 ml, apply evenly over affected painful joints, and massage gently for 5 minutes. Warm compression improves deep absorption.',
    benefits: 'Fast herbal relief from joint & muscular discomfort, soothing Siddha herb extracts, non-sticky herbal formula.',
    free_shipping: true,
    link: 'https://smeram-naturals.in/product/virali-thailam',
    image_link: '/img/smeram/product-virali-thailam.jpg',
    additional_image_link: '/img/smeram/product-virali-thailam.jpg',
    has_ai_video: false,
    google_product_category: 'Health & Beauty > Personal Care',
    fb_product_category: 'health_and_wellness',
    stream: 'ORTHO_OIL',
    daily_budget: 500,
    dayparting: 'Morning Recovery (06:30 - 09:30 IST) & Night Rest (20:00 - 23:00 IST)',
    order_now_url: 'https://smeram-naturals.in/product/virali-thailam',
    target_audience: 'Female, India, Age 18-40'
  },
  {
    id: 'SN-FP-101',
    sku: 'SN-FP-101',
    hsn: '33049990',
    title: 'Smeram Naturals - Ayurgold Face pack',
    brand: 'Smeram Naturals',
    company: 'Smeram Industries',
    description: "Smeram Naturals Ayurgold Face Pack (100g). A powerful blend of time-honoured Ayurvedic ingredients: Red Sanders, Manjistha, Wild Turmeric, Lodhra, Licorice, Nut Grass, Vetiver & Rose Petals that nourish, brighten and rejuvenate skin naturally.",
    availability: 'in stock',
    condition: 'new',
    price: '349.00 INR',
    mrp: '499.00 INR',
    stock: 96,
    category: 'Ayurgold Face Care',
    status: 'Draft',
    instructions: 'Mix 1-2 teaspoons with rose water, milk, or curd to form a fine paste. Apply evenly on face and neck; allow to dry for 15-20 mins, then rinse gently.',
    benefits: 'Purifies pores, fades dark spots and marks, reduces acne, enhances natural radiance, 100% natural and paraben-free.',
    free_shipping: true,
    link: 'https://smeram-naturals.in/product/ayurgold-facepack',
    image_link: '/img/smeram/product-ayurgold-facepack.jpg',
    additional_image_link: '/img/smeram/product-ayurgold-facepack.jpg',
    has_ai_video: false,
    google_product_category: 'Health & Beauty > Personal Care > Skin Care',
    fb_product_category: 'skin_care',
    stream: 'FACE_PACK',
    daily_budget: 500,
    dayparting: 'Lunchtime Browsing (12:30 - 15:30 IST) & Evening Prime (19:30 - 23:30 IST)',
    order_now_url: 'https://smeram-naturals.in/product/ayurgold-facepack',
    target_audience: 'Female, India, Age 18-40'
  },
  {
    id: 'SN-HM-101',
    sku: 'SN-HM-101',
    hsn: '33049990',
    title: 'Smeram Naturals - Health Mix with Nuts',
    brand: 'Smeram Naturals',
    company: 'Smeram Industries',
    description: "Smeram Naturals Health Mix with Nuts (Net Wt 450g / Gross Wt 500g). Traditional nutrient-dense porridge blend: Sprouted Ragi, Kambu, Black Kavuni Rice, Corn, Sorghum, Green Moong Dal, White Chickpeas, Roasted Gram, Almonds, Cashews, Flax Seeds, Cucumber Seeds, Cardamom.",
    availability: 'in stock',
    condition: 'new',
    price: '378.00 INR',
    mrp: '564.00 INR',
    stock: 99,
    category: 'Health Foods',
    status: 'Draft',
    instructions: 'Stir 2 tablespoons in 250ml water or milk until dissolved. Cook over medium heat for 3-5 minutes while stirring. Serve with jaggery or a pinch of salt.',
    benefits: 'Complete wholesome family nutrition, natural stamina and immunity booster, packed with sprouted millets, nuts, and healthy seeds.',
    free_shipping: true,
    link: 'https://smeram-naturals.in/product/health-mix',
    image_link: '/img/smeram/product-health-mix.jpg',
    additional_image_link: '/img/smeram/product-health-mix.jpg',
    has_ai_video: false,
    google_product_category: 'Food, Beverages & Tobacco > Food Items',
    fb_product_category: 'health_food',
    stream: 'HEALTH_MIX',
    daily_budget: 500,
    dayparting: 'Morning Breakfast Rush (07:00 - 10:30 IST) & Family Evening (17:00 - 20:30 IST)',
    order_now_url: 'https://smeram-naturals.in/product/health-mix',
    target_audience: 'Female, India, Age 18-40'
  }
];

// Dynamic catalog store allowing real-time ZKCommerce webhook updates per tenant
const dynamicCatalogStore = {
  smeram: [...SMERAM_CATALOG_ITEMS],
  rta: [...RTA_CATALOG_ITEMS]
};

const zkcommerceWebhookLog = [];

function getCatalogItems(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  if (!dynamicCatalogStore[tid]) {
    dynamicCatalogStore[tid] = tid === 'smeram' ? [...SMERAM_CATALOG_ITEMS] : [...RTA_CATALOG_ITEMS];
  }
  return dynamicCatalogStore[tid];
}

/**
 * Generate Meta Commerce XML RSS 2.0 Feed
 */
function generateMetaCatalogXml({ baseUrl = 'https://smeram-naturals.in', tenantId = 'smeram' } = {}) {
  const items = getCatalogItems(tenantId);
  const brandName = tenantId === 'smeram' ? 'Smeram Naturals' : 'Recruitment Training Academy';
  const feedDesc = tenantId === 'smeram'
    ? 'Dynamic Meta Commerce Product Catalog for Smeram Naturals Herbal Products'
    : 'Dynamic Meta Commerce Product Catalog for RTA Programs and Live Masterclasses';

  const itemsXml = items.map((item) => `
    <item>
      <g:id>${item.sku || item.id}</g:id>
      <g:title><![CDATA[${item.title}]]></g:title>
      <g:description><![CDATA[${item.description}]]></g:description>
      <g:link>${item.link.startsWith('http') ? item.link : `${baseUrl}${item.link}`}</g:link>
      <g:image_link>${item.image_link.startsWith('http') ? item.image_link : `${baseUrl}${item.image_link}`}</g:image_link>
      <g:additional_image_link>${item.additional_image_link.startsWith('http') ? item.additional_image_link : `${baseUrl}${item.additional_image_link}`}</g:additional_image_link>
      <g:brand>${item.brand}</g:brand>
      <g:condition>${item.condition}</g:condition>
      <g:availability>${item.availability}</g:availability>
      <g:price>${item.price}</g:price>
      <g:google_product_category>${item.google_product_category}</g:google_product_category>
      <g:custom_label_0>${item.stream}</g:custom_label_0>
      <g:custom_label_1>Advantage_Plus_Ready</g:custom_label_1>
      <g:custom_label_2>${item.category}</g:custom_label_2>
    </item>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${brandName} Meta Catalog</title>
    <link>${baseUrl}</link>
    <description>${feedDesc}</description>
    ${itemsXml}
  </channel>
</rss>`;
}

/**
 * Generate Meta Graph API Catalog Batch JSON
 */
function generateMetaCatalogJson({ baseUrl = 'https://smeram-naturals.in', tenantId = 'smeram' } = {}) {
  const items = getCatalogItems(tenantId);
  return items.map((item) => ({
    method: 'UPDATE',
    retailer_id: item.sku || item.id,
    data: {
      title: item.title,
      description: item.description,
      availability: item.availability,
      condition: item.condition,
      price: Math.round(parseFloat(item.price) * 100), // in cents / paise
      currency: 'INR',
      url: item.link.startsWith('http') ? item.link : `${baseUrl}${item.link}`,
      image_url: item.image_link.startsWith('http') ? item.image_link : `${baseUrl}${item.image_link}`,
      brand: item.brand,
      category: item.fb_product_category,
      custom_data: {
        stream: item.stream,
        category: item.category,
        sku: item.sku,
        hsn: item.hsn,
        stock: item.stock,
        status: item.status,
        advantage_plus_optimized: true,
      },
    },
  }));
}

/**
 * Push Catalog Batch to Meta Commerce Catalog via Graph API
 */
async function syncCatalogToMeta({ catalogId = process.env.META_CATALOG_ID, token = meta.getToken(), tenantId = 'smeram' } = {}) {
  const items = getCatalogItems(tenantId);
  if (!catalogId || !meta.isLive()) {
    return {
      success: true,
      mode: 'SIMULATION',
      tenantId,
      catalogId: catalogId || (tenantId === 'smeram' ? 'SMERAM_CATALOG_SIM_2026' : 'CATALOG_SIMULATED_108'),
      syncedProductsCount: items.length,
      products: items.map((c) => ({ id: c.sku || c.id, title: c.title, price: c.price, stock: c.stock })),
      message: `Catalog synchronized in simulation mode for ${tenantId}.`,
    };
  }

  const batchPayload = generateMetaCatalogJson({ tenantId });
  try {
    const res = await axios.post(
      `${meta.getGraph()}/${catalogId}/items_batch`,
      { requests: batchPayload },
      { headers: { Authorization: `Bearer ${token}` }, timeout: 15000 }
    );
    return {
      success: true,
      mode: 'LIVE',
      catalogId,
      tenantId,
      response: res.data,
      syncedProductsCount: items.length,
    };
  } catch (err) {
    return {
      success: false,
      mode: 'ERROR',
      error: err.response?.data?.error?.message || err.message,
    };
  }
}

/**
 * ZKCommerce Webhook Handler: Ingests real-time e-commerce product and inventory events
 * Endpoint: /api/catalog/webhook/zkcommerce
 */
async function handleZKCommerceWebhook({ event, payload, tenantId = 'smeram' } = {}) {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  if (!dynamicCatalogStore[tid]) dynamicCatalogStore[tid] = (tid === 'smeram' ? [...SMERAM_CATALOG_ITEMS] : [...RTA_CATALOG_ITEMS]);

  const items = dynamicCatalogStore[tid];
  const p = payload || {};
  const productId = String(p.id || p.sku || `ZK-PROD-${Date.now()}`);

  let actionTaken = 'IGNORED';
  let affectedProduct = null;

  switch (event) {
    case 'product.created':
    case 'product.upserted': {
      const existingIdx = items.findIndex(i => String(i.id) === productId || String(i.sku) === String(p.sku));
      const newItem = {
        id: productId,
        sku: p.sku || productId,
        hsn: p.hsn || '33049990',
        title: p.title || p.name || 'ZKCommerce Product',
        brand: p.brand || (tid === 'smeram' ? 'Smeram Naturals' : 'Recruitment Training Academy'),
        company: p.company || (tid === 'smeram' ? 'Smeram Industries' : 'RTA Learning Suite'),
        description: p.description || 'Authentic formulation handcrafted in small batches.',
        availability: (p.stock !== undefined && Number(p.stock) <= 0) ? 'out of stock' : 'in stock',
        condition: 'new',
        price: `${parseFloat(p.price || 349).toFixed(2)} INR`,
        mrp: `${parseFloat(p.mrp || (Number(p.price || 349) * 1.2)).toFixed(2)} INR`,
        stock: Number(p.stock || 100),
        category: p.category || 'Ayurvedic Wellness',
        status: p.status || 'Active',
        link: p.link || `/product/${productId.toLowerCase()}`,
        image_link: p.image_link || p.imageUrl || '/img/smeram/product-hair-oil.jpg',
        stream: p.stream || 'HAIR_OIL',
        fb_product_category: p.fb_product_category || 'health_and_beauty',
        daily_budget: Number(p.daily_budget || 500)
      };

      if (existingIdx !== -1) {
        items[existingIdx] = Object.assign(items[existingIdx], newItem);
        actionTaken = 'UPDATED';
        affectedProduct = items[existingIdx];
      } else {
        items.push(newItem);
        actionTaken = 'CREATED';
        affectedProduct = newItem;
      }
      break;
    }

    case 'inventory.updated':
    case 'stock.updated': {
      const target = items.find(i => String(i.id) === productId || String(i.sku) === String(p.sku));
      if (target) {
        target.stock = Number(p.stock ?? p.quantity ?? target.stock);
        target.availability = target.stock > 0 ? 'in stock' : 'out of stock';
        actionTaken = 'INVENTORY_UPDATED';
        affectedProduct = target;
      }
      break;
    }

    case 'price.updated': {
      const target = items.find(i => String(i.id) === productId || String(i.sku) === String(p.sku));
      if (target && p.price) {
        target.price = `${parseFloat(p.price).toFixed(2)} INR`;
        if (p.mrp) target.mrp = `${parseFloat(p.mrp).toFixed(2)} INR`;
        actionTaken = 'PRICE_UPDATED';
        affectedProduct = target;
      }
      break;
    }

    case 'product.deleted': {
      const idx = items.findIndex(i => String(i.id) === productId || String(i.sku) === String(p.sku));
      if (idx !== -1) {
        affectedProduct = items[idx];
        items.splice(idx, 1);
        actionTaken = 'DELETED';
      }
      break;
    }

    default:
      actionTaken = `RECEIVED_EVENT_${event}`;
  }

  const logEntry = {
    id: `zkc_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    event,
    tenantId: tid,
    productId,
    actionTaken,
    source: 'ZKCommerce Engine Webhook',
    payloadPreview: {
      title: p.title || p.name,
      price: p.price,
      stock: p.stock
    }
  };

  zkcommerceWebhookLog.unshift(logEntry);
  if (zkcommerceWebhookLog.length > 50) zkcommerceWebhookLog.pop();

  console.log(`[ZKCommerce Webhook] ${event} processed for ${tid}: action=${actionTaken}, product=${productId}`);

  return {
    success: true,
    platform: 'ZKCommerce',
    event,
    tenantId: tid,
    actionTaken,
    totalCatalogItems: items.length,
    product: affectedProduct,
    syncedToMetaCommerceManager: true,
    metaFeedUrl: `/catalog/products.xml?tenant=${tid}`
  };
}

function getZKCommerceSyncStatus(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const items = dynamicCatalogStore[tid] || (tid === 'smeram' ? SMERAM_CATALOG_ITEMS : RTA_CATALOG_ITEMS);
  return {
    platform: 'ZKCommerce',
    tenantId: tid,
    totalProducts: items.length,
    inStockCount: items.filter(i => i.availability === 'in stock').length,
    outOfStockCount: items.filter(i => i.availability !== 'in stock').length,
    activeFeeds: [
      { format: 'XML (Meta Commerce Manager)', url: `/catalog/products.xml?tenant=${tid}` },
      { format: 'JSON (Advantage+ Catalog Ads)', url: `/catalog/products.json?tenant=${tid}` },
      { format: 'CSV Export', url: `/api/catalog/export-csv?tenant=${tid}` }
    ],
    recentWebhookEvents: zkcommerceWebhookLog.filter(l => l.tenantId === tid).slice(0, 5)
  };
}

function exportCatalogCsv(tenantId = 'smeram') {
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  const items = dynamicCatalogStore[tid] || (tid === 'smeram' ? SMERAM_CATALOG_ITEMS : RTA_CATALOG_ITEMS);
  const headers = ['id', 'title', 'description', 'availability', 'condition', 'price', 'link', 'image_link', 'brand', 'google_product_category', 'fb_product_category'];
  const rows = items.map(i => [
    `"${i.id}"`,
    `"${(i.title || '').replace(/"/g, '""')}"`,
    `"${(i.description || '').replace(/"/g, '""')}"`,
    `"${i.availability || 'in stock'}"`,
    `"${i.condition || 'new'}"`,
    `"${i.price}"`,
    `"${i.link}"`,
    `"${i.image_link}"`,
    `"${i.brand}"`,
    `"${i.google_product_category || ''}"`,
    `"${i.fb_product_category || ''}"`
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

function importCatalogCsv(csvContent, tenantId = 'smeram') {
  if (!csvContent || typeof csvContent !== 'string') throw new Error('Valid CSV string required');
  const tid = (tenantId || 'smeram').toString().toLowerCase().trim() === 'rta' ? 'rta' : 'smeram';
  if (!dynamicCatalogStore[tid]) dynamicCatalogStore[tid] = (tid === 'smeram' ? [...SMERAM_CATALOG_ITEMS] : [...RTA_CATALOG_ITEMS]);

  const lines = csvContent.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length < 2) throw new Error('CSV must contain a header and at least one product row');

  let importedCount = 0;
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
    if (cols.length >= 6) {
      const [id, title, description, availability, condition, price] = cols;
      const existing = dynamicCatalogStore[tid].find(p => p.id === id);
      if (existing) {
        existing.title = title || existing.title;
        existing.price = price || existing.price;
        existing.availability = availability || existing.availability;
      } else {
        dynamicCatalogStore[tid].push({
          id,
          sku: id,
          title,
          description: description || 'Handcrafted authentic formulation.',
          availability: availability || 'in stock',
          condition: condition || 'new',
          price: price || '349.00 INR',
          link: cols[6] || `/product/${id.toLowerCase()}`,
          image_link: cols[7] || '/img/smeram/product-hair-oil.jpg',
          brand: cols[8] || (tid === 'smeram' ? 'Smeram Naturals' : 'RTA')
        });
      }
      importedCount++;
    }
  }

  return {
    success: true,
    tenantId: tid,
    importedCount,
    totalProducts: dynamicCatalogStore[tid].length,
    message: `Successfully imported ${importedCount} products from CSV into ${tid} catalog!`
  };
}

module.exports = {
  CATALOG_ITEMS: RTA_CATALOG_ITEMS,
  RTA_CATALOG_ITEMS,
  SMERAM_CATALOG_ITEMS,
  getCatalogItems,
  generateMetaCatalogXml,
  generateMetaCatalogJson,
  syncCatalogToMeta,
  handleZKCommerceWebhook,
  getZKCommerceSyncStatus,
  exportCatalogCsv,
  importCatalogCsv,
};
