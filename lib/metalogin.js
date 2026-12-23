/**
 * Meta Login for Business & Page Permissions Engine (Meta App Review Compliant)
 * Implements complete Facebook Login for Business OAuth flow, permission granting,
 * Page selection (pages_manage_engagement, pages_manage_posts, pages_read_engagement),
 * authenticated Facebook ad accounts, and multi-tenant workspace isolation.
 */

const axios = require('axios');
const settings = require('./settings');
const meta = require('./meta');
const runtime = require('./runtime');
const secrets = require('./secrets');
const graphApi = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}`;

const DEFAULT_REQUESTED_PERMISSIONS = [
  {
    permission: 'pages_manage_posts',
    category: 'Page Management',
    status: 'NOT_VERIFIED',
    description: 'Allows app to create, publish, and delete posts on behalf of authorized Facebook Pages.',
    featureDemonstrated: 'Publishing campaign promotions and product announcements to audience.',
  },
  {
    permission: 'pages_manage_engagement',
    category: 'Page Management',
    status: 'NOT_VERIFIED',
    description: 'Allows users to designate which Pages the app can access and manage comments/reactions.',
    featureDemonstrated: 'Page designation picker in dashboard and moderating customer questions on posts.',
  },
  {
    permission: 'pages_read_engagement',
    category: 'Page Management',
    status: 'NOT_VERIFIED',
    description: 'Allows app to read posts, follower counts, and engagement metrics from the Page.',
    featureDemonstrated: 'Displaying post impressions, likes, and comment counts within the campaign analytics.',
  },
  {
    permission: 'pages_show_list',
    category: 'Page Management',
    status: 'NOT_VERIFIED',
    description: 'Allows app to retrieve the list of Pages managed by the user.',
    featureDemonstrated: 'Loading the Facebook Page selection dropdown so user can pick their business page.',
  },
  {
    permission: 'ads_management',
    category: 'Advertising',
    status: 'NOT_VERIFIED',
    description: 'Allows app to create and manage Meta Click-to-WhatsApp ad campaigns and custom audiences.',
    featureDemonstrated: 'Automated 5-type Meta campaign setup and 1-click verified lead audience sync.',
  },
  {
    permission: 'leads_retrieval',
    category: 'Lead Generation',
    status: 'NOT_VERIFIED',
    description: 'Allows app to retrieve live leads submitted via Meta Instant Lead Forms.',
    featureDemonstrated: 'Instant lead capture, scoring, and automated CRM pipeline ingestion.',
  },
  {
    permission: 'catalog_management',
    category: 'Catalog & Commerce',
    status: 'NOT_VERIFIED',
    description: 'Allows app to create and manage product catalogs and synchronize SKUs with ZKCommerce.',
    featureDemonstrated: 'Direct sync of 4-SKU Ayurvedic catalog and inventory updates into Meta Advantage+ catalog ads.',
  },
  {
    permission: 'business_management',
    category: 'Business Portfolio',
    status: 'NOT_VERIFIED',
    description: 'Allows app to read and manage business portfolios, ad accounts, and asset role assignments.',
    featureDemonstrated: 'Multi-business portfolio switcher and programmatic ad account provisioning.',
  },
  {
    permission: 'whatsapp_business_management',
    category: 'WhatsApp Business',
    status: 'NOT_VERIFIED',
    description: 'Allows app to manage WhatsApp Business Accounts (WABA) and template dispatches.',
    featureDemonstrated: 'Sending pre-approved automated customer ordering and nurturing workflows.',
  },
];

const TENANT_PROFILES = {};

// Only OAuth/simulation actions populate this cache. Merely opening a workspace
// must never fabricate an authenticated Meta identity or advertising assets.
let inMemoryProfiles = {};

function resolveTenantKey(tenantId) {
  const tid = (tenantId || 'rta').toString().toLowerCase().trim();
  return tid === 'smeram' ? 'smeram' : tid === 'rta' ? 'rta' : tid;
}

function getCachedProfile(tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  return inMemoryProfiles[tid] || null;
}

function getConfiguredMetaToken(tenantId, status = {}, explicitToken = '') {
  const tid = resolveTenantKey(tenantId);
  const envKey = `META_${tid.replace(/[^a-z0-9]/gi, '_').toUpperCase()}_ACCESS_TOKEN`;
  return explicitToken || status.accessToken || status.metaAccessToken || process.env[envKey] || '';
}

/**
 * Returns current Meta Login status, connected profile, active Page, and permissions for a specific tenant
 */
async function getStatus(tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  try {
    const saved = await settings.getValue(`meta_login_profile_${tid}`, null);
    if (saved) {
      let rotated = false;
      const rotatedTokens = {};
      const rotatedPageTokens = {};
      // Hydrate the process cache from durable tenant state so Graph API calls
      // continue using the OAuth token after a server restart.
      for (const key of ['accessToken', 'metaAccessToken', 'googleAccessToken', 'googleRefreshToken']) {
        const value = saved[key];
        if (typeof value === 'string' && value && /^(?:v1:|v2:|dev:)/.test(value)) {
          saved[key] = secrets.decrypt(value);
          if (secrets.needsRotation(value)) { rotatedTokens[key] = secrets.rotate(value); rotated = true; }
        } else if (typeof value === 'string' && value) {
          rotatedTokens[key] = secrets.encrypt(value);
          rotated = true;
        }
      }
      if (Array.isArray(saved.pages)) {
        for (const page of saved.pages) {
          if (typeof page.pageAccessToken === 'string' && page.pageAccessToken && /^(?:v1:|v2:|dev:)/.test(page.pageAccessToken)) {
            const encrypted = page.pageAccessToken;
            page.pageAccessToken = secrets.decrypt(encrypted);
            if (secrets.needsRotation(encrypted)) { rotatedPageTokens[String(page.id || page.pageId || '')] = secrets.rotate(encrypted); rotated = true; }
          } else if (typeof page.pageAccessToken === 'string' && page.pageAccessToken) {
            rotatedPageTokens[String(page.id || page.pageId || '')] = secrets.encrypt(page.pageAccessToken);
            rotated = true;
          }
        }
      }
      if (rotated) {
        const persisted = { ...saved };
        for (const key of ['accessToken', 'metaAccessToken', 'googleAccessToken', 'googleRefreshToken']) {
          if (rotatedTokens[key]) persisted[key] = rotatedTokens[key];
        }
        if (Array.isArray(persisted.pages)) persisted.pages = persisted.pages.map(page => ({ ...page, ...(rotatedPageTokens[String(page.id || page.pageId || '')] ? { pageAccessToken: rotatedPageTokens[String(page.id || page.pageId || '')] } : {}) }));
        await settings.setValue(`meta_login_profile_${tid}`, persisted);
      }
      inMemoryProfiles[tid] = saved;
      return { ...saved, tenantId: tid, connected: Boolean(saved.isConnected), googleConnected: Boolean(saved.googleConnected) };
    }
  } catch (error) {
    throw Object.assign(new Error(`Could not read the Meta connection state for workspace ${tid}: ${error.message}`), { status: 503, code: 'META_CONNECTION_READ_FAILED' });
  }
  const cached = inMemoryProfiles[tid];
  if (cached) return { ...cached, tenantId: tid, connected: Boolean(cached.isConnected), googleConnected: Boolean(cached.googleConnected) };
  return {
    tenantId: tid,
    isConnected: false,
    connected: false,
    connectionMode: 'NOT_CONNECTED',
    googleConnected: false,
    gmailAccount: '',
    googleEmail: '',
    permissions: [],
    pages: [],
    assetAssignments: [],
    posts: [],
  };
}

async function getPublicStatus(tenantId = 'rta') {
  const status = await getStatus(tenantId);
  const safe = { ...status };
  delete safe.accessToken;
  delete safe.metaAccessToken;
  delete safe.googleAccessToken;
  delete safe.googleRefreshToken;
  safe.pages = (safe.pages || []).map(({ pageAccessToken, ...page }) => page);
  return {
    ...safe,
    accessTokenConfigured: Boolean(getConfiguredMetaToken(tenantId, status)),
    connectionState: status.connectionMode === 'SIMULATION'
      ? 'DEMO'
      : getConfiguredMetaToken(tenantId, status) ? 'CREDENTIALS_CONFIGURED' : 'NOT_CONNECTED',
    liveConnectionVerified: false,
    isDemoData: status.connectionMode === 'SIMULATION',
    accessTokenPreview: secrets.redact(status.accessToken || status.metaAccessToken),
  };
}

/**
 * Saves Meta profile and designated Pages after OAuth login per tenant
 */
async function saveStatus(profileData = {}, tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId || profileData.tenantId);
  const current = await getStatus(tid);
  const updated = {
    ...current,
    ...profileData,
    tenantId: tid,
    isConnected: profileData.isConnected ?? current.isConnected ?? false,
    updatedAt: new Date().toISOString(),
  };

  inMemoryProfiles[tid] = updated;
  try {
    const persisted = { ...updated };
    for (const key of ['accessToken', 'metaAccessToken', 'googleAccessToken', 'googleRefreshToken']) {
      if (persisted[key]) {
        const value = String(persisted[key]);
        persisted[key] = /^(?:v1:|v2:|dev:)/.test(value) ? secrets.rotate(value) : secrets.encrypt(value);
      }
    }
    if (Array.isArray(persisted.pages)) persisted.pages = persisted.pages.map((page) => ({
      ...page,
      pageAccessToken: page.pageAccessToken
        ? (/^(?:v1:|v2:|dev:)/.test(String(page.pageAccessToken)) ? secrets.rotate(String(page.pageAccessToken)) : secrets.encrypt(page.pageAccessToken))
        : page.pageAccessToken,
    }));
    await settings.setValue(`meta_login_profile_${tid}`, persisted);
  } catch (error) {
    delete inMemoryProfiles[tid];
    throw Object.assign(new Error(`Could not securely save the Meta connection state: ${error.message}`), { status: 503, code: 'META_CONNECTION_PERSISTENCE_FAILED' });
  }

  return updated;
}

/**
 * Disconnects Meta account for a specific tenant
 */
async function disconnect(tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  status.isConnected = false;
  status.connectionMode = status.googleConnected ? 'GOOGLE_OAUTH_VERIFIED' : 'NOT_CONNECTED';
  status.accessToken = null;
  status.metaAccessToken = null;
  status.pages = [];
  status.portfolios = [];
  status.selectedPageId = null;
  status.selectedAdAccountId = null;
  status.adAccountId = null;
  status.disconnectedAt = new Date().toISOString();
  await saveStatus(status, tid);
  return { success: true, tenantId: tid, isConnected: false, googleConnected: Boolean(status.googleConnected) };
}
async function connectSimulated({
  tenantId = 'rta',
  userName = null,
  userEmail = null,
  selectedPageId = null,
  permissions = DEFAULT_REQUESTED_PERMISSIONS,
} = {}) {
  if (!runtime.allowsSimulation()) throw Object.assign(new Error('Simulated Meta connections are disabled in production. Use Meta OAuth to connect live assets.'), { status: 403, code: 'META_SIMULATION_DISABLED' });
  const tid = resolveTenantKey(tenantId);
  const updated = {
    tenantId: tid,
    isConnected: true,
    connectionMode: 'SIMULATION',
    isDemoData: true,
    userName: userName || 'Demo Meta connection',
    userEmail: userEmail || '',
    selectedPageId: null,
    selectedAdAccountId: null,
    pages: [],
    portfolios: [],
    connectedAt: new Date().toISOString(),
    tokenExpiresAt: null,
    permissions: (permissions.length ? permissions : DEFAULT_REQUESTED_PERMISSIONS).map((item) => ({ ...item, status: 'NOT_VERIFIED' })),
  };

  return await saveStatus(updated, tid);
}

/**
 * List authorized Facebook Pages for a specific tenant
 */
async function listPages(tenantId = 'rta') {
  const status = await getStatus(tenantId);
  return status.pages || [];
}

/**
 * Designate active Page for posts & ads per tenant
 */
async function selectPage(pageId, tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const page = (status.pages || []).find((p) => String(p.id) === String(pageId));
  if (!page) {
    throw new Error(`Page with ID ${pageId} not found in authorized Pages for workspace ${tid}.`);
  }

  status.selectedPageId = String(pageId);
  return await saveStatus(status, tid);
}

/**
 * Show Data Usage: Create and Publish a Post on the tenant's designated Facebook Page
 */
async function publishPagePost({
  tenantId = 'rta',
  pageId,
  message,
  imageUrl,
  stream = 'FRESHER',
} = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const targetPageId = pageId || status.selectedPageId;
  const page = (status.pages || []).find((p) => String(p.id) === String(targetPageId)) || status.pages?.[0];

  if (!page) {
    throw Object.assign(new Error(`No live authorized Facebook Page is selected for workspace ${tid}.`), { status: 412, code: 'META_PAGE_NOT_SELECTED' });
  }

  const isSmeram = (tid === 'smeram');
  const postText = message || (isSmeram
    ? '🌿 Traditional Sneha-Kalka Drava Hair Oil - 18 wild-crafted herbs slow-boiled in pure wood-pressed coconut oil. Clinically formulated for hair fall & dandruff control. Tap WhatsApp to order COD (₹349) with free shipping!'
    : `🚀 FREE LIVE WEBINAR: Start Your HR Career in Recruitment! This Saturday 11:00 AM IST. Send WhatsApp "${stream === 'EXPERIENCED' ? 'EXP_TA' : stream === 'SENIOR' ? 'SR_LEAD' : 'HR_FRESHER'}" to reserve your free seat!`);

  const postImage = imageUrl || (isSmeram ? '/img/poster-smeram-hair-oil.svg' : '/img/poster-fresher-masterclass.svg');

  const effectiveToken = page.pageAccessToken || meta.getToken(tid);
  if (!meta.isLive(tid) || !effectiveToken) throw Object.assign(new Error('Live Meta Page publishing is unavailable until the workspace has an authorized Page token.'), { status: 412, code: 'META_LIVE_PAGE_PUBLISHING_REQUIRED' });
  let liveResult;
  try {
    const res = await axios.post(`${meta.getGraph()}/${targetPageId}/feed`, { message: postText }, { headers: { Authorization: `Bearer ${effectiveToken}` }, timeout: 15000 });
    liveResult = res.data;
  } catch (error) {
    throw Object.assign(new Error(`Meta did not publish this Page post: ${error.response?.data?.error?.message || error.message}`), { status: error.response?.status || 502, code: 'META_PAGE_PUBLISH_FAILED' });
  }
  if (!liveResult?.id) throw Object.assign(new Error('Meta returned no post ID, so the post was not recorded as published.'), { status: 502, code: 'META_PAGE_PUBLISH_UNCONFIRMED' });
  const postId = String(liveResult.id);
  const newPost = {
    id: postId,
    tenantId: tid,
    pageId: targetPageId,
    pageName: page.name,
    message: postText,
    imageUrl: postImage,
    publishedAt: new Date().toISOString(),
    status: 'PUBLISHED',
    likesCount: null,
    commentsCount: null,
    sharesCount: null,
    permalinkUrl: null,
    mode: 'LIVE_GRAPH_API',
  };

  if (!Array.isArray(status.posts)) status.posts = [];
  status.posts.unshift(newPost);
  await saveStatus(status, tid);

  console.log(`[Meta Page Post] Published post ${postId} for tenant "${tid}" on Page "${page.name}": "${postText.slice(0, 60)}..."`);
  return {
    success: true,
    tenantId: tid,
    post: newPost,
  };
}

/**
 * List published Posts on the designated Facebook Page for a specific tenant
 */
async function listPagePosts(pageId, tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const targetPageId = pageId || status.selectedPageId;
  const posts = status.posts || [];
  return posts.filter((p) => !pageId || String(p.pageId) === String(targetPageId));
}

/**
 * Returns authenticated Facebook Ad Account details & token status for a specific tenant
 */
async function getAdAccountAuth(tenantId = 'rta') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const hasToken = Boolean(getConfiguredMetaToken(tid, status));
  const liveConnected = Boolean(hasToken && ['LIVE_META_OAUTH', 'LIVE_META_TOKEN'].includes(status.connectionMode));
  const badge = liveConnected
    ? (status.selectedAdAccountId && status.selectedPageId ? 'LIVE ASSETS SELECTED - RUN READINESS CHECK' : 'OAUTH CONNECTED - ASSET SELECTION REQUIRED')
    : 'NOT LIVE VERIFIED';
  return {
    tenantId: tid,
    adAccountId: liveConnected ? (status.selectedAdAccountId || status.adAccountId) : null,
    adAccountName: liveConnected ? status.adAccountName : null,
    adAccountStatus: badge,
    statusBadge: badge,
    active: liveConnected,
    businessManager: liveConnected ? (status.businessManagerId || status.businessManager) : null,
    businessManagerId: liveConnected ? (status.businessManagerId || status.businessManager) : null,
    pixelId: liveConnected ? (status.selectedPixelId || null) : null,
    wabaId: status.wabaId,
    phoneNumberId: status.phoneNumberId,
    wabaProvider: status.wabaProvider,
    tokenExpiresAt: status.tokenExpiresAt,
    isConnected: liveConnected,
    googleConnected: Boolean(status.googleConnected),
    gmailAccount: status.gmailAccount || '',
    googleEmail: status.googleEmail || status.gmailAccount || '',
    pagesCount: liveConnected ? (status.pages || []).length : 0,
    activePageName: liveConnected ? status.pages?.find(p => String(p.id) === String(status.selectedPageId))?.name : null,
  };
}

/**
 * Connect / Link Google Workspace or Gmail Account per tenant
 */
async function connectGoogle({ tenantId = 'smeram', gmail = '', password = '', userName = '', googleAccessToken = '' } = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const cleanEmail = String(gmail || '').trim().toLowerCase();
  if (!cleanEmail) throw Object.assign(new Error('A verified Google account email is required.'), { status: 400 });
  if (!googleAccessToken) throw Object.assign(new Error('Connect Google through OAuth. Password-based or unverified Google links are not accepted.'), { status: 412, code: 'GOOGLE_OAUTH_REQUIRED' });
  const axios = require('axios');
  const tokenInfo = await axios.get(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(googleAccessToken)}`, { timeout: 5000 });
  if (String(tokenInfo.data?.email || '').toLowerCase() !== cleanEmail || ![true, 'true'].includes(tokenInfo.data?.email_verified)) {
    throw Object.assign(new Error('The Google OAuth token does not verify the selected account email.'), { status: 403, code: 'GOOGLE_OAUTH_IDENTITY_MISMATCH' });
  }
  const effectiveName = (userName && userName.trim()) || status.userName || cleanEmail;

  status.googleConnected = true;
  if (!status.isConnected) status.connectionMode = 'GOOGLE_OAUTH_VERIFIED';
  status.gmailAccount = cleanEmail;
  status.googleEmail = cleanEmail;
  status.googleUserName = effectiveName;
  status.googleAccessToken = googleAccessToken || null;
  status.lastGoogleAuthAt = new Date().toISOString();
  status.googleAuthMethod = 'GOOGLE_OAUTH_TOKEN';
  status.googleTokenExpiresAt = tokenInfo.data?.expires_in
    ? new Date(Date.now() + Number(tokenInfo.data.expires_in) * 1000).toISOString()
    : null;

  await saveStatus(status, tid);
  console.log(`[Meta Auth] Google/Gmail account connected for tenant "${tid}": ${cleanEmail} (${effectiveName})`);
  return {
    success: true,
    tenantId: tid,
    gmailAccount: cleanEmail,
    googleUserName: effectiveName,
    googleConnected: true,
    lastGoogleAuthAt: status.lastGoogleAuthAt,
    authMethod: status.googleAuthMethod,
    statusBadge: 'GOOGLE IDENTITY VERIFIED',
  };
}

/**
 * Disconnects Google Workspace / Gmail Account for a specific tenant
 */
async function disconnectGoogle(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  status.googleConnected = false;
  status.gmailAccount = '';
  status.googleEmail = '';
  status.googleUserName = '';
  status.lastGoogleAuthAt = null;
  status.googleAuthMethod = null;
  status.googleAccessToken = null;
  await saveStatus(status, tid);
  console.log(`[Meta Auth] Google/Gmail account disconnected for tenant "${tid}".`);
  return {
    success: true,
    tenantId: tid,
    googleConnected: false,
    message: 'Google account disconnected successfully.'
  };
}

/**
 * Live Verify Google Workspace / Gmail Connection Status for a specific tenant
 */
async function verifyGoogleConnection(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const isConn = Boolean(status.googleConnected && status.googleAccessToken && (status.gmailAccount || status.googleEmail));
  const email = status.gmailAccount || status.googleEmail || null;

  if (!isConn) {
    return {
      success: false,
      tenantId: tid,
      googleConnected: false,
      status: 'DISCONNECTED',
      message: 'No Google account is currently connected for this workspace tenant.'
    };
  }

  let verifyRes;
  try {
    const axios = require('axios');
    verifyRes = await axios.get(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(status.googleAccessToken)}`, { timeout: 5000 });
  } catch (error) {
    return { success: false, tenantId: tid, googleConnected: false, status: 'NOT_VERIFIED', liveVerified: false, message: 'Google rejected or could not verify the stored OAuth token. Reconnect the account.' };
  }
  const tokenVerified = String(verifyRes.data?.email || '').toLowerCase() === String(email || '').toLowerCase();
  const authType = tokenVerified ? `Google OAuth 2.0 (expires in ${verifyRes.data?.expires_in || 'unknown'}s)` : 'Google OAuth identity mismatch';

  return {
    success: tokenVerified,
    tenantId: tid,
    googleConnected: true,
    status: tokenVerified ? 'LIVE_VERIFIED' : 'NOT_VERIFIED',
    email: email,
    userName: status.googleUserName || status.userName || 'Authorized User',
    authMethod: authType,
    tokenVerified,
    connectedAt: status.lastGoogleAuthAt || status.connectedAt || new Date().toISOString(),
    liveVerified: tokenVerified,
    checkedAt: new Date().toISOString()
  };
}

/**
 * Update and Authenticate Facebook / Meta Ad Account details per tenant
 */
async function updateAdAccount({
  tenantId = 'smeram',
  adAccountId = '',
  businessManagerId = '',
  pageId = '',
  pageName = '',
  userId = '',
  userName = '',
  gmail = '',
  accessToken = ''
} = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = { ...(await getStatus(tid)) };
  if (!accessToken || !String(accessToken).trim()) throw Object.assign(new Error('Meta credentials cannot be marked connected without a verifiable access token. Use Meta OAuth or provide a live token.'), { status: 400, code: 'META_TOKEN_REQUIRED' });
  const cleanToken = String(accessToken).trim();
  let liveAssets;

  {
    status.accessToken = cleanToken;
    status.metaAccessToken = cleanToken;
    status.hasLiveToken = true;
    // Probe live Graph API to auto-fill details if token is valid
    try {
      const meRes = await axios.get(`${graphApi()}/me`, { params: { fields: 'id,name,picture', access_token: cleanToken }, timeout: 10000 });
      if (!meRes.data?.id) throw new Error('Meta returned no authenticated user.');
      if (!userName) status.userName = meRes.data.name;
      if (!userId) status.userId = meRes.data.id;
      if (meRes.data.picture?.data?.url) status.profilePicture = meRes.data.picture.data.url;
      liveAssets = await discoverLiveMetaAssets(tid, cleanToken);
      status.pages = liveAssets.livePages || [];
      status.portfolios = liveAssets.availableBusinesses || [];
    } catch (err) {
      throw Object.assign(new Error(`Meta token verification failed: ${err.response?.data?.error?.message || err.message}`), { status: 401, code: 'META_TOKEN_INVALID' });
    }
  }

  if (adAccountId && adAccountId.trim()) {
    let cleanAdAcc = adAccountId.trim();
    if (!cleanAdAcc.startsWith('act_')) cleanAdAcc = `act_${cleanAdAcc}`;
    if (!(liveAssets?.liveAdAccounts || []).some((item) => item.id === cleanAdAcc)) throw Object.assign(new Error('The selected ad account was not returned as authorized by Meta. Discover live assets and select an authorized account.'), { status: 403, code: 'META_ASSET_NOT_AUTHORIZED' });
    status.selectedAdAccountId = cleanAdAcc;
    status.adAccountId = cleanAdAcc;
    status.adAccountName = liveAssets.liveAdAccounts.find((item) => item.id === cleanAdAcc)?.name || '';
  }

  if (businessManagerId && businessManagerId.trim()) {
    const businessId = businessManagerId.trim().match(/^\d+/)?.[0];
    if (!businessId || !(liveAssets?.availableBusinesses || []).some((business) => String(business.id) === businessId)) throw Object.assign(new Error('The selected Business Portfolio was not returned as authorized by Meta.'), { status: 403, code: 'META_ASSET_NOT_AUTHORIZED' });
    status.businessManagerId = businessManagerId.trim();
  }

  if (userId && userId.trim() && String(userId) !== String(liveAssets?.liveUser?.id)) throw Object.assign(new Error('The supplied Meta user ID does not match the authenticated OAuth identity.'), { status: 403, code: 'META_IDENTITY_MISMATCH' });
  if (liveAssets?.liveUser?.id) status.userId = String(liveAssets.liveUser.id);

  if (userName && userName.trim()) {
    status.userName = userName.trim();
  }

  if (gmail && gmail.trim()) {
    status.gmailAccount = gmail.trim();
    status.googleEmail = gmail.trim();
    status.userEmail = gmail.trim();
    status.googleConnected = true;
  }

  if (pageId && pageId.trim()) {
    const actualPage = (liveAssets?.livePages || []).find((page) => String(page.id) === String(pageId.trim()));
    if (!actualPage) throw Object.assign(new Error('The selected Page was not returned as authorized by Meta. Discover live assets and select an authorized Page.'), { status: 403, code: 'META_ASSET_NOT_AUTHORIZED' });
    status.selectedPageId = String(actualPage.id);
    status.instagramActorId = actualPage.instagramActorId || null;
  }

  status.isConnected = true;
  status.connectionMode = 'LIVE_META_TOKEN';
  status.adAccountStatus = status.selectedAdAccountId ? 'LIVE ASSET DISCOVERED' : 'OAUTH CONNECTED · ASSET SELECTION REQUIRED';

  await saveStatus(status, tid);
  console.log(`[Meta Auth] Ad Account credentials updated & authenticated for tenant "${tid}": ${status.selectedAdAccountId}`);

  const safeProfile = { ...status };
  delete safeProfile.accessToken;
  delete safeProfile.metaAccessToken;
  safeProfile.pages = (safeProfile.pages || []).map(({ pageAccessToken, ...page }) => page);
  return {
    success: true,
    tenantId: tid,
    adAccountId: status.selectedAdAccountId,
    businessManagerId: status.businessManagerId,
    selectedPageId: status.selectedPageId,
    statusBadge: status.adAccountStatus,
    accessTokenConfigured: Boolean(status.accessToken || status.metaAccessToken),
    accessTokenPreview: secrets.redact(status.accessToken || status.metaAccessToken),
    profile: safeProfile
  };
}

/**
 * 1. Token Auto-Refresh / Long-Lived Token Exchange
 */
async function refreshLongLivedToken(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const token = status.accessToken || status.metaAccessToken || '';
  if (!token) throw Object.assign(new Error('Connect Meta through OAuth before refreshing the token.'), { status: 412, code: 'META_CREDENTIALS_MISSING' });
  if (!process.env.META_APP_ID || !process.env.META_APP_SECRET) throw Object.assign(new Error('Set META_APP_ID and META_APP_SECRET to exchange the Meta token.'), { status: 503, code: 'META_OAUTH_NOT_CONFIGURED' });
  let exchange;
  try {
    const response = await axios.get(`${graphApi()}/oauth/access_token`, {
      params: { grant_type: 'fb_exchange_token', client_id: process.env.META_APP_ID, client_secret: process.env.META_APP_SECRET, fb_exchange_token: token }, timeout: 15000,
    });
    exchange = response.data;
  } catch (error) {
    const message = error.response?.data?.error?.message || error.message;
    throw Object.assign(new Error(`Meta could not extend this token. Reconnect the account through OAuth. ${message}`), { status: 502, code: 'META_TOKEN_EXCHANGE_FAILED' });
  }
  if (!exchange?.access_token) throw Object.assign(new Error('Meta returned no renewed token. Reconnect through OAuth.'), { status: 502, code: 'META_TOKEN_EXCHANGE_FAILED' });
  const expiresAt = status.tokenExpiresAt ? new Date(status.tokenExpiresAt) : null;
  const diffDays = expiresAt && !Number.isNaN(expiresAt.getTime()) ? Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 86400000)) : null;
  const newExpiry = exchange.expires_in ? new Date(Date.now() + Number(exchange.expires_in) * 1000).toISOString() : null;
  status.accessToken = exchange.access_token;
  status.metaAccessToken = exchange.access_token;
  status.tokenExpiresAt = newExpiry;
  status.lastTokenRefreshAt = new Date().toISOString();
  status.tokenExchangeStatus = 'META_EXCHANGE_SUCCEEDED';
  await saveStatus(status, tid);
  return {
    success: true,
    tenantId: tid,
    daysExtended: newExpiry ? Math.max(0, Math.round((new Date(newExpiry).getTime() - Date.now()) / 86400000)) : null,
    previousDaysRemaining: diffDays,
    tokenExpiresAt: newExpiry,
    message: newExpiry ? 'Meta returned a renewed token and expiry.' : 'Meta returned a renewed token without an expiry timestamp.'
  };
}

/**
 * 2. Multi-Business Portfolio Switcher
 */
async function switchBusinessPortfolio({ tenantId = 'smeram', portfolioId = '' } = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  if (!Array.isArray(status.portfolios)) status.portfolios = [];

  const target = status.portfolios.find(p => String(p.id) === String(portfolioId) || String(p.businessId) === String(portfolioId));
  if (target) {
    status.portfolios.forEach(p => { p.isPrimary = (p.id === target.id); });
    status.selectedBusinessPortfolioId = String(target.id);
    status.businessManagerId = String(target.id);
    await saveStatus(status, tid);
    return {
      success: true,
      tenantId: tid,
      activePortfolio: target,
      message: `Active Meta Business Portfolio switched to "${target.name}" (${target.id})`
    };
  }

  return {
    success: false,
    tenantId: tid,
    message: `Portfolio ${portfolioId} not found for workspace ${tid}`,
    availablePortfolios: status.portfolios
  };
}

/**
 * 4. Granular Scope Delta Inspector
 */
async function validatePermissions(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  let grantedPermissions = [];
  let liveError = null;
  const token = getConfiguredMetaToken(tid, status);
  if (token) {
    try {
      const response = await axios.get(`https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v27.0'}/me/permissions`, {
        params: { access_token: token }, timeout: 10000,
      });
      grantedPermissions = (response.data?.data || []).filter((item) => item.status === 'granted').map((item) => item.permission);
    } catch (error) {
      liveError = error.response?.data?.error?.message || error.message;
    }
  }

  const requiredScopes = ['ads_management', 'ads_read', 'business_management', 'pages_show_list', 'pages_read_engagement'];
  const missingScopes = requiredScopes.filter(s => !grantedPermissions.includes(s));

  const allGranted = missingScopes.length === 0;
  const statusText = allGranted ? 'ALL_GRANTED' : 'PARTIAL_PERMISSIONS';

  return {
    success: Boolean(token && !liveError),
    tenantId: tid,
    statusText,
    allGranted,
    grantedPermissions,
    missingScopes,
    totalScopesRequested: DEFAULT_REQUESTED_PERMISSIONS.length,
    grantedCount: grantedPermissions.length,
    needsReauthorization: !allGranted,
    liveVerified: Boolean(token && !liveError),
    source: token && !liveError ? 'META_GRAPH_API' : 'UNVERIFIED',
    liveError,
    message: allGranted 
      ? 'All required Meta Business permissions are active and verified.'
      : `Missing required permissions: ${missingScopes.join(', ')}. Re-authorization required.`
  };
}

/**
 * 5. Programmatic Meta Ad Account Creation
 */
async function createAdAccount() {
  throw Object.assign(new Error('ZKAds cannot provision a Meta ad account. Create the account in Meta Business Settings, then connect and select it in ZKAds.'), { status: 501, code: 'META_ACCOUNT_PROVISIONING_UNSUPPORTED' });
}
async function createFacebookPage() {
  throw Object.assign(new Error('ZKAds cannot create a Facebook Page. Create it in Meta, grant the required app access, then select it in ZKAds.'), { status: 501, code: 'META_PAGE_CREATION_UNSUPPORTED' });
}

async function verifyInstagramLink({ tenantId = 'smeram', pageId = '', instagramHandle = '' } = {}) {
  const result = await detectInstagram({ tenantId, pageId });
  if (!result.verified) throw Object.assign(new Error(result.message), { status: 412, code: 'INSTAGRAM_LINK_NOT_VERIFIED' });
  if (!result.isLinked) throw Object.assign(new Error('The selected Facebook Page has no linked Instagram professional account.'), { status: 409, code: 'INSTAGRAM_NOT_LINKED' });
  const requested = String(instagramHandle || '').replace(/^@/, '').toLowerCase();
  const detected = String(result.instagramHandle || '').replace(/^@/, '').toLowerCase();
  if (requested && requested !== detected) throw Object.assign(new Error('The Instagram username does not match the account returned by Meta.'), { status: 409, code: 'INSTAGRAM_ACCOUNT_MISMATCH' });
  return { ...result, success: true, message: `Instagram account ${result.instagramHandle} was verified from Meta.` };
}

/**
 * Unpair Instagram account from Facebook Page
 */
async function unpairInstagram({ tenantId = 'smeram', pageId = '' } = {}) {
  throw Object.assign(new Error('Unlink the Instagram account in Meta Business Settings, then refresh the asset connection in ZKAds.'), { status: 501, code: 'INSTAGRAM_UNPAIR_UNSUPPORTED' });
}

/**
 * Live detection of Instagram Professional Account linked to Facebook Page via Graph API
 */
async function detectInstagram({ tenantId = 'smeram', pageId = '' } = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const targetPage = status.pages?.find(p => String(p.id) === String(pageId)) || status.pages?.[0];
  const token = getConfiguredMetaToken(tid, status);
  if (!targetPage || !token) return { success: false, verified: false, tenantId: tid, pageId: targetPage?.id || null, pageName: targetPage?.name || null, instagramHandle: null, instagramActorId: null, isLinked: null, source: 'UNVERIFIED', message: 'Connect Meta and select an authorized Page before checking its Instagram link.' };
  try {
    const res = await axios.get(`${graphApi()}/${targetPage.id}`, { params: { fields: 'id,name,instagram_business_account{id,username,name,profile_picture_url}', access_token: token }, timeout: 7000 });
    const ig = res.data?.instagram_business_account || null;
    const detectedHandle = ig?.username ? `@${ig.username}` : null;
    const updatedPage = { ...targetPage, instagramHandle: detectedHandle, instagramActorId: ig?.id || null, instagramLinked: Boolean(ig), instagramVerifiedAt: new Date().toISOString() };
    status.pages = status.pages.map((page) => String(page.id) === String(targetPage.id) ? updatedPage : page);
    await saveStatus(status, tid);
    return { success: true, verified: true, tenantId: tid, pageId: targetPage.id, pageName: res.data?.name || targetPage.name, instagramHandle: detectedHandle, instagramActorId: ig?.id || null, isLinked: Boolean(ig), source: 'META_GRAPH_API', message: ig ? 'Instagram link verified from Meta.' : 'Meta reports no Instagram professional account linked to this Page.' };
  } catch (error) {
    return { success: false, verified: false, tenantId: tid, pageId: targetPage.id, pageName: targetPage.name, instagramHandle: null, instagramActorId: null, isLinked: null, source: 'META_GRAPH_API_ERROR', message: error.response?.data?.error?.message || error.message };
  }
}

/**
 * 7. Assign Assets and Roles Permission in Meta Ads Manager
 */
async function assignMetaAssetRole({ tenantId = 'smeram', businessId = '', assetId = '', assetType = 'AD_ACCOUNT', userOrSystemUserId = '', role = 'ADVERTISE' } = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);

  if (!assetId || !userOrSystemUserId) throw Object.assign(new Error('An authorized asset ID and ZKAds team member identifier are required.'), { status: 400 });

  const validRoles = ['ADMINISTER', 'MANAGE', 'ADVERTISE', 'ANALYZE'];
  const effectiveRole = validRoles.includes(role.toUpperCase()) ? role.toUpperCase() : 'ADVERTISE';
  const cleanType = ['AD_ACCOUNT', 'PAGE', 'CATALOG', 'PIXEL'].includes(assetType.toUpperCase()) ? assetType.toUpperCase() : 'AD_ACCOUNT';

  if (!Array.isArray(status.assetAssignments)) status.assetAssignments = [];

  const existingIdx = status.assetAssignments.findIndex(a => a.assetId === assetId && a.userOrSystemUserId === userOrSystemUserId);
  const newAssignment = {
    id: `asgn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    assetType: cleanType,
    assetId: assetId.trim(),
    assetName: cleanType === 'AD_ACCOUNT' ? (status.adAccountName || assetId) : cleanType === 'PAGE' ? (status.pages?.[0]?.name || assetId) : assetId,
    userOrSystemUserId: userOrSystemUserId || status.userName || `${tid.toUpperCase()} Admin`,
    role: effectiveRole,
    businessId: businessId || status.businessManagerId || null,
    assignedAt: new Date().toISOString()
  };

  if (existingIdx !== -1) {
    status.assetAssignments[existingIdx] = newAssignment;
  } else {
    status.assetAssignments.unshift(newAssignment);
  }

  await saveStatus(status, tid);
  console.log(`[ZKAds access record] Recorded ${cleanType} ${assetId} for ${newAssignment.userOrSystemUserId} as ${effectiveRole}`);

  return {
    success: true,
    tenantId: tid,
    assignment: newAssignment,
    source: 'ZKADS_INTERNAL_ACCESS_RECORD',
    message: `ZKAds internal access for ${cleanType} ${assetId} was recorded for ${newAssignment.userOrSystemUserId}. This does not change Meta Business permissions.`
  };
}

async function listAssetAssignments(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  return status.assetAssignments || [];
}

/**
 * 8. Meta App Review Hub Submission Package
 */
async function getAppReviewPackage(tenantId = 'smeram') {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);

  return {
    appId: process.env.META_APP_ID || null,
    appName: process.env.META_APP_NAME || 'ZKAds',
    configured: Boolean(process.env.META_APP_ID),
      reviewVersion: 'v27.0',
    submissionDate: new Date().toISOString(),
    tenantId: tid,
    businessManager: status.businessManagerId,
    verifiedProfile: {
      userId: status.userId,
      userName: status.userName,
      email: status.gmailAccount || status.userEmail
    },
    requestedPermissions: status.permissions || DEFAULT_REQUESTED_PERMISSIONS,
    reviewChecklist: [
      'Record a real OAuth grant with the reviewer app and required test user.',
      'Show live authorized asset discovery and account selection.',
      'Demonstrate each requested permission with a working feature.',
      'Provide the current public privacy policy and terms URLs.'
    ],
    testCredentials: null,
    liveDemonstrationUrl: process.env.META_REVIEW_DEMO_URL || null,
    privacyPolicyUrl: process.env.PRIVACY_POLICY_URL || null,
    termsOfServiceUrl: process.env.TERMS_OF_SERVICE_URL || null
  };
}


/**
 * 9. Discover Live Meta Assets from Meta Graph API v27.0
 * Dynamically queries Meta Graph API for Ad Accounts, Pages, and Businesses for any client
 */
async function discoverLiveMetaAssets(tenantId = 'smeram', explicitToken = null) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  const token = getConfiguredMetaToken(tid, status, explicitToken || '');

  let liveUser = null;
  let liveAdAccounts = [];
  let livePages = [];
  let liveBusinesses = [];
  let livePixels = [];
  let isLiveApiConnected = false;
  let liveError = null;

  if (token && !token.startsWith('your_')) {
    try {
      const axios = require('axios');
      // 1. Query Me
      try {
        const meRes = await axios.get(`${graphApi()}/me`, {
          params: { fields: 'id,name,permissions', access_token: token },
          timeout: 6000
        });
        if (meRes.data) { liveUser = meRes.data; isLiveApiConnected = true; }
      } catch (e) {}

      // 2. Query Ad Accounts
      try {
        const adAccRes = await axios.get(`${graphApi()}/me/adaccounts`, {
          params: {
            fields: 'id,account_id,name,account_status,currency,balance,spend_cap,amount_spent,funding_source_details',
            access_token: token
          },
          timeout: 8000
        });
        if (adAccRes.data?.data) {
          liveAdAccounts = adAccRes.data.data.map(a => ({
            id: a.id.startsWith('act_') ? a.id : `act_${a.id}`,
            accountId: a.account_id,
            name: a.name || `Ad Account ${a.account_id}`,
            currency: a.currency || 'INR',
            balance: typeof a.balance !== 'undefined' ? (Number(a.balance) / 100) : 0,
            status: a.account_status === 1 ? 'ACTIVE' : 'INACTIVE',
            fundingSource: a.funding_source_details?.display_string || 'Pending Setup'
          }));
          isLiveApiConnected = true;
        }
      } catch (err) {
        liveError = err.response?.data?.error?.message || err.message;
      }

      // 3. Query Facebook Pages
      try {
        const pagesRes = await axios.get(`${graphApi()}/me/accounts`, {
          params: {
            fields: 'id,name,category,access_token,instagram_business_account{id,username}',
            access_token: token
          },
          timeout: 6000
        });
        if (pagesRes.data?.data) {
          isLiveApiConnected = true;
          livePages = pagesRes.data.data.map(p => ({
            id: p.id,
            name: p.name,
            category: p.category,
            instagramLinked: Boolean(p.instagram_business_account),
            instagramActorId: p.instagram_business_account?.id || null,
            instagramHandle: p.instagram_business_account?.username ? `@${p.instagram_business_account.username}` : null,
          }));
        }
      } catch (e) {}

      // 4. Query Business Portfolios
      try {
        const bizRes = await axios.get(`${graphApi()}/me/businesses`, {
          params: { fields: 'id,name', access_token: token },
          timeout: 6000
        });
        if (bizRes.data?.data) {
          liveBusinesses = bizRes.data.data.map(b => ({
            id: b.id,
            name: b.name
          }));
          const portfolioAccounts = await Promise.all(liveBusinesses.map(async (business) => {
            const owned = await Promise.all(['owned_ad_accounts', 'client_ad_accounts'].map(async (edge) => {
              try {
                const response = await axios.get(`${graphApi()}/${business.id}/${edge}`, {
                  params: { fields: 'id,account_id,name,account_status,currency,balance,spend_cap,amount_spent', access_token: token }, timeout: 8000,
                });
                return response.data?.data || [];
              } catch (e) { return []; }
            }));
            return owned.flat().map((account) => ({
              id: String(account.id).startsWith('act_') ? String(account.id) : `act_${account.account_id || account.id}`,
              accountId: String(account.account_id || account.id).replace(/^act_/, ''),
              name: account.name || `Ad Account ${account.account_id || account.id}`,
              currency: account.currency || 'INR',
              balance: typeof account.balance !== 'undefined' ? Number(account.balance) / 100 : 0,
              status: account.account_status === 1 ? 'ACTIVE' : 'INACTIVE',
              businessId: business.id,
              businessName: business.name,
            }));
          }));
          for (const account of portfolioAccounts.flat()) {
            const existing = liveAdAccounts.find((item) => item.id === account.id);
            if (existing) Object.assign(existing, { businessId: account.businessId, businessName: account.businessName });
            else liveAdAccounts.push(account);
          }
          if (liveAdAccounts.length) isLiveApiConnected = true;
        }
      } catch (e) {}

      if (liveAdAccounts.length) {
        const pixelResults = await Promise.all(liveAdAccounts.slice(0, 25).map(async (account) => {
          try {
            const response = await axios.get(`${graphApi()}/${account.id}/adspixels`, {
              params: { fields: 'id,name,account_id', access_token: token }, timeout: 8000,
            });
            return (response.data?.data || []).map((pixel) => ({ id: String(pixel.id), name: pixel.name || `Pixel ${pixel.id}`, accountId: account.id }));
          } catch (e) { return []; }
        }));
        livePixels = pixelResults.flat();
      }

    } catch (err) {
      liveError = err.response?.data?.error?.message || err.message;
    }
  }

  return {
    success: true,
    tenantId: tid,
    isLiveApiConnected,
    isDemoData: false,
    liveError,
    liveUser,
    activeAdAccountId: liveAdAccounts.some((a) => a.id === status.selectedAdAccountId) ? status.selectedAdAccountId : null,
    activePageId: livePages.some((p) => p.id === status.selectedPageId) ? status.selectedPageId : null,
    availableAdAccounts: liveAdAccounts,
    liveAdAccounts,
    matchedAdAccount: liveAdAccounts.find(a => a.id === status.selectedAdAccountId) || null,
    availablePages: livePages,
    livePages,
    availableBusinesses: liveBusinesses,
    availablePixels: livePixels,
    livePixels,
    message: isLiveApiConnected
      ? `Discovered ${liveAdAccounts.length} live Ad Accounts, ${livePages.length} Pages, and ${liveBusinesses.length} Business Portfolios.`
      : (liveError || 'Connect Meta OAuth to discover authorized Business Portfolios, ad accounts, and Pages.')
  };
}

async function bindAdAccount({ tenantId = 'smeram', adAccountId = '', businessManagerId = '', pageId = '' } = {}) {
  const tid = resolveTenantKey(tenantId);
  const status = await getStatus(tid);
  if (adAccountId) {
    const cleanId = adAccountId.startsWith('act_') ? adAccountId : `act_${adAccountId}`;
    status.selectedAdAccountId = cleanId;
    status.adAccountId = cleanId;
  }
  if (businessManagerId) status.businessManagerId = businessManagerId;
  if (pageId) status.selectedPageId = pageId;
  await saveStatus(status, tid);
  return { success: true, tenantId: tid, adAccountId: status.selectedAdAccountId, status };
}



/**
 * Master catalog of Meta Ad Accounts and Facebook Pages available under Super Admin Partner ID
 */
async function listPartnerMetaAssets() {
  const tenantStore = require('./tenants');
  const tenants = await tenantStore.listTenants();
  const discovered = await Promise.all((tenants || []).map(async (tenant) => {
    const tenantId = String(tenant.id || tenant.tenantId || '');
    if (!tenantId) return null;
    try {
      const assets = await discoverLiveMetaAssets(tenantId);
      return {
        tenantId,
        connectionVerified: Boolean(assets.isLiveApiConnected),
        adAccounts: (assets.liveAdAccounts || []).map((account) => ({ ...account, tenantId })),
        pages: (assets.livePages || []).map((page) => ({ ...page, tenantId })),
        error: assets.liveError || null,
      };
    } catch (error) {
      return { tenantId, connectionVerified: false, adAccounts: [], pages: [], error: error.message };
    }
  }));
  const rows = discovered.filter(Boolean);
  return {
    success: true,
    source: 'LIVE_TENANT_META_CONNECTIONS',
    organizations: rows,
    adAccounts: rows.flatMap((row) => row.adAccounts),
    pages: rows.flatMap((row) => row.pages),
    message: 'Only assets returned from each organization’s own Meta connection are included.'
  };
}

module.exports = {
  discoverLiveMetaAssets,
  bindAdAccount,
  DEFAULT_REQUESTED_PERMISSIONS,
  TENANT_PROFILES,
  getCachedProfile,
  getStatus,
  getPublicStatus,
  saveStatus,
  disconnect,
  connectSimulated,
  connectGoogle,
  disconnectGoogle,
  verifyGoogleConnection,
  updateAdAccount,
  listPages,
  selectPage,
  publishPagePost,
  listPagePosts,
  getAdAccountAuth,
  refreshLongLivedToken,
  switchBusinessPortfolio,
  validatePermissions,
  createAdAccount,
  createFacebookPage,
  verifyInstagramLink,
  unpairInstagram,
  detectInstagram,
  assignMetaAssetRole,
  listPartnerMetaAssets,
  listAssetAssignments,
  getAppReviewPackage,
};
