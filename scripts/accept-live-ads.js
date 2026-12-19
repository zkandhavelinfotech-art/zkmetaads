require('dotenv').config();

const tenantId = String(process.argv.find(arg => arg.startsWith('--tenant='))?.split('=')[1] || 'rta').trim().toLowerCase();
if (!/^[a-z0-9_-]{1,50}$/.test(tenantId)) throw new Error('Use a simple workspace ID with --tenant=<id>.');

async function main() {
  const results = { tenantId, mode: 'READ_ONLY_PROVIDER_ACCEPTANCE', checkedAt: new Date().toISOString(), meta: {}, google: {}, blockers: [] };
  try {
    const metalogin = require('../lib/metalogin');
    const connection = await metalogin.getStatus(tenantId);
    results.meta.credentialsConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
    results.meta.oauthTokenAvailable = Boolean(connection.accessToken || connection.metaAccessToken);
    results.meta.selectedAdAccount = Boolean(connection.selectedAdAccountId);
    if (results.meta.oauthTokenAvailable) {
      const assets = await metalogin.discoverLiveMetaAssets(tenantId, connection.accessToken || connection.metaAccessToken);
      results.meta.liveAssetDiscovery = Boolean(assets.isLiveApiConnected);
      results.meta.authorizedAdAccountCount = (assets.liveAdAccounts || []).length;
      if (connection.selectedAdAccountId && assets.isLiveApiConnected) {
        const meta = require('../lib/meta');
        const campaigns = await meta.pullAccountCampaignsWithInsights({ tenantId, adAccountId: connection.selectedAdAccountId, accessToken: connection.accessToken || connection.metaAccessToken, datePreset: 'last_7d' });
        results.meta.campaignInsightsRead = true;
        results.meta.campaignCount = (campaigns.campaigns || []).length;
        results.meta.insightsSyncedAt = campaigns.syncedAt || null;
      } else results.blockers.push('Select a discovered Meta ad account before running the campaign Insights read check.');
    } else results.blockers.push('Complete Meta OAuth in the workspace to run provider asset and Insights checks.');
  } catch (error) {
    results.meta.error = String(error.message || 'Meta read-only acceptance failed.').slice(0, 300);
    results.blockers.push('Meta live read-only acceptance failed; inspect the Meta integration error in the workspace.');
  }

  try {
    const google = require('../lib/google-ads');
    const readiness = await google.getGoogleAdsReadiness(tenantId);
    results.google.readiness = { ready: readiness.ready, liveConnectionVerified: readiness.liveConnectionVerified, checks: readiness.checks.map(({ id, ready }) => ({ id, ready })) };
    if (readiness.ready) {
      const accounts = await google.listAccessibleCustomers(tenantId);
      results.google.accessibleCustomerCount = accounts.length;
      const sync = await google.syncGoogleCampaigns(tenantId);
      results.google.campaignSync = { succeeded: Boolean(sync.ok), campaignCount: sync.count, source: sync.source };
    } else results.blockers.push('Google Ads acceptance is blocked until OAuth, developer token, and a live-verified customer account are ready.');
  } catch (error) {
    results.google.error = String(error.message || 'Google Ads read-only acceptance failed.').slice(0, 300);
    results.blockers.push('Google Ads live read-only acceptance failed; inspect the Google Ads integration error in the workspace.');
  }

  console.log(JSON.stringify(results, null, 2));
  if (results.blockers.length) process.exitCode = 1;
}

main().catch(error => { console.error(error.message || 'Live provider acceptance could not start.'); process.exitCode = 2; }).finally(() => require('../db').close().catch(() => {}));
