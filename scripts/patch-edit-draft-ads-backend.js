const fs = require('fs');

console.log('=== Adding Edit Ad & Draft Ad backend methods to lib/smeram-campaigns.js ===\n');

const scPath = 'lib/smeram-campaigns.js';
let sc = fs.readFileSync(scPath, 'utf8');

if (!sc.includes('createOrUpdateCampaign')) {
  const newMethods = `
  async createOrUpdateCampaign(campData = {}) {
    try {
      const stored = await settings.getValue('smeram_campaigns_list', null);
      if (stored && Array.isArray(stored) && stored.length) {
        this.campaigns = stored;
      }
    } catch (e) {}

    const isExisting = Boolean(campData.id);
    let target = isExisting ? this.campaigns.find(c => c.id === campData.id || c.campaignId === campData.id) : null;

    if (!target) {
      target = {
        id: campData.id || \`smeram_camp_\${Date.now()}\`,
        campaignId: campData.campaignId || \`sim_meta_camp_\${Date.now()}\`,
        campaignName: campData.campaignName || 'Smeram Hair Oil - Draft Ad',
        product: campData.product || 'Hair Oil – AI-generated promotional video',
        productKey: campData.productKey || 'HAIR_OIL_AI_VIDEO',
        sku: campData.sku || 'SN-HO-001',
        platform: campData.platform || 'Facebook & Instagram (Reels & Feed)',
        campaignObjective: campData.campaignObjective || 'Sales / Website conversion',
        budget: Number(campData.budget) || 999.99,
        amountSpent: 0.00,
        impressions: 0,
        reach: 0,
        linkClicks: 0,
        websiteVisits: 0,
        conversions: 0,
        conversionValueINR: 0,
        roas: 0.0,
        ctr: '0.00%',
        cpc: '₹0.00',
        campaignStatus: campData.campaignStatus || 'Draft',
        adDestination: campData.adDestination || 'https://smeram-naturals.in/product/hair-oil',
        ctaRecommended: campData.ctaRecommended || 'Shop Now',
        ctaAlternative: campData.ctaAlternative || 'Order Now',
        lastSynced: campData.lastSynced || 'Draft Ad (Not Published Yet)',
        metaAdAccountId: 'act_1188979787029754',
        metaPixelId: '1439741722551615',
        datasetName: 'Dataset-HairOil-AIVideo-AD',
        primaryText: campData.primaryText || '',
        headline: campData.headline || '',
        ads: [
          {
            adId: \`ad_sm_\${Date.now()}\`,
            adName: campData.campaignName || 'Draft Ad',
            adSetName: 'Hair Care Shoppers & Ayurvedic Wellness',
            status: campData.campaignStatus === 'Active' ? 'ACTIVE' : 'DRAFT',
            creativeType: '9:16 Video / Post',
            spend: 0.00,
            impressions: 0,
            clicks: 0,
            conversions: 0
          }
        ]
      };
      this.campaigns.unshift(target);
    } else {
      if (campData.campaignName) target.campaignName = campData.campaignName;
      if (campData.product) target.product = campData.product;
      if (campData.productKey) target.productKey = campData.productKey;
      if (campData.budget) target.budget = Number(campData.budget);
      if (campData.campaignObjective) target.campaignObjective = campData.campaignObjective;
      if (campData.campaignStatus) target.campaignStatus = campData.campaignStatus;
      if (campData.adDestination) target.adDestination = campData.adDestination;
      if (campData.ctaRecommended) target.ctaRecommended = campData.ctaRecommended;
      if (campData.primaryText) target.primaryText = campData.primaryText;
      if (campData.headline) target.headline = campData.headline;
      target.lastEdited = new Date().toISOString();
    }

    try {
      await settings.setValue('smeram_campaigns_list', this.campaigns);
    } catch (e) {}

    return {
      success: true,
      message: \`Campaign "\${target.campaignName}" successfully saved.\`,
      campaign: target
    };
  }

  async deleteCampaign(id) {
    this.campaigns = this.campaigns.filter(c => c.id !== id && c.campaignId !== id);
    try {
      await settings.setValue('smeram_campaigns_list', this.campaigns);
    } catch (e) {}
    return { success: true, message: \`Campaign "\${id}" removed.\` };
  }
`;

  sc = sc.replace(/async runCampaign\(/, `${newMethods}\n  async runCampaign(`);
  fs.writeFileSync(scPath, sc, 'utf8');
  console.log('✓ Added createOrUpdateCampaign and deleteCampaign to lib/smeram-campaigns.js');
}

// Update server.js
const serverPath = 'server.js';
let srv = fs.readFileSync(serverPath, 'utf8');

if (!srv.includes('/api/smeram/campaigns/draft')) {
  const routes = `
app.post('/api/smeram/campaigns/draft', handle(async (req) => {
  const result = await smeramCampaigns.createOrUpdateCampaign({ ...(req.body || {}), campaignStatus: req.body?.campaignStatus || 'Draft' });
  return result;
}));

app.put('/api/smeram/campaigns/:id', handle(async (req) => {
  const result = await smeramCampaigns.createOrUpdateCampaign({ ...(req.body || {}), id: req.params.id });
  return result;
}));

app.delete('/api/smeram/campaigns/:id', handle(async (req) => {
  const result = await smeramCampaigns.deleteCampaign(req.params.id);
  return result;
}));
`;
  srv = srv.replace(
    /app\.post\('\/api\/smeram\/campaigns\/:id\/run',/,
    `${routes}\napp.post('/api/smeram/campaigns/:id/run',`
  );
  fs.writeFileSync(serverPath, srv, 'utf8');
  console.log('✓ Registered /api/smeram/campaigns/draft, PUT, DELETE in server.js');
}
