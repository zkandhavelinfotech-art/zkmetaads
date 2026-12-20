const db = require('../db');
const metalogin = require('./metalogin');
const meta = require('./meta');

const STEP_DEFINITIONS = [
  { id: 'workspace', title: 'Create your workspace', detail: 'Your private ZKAds workspace is ready.', href: null },
  { id: 'client', title: 'Choose the client workspace', detail: 'Confirm the business or agency client you are setting up.', href: 'agency-clients' },
  { id: 'industry', title: 'Choose an industry journey', detail: 'Review the project scope and audience journey for this client.', href: 'project-overview' },
  { id: 'app_credentials', title: 'Check Meta app credentials', detail: 'The platform app must be configured before customer authorization.', href: 'meta-login' },
  { id: 'meta_oauth', title: 'Connect Meta with OAuth', detail: 'Authorize Meta and verify the required Marketing API permissions.', href: 'meta-login' },
  { id: 'meta_assets', title: 'Select and verify Meta assets', detail: 'Verify the Business portfolio, Page, and ad account for this client. Instagram setup is optional.', href: 'meta-login' },
  { id: 'template', title: 'Review a campaign template', detail: 'Choose a goal-specific starting point and check its required assets.', href: 'ads', manual: true },
  { id: 'paused_campaign', title: 'Create a paused campaign', detail: 'Create the campaign in Meta paused, then review provider approval and delivery states.', href: 'ads' },
  { id: 'journey_report', title: 'Set up follow-up and review reporting', detail: 'Open the client journey and report views before inviting a client to review results.', href: 'workflow-builder', manual: true },
];

function progressKey(tenantId) { return `guided_onboarding_v1_${String(tenantId).trim().toLowerCase()}`; }

async function readSavedProgress(tenantId) {
  const result = await db.query('SELECT setting_value FROM app_settings WHERE setting_key=$1 LIMIT 1', [progressKey(tenantId)]);
  if (!result.rows?.length) return {};
  const raw = result.rows[0].setting_value;
  if (typeof raw !== 'string') return raw || {};
  try { return JSON.parse(raw); } catch (error) { return {}; }
}

async function writeSavedProgress(tenantId, value) {
  const sql = db.client === 'mysql'
    ? `INSERT INTO app_settings (setting_key,setting_value,updated_at) VALUES ($1,$2,$3)
       ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value),updated_at=VALUES(updated_at)`
    : `INSERT INTO app_settings (setting_key,setting_value,updated_at) VALUES ($1,$2,$3)
       ON CONFLICT (setting_key) DO UPDATE SET setting_value=EXCLUDED.setting_value,updated_at=EXCLUDED.updated_at`;
  await db.query(sql, [progressKey(tenantId), JSON.stringify(value), new Date()]);
}

async function liveMetaState(tenantId) {
  const profile = await metalogin.getStatus(tenantId);
  const token = profile?.accessToken || profile?.metaAccessToken || '';
  const accountId = String(profile?.selectedAdAccountId || profile?.adAccountId || '');
  const pageId = String(profile?.selectedPageId || '');
  const permissions = token ? await metalogin.validatePermissions(tenantId).catch(() => ({ liveVerified: false, allGranted: false })) : { liveVerified: false, allGranted: false };
  const oauth = Boolean(token && permissions.liveVerified && permissions.allGranted);
  let accountReachable = false;
  if (oauth && accountId) {
    const access = await meta.verifyAdAccountAccess(tenantId, accountId, token).catch(() => ({ ok: false }));
    accountReachable = Boolean(access.ok);
  }
  let pageAuthorized = false;
  let portfolioAuthorized = false;
  let liveAssets = {};
  if (oauth) {
    liveAssets = await metalogin.discoverLiveMetaAssets(tenantId).catch(() => ({}));
    if (pageId) pageAuthorized = (liveAssets.livePages || []).some((page) => String(page.id) === pageId);
    const portfolioId = String(profile?.businessManagerId || profile?.businessManager || '').match(/\d+/)?.[0] || '';
    portfolioAuthorized = Boolean(portfolioId && (liveAssets.liveBusinesses || []).some((business) => String(business.id) === portfolioId));
  }
  return { oauth, assets: Boolean(oauth && accountReachable && pageAuthorized && portfolioAuthorized), accountId, accountReachable, pageAuthorized, portfolioAuthorized, liveAssets, profile, permissions };
}

async function getProgress(tenantId, user = null) {
  const tid = String(tenantId || '').trim().toLowerCase();
  if (!tid || tid === 'all') throw Object.assign(new Error('A client workspace is required.'), { status: 403 });
  const tenantResult = await db.query('SELECT id,name,industry,agency_id FROM tenants WHERE id=$1 LIMIT 1', [tid]);
  const tenant = tenantResult.rows?.[0];
  if (!tenant) throw Object.assign(new Error('Client workspace was not found.'), { status: 404 });
  const saved = await readSavedProgress(tid);
  const metaState = await liveMetaState(tid);
  const appIdConfigured = Boolean(String(process.env.META_APP_ID || '').trim());
  const appSecretConfigured = Boolean(String(process.env.META_APP_SECRET || '').trim());
  const appConfigured = appIdConfigured && appSecretConfigured;
  const campaignResult = await db.query(
    "SELECT meta_campaign_id, configured_status FROM meta_campaigns WHERE tenant_id=$1 ORDER BY CASE WHEN UPPER(COALESCE(configured_status, '')) = 'PAUSED' THEN 0 ELSE 1 END, created_at DESC LIMIT 3",
    [tid]
  ).catch(() => ({ rows: [] }));
  let pausedCampaignVerified = false;
  let campaignDetail = 'Create a campaign in Meta and save it paused; this step checks its live provider status.';
  if (metaState.assets) {
    for (const candidate of campaignResult.rows || []) {
      if (!/^\d+$/.test(String(candidate.meta_campaign_id || ''))) continue;
      try {
        const synced = await meta.syncSingleCampaignFromMeta({ metaCampaignId: candidate.meta_campaign_id, tenantId: tid, accessToken: metaState.profile?.accessToken || metaState.profile?.metaAccessToken });
        if (String(synced?.campaign?.effectiveStatus || '').toUpperCase() === 'PAUSED') {
          pausedCampaignVerified = true;
          campaignDetail = 'Meta confirmed this campaign is paused.';
          break;
        }
        campaignDetail = 'A saved campaign was found, but Meta did not confirm PAUSED status. Review its live status in Meta.';
      } catch (error) {
        campaignDetail = error.message || 'Could not verify the saved campaign status with Meta.';
      }
    }
  } else if (campaignResult.rows?.length) {
    campaignDetail = 'A campaign is saved locally, but its paused status is unverified until Meta access is live.';
  }
  const derived = {
    workspace: Boolean(tenant.id),
    client: Boolean(tenant.id && String(tenant.name || '').trim() && (tenant.agency_id || !['AGENCY_OWNER', 'AGENCY_ADMIN'].includes(String(user?.role || '').toUpperCase()))),
    industry: Boolean(String(tenant.industry || '').trim()),
    app_credentials: appConfigured,
    meta_oauth: metaState.oauth,
    meta_assets: metaState.assets,
    template: Boolean(saved.completed?.template),
    paused_campaign: pausedCampaignVerified,
    journey_report: Boolean(saved.completed?.journey_report),
  };
  const failure = {
    app_credentials: Boolean(appIdConfigured || appSecretConfigured) && !appConfigured,
    meta_oauth: Boolean(metaState.profile?.accessToken || metaState.profile?.metaAccessToken || metaState.profile?.isConnected) && !metaState.oauth,
    meta_assets: Boolean(metaState.oauth && (metaState.accountId || metaState.profile?.selectedPageId || metaState.profile?.businessManagerId) && !metaState.assets),
    paused_campaign: Boolean((campaignResult.rows || []).length) && !pausedCampaignVerified,
  };
  let previousComplete = true;
  const steps = STEP_DEFINITIONS.map((definition, index) => {
    const prerequisitesMet = previousComplete;
    // Keep progress strictly ordered even when an older campaign or saved flag
    // happens to exist for a later stage.
    const completed = Boolean(prerequisitesMet && derived[definition.id]);
    const current = !completed && prerequisitesMet;
    previousComplete = completed;
    const details = {
      workspace: completed ? 'Workspace record is ready.' : definition.detail,
      client: completed ? 'Client workspace is selected.' : 'Create or open the client workspace that owns this campaign and its reports.',
      industry: completed ? `Saved industry: ${tenant.industry}.` : 'Choose an industry and save its project scope in this workspace.',
      app_credentials: completed ? 'Meta app credentials are configured on the platform.' : 'Meta app credentials are not configured; a platform administrator must set META_APP_ID and META_APP_SECRET.',
      meta_oauth: completed ? 'OAuth token and required Meta permissions passed a live check.' : 'Complete Meta OAuth and allow the required permissions; simulated status does not count.',
      meta_assets: completed ? `Selected Business portfolio, Meta ad account ${metaState.accountId}, and Page are live and accessible.` : 'Select a Business portfolio, Page, and ad account that the authorized Meta token can access.',
      template: completed ? 'A workspace administrator marked a campaign template reviewed.' : 'Review an objective-specific template, then mark it reviewed.',
      paused_campaign: completed ? 'A paused Meta campaign is recorded in this workspace.' : 'Create a campaign in paused state and confirm it appears in this workspace.',
      journey_report: completed ? 'A workspace administrator marked the journey and report views reviewed.' : 'Review this clientâ€™s journey and report views, then mark them reviewed.',
    };
    return {
      ...definition,
      number: index + 1,
      completed,
      current,
      failed: !completed && Boolean(failure[definition.id]),
      failureDetail: !completed && failure[definition.id] ? (definition.id === 'app_credentials' ? 'Both META_APP_ID and META_APP_SECRET are required.' : definition.id === 'meta_oauth' ? (metaState.permissions?.liveError || `Missing permissions: ${(metaState.permissions?.missingScopes || []).join(', ') || 'Meta token validation failed.'}`) : definition.id === 'meta_assets' ? `Portfolio: ${metaState.portfolioAuthorized ? 'OK' : 'not accessible'}; ad account: ${metaState.accountReachable ? 'OK' : 'not accessible'}; Page: ${metaState.pageAuthorized ? 'OK' : 'not accessible'}.` : definition.id === 'paused_campaign' ? campaignDetail : null) : null,
      locked: !completed && !prerequisitesMet,
      detail: definition.id === 'paused_campaign' ? campaignDetail : details[definition.id] || definition.detail,
      completedAt: saved.completedAt?.[definition.id] || null,
    };
  });
  const completedCount = steps.filter((step) => step.completed).length;
  return {
    success: true,
    tenantId: tid,
    tenantName: tenant.name,
    completedCount,
    totalCount: steps.length,
    currentStep: steps.find((step) => step.current)?.id || null,
    complete: completedCount === steps.length,
    steps,
    connection: {
      appCredentialsConfigured: appConfigured,
      appIdConfigured,
      appSecretConfigured,
      metaOauthVerified: metaState.oauth,
      metaAssetsVerified: metaState.assets,
      selectedAdAccountId: metaState.accountId || null,
      source: metaState.assets ? 'LIVE_META_CHECK' : 'NOT_LIVE_VERIFIED',
      pausedCampaignDetail: campaignDetail,
    },
  };
}

async function completeStep(tenantId, stepId, user = null) {
  const tid = String(tenantId || '').trim().toLowerCase();
  const definition = STEP_DEFINITIONS.find((step) => step.id === String(stepId || ''));
  if (!definition || !definition.manual) throw Object.assign(new Error('That onboarding step is completed by a live setup check.'), { status: 400 });
  const progress = await getProgress(tid, user);
  const step = progress.steps.find((item) => item.id === definition.id);
  if (step.completed) return progress;
  if (!step.current) throw Object.assign(new Error('Complete the previous onboarding steps first.'), { status: 409, code: 'ONBOARDING_STEP_LOCKED' });
  const saved = await readSavedProgress(tid);
  const next = {
    completed: { ...(saved.completed || {}), [definition.id]: true },
    completedAt: { ...(saved.completedAt || {}), [definition.id]: new Date().toISOString() },
    updatedAt: new Date().toISOString(),
  };
  await writeSavedProgress(tid, next);
  return getProgress(tid, user);
}

module.exports = { STEP_DEFINITIONS, getProgress, completeStep };




