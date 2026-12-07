const tenants = require('./tenants');
const metalogin = require('./metalogin');
const meta = require('./meta');

async function run({ budgetThreshold = 80 } = {}) {
  const threshold = Math.min(100, Math.max(1, Number(budgetThreshold) || 80));
  const clients = await tenants.listTenants();
  const alerts = [];
  for (const client of clients) {
    let connection;
    try { connection = await metalogin.getStatus(client.id); }
    catch (error) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: error.message || 'Meta connection status could not be loaded.' }); continue; }
    const expiresAt = connection?.tokenExpiresAt ? new Date(connection.tokenExpiresAt) : null;
    if (expiresAt && !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() - Date.now() <= 14 * 86400000) alerts.push({ type: 'TOKEN_EXPIRY', severity: 'WARNING', clientId: client.id, clientName: client.name, message: `Meta token expires ${expiresAt.toISOString()}. Reconnect the client account.` });
    const token = connection?.accessToken || connection?.metaAccessToken;
    if (!token) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: 'Meta is not connected for this client.' }); continue; }
    try {
      const assets = await metalogin.discoverLiveMetaAssets(client.id, token);
      if (!assets.isLiveApiConnected) { alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: 'Meta authorization is not currently verified. Reconnect and verify account access.' }); continue; }
      let spend = 0; let currency = 'INR';
      for (const account of assets.liveAdAccounts || []) {
        currency = account.currency || currency;
        const result = await meta.pullAccountCampaignsWithInsights({ tenantId: client.id, adAccountId: account.id, accessToken: token, datePreset: 'last_30d', limit: 250 });
        for (const campaign of result.campaigns || []) {
          spend += Number(campaign.spend || 0);
          const status = String(campaign.effectiveStatus || campaign.rawStatus || '').toUpperCase();
          if (['DISAPPROVED', 'WITH_ISSUES'].includes(status)) alerts.push({ type: 'CAMPAIGN_STATUS', severity: 'WARNING', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name}: ${status.replace(/_/g, ' ')}.` });
          else if (status === 'PAUSED') alerts.push({ type: 'CAMPAIGN_PAUSED', severity: 'INFO', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name} is paused.` });
          if (Number(campaign.spend) >= 100 && Number(campaign.impressions) > 0 && Number(campaign.clicks) === 0) alerts.push({ type: 'PERFORMANCE', severity: 'WARNING', clientId: client.id, clientName: client.name, campaignId: campaign.metaCampaignId, message: `${campaign.name} spent ${currency} ${Number(campaign.spend).toFixed(2)} with no clicks in the last 30 days.` });
        }
      }
      const budget = Number(client.monthly_budget || 0);
      if (currency === 'INR' && budget > 0 && spend >= budget * threshold / 100) alerts.push({ type: 'BUDGET_THRESHOLD', severity: 'WARNING', clientId: client.id, clientName: client.name, message: `Last 30-day spend is ₹${spend.toFixed(2)} (${Math.round(spend / budget * 100)}% of the ₹${budget.toFixed(2)} client budget).` });
      if (currency === 'INR' && budget > 0 && spend >= budget * 1.5) alerts.push({ type: 'UNUSUAL_SPEND', severity: 'CRITICAL', clientId: client.id, clientName: client.name, message: `Last 30-day spend is more than 150% of the client budget (₹${spend.toFixed(2)}).` });
    } catch (error) {
      alerts.push({ type: 'ACCOUNT_CONNECTION', severity: 'WARNING', clientId: client.id, clientName: client.name, message: error.message || 'Unable to check Meta account health.' });
    }
  }
  return { checkedAt: new Date().toISOString(), thresholdPercent: threshold, alerts, tenantIds: clients.map(client => client.id) };
}

module.exports = { run };
