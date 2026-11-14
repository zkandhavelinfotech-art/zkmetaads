/**
 * Pillar 4: Native Meta Commerce Catalog & Advantage+ Creative Integration (Roadmap v0.8.0)
 * Generates XML / JSON product feeds compliant with Meta Commerce Manager & Graph API
 * enabling Advantage+ Dynamic Catalog Ads and automatic product-to-creative pairing.
 */

const axios = require('axios');
const meta = require('./meta');
const settings = require('./settings');

const CATALOG_ITEMS = [
  {
    id: 'RTA_FREE_WEBINAR',
    title: 'RTA Free Live HR & Recruitment Masterclass',
    description: '2-Hour live interactive masterclass with top hiring leaders. Direct recruiter roadmap, LinkedIn sourcing secrets, and job offer blueprints.',
    availability: 'in stock',
    condition: 'new',
    price: '0.00 INR',
    link: '/#webinars',
    image_link: '/img/poster-fresher-masterclass.svg',
    additional_image_link: '/img/poster-fresher-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'FRESHER',
    fb_product_category: 'courses_and_training',
  },
  {
    id: 'RTA_PRP_FRESHER',
    title: 'Professional Recruiter Program (PRP) - Fresher Track',
    description: 'Comprehensive 8-week HR career accelerator with guaranteed interview placement support for college graduates and 0-1 yr job seekers.',
    availability: 'in stock',
    condition: 'new',
    price: '4999.00 INR',
    link: '/#programs',
    image_link: '/img/poster-fresher-masterclass.svg',
    additional_image_link: '/img/poster-fresher-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'FRESHER',
    fb_product_category: 'courses_and_training',
  },
  {
    id: 'RTA_EXP_TA',
    title: 'High-Paid Recruiter Program - Experienced TA Track',
    description: 'Advanced tech sourcing, international hiring, executive salary negotiation, and 30-50 LPA candidate placement mastery.',
    availability: 'in stock',
    condition: 'new',
    price: '9999.00 INR',
    link: '/#programs',
    image_link: '/img/poster-expta-masterclass.svg',
    additional_image_link: '/img/poster-expta-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'EXPERIENCED',
    fb_product_category: 'courses_and_training',
  },
  {
    id: 'RTA_SR_LEAD',
    title: '10X Executive Search & Leadership Mastery',
    description: 'Strategic workforce planning, board-level search retainers, and building high-performing talent acquisition pods for 7+ years leaders.',
    availability: 'in stock',
    condition: 'new',
    price: '19999.00 INR',
    link: '/#programs',
    image_link: '/img/poster-senior-masterclass.svg',
    additional_image_link: '/img/poster-senior-reels-9x16.svg',
    brand: 'Recruitment Training Academy',
    google_product_category: 'Educational Services',
    stream: 'SENIOR',
    fb_product_category: 'courses_and_training',
  },
];

/**
 * Generate Meta Commerce XML RSS 2.0 Feed
 */
function generateMetaCatalogXml({ baseUrl = 'https://rta-recruitment.in' } = {}) {
  const itemsXml = CATALOG_ITEMS.map((item) => `
    <item>
      <g:id>${item.id}</g:id>
      <g:title><![CDATA[${item.title}]]></g:title>
      <g:description><![CDATA[${item.description}]]></g:description>
      <g:link>${baseUrl}${item.link}</g:link>
      <g:image_link>${baseUrl}${item.image_link}</g:image_link>
      <g:additional_image_link>${baseUrl}${item.additional_image_link}</g:additional_image_link>
      <g:brand>${item.brand}</g:brand>
      <g:condition>${item.condition}</g:condition>
      <g:availability>${item.availability}</g:availability>
      <g:price>${item.price}</g:price>
      <g:google_product_category>${item.google_product_category}</g:google_product_category>
      <g:custom_label_0>${item.stream}</g:custom_label_0>
      <g:custom_label_1>Advantage_Plus_Ready</g:custom_label_1>
    </item>`).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>Recruitment Training Academy Meta Catalog</title>
    <link>${baseUrl}</link>
    <description>Dynamic Meta Commerce Product Catalog for RTA Programs and Live Masterclasses</description>
    ${itemsXml}
  </channel>
</rss>`;
}

/**
 * Generate Meta Graph API Catalog Batch JSON
 */
function generateMetaCatalogJson({ baseUrl = 'https://rta-recruitment.in' } = {}) {
  return CATALOG_ITEMS.map((item) => ({
    method: 'UPDATE',
    retailer_id: item.id,
    data: {
      title: item.title,
      description: item.description,
      availability: item.availability,
      condition: item.condition,
      price: Math.round(parseFloat(item.price) * 100), // in cents / paise
      currency: 'INR',
      url: `${baseUrl}${item.link}`,
      image_url: `${baseUrl}${item.image_link}`,
      brand: item.brand,
      category: item.fb_product_category,
      custom_data: {
        stream: item.stream,
        advantage_plus_optimized: true,
      },
    },
  }));
}

/**
 * Push Catalog Batch to Meta Commerce Catalog via Graph API
 */
async function syncCatalogToMeta({ catalogId = process.env.META_CATALOG_ID, token = meta.getToken() } = {}) {
  if (!catalogId || !meta.isLive()) {
    return {
      success: true,
      mode: 'SIMULATION',
      catalogId: catalogId || 'CATALOG_SIMULATED_108',
      syncedProductsCount: CATALOG_ITEMS.length,
      products: CATALOG_ITEMS.map((c) => ({ id: c.id, title: c.title, price: c.price })),
      message: 'Catalog synchronized in simulation mode.',
    };
  }

  const batchPayload = generateMetaCatalogJson();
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
      response: res.data,
      syncedProductsCount: CATALOG_ITEMS.length,
    };
  } catch (err) {
    return {
      success: false,
      mode: 'ERROR',
      error: err.response?.data?.error?.message || err.message,
    };
  }
}

module.exports = {
  CATALOG_ITEMS,
  generateMetaCatalogXml,
  generateMetaCatalogJson,
  syncCatalogToMeta,
};

