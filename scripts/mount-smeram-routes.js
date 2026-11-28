const fs = require('fs');

let serverCode = fs.readFileSync('server.js', 'utf8');

const smeramRoutesBlock = `
// =============================================================================
// Smeram Naturals Dedicated E-Commerce Meta Ads, Tracking & WhatsApp CRM APIs
// Strict Isolation: Zero RTA / Masterclass dependencies.
// =============================================================================
const smeramCampaigns = require('./lib/smeram-campaigns');
const smeramCrm = require('./lib/smeram-crm');
const smeramWorkflows = require('./lib/smeram-workflows');
const smeramTracking = require('./lib/smeram-tracking');

// 1. Website Visit Redirection & Meta CAPI Event Dispatcher
app.get('/track/smeram', (req, res) => smeramTracking.handleAdClickAndRedirect(req, res));

// 2. Opt-in from Website / Click-to-WhatsApp Form
app.post('/api/smeram/opt-in', (req, res) => smeramTracking.handleWebsiteOptIn(req, res));

// 3. Purchase Conversion Event from Storefront
app.post('/api/smeram/conversion', (req, res) => smeramTracking.handlePurchaseConversion(req, res));

// 4. Smeram 5 Products & Campaigns Management
app.get('/api/smeram/campaigns', handle(async () => {
  const campaigns = await smeramCampaigns.listCampaigns();
  return { success: true, count: campaigns.length, campaigns };
}));

app.get('/api/smeram/campaigns/:id', handle(async (req) => {
  const campaign = await smeramCampaigns.getCampaign(req.params.id);
  if (!campaign) return { success: false, error: 'Campaign not found' };
  return { success: true, campaign };
}));

app.post('/api/smeram/campaigns/sync', handle(async () => {
  const result = await smeramCampaigns.syncWithMeta();
  return result;
}));

app.post('/api/smeram/campaigns', handle(async (req) => {
  const newCamp = await smeramCampaigns.createCampaign(req.body || {});
  return { success: true, campaign: newCamp };
}));

// 5. Smeram CRM & Customer Database
app.get('/api/smeram/leads', handle(async (req) => {
  const leads = await smeramCrm.listLeads(req.query || {});
  return { success: true, count: leads.length, leads, tags: smeramCrm.SMERAM_TAGS };
}));

app.post('/api/smeram/leads', handle(async (req) => {
  const lead = await smeramCrm.addOrUpdateLead(req.body || {});
  return { success: true, lead };
}));

// 6. Smeram WhatsApp Workflows & Approved Templates
app.get('/api/smeram/workflows', handle(async () => {
  return {
    success: true,
    workflows: smeramWorkflows.SMERAM_WORKFLOWS,
    templates: smeramWorkflows.SMERAM_TEMPLATES,
    icebreakers: smeramWorkflows.SMERAM_ICEBREAKERS
  };
}));

app.post('/api/smeram/workflows/trigger-wf03', handle(async (req) => {
  const result = await smeramWorkflows.executeWF03WebsiteVisit(req.body || {});
  return result;
}));
`;

const anchor = "// 4. Test Leadgen Ingestion Simulator";
if (!serverCode.includes("smeramTracking.handleAdClickAndRedirect")) {
  serverCode = serverCode.replace(anchor, smeramRoutesBlock + "\n" + anchor);
  fs.writeFileSync('server.js', serverCode, 'utf8');
  console.log('Successfully mounted Smeram APIs in server.js');
} else {
  console.log('Smeram APIs already mounted in server.js');
}
