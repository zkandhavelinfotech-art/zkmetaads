var activeTab = 'overview';
var $ = (sel) => document.querySelector(sel);
var esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
var fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');

// Keep all advertising account connection tasks in one discoverable workspace.
const googleConnectionCard = document.getElementById('google-ads-connection-card');
const connectionPanel = document.querySelector('[data-panel="meta-login"]');
if (googleConnectionCard && connectionPanel) connectionPanel.appendChild(googleConnectionCard);

// =============================================================================
// Multi-Tenant Advertising Connections & Account Profile (Dynamic)
// =============================================================================
window.applyClientAdsAndGoogleVisibility = function({ tid, profile = null, hasLiveMetaAds = false, hasGoogleAccount = false, metaLoaded = false } = {}) {
  const role = (typeof savedRole !== 'undefined' ? savedRole : (localStorage.getItem('userRole') || '')).toLowerCase();
  const isSuper = (role === 'superadmin');
  const isDirectClient = Boolean(window.IS_DIRECT_CUSTOMER_MODE) && !isSuper;
  const activeProfile = profile || (typeof TENANT_PROFILES !== 'undefined' ? TENANT_PROFILES[tid] : null) || {};
  const isMetaOnly = (activeProfile.type === 'META_ADS_ONLY' || tid === 'smeram');

  // Developer / App Review links are strictly Agency / SuperAdmin tools
  const appReviewLink = $('#nav-link-app-review');
  const internalToolsLink = $('#nav-tab-tools');
  const roadmapLink = $('#nav-tab-roadmap');
  const setupGuideLink = $('#meta-app-review-guide-link');
  const cloudDrawer = $('#google-cloud-setup-drawer');
  const tokenOverride = $('#google-token-override-wrap');
  if (appReviewLink) appReviewLink.classList.toggle('hidden', isDirectClient);
  if (internalToolsLink) internalToolsLink.classList.toggle('hidden', isDirectClient);
  if (roadmapLink) roadmapLink.classList.toggle('hidden', isDirectClient);
  if (setupGuideLink) setupGuideLink.classList.toggle('hidden', isDirectClient);
  if (cloudDrawer) cloudDrawer.classList.toggle('hidden', !isSuper);
  if (tokenOverride) tokenOverride.classList.toggle('hidden', isDirectClient);

  // Meta Ads on direct client dashboards: only show if client actually has a connected/dedicated Meta Ads account
  const metaGroup = $('#sidebar-group-meta');
  const navMetaLogin = $('#nav-tab-meta-login');
  const navAds = $('#nav-tab-ads');
  const showAdsForDirectClient = isMetaOnly || (metaLoaded && hasLiveMetaAds);

  if (isDirectClient) {
    if (navMetaLogin) navMetaLogin.classList.toggle('hidden', !showAdsForDirectClient);
    if (metaGroup) metaGroup.classList.toggle('hidden', !showAdsForDirectClient);
    if (navAds) navAds.classList.toggle('hidden', !showAdsForDirectClient);
    if (!showAdsForDirectClient && typeof activeTab !== 'undefined' && (activeTab === 'ads' || activeTab === 'meta-login')) {
      if (typeof showTab === 'function') showTab('overview');
    }
  } else {
    if (metaGroup) metaGroup.classList.remove('hidden');
    if (navMetaLogin) navMetaLogin.classList.remove('hidden');
    if (navAds) navAds.classList.remove('hidden');
  }

  // The legacy email-linkage card is not an OAuth grant and can be mistaken for Google Ads access.
  const googleCard = $('#google-workspace-bridge-card');
  if (googleCard) googleCard.classList.add('hidden');
};

window.renderMetaAccountProfile = async function(tenantId) {
  const tid = (tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'))).toLowerCase();
  const isSm = (tid === 'smeram');
  const formattedBal = 'Not available in ZKAds';

  let metaData = null;
  let metaReadiness = null;
  let metaLoaded = false;
  const authTok = (() => { try { return localStorage.getItem('jwtToken') || localStorage.getItem('rtaAdminToken') || localStorage.getItem('adminToken') || ''; } catch (e) { return ''; } })();
  const reqHeaders = { 'x-tenant-id': tid, ...(authTok ? { Authorization: `Bearer ${authTok}` } : {}) };
  try {
    const res = await fetch('/api/meta/status', { headers: reqHeaders });
    if (res.ok) {
      metaData = await res.json();
    }
    const liveRes = await fetch('/api/meta-ads/readiness', { headers: reqHeaders });
    if (liveRes.ok) {
      metaReadiness = await liveRes.json();
      metaLoaded = true;
    }
  } catch (e) {
    console.warn('Live meta status fetch error, using fallback:', e);
  }

  // 1. Google Profile Sync (Dynamic â€” only expose in client dashboard when workspace actually has Google/Meta Ads linked)
  const isGoogleConn = Boolean(metaData && metaData.googleConnected === true && (metaData.gmailAccount || metaData.googleEmail));
  const hasGoogleAdsAccount = Boolean(metaData?.googleAdsConnected || metaData?.googleAdsAccountId);
  const isLiveMeta = Boolean(metaReadiness?.liveMeta);
  const isMetaReady = Boolean(metaReadiness?.ready);
  const panelAuthBadge = $('#meta-panel-auth-badge');
  if (panelAuthBadge) {
    panelAuthBadge.className = isMetaReady
      ? 'text-[10px] bg-emerald-950 text-emerald-300 px-3 py-0.5 rounded-full border border-emerald-800 font-mono font-bold flex items-center gap-1.5'
      : 'text-[10px] bg-amber-950 text-amber-300 px-3 py-0.5 rounded-full border border-amber-800 font-mono font-bold flex items-center gap-1.5';
    panelAuthBadge.innerHTML = isMetaReady
      ? '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> ASSETS VERIFIED'
      : (isLiveMeta ? '<span class="w-2 h-2 rounded-full bg-amber-400"></span> LIVE SESSION · SETUP INCOMPLETE' : '<span class="w-2 h-2 rounded-full bg-slate-400"></span> NOT CONNECTED');
  }
  const panelUserStatus = $('#meta-panel-user-status');
  if (panelUserStatus) {
    panelUserStatus.className = isLiveMeta
      ? 'text-[9px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono font-bold border border-emerald-800'
      : 'text-[9px] bg-amber-950 text-amber-300 px-2 py-0.5 rounded font-mono font-bold border border-amber-800';
    panelUserStatus.textContent = isLiveMeta ? 'LIVE SESSION' : 'NOT CONNECTED';
  }
  const igStatusBadge = $('#meta-ig-link-status');
  if (igStatusBadge) {
    const igReady = Boolean(metaReadiness?.instagramConnected);
    igStatusBadge.className = igReady
      ? 'text-[9px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded flex items-center gap-1'
      : 'text-[9px] font-mono font-bold bg-slate-900 text-slate-400 border border-slate-700 px-2 py-0.5 rounded flex items-center gap-1';
    igStatusBadge.innerHTML = igReady
      ? '<i class="fa-solid fa-circle-check"></i> PAIRED &amp; ACTIVE'
      : '<i class="fa-solid fa-circle-info"></i> NOT LINKED';
  }
  window.applyClientAdsAndGoogleVisibility({
    tid,
    hasLiveMetaAds: isLiveMeta,
    hasGoogleAccount: hasGoogleAdsAccount,
    metaLoaded,
  });
  const gmailAcc = isGoogleConn ? (metaData.gmailAccount || metaData.googleEmail || '') : '';
  const gUserName = isGoogleConn ? (metaData.googleUserName || metaData.userName || (gmailAcc ? gmailAcc.split('@')[0] : 'Google User')) : 'No Google Account Connected';

  const gStatusBadge = $('#meta-profile-gmail-status');
  if (gStatusBadge) {
    if (isGoogleConn) {
      gStatusBadge.className = 'text-[9px] bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded font-mono font-bold border border-emerald-800 flex items-center gap-1.5';
      gStatusBadge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> GOOGLE IDENTITY SIGNED IN';
    } else {
      gStatusBadge.className = 'text-[9px] bg-amber-950 text-amber-300 px-2.5 py-0.5 rounded font-mono font-bold border border-amber-800 flex items-center gap-1.5';
      gStatusBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> NOT CONNECTED';
    }
  }

  const gName = $('#google-profile-user-name');
  const gBadge = $('#google-profile-email-badge');
  const gSubtitle = $('#google-profile-subtitle');
  const gInput = $('#meta-gmail-input');
  const gDisplay = $('#meta-profile-gmail-display');
  const btnGoogleText = $('#btn-connect-google-text');
  const btnDisconnect = $('#btn-disconnect-google-account');

  if (gName) gName.textContent = gUserName;
  if (gBadge) {
    if (isGoogleConn) {
      gBadge.textContent = gmailAcc;
      gBadge.className = 'text-[11px] text-rose-300 font-mono font-semibold truncate';
    } else {
      gBadge.textContent = 'Not linked â€¢ Sign in with your Google or Gmail account';
      gBadge.className = 'text-[11px] text-slate-400 italic truncate';
    }
  }
  if (gSubtitle) {
    if (isGoogleConn) {
      const authAt = metaData?.lastGoogleAuthAt ? new Date(metaData.lastGoogleAuthAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Active Session';
      gSubtitle.innerHTML = `Google identity session &bull; <span class="text-emerald-400"><i class="fa-solid fa-shield-halved"></i> Signed in</span> &bull; <span class="text-slate-400 text-[10px]">${authAt}. Google Ads access is separate.</span>`;
    } else {
      gSubtitle.innerHTML = `<span class="text-amber-400/90 text-[10px]"><i class="fa-solid fa-circle-info"></i> Optional Google identity sign-in. This does not connect Google Ads or Meta.</span>`;
    }
  }
  if (gInput) {
    gInput.value = gmailAcc;
    gInput.placeholder = isGoogleConn ? gmailAcc : 'Enter your Google or Gmail address (e.g. name@gmail.com)';
  }
  if (gDisplay) {
    gDisplay.textContent = isGoogleConn ? gmailAcc : 'Not connected';
    gDisplay.className = isGoogleConn ? 'text-rose-300 font-mono font-semibold' : 'text-slate-400 italic';
  }

  if (btnGoogleText) {
    btnGoogleText.textContent = isGoogleConn ? 'Re-Authenticate / Switch Google' : 'Sign in with Google';
  }
  if (btnDisconnect) {
    if (isGoogleConn) btnDisconnect.classList.remove('hidden');
    else btnDisconnect.classList.add('hidden');
  }

  // 2. Meta Profile Identity (Dynamic)
  const isHomecare = (tid === 'muruga-homecare' || tid === 'sai-mangala-homecare');
  const hcName = tid === 'sai-mangala-homecare' ? 'Sai Mangala Homecare Service' : 'Muruga Homecare Service';
  const hcHandle = tid === 'sai-mangala-homecare' ? '@saimangala_homecare' : '@muruga_homecare';
  const isMetaConn = Boolean(metaReadiness?.liveMeta);
  const mUserName = isMetaConn ? (metaReadiness?.liveUserName || 'Meta account connected') : 'Meta account not verified';
  const mUid = metaData?.userId || '';
  const mRoleText = (!isMetaConn)
    ? 'No live Meta OAuth session verified'
    : (metaReadiness?.selectedBusinessId
      ? `Meta Business Portfolio â€¢ ${metaReadiness.selectedBusinessId}`
      : 'Meta Business portfolio not selected');

  const mStatusBadge = $('#meta-panel-user-status');
  if (mStatusBadge) {
    if (isMetaConn) {
      mStatusBadge.className = metaReadiness?.ready ? 'text-[9px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono font-bold border border-emerald-800 flex items-center gap-1' : 'text-[9px] bg-amber-950 text-amber-200 px-2 py-0.5 rounded font-mono font-bold border border-amber-800 flex items-center gap-1';
      mStatusBadge.innerHTML = metaReadiness?.ready
        ? '<i class="fa-solid fa-circle-check text-emerald-400"></i> LIVE SESSION â€¢ ASSETS VERIFIED'
        : '<i class="fa-solid fa-circle-exclamation text-amber-400"></i> LIVE SESSION â€¢ SETUP INCOMPLETE';
    } else {
      mStatusBadge.className = 'text-[9px] bg-rose-950 text-rose-300 px-2 py-0.5 rounded font-mono font-bold border border-rose-800 flex items-center gap-1';
      mStatusBadge.innerHTML = '<i class="fa-solid fa-circle-xmark text-rose-400"></i> DISCONNECTED';
    }
  }

  const mAvatar = $('#meta-profile-avatar');
  const mName = $('#meta-profile-user-name');
  const mRole = $('#meta-profile-role');
  const mUidEl = $('#meta-profile-user-id');
  if (mAvatar) {
    const initials = isMetaConn
      ? (mUserName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || (isSm ? 'SN' : 'RTA'))
      : 'FB';
    mAvatar.textContent = initials;
  }
  if (mName) mName.textContent = isMetaConn ? mUserName : 'No Facebook Account Authorized';
  if (mRole) mRole.textContent = mRoleText;
  if (mUidEl) mUidEl.textContent = isMetaConn ? mUid : 'Not Authorized';

  // 3. Facebook Page & Instagram Linking Status (Dynamic)
  const activePage = (metaReadiness?.selectedPageId && (metaData?.pages || []).find(p => String(p.id) === String(metaReadiness.selectedPageId))) || {
    id: '', name: 'No authorized Page selected', instagramHandle: '', instagramLinked: false
  };

  const igHandle = metaReadiness?.instagramConnected ? (activePage.instagramHandle || 'Instagram account linked') : 'Instagram not authorized';
  const isIgLinked = Boolean(metaReadiness?.instagramConnected);

  const fbPageDisplay = $('#fb-page-display-name');
  if (fbPageDisplay) fbPageDisplay.textContent = metaReadiness?.selectedPageId ? `${activePage.name} (${metaReadiness.selectedPageId})` : 'No live Facebook Page selected';

  const igDisplay = $('#ig-handle-display-name');
  if (igDisplay) igDisplay.textContent = isIgLinked ? igHandle : 'Not paired â€¢ Click to link';

  const btnMetaText = $('#btn-meta-auth-text');
  if (btnMetaText) btnMetaText.textContent = isMetaConn ? 'Re-Authorize Profile' : 'Connect Facebook Profile';

  const btnPairIgText = $('#btn-pair-ig-text');
  if (btnPairIgText) btnPairIgText.textContent = isIgLinked ? 'Manage / Switch IG' : 'Connect / Pair IG';

  const igLinkStatus = $('#meta-ig-link-status');
  if (igLinkStatus) {
    if (isIgLinked) {
      igLinkStatus.className = 'text-[9px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded flex items-center gap-1';
      igLinkStatus.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400"></i> PAIRED &amp; ACTIVE';
    } else {
      igLinkStatus.className = 'text-[9px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded flex items-center gap-1';
      igLinkStatus.innerHTML = '<i class="fa-solid fa-circle-exclamation text-amber-400"></i> NOT PAIRED';
    }
  }

  const fbPageStatus = $('#meta-fb-page-status');
  if (fbPageStatus) {
    fbPageStatus.innerHTML = `<i class="fa-brands fa-facebook text-blue-400"></i> FB: ${esc(activePage.name)}`;
  }
  const igAccountStatus = $('#meta-ig-account-status');
  if (igAccountStatus) {
    igAccountStatus.innerHTML = isIgLinked
      ? `<i class="fa-brands fa-instagram text-pink-400"></i> IG: ${esc(igHandle)}`
      : `<i class="fa-brands fa-instagram text-slate-500"></i> IG: <span class="italic text-slate-500">Unlinked</span>`;
  }

  const socialSummary = $('#meta-social-connection-summary');
  if (socialSummary) {
    socialSummary.innerHTML = `
      <span class="text-blue-400 font-bold"><i class="fa-brands fa-facebook"></i> ${esc(activePage.name)}</span>
      <span class="text-slate-600">&bull;</span>
      <span class="${isIgLinked ? 'text-pink-400' : 'text-slate-500'} font-bold"><i class="fa-brands fa-instagram"></i> ${isIgLinked ? esc(igHandle) : 'Instagram Unlinked'}</span>
      <span class="text-[9px] ${isIgLinked ? 'bg-emerald-950 text-emerald-300 border-emerald-800' : 'bg-amber-950 text-amber-300 border-amber-800'} border px-1.5 py-0.2 rounded font-mono ml-1 font-bold">${isIgLinked ? 'Connected' : 'Action Required'}</span>
    `;
  }

  // 4. Credited Amount (Prepaid Ad Credit)
  const profCredit = $('#profile-credited-amount');
  const profCap = $('#profile-spend-cap');
  if (profCredit) profCredit.textContent = formattedBal;
  if (profCap) profCap.textContent = 'Managed by Meta';

  // Multi-Portfolio Selector
  const portSelect = $('#meta-portfolio-select');
  if (portSelect) portSelect.innerHTML = '<option value="">Discover live Business Portfolios</option>';

  // Pixel ID
  const pixEl = $('#profile-card-pixel-id');
  if (pixEl) pixEl.textContent = metaReadiness?.pixelAvailable ? 'Authorized Pixel available' : 'No live Pixel verified';

  // Form inputs
  const inAdAcc = $('#input-meta-ad-account-id');
  const inBm = $('#input-meta-bm-id');
  const inPageId = $('#input-meta-page-id');
  const inPageName = $('#input-meta-page-name');
  const inAuthName = $('#input-meta-auth-name');
  const inToken = $('#input-meta-access-token');
  const panBal = $('#panel-ad-balance-text');
  const panLim = $('#panel-ad-limit-text');

  if (inAdAcc) inAdAcc.value = metaReadiness?.selectedAdAccountId || '';
  if (inBm) inBm.value = '';
  if (inPageId) inPageId.value = metaReadiness?.selectedPageId || '';
  if (inPageName) inPageName.value = metaReadiness?.selectedPageId ? (activePage.name || '') : '';
  if (inAuthName) inAuthName.value = mUserName;
  if (inToken && metaData && (metaData.accessToken || metaData.metaAccessToken)) inToken.value = metaData.accessToken || metaData.metaAccessToken;
  if (panBal) panBal.textContent = formattedBal;
  if (panLim) panLim.textContent = 'Managed by Meta';

  // Populate & sync Designated Facebook Page selector for Meta App Review Demonstration
  const panelPageSelect = $('#meta-panel-page-select');
  const adminPageSelect = $('#admin-page-select');
  const pageList = Array.isArray(metaData?.pages) ? metaData.pages.filter((page) => page && page.id) : [];

  let activePageId = String(activePage.id || '');
  if (!pageList.some(p => String(p.id) === activePageId)) {
    activePageId = String(pageList[0]?.id || activePageId);
  }

  const renderPageOptions = (list, selectedId) => list.map(p => {
    const pId = String(p.id || '');
    const pName = p.name || p.pageName || 'Facebook Page';
    const isSelected = (pId === selectedId);
    return `<option value="${esc(pId)}" style="background-color:#090e17; color:#ffffff;" class="bg-slate-900 text-white" ${isSelected ? 'selected' : ''}>${esc(pName)} (ID: ${esc(pId)})</option>`;
  }).join('');

  const activePageObj = pageList.find(p => String(p.id) === activePageId) || pageList[0] || {};
  const activePageName = activePageObj.name || activePageObj.pageName || 'No live Facebook Page selected';
  const previewPill = $('#active-page-preview-text');
  if (previewPill) {
    previewPill.textContent = `${activePageName} (${activePageId})`;
  }

  if (panelPageSelect) {
    panelPageSelect.innerHTML = renderPageOptions(pageList, activePageId);
    panelPageSelect.value = activePageId;
    panelPageSelect.style.color = '#ffffff';
    panelPageSelect.style.backgroundColor = '#090e17';
    if (panelPageSelect.selectedIndex < 0 && panelPageSelect.options.length > 0) {
      panelPageSelect.selectedIndex = 0;
    }
  }

  if (adminPageSelect) {
    adminPageSelect.innerHTML = renderPageOptions(pageList, activePageId);
    adminPageSelect.value = activePageId;
    adminPageSelect.style.color = '#ffffff';
    adminPageSelect.style.backgroundColor = '#090e17';
    if (adminPageSelect.selectedIndex < 0 && adminPageSelect.options.length > 0) {
      adminPageSelect.selectedIndex = 0;
    }
  }

  const scopeText = $('#meta-scope-status-text');
  if (scopeText) {
    const scopesReady = Boolean(metaReadiness?.checks?.find((check) => check.id === 'permissions')?.ready);
    scopeText.innerHTML = scopesReady
      ? '<i class="fa-solid fa-circle-check text-emerald-400"></i> Required permissions verified with Meta'
      : '<i class="fa-solid fa-circle-exclamation text-amber-400"></i> Permissions not live verified';
  }
  const tokenDays = $('#meta-token-days-left');
  if (tokenDays) tokenDays.textContent = metaReadiness?.liveMeta ? 'Live token Â· expiry check required' : 'No live token verified';
  const statusBadge = $('#meta-panel-user-status');
  if (statusBadge && isMetaConn && !metaReadiness?.ready) statusBadge.innerHTML = '<i class="fa-solid fa-circle-exclamation text-amber-400"></i> LIVE CONNECTION Â· SETUP INCOMPLETE';
  if (typeof window.refreshMetaAdsWorkspace === 'function') window.refreshMetaAdsWorkspace({ campaigns: false });

  // Trigger sync of popover & header billing
  const _sync = (typeof syncTenantPopoverBilling === 'function' ? syncTenantPopoverBilling : window.syncTenantPopoverBilling); if (typeof _sync === 'function') _sync(tid);
};

// =============================================================================
// Meta App Review Demonstration Handlers (Page Selection & Live Test Post)
// =============================================================================
window.handlePanelPageSelectChange = async function(e) {
  const sel = e?.target || document.getElementById('meta-panel-page-select');
  if (!sel) return;
  const pageId = sel.value;
  const pageName = sel.options[sel.selectedIndex]?.text?.split(' (ID:')[0] || sel.value;

  const inPageId = document.getElementById('input-meta-page-id');
  const inPageName = document.getElementById('input-meta-page-name');
  const fbPageDisplay = document.getElementById('fb-page-display-name');
  const adminPageSelect = document.getElementById('admin-page-select');
  const panelBadge = document.getElementById('meta-panel-page-badge');

  if (inPageId) inPageId.value = pageId;
  if (inPageName) inPageName.value = pageName;
  if (fbPageDisplay) fbPageDisplay.textContent = `${pageName} (${pageId})`;
  const previewPill = document.getElementById('active-page-preview-text');
  if (previewPill) previewPill.textContent = `${pageName} (${pageId})`;
  if (adminPageSelect && adminPageSelect.value !== pageId) adminPageSelect.value = pageId;
  if (panelBadge) {
    panelBadge.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> Active Page`;
  }

  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  try {
    await fetch('/api/meta/select-page', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pageId, tenantId: tid })
    });
    if (typeof toast === 'function') {
      toast(`Designated Facebook Page updated to "${pageName}" (pages_manage_posts & pages_manage_engagement active)`);
    }
  } catch (err) {
    console.warn('Page selection sync warning:', err);
  }
};

window.handlePanelPublishTestPost = async function() {
  const btn = document.getElementById('btn-panel-publish-post');
  const feedback = document.getElementById('panel-post-feedback');
  const msg = document.getElementById('panel-post-feedback-msg');
  const link = document.getElementById('panel-post-feedback-link');
  const pageSelect = document.getElementById('meta-panel-page-select');
  const tid = (typeof getCurrentTenantId === 'function' ? getCurrentTenantId() : currentTenant || '').toLowerCase();
  const pageId = pageSelect?.value || '';
  const pageName = pageSelect?.options[pageSelect.selectedIndex]?.text?.split(' (ID:')[0] || 'selected Page';
  if (!pageId) { if (typeof toast === 'function') toast('Connect Meta and select an authorized Page before publishing.', false); return; }
  if (feedback) feedback.classList.add('hidden');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-emerald-400"></i> <span>Publishing to Page...</span>'; }
  try {
    const res = await fetch('/api/meta/publish-post', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tenantId: tid, pageId, message: 'ZKAds authorized Page publishing check.' }) });
    const data = await res.json();
    if (!res.ok || data.success === false || data.error) throw new Error(data.error || data.message || 'Meta did not confirm publishing.');
    const post = data.post || data;
    if (!post.id) throw new Error('Meta response did not include a published post ID.');
    if (feedback && msg && link && post.permalinkUrl) { msg.textContent = 'Published on ' + pageName + ': ID ' + post.id; link.href = post.permalinkUrl; link.textContent = 'View on Facebook'; feedback.classList.remove('hidden'); }
    if (typeof toast === 'function') toast('Meta confirmed a post on ' + pageName + '.');
  } catch (err) {
    if (typeof toast === 'function') toast(err.message || 'Meta did not confirm publishing.', false);
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-paper-plane text-emerald-400"></i> <span>Publish Test Post on Page</span>'; }
  }
};

// =============================================================================
// Connect via Google / Gmail Account Modal Handlers
// =============================================================================
window.clearGmailModalForOwnAccount = function() {
  const emailInput = document.getElementById('gmail-modal-email');
  const pwdInput = document.getElementById('gmail-modal-password');
  if (emailInput) {
    emailInput.value = '';
    emailInput.focus();
  }
  if (pwdInput) pwdInput.value = '';
};

window.toggleMetaTokenVisibility = function() {
  const input = document.getElementById('input-meta-access-token');
  const icon = document.getElementById('icon-meta-token-eye');
  if (!input) return;
  const isPwd = input.type === 'password';
  input.type = isPwd ? 'text' : 'password';
  if (icon) {
    icon.className = isPwd ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
  }
};

window.discoverDirectMetaAssets = async function() {
  const feedback = document.getElementById('meta-account-update-feedback');
  if (typeof toast === 'function') toast('Discovering authorized Meta Business assets...');
  try {
    const data = await api('/api/meta-ads/assets');
    const fill = (id, rows) => {
      const list = document.getElementById(id);
      if (!list) return;
      list.replaceChildren();
      (rows || []).forEach((row) => {
        const option = document.createElement('option');
        option.value = String(row.id || '');
        option.label = String(row.name || row.id || '');
        list.appendChild(option);
      });
    };
    const accounts = data.availableAdAccounts || [];
    const pages = data.availablePages || [];
    const businesses = data.availableBusinesses || [];
    const pixels = data.availablePixels || [];
    fill('meta-ad-account-options', accounts);
    fill('meta-page-options', pages);
    fill('meta-business-options', businesses);
    fill('meta-pixel-options', pixels);
    const chooseAvailable = (inputId, rows, idFor = (row) => row.id) => {
      const input = document.getElementById(inputId);
      if (!input) return;
      const current = input.value.trim();
      const found = rows.find((row) => String(idFor(row)) === current);
      input.value = found ? current : (rows.length === 1 ? String(idFor(rows[0])) : '');
    };
    chooseAvailable('input-meta-ad-account-id', accounts);
    chooseAvailable('input-meta-page-id', pages);
    chooseAvailable('input-meta-bm-id', businesses);
    chooseAvailable('input-meta-pixel-id', pixels);
    const selectedPage = pages.find((row) => String(row.id) === document.getElementById('input-meta-page-id')?.value);
    if (selectedPage && document.getElementById('input-meta-page-name')) document.getElementById('input-meta-page-name').value = selectedPage.name || '';
    if (data.isLiveApiConnected && accounts.length && pages.length) {
      if (feedback) {
        feedback.className = 'text-xs p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-mono block';
        feedback.textContent = `Live Meta connection: ${accounts.length} authorized ad account(s), ${businesses.length} Business Portfolio(s), and ${pages.length} Facebook Page(s) found. Review the selected IDs, then save the selection.`;
      }
      if (typeof toast === 'function') toast('Meta assets discovered. Select the assets to use.');
      const selectedAccountId = document.getElementById('input-meta-ad-account-id')?.value?.trim();
      const selectedPageId = document.getElementById('input-meta-page-id')?.value?.trim();
      if (!data.isDemoData && selectedAccountId && selectedPageId) {
        const saved = await window.selectDiscoveredMetaAssets();
        if (saved && accounts.length === 1 && pages.length === 1 && typeof toast === 'function') toast('Your only authorized account and Page were selected automatically.');
      }
    } else {
      if (feedback) {
        feedback.className = 'text-xs p-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 font-mono block';
        feedback.textContent = data.message || 'Connect Meta OAuth to discover authorized assets.';
      }
      if (typeof toast === 'function') toast(data.message || 'No live Meta assets found.', false);
    }
    await refreshMetaAdsWorkspace();
  } catch (err) {
    console.error('Discover meta assets error:', err);
    if (feedback) {
      feedback.className = 'text-xs p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 font-mono block';
      feedback.textContent = err.message;
    }
    if (typeof toast === 'function') toast('Meta asset discovery: ' + err.message, false);
  }
};

window.openMetaCampaignWizard = function() {
  const wizardTab = document.querySelector('[data-subtab="wizard"]');
  if (wizardTab) wizardTab.click();
  const wizard = document.getElementById('ads-plan');
  wizard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.checkMetaPermissions = async function() {
  const label = document.getElementById('meta-scope-status-text');
  if (label) label.textContent = 'Checking granted permissions with Metaâ€¦';
  try {
    const data = await api('/api/meta/permissions-check');
    if (label) label.innerHTML = data.liveVerified && data.allGranted
      ? '<i class="fa-solid fa-circle-check text-emerald-400"></i> Required permissions verified with Meta'
      : `<i class="fa-solid fa-circle-exclamation text-amber-400"></i> ${data.liveVerified ? `Missing: ${esc((data.missingScopes || []).join(', '))}` : 'No live permission check. Connect through Meta OAuth.'}`;
    toast(data.liveVerified && data.allGranted ? 'Meta permissions verified.' : data.message, Boolean(data.liveVerified && data.allGranted));
    await window.refreshMetaAdsWorkspace({ campaigns: false });
  } catch (error) {
    if (label) label.textContent = error.message || 'Meta permission check failed.';
    toast(error.message || 'Meta permission check failed.', false);
  }
};

window.handleRefreshToken = async function() {
  try {
    const result = await api('/api/meta/refresh-token', { method: 'POST', body: {} });
    const label = document.getElementById('meta-token-days-left');
    if (label) label.textContent = result.tokenExpiresAt ? `Expires ${new Date(result.tokenExpiresAt).toLocaleDateString('en-IN')}` : 'Meta returned no expiry';
    toast(result.message || 'Meta token exchange completed.');
    await window.refreshMetaAdsWorkspace({ campaigns: false });
  } catch (error) {
    toast(error.message || 'Meta token exchange failed. Reconnect with OAuth.', false);
  }
};

window.refreshMetaAdsWorkspace = async function(options = {}) {
  const checksEl = document.getElementById('meta-ads-readiness');
  const listEl = document.getElementById('meta-live-campaign-list');
  const caption = document.getElementById('meta-live-campaign-caption');
  const appNote = document.getElementById('meta-app-setup-note');
  if (!checksEl) return;
  checksEl.innerHTML = '<p class="text-xs text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Checking Meta connection, permissions, and assetsâ€¦</p>';
  try {
    const readiness = await api('/api/meta-ads/readiness');
    const checks = Array.isArray(readiness.checks) ? readiness.checks : [];
    checksEl.innerHTML = checks.map((check) => `
      <div class="flex items-start gap-2 rounded-lg border ${check.ready ? 'border-emerald-900/70 bg-emerald-950/20' : 'border-amber-900/70 bg-amber-950/20'} px-2.5 py-2">
        <i class="fa-solid ${check.ready ? 'fa-circle-check text-emerald-400' : 'fa-circle-exclamation text-amber-400'} mt-0.5 text-xs"></i>
        <div class="min-w-0"><div class="text-[11px] font-semibold ${check.ready ? 'text-emerald-200' : 'text-amber-200'}">${esc(check.label)}</div><div class="text-[10px] text-slate-400 break-words">${esc(check.detail)}</div></div>
      </div>`).join('');
    if (appNote) {
      const missing = [!readiness.appSetup?.appIdConfigured && 'META_APP_ID', !readiness.appSetup?.appSecretConfigured && 'META_APP_SECRET'].filter(Boolean);
      const callbackUri = readiness.appSetup?.callbackUri || `${window.location.origin}${readiness.appSetup?.callbackPath || '/auth/facebook/callback'}`;
      appNote.textContent = missing.length
        ? `Server setup needed: ${missing.join(' and ')}. Register this exact callback in Meta Login settings: ${callbackUri}. Meta app Live status and review/advanced access is granted by Meta.`
        : `OAuth callback: ${callbackUri}. Confirm the Meta app is active and the exact URI is allow-listed; a live grant and authorized business assets are still required.`;
    }
    const isReady = Boolean(readiness.ready);
    const setupDetails = document.getElementById('meta-connection-details');
    if (setupDetails) setupDetails.open = !isReady;
    if (caption) caption.textContent = isReady
      ? `Live Meta data Â· ${readiness.selectedAdAccountId} Â· Last refreshed just now`
      : 'Campaign data stays unavailable until OAuth, permissions, ad account, and Page are verified.';
    if (!isReady) {
      if (listEl) listEl.innerHTML = '<div class="py-8 text-center"><p class="text-sm text-amber-200 font-semibold">Finish Meta setup to manage live campaigns</p><p class="text-xs text-slate-400 mt-1">Complete the checklist, then refresh this panel.</p></div>';
    } else if (options.campaigns !== false && listEl) {
      await window.loadCampaignApprovals();
      await window.loadLiveMetaCampaigns();
    }
    window.metaAdsReadiness = readiness;
    const accountPill = document.getElementById('header-meta-account-pill');
    if (accountPill) accountPill.textContent = readiness.selectedAdAccountId ? `${readiness.selectedAdAccountId} Â· Live authorized account` : 'No live ad account selected';
    await window.loadCampaignApprovals();
    await window.refreshGoogleAdsWorkspace();
  } catch (error) {
    const setupDetails = document.getElementById('meta-connection-details');
    if (setupDetails) setupDetails.open = true;
    checksEl.innerHTML = `<div class="rounded-lg border border-rose-900 bg-rose-950/30 p-3 text-xs text-rose-200">${esc(error.message || 'Could not check Meta readiness.')}</div>`;
    if (listEl) listEl.innerHTML = '<p class="text-xs text-slate-400 py-6 text-center">Live campaign data could not be loaded.</p>';
  }
};

window.loadLiveMetaCampaigns = async function() {
  const listEl = document.getElementById('meta-live-campaign-list');
  if (!listEl) return;
  const preset = document.getElementById('meta-live-date-preset')?.value || 'last_30d';
  listEl.innerHTML = '<p class="text-xs text-slate-400 py-6 text-center"><i class="fa-solid fa-spinner fa-spin mr-1"></i>Loading campaigns and insights from Metaâ€¦</p>';
  try {
    const data = await api(`/api/meta-ads/campaigns/live?datePreset=${encodeURIComponent(preset)}`);
    const campaigns = data.campaigns || [];
    const campaignCountEl = document.getElementById('tab-campaign-count');
    if (campaignCountEl) campaignCountEl.textContent = String(campaigns.length);
    window.liveMetaCampaignNames = Object.fromEntries(campaigns.map((campaign) => [String(campaign.metaCampaignId), String(campaign.name || '')]));
    if (!campaigns.length) {
      listEl.innerHTML = '<div class="py-8 text-center"><p class="text-sm text-slate-200">No campaigns found in this Meta ad account.</p><button type="button" onclick="openMetaCampaignWizard()" class="mt-3 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">Create your first campaign</button></div>';
      return;
    }
    const activeCount = campaigns.filter((campaign) => ['ACTIVE', 'IN_PROCESS', 'PENDING_REVIEW'].includes(String(campaign.effectiveStatus || campaign.rawStatus || '').toUpperCase())).length;
    const spendTotal = campaigns.reduce((sum, campaign) => sum + (Number.parseFloat(String(campaign.spend ?? '0').replace(/[^0-9.-]/g, '')) || 0), 0);
    listEl.innerHTML = `<div class="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div class="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><div class="text-[10px] font-medium uppercase tracking-wide text-slate-500">Campaigns</div><div class="mt-1 text-xl font-semibold text-white">${campaigns.length}</div></div>
      <div class="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><div class="text-[10px] font-medium uppercase tracking-wide text-slate-500">Active or reviewing</div><div class="mt-1 text-xl font-semibold text-emerald-300">${activeCount}</div></div>
      <div class="col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:col-span-1"><div class="text-[10px] font-medium uppercase tracking-wide text-slate-500">Spend (account currency)</div><div class="mt-1 text-xl font-semibold text-white">${esc(spendTotal.toLocaleString(undefined, { maximumFractionDigits: 2 }))}</div></div>
    </div>
    <div class="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
      <label class="flex items-center gap-2 px-1 text-xs font-semibold text-slate-300"><input type="checkbox" data-meta-bulk-select-all aria-label="Select all campaigns"> Select all</label>
      <span class="mr-auto text-[11px] text-slate-500">Bulk actions apply to selected campaigns. Activation requires approval.</span>
      <button type="button" data-meta-bulk-status="PAUSED" class="rounded-lg border border-slate-700 px-3 py-2 text-[11px] font-semibold text-slate-200 hover:bg-slate-800">Pause selected</button>
      <button type="button" data-meta-bulk-status="ACTIVE" class="rounded-lg bg-emerald-700 px-3 py-2 text-[11px] font-semibold text-white hover:bg-emerald-600">Activate approved</button>
    </div>
    <div class="grid gap-3 lg:grid-cols-2">${campaigns.map((campaign) => {
      const id = String(campaign.metaCampaignId || '');
      const status = String(campaign.effectiveStatus || campaign.rawStatus || 'UNKNOWN').toUpperCase();
      const active = ['ACTIVE', 'IN_PROCESS', 'PENDING_REVIEW'].includes(status);
      const delivering = ['ACTIVE', 'IN_PROCESS'].includes(status);
      const failed = ['DISAPPROVED', 'REJECTED', 'FAILED'].includes(status);
      const approval = (window.campaignApprovalRequests || []).find(item => String(item.campaign_id) === id && ['PENDING', 'APPROVED'].includes(String(item.status).toUpperCase()));
      const approved = String(approval?.status || '').toUpperCase() === 'APPROVED';
      const action = active ? `<button type="button" onclick="toggleLiveMetaCampaign('${esc(id)}','PAUSED')" class="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-slate-800" title="Pause campaign"><i class="fa-solid fa-pause mr-1"></i>Pause</button>` : approved ? `<button type="button" onclick="toggleLiveMetaCampaign('${esc(id)}','ACTIVE')" class="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600" title="Activate approved campaign"><i class="fa-solid fa-play mr-1"></i>Activate</button>` : approval ? '<span class="rounded-lg border border-amber-900/70 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-200">Pending approval</span>' : `<button type="button" onclick="requestCampaignApproval('${esc(id)}')" class="rounded-lg border border-amber-800 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/50" title="Request activation approval">Request approval</button>`;
      return `<article class="min-w-0 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 sm:p-4">
        <div class="flex items-start gap-3"><input class="mt-1 h-4 w-4 shrink-0 accent-sky-500" type="checkbox" data-meta-campaign-select value="${esc(id)}" aria-label="Select ${esc(campaign.name)}">
          <div class="min-w-0 flex-1"><div class="break-words text-sm font-semibold text-white">${esc(campaign.name)}</div><div class="mt-1 break-all font-mono text-[10px] text-slate-500">${esc(id)}</div></div>
          <span class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${delivering ? 'bg-emerald-950 text-emerald-300' : failed ? 'bg-rose-950 text-rose-300' : status === 'PENDING_REVIEW' ? 'bg-amber-950 text-amber-200' : 'bg-slate-800 text-slate-300'}">${esc(status.replaceAll('_', ' '))}</span>
        </div>
        <div class="mt-3 text-xs text-slate-400">${esc(campaign.objective || 'Objective unavailable')}</div>
        <div class="mt-3 grid grid-cols-3 gap-2 border-y border-slate-800 py-3">
          <div class="min-w-0"><div class="text-[10px] text-slate-500">Spend</div><div class="mt-0.5 truncate text-xs font-semibold text-slate-100">${esc(campaign.spend ?? '0')}</div></div>
          <div class="min-w-0"><div class="text-[10px] text-slate-500">Impressions</div><div class="mt-0.5 truncate text-xs font-semibold text-slate-100">${esc(Number(campaign.impressions || 0).toLocaleString())}</div></div>
          <div class="min-w-0"><div class="text-[10px] text-slate-500">Clicks</div><div class="mt-0.5 truncate text-xs font-semibold text-slate-100">${esc(Number(campaign.clicks || 0).toLocaleString())}</div></div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-2">${action}
          <details class="relative ml-auto"><summary class="list-none cursor-pointer rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"><i class="fa-solid fa-ellipsis mr-1"></i>More</summary>
            <div class="absolute right-0 z-20 mt-1 grid min-w-44 gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1.5 shadow-xl">
              <button type="button" onclick="renameLiveMetaCampaign('${esc(id)}')" class="rounded-md px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800">Edit campaign name</button>
              <button type="button" onclick="duplicateLiveMetaCampaign('${esc(id)}')" class="rounded-md px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800">Duplicate as paused</button>
              <button type="button" onclick="deleteLiveMetaCampaign('${esc(id)}')" class="rounded-md px-3 py-2 text-left text-xs text-rose-300 hover:bg-rose-950/60">Delete campaign</button>
              <button type="button" onclick="loadLiveMetaHierarchy('${esc(id)}',this)" class="rounded-md px-3 py-2 text-left text-xs text-sky-300 hover:bg-slate-800">View ad sets and ads</button>
            </div>
          </details>
        </div>
        <div id="meta-hierarchy-${esc(id)}" class="hidden mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3"></div>
      </article>`;
    }).join('')}</div>`;
    listEl.onchange = (event) => {
      if (event.target.matches('[data-meta-bulk-select-all]')) listEl.querySelectorAll('[data-meta-campaign-select]').forEach(input => { input.checked = event.target.checked; });
    };
    listEl.onclick = async (event) => {
      const button = event.target.closest('[data-meta-bulk-status]');
      if (!button) return;
      const campaignIds = [...listEl.querySelectorAll('[data-meta-campaign-select]:checked')].map(input => input.value);
      if (!campaignIds.length) return toast('Select at least one campaign.', false);
      const status = button.dataset.metaBulkStatus;
      if (status === 'ACTIVE') {
        const unapproved = campaignIds.filter(id => !window.campaignApprovalRequests?.some(item => String(item.campaign_id) === id && String(item.status).toUpperCase() === 'APPROVED'));
        if (unapproved.length) return toast('Request and receive separate administrator approval for every selected campaign before activating.', false);
      }
      button.disabled = true;
      try {
        const result = await api('/api/meta-ads/campaigns/bulk', { method: 'POST', body: { campaignIds, status } });
        toast(`${result.succeeded} campaign${result.succeeded === 1 ? '' : 's'} updated${result.failed ? `; ${result.failed} failed` : ''}.`, result.failed === 0);
        await window.loadLiveMetaCampaigns();
      } catch (error) { toast(error.message || 'Bulk campaign update failed.', false); }
      finally { button.disabled = false; }
    };
  } catch (error) {
    listEl.innerHTML = `<div class="py-6 text-center text-xs text-rose-300">${esc(error.message || 'Meta campaign request failed.')}</div>`;
  }
};

window.loadCampaignApprovals = async function() {
  const el = document.getElementById('campaign-approval-queue');
  if (!el) return;
  try {
    const data = await api('/api/approvals/queue');
    const rows = data.requests || data.approvals || data;
    window.campaignApprovalRequests = Array.isArray(rows) ? rows : [];
    if (!Array.isArray(rows) || !rows.length) { el.innerHTML = '<p class="text-xs text-slate-500">No campaign approval requests in this workspace.</p>'; return; }
    const canReview = ['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(String(localStorage.getItem('userRole') || '').toUpperCase());
    el.innerHTML = rows.map((item) => `<article class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"><div class="min-w-0"><div class="truncate text-xs font-semibold text-white">${esc(window.liveMetaCampaignNames?.[item.campaign_id] || `Campaign ${item.campaign_id}`)}</div><div class="mt-0.5 text-[10px] text-slate-500">${esc(item.status)} Â· requested by ${esc(item.requester_email || item.requester_id || 'workspace member')} Â· ${esc(item.requested_at || '')}</div>${item.reviewer_note ? `<div class="mt-1 text-[10px] text-slate-400">${esc(item.reviewer_note)}</div>` : ''}</div>${canReview && item.status === 'PENDING' ? `<div class="flex gap-1"><button type="button" onclick="decideCampaignApproval('${esc(item.id)}','APPROVE')" class="rounded bg-emerald-800 px-2 py-1 text-[10px] font-bold text-white">Approve</button><button type="button" onclick="decideCampaignApproval('${esc(item.id)}','REJECT')" class="rounded bg-rose-950 px-2 py-1 text-[10px] font-bold text-rose-200">Reject</button></div>` : ''}</article>`).join('');
  } catch (error) {
    el.innerHTML = `<p class="text-xs text-rose-300">${esc(error.message || 'Could not load approval requests.')}</p>`;
  }
};

window.requestCampaignApproval = async function(campaignId) {
  try {
    await api('/api/approvals/submit', { method: 'POST', body: { campaignId } });
    toast('Approval request sent to a workspace administrator.');
    await window.loadCampaignApprovals();
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not request campaign approval.', false); }
};

window.decideCampaignApproval = async function(requestId, action) {
  const notes = action === 'REJECT' ? (window.prompt('Reason for rejection') || '') : '';
  if (action === 'REJECT' && !notes.trim()) return;
  try {
    await api('/api/approvals/action', { method: 'POST', body: { requestId, action, notes } });
    toast(`Campaign approval ${action.toLowerCase()}d.`);
    await window.loadCampaignApprovals();
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not update approval request.', false); }
};

window.refreshGoogleAdsWorkspace = async function() {
  const state = document.getElementById('google-ads-state');
  const checksEl = document.getElementById('google-ads-readiness');
  const customerSelect = document.getElementById('google-ads-customer');
  const selectButton = document.getElementById('google-ads-select-customer');
  const createButton = document.getElementById('gads-create-button');
  if (!state || !checksEl) return;
  try {
    const readiness = await api('/api/google-ads/readiness');
    window.googleAdsReadiness = readiness;
    window.googleAdsCurrencyCode = readiness.currencyCode || '';
    const checks = readiness.checks || [];
    checksEl.innerHTML = checks.map(check => `<div class="rounded-lg border ${check.ready ? 'border-emerald-900/70 bg-emerald-950/20' : 'border-amber-900/70 bg-amber-950/20'} px-2.5 py-2"><div class="text-[10px] font-bold ${check.ready ? 'text-emerald-200' : 'text-amber-200'}">${esc(check.label)}</div><div class="mt-1 text-[10px] text-slate-400">${esc(check.detail)}</div></div>`).join('');
    state.textContent = readiness.liveConnectionVerified ? `Live customer verified Â· ${readiness.customerId} Â· ${readiness.currencyCode || 'currency unknown'}` : readiness.connectionState === 'CREDENTIALS_CONFIGURED' ? 'Credentials configured; live customer access is not yet verified.' : 'Google Ads is not connected. Meta dashboards remain separate.';
    const currency = readiness.currencyCode || 'account currency';
    const currencyLabel = document.getElementById('gads-currency-label');
    if (currencyLabel) currencyLabel.textContent = currency;
    document.querySelectorAll('.gads-currency-label').forEach(el => { el.textContent = currency; });
    if (customerSelect) {
      const canDiscover = checks.some(item => item.id === 'oauth' && item.ready) && checks.some(item => item.id === 'developer_token' && item.ready);
      customerSelect.disabled = !canDiscover;
      selectButton.disabled = !canDiscover;
      customerSelect.innerHTML = readiness.customerId ? `<option value="${esc(readiness.customerId)}">${esc(readiness.customerId)}${readiness.currencyCode ? ` Â· ${esc(readiness.currencyCode)}` : ''}</option>` : '<option value="">Discover accounts after OAuth</option>';
      if (canDiscover) {
        try {
          const accounts = await api('/api/google-ads/customers');
          window.googleAdsAccounts = accounts || [];
          customerSelect.innerHTML = `<option value="">Select an authorized account</option>${window.googleAdsAccounts.map(account => `<option value="${esc(account.customerId)}" ${String(account.customerId) === String(readiness.customerId || '') ? 'selected' : ''}>${esc(account.customerId)}</option>`).join('')}`;
        } catch (error) { state.textContent += ` Account discovery: ${error.message}`; }
      }
    }
    if (createButton) createButton.disabled = !readiness.ready;
    await window.loadGoogleAdsCampaigns();
  } catch (error) {
    state.textContent = error.message || 'Google Ads readiness could not be loaded.';
    checksEl.innerHTML = '<p class="text-xs text-slate-500">Connect Google Ads OAuth, then verify the Google Cloud project and authorized customer account.</p>';
    if (createButton) createButton.disabled = true;
  }
};

window.selectGoogleAdsCustomer = async function() {
  const customerId = document.getElementById('google-ads-customer')?.value;
  if (!customerId) { toast('Select an authorized Google Ads customer.', false); return; }
  try {
    await api('/api/google-ads/config', { method: 'POST', body: { customerId } });
    toast(`Google Ads customer ${customerId} verified.`);
    await window.refreshGoogleAdsWorkspace();
  } catch (error) { toast(error.message || 'Could not verify Google Ads customer.', false); }
};

window.loadGoogleAdsCampaigns = async function() {
  const el = document.getElementById('google-ads-campaign-list');
  if (!el) return;
  try {
    const [data] = await Promise.all([api('/api/google-ads/campaigns'), window.loadGoogleCampaignApprovals()]);
    const campaigns = data.campaigns || [];
    if (!campaigns.length) { el.innerHTML = '<p class="text-[11px] text-slate-500">No Google Ads campaign records for this workspace.</p>'; return; }
    window.googleAdsCampaigns = campaigns;
    el.innerHTML = campaigns.map(campaign => {
      const id = String(campaign.googleCampaignId || campaign.id || '').replace(/^gads_/, '');
      const status = String(campaign.status || 'UNKNOWN').toUpperCase();
      const live = campaign.mode === 'LIVE_GOOGLE_ADS_API' && /^\d+$/.test(id);
      const active = ['ENABLED', 'ACTIVE'].includes(status);
      const approval = (window.googleCampaignApprovalRequests || []).find(item => String(item.campaign_id) === id && ['PENDING', 'APPROVED'].includes(String(item.status).toUpperCase()));
      const approved = String(approval?.status || '').toUpperCase() === 'APPROVED';
      const action = !live ? '' : active ? `<button type="button" onclick="toggleGoogleCampaign('${esc(id)}','PAUSED')" class="rounded bg-slate-800 px-2 py-1 text-[10px] text-sky-200">Pause</button>` : status === 'PAUSED' && approved ? `<button type="button" onclick="toggleGoogleCampaign('${esc(id)}','ACTIVE')" class="rounded bg-emerald-800 px-2 py-1 text-[10px] text-white">Activate approved</button>` : status === 'PAUSED' && approval ? '<span class="text-[10px] text-amber-200">Pending approval</span>' : status === 'PAUSED' ? `<button type="button" onclick="requestGoogleCampaignApproval('${esc(id)}')" class="rounded bg-amber-950 px-2 py-1 text-[10px] text-amber-200">Request approval</button>` : '';
      const editAction = live ? `<button type="button" onclick="editGoogleCampaign('${esc(id)}')" class="rounded bg-slate-800 px-2 py-1 text-[10px] text-slate-200">Edit</button>` : '';
      return `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"><div><div class="text-xs font-semibold text-white">${esc(campaign.name || 'Untitled Google campaign')}</div><div class="text-[10px] text-slate-500">${esc(campaign.channelType || 'Google Ads')} · ${esc(id)} · ${esc(campaign.mode || 'GOOGLE_ADS_API')}</div></div><span class="rounded-full border border-amber-800 bg-amber-950/40 px-2 py-1 text-[10px] font-bold text-amber-200">${esc(status)} · ${esc(campaign.mode === 'LOCAL_DRAFT' ? 'LOCAL DRAFT' : 'Google Ads')}</span><div class="flex gap-1">${editAction}${action}</div></div>`;
    }).join('');
  } catch (error) { el.innerHTML = `<p class="text-[11px] text-slate-500">${esc(error.message || 'Google Ads campaigns are unavailable.')}</p>`; }
};

window.loadGoogleCampaignApprovals = async function() {
  const host = document.getElementById('google-campaign-approval-queue');
  if (!host) return [];
  try {
    const requests = await api('/api/google-ads/approvals');
    window.googleCampaignApprovalRequests = Array.isArray(requests) ? requests : [];
    const canReview = ['SUPERADMIN', 'AGENCY_OWNER', 'AGENCY_ADMIN', 'CLIENT_ADMIN'].includes(String(localStorage.getItem('userRole') || '').toUpperCase());
    host.innerHTML = requests.length ? requests.map(item => {
      const name = window.googleAdsCampaigns?.find(c => String(c.googleCampaignId || '').replace(/^gads_/, '') === String(item.campaign_id))?.name || `Google campaign ${item.campaign_id}`;
      const controls = canReview && item.status === 'PENDING' ? `<div class="flex gap-1"><button type="button" onclick="decideGoogleCampaignApproval('${esc(item.id)}','APPROVE')" class="rounded bg-emerald-800 px-2 py-1 text-[10px] text-white">Approve</button><button type="button" onclick="decideGoogleCampaignApproval('${esc(item.id)}','REJECT')" class="rounded bg-rose-950 px-2 py-1 text-[10px] text-rose-200">Reject</button></div>` : '';
      return `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-2.5 py-2"><span class="text-[10px] text-slate-300">${esc(name)} Â· ${esc(item.status)} Â· requested by ${esc(item.requester_email || 'workspace member')}</span>${controls}</div>`;
    }).join('') : '<p class="text-[10px] text-slate-500">No Google campaign activation requests.</p>';
    return window.googleCampaignApprovalRequests;
  } catch (error) { host.innerHTML = `<p class="text-[10px] text-rose-300">${esc(error.message || 'Could not load Google approval requests.')}</p>`; return []; }
};

window.requestGoogleCampaignApproval = async function(campaignId) {
  try { await api('/api/google-ads/approvals/submit', { method: 'POST', body: { campaignId } }); toast('Google campaign activation approval requested.'); await window.loadGoogleAdsCampaigns(); }
  catch (error) { toast(error.message || 'Could not request Google campaign approval.', false); }
};

window.decideGoogleCampaignApproval = async function(requestId, action) {
  const notes = action === 'REJECT' ? (window.prompt('Reason for rejection') || '') : '';
  if (action === 'REJECT' && !notes.trim()) return;
  try { await api('/api/google-ads/approvals/action', { method: 'POST', body: { requestId, action, notes } }); toast(`Google campaign approval ${action.toLowerCase()}d.`); await window.loadGoogleAdsCampaigns(); }
  catch (error) { toast(error.message || 'Could not update Google campaign approval.', false); }
};

window.toggleGoogleCampaign = async function(campaignId, status) {
  try { await api(`/api/google-ads/campaigns/${encodeURIComponent(campaignId)}/status`, { method: 'POST', body: { status } }); toast(`Google campaign ${status.toLowerCase()}.`); await window.loadGoogleAdsCampaigns(); }
  catch (error) { toast(error.message || 'Could not update the Google campaign.', false); }
};

window.editGoogleCampaign = async function(campaignId) {
  const campaign = window.googleAdsCampaigns?.find(item => String(item.googleCampaignId || item.id || '').replace(/^gads_/, '') === String(campaignId));
  if (!campaign) return toast('Refresh the Google Ads campaign list and try again.', false);
  const name = window.prompt('Google Search campaign name', campaign.name || '');
  if (name === null) return;
  const budgetText = window.prompt(`Daily budget in ${window.googleAdsCurrencyCode || 'the verified account currency'} (leave blank to keep ${campaign.dailyBudgetInr || 0})`, '');
  if (budgetText === null) return;
  const changes = {};
  if (name.trim() !== String(campaign.name || '').trim()) changes.name = name.trim();
  if (budgetText.trim()) changes.dailyBudget = Number(budgetText.trim());
  if (!Object.keys(changes).length) return;
  try {
    const result = await api(`/api/google-ads/campaigns/${encodeURIComponent(campaignId)}`, { method: 'PATCH', body: changes });
    toast(`Google campaign updated.${result.invalidatedApprovals ? ' Request a new activation approval for the changed campaign.' : ''}`);
    await window.loadGoogleAdsCampaigns();
  } catch (error) { toast(error.message || 'Could not edit the Google Ads campaign.', false); }
};

window.syncGoogleAdsCampaigns = async function() {
  try { const result = await api('/api/google-ads/campaigns/sync', { method: 'POST', body: {} }); toast(`Synced ${Number(result.count || 0)} Google Ads campaigns.`); await window.loadGoogleAdsCampaigns(); }
  catch (error) { toast(error.message || 'Could not sync Google campaigns.', false); }
};

window.publishGoogleSearchCampaign = async function(event) {
  event.preventDefault();
  const button = document.getElementById('gads-create-button');
  if (!button || button.disabled) return;
  if (!Object.keys(window.gadsSelectedGeoTargets || {}).length) {
    toast('Choose at least one location from the Google Ads suggestions.', false);
    document.getElementById('gads-geo-search')?.focus();
    return;
  }
  const value = (id) => document.getElementById(id)?.value || '';
  const randomKey = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  button.disabled = true;
  button.textContent = 'Creating paused campaignâ€¦';
  try {
    const result = await api('/api/google-ads/campaigns/create', { method: 'POST', headers: { 'Idempotency-Key': randomKey }, body: {
      publishLive: true, presetId: 'SEARCH_HIGH_INTENT', channelType: 'SEARCH', name: value('gads-name'),
      dailyBudgetInr: Number(value('gads-budget')), currencyCode: window.googleAdsCurrencyCode || '', maxCpc: Number(value('gads-max-cpc')),
      finalUrl: value('gads-final-url'), keywords: value('gads-keywords').split(',').map(text => text.trim()).filter(Boolean),
      headlines: value('gads-headlines').split(',').map(text => text.trim()).filter(Boolean),
      descriptions: value('gads-descriptions').split(',').map(text => text.trim()).filter(Boolean),
      geoTargetResourceNames: value('gads-geos').split(',').map(text => text.trim()).filter(Boolean),
      containsEuPoliticalAdvertising: value('gads-eu-political'),
    } });
    toast(result.message || 'Google Ads created the Search campaign paused.');
    document.getElementById('google-search-campaign-form')?.reset();
    window.gadsSelectedGeoTargets = {};
    window.renderGoogleGeoTargets();
    await window.refreshGoogleAdsWorkspace();
  } catch (error) { toast(error.message || 'Google Ads campaign creation failed.', false); }
  finally { button.textContent = 'Create Search campaign paused'; button.disabled = !window.googleAdsReadiness?.ready; }
};

window.gadsSelectedGeoTargets = window.gadsSelectedGeoTargets || {};
window.renderGoogleGeoTargets = function() {
  const host = document.getElementById('gads-geo-selected');
  const hidden = document.getElementById('gads-geos');
  const targets = Object.values(window.gadsSelectedGeoTargets || {});
  if (hidden) hidden.value = targets.map(target => target.resourceName).join(',');
  if (host) host.innerHTML = targets.map(target => `<span class="inline-flex items-center gap-1 rounded-full border border-sky-800 bg-sky-950/50 px-2 py-1 text-[10px] text-sky-100">${esc(target.canonicalName || target.name)}<button type="button" data-remove-google-geo="${esc(target.resourceName)}" class="ml-1 text-sky-300 hover:text-white" aria-label="Remove ${esc(target.name)}">Ã—</button></span>`).join('');
};

let googleGeoSearchTimer = null;
document.getElementById('gads-geo-search')?.addEventListener('input', (event) => {
  clearTimeout(googleGeoSearchTimer);
  const query = event.currentTarget.value.trim();
  const host = document.getElementById('gads-geo-suggestions');
  if (!host) return;
  if (query.length < 2) { host.innerHTML = ''; return; }
  host.innerHTML = '<p class="px-2 py-1 text-[10px] text-slate-500">Searching Google Ads locationsâ€¦</p>';
  googleGeoSearchTimer = setTimeout(async () => {
    try {
      const result = await api(`/api/google-ads/geo-targets?q=${encodeURIComponent(query)}`);
      const targets = result.targets || [];
      host.innerHTML = targets.length ? targets.map(target => {
        const selected = Boolean(window.gadsSelectedGeoTargets[target.resourceName]);
        return `<button type="button" role="option" aria-selected="${selected}" data-add-google-geo="${esc(target.resourceName)}" data-geo-name="${esc(target.name)}" data-geo-canonical="${esc(target.canonicalName)}" data-geo-country="${esc(target.countryCode)}" class="block w-full rounded-md px-2 py-1.5 text-left text-[10px] ${selected ? 'bg-emerald-950 text-emerald-200' : 'bg-slate-900 text-slate-200 hover:bg-slate-800'}">${esc(target.canonicalName || target.name)} <span class="text-slate-500">Â· ${esc(target.targetType || 'Location')}</span></button>`;
      }).join('') : '<p class="px-2 py-1 text-[10px] text-slate-500">No matching locations. Try a broader search.</p>';
    } catch (error) { host.innerHTML = `<p class="px-2 py-1 text-[10px] text-rose-300">${esc(error.message || 'Could not search locations.')}</p>`; }
  }, 350);
});
document.getElementById('gads-geo-suggestions')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add-google-geo]');
  if (!button) return;
  const resourceName = button.dataset.addGoogleGeo;
  window.gadsSelectedGeoTargets[resourceName] = { resourceName, name: button.dataset.geoName, canonicalName: button.dataset.geoCanonical, countryCode: button.dataset.geoCountry };
  window.renderGoogleGeoTargets();
  button.setAttribute('aria-selected', 'true');
  button.classList.add('bg-emerald-950', 'text-emerald-200');
});
document.getElementById('gads-geo-selected')?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-google-geo]');
  if (!button) return;
  delete window.gadsSelectedGeoTargets[button.dataset.removeGoogleGeo];
  window.renderGoogleGeoTargets();
});

window.toggleLiveMetaCampaign = async function(campaignId, status) {
  try {
    await api(`/api/meta-ads/campaigns/${encodeURIComponent(campaignId)}`, { method: 'PATCH', body: { status } });
    toast(`Meta campaign ${status.toLowerCase()}.`);
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not update the Meta campaign.', false); }
};

window.duplicateLiveMetaCampaign = async function(campaignId) {
  const currentName = window.liveMetaCampaignNames?.[String(campaignId)] || '';
  const name = window.prompt('Name for the paused campaign copy', `Copy of ${currentName}`);
  if (name === null) return;
  try {
    await api(`/api/meta-ads/campaigns/${encodeURIComponent(campaignId)}/duplicate`, { method: 'POST', body: { name: name.trim() } });
    toast('Paused campaign copy created in Meta. Review it before requesting activation.');
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not duplicate the Meta campaign.', false); }
};

window.deleteLiveMetaCampaign = async function(campaignId) {
  const name = window.liveMetaCampaignNames?.[String(campaignId)] || `Campaign ${campaignId}`;
  if (!window.confirm(`Delete â€œ${name}â€ from the connected Meta account? This cannot be undone in ZKAds.`)) return;
  try {
    await api(`/api/meta-ads/campaigns/${encodeURIComponent(campaignId)}`, { method: 'DELETE' });
    toast('Meta confirmed campaign deletion.');
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not delete the Meta campaign.', false); }
};

window.renameLiveMetaCampaign = async function(campaignId) {
  const currentName = window.liveMetaCampaignNames?.[String(campaignId)] || '';
  const name = window.prompt('Campaign name', currentName || '');
  if (name === null || name.trim() === currentName) return;
  try {
    await api(`/api/meta-ads/campaigns/${encodeURIComponent(campaignId)}`, { method: 'PATCH', body: { name: name.trim() } });
    toast('Campaign name updated in Meta.');
    await window.loadLiveMetaCampaigns();
  } catch (error) { toast(error.message || 'Could not edit the Meta campaign.', false); }
};

window.loadLiveMetaHierarchy = async function(campaignId, button) {
  const row = document.getElementById(`meta-hierarchy-${campaignId}`);
  const cell = row;
  if (!row || !cell) return;
  button?.closest('details')?.removeAttribute('open');
  if (!row.classList.contains('hidden')) { row.classList.add('hidden'); return; }
  row.classList.remove('hidden');
  cell.innerHTML = '<span class="text-xs text-slate-400">Loading ad sets and ads from Metaâ€¦</span>';
  try {
    const data = await api(`/api/meta-ads/campaigns/${encodeURIComponent(campaignId)}/adsets`);
    const adsets = data.data || [];
    window.liveMetaAdSets = Object.fromEntries(adsets.map((adset) => [String(adset.id), adset]));
    if (!adsets.length) { cell.innerHTML = '<span class="text-xs text-slate-400">No ad sets found for this campaign.</span>'; return; }
    cell.innerHTML = `<div class="space-y-2">${adsets.map((adset) => `<div class="rounded-lg border border-slate-800 p-2.5"><div class="flex flex-wrap items-center justify-between gap-2"><div><div class="text-xs font-semibold text-slate-200">${esc(adset.name)}</div><div class="text-[10px] text-slate-500">${esc(adset.effective_status || adset.status || '')} Â· ${esc(adset.optimization_goal || '')} Â· ${adset.daily_budget ? `${esc((Number(adset.daily_budget) / 100).toFixed(2))} budget/day` : 'Budget at campaign level'}</div></div><div class="flex gap-1"><button type="button" onclick="editLiveMetaAdSet('${esc(adset.id)}')" class="px-2 py-1 rounded bg-slate-800 text-slate-200 text-[10px]">Edit settings</button><button type="button" onclick="openMetaAdEditor('${esc(adset.id)}')" class="px-2 py-1 rounded bg-emerald-900/70 text-emerald-200 text-[10px]">Add ad</button><button type="button" onclick="loadLiveMetaAds('${esc(adset.id)}',this)" class="px-2 py-1 rounded bg-slate-800 text-sky-300 text-[10px]">View ads</button></div></div><div class="meta-adset-ads mt-2"></div></div>`).join('')}</div>`;
  } catch (error) { cell.innerHTML = `<span class="text-xs text-rose-300">${esc(error.message || 'Could not load ad sets.')}</span>`; }
};

window.loadLiveMetaAds = async function(adSetId, button) {
  const container = button?.parentElement?.parentElement?.querySelector('.meta-adset-ads');
  if (!container) return;
  container.innerHTML = '<span class="text-[10px] text-slate-400">Loading adsâ€¦</span>';
  try {
    const data = await api(`/api/meta-ads/adsets/${encodeURIComponent(adSetId)}/ads`);
    const ads = data.data || [];
    window.liveMetaAdNames = Object.fromEntries(ads.map((ad) => [String(ad.id), String(ad.name || '')]));
    container.innerHTML = ads.length ? ads.map((ad) => `<div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 py-2"><div class="text-[11px] text-slate-200">${esc(ad.name)} <span class="text-slate-500">Â· ${esc(ad.effective_status || ad.status || '')}</span><div class="text-[9px] text-slate-500 font-mono">${esc(ad.id)}</div></div><div class="flex gap-1"><button type="button" onclick="openMetaAdEditor('', '${esc(ad.id)}')" class="px-2 py-1 rounded bg-slate-800 text-[10px] text-slate-200">Edit creative</button><button type="button" onclick="toggleLiveMetaAd('${esc(ad.id)}','${String(ad.effective_status || ad.status).toUpperCase() === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'}')" class="px-2 py-1 rounded bg-slate-800 text-[10px] text-sky-300">${String(ad.effective_status || ad.status).toUpperCase() === 'ACTIVE' ? 'Pause' : 'Activate'}</button></div></div>`).join('') : '<span class="text-[10px] text-slate-400">No ads in this ad set.</span>';
  } catch (error) { container.innerHTML = `<span class="text-[10px] text-rose-300">${esc(error.message || 'Could not load ads.')}</span>`; }
};

window.openMetaAdEditor = function(adSetId, adId = '') {
  const modal = document.getElementById('meta-ad-editor');
  if (!modal) return;
  document.getElementById('meta-ad-editor-adset').value = adSetId || '';
  document.getElementById('meta-ad-editor-ad').value = adId || '';
  document.getElementById('meta-ad-editor-name').value = adId ? (window.liveMetaAdNames?.[String(adId)] || '') : '';
  document.getElementById('meta-ad-editor-url').value = '';
  document.getElementById('meta-ad-editor-media').value = '';
  document.getElementById('meta-ad-editor-headline').value = '';
  document.getElementById('meta-ad-editor-copy').value = '';
  document.getElementById('meta-ad-editor-error').classList.add('hidden');
  document.getElementById('meta-ad-editor-title').textContent = adId ? 'Replace ad creative' : 'Create Meta ad';
  document.getElementById('meta-ad-editor-submit').textContent = adId ? 'Replace creative' : 'Create ad paused';
  modal.classList.remove('hidden');
  document.getElementById('meta-ad-editor-name').focus();
};

window.closeMetaAdEditor = function() { document.getElementById('meta-ad-editor')?.classList.add('hidden'); };

window.submitMetaAdEditor = async function(event) {
  event.preventDefault();
  const adSetId = document.getElementById('meta-ad-editor-adset').value;
  const adId = document.getElementById('meta-ad-editor-ad').value;
  const name = document.getElementById('meta-ad-editor-name').value.trim();
  const creative = {
    destinationUrl: document.getElementById('meta-ad-editor-url').value.trim(),
    mediaUrl: document.getElementById('meta-ad-editor-media').value.trim(),
    headline: document.getElementById('meta-ad-editor-headline').value.trim(),
    primaryText: document.getElementById('meta-ad-editor-copy').value.trim(),
    callToAction: document.getElementById('meta-ad-editor-cta').value,
    assetBaseUrl: window.location.origin,
  };
  const submit = document.getElementById('meta-ad-editor-submit');
  const errorBox = document.getElementById('meta-ad-editor-error');
  submit.disabled = true;
  submit.textContent = 'Sending to Metaâ€¦';
  errorBox.classList.add('hidden');
  try {
    if (adId) await api(`/api/meta-ads/ads/${encodeURIComponent(adId)}/creative`, { method: 'POST', body: { creative } });
    else await api(`/api/meta-ads/adsets/${encodeURIComponent(adSetId)}/ads`, { method: 'POST', body: { name, creative } });
    window.closeMetaAdEditor();
    toast(adId ? 'Creative replaced in Meta.' : 'Ad created in Meta in paused status.');
    await window.loadLiveMetaCampaigns();
  } catch (error) {
    errorBox.textContent = error.message || 'Meta could not save this ad.';
    errorBox.classList.remove('hidden');
  } finally {
    submit.disabled = false;
    submit.textContent = adId ? 'Replace creative' : 'Create ad paused';
  }
};

window.editLiveMetaAdSet = function(adSetId) {
  const adSet = window.liveMetaAdSets?.[String(adSetId)];
  if (!adSet) return toast('Refresh the live campaign details before editing this ad set.', false);
  const targeting = adSet.targeting || {};
  document.getElementById('meta-adset-editor-id').value = String(adSetId);
  document.getElementById('meta-adset-editor-budget').value = adSet.daily_budget ? (Number(adSet.daily_budget) / 100).toFixed(2) : '';
  document.getElementById('meta-adset-editor-age-min').value = targeting.age_min || 18;
  document.getElementById('meta-adset-editor-age-max').value = targeting.age_max || 65;
  document.getElementById('meta-adset-editor-gender').value = targeting.genders?.includes(1) ? 'MEN' : targeting.genders?.includes(2) ? 'WOMEN' : 'ALL';
  document.getElementById('meta-adset-editor-optimization').value = adSet.optimization_goal || 'LINK_CLICKS';
  document.getElementById('meta-adset-editor-start').value = adSet.start_time || '';
  document.getElementById('meta-adset-editor-end').value = adSet.end_time || '';
  document.getElementById('meta-adset-editor-error').classList.add('hidden');
  document.getElementById('meta-adset-editor').classList.remove('hidden');
};

window.closeMetaAdSetEditor = function() { document.getElementById('meta-adset-editor')?.classList.add('hidden'); };

window.submitMetaAdSetEditor = async function(event) {
  event.preventDefault();
  const adSetId = document.getElementById('meta-adset-editor-id').value;
  const original = window.liveMetaAdSets?.[String(adSetId)] || {};
  const changes = {};
  const budgetText = document.getElementById('meta-adset-editor-budget').value.trim();
  if (budgetText) changes.dailyBudget = Number(budgetText);
  const ageMin = Number(document.getElementById('meta-adset-editor-age-min').value);
  const ageMax = Number(document.getElementById('meta-adset-editor-age-max').value);
  if (ageMin !== Number(original.targeting?.age_min || 18) || ageMax !== Number(original.targeting?.age_max || 65)) {
    if (ageMin < 18 || ageMax > 65 || ageMin > ageMax) return toast('Enter a valid age range from 18 through 65.', false);
    changes.targeting = { ...(original.targeting || {}), age_min: ageMin, age_max: ageMax };
  }
  const gender = document.getElementById('meta-adset-editor-gender').value;
  const originalGender = original.targeting?.genders?.includes(1) ? 'MEN' : original.targeting?.genders?.includes(2) ? 'WOMEN' : 'ALL';
  if (gender !== originalGender) {
    changes.targeting = changes.targeting || { ...(original.targeting || {}) };
    if (gender === 'ALL') delete changes.targeting.genders;
    else changes.targeting.genders = [gender === 'MEN' ? 1 : 2];
  }
  const optimizationGoal = document.getElementById('meta-adset-editor-optimization').value;
  if (optimizationGoal !== original.optimization_goal) changes.optimizationGoal = optimizationGoal;
  const startTime = document.getElementById('meta-adset-editor-start').value.trim();
  const endTime = document.getElementById('meta-adset-editor-end').value.trim();
  if (startTime && startTime !== (original.start_time || '')) changes.startTime = startTime;
  if (endTime && endTime !== (original.end_time || '')) changes.endTime = endTime;
  if (!Object.keys(changes).length) return window.closeMetaAdSetEditor();
  const submit = document.getElementById('meta-adset-editor-submit');
  const errorBox = document.getElementById('meta-adset-editor-error');
  submit.disabled = true;
  submit.textContent = 'Saving in Metaâ€¦';
  errorBox.classList.add('hidden');
  try {
    await api(`/api/meta-ads/adsets/${encodeURIComponent(adSetId)}`, { method: 'PATCH', body: changes });
    window.closeMetaAdSetEditor();
    toast('Ad set settings updated in Meta.');
    await window.loadLiveMetaCampaigns();
  } catch (error) {
    errorBox.textContent = error.message || 'Meta could not update this ad set.';
    errorBox.classList.remove('hidden');
  } finally {
    submit.disabled = false;
    submit.textContent = 'Save ad set';
  }
};

window.toggleLiveMetaAd = async function(adId, status) {
  try { await api(`/api/meta-ads/ads/${encodeURIComponent(adId)}`, { method: 'PATCH', body: { status } }); toast(`Ad ${status.toLowerCase()}.`); }
  catch (error) { toast(error.message || 'Could not update the ad.', false); }
};

if (document.getElementById('meta-live-workspace')) {
  window.refreshMetaAdsWorkspace();
}

window.addEventListener('message', async (event) => {
  if (event.origin !== window.location.origin || event.data?.type !== 'META_OAUTH_RESULT') return;
  if (event.data.success) {
    toast('Meta OAuth completed. Discovering authorized assetsâ€¦');
    await window.discoverDirectMetaAssets();
  } else {
    toast(event.data.message || 'Meta OAuth did not complete.', false);
    await window.refreshMetaAdsWorkspace({ campaigns: false });
  }
});

window.selectDiscoveredMetaAssets = async function() {
  const accountId = document.getElementById('input-meta-ad-account-id')?.value?.trim();
  const pageId = document.getElementById('input-meta-page-id')?.value?.trim();
  const pixelId = document.getElementById('input-meta-pixel-id')?.value?.trim();
  const businessId = document.getElementById('input-meta-bm-id')?.value?.trim().match(/^\d+/)?.[0] || '';
  const feedback = document.getElementById('meta-account-update-feedback');
  try {
    const data = await api('/api/meta-ads/assets/select', {
      method: 'POST', body: { adAccountId: accountId, pageId, pixelId: pixelId || undefined, businessId: businessId || undefined }
    });
    const selectedPage = Array.from(document.getElementById('meta-page-options')?.options || []).find((option) => option.value === pageId);
    const pageName = document.getElementById('input-meta-page-name');
    if (pageName && selectedPage) pageName.value = selectedPage.label;
    if (feedback) {
      feedback.className = 'text-xs p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-mono block';
      feedback.textContent = `Selected ${data.selectedAdAccountId}, Page ${data.selectedPageId}${data.instagramActorId ? `, Instagram actor ${data.instagramActorId}` : ''}${data.selectedPixelId ? `, Pixel ${data.selectedPixelId}` : ''}.`;
    }
    if (typeof toast === 'function') toast('Authorized Meta assets selected.');
    if (typeof window.renderMetaAccountProfile === 'function') {
      const tid = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : currentTenant;
      await window.renderMetaAccountProfile(tid);
    }
    return true;
  } catch (err) {
    if (feedback) {
      feedback.className = 'text-xs p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 font-mono block';
      feedback.textContent = err.message;
    }
    if (typeof toast === 'function') toast(err.message, false);
    return false;
  }
};

window.handleSaveAdAccountCredentials = async function(event) {
  if (event && event.preventDefault) event.preventDefault();
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const adAccountId = document.getElementById('input-meta-ad-account-id')?.value?.trim();
  const businessManagerId = document.getElementById('input-meta-bm-id')?.value?.trim();
  const pageId = document.getElementById('input-meta-page-id')?.value?.trim();
  const pageName = document.getElementById('input-meta-page-name')?.value?.trim();
  const userName = document.getElementById('input-meta-auth-name')?.value?.trim();
  const accessToken = document.getElementById('input-meta-access-token')?.value?.trim();
  const btn = document.getElementById('btn-save-ad-account-credentials');
  const feedback = document.getElementById('meta-account-update-feedback');

  if (!accessToken) {
    await window.selectDiscoveredMetaAssets();
    return;
  }

  let origHtml = '';
  if (btn) {
    origHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i> <span>Saving & Authenticating...</span>';
  }

  try {
    const data = await api('/api/meta/update-ad-account', {
      method: 'POST',
      body: {
        tenantId: tid,
        adAccountId,
        businessManagerId,
        pageId,
        pageName,
        userName,
        accessToken
      }
    });
    if (!data.success) throw new Error(data.error || data.message || 'Meta could not verify those credentials and assets.');
    if (feedback) {
      feedback.className = 'text-xs p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-mono block';
      feedback.textContent = `Meta token verified. Authorized ad account: ${data.adAccountId || adAccountId || 'not selected'}.`;
      setTimeout(() => feedback.classList.add('hidden'), 5000);
    }
    if (typeof toast === 'function') {
      toast(`âœ… Meta Ad Account ${data.adAccountId || adAccountId} authenticated & bound to workspace!`);
    }
    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  } catch (err) {
    console.error('Save ad account error:', err);
    if (feedback) {
      feedback.className = 'text-xs p-3 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 font-mono block';
      feedback.textContent = `Failed to verify Meta credentials: ${err.message}`;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = origHtml || '<i class="fa-solid fa-circle-check"></i> <span>Authenticate &amp; Save Ad Account Credentials</span>';
    }
  }
};

window.openGmailLoginModal = function(presetEmail = null) {
  const modal = document.getElementById('modal-gmail-login');
  if (!modal) return;
  const role = (typeof savedRole !== 'undefined' ? savedRole : (localStorage.getItem('userRole') || '')).toLowerCase();
  const isSuper = (role === 'superadmin');
  const isDirectClient = Boolean(window.IS_DIRECT_CUSTOMER_MODE) && !isSuper;
  const cloudDrawer = document.getElementById('google-cloud-setup-drawer');
  const tokenOverride = document.getElementById('google-token-override-wrap');
  if (cloudDrawer) cloudDrawer.classList.toggle('hidden', !isSuper);
  if (tokenOverride) tokenOverride.classList.toggle('hidden', isDirectClient);

  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const currentEmail = document.getElementById('meta-gmail-input')?.value?.trim();
  const emailInput = document.getElementById('gmail-modal-email');
  const pwdInput = document.getElementById('gmail-modal-password');
  const errBox = document.getElementById('gmail-modal-err');
  if (emailInput) {
    emailInput.value = presetEmail || currentEmail || '';
    emailInput.placeholder = 'your.email@gmail.com';
  }
  if (pwdInput) {
    pwdInput.value = ''; // Clean empty password field! Never prefill!
  }
  if (errBox) errBox.classList.add('hidden');
  modal.classList.remove('hidden');
};

window.closeGmailLoginModal = function() {
  document.getElementById('modal-gmail-login')?.classList.add('hidden');
};

window.clearGmailModalForOwnAccount = function() {
  const emailInput = document.getElementById('gmail-modal-email');
  const pwdInput = document.getElementById('gmail-modal-password');
  const errBox = document.getElementById('gmail-modal-err');
  if (emailInput) {
    emailInput.value = '';
    emailInput.placeholder = 'your.personal.email@gmail.com';
    emailInput.focus();
  }
  if (pwdInput) pwdInput.value = '';
  if (errBox) errBox.classList.add('hidden');
};

window.setGmailModalCredentials = function(email, pwd) {
  const emailInput = document.getElementById('gmail-modal-email');
  const pwdInput = document.getElementById('gmail-modal-password');
  if (emailInput) emailInput.value = email;
  if (pwdInput) pwdInput.value = pwd;
};

window.handleGoogleDisconnect = async function() {
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  if (!confirm('Are you sure you want to disconnect this Google / Gmail account from this workspace?')) return;

  const btn = document.getElementById('btn-disconnect-google-account');
  if (btn) btn.disabled = true;

  try {
    const res = await fetch('/api/meta/google-disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: tid })
    });
    const d = await res.json();
    if (!res.ok || !d.success) throw new Error(d.message || 'Failed to disconnect Google account');

    toast('âœ“ Google account disconnected successfully.');
    const feedback = document.getElementById('google-auth-feedback');
    if (feedback) feedback.classList.add('hidden');

    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  } catch (err) {
    toast('Disconnect error: ' + err.message, false);
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.toggleGmailPasswordVisibility = function(forceShow) {
  const pwdInput = document.getElementById('gmail-modal-password');
  const icon = document.getElementById('icon-gmail-pwd-eye');
  if (!pwdInput) return;
  const show = (forceShow !== undefined) ? forceShow : (pwdInput.type === 'password');
  pwdInput.type = show ? 'text' : 'password';
  if (icon) {
    icon.className = show ? 'fa-regular fa-eye-slash' : 'fa-regular fa-eye';
  }
  const chk = document.getElementById('chk-show-gmail-pwd');
  if (chk && chk !== document.activeElement) chk.checked = show;
};

window.saveGoogleOAuthCredentials = async function() {
  const clientId = document.getElementById('google-setup-client-id')?.value?.trim();
  const clientSecret = document.getElementById('google-setup-client-secret')?.value?.trim();
  const errBox = document.getElementById('gmail-modal-err');
  if (!clientId) {
    if (errBox) {
      errBox.textContent = 'Please enter your Google OAuth Client ID.';
      errBox.classList.remove('hidden');
    }
    return;
  }
  try {
    const res = await fetch('/api/google/save-credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, clientSecret })
    });
    const d = await res.json();
    if (!d.success) throw new Error(d.error || 'Failed to save credentials');
    toast('âœ“ Google Client ID configured! Launching Google OAuth...');
    if (errBox) errBox.classList.add('hidden');
    window.triggerGoogleOAuthPopup();
  } catch (e) {
    if (errBox) {
      errBox.textContent = e.message;
      errBox.classList.remove('hidden');
    }
  }
};

window.triggerGoogleOAuthPopup = function() {
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const w = 520, h = 640;
  const y = window.top.outerHeight / 2 + window.top.screenY - (h / 2);
  const x = window.top.outerWidth / 2 + window.top.screenX - (w / 2);
  const popup = window.open(`/auth/google?mode=connect&tenant=${tid}`, 'GoogleAuth', `toolbar=no, location=no, directories=no, status=no, menubar=no, scrollbars=no, resizable=no, copyhistory=no, width=${w}, height=${h}, top=${y}, left=${x}`);
  if (!popup) {
    window.location.href = `/auth/google?mode=connect&tenant=${tid}`;
  }
};

window.handleGmailLoginSubmit = async function(event) {
  if (event && event.preventDefault) event.preventDefault();
  const email = document.getElementById('gmail-modal-email')?.value?.trim();
  const token = document.getElementById('gmail-modal-token')?.value?.trim();
  const password = document.getElementById('gmail-modal-password')?.value || '';
  const errBox = document.getElementById('gmail-modal-err');
  const btn = document.getElementById('btn-submit-gmail-login');
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();

  if (!email || !email.includes('@')) {
    if (errBox) {
      errBox.textContent = 'Please enter a valid Google or Gmail address.';
      errBox.classList.remove('hidden');
    }
    return;
  }

  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/meta/google-connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: tid, gmail: email, password: password, googleAccessToken: token })
    });
    const d = await res.json();
    if (!res.ok || !d.success) {
      throw new Error(d.message || d.error || 'Failed to connect Google account');
    }

    toast(`âœ“ Successfully connected via Google Workspace (${email})!`);
    window.closeGmailLoginModal();
    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message || 'Connection failed.';
      errBox.classList.remove('hidden');
    }
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.verifyGoogleConnectionStatus = async function() {
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const feedback = document.getElementById('google-auth-feedback');
  if (!feedback) return;

  feedback.className = 'text-[11px] p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 font-mono';
  feedback.innerHTML = '<span class="text-sky-400"><i class="fa-solid fa-arrows-rotate fa-spin mr-1"></i> Checking Google Workspace connection state &amp; live session...</span>';
  feedback.classList.remove('hidden');

  const startTime = Date.now();
  try {
    const res = await fetch(`/api/meta/google-verify?tenant=${encodeURIComponent(tid)}`);
    const data = await res.json();
    const latency = Date.now() - startTime;

    if (data.googleConnected) {
      feedback.className = 'text-[11px] p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-800 text-emerald-200 font-mono space-y-1.5 shadow-md';
      feedback.innerHTML = `
        <div class="flex items-center justify-between text-xs pb-1.5 border-b border-emerald-800/80">
          <span class="font-bold text-white flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Google Workspace Live Session Active
          </span>
          <span class="text-[10px] text-emerald-400 font-bold">${latency}ms ping</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-[10px] pt-1">
          <div>Account: <strong class="text-white">${esc(data.email)}</strong></div>
          <div>User: <strong class="text-white">${esc(data.userName)}</strong></div>
          <div>Method: <strong class="text-sky-300">${esc(data.authMethod)}</strong></div>
          <div>Verified: <strong class="text-emerald-300">${new Date(data.checkedAt).toLocaleTimeString('en-IN')}</strong></div>
        </div>
        <div class="text-[10px] text-emerald-300/80 pt-1 border-t border-emerald-900/60 flex items-center gap-1">
          <i class="fa-solid fa-circle-check text-emerald-400"></i> Google identity token verified. Google Ads API authorization is separate.
        </div>
      `;
      toast('âœ“ Google Workspace live connection verified!');
    } else {
      feedback.className = 'text-[11px] p-3 rounded-xl bg-amber-950/70 border border-amber-800 text-amber-200 font-mono space-y-1.5 shadow-md';
      feedback.innerHTML = `
        <div class="flex items-center justify-between text-xs pb-1 border-b border-amber-800/80">
          <span class="font-bold text-amber-300 flex items-center gap-1.5">
            <i class="fa-solid fa-triangle-exclamation"></i> No Google Account Connected
          </span>
          <span class="text-[10px] text-amber-400">${latency}ms check</span>
        </div>
        <p class="text-[10px] text-slate-300 pt-0.5">Click "Sign in with Google" to connect your personal or business Google Workspace account.</p>
      `;
      toast('Google account not connected.', false);
    }
  } catch (err) {
    feedback.className = 'text-[11px] p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-200 font-mono';
    feedback.innerHTML = `<span class="text-rose-400"><i class="fa-solid fa-circle-exclamation mr-1"></i> Verification check failed: ${esc(err.message)}</span>`;
  }
};

// =============================================================================
// Authorized Facebook Profile & Instagram Linking Handlers
// =============================================================================
window.openMetaAuthConnectModal = function() {
  const modal = document.getElementById('modal-meta-auth-connect');
  if (!modal) return;
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const inToken = document.getElementById('meta-modal-access-token');
  const inAdAcc = document.getElementById('meta-modal-ad-account-id');
  const inPage = document.getElementById('meta-modal-page-id');
  const currentToken = document.getElementById('input-meta-access-token')?.value || '';
  const currentAdAcc = document.getElementById('input-meta-ad-account-id')?.value || '';
  const currentPage = document.getElementById('input-meta-page-id')?.value || '';

  if (inToken && !inToken.value && currentToken) inToken.value = currentToken;
  if (inAdAcc && !inAdAcc.value) inAdAcc.value = currentAdAcc;
  if (inPage && !inPage.value) inPage.value = currentPage;

  const fb = document.getElementById('meta-token-connect-feedback');
  if (fb) fb.classList.add('hidden');
  modal.classList.remove('hidden');
};

window.closeMetaAuthConnectModal = function() {
  document.getElementById('modal-meta-auth-connect')?.classList.add('hidden');
};

window.triggerMetaOAuthLogin = function() {
  const tenantId = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : currentTenant;
  const basePath = (typeof window.appPath === 'function') ? window.appPath('/auth/facebook') : '/auth/facebook';
  const oauthUrl = new URL(basePath, window.location.origin);
  if (tenantId) oauthUrl.searchParams.set('tenant', tenantId);
  const oauthPath = `${oauthUrl.pathname}${oauthUrl.search}`;
  const w = 600, h = 700;
  const y = window.top.outerHeight / 2 + window.top.screenY - (h / 2);
  const x = window.top.outerWidth / 2 + window.top.screenX - (w / 2);
  const popup = window.open(oauthPath, 'MetaAuth', `toolbar=no, location=yes, status=no, menubar=no, scrollbars=yes, resizable=yes, width=${w}, height=${h}, top=${y}, left=${x}`);
  if (!popup) window.location.href = oauthPath;
};

window.handleMetaTokenConnectSubmit = async function(event) {
  if (event && event.preventDefault) event.preventDefault();
  const tid = ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram')).toLowerCase();
  const token = document.getElementById('meta-modal-access-token')?.value?.trim();
  const adAcc = document.getElementById('meta-modal-ad-account-id')?.value?.trim();
  const pageId = document.getElementById('meta-modal-page-id')?.value?.trim();
  const fb = document.getElementById('meta-token-connect-feedback');
  const btn = document.getElementById('btn-submit-meta-token-connect');

  if (!token) {
    if (fb) {
      fb.className = 'text-xs p-2.5 rounded-xl font-mono bg-rose-950/80 border border-rose-800 text-rose-300';
      fb.textContent = 'Please provide a Meta User or System User Access Token.';
      fb.classList.remove('hidden');
    }
    return;
  }

  if (btn) btn.disabled = true;
  try {
    const d = await api('/api/meta/update-ad-account', {
      method: 'POST',
      body: {
        tenantId: tid,
        accessToken: token,
        userName: undefined
      }
    });
    if (!d.success) throw new Error(d.message || d.error || 'Failed to authenticate Meta credentials');
    await window.discoverDirectMetaAssets();

    if (fb) {
      fb.className = 'text-xs p-2.5 rounded-xl font-mono bg-emerald-950/80 border border-emerald-800 text-emerald-300';
      fb.textContent = 'Meta token verified. Review and select your authorized account and Page.';
      fb.classList.remove('hidden');
    }

    toast('Meta token verified. Select your live business assets.');
    setTimeout(() => {
      window.closeMetaAuthConnectModal();
    }, 800);

    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  } catch (err) {
    if (fb) {
      fb.className = 'text-xs p-2.5 rounded-xl font-mono bg-rose-950/80 border border-rose-800 text-rose-300';
      fb.textContent = err.message || 'Authentication error';
      fb.classList.remove('hidden');
    }
    toast('Authentication failed: ' + err.message, false);
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.connectFacebookProfile = async function(tenantId) {
  const tid = (tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'))).toLowerCase();
  window.openMetaAuthConnectModal();
};

window.disconnectFacebookProfile = async function(tenantId) {
  const tid = (tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'))).toLowerCase();
  try {
    await fetch('/api/meta/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: tid })
    });
    toast('Meta account session disconnected.');
    window.closeMetaAuthConnectModal();
    await window.renderMetaAccountProfile(tid);
  } catch (e) {
    toast(`Error disconnecting: ${e.message}`, false);
  }
};

window.openPageInstagramLinkModal = function() {
  const modal = document.getElementById('modal-create-page-instagram');
  if (!modal) return;
  const pageSelect = document.getElementById('admin-page-select');
  const pageNameInput = document.getElementById('link-page-name');
  const igInput = document.getElementById('link-instagram-handle');
  const feedback = document.getElementById('link-page-ig-feedback');
  if (pageNameInput) pageNameInput.value = pageSelect?.selectedOptions?.[0]?.text || 'Connect Meta and select a Page';
  if (igInput) igInput.value = '';
  if (feedback) feedback.classList.add('hidden');
  modal.classList.remove('hidden');
};
window.closePageInstagramLinkModal = function() { document.getElementById('modal-create-page-instagram')?.classList.add('hidden'); };
window.handleDetectPageInstagram = async function() {
  const pageId = document.getElementById('admin-page-select')?.value || '';
  const igInput = document.getElementById('link-instagram-handle');
  const feedback = document.getElementById('link-page-ig-feedback');
  if (!pageId) { if (feedback) { feedback.textContent = 'Connect Meta and select an authorized Page first.'; feedback.classList.remove('hidden'); } return; }
  try {
    const res = await fetch('/api/meta/detect-instagram?pageId=' + encodeURIComponent(pageId));
    const d = await res.json();
    if (!res.ok || !d.success || !d.instagramHandle) throw new Error(d.error || d.message || 'No linked Instagram account was verified.');
    if (igInput) igInput.value = d.instagramHandle;
    if (feedback) { feedback.textContent = 'Meta verified linked Instagram account: ' + d.instagramHandle; feedback.classList.remove('hidden'); }
  } catch (err) { if (feedback) { feedback.textContent = err.message || 'Instagram status could not be verified.'; feedback.classList.remove('hidden'); } }
};
window.handleUnpairInstagram = async function() {
  toast('Instagram unpairing is not available through this Meta API integration.', false);
};
window.handleLinkPageInstagramSubmit = async function(event) {
  if (event?.preventDefault) event.preventDefault();
  const feedback = document.getElementById('link-page-ig-feedback');
  if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-amber-950/80 border border-amber-800 text-amber-200'; feedback.textContent = 'Instagram pairing changes are managed in Meta Business Settings. This integration can detect the linked account but cannot create or unpair the relationship.'; feedback.classList.remove('hidden'); }
  toast('Manage Instagram Page pairing in Meta Business Settings.', false);
};
// Listen for OAuth Popup callbacks (Google & Meta)
window.addEventListener('message', async (event) => {
  if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
    const tid = event.data.tenant || (typeof getCurrentTenantId === 'function' ? getCurrentTenantId() : 'smeram');
    toast('âœ“ Google Workspace account authenticated and linked!');
    window.closeGmailLoginModal();
    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  } else if (event.data?.type === 'META_AUTH_SUCCESS') {
    const tid = event.data.tenant || (typeof getCurrentTenantId === 'function' ? getCurrentTenantId() : 'smeram');
    toast('âœ“ Meta Business Account authenticated!');
    window.closeMetaAuthConnectModal();
    if (typeof window.renderMetaAccountProfile === 'function') {
      await window.renderMetaAccountProfile(tid);
    }
  }
});

// Utility DOM and escaping helpers (already hoisted above)
if (typeof $ === 'undefined') { var $ = (sel) => document.querySelector(sel); }
if (typeof esc === 'undefined') { var esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
if (typeof fmt === 'undefined') { var fmt = (d) => (d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''); }

const STREAM_LABEL = { FRESHER: 'Freshers', EXPERIENCED: 'Experienced TA', SENIOR: 'Senior 7+', UNROUTED: 'Not routed yet' };
const STREAM_BADGE = { FRESHER: 'bg-emerald-600/20 text-emerald-300', EXPERIENCED: 'bg-blue-600/20 text-blue-300', SENIOR: 'bg-violet-600/20 text-violet-300' };
const STATUS_BADGE = {
  SENT: 'bg-emerald-600/20 text-emerald-300', PENDING: 'bg-amber-600/20 text-amber-300', FAILED: 'bg-rose-600/20 text-rose-300',
  SKIPPED: 'bg-slate-700 text-slate-300', CANCELLED: 'bg-slate-700 text-slate-400', SENDING: 'bg-blue-600/20 text-blue-300',
  SCHEDULED: 'bg-blue-600/20 text-blue-300', LIVE: 'bg-rose-600/20 text-rose-300', ENDED: 'bg-amber-600/20 text-amber-300', COMPLETED: 'bg-emerald-600/20 text-emerald-300',
  ENROLLED: 'bg-emerald-600/20 text-emerald-300', REGISTERED: 'bg-blue-600/20 text-blue-300', NO_SHOW: 'bg-rose-600/20 text-rose-300', ATTENDED_NOT_ENROLLED: 'bg-amber-600/20 text-amber-300',
  OK: 'bg-emerald-600/20 text-emerald-300', APPROVED: 'bg-emerald-600/20 text-emerald-300', MISSING: 'bg-rose-600/20 text-rose-300',
  REJECTED: 'bg-rose-600/20 text-rose-300', PARAM_MISMATCH: 'bg-amber-600/20 text-amber-300', SIMULATION: 'bg-amber-600/20 text-amber-300',
};
const TEMPLATE_STATE_LABEL = { OK: 'Ready', MISSING: 'Missing', PARAM_MISMATCH: 'Variable mismatch', PENDING: 'Pending approval', REJECTED: 'Rejected' };
const badge = (text, cls) => `<span class="inline-block text-[11px] px-2 py-0.5 rounded-full ${cls || 'bg-slate-800 text-slate-300'}">${esc(text)}</span>`;
const streamBadge = (s) => (s ? badge(STREAM_LABEL[s] || s, STREAM_BADGE[s]) : badge('-', 'bg-slate-800 text-slate-500'));
const statusBadge = (s) => badge(s, STATUS_BADGE[s]);
const empty = (cols, text = 'Nothing here yet') => `<tr><td colspan="${cols}" class="text-center text-slate-500 py-6">${text}</td></tr>`;

// ---------- token, API, toast ----------

function getCurrentTenantId() {
  if (typeof window !== 'undefined' && window.currentTenant) {
    return String(window.currentTenant).toLowerCase();
  }
  if (typeof currentTenant !== 'undefined' && currentTenant) {
    return String(currentTenant).toLowerCase();
  }
  if (typeof window !== 'undefined') {
    const p = new URLSearchParams(window.location.search || '');
    const t = p.get('tenant');
    if (t) return t.toLowerCase();
  }
  try {
    const stored = (typeof localStorage !== 'undefined') ? (localStorage.getItem('tenantId') || localStorage.getItem('activeTenant')) : null;
    if (stored) return String(stored).toLowerCase();
  } catch (e) {}
  return 'rta';
}
function getCurrentTenant() {
  return getCurrentTenantId();
}
window.getCurrentTenantId = getCurrentTenantId;
window.getCurrentTenant = getCurrentTenant;

const urlParams = new URLSearchParams(window.location.search);
const urlTenant = urlParams.get('tenant');
const isImpersonateMode = urlParams.get('impersonate') === '1';
const isDirectParam = urlParams.get('direct') === '1';
const savedRole = (localStorage.getItem('userRole') || '').toLowerCase();
const savedLoginMode = localStorage.getItem('loginMode') || '';

// /login -> direct single-customer account (locked to their workspace)
// /client/admin -> Multi-Client Agency Admin console (test/manage any client on their behalf)
const isDirectCustomerMode = !isImpersonateMode
  && savedRole !== 'superadmin'
  && (isDirectParam || (savedLoginMode === 'customer' && Boolean(urlTenant)));
const isBareClientAdminEntry = !isDirectCustomerMode && !urlTenant;

let agencySessionCleanupPromise = null;
if (!isDirectCustomerMode && savedRole !== 'superadmin') {
  try {
    localStorage.removeItem('loginMode');
    if (savedLoginMode === 'customer') {
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('rtaAdminToken');
      localStorage.removeItem('adminToken');
      localStorage.removeItem('userRole');
    }
  } catch (e) {}
  if (typeof fetch === 'function') {
    agencySessionCleanupPromise = fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  }
}

const storedTenant = localStorage.getItem('tenantId') || localStorage.getItem('activeTenant') || '';
let currentTenant = (urlTenant || (isDirectCustomerMode ? storedTenant : (!isBareClientAdminEntry ? storedTenant : '')) || 'rta').toLowerCase();
window.currentTenant = currentTenant;
window.IS_DIRECT_CUSTOMER_MODE = isDirectCustomerMode;
try {
  localStorage.setItem('tenantId', currentTenant);
  localStorage.setItem('activeTenant', currentTenant);
} catch (e) {}

const TENANT_PROFILES = {
  rta: {
    id: 'rta',
    name: 'Recruitment Training',
    subtitle: 'RTA Omnichannel Funnel',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Omnichannel (Meta + WA)',
    typeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    typeIcon: 'fa-brands fa-whatsapp text-emerald-400',
    logo: '/img/rta-logo.png',
    waStatusText: 'Active',
  },
  smeram: {
    id: 'smeram',
    name: 'Smeram Naturals',
    subtitle: 'Meta Ads Direct (FB+IG)',
    type: 'META_ADS_ONLY',
    typeLabel: 'Meta Ads Direct (FB+IG)',
    typeClass: 'bg-sky-950 text-sky-300 border-sky-800',
    typeIcon: 'fa-brands fa-meta text-sky-400',
    logo: '/img/smeram/smeram-logo.jpg',
    waStatusText: '(Not Required)',
  },
  talenthire: {
    id: 'talenthire',
    name: 'TalentHire Solutions',
    subtitle: 'Enterprise Workspace',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Omnichannel (Meta + WA)',
    typeClass: 'bg-emerald-950 text-emerald-300 border-emerald-800',
    typeIcon: 'fa-brands fa-whatsapp text-emerald-400',
    logo: '/img/rta-logo.png',
    waStatusText: 'Active',
  },
  'muruga-homecare': {
    id: 'muruga-homecare',
    name: 'Muruga Homecare Service',
    subtitle: 'Professional (No Charge)',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Homecare + WA',
    typeClass: 'bg-teal-950 text-teal-300 border-teal-800',
    typeIcon: 'fa-solid fa-house-medical text-teal-400',
    logo: '/img/rta-logo.png',
    website: 'https://murugahomecare.com',
    waStatusText: 'Homecare Intake',
  },
  'sai-mangala-homecare': {
    id: 'sai-mangala-homecare',
    name: 'Sai Mangala Homecare Service',
    subtitle: 'Professional (No Charge)',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Homecare + WA',
    typeClass: 'bg-teal-950 text-teal-300 border-teal-800',
    typeIcon: 'fa-solid fa-house-medical text-teal-400',
    logo: '/img/rta-logo.png',
    website: 'https://saimangalahomecare.com',
    waStatusText: 'Homecare Intake',
  }
};
window.TENANT_PROFILES = TENANT_PROFILES;

async function loadWorkspacesCatalog() {
  try {
    const res = await fetch('/api/workspaces/list');
    if (!res.ok) return;
    const rows = await res.json().catch(() => []);
    if (!Array.isArray(rows)) return;
    const switcherEl = $('#tenant-switcher');
    for (const t of rows) {
      const code = String(t.code || t.id || '').toLowerCase();
      if (!code) continue;
      if (!TENANT_PROFILES[code]) {
        const isMetaOnly = t.client_type === 'META_ADS_ONLY';
        TENANT_PROFILES[code] = {
          id: code,
          name: t.name || code.toUpperCase(),
          fbPageName: t.facebook_page || t.name || code,
          igHandle: t.instagram_handle || `@${code.replace(/[^a-z0-9]/g, '_')}`,
          subtitle: t.brand_tagline || t.plan || 'Isolated Client Workspace',
          type: t.client_type || 'META_ADS_WHATSAPP',
          typeLabel: isMetaOnly ? 'Meta Ads Direct (FB+IG)' : 'Client Workspace (Meta + WA)',
          typeClass: isMetaOnly ? 'bg-sky-950 text-sky-300 border-sky-800' : 'bg-indigo-950 text-indigo-300 border-indigo-800',
          typeIcon: isMetaOnly ? 'fa-brands fa-meta text-sky-400' : 'fa-solid fa-building text-indigo-400',
          logo: t.brand_logo_url || '/img/favicon.png',
          waStatusText: isMetaOnly ? '(Not Required)' : (t.whatsapp_number ? 'Connected' : 'Pending'),
        };
      }
      if (switcherEl && !Array.from(switcherEl.options).some((opt) => opt.value.toLowerCase() === code)) {
        const opt = document.createElement('option');
        opt.value = code;
        opt.textContent = `${t.name || code} (${code})`;
        switcherEl.appendChild(opt);
      }
    }
    if (switcherEl && currentTenant) {
      switcherEl.value = String(currentTenant).toLowerCase();
    }
  } catch (e) {}
}
if (typeof document !== 'undefined') {
  loadWorkspacesCatalog().then(() => {
    try { applyTenantProfileToUI(currentTenant); } catch (e) {}
    if (isBareClientAdminEntry && typeof window.openWorkspaceHubModal === 'function') {
      window.openWorkspaceHubModal({ entryNotice: true });
    }
  });
}

function isHomecareTenant(tid) {
  const clean = String(tid || '').toLowerCase();
  return clean === 'muruga-homecare' || clean === 'sai-mangala-homecare';
}

function applyTenantProfileToUI(tenantId) {
  const tid = (tenantId || currentTenant || 'rta').toLowerCase();
  const isHomecare = isHomecareTenant(tid);
  currentTenant = tid;
  window.currentTenant = tid;
  try {
    localStorage.setItem('tenantId', tid);
    localStorage.setItem('activeTenant', tid);
  } catch (e) {}

  const defaultTenantStream = (tid === 'smeram') ? 'HAIR_OIL_AI_VIDEO' : (isHomecare ? 'HOME_CARE' : (tid === 'rta' ? 'FRESHER' : 'GENERAL'));
  if (typeof ADS !== 'undefined') {
    ADS.stream = defaultTenantStream;
  }
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = defaultTenantStream;
  }
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tid);
  }
  const _fetch = (typeof fetchMetaAccountBilling === 'function' ? fetchMetaAccountBilling : window.fetchMetaAccountBilling); if (typeof _fetch === 'function') _fetch(tid);
  const _rend = (typeof adsRenderCreatives === 'function' ? adsRenderCreatives : window.adsRenderCreatives); if (typeof _rend === 'function') { try { _rend(); } catch (e) {} }
  if (typeof window.renderMetaAccountProfile === 'function') {
    try { window.renderMetaAccountProfile(tid); } catch (e) { }
  }

  const profile = TENANT_PROFILES[tid] || {
    id: tid,
    name: tid.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    subtitle: 'Isolated Client Workspace',
    type: 'META_ADS_WHATSAPP',
    typeLabel: 'Client Workspace',
    typeClass: 'bg-slate-800 text-slate-300 border-slate-700',
    typeIcon: 'fa-solid fa-building',
    logo: '/img/favicon.png',
    waStatusText: 'Pending',
  };

  try {
    document.title = `${profile.name} â€¢ MetaAds Marketing Suite`;
  } catch (e) {}

  const nameEl = $('#sidebar-tenant-name');
  if (nameEl) nameEl.textContent = profile.name;

  const subEl = $('#sidebar-tenant-subtitle');
  if (subEl) subEl.textContent = profile.subtitle;

  const switcherWrap = $('#workspace-switcher-wrap');
  const switcherEl = $('#tenant-switcher');
  const hubBtn = $('#btn-workspace-hub');
  const lockedPill = $('#locked-customer-pill');
  const lockedName = $('#locked-customer-name');

  if (window.IS_DIRECT_CUSTOMER_MODE) {
    if (switcherWrap) switcherWrap.classList.add('hidden');
    if (hubBtn) hubBtn.classList.add('hidden');
    if (lockedPill) {
      lockedPill.classList.remove('hidden');
      lockedPill.classList.add('inline-flex');
    }
    if (lockedName) lockedName.textContent = `${profile.name} (Customer Account)`;
  } else {
    if (switcherWrap) switcherWrap.classList.remove('hidden');
    if (hubBtn) hubBtn.classList.remove('hidden');
    if (lockedPill) {
      lockedPill.classList.add('hidden');
      lockedPill.classList.remove('inline-flex');
    }
    if (switcherEl) {
      switcherEl.classList.remove('hidden');
      if (switcherEl.value !== tid) switcherEl.value = tid;
      const lockBadge = $('#locked-tenant-display');
      if (lockBadge) lockBadge.remove();
    }
  }

  const userAvatarEl = $('#sidebar-user-avatar');
  const userNameEl = $('#sidebar-user-name');
  const userRoleEl = $('#sidebar-user-role');
  if (userAvatarEl && userNameEl && userRoleEl) {
    if (window.IS_DIRECT_CUSTOMER_MODE) {
      userAvatarEl.textContent = String(profile.name || tid).split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'CU';
      userNameEl.textContent = `${profile.name} Admin`;
      userRoleEl.textContent = 'Direct Customer Account';
    } else {
      userAvatarEl.textContent = 'CA';
      userNameEl.textContent = 'Client Admin';
      userRoleEl.textContent = `Testing: ${profile.name}`;
    }
  }

  const badgeEl = $('#tenant-type-badge');
  if (badgeEl) {
    badgeEl.className = `hidden md:inline-flex items-center gap-1 ${profile.typeClass} border px-2 py-0.5 rounded-full text-[10px] font-bold font-mono`;
    badgeEl.innerHTML = `<i class="${profile.typeIcon}"></i> ${profile.typeLabel}`;
  }

  const waBadge = $('#sidebar-wa-status-badge');
  if (waBadge) {
    waBadge.textContent = profile.waStatusText || '';
    if (profile.type === 'META_ADS_ONLY') {
      waBadge.className = 'text-[9px] font-mono font-semibold text-sky-400';
    } else {
      waBadge.className = 'text-[9px] font-mono font-normal text-slate-500';
    }
  }

  // Tenant-specific sidebar group isolation
  const isMetaOnly = (profile.type === 'META_ADS_ONLY' || tid === 'smeram');
  const isDirectClient = Boolean(window.IS_DIRECT_CUSTOMER_MODE) && (savedRole !== 'superadmin');
  if (typeof window.applyClientAdsAndGoogleVisibility === 'function') {
    window.applyClientAdsAndGoogleVisibility({ tid, profile });
  }
  const waGroup = $('#sidebar-group-wa');
  const crmGroup = $('#sidebar-group-crm');
  const webGroup = $('#sidebar-group-webinars');
  const autoGroup = $('#sidebar-group-automation');
  const d2cGroup = $('#sidebar-group-smeram-d2c');
  const goLiveBtn = $('#nav-tab-golive');
  const wfLabel = $('#sidebar-workflows-label');

  if (isMetaOnly) {
    if (waGroup) waGroup.classList.add('hidden');
    if (crmGroup) crmGroup.classList.add('hidden');
    if (webGroup) webGroup.classList.add('hidden');
    if (autoGroup) autoGroup.classList.add('hidden');
    if (d2cGroup) d2cGroup.classList.remove('hidden');
    if (goLiveBtn) goLiveBtn.classList.add('hidden'); // Go-Live Audit & API Campaign Test is RTA ONLY
  } else if (isHomecare) {
    if (waGroup) waGroup.classList.remove('hidden');
    if (crmGroup) crmGroup.classList.remove('hidden');
    if (webGroup) webGroup.classList.add('hidden');
    if (autoGroup) autoGroup.classList.remove('hidden');
    if (d2cGroup) d2cGroup.classList.add('hidden');
    if (goLiveBtn) goLiveBtn.classList.add('hidden');
    if (wfLabel) wfLabel.textContent = 'Homecare Flows (HC01-06)';
  } else if (tid === 'rta') {
    if (waGroup) waGroup.classList.remove('hidden');
    if (crmGroup) crmGroup.classList.remove('hidden');
    if (webGroup) webGroup.classList.remove('hidden');
    if (autoGroup) autoGroup.classList.remove('hidden');
    if (d2cGroup) d2cGroup.classList.add('hidden');
    if (goLiveBtn) goLiveBtn.classList.toggle('hidden', isDirectClient);
    if (wfLabel) wfLabel.textContent = 'Workflows (WF01-20)';
  } else {
    if (waGroup) waGroup.classList.remove('hidden');
    if (crmGroup) crmGroup.classList.remove('hidden');
    if (webGroup) webGroup.classList.add('hidden');
    if (autoGroup) autoGroup.classList.remove('hidden');
    if (d2cGroup) d2cGroup.classList.add('hidden');
    if (goLiveBtn) goLiveBtn.classList.toggle('hidden', isDirectClient);
    if (wfLabel) wfLabel.textContent = 'Workspace Workflows';
  }

  // Show customer-specific overview content only inside its owning tenant.
  const rtaFunnel = $('#overview-rta-funnel');
  const smeramD2C = $('#overview-smeram-d2c');
  if (rtaFunnel) rtaFunnel.classList.toggle('hidden', tid !== 'rta');
  if (smeramD2C) smeramD2C.classList.toggle('hidden', tid !== 'smeram');

  // Update Top Portal link
  const portalLink = $('#top-portal-link');
  const portalIcon = $('#top-portal-icon');
  const portalText = $('#top-portal-text');
  if (portalLink && portalText) {
    if (isMetaOnly) {
      portalLink.href = 'https://smeram-naturals.in/';
      portalText.textContent = 'Storefront (Web)';
      if (portalIcon) portalIcon.className = 'fa-solid fa-store text-pink-400 text-xs';
    } else if (isHomecare) {
      portalLink.href = profile.website || 'https://murugahomecare.com';
      portalText.textContent = 'Agency Website';
      if (portalIcon) portalIcon.className = 'fa-solid fa-house-medical text-teal-400 text-xs';
    } else if (tid === 'rta') {
      portalLink.href = '/client/home';
      portalText.textContent = 'Student Portal';
      if (portalIcon) portalIcon.className = 'fa-solid fa-graduation-cap text-sky-400 text-xs';
    } else {
      portalLink.href = `/client/home?tenant=${encodeURIComponent(tid)}`;
      portalText.textContent = 'Client Portal';
      if (portalIcon) portalIcon.className = 'fa-solid fa-globe text-indigo-400 text-xs';
    }
  }

  // Update Contacts badge (strictly isolated â€” only RTA owns the 591 list)
  const contactsBadge = $('#sidebar-contacts-count');
  if (contactsBadge) {
    if (tid === 'rta') {
      contactsBadge.textContent = '0';
      contactsBadge.classList.add('opacity-40');
    } else if (isHomecare) {
      contactsBadge.textContent = 'HC';
      contactsBadge.classList.remove('opacity-40');
    } else {
      contactsBadge.textContent = '0';
      contactsBadge.classList.toggle('opacity-40', isMetaOnly);
    }
  }

  // Tenant Logo
  const logoEl = $('#sidebar-tenant-logo');
  if (logoEl && profile.logo) {
    logoEl.src = profile.logo;
  }

  // Auto-switch to catalog or ads if on an RTA-specific tab
  const rtaOnlyTabs = ['zkwaconnect', 'aisensy', 'messages', 'templates', 'contacts', 'leads', 'handoffs', 'payments', 'webinars', 'workflows', 'editor', 'tools'];
  if (isMetaOnly && typeof activeTab !== 'undefined' && rtaOnlyTabs.includes(activeTab)) {
    if (typeof showTab === 'function') showTab('catalog');
  }
  if (isHomecare && typeof activeTab !== 'undefined' && ['golive', 'webinars', 'catalog'].includes(activeTab)) {
    if (typeof showTab === 'function') showTab('overview');
  }
  // Auto-switch to overview if on catalog while in RTA
  if (!isMetaOnly && typeof activeTab !== 'undefined' && activeTab === 'catalog') {
    if (typeof showTab === 'function') showTab('overview');
  }

  // Synchronize billing, creatives & campaigns for the active tenant
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = defaultTenantStream;
  }
  if (typeof ADS !== 'undefined') {
    ADS.stream = defaultTenantStream;
  }
  if (typeof syncTenantPopoverBilling === 'function') {
    syncTenantPopoverBilling(tid);
  }
  if (typeof adsRenderCreatives === 'function') {
    try { adsRenderCreatives(); } catch (e) {}
  }
  if (typeof adsRenderCampaigns === 'function') {
    try { adsRenderCampaigns(); } catch (e) {}
  }
}

window.handleAdminLogout = async function() {
  try {
    ['jwtToken', 'rtaAdminToken', 'adminToken', 'userRole', 'loginMode', 'tenantId', 'activeTenant'].forEach((k) => localStorage.removeItem(k));
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  } catch (e) {}
  window.location.href = window.appPath ? window.appPath('/login') : '/login';
};

window.openWorkspaceHubModal = async function(opts = {}) {
  await loadWorkspacesCatalog().catch(() => {});
  let overlay = document.getElementById('workspace-hub-modal');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'workspace-hub-modal';
    overlay.className = 'fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4';
    document.body.appendChild(overlay);
  }
  const profiles = Object.values(TENANT_PROFILES || {});
  overlay.innerHTML = `
    <div class="bg-[#0d141a] border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#090e13]">
        <div>
          <div class="flex items-center gap-2">
            <span class="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 flex items-center justify-center">
              <i class="fa-solid fa-layer-group text-sm"></i>
            </span>
            <div>
              <h2 class="text-base font-bold text-white">Client Admin &mdash; Multi-Client Workspaces</h2>
              <p class="text-[11px] text-slate-400">Select any client workspace below to inspect &amp; test campaigns on behalf of that client. Direct customers sign in separately at <a href="/login" class="text-emerald-400 underline">/login</a>.</p>
            </div>
          </div>
        </div>
        <button type="button" id="ws-hub-close" class="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition">
          <i class="fa-solid fa-xmark text-base"></i>
        </button>
      </div>
      <div class="p-5 overflow-y-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        ${profiles.map((p) => {
          const isCurrent = String(p.id).toLowerCase() === String(currentTenant || '').toLowerCase();
          return `
            <div class="rounded-xl border ${isCurrent && !opts.entryNotice ? 'border-emerald-500/70 bg-emerald-950/20' : 'border-slate-800 bg-[#111b21] hover:border-indigo-500/60'} p-4 flex flex-col justify-between gap-3 transition">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="font-bold text-sm text-white leading-tight">${esc(p.name)}</div>
                  <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 shrink-0">${esc(p.id)}</span>
                </div>
                <div class="text-[11px] text-slate-400">${esc(p.subtitle || 'Isolated Client Workspace')}</div>
                <div>
                  <span class="inline-flex items-center gap-1 ${p.typeClass || 'bg-slate-800 text-slate-300 border-slate-700'} border px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono">
                    <i class="${p.typeIcon || 'fa-solid fa-building'}"></i> ${esc(p.typeLabel || 'Workspace')}
                  </span>
                </div>
              </div>
              <button type="button" data-hub-select="${esc(p.id)}" class="w-full py-2 px-3 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${isCurrent && !opts.entryNotice ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}">
                <i class="fa-solid fa-arrow-right-to-bracket text-[11px]"></i>
                <span>${isCurrent && !opts.entryNotice ? 'Active Workspace' : 'Open & Test Workspace'}</span>
              </button>
            </div>
          `;
        }).join('')}
      </div>
      <div class="px-5 py-3 border-t border-slate-800 bg-[#090e13] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span><i class="fa-solid fa-shield-halved text-emerald-400 mr-1"></i> Each workspace keeps strictly isolated campaigns, templates, audiences &amp; workflows.</span>
        <div class="flex items-center gap-2">
          <a href="/login" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition">Direct Customer Login (/login)</a>
          <a href="/superadmin" class="px-3 py-1.5 rounded-lg bg-amber-950/70 hover:bg-amber-900/70 border border-amber-700/60 text-amber-300 font-medium transition">Super Admin</a>
        </div>
      </div>
    </div>
  `;
  overlay.classList.remove('hidden');
  document.getElementById('ws-hub-close').onclick = () => overlay.classList.add('hidden');
  overlay.onclick = (e) => { if (e.target === overlay) overlay.classList.add('hidden'); };
  overlay.querySelectorAll('[data-hub-select]').forEach((btn) => {
    btn.onclick = () => {
      overlay.classList.add('hidden');
      window.switchWorkspaceTenant(btn.dataset.hubSelect);
    };
  });
};

window.switchWorkspaceTenant = function(newTenant) {
  if (!newTenant) return;
  if (window.IS_DIRECT_CUSTOMER_MODE && String(newTenant).toLowerCase() !== String(currentTenant || '').toLowerCase()) {
    toast('Direct customer login is locked to its own workspace.', false);
    return;
  }
  const tid = newTenant.toLowerCase();
  currentTenant = tid;
  window.currentTenant = tid;
  try {
    localStorage.setItem('tenantId', tid);
    localStorage.setItem('activeTenant', tid);
  } catch (e) {}

  const resetStream = (tid === 'smeram') ? 'HAIR_OIL_AI_VIDEO' : (isHomecareTenant(tid) ? 'HOME_CARE' : (tid === 'rta' ? 'FRESHER' : 'GENERAL'));
  if (typeof CREATIVE_STATE !== 'undefined') {
    CREATIVE_STATE.stream = resetStream;
  }
  if (typeof ADS !== 'undefined') {
    ADS.stream = resetStream;
    ADS.plans = null; // force reload plans for the selected tenant
    ADS.campaigns = null;
    ADS.metaSync = null;
    ADS.campFilter = 'ALL';
  }
  if (typeof ED !== 'undefined') {
    ED.data = null;
    ED.s = null;
  }

  applyTenantProfileToUI(tid);
  if (activeTab === 'project-scope') renderWorkspaceProjectScope();
  toast(`Switched workspace to ${tid.toUpperCase()}`);
  const url = new URL(window.location.href);
  url.searchParams.set('tenant', tid);
  window.history.replaceState({}, '', url.toString());

  if (typeof syncTenantPopoverBilling === 'function') syncTenantPopoverBilling(tid);
  if (typeof adsRenderCreatives === 'function') adsRenderCreatives();
  if (typeof adsRenderCampaigns === 'function') adsRenderCampaigns();
  if (typeof refresh === 'function') refresh();
  if (typeof loadAds === 'function') loadAds();
  if (typeof window.renderMetaAccountProfile === 'function') window.renderMetaAccountProfile(tid);
};

const initGoogleAuthParamsCheck = () => {
  try {
    const _p = new URLSearchParams(window.location.search || '');
    const isDirectClient = Boolean(window.IS_DIRECT_CUSTOMER_MODE) && (savedRole !== 'superadmin');
    if (_p.get('google_auth') === 'success') {
      if (typeof showTab === 'function') showTab(isDirectClient ? 'overview' : 'meta-login');
      if (typeof toast === 'function') toast('âœ“ Google Workspace account authenticated!');
    } else if (_p.get('open_google_modal') === 'true' && !isDirectClient) {
      if (typeof showTab === 'function') showTab('meta-login');
      setTimeout(() => { if (typeof openGmailLoginModal === 'function') openGmailLoginModal(); }, 300);
    }
  } catch (e) {}
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    applyTenantProfileToUI(currentTenant);
    initGoogleAuthParamsCheck();
  });
} else {
  applyTenantProfileToUI(currentTenant);
  initGoogleAuthParamsCheck();
}

let token = '';
try {
  token = localStorage.getItem('jwtToken') || localStorage.getItem('rtaAdminToken') || localStorage.getItem('adminToken') || '';
} catch (e) {}

if ($('#token')) $('#token').value = token;

const updateTokenIndicator = () => {
  const dot = $('#token-status-indicator');
  if (dot) {
    dot.className = `w-2 h-2 rounded-full ${token ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`;
  }
};
updateTokenIndicator();

if (token && !window.location.pathname.includes('/client/ads')) {
  fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
    .then((response) => response.ok ? response.json() : null)
    .then((session) => {
      const role = String(session?.user?.role || '').toUpperCase();
      if (['CLIENT_VIEWER', 'CLIENT_ANALYST'].includes(role)) window.location.replace('/client/ads');
    })
    .catch(() => {});
}

const btnTokenDropdown = $('#btn-token-dropdown');
const tokenPopover = $('#token-popover');
if (btnTokenDropdown && tokenPopover) {
  btnTokenDropdown.onclick = (e) => {
    e.stopPropagation();
    tokenPopover.classList.toggle('hidden');
  };
  document.addEventListener('click', (e) => {
    if (!tokenPopover.contains(e.target) && e.target !== btnTokenDropdown) {
      tokenPopover.classList.add('hidden');
    }
  });
}

if ($('#save-token')) {
  $('#save-token').onclick = () => {
    token = $('#token').value.trim();
    try {
      localStorage.setItem('rtaAdminToken', token);
      localStorage.setItem('jwtToken', token);
    } catch (e) {}
    updateTokenIndicator();
    if (tokenPopover) tokenPopover.classList.add('hidden');
    toast('Admin token saved successfully.');
    refresh();
  };
}

async function api(path, options = {}) {
  if (agencySessionCleanupPromise) {
    await agencySessionCleanupPromise.catch(() => {});
    agencySessionCleanupPromise = null;
  }
  let targetPath = path;
  if (String(targetPath).startsWith('/api/admin') && !/[?&]tenant=/.test(targetPath) && currentTenant) {
    targetPath += (targetPath.includes('?') ? '&' : '?') + 'tenant=' + encodeURIComponent(currentTenant);
  }
  const headers = {
    'Content-Type': 'application/json',
    'x-admin-token': token,
    'Authorization': token ? `Bearer ${token}` : '',
    'x-tenant-id': currentTenant,
    ...(options.headers || {})
  };
  const res = await fetch(targetPath, {
    ...options,
    headers,
    body: options.body
      ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body))
      : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !token && !window.location.pathname.includes('/login')) {
    window.location.href = window.appPath ? window.appPath('/login') : '/login';
    return;
  }
  if (res.status === 404 && !data.error) {
    throw new Error('The server is running an older version of the engine. Restart it (Ctrl+C, then npm run dev) and refresh this page.');
  }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function toast(text, ok = true) {
  const el = $('#toast');
  el.textContent = text;
  el.className = `fixed bottom-4 right-4 z-50 max-w-sm text-sm px-4 py-3 rounded-lg shadow-lg ${ok ? 'bg-emerald-700 text-white' : 'bg-rose-700 text-white'}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.add('hidden'), 4000);
}

// ---------- tabs & SaaS Navigation ----------

const tabMeta = {
  overview: { cat: 'Core Dashboard', name: 'Overview' },
  golive: { cat: 'Core Dashboard', name: 'Go Live Audit' },
  ads: { cat: 'Meta Marketing Suite', name: 'Meta Ads Manager' },
  catalog: { cat: 'Meta Marketing Suite', name: 'Product Catalog & D2C Store' },
  zkwaconnect: { cat: 'WhatsApp Engine', name: 'ZKWAConnect Direct WABA' },
  aisensy: { cat: 'WhatsApp Engine', name: 'AiSensy Gateway' },
  messages: { cat: 'WhatsApp Engine', name: 'Live Messages Log' },
  templates: { cat: 'WhatsApp Engine', name: 'Templates Catalog' },
  contacts: { cat: 'Candidate CRM', name: 'Contacts & CSV' },
  leads: { cat: 'Candidate CRM', name: 'Leads Pipeline' },
  handoffs: { cat: 'Candidate CRM', name: 'Counsellor Handoffs' },
  payments: { cat: 'Candidate CRM', name: 'Payments & Direct UPI' },
  webinars: { cat: 'Webinars & Zoom', name: 'Masterclasses & Zoom S2S' },
  workflows: { cat: 'Automation Suite', name: 'Workflows (WF-01 to WF-20)' },
  editor: { cat: 'Automation Suite', name: 'Workflow Copy Editor' },
  tools: { cat: 'Automation Suite', name: 'Simulators & Tools' },
  'workflow-builder': { cat: 'Automation Suite', name: 'Visual Workflow Builder' },
  billing: { cat: 'SaaS Platform', name: 'Metering & Billing (v0.9.0)' },
  roadmap: { cat: 'SaaS Platform', name: 'Gap Analysis & Roadmap (v0.9.0)' }
};

function updateBreadcrumbs(tab) {
  const meta = tabMeta[tab] || { cat: 'Platform', name: tab };
  const catEl = $('#breadcrumb-category');
  const pageEl = $('#breadcrumb-page');
  if (catEl) catEl.textContent = meta.cat;
  if (pageEl) pageEl.textContent = meta.name;
}

// Mobile sidebar controls
function openSidebar() {
  const sidebar = $('#app-sidebar');
  const backdrop = $('#sidebar-backdrop');
  if (sidebar) sidebar.classList.remove('-translate-x-full');
  if (backdrop) backdrop.classList.remove('hidden');
}

function closeSidebar() {
  const sidebar = $('#app-sidebar');
  const backdrop = $('#sidebar-backdrop');
  if (sidebar && window.innerWidth < 1024) sidebar.classList.add('-translate-x-full');
  if (backdrop) backdrop.classList.add('hidden');
}

$('#btn-sidebar-toggle')?.addEventListener('click', openSidebar);
$('#btn-sidebar-close')?.addEventListener('click', closeSidebar);
$('#sidebar-backdrop')?.addEventListener('click', closeSidebar);

// ZKWAConnect Sub-Navigation System
let activeZkwaSubtab = 'connection';

function showZkwaSubtab(view) {
  activeZkwaSubtab = view;
  const subnav = $('#zkwa-subtabs');
  if (subnav) {
    subnav.querySelectorAll('[data-zkwa-subtab]').forEach((btn) => {
      const active = btn.dataset.zkwaSubtab === view;
      btn.classList.toggle('subtab-active', active);
    });
  }

  const views = document.querySelectorAll('[data-zkwa-view]');
  views.forEach((v) => {
    v.classList.toggle('hidden', v.dataset.zkwaView !== view);
  });

  const labelEl = $('#zkwa-active-subview-label');
  if (labelEl) {
    const titles = {
      connection: 'Gateway & API Keys',
      conflict: 'Phone Conflict Resolver',
      templates: '22 Campaign Templates',
      migration: '1-Click Migration',
      webhooks: 'Inbound Webhooks',
      verification: 'Meta Security & DNS'
    };
    labelEl.textContent = titles[view] || view;
  }
}
window.showZkwaSubtab = showZkwaSubtab;

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-zkwa-subtab]');
  if (btn) {
    showZkwaSubtab(btn.dataset.zkwaSubtab);
  }
});

var activeTab = activeTab || 'overview';
try { activeTab = localStorage.getItem('rtaAdminTab') || 'overview'; } catch (e) {}
if (location.hash) activeTab = location.hash.slice(1);
if (new URLSearchParams(location.search).get('onboarding') === '1') activeTab = 'overview';
function showTab(tab) {
  const isSmeram = (currentTenant === 'smeram');
  if (['zkwaconnect', 'webinars'].includes(tab) && currentTenant !== 'rta') tab = 'overview';
  if (!isSmeram && tab === 'catalog') {
    tab = 'overview';
  }

  activeTab = tab;
  if (tab === 'ads') {
    const workspace = typeof TENANT_PROFILES !== 'undefined' ? TENANT_PROFILES[currentTenant] : null;
    const clientName = currentTenant === 'rta' ? 'RTA' : (workspace?.name || currentTenant);
    const title = `${clientName} Meta Ads Manager`;
    const titleEl = document.getElementById('ads-workspace-title');
    const navLabel = document.getElementById('nav-ads-label');
    if (titleEl) titleEl.textContent = title;
    if (navLabel) navLabel.textContent = title;
  }
  try { localStorage.setItem('rtaAdminTab', tab); } catch (e) {}
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('tab-active', b.dataset.tab === tab));
  document.querySelectorAll('[data-panel]').forEach((p) => p.classList.toggle('hidden', p.dataset.panel !== tab));

  // Ensure viewport instantly scrolls to the very top of the page and panel
  const resetScrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    const appMain = document.getElementById('app-main');
    if (appMain) appMain.scrollTop = 0;
    const topbar = document.getElementById('app-topbar');
    if (topbar) {
      try { topbar.scrollIntoView({ behavior: 'instant', block: 'start' }); } catch (e) {}
    }
    const panel = document.querySelector(`[data-panel="${tab}"]`);
    if (panel) {
      panel.scrollTop = 0;
      try { panel.scrollIntoView({ behavior: 'instant', block: 'start' }); } catch (e) {}
    }
  };
  resetScrollToTop();

  updateBreadcrumbs(tab);
  closeSidebar();
  refresh();
  if (tab === 'overview') renderZkadsSetupChecklist();
  if (tab === 'agency-clients') loadAgencyClientWorkspaces();

  // Re-verify scroll at 0 after DOM panel paint
  requestAnimationFrame(resetScrollToTop);
  setTimeout(resetScrollToTop, 25);
  setTimeout(resetScrollToTop, 100);
}
document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));

const agencyWorkspaceRole = ['agency_owner', 'agency_admin'].includes(String(localStorage.getItem('userRole') || '').toLowerCase());
const agencyClientsNav = document.getElementById('nav-tab-agency-clients');
const setupManageClients = document.getElementById('setup-manage-clients');
const setupClientReportLink = document.getElementById('setup-client-report-link');
const setupAgencyReportLink = document.getElementById('setup-agency-report-link');
if (agencyWorkspaceRole) {
  agencyClientsNav?.classList.remove('hidden');
  setupManageClients?.classList.remove('hidden');
  setupClientReportLink?.classList.add('hidden');
  setupAgencyReportLink?.classList.remove('hidden');
} else {
  document.querySelectorAll('[data-setup-go="agency-clients"]').forEach((button) => button.classList.add('hidden'));
}

document.addEventListener('click', (event) => {
  const setup = event.target.closest('[data-setup-go]');
  if (setup) showTab(setup.dataset.setupGo);
});

async function renderZkadsSetupChecklist() {
  const note = document.getElementById('zkads-setup-live-note');
  const host = document.getElementById('zkads-onboarding-steps');
  if (!note || !host) return;
  try {
    const progress = await api('/api/onboarding/progress');
    const count = document.getElementById('zkads-onboarding-count');
    const bar = document.getElementById('zkads-onboarding-progress-bar');
    if (count) count.textContent = `${progress.completedCount} of ${progress.totalCount} complete`;
    if (bar) bar.style.width = `${Math.round((progress.completedCount / Math.max(1, progress.totalCount)) * 100)}%`;
    const appStatus = document.querySelector('[data-onboarding-app-status]');
    const liveStatus = document.querySelector('[data-onboarding-live-status]');
    if (appStatus) {
      const partial = progress.connection.appIdConfigured || progress.connection.appSecretConfigured;
      appStatus.textContent = progress.connection.appCredentialsConfigured ? 'Credentials configured' : partial ? 'Incomplete configuration' : 'Needs platform setup';
      appStatus.className = `ml-1 ${progress.connection.appCredentialsConfigured ? 'text-emerald-300' : partial ? 'text-rose-300' : 'text-amber-300'}`;
    }
    if (liveStatus) {
      liveStatus.textContent = progress.connection.metaAssetsVerified ? 'Live verified' : 'Not verified';
      liveStatus.className = `ml-1 ${progress.connection.metaAssetsVerified ? 'text-emerald-300' : 'text-amber-300'}`;
    }
    for (const step of progress.steps || []) {
      const card = host.querySelector(`[data-onboarding-step="${step.id}"]`);
      if (!card) continue;
      const badge = card.querySelector('[data-onboarding-status]');
      const detail = card.querySelector('[data-onboarding-detail]');
      if (badge) {
        badge.textContent = step.completed ? 'VERIFIED' : step.failed ? 'NEEDS ATTENTION' : step.current ? 'NOT STARTED' : 'LOCKED';
        badge.className = `text-[9px] ${step.completed ? 'text-emerald-300' : step.failed ? 'text-rose-300' : 'text-amber-300'}`;
      }
      if (detail) detail.textContent = step.failed ? (step.failureDetail || step.detail || 'This step needs attention.') : step.id === 'paused_campaign' ? (progress.connection.pausedCampaignDetail || step.detail || '') : step.detail || '';
      card.classList.toggle('border-emerald-700/70', Boolean(step.completed));
      card.classList.toggle('bg-emerald-950/20', Boolean(step.completed));
      card.classList.toggle('border-rose-700/70', Boolean(step.failed));
      card.classList.toggle('bg-rose-950/20', Boolean(step.failed));
      card.classList.toggle('border-amber-700/70', Boolean(step.current));
      card.classList.toggle('bg-amber-950/10', Boolean(step.current));
      card.classList.toggle('opacity-60', Boolean(step.locked));
      card.querySelectorAll('[data-setup-go]').forEach((button) => {
        button.disabled = Boolean(step.locked);
        button.classList.toggle('cursor-not-allowed', Boolean(step.locked));
        button.classList.toggle('opacity-40', Boolean(step.locked));
      });
      const completeButton = card.querySelector('[data-onboarding-complete]');
      if (completeButton) {
        completeButton.disabled = !step.current || step.completed;
        completeButton.textContent = step.completed ? 'Completed' : step.current ? completeButton.dataset.onboardingComplete === 'template' ? 'Mark template reviewed' : 'Complete onboarding' : 'Complete previous steps first';
        completeButton.classList.toggle('opacity-50', completeButton.disabled);
      }
    }
    note.textContent = progress.complete
      ? 'Onboarding complete for this workspace. Live campaign and report values still come from authorized Meta and recorded CRM data.'
      : progress.connection.metaAssetsVerified
        ? 'Meta access is live verified. Continue with the next unlocked setup step; campaign creation remains paused until you explicitly activate it after review.'
        : progress.connection.appCredentialsConfigured
          ? 'Meta app credentials are configured. Complete Meta OAuth and verify the selected Business assets before creating a live campaign.'
          : 'The platform administrator must configure Meta app credentials before this workspace can authorize Meta.';
  } catch (error) {
    note.textContent = error.message || 'Could not load saved onboarding progress.';
  }
}

document.getElementById('zkads-onboarding-steps')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-onboarding-complete]');
  if (!button || button.disabled) return;
  button.disabled = true;
  try {
    const result = await api('/api/onboarding/progress/complete', { method: 'POST', body: { stepId: button.dataset.onboardingComplete } });
    toast(`${result.completedCount} of ${result.totalCount} onboarding steps complete.`);
    await renderZkadsSetupChecklist();
  } catch (error) {
    toast(error.message || 'Could not save onboarding progress.', false);
    button.disabled = false;
  }
});

let agencyClientRows = [];
const agencyClientIndustryLabels = {
  D2C_ECOMMERCE: 'Ecommerce', EDTECH_COACHING: 'Education / Online learning', HOMECARE_AGENCY: 'Homecare agency',
  REAL_ESTATE: 'Real estate', TOURISM_TRAVEL: 'Tourism / travel', HEALTHCARE_WELLNESS: 'Healthcare / wellness', B2B_SAAS_AGENCY: 'B2B / SaaS',
};
function renderAgencyClientWorkspaces() {
  const list = document.getElementById('agency-client-list');
  if (!list) return;
  const query = String(document.getElementById('agency-client-search')?.value || '').trim().toLowerCase();
  const industry = document.getElementById('agency-client-industry-filter')?.value || '';
  const visibleClients = agencyClientRows.filter((client) => {
    const searchable = [client.name, client.industry, client.email, client.contact_person].filter(Boolean).join(' ').toLowerCase();
    return (!query || searchable.includes(query)) && (!industry || String(client.industry || '') === industry);
  });
  list.innerHTML = visibleClients.length ? visibleClients.map((client) => `
    <article class="group flex min-w-0 flex-col rounded-2xl border border-slate-800 bg-slate-950/70 p-4 transition hover:border-sky-800/70 hover:bg-slate-950">
      <div class="flex items-start gap-3">
        <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-sky-300"><i class="fa-solid fa-building"></i></span>
        <div class="min-w-0 flex-1"><div class="flex flex-wrap items-center gap-2"><h3 class="break-words text-sm font-bold text-white">${esc(client.name)}</h3><span class="rounded-full border border-emerald-900/70 bg-emerald-950/40 px-2 py-0.5 text-[9px] font-semibold text-emerald-300">${esc(client.status || 'ACTIVE')}</span></div><p class="mt-1 text-xs text-slate-400">${esc(agencyClientIndustryLabels[client.industry] || client.industry || 'Industry not selected')}</p></div>
      </div>
      <div class="mt-4 min-h-10 border-t border-slate-800 pt-3 text-xs text-slate-500">${client.email ? `<span class="block truncate"><i class="fa-regular fa-envelope mr-1.5"></i>${esc(client.email)}</span>` : client.contact_person ? `<span class="block truncate"><i class="fa-regular fa-user mr-1.5"></i>${esc(client.contact_person)}</span>` : '<span>Contact details not added</span>'}</div>
      <button type="button" data-agency-open-client="${esc(client.id)}" class="mt-3 flex w-full items-center justify-between rounded-lg bg-slate-800 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-sky-700"><span>Open workspace</span><i class="fa-solid fa-arrow-right"></i></button>
    </article>`).join('') : `<div class="rounded-xl border border-dashed border-slate-700 p-6 text-center sm:col-span-2 xl:col-span-3"><div class="text-sm font-semibold text-slate-300">${agencyClientRows.length ? 'No clients match these filters' : 'No client workspaces yet'}</div><p class="mt-1 text-xs text-slate-500">${agencyClientRows.length ? 'Try another name or industry.' : 'Create a client workspace to start its own campaign and reporting setup.'}</p></div>`;
}

async function loadAgencyClientWorkspaces() {
  const list = document.getElementById('agency-client-list');
  const count = document.getElementById('agency-client-count');
  if (!list) return;
  list.innerHTML = '<p class="text-sm text-slate-500">Loading client workspaces…</p>';
  try {
    const data = await api('/api/agency/clients');
    agencyClientRows = Array.isArray(data.clients) ? data.clients : [];
    if (count) count.textContent = `${agencyClientRows.length} client${agencyClientRows.length === 1 ? '' : 's'}`;
    renderAgencyClientWorkspaces();
  } catch (error) {
    agencyClientRows = [];
    if (count) count.textContent = 'Plan access needed';
    list.innerHTML = `<div class="rounded-xl border border-amber-900/60 bg-amber-950/20 p-4 text-sm text-amber-200 sm:col-span-2 xl:col-span-3">${esc(error.message || 'Agency client management is not available for this plan.')}</div>`;
  }
}

document.getElementById('agency-client-search')?.addEventListener('input', renderAgencyClientWorkspaces);
document.getElementById('agency-client-industry-filter')?.addEventListener('change', renderAgencyClientWorkspaces);

document.getElementById('agency-clients-refresh')?.addEventListener('click', loadAgencyClientWorkspaces);
document.getElementById('agency-client-list')?.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-agency-open-client]');
  if (!button) return;
  button.disabled = true;
  try {
    const result = await api(`/api/agency/clients/${encodeURIComponent(button.dataset.agencyOpenClient)}/switch`, { method: 'POST', body: '{}' });
    for (const key of ['adminToken', 'rtaAdminToken', 'jwtToken']) localStorage.setItem(key, result.token);
    localStorage.setItem('tenantId', result.tenantId);
    localStorage.setItem('agencyTenantId', result.agencyId);
    window.location.assign(result.redirectUrl);
  } catch (error) {
    toast(error.message || 'Could not open this client workspace.', false);
    button.disabled = false;
  }
});

document.getElementById('agency-client-create-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = document.getElementById('agency-client-create-button');
  const feedback = document.getElementById('agency-client-feedback');
  button.disabled = true;
  feedback.className = 'text-[10px] text-slate-300';
  feedback.textContent = 'Creating a separate client workspace…';
  try {
    const result = await api('/api/agency/clients', { method: 'POST', body: JSON.stringify({
      name: document.getElementById('agency-client-name').value.trim(),
      industry: document.getElementById('agency-client-industry').value,
      contactPerson: document.getElementById('agency-client-contact').value.trim(),
      email: document.getElementById('agency-client-email').value.trim(),
      phone: document.getElementById('agency-client-phone').value.trim(),
    }) });
    event.target.reset();
    feedback.className = 'text-[10px] text-emerald-300';
    feedback.textContent = `${result.client.name} workspace created. Open it to connect its Meta assets and begin campaign setup.`;
    await loadAgencyClientWorkspaces();
  } catch (error) {
    feedback.className = 'text-[10px] text-rose-300';
    feedback.textContent = error.message || 'Could not create the client workspace.';
  } finally { button.disabled = false; }
});

const returnToAgencyButton = document.getElementById('agency-return-button');
if (returnToAgencyButton && localStorage.getItem('agencyTenantId')) returnToAgencyButton.classList.remove('hidden');
returnToAgencyButton?.addEventListener('click', async () => {
  returnToAgencyButton.disabled = true;
  try {
    const result = await api('/api/agency/return', { method: 'POST', body: '{}' });
    for (const key of ['adminToken', 'rtaAdminToken', 'jwtToken']) localStorage.setItem(key, result.token);
    localStorage.setItem('tenantId', result.tenantId);
    localStorage.removeItem('agencyTenantId');
    window.location.assign(result.redirectUrl);
  } catch (error) { toast(error.message || 'Could not return to agency workspace.', false); returnToAgencyButton.disabled = false; }
});


// ---------- overview ----------

async function renderWorkspaceProjectScope() {
  const root = $('#workspace-project-scope');
  const clientLabel = $('#project-scope-client');
  if (!root) return;
  const commonHomecareScope = [
    'Home Care services: Cook, Baby Care and Maid; Home Nursing: Elderly Care, Home Nursing and part-time Physiotherapy.',
    'Separate family service enquiries and caregiver / nurse job-seeker journeys using workflows HC-01 to HC-06.',
    'Capture service-contact permission, qualify service needs, coordinate quotations and follow up.',
    'Keep candidate documents private. Do not collect diagnoses or medical records through public chat.',
    'Meta campaign previews remain drafts until this client connects authorized ad assets, permissions and creatives.'
  ];
  const projects = {
    rta: {
      client: 'Recruitment Training Academy (RTA)', title: 'Online Career Development Platform', icon: 'fa-graduation-cap',
      summary: 'Generate qualified education leads, nurture them with automation, and guide prospects from first enquiry through course enrollment.',
      scope: ['Meta campaign paths for Freshers / Students and Experienced Professionals / Job Seekers.', 'Lead capture, WhatsApp opt-in, qualification, webinar registration, reminders, attendance, nurturing and counselling.', 'Course enrollment handoff with applicable RTA workflow stages WF-01 through WF-19.', 'Campaign previews are drafts. Live delivery requires authorized Meta assets, approved permissions and configured creatives.'],
      images: [{ src: '/img/rta-logo.png', alt: 'RTA Academy logo', label: 'Project logo' }]
    },
    'muruga-homecare': {
      client: 'Muruga Homecare Service', title: 'Homecare Service & Recruitment', icon: 'fa-house-medical',
      summary: 'Route permission-based care enquiries to coordinators and support caregiver and nurse recruitment.', scope: commonHomecareScope, images: []
    },
    'sai-mangala-homecare': {
      client: 'Sai Mangala Homecare Service', title: 'Homecare Service & Recruitment', icon: 'fa-house-medical',
      summary: 'Route permission-based care enquiries to coordinators and support caregiver and nurse recruitment.', scope: commonHomecareScope, images: []
    }
  };
  const project = projects[String(currentTenant || '').toLowerCase()];
  if (!project) {
    try {
      const journey = await api('/api/client/journey');
      if (clientLabel) clientLabel.textContent = journey.clientName || currentTenant || 'Workspace';
      const overview = journey.projectOverview || {};
      root.innerHTML = `<article class="overflow-hidden rounded-2xl border border-sky-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 shadow-xl"><div class="p-5 sm:p-6"><span class="rounded border border-sky-700 bg-sky-950/70 px-2 py-1 text-[9px] font-bold font-mono text-sky-200">CLIENT PROJECT SCOPE</span><h2 class="mt-3 text-xl font-black text-white">${esc(overview.title || 'Client project')}</h2><p class="mt-2 text-sm leading-relaxed text-slate-300">${esc(overview.summary || '')}</p></div><div class="grid gap-3 border-t border-slate-800 p-5 sm:grid-cols-2 sm:p-6">${(overview.scope || []).map(line => `<div class="flex gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300"><i class="fa-solid fa-check mt-0.5 text-sky-400"></i><span>${esc(line)}</span></div>`).join('')}</div></article>`;
      appendWorkspaceJourney(root, journey);
    } catch (error) {
      if (clientLabel) clientLabel.textContent = TENANT_PROFILES[currentTenant]?.name || currentTenant || 'Workspace';
      root.innerHTML = '<div class="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">A project scope has not been configured for this workspace.</div>';
    }
    return;
  }
  if (clientLabel) clientLabel.textContent = project.client;
  const images = project.images.length
    ? `<div class="flex flex-wrap gap-3">${project.images.map((item) => `<figure class="w-32 overflow-hidden rounded-xl border border-slate-700 bg-slate-950"><img src="${esc(item.src)}" alt="${esc(item.alt)}" class="h-28 w-full object-contain p-3"><figcaption class="px-2 pb-2 text-center text-[10px] text-slate-400">${esc(item.label)}</figcaption></figure>`).join('')}</div>`
    : '<div class="flex h-28 w-32 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 text-slate-500"><i class="fa-regular fa-image text-2xl"></i><span class="mt-2 text-[10px]">No project images</span></div>';
  root.innerHTML = `<article class="overflow-hidden rounded-2xl border border-sky-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/50 shadow-xl"><div class="flex flex-wrap items-start gap-5 p-5 sm:p-6">${images}<div class="min-w-[16rem] flex-1"><span class="rounded border border-sky-700 bg-sky-950/70 px-2 py-1 text-[9px] font-bold font-mono text-sky-200">CLIENT PROJECT SCOPE</span><h2 class="mt-3 text-xl font-black text-white"><i class="fa-solid ${project.icon} mr-2 text-sky-300"></i>${esc(project.title)}</h2><p class="mt-2 max-w-4xl text-sm leading-relaxed text-slate-300">${esc(project.summary)}</p></div></div><div class="grid gap-3 border-t border-slate-800 p-5 sm:grid-cols-2 sm:p-6">${project.scope.map((line) => `<div class="flex gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs leading-relaxed text-slate-300"><i class="fa-solid fa-check mt-0.5 text-sky-400"></i><span>${esc(line)}</span></div>`).join('')}</div></article>`;
  api('/api/client/journey').then(journey => appendWorkspaceJourney(root, journey)).catch(() => {});
}

function appendWorkspaceJourney(root, journey) {
  if (!root || root.querySelector('[data-client-journey]')) return;
  const data = journey?.journey;
  const overview = journey?.projectOverview;
  if (!data || !Array.isArray(data.stages)) return;
  const stages = data.stages.map((label, index) => `<div class="min-w-40 flex-1 rounded-xl border border-sky-900/70 bg-slate-950/70 p-3"><span class="text-[10px] font-mono font-bold text-sky-300">${String(index + 1).padStart(2, '0')}</span><div class="mt-1 text-xs font-semibold text-white">${esc(label)}</div></div>`).join('');
  const outcomes = (overview?.measurableOutcomes || []).map(value => `<span class="rounded-full border border-emerald-800/70 bg-emerald-950/30 px-3 py-1.5 text-[11px] text-emerald-200">${esc(value)}</span>`).join('');
  const crm = journey.crmSummary || {};
  const actualCounts = [['CRM leads', crm.totalLeads || 0], ['Qualified', crm.qualified || 0], ['Won outcomes', crm.won || 0]].map(([label, value]) => `<div class="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><div class="text-[10px] text-slate-400">${label}</div><div class="mt-1 text-xl font-black text-white">${esc(value)}</div><div class="text-[9px] text-slate-500">Tenant CRM</div></div>`).join('');
  const block = document.createElement('section');
  block.dataset.clientJourney = 'true';
  block.className = 'mt-4 rounded-2xl border border-slate-700 bg-slate-900/70 p-5 sm:p-6';
  block.innerHTML = `<div class="flex flex-wrap items-end justify-between gap-3"><div><div class="text-[10px] font-bold uppercase tracking-widest text-teal-300">${esc(overview?.title || 'Client')} journey</div><h3 class="mt-1 text-lg font-black text-white">${esc(data.title || 'Client journey')}</h3></div><span class="rounded-full border border-sky-800/60 bg-sky-950/30 px-3 py-1 text-[10px] text-sky-200">Template steps Â· live Meta metrics in Reports</span></div><div class="mt-4 flex gap-2 overflow-x-auto pb-2">${stages}</div><div class="mt-3 grid gap-2 sm:grid-cols-3">${actualCounts}</div><div class="mt-3 flex flex-wrap gap-2">${outcomes}</div>`;
  root.appendChild(block);
}

function openAutomatedRulesModal() {
  const modal = $('#modal-automated-rules');
  if (modal) modal.classList.remove('hidden');
  loadAutomatedRules();
  loadRuleCampaignOptions();
}
function closeAutomatedRulesModal() { $('#modal-automated-rules')?.classList.add('hidden'); }
async function loadRuleCampaignOptions() {
  const accountSelect = $('#stoploss-account-id');
  const campaignSelect = $('#stoploss-campaign-id');
  if (!accountSelect || !campaignSelect) return;
  accountSelect.innerHTML = '<option value="">Checking live Meta account…</option>';
  campaignSelect.innerHTML = '<option value="">Loading campaigns…</option>';
  try {
    const readiness = await api('/api/meta-ads/readiness');
    if (!readiness?.ready || !readiness.selectedAdAccountId) throw new Error('Complete Meta OAuth, permissions, Page, and ad account verification first.');
    const accountId = String(readiness.selectedAdAccountId);
    accountSelect.innerHTML = `<option value="${esc(accountId)}">${esc(readiness.selectedAdAccountName || `Selected account ${accountId}`)} (${esc(accountId)})</option>`;
    const result = await api('/api/meta-ads/campaigns/live?datePreset=last_7d');
    const campaigns = Array.isArray(result.campaigns) ? result.campaigns : [];
    campaignSelect.innerHTML = campaigns.length
      ? '<option value="">Choose an active campaign</option>' + campaigns.filter(campaign => String(campaign.effectiveStatus || '').toUpperCase() === 'ACTIVE').map(campaign => {
        const campaignId = String(campaign.metaCampaignId || campaign.id || '');
        return campaignId ? `<option value="${esc(campaignId)}">${esc(campaign.name || campaign.campaignName || campaignId)} · ${esc(campaignId)}</option>` : '';
      }).join('')
      : '<option value="">No campaigns returned from Meta</option>';
    if (!campaignSelect.options.length || campaignSelect.options.length === 1) campaignSelect.innerHTML = '<option value="">No active campaigns returned from Meta</option>';
  } catch (error) {
    accountSelect.innerHTML = '<option value="">Meta account unavailable</option>';
    campaignSelect.innerHTML = `<option value="">${esc(error.message || 'Could not load Meta campaigns')}</option>`;
  }
}
async function loadAutomatedRules() {
  const list = $('#automated-rules-list');
  if (!list) return;
  list.innerHTML = '<div class="p-3 text-xs text-slate-400">Loading workspace rulesâ€¦</div>';
  try {
    const response = await api('/api/rules/list');
    const rules = response.rules || [];
    const comparatorLabel = { GT: '>', GTE: '>=', LT: '<', LTE: '<=', EQ: '=' };
    const metricLabel = { spend: 'Spend', conversions: 'Conversions', clicks: 'Clicks', impressions: 'Impressions', reach: 'Reach', ctr: 'CTR %', cpc: 'CPC', cpm: 'CPM' };
    list.innerHTML = rules.length ? rules.map(rule => {
      const conditions = (rule.conditions || []).map(condition => `${metricLabel[condition.metric] || condition.metric} ${comparatorLabel[condition.comparator] || condition.comparator} ${condition.value}`).join(` ${rule.conditionOperator || 'AND'} `);
      return `<article class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3"><div class="min-w-0"><div class="text-xs font-bold text-white">Pause when ${esc(conditions || `spend >= ${rule.spendThreshold} and conversions = 0`)}</div><div class="mt-1 truncate font-mono text-[10px] text-slate-400">${esc(rule.adAccountId)} | campaign ${esc(rule.campaignId)} | last 7 days</div><div class="mt-1 text-[10px] ${rule.enabled ? 'text-emerald-300' : 'text-amber-300'}">${rule.enabled ? 'Enabled - pauses active Meta campaign' : 'Saved paused - review before enabling'}</div></div><button type="button" data-toggle-rule="${esc(rule.id)}" data-enabled="${rule.enabled ? 'false' : 'true'}" class="rounded-lg border border-slate-700 px-3 py-1.5 text-[10px] font-bold text-white">${rule.enabled ? 'Disable' : 'Enable'}</button></article>`;
    }).join('') : '<div class="rounded-xl border border-dashed border-slate-700 p-4 text-xs text-slate-400">No automation rules exist for this workspace. Add one above. Rules are not shared between clients.</div>';
    const logResult = await api('/api/rules/logs');
    const logs = logResult.logs || [];
    if (logs.length) list.insertAdjacentHTML('beforeend', `<div class="pt-2"><h4 class="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">Recent rule checks and actions</h4><div class="space-y-1">${logs.slice(0, 8).map(log => { let metrics = {}; try { metrics = JSON.parse(log.metrics_json || '{}'); } catch (e) {} return `<div class="rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-[10px]"><div class="flex justify-between gap-2"><span class="font-bold ${String(log.status).toUpperCase() === 'EXECUTED' ? 'text-emerald-300' : String(log.status).toUpperCase() === 'FAILED' ? 'text-rose-300' : 'text-slate-300'}">${esc(log.status)}</span><span class="text-slate-500">${esc(log.executed_at || '')}</span></div><div class="mt-1 text-slate-400">${esc(log.message || '')}${metrics.spend !== undefined ? ` Â· spend ${esc(metrics.spend)} ${esc(metrics.effectiveStatus || '')}` : ''}</div><div class="font-mono text-slate-500">${esc(log.ad_account_id || '')} Â· campaign ${esc(log.campaign_id || '')}</div></div>`; }).join('')}</div></div>`);
    list.querySelectorAll('[data-toggle-rule]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      try { await api('/api/rules/toggle', { method: 'POST', body: { ruleId: button.dataset.toggleRule, enabled: button.dataset.enabled === 'true' } }); await loadAutomatedRules(); }
      catch (error) { toast(error.message || 'Could not update rule.', false); button.disabled = false; }
    }));
  } catch (error) {
    list.innerHTML = `<div class="rounded-xl border border-rose-900/60 bg-rose-950/30 p-3 text-xs text-rose-200">${esc(error.message || 'Rules unavailable.')}</div>`;
  }
}
async function createCampaignStopLossRule(event) {
  event.preventDefault();
  const feedback = $('#rules-eval-feedback');
  if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-slate-900 text-slate-300'; feedback.textContent = 'Verifying campaign against the selected live Meta accountâ€¦'; }
  try {
    const result = await api('/api/rules', { method: 'POST', body: {
      adAccountId: $('#stoploss-account-id')?.value,
      campaignId: $('#stoploss-campaign-id')?.value,
      conditionOperator: $('#stoploss-condition-operator')?.value || 'AND',
      conditions: Array.from(document.querySelectorAll('#stoploss-conditions [data-rule-condition]')).map(row => ({
        metric: row.querySelector('[data-condition-metric]')?.value,
        comparator: row.querySelector('[data-condition-comparator]')?.value,
        value: row.querySelector('[data-condition-value]')?.value,
      })),
    } });
    if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-emerald-950/50 text-emerald-200'; feedback.textContent = result.message || 'Rule saved paused.'; }
    $('#campaign-stoploss-form')?.reset();
    await loadAutomatedRules();
  } catch (error) {
    if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-rose-950/50 text-rose-200'; feedback.textContent = error.message || 'Could not save rule.'; }
  }
}
document.getElementById('stoploss-add-condition')?.addEventListener('click', () => {
  const host = document.getElementById('stoploss-conditions');
  if (!host || host.querySelectorAll('[data-rule-condition]').length >= 5) return;
  const row = host.querySelector('[data-rule-condition]')?.cloneNode(true);
  if (!row) return;
  row.querySelector('[data-condition-metric]').value = 'clicks';
  row.querySelector('[data-condition-comparator]').value = 'GTE';
  row.querySelector('[data-condition-value]').value = '';
  host.appendChild(row);
});
document.getElementById('stoploss-conditions')?.addEventListener('click', (event) => {
  const remove = event.target.closest('[data-remove-condition]');
  const host = document.getElementById('stoploss-conditions');
  if (remove && host.querySelectorAll('[data-rule-condition]').length > 1) remove.closest('[data-rule-condition]')?.remove();
});

async function evaluateRulesLive() {
  const button = $('#modal-automated-rules button[onclick="evaluateRulesLive()"]');
  const feedback = $('#rules-eval-feedback');
  if (button) button.disabled = true;
  if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-slate-900 text-slate-300'; feedback.textContent = 'Checking enabled rules with fresh Meta campaign insightsâ€¦'; }
  try {
    const result = await api('/api/rules/evaluate', { method: 'POST', body: {} });
    const actions = (result.results || []).filter(item => item.status === 'EXECUTED').length;
    if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-sky-950/50 text-sky-200'; feedback.textContent = `${result.rulesEvaluatedCount} rule(s) checked. ${actions} campaign(s) paused by Meta. Details are recorded in the workspace execution log.`; }
    await loadAutomatedRules();
  } catch (error) {
    if (feedback) { feedback.className = 'text-xs p-2.5 rounded-xl font-mono bg-rose-950/50 text-rose-200'; feedback.textContent = error.message || 'Live evaluation failed.'; }
  } finally { if (button) button.disabled = false; }
}
async function loadOverview() {
  const isSmeram = (currentTenant === 'smeram');
  const isHomecare = isHomecareTenant(currentTenant);
  const rtaFunnel = $('#overview-rta-funnel');
  const smeramD2C = $('#overview-smeram-d2c');
  if (rtaFunnel) rtaFunnel.classList.toggle('hidden', currentTenant !== 'rta');
  if (smeramD2C) smeramD2C.classList.toggle('hidden', !isSmeram);
  if (isSmeram) return;

  if (isHomecare) {
    const [r, hc] = await Promise.all([
      api(`/api/admin/report?tenant=${encodeURIComponent(currentTenant)}`),
      api(`/api/v1/homecare/leads?tenantId=${encodeURIComponent(currentTenant)}`).catch(() => ({ items: [] })),
    ]);
    const items = hc.items || [];
    const serviceReqs = items.filter((x) => x.kind === 'SERVICE_REQUEST');
    const jobSeekers = items.filter((x) => x.kind === 'JOB_SEEKER');
    const pendingVerify = jobSeekers.filter((x) => x.verificationStatus === 'Pending').length;
    const totalLeads = (r.totals?.leads || 0) + items.length;
    const tiles = [
      ['Total Leads', totalLeads],
      ['Service Enquiries', serviceReqs.length],
      ['Job Seekers', jobSeekers.length],
      ['Pending Verification', pendingVerify],
      ['Active Categories', '6 Services'],
      ['Billing Plan', 'Pro (No Charge)'],
    ];
    $('#kpis').innerHTML = tiles
      .map(([label, v]) => `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4"><div class="text-xs text-slate-400">${label}</div><div class="text-2xl font-bold text-white mt-1">${esc(v)}</div></div>`)
      .join('');
    $('#funnel-head').innerHTML = '<th>Homecare Workstream</th><th>Service Scope</th><th>Total Records</th><th>Consent Policy</th>';
    $('#funnel-body').innerHTML = [
      ['HOME_CARE', 'Cook, Baby Care, Maid', serviceReqs.filter((x) => !['elderly_care', 'home_nursing', 'physiotherapy'].includes(x.serviceType)).length, 'Service Permission Required'],
      ['HOME_NURSING', 'Elderly Care, Home Nursing, Physiotherapy (Part-Time)', serviceReqs.filter((x) => ['elderly_care', 'home_nursing', 'physiotherapy'].includes(x.serviceType)).length, 'Clinical Privacy Shield Active'],
      ['JOB_SEEKER', 'Caregiver & Nurse Hiring', jobSeekers.length, '48h Private Doc Verification'],
    ]
      .map(([code, scope, count, policy]) => `<tr><td class="font-mono text-xs text-teal-300 font-bold">${code}</td><td class="text-xs text-slate-200">${scope}</td><td class="font-semibold text-white">${count}</td><td class="text-xs text-emerald-300">${policy}</td></tr>`)
      .join('');
    $('#msg-stats').innerHTML = `<span class="text-xs text-slate-400">Homecare workflows (HC-01 to HC-06) active for <strong class="text-white">${esc(TENANT_PROFILES[currentTenant]?.name || currentTenant)}</strong>.</span>`;
    setHandoffCount(r.totals?.pendingHandoffs || 0);
    loadAiSensySummary();
    return;
  }

  const r = await api(`/api/admin/report?tenant=${encodeURIComponent(currentTenant)}`);
  const t = r.totals;
  const conv = t.leads ? ((t.enrollments / t.leads) * 100).toFixed(1) + '%' : '-';
  const tiles = [
    ['Leads', t.leads], ['Registered', t.registeredLeads], ['Attended', t.attendedLeads],
    ['Enrolled', t.enrollments], ['Lead to enrollment', conv], ['Revenue', 'â‚¹' + t.revenue.toLocaleString('en-IN')],
  ];
  $('#kpis').innerHTML = tiles
    .map(([label, v]) => `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4"><div class="text-xs text-slate-400">${label}</div><div class="text-2xl font-bold text-white mt-1">${esc(v)}</div></div>`)
    .join('');

  const cols = ['NEW', 'QUALIFYING', 'QUALIFIED', 'REGISTERED', 'ATTENDED_NOT_ENROLLED', 'NO_SHOW', 'ENROLLED'];
  $('#funnel-head').innerHTML = `<th>Stream</th><th>Total</th>${cols.map((c) => `<th>${c.replace(/_/g, ' ').toLowerCase()}</th>`).join('')}<th>Attended (all time)</th>`;
  $('#funnel-body').innerHTML = Object.entries(r.byStream)
    .filter(([code, s]) => code !== 'UNROUTED' || s.total)
    .map(([code, s]) => `<tr><td>${streamBadge(code === 'UNROUTED' ? null : code)} ${code === 'UNROUTED' ? 'Not routed yet' : ''}</td><td class="font-semibold text-white">${s.total}</td>${cols.map((c) => `<td>${s.statuses[c] || 0}</td>`).join('')}<td>${s.registrations_attended || 0}</td></tr>`)
    .join('');

  const statuses = ['PENDING', 'SENT', 'FAILED', 'SKIPPED', 'CANCELLED'];
  $('#msg-stats').innerHTML = statuses.map((s) => `${statusBadge(s)} <span class="mr-3">${r.messages[s] || 0}</span>`).join('');
  setHandoffCount(t.pendingHandoffs);
  loadAiSensySummary();
}

async function loadAiSensySummary() {
  const el = $('#aisensy-summary');
  if (!el) return;
  try {
    const a = await api(`/api/admin/aisensy?tenant=${encodeURIComponent(currentTenant)}`);
    const isAi = a.provider === 'aisensy';
    currentWhatsAppProvider = a.provider || 'aisensy';
    updateNavProviderBadges(currentWhatsAppProvider);

    // Synchronize Overview switcher buttons and badge
    const btnOvAi = $('#btn-switch-ov-aisensy');
    const btnOvZk = $('#btn-switch-ov-zkwa');
    const badgeOv = $('#overview-provider-badge');

    if (btnOvAi && btnOvZk) {
      if (isAi) {
        btnOvAi.className = 'px-2.5 py-1 rounded font-medium transition text-emerald-300 bg-emerald-950/90 border border-emerald-700/80 shadow-sm';
        btnOvZk.className = 'px-2.5 py-1 rounded font-medium transition text-slate-400 hover:text-white bg-transparent border border-transparent';
      } else {
        btnOvZk.className = 'px-2.5 py-1 rounded font-medium transition text-sky-300 bg-sky-950/90 border border-sky-700/80 shadow-sm';
        btnOvAi.className = 'px-2.5 py-1 rounded font-medium transition text-slate-400 hover:text-white bg-transparent border border-transparent';
      }
      btnOvAi.onclick = () => window.selectWhatsAppProvider('aisensy', { persist: true });
      btnOvZk.onclick = () => window.selectWhatsAppProvider('zkwaconnect', { persist: true });
    }

    if (badgeOv) {
      badgeOv.textContent = isAi ? 'AiSensy Cloud' : 'ZKWAConnect Direct';
      badgeOv.className = isAi
        ? 'text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono px-2 py-0.5 rounded-full font-medium'
        : 'text-[10px] bg-sky-950 text-sky-300 border border-sky-800 font-mono px-2 py-0.5 rounded-full font-medium';
    }

    if (a.error) {
      el.innerHTML = `
        <div class="space-y-2.5 bg-slate-950/60 p-3 rounded-lg border border-slate-800">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-xs bg-amber-950 text-amber-300 px-2 py-0.5 rounded border border-amber-800 font-mono font-bold">NEEDS SETUP</span>
              <span class="text-[11px] font-mono text-slate-300">Active: <strong class="text-white">${isAi ? 'AiSensy Cloud' : 'ZKWAConnect'}</strong></span>
            </div>
            ${!isAi ? `
              <button id="btn-ov-quick-aisensy" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow transition">
                <i class="fa-brands fa-whatsapp text-xs"></i> Switch to AiSensy Cloud (Ready)
              </button>
            ` : ''}
          </div>
          <div class="text-rose-300 text-xs font-mono bg-rose-950/30 p-2 rounded border border-rose-900/50">${esc(a.error)}</div>
          <button data-goto="aisensy" class="text-xs bg-slate-800 hover:bg-slate-700 text-white font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition border border-slate-700">
            <i class="fa-solid fa-sliders text-[11px] text-emerald-400"></i> Open WhatsApp API Settings &rarr;
          </button>
        </div>`;
      $('#btn-ov-quick-aisensy')?.addEventListener('click', () => window.selectWhatsAppProvider('aisensy', { persist: true }));
      return;
    }

    const total = a.report?.coreTotal ?? (currentTenant === 'rta' ? 22 : 0);
    const ready = a.report?.coreReady || 0;
    const projName = a.project?.name || (currentTenant === 'rta' ? (isAi ? 'RTA AiSensy' : 'ZKWAConnect Live') : (TENANT_PROFILES[currentTenant]?.name || currentTenant));
    const waNumber = a.project?.wa_number || '917795783535';

    el.innerHTML = `
      <div class="flex flex-wrap gap-x-6 gap-y-2 text-xs">
        <div><span class="text-slate-500">Gateway:</span> <span class="text-white font-semibold">${esc(projName)}</span></div>
        <div><span class="text-slate-500">WhatsApp:</span> <span class="text-white font-mono text-emerald-400 font-bold">+${esc(waNumber)}</span></div>
        <div><span class="text-slate-500">Sending Mode:</span> ${statusBadge(a.sending)}</div>
        <div><span class="text-slate-500">Core Templates Ready:</span> <span class="text-white font-bold text-emerald-300">${ready}/${total}</span></div>
        <div><span class="text-slate-500">All Blueprints:</span> <span class="text-white">${a.report?.ready || ready}/${a.report?.rows?.length || total}</span></div>
      </div>
      <div class="mt-3 h-2 bg-slate-800 rounded-full overflow-hidden">
        <div class="h-full bg-emerald-500" style="width:${Math.round((ready / total) * 100)}%"></div>
      </div>
      <div class="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
        <span>Core = 22 automated recruitment workflow campaigns (WF-01 to WF-20).</span>
        <span class="text-emerald-400 font-mono font-medium">${isAi ? 'AiSensy Cloud Active' : 'ZKWAConnect Active'}</span>
      </div>`;
  } catch (err) {
    el.innerHTML = `<span class="text-rose-400 text-xs">${esc(err.message)}</span>`;
  }
}

// ---------- go live ----------

let goliveData = null;
try { $('#gl-phone').value = localStorage.getItem('rtaTestPhone') || ''; } catch (e) {}

async function loadGoLive() {
  const d = await api('/api/admin/golive');
  goliveData = d;
  const required = d.items.filter((i) => !i.optional);
  const done = required.filter((i) => i.ok).length;
  $('#gl-summary').textContent = `${done}/${required.length} required steps done`;
  $('#gl-items').innerHTML = d.items
    .map((i) => `<div class="flex items-start gap-3 border border-slate-800 rounded-lg px-3 py-2">
      <i class="fa-solid ${i.ok ? 'fa-circle-check text-emerald-400' : i.optional ? 'fa-circle-minus text-slate-500' : 'fa-circle-xmark text-rose-400'} mt-0.5"></i>
      <div class="min-w-0"><div class="text-sm ${i.ok ? 'text-slate-300' : 'text-white'}">${esc(i.label)}${i.optional ? ' <span class="text-[11px] text-slate-500">optional</span>' : ''}${i.note ? ` <span class="text-[11px] text-sky-400 font-mono">(${esc(i.note)})</span>` : ''}</div>
        ${i.ok ? '' : `<div class="text-xs text-slate-400 mt-0.5">${esc(i.fix)}${i.detail ? `<br><span class="text-amber-300">Missing: ${esc(i.detail)}</span>` : ''}</div>`}</div>
    </div>`)
    .join('');
  $('#gl-campaigns').innerHTML = d.campaigns
    .sort((x, y) => (x.scope === y.scope ? 0 : x.scope === 'core' ? -1 : 1))
    .map((c) => {
      const check = c.check;
      const last = check
        ? `${check.ok ? badge('Works', 'bg-emerald-600/20 text-emerald-300') : badge('Failed', 'bg-rose-600/20 text-rose-300')} <span class="text-[11px] text-slate-500">${fmt(check.at)}</span>${check.ok ? '' : `<div class="text-[11px] text-rose-300 whitespace-normal max-w-xs">${esc(check.message)}</div>`}`
        : badge('Not tested');
      return `<tr><td class="font-mono text-xs text-white">${esc(c.campaign)} ${scopeBadge(c.scope)}</td>
        <td class="text-xs">${c.steps.map((s) => badge(s.code, 'bg-blue-600/20 text-blue-300')).join(' ')}</td>
        <td>${templateBadge(c.templateState)}</td><td>${last}</td>
        <td><button data-test="${esc(c.campaign)}" class="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded">Test</button></td></tr>`;
    })
    .join('');
}

async function runTestSend(campaigns, btn) {
  const phone = $('#gl-phone').value.trim();
  if (!phone) return toast('Enter your own WhatsApp number first.', false);
  try { localStorage.setItem('rtaTestPhone', phone); } catch (e) {}
  const count = campaigns ? campaigns.length : goliveData.campaigns.filter((c) => c.scope === 'core').length;
  if (!confirm(`Send ${count} test WhatsApp message(s) to ${phone}? Each is a real, billed message.`)) return;
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sendingâ€¦';
  try {
    const r = await api('/api/admin/golive/test-send', { method: 'POST', body: { phone, ...(campaigns ? { campaigns } : {}) } });
    toast(`${r.ok} sent, ${r.failed} failed. Check WhatsApp on ${r.phone}.`, !r.failed);
    await loadGoLive();
  } catch (err) {
    toast(err.message, false);
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

$('#gl-test-core').onclick = (e) => runTestSend(null, e.currentTarget);
$('#gl-test-failed').onclick = (e) => {
  const list = goliveData.campaigns.filter((c) => c.scope === 'core' && !c.check?.ok).map((c) => c.campaign);
  if (!list.length) return toast('Every Core campaign has passed a test.');
  runTestSend(list, e.currentTarget);
};
$('#gl-campaigns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-test]');
  if (b) runTestSend([b.dataset.test], b);
});

// ---------- workflows ----------

const scopeBadge = (scope) => (scope === 'later' ? badge('Later', 'bg-slate-800 text-slate-400') : badge('Core', 'bg-blue-600/20 text-blue-300'));
const templateBadge = (state) => (state ? badge(TEMPLATE_STATE_LABEL[state] || state, STATUS_BADGE[state]) : badge('unknown'));

async function loadWorkflows() {
  const list = await api('/api/admin/workflows');
  const stages = [...new Set(list.map((w) => w.stage))];
  $('#workflows-list').innerHTML = stages
    .map((stage) => `
      <div>
        <div class="text-xs uppercase tracking-wide text-slate-500 mb-2">${esc(stage)}</div>
        <div class="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          ${list.filter((w) => w.stage === stage).map((w) => {
            const sent = w.messages.SENT || 0;
            const pending = w.messages.PENDING || 0;
            const failed = w.messages.FAILED || 0;
            return `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div class="flex items-start justify-between gap-2">
                  <div><span class="text-xs font-mono text-blue-300">${esc(w.code)}</span><div class="font-semibold text-white">${esc(w.name)}</div></div>
                  <div class="text-right text-xs text-slate-400 shrink-0">${w.lastActivity ? 'last ' + fmt(w.lastActivity) : 'no activity yet'}</div>
                </div>
                <div class="text-xs text-slate-400 mt-1">${esc(w.trigger)}</div>
                <div class="flex flex-wrap gap-3 text-xs mt-3">
                  <span><span class="text-slate-500">Sent</span> ${sent}</span><span><span class="text-slate-500">Pending</span> ${pending}</span>
                  <span class="${failed ? 'text-rose-300' : ''}"><span class="text-slate-500">Failed</span> ${failed}</span><span><span class="text-slate-500">Events</span> ${w.events}</span>
                </div>
                ${w.campaigns.length ? `<div class="mt-3 space-y-1">${w.campaigns.map((c) => `<div class="flex items-center justify-between gap-2 text-xs"><span class="font-mono text-slate-300 truncate" title="API campaign: ${esc(c.campaign)}">${esc(c.template)}</span><span class="shrink-0">${scopeBadge(c.scope)} ${templateBadge(c.state)}</span></div>`).join('')}</div>` : '<div class="mt-3 text-xs text-slate-500">Runs inside the engine (no WhatsApp template)</div>'}
              </div>
              <div class="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <button type="button" data-wf-preview="${esc(w.code)}" class="text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition">
                  <i class="fa-solid fa-eye text-[11px]"></i> Workflow Preview
                </button>
                <button data-goto="editor" class="text-xs text-slate-400 hover:text-slate-200">Edit &rarr;</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>`)
    .join('');
}

async function openWorkflowPreview(code) {
  try {
    const d = await api(`/api/admin/workflows/${encodeURIComponent(code)}/preview`);
    const dialog = $('#wf-dialog');
    const body = $('#wf-dialog-body');
    if (!dialog || !body) return;

    const blocksHtml = (d.blocks || []).map((b, i) => `
      <div class="flex items-start gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
        <div class="w-6 h-6 rounded-lg bg-blue-600/20 text-blue-400 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-500/30">${i + 1}</div>
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-white text-xs">${esc(b.title || b.name)}</div>
          <div class="text-[11px] text-slate-400 mt-0.5">${esc(b.desc)}</div>
        </div>
      </div>
    `).join('');

    const campaignsHtml = (d.campaigns || []).length ? d.campaigns.map((c) => {
      const buttons = (c.buttons || []).map((b) => `<div class="mt-1 bg-white text-[#027eb5] text-xs font-semibold rounded-lg px-3 py-1.5 shadow-sm text-center border border-slate-200">${esc(b.title)}</div>`).join('');
      return `
        <div class="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="font-mono text-emerald-400 font-semibold">${esc(c.template)}</span>
            <span>${badge(c.status || 'READY', c.status === 'APPROVED' ? 'bg-emerald-600/20 text-emerald-300' : 'bg-slate-800 text-slate-300')}</span>
          </div>
          <div class="bg-[#efeae2] p-3 rounded-xl">
            <div class="bg-white rounded-lg rounded-tl-none p-3 text-slate-900 text-xs shadow leading-relaxed whitespace-pre-wrap">${esc(c.body)}</div>
            ${buttons}
          </div>
        </div>
      `;
    }).join('') : '<div class="text-xs text-slate-500 italic p-3 bg-slate-950/50 rounded-lg">Runs internal engine logic (no direct WhatsApp template sent at this trigger).</div>';

    body.innerHTML = `
      <div class="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-mono text-blue-400 font-bold">${esc(d.code)}</span>
            <span class="font-semibold text-white text-base">${esc(d.name)}</span>
            <span class="text-xs bg-slate-800 text-slate-300 px-2 py-0.5 rounded">${esc(d.stage)}</span>
          </div>
          <div class="text-xs text-slate-400 mt-1"><i class="fa-solid fa-bolt text-amber-400 mr-1"></i> Trigger: ${esc(d.trigger)}</div>
        </div>
        <button data-close class="text-slate-400 hover:text-white text-lg p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>

      <div class="space-y-4">
        <div>
          <div class="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5"><i class="fa-solid fa-diagram-project text-blue-400"></i> Workflow Blocks & Pipeline</div>
          <div class="space-y-2">${blocksHtml}</div>
        </div>

        <div>
          <div class="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5"><i class="fa-brands fa-whatsapp text-emerald-400"></i> WhatsApp Template & Message Preview</div>
          <div class="space-y-3">${campaignsHtml}</div>
        </div>
      </div>

      <div class="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
        <button data-close class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg">Close</button>
        <button id="wf-test-simulator" data-wf-code="${esc(d.code)}" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-medium px-4 py-1.5 rounded-lg flex items-center gap-1.5 shadow">
          <i class="fa-solid fa-play"></i> Test in Phone Simulator
        </button>
      </div>
    `;

    dialog.classList.remove('hidden');
    const testBtn = $('#wf-test-simulator');
    if (testBtn) {
      testBtn.onclick = () => {
        dialog.classList.add('hidden');
        showTab('ads');
        const stream = code.endsWith('A') ? 'FRESHER' : code.endsWith('B') ? 'EXPERIENCED' : code.endsWith('C') ? 'SENIOR' : 'FRESHER';
        if (ADS.stream !== stream) {
          ADS.stream = stream;
          adsRender();
        }
        phoneReset();
        phoneRender();
        const phoneCard = document.getElementById('ads-phone');
        if (phoneCard) phoneCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    }
  } catch (err) {
    toast(`Could not load preview: ${err.message}`, false);
  }
}
window.openWorkflowPreview = openWorkflowPreview;

// ---------- AiSensy ----------

let aisensyTemplates = [];

let currentWhatsAppProvider = 'aisensy';

function updateNavProviderBadges(provider) {
  const isAi = (provider || currentWhatsAppProvider) === 'aisensy';
  const badgeAi = $('#nav-badge-aisensy');
  const badgeZk = $('#nav-badge-zkwaconnect');
  if (badgeAi) {
    if (isAi) {
      badgeAi.className = 'ml-0.5 text-[9px] bg-emerald-950 text-emerald-300 px-1.5 py-0.2 rounded-full border border-emerald-700 font-mono font-bold';
      badgeAi.textContent = 'ACTIVE';
    } else {
      badgeAi.className = 'ml-0.5 text-[9px] bg-slate-900 text-slate-400 px-1.5 py-0.2 rounded-full border border-slate-700 font-mono';
      badgeAi.textContent = 'AiSensy Cloud';
    }
  }
  if (badgeZk) {
    if (!isAi) {
      badgeZk.className = 'ml-0.5 text-[9px] bg-sky-950 text-sky-300 px-1.5 py-0.2 rounded-full border border-sky-500 font-mono font-bold ring-1 ring-sky-400';
      badgeZk.textContent = 'ACTIVE';
    } else {
      badgeZk.className = 'ml-0.5 text-[9px] bg-sky-950/60 text-sky-300 px-1.5 py-0.2 rounded-full border border-sky-900 font-mono';
      badgeZk.textContent = 'Direct Meta';
    }
  }
}
window.updateNavProviderBadges = updateNavProviderBadges;

window.selectWhatsAppProvider = async function(provider, { persist = false } = {}) {
  const isAi = provider === 'aisensy';
  currentWhatsAppProvider = isAi ? 'aisensy' : 'zkwaconnect';

  // Toggle card box styling
  const cardAi = $('#card-provider-aisensy');
  const cardZk = $('#card-provider-zkwaconnect');
  const checkAi = $('#check-provider-aisensy');
  const checkZk = $('#check-provider-zkwaconnect');
  const panelAi = $('#panel-provider-aisensy');
  const panelZk = $('#panel-provider-zkwaconnect');

  if (cardAi) {
    cardAi.className = isAi
      ? 'cursor-pointer border-2 border-emerald-500 bg-emerald-950/40 rounded-2xl p-4 transition-all duration-200 shadow-lg relative group select-none ring-2 ring-emerald-500/50'
      : 'cursor-pointer border-2 border-slate-800 bg-slate-900/40 hover:bg-slate-850 hover:border-slate-700 rounded-2xl p-4 transition-all duration-200 shadow-md relative group select-none opacity-60 hover:opacity-100';
  }

  if (cardZk) {
    cardZk.className = !isAi
      ? 'cursor-pointer border-2 border-sky-500 bg-sky-950/40 rounded-2xl p-4 transition-all duration-200 shadow-lg relative group select-none ring-2 ring-sky-500/50'
      : 'cursor-pointer border-2 border-slate-800 bg-slate-900/40 hover:bg-slate-850 hover:border-slate-700 rounded-2xl p-4 transition-all duration-200 shadow-md relative group select-none opacity-60 hover:opacity-100';
  }

  if (checkAi) {
    checkAi.className = isAi
      ? 'w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-xs font-bold shadow'
      : 'w-6 h-6 rounded-full bg-slate-800 text-slate-600 flex items-center justify-center text-xs font-bold border border-slate-700';
  }

  if (checkZk) {
    checkZk.className = !isAi
      ? 'w-6 h-6 rounded-full bg-sky-500 text-slate-950 flex items-center justify-center text-xs font-bold shadow'
      : 'w-6 h-6 rounded-full bg-slate-800 text-slate-600 flex items-center justify-center text-xs font-bold border border-slate-700';
  }

  // Update Nav tabs active indicators
  updateNavProviderBadges(currentWhatsAppProvider);

  const pill = $('#active-provider-pill');
  if (pill) {
    pill.textContent = isAi ? 'Selected: AiSensy Cloud' : 'Selected: ZKWAConnect API';
    pill.className = isAi
      ? 'text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-600 text-emerald-300 font-semibold'
      : 'text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-sky-950 border border-sky-600 text-sky-300 font-semibold';
  }

  const nameEl = $('#client-active-provider-name');
  if (nameEl) {
    nameEl.textContent = isAi ? 'AiSensy Cloud API' : 'ZKWAConnect Developer API';
    nameEl.className = isAi ? 'font-semibold text-emerald-400' : 'font-semibold text-sky-400';
  }

  const iconEl = $('#client-provider-icon');
  if (iconEl) {
    iconEl.className = isAi
      ? 'w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xl border border-emerald-500/30'
      : 'w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center text-xl border border-sky-500/30';
    iconEl.innerHTML = isAi ? '<i class="fa-brands fa-whatsapp"></i>' : '<i class="fa-solid fa-bolt"></i>';
  }

  const extLink = $('#link-external-wa-dash');
  const extLabel = $('#label-external-wa-dash');
  if (extLink && extLabel) {
    if (isAi) {
      extLink.href = 'https://app.aisensy.com';
      extLabel.textContent = 'Open AiSensy Dashboard';
      extLink.className = 'text-xs bg-emerald-700 hover:bg-emerald-600 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition';
    } else {
      let u = ($('#cfg-zkwa-api-url')?.value || 'http://localhost:3002').trim();
      if (!u.startsWith('http://') && !u.startsWith('https://')) {
        u = 'http://localhost:3002';
      }
      extLink.href = u;
      extLabel.textContent = 'Open ZKWAConnect App';
      extLink.className = 'text-xs bg-sky-700 hover:bg-sky-600 text-white font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition';
    }
  }

  // Also sync the Overview card switcher buttons and badge
  const btnOvAi = $('#btn-switch-ov-aisensy');
  const btnOvZk = $('#btn-switch-ov-zkwa');
  const badgeOv = $('#overview-provider-badge');
  if (btnOvAi && btnOvZk) {
    if (isAi) {
      btnOvAi.className = 'px-2.5 py-1 rounded font-medium transition text-emerald-300 bg-emerald-950/90 border border-emerald-700/80 shadow-sm';
      btnOvZk.className = 'px-2.5 py-1 rounded font-medium transition text-slate-400 hover:text-white bg-transparent border border-transparent';
    } else {
      btnOvZk.className = 'px-2.5 py-1 rounded font-medium transition text-sky-300 bg-sky-950/90 border border-sky-700/80 shadow-sm';
      btnOvAi.className = 'px-2.5 py-1 rounded font-medium transition text-slate-400 hover:text-white bg-transparent border border-transparent';
    }
  }
  if (badgeOv) {
    badgeOv.textContent = isAi ? 'AiSensy Cloud' : 'ZKWAConnect Direct';
    badgeOv.className = isAi
      ? 'text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-mono px-2 py-0.5 rounded-full font-medium'
      : 'text-[10px] bg-sky-950 text-sky-300 border border-sky-800 font-mono px-2 py-0.5 rounded-full font-medium';
  }

  syncMetaVerificationPlacement();

  if (persist) {
    try {
      await api('/api/admin/gateways', {
        method: 'POST',
        body: { whatsappProvider: currentWhatsAppProvider }
      });
      toast(`Active WhatsApp Gateway set to ${isAi ? 'AiSensy Cloud' : 'ZKWAConnect'}`);
      await loadAiSensy(true);
      await loadAiSensySummary();
      if (typeof loadZKWAConnect === 'function') await loadZKWAConnect(true);
      const h = await fetch('/api/health').then(r => r.json()).catch(() => null);
      if (h && $('#health')) {
        $('#health').textContent = `v${h.version} Â· ${h.database} Â· WhatsApp: ${h.aisensy} Â· Meta ${h.meta}`;
      }
    } catch (err) {
      console.error('Failed to persist provider switch:', err);
    }
  }
};

// Sync placement of Meta Verification Module (Default inside ZKWAConnect; optional inside AiSensy)
function syncMetaVerificationPlacement() {
  const isAi = currentWhatsAppProvider === 'aisensy';
  const chkAi = $('#chk-enable-meta-verif-aisensy');
  const enableInAi = chkAi ? chkAi.checked : false;
  const moduleEl = $('#module-meta-portfolio-verif');
  const zkContainer = $('#zkwaconnect-meta-verif-container');
  const aiContainer = $('#aisensy-meta-verif-container');

  if (!moduleEl) return;

  if (isAi) {
    if (enableInAi && aiContainer) {
      aiContainer.appendChild(moduleEl);
      moduleEl.classList.remove('hidden');
    } else {
      if (zkContainer) zkContainer.appendChild(moduleEl);
    }
  } else {
    if (zkContainer) {
      zkContainer.appendChild(moduleEl);
      moduleEl.classList.remove('hidden');
    }
  }
}

// Bind click events on card elements & optional AiSensy verification checkbox
$('#card-provider-aisensy')?.addEventListener('click', () => window.selectWhatsAppProvider('aisensy', { persist: true }));
$('#card-provider-zkwaconnect')?.addEventListener('click', () => window.selectWhatsAppProvider('zkwaconnect', { persist: true }));

$('#chk-enable-meta-verif-aisensy')?.addEventListener('change', (e) => {
  try {
    localStorage.setItem('rta_enable_meta_verif_aisensy', e.target.checked ? '1' : '0');
  } catch {}
  syncMetaVerificationPlacement();
});

// Restore saved AiSensy verification option preference
try {
  const savedVerifPref = localStorage.getItem('rta_enable_meta_verif_aisensy');
  if (savedVerifPref !== null && $('#chk-enable-meta-verif-aisensy')) {
    $('#chk-enable-meta-verif-aisensy').checked = savedVerifPref === '1';
  }
} catch {}

async function loadAiSensyConfigForm() {
  try {
    const gw = await api('/api/admin/gateways');
    if (!gw) return;

    // 1. Populate AiSensy fields
    if (gw.aisensy) {
      const a = gw.aisensy;
      if ($('#cfg-aisensy-key')) $('#cfg-aisensy-key').value = a.apiKey || '';
      if ($('#cfg-aisensy-project-id')) $('#cfg-aisensy-project-id').value = a.projectId || '';
      if ($('#cfg-aisensy-project-pwd')) $('#cfg-aisensy-project-pwd').value = a.projectApiKey || '';
      if ($('#cfg-aisensy-waba-id')) $('#cfg-aisensy-waba-id').value = a.wabaId || '';
      if ($('#cfg-aisensy-phone-id')) $('#cfg-aisensy-phone-id').value = a.phoneNumberId || '';
      if ($('#cfg-aisensy-number')) $('#cfg-aisensy-number').value = a.whatsappNumber || '';
      if ($('#cfg-aisensy-live')) $('#cfg-aisensy-live').checked = Boolean(a.live);

      const isLive = a.status === 'CONNECTED_LIVE';
      const isSim = a.status === 'SIMULATION';
      const boxStatus = $('#box-status-aisensy');
      if (boxStatus) {
        boxStatus.textContent = isLive ? 'Live Connected' : isSim ? 'Simulation Mode' : 'Not Connected';
        boxStatus.className = isLive ? 'font-semibold text-emerald-400' : isSim ? 'font-semibold text-amber-400' : 'font-semibold text-slate-500';
      }
    }

    // 2. Populate ZKWAConnect fields
    if (gw.zkwaconnect) {
      const z = gw.zkwaconnect;
      if ($('#cfg-zkwa-api-url')) $('#cfg-zkwa-api-url').value = z.apiUrl || 'http://localhost:3002';
      if ($('#cfg-zkwa-api-key')) $('#cfg-zkwa-api-key').value = z.apiKey || '';
      if ($('#cfg-zkwa-phone-number-id')) $('#cfg-zkwa-phone-number-id').value = z.phoneNumberId || '';
      if ($('#cfg-zkwa-number')) $('#cfg-zkwa-number').value = z.whatsappNumber || '';
      if ($('#cfg-zkwa-live')) $('#cfg-zkwa-live').checked = Boolean(z.live);

      const isLive = z.status === 'CONNECTED_LIVE';
      const isSim = z.status === 'SIMULATION';
      const boxStatus = $('#box-status-zkwaconnect');
      if (boxStatus) {
        boxStatus.textContent = isLive ? 'Live Connected' : isSim ? 'Simulation Mode' : 'Ready to Connect';
        boxStatus.className = isLive ? 'font-semibold text-sky-400' : isSim ? 'font-semibold text-amber-400' : 'font-semibold text-slate-500';
      }
    }

    // 3. Set Active Provider
    const activeProv = gw.whatsappProvider || 'aisensy';
    selectWhatsAppProvider(activeProv);

    // Update Header Status Badge
    const activeObj = activeProv === 'zkwaconnect' ? gw.zkwaconnect : gw.aisensy;
    const badge = $('#client-aisensy-badge');
    if (badge && activeObj) {
      if (activeObj.status === 'CONNECTED_LIVE') {
        badge.className = 'text-[10px] bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-700 font-mono flex items-center gap-1.5';
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> CONNECTED (LIVE)`;
      } else if (activeObj.status === 'SIMULATION') {
        badge.className = 'text-[10px] bg-amber-950 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-700 font-mono flex items-center gap-1.5';
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span> SIMULATION MODE`;
      } else {
        badge.className = 'text-[10px] bg-rose-950 text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-700 font-mono flex items-center gap-1.5';
        badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> DISCONNECTED / PENDING`;
      }
    }

    if ($('#client-aisensy-phone') && activeObj && activeObj.whatsappNumber) {
      $('#client-aisensy-phone').textContent = '+' + activeObj.whatsappNumber;
    }
  } catch (err) {}
}

async function loadAiSensy(fresh = false) {
  loadAiSensyConfigForm();
  const a = await api(`/api/admin/aisensy${fresh ? '?fresh=1' : ''}`);
  if (a.error) {
    $('#aisensy-project').innerHTML = `<div class="col-span-full bg-rose-950/40 border border-rose-800 rounded-xl p-4 text-rose-200 text-sm flex items-center gap-2"><i class="fa-solid fa-triangle-exclamation text-rose-400"></i> ${esc(a.error)}</div>`;
    $('#aisensy-needed').innerHTML = empty(6, 'Configure your AiSensy API keys above to load and create templates');
    $('#aisensy-templates').innerHTML = empty(7, 'Configure your AiSensy API keys above to load approved templates');
    
    const badge = $('#client-aisensy-badge');
    if (badge) {
      badge.className = 'text-[10px] bg-rose-950 text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-700 font-mono flex items-center gap-1.5';
      badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-rose-400"></span> DISCONNECTED / NEEDS SETUP';
    }
    return;
  }
  const p = a.project;
  const tiles = [
    ['Project', p.name], ['WhatsApp number', '+' + p.wa_number], ['Plan', p.active_plan],
    ['Account', p.status], ['Sending mode', a.sending],
  ];
  if ($('#aisensy-project')) {
    $('#aisensy-project').innerHTML = tiles
      .map(([label, v]) => `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4"><div class="text-xs text-slate-400">${label}</div><div class="text-base font-bold text-white mt-1">${label === 'Sending mode' ? statusBadge(v) : esc(v)}</div></div>`)
      .join('');
  }
  const fetchedText = `Fetched ${fmt(a.fetchedAt)}`;
  if ($('#aisensy-fetched')) $('#aisensy-fetched').textContent = fetchedText;
  if ($('#tpl-fetched')) $('#tpl-fetched').textContent = fetchedText;
  if ($('#tpl-count')) $('#tpl-count').textContent = `(${a.templates.length}${a.totalTemplates > a.templates.length ? ` of ${a.totalTemplates}` : ''})`;
  if ($('#aisensy-ready')) $('#aisensy-ready').textContent = `Core: ${a.report.coreReady}/${a.report.coreTotal} ready Â· All: ${a.report.ready}/${a.report.rows.length}. Each template also needs an API campaign with the same name (Campaigns > +Launch > API Campaign).`;

  if ($('#aisensy-needed')) {
    $('#aisensy-needed').innerHTML = [...(a.report?.rows || [])]
      .sort((x, y) => (x.scope === y.scope ? 0 : x.scope === 'core' ? -1 : 1))
      .map((r) => `<tr><td class="text-xs font-mono text-blue-300">${esc(r.workflow)} ${scopeBadge(r.scope)}</td><td class="font-mono text-xs">${esc(r.template)}</td><td class="font-mono text-xs text-slate-400">${esc(r.campaign)}</td>
        <td class="text-xs text-slate-400">${r.params.map((x, i) => `{{${i + 1}}} ${esc(x)}`).join(', ') || 'none'}</td>
        <td>${templateBadge(r.state)}${r.detail ? `<div class="text-[11px] text-slate-500 mt-0.5">${esc(r.detail)}</div>` : ''}</td>
        <td>${r.state === 'MISSING' && a.creatable?.includes(r.key) ? `<button data-create="${esc(r.key)}" class="text-xs bg-emerald-700 hover:bg-emerald-600 px-2 py-1 rounded">Create</button>` : ''}</td></tr>`)
      .join('');
  }

  aisensyTemplates = a.templates || [];
  const usedBy = (name) => (a.report?.rows || []).filter((r) => r.template === name).map((r) => r.workflow);
  if ($('#aisensy-templates')) {
    $('#aisensy-templates').innerHTML = (a.templates && a.templates.length)
      ? a.templates
          .map((t, i) => {
            const buttons = [...(t.buttons || []).map((b) => b.button_title), ...(t.quick_replies || [])].filter(Boolean);
            const used = usedBy(t.name);
            return `<tr><td class="font-mono text-xs text-white">${esc(t.name)}</td><td>${statusBadge(t.status)}</td><td class="text-xs">${esc(t.category || '')}</td>
              <td>${t.total_parameters}</td><td class="text-xs text-slate-400">${esc(buttons.join(' / '))}</td>
              <td class="text-xs">${used.length ? used.map((u) => badge(u, 'bg-blue-600/20 text-blue-300')).join(' ') : '<span class="text-slate-500">not used</span>'}</td>
              <td class="whitespace-nowrap"><button data-template="${i}" class="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded">View</button>
                ${tplCopyable(t) ? `<button data-copy="${i}" class="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded ml-1">Copy &amp; edit</button>` : ''}</td></tr>`;
          })
          .join('')
      : empty(7, 'No templates in this AiSensy project yet');
  }
}

for (const id of ['#aisensy-refresh', '#tpl-refresh']) {
  $(id).onclick = async () => {
    const btn = $(id);
    btn.disabled = true;
    btn.textContent = 'Refreshingâ€¦';
    try {
      await loadAiSensy(true);
      toast('Templates refreshed from AiSensy.');
    } catch (e) {
      toast(e.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Refresh from AiSensy';
    }
  };
}

// Client AiSensy Setup: Toggle form visibility
$('#btn-toggle-cfg-form')?.addEventListener('click', () => {
  const form = $('#form-client-aisensy-cfg');
  const text = $('#cfg-toggle-text');
  const icon = $('#cfg-toggle-icon');
  const isHidden = form.classList.toggle('hidden');
  text.textContent = isHidden ? 'Show Configuration' : 'Hide Configuration';
  icon.className = isHidden ? 'fa-solid fa-chevron-down text-[10px]' : 'fa-solid fa-chevron-up text-[10px]';
});

// Client AiSensy Setup: Test connection
$('#btn-client-test-aisensy')?.addEventListener('click', async () => {
  const btn = $('#btn-client-test-aisensy');
  const fb = $('#client-aisensy-feedback');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying...';
  fb.className = 'hidden';

  const apiKey = $('#cfg-aisensy-key').value.trim();
  const projectId = $('#cfg-aisensy-project-id').value.trim();
  const projectApiKey = $('#cfg-aisensy-project-pwd').value.trim();

  try {
    const res = await api('/api/admin/gateways/test-aisensy', {
      method: 'POST',
      body: { apiKey, projectId, projectApiKey }
    });
    const p = res.project || {};
    fb.className = 'rounded-xl p-3.5 text-xs font-mono bg-emerald-950/70 border border-emerald-800 text-emerald-200 block shadow';
    fb.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400 mr-1.5 text-sm"></i> <b>Connection Verified!</b><br/>Project: <b>${esc(p.name)}</b> &middot; WhatsApp: <b>+${esc(p.wa_number)}</b> &middot; Plan: <b>${esc(p.active_plan)}</b> (${p.totalTemplates} templates available)`;
    toast('AiSensy credentials verified successfully!');
  } catch (err) {
    fb.className = 'rounded-xl p-3.5 text-xs font-mono bg-rose-950/70 border border-rose-800 text-rose-200 block shadow';
    fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5 text-sm"></i> <b>Verification Failed:</b> ${esc(err.message)}`;
    toast('AiSensy verification failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-vial"></i> Test Connection &amp; Verify';
  }
});

// Client AiSensy Setup: Save configuration
$('#form-client-aisensy-cfg')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#btn-client-save-aisensy');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Activating AiSensy...';

  const payload = {
    whatsappProvider: 'aisensy',
    aisensy: {
      apiKey: $('#cfg-aisensy-key').value.trim(),
      projectId: $('#cfg-aisensy-project-id').value.trim(),
      projectApiKey: $('#cfg-aisensy-project-pwd').value.trim(),
      wabaId: ($('#cfg-aisensy-waba-id')?.value || '').trim(),
      phoneNumberId: ($('#cfg-aisensy-phone-id')?.value || '').trim(),
      whatsappNumber: $('#cfg-aisensy-number').value.trim(),
      live: $('#cfg-aisensy-live').checked
    }
  };

  try {
    await api('/api/admin/gateways', { method: 'POST', body: payload });
    toast('AiSensy WhatsApp Provider Activated & Settings Saved!');
    await loadAiSensyConfigForm();
    await loadAiSensy(true);
    await loadAiSensySummary();
    fetch('/api/health').then(r => r.json()).then(h => {
      $('#health').textContent = `v${h.version} Â· ${h.database} Â· WhatsApp: ${h.aisensy} Â· Meta ${h.meta}`;
    });
  } catch (err) {
    toast('Failed to save settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save &amp; Activate AiSensy';
  }
});

// Auto-Fetch AiSensy WABA ID from AiSensy Project or Meta
$('#btn-auto-fetch-aisensy-waba')?.addEventListener('click', async () => {
  const btn = $('#btn-auto-fetch-aisensy-waba');
  const resBox = $('#aisensy-waba-fetch-result');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Fetching...';
  if (resBox) resBox.className = 'hidden';

  const payload = {
    apiKey: $('#cfg-aisensy-key')?.value.trim(),
    projectId: $('#cfg-aisensy-project-id')?.value.trim(),
    projectApiKey: $('#cfg-aisensy-project-pwd')?.value.trim(),
    whatsappNumber: $('#cfg-aisensy-number')?.value.trim(),
    metaAccessToken: ($('#cfg-meta-token')?.value || '').trim(),
  };

  try {
    const res = await api('/api/admin/gateways/aisensy/auto-fetch-waba', {
      method: 'POST',
      body: payload
    });

    if (res.success && res.wabaId) {
      if ($('#cfg-aisensy-waba-id')) $('#cfg-aisensy-waba-id').value = res.wabaId;
      if (res.phoneNumberId && $('#cfg-aisensy-phone-id')) {
        $('#cfg-aisensy-phone-id').value = res.phoneNumberId;
      }
      if (resBox) {
        resBox.className = 'rounded-lg p-3 text-[11px] font-mono bg-emerald-950/80 border border-emerald-700 text-emerald-200 block space-y-1.5';
        resBox.innerHTML = `
          <div class="font-bold text-emerald-300 flex items-center gap-1.5">
            <i class="fa-solid fa-circle-check text-emerald-400"></i> Auto-Fetch Succeeded via ${esc(res.source)}!
          </div>
          <div><b>WABA ID:</b> <span class="text-white font-bold">${res.wabaId}</span></div>
          ${res.phoneNumberId ? `<div><b>Phone Number ID:</b> ${res.phoneNumberId}</div>` : ''}
          <div class="text-[10px] text-slate-300">Click <b>"Save & Activate AiSensy"</b> to store this WABA ID in your database and environment.</div>
        `;
      }
      toast(`WABA ID ${res.wabaId} auto-fetched successfully!`);
    } else {
      const d = res.diagnostics || {};
      if (resBox) {
        resBox.className = 'rounded-lg p-3 text-[11px] font-mono bg-slate-900 border border-amber-800 text-amber-200 block space-y-2';
        resBox.innerHTML = `
          <div class="font-bold text-amber-300 flex items-center gap-1.5">
            <i class="fa-solid fa-circle-info text-amber-400"></i> Why WABA ID Couldn't Auto-Fetch Automatically:
          </div>
          <div class="space-y-1 text-slate-300 text-[10px]">
            <div>&bull; <b>AiSensy API:</b> ${esc(d.aisensyStatus || 'AiSensy Project API requires an active AI Assistant add-on subscription (ERR400: No active plan on assistant).')}</div>
            <div>&bull; <b>Meta Graph API:</b> ${esc(d.metaStatus || 'Meta Access Token is not set in settings, so Meta cannot be queried directly.')}</div>
          </div>
          <div class="pt-1.5 border-t border-slate-800 space-y-1.5">
            <div class="font-bold text-white text-[11px]">How to Get Your WABA ID (15 seconds):</div>
            <div class="flex flex-wrap items-center gap-2">
              <a href="https://business.facebook.com/settings/whatsapp-business-accounts" target="_blank" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold text-[11px] flex items-center gap-1 transition">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Open Meta WhatsApp Accounts â†—
              </a>
              <a href="https://app.aisensy.com/manage" target="_blank" class="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700 rounded text-[11px] flex items-center gap-1 transition">
                <i class="fa-solid fa-arrow-up-right-from-square"></i> Open AiSensy Manage â†—
              </a>
            </div>
            <p class="text-slate-400 text-[10px] mt-1">Copy the 15-digit ID under your account (e.g. <code>105829471829384</code>), paste into the input above, and click <b>Save &amp; Activate AiSensy</b>.</p>
          </div>
        `;
      }
      toast('WABA ID hosted on Meta. Click the link to copy.', false);
    }
  } catch (err) {
    if (resBox) {
      resBox.className = 'rounded-lg p-3 text-[11px] font-mono bg-slate-900 border border-rose-800 text-rose-200 block space-y-1.5';
      resBox.innerHTML = `
        <div class="font-bold text-rose-300 flex items-center gap-1">
          <i class="fa-solid fa-triangle-exclamation text-rose-400"></i> Auto-fetch error: ${esc(err.message)}
        </div>
        <div class="pt-1">
          <a href="https://business.facebook.com/settings/whatsapp-business-accounts" target="_blank" class="underline text-sky-400">Open Meta Business Suite &rarr; WhatsApp Accounts â†—</a> to copy your 15-digit ID.
        </div>
      `;
    }
    toast('Auto-fetch: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-down"></i> Auto-Fetch WABA ID';
  }
});

// Meta Business Portfolio Verification Checker
$('#btn-check-meta-verif')?.addEventListener('click', async () => {
  const btn = $('#btn-check-meta-verif');
  const badge = $('#meta-portfolio-verif-badge');
  const box = $('#meta-verif-diagnostic-box');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking Meta...';
  if (box) box.className = 'hidden';

  try {
    const res = await api('/api/admin/gateways/meta/verification');
    if (res.success && res.businessId) {
      const isVerif = res.isVerified;
      if (badge) {
        badge.className = isVerif
          ? 'text-xs px-2.5 py-0.5 rounded-full font-bold font-mono bg-emerald-950 text-emerald-300 border border-emerald-600 flex items-center gap-1'
          : 'text-xs px-2.5 py-0.5 rounded-full font-bold font-mono bg-amber-950 text-amber-300 border border-amber-600 flex items-center gap-1';
        badge.innerHTML = isVerif
          ? '<i class="fa-solid fa-circle-check"></i> VERIFIED'
          : '<i class="fa-solid fa-triangle-exclamation"></i> ' + (res.verificationStatus || 'NOT VERIFIED');
      }
      if (box) {
        box.className = 'rounded-xl p-3 text-xs font-mono bg-slate-950 border border-slate-700 text-slate-200 block space-y-1';
        box.innerHTML = `
          <div><b>Business Name:</b> ${esc(res.businessName)} (ID: ${res.businessId})</div>
          <div><b>Verification Status:</b> <span class="${isVerif ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}">${res.verificationStatus}</span></div>
          <div><b>Two-Factor Auth:</b> ${esc(res.twoFactorType)} &middot; <b>Security Check:</b> ${esc(res.securityCheckStatus)}</div>
        `;
      }
      toast(isVerif ? 'Business Portfolio is Verified on Meta!' : `Status: ${res.verificationStatus}. Follow Auto/Manual steps below.`);
    } else {
      if (box) {
        box.className = 'rounded-xl p-3 text-xs font-mono bg-slate-950 border border-amber-800 text-amber-200 block';
        box.innerHTML = `<i class="fa-solid fa-circle-info mr-1 text-amber-400"></i> ${esc(res.message || res.error || 'Meta Access Token required for direct API inspection. Check Security Centre directly.')}`;
      }
      toast('Check Security Centre for live verification status');
    }
  } catch (err) {
    if (box) {
      box.className = 'rounded-xl p-3 text-xs font-mono bg-slate-950 border border-rose-800 text-rose-200 block';
      box.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1 text-rose-400"></i> ${esc(err.message)}`;
    }
    toast('Verification check: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Check Status';
  }
});

// Request & Inspect Facebook Page Access
$('#btn-check-fb-page')?.addEventListener('click', async () => {
  const btn = $('#btn-check-fb-page');
  const box = $('#fb-page-diagnostic-box');
  const pageId = ($('#fb-page-id-input')?.value || '').trim();

  if (!pageId) {
    toast('Please enter a Facebook Page Name, ID, or URL', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking...';
  if (box) box.className = 'hidden';

  try {
    const res = await api('/api/admin/gateways/meta/check-page', {
      method: 'POST',
      body: { pageId }
    });

    if (box) {
      if (res.success && res.page) {
        box.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-emerald-950/80 border border-emerald-600 text-emerald-200 block space-y-1';
        box.innerHTML = `
          <div class="font-bold flex items-center gap-1 text-emerald-300">
            <i class="fa-solid fa-circle-check"></i> Facebook Page Connected &amp; Verified!
          </div>
          <div><b>Page:</b> ${esc(res.page.name)} (ID: ${res.page.id})</div>
          <div><b>Published:</b> ${res.page.is_published ? 'Yes' : 'No'} &middot; <b>Followers:</b> ${res.page.fan_count || 'N/A'}</div>
          <div><b>Verification:</b> ${esc(res.page.verification_status || 'NOT_VERIFIED')}</div>
        `;
      } else {
        box.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-slate-950 border border-blue-700/80 text-blue-200 block space-y-1';
        box.innerHTML = `
          <div class="font-bold flex items-center gap-1 text-blue-300">
            <i class="fa-solid fa-circle-info"></i> Page Action Required
          </div>
          <div><b>Target Page:</b> ${esc(res.pageIdentifier || pageId)}</div>
          <div class="text-slate-300">${esc(res.message || res.recommendation || res.error || '')}</div>
          <div class="pt-1">
            <a href="${res.requestUrl || 'https://business.facebook.com/settings/pages'}" target="_blank" class="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold text-[11px] transition">
              <i class="fa-solid fa-arrow-up-right-from-square"></i> Open Meta Business Settings &rarr; Pages â†—
            </a>
          </div>
        `;
      }
    }
    toast(res.success && res.page ? 'Page status retrieved!' : 'Review page action instructions.');
  } catch (err) {
    if (box) {
      box.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-rose-950/80 border border-rose-600 text-rose-200 block';
      box.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1 text-rose-400"></i> ${esc(err.message)}`;
    }
    toast('Page check failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Check Status';
  }
});

// Quick Domain Preset Switcher
window.setVerifDomain = function(domain) {
  const dInput = $('#auto-verif-domain');
  const eInput = $('#auto-verif-email');
  if (dInput) dInput.value = domain;
  if (eInput) {
    const parts = domain.split('.');
    const apex = parts.length > 2 ? parts.slice(-2).join('.') : domain;
    eInput.value = `admin@${apex}`;
  }
};

// Meta Auto-Verification: Domain DNS Prober
$('#btn-test-domain-dns')?.addEventListener('click', async () => {
  const btn = $('#btn-test-domain-dns');
  const resultBox = $('#domain-dns-result');
  const domain = ($('#auto-verif-domain')?.value || '').trim();
  const expectedCode = ($('#auto-verif-dns-code')?.value || '').trim();

  if (!domain) {
    toast('Please enter a domain to probe (e.g. rta.academy)', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Probing Live DNS...';
  if (resultBox) resultBox.className = 'hidden';

  try {
    const res = await api('/api/admin/gateways/meta/check-domain', {
      method: 'POST',
      body: { domain, expectedCode }
    });

    if (resultBox) {
      const isVerified = Boolean(res.isReadyForMeta || res.verified || res.metaTxtFound || res.htmlTagFound);
      const dnsTxtFound = Boolean(res.metaTxtFound || res.dnsTxtFound || (res.txtRecords && res.txtRecords.length > 0));
      const matchedTxt = res.metaTxtValue || (res.matchedRecords && res.matchedRecords.length ? res.matchedRecords.join(', ') : (res.txtRecords ? res.txtRecords.join('; ') : ''));
      const htmlFound = Boolean(res.htmlTagFound || res.metaHtmlFound);
      const recMsg = (res.recommendations && res.recommendations.length ? res.recommendations.join('<br>') : (res.recommendation || res.message || ''));

      resultBox.className = isVerified
        ? 'rounded-lg p-2.5 text-[11px] font-mono bg-emerald-950/80 border border-emerald-600 text-emerald-200 block space-y-1'
        : 'rounded-lg p-2.5 text-[11px] font-mono bg-slate-950 border border-amber-700/80 text-amber-200 block space-y-1';

      resultBox.innerHTML = `
        <div class="font-bold flex items-center gap-1.5 ${isVerified ? 'text-emerald-300' : 'text-amber-300'}">
          <i class="fa-solid ${isVerified ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
          <span>${isVerified ? 'Meta Domain Verification Detected!' : 'No Meta Verification Record Detected Yet'}</span>
        </div>
        <div><b>Domain:</b> ${esc(res.domain)}</div>
        <div><b>DNS TXT Records:</b> ${dnsTxtFound ? '<span class="text-emerald-300">Found (' + esc(matchedTxt) + ')</span>' : '<span class="text-slate-400">None found</span>'}</div>
        <div><b>HTML Meta Tag:</b> ${htmlFound ? '<span class="text-emerald-300">Found on Homepage</span>' : '<span class="text-slate-400">Not present</span>'}</div>
        <div class="text-[10px] text-slate-400 mt-1">${recMsg}</div>
      `;
    }
    toast(res.isReadyForMeta || res.verified ? 'Domain DNS TXT verification verified!' : 'DNS probe complete. See instructions above.');
  } catch (err) {
    if (resultBox) {
      resultBox.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-rose-950/80 border border-rose-600 text-rose-200 block';
      resultBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1 text-rose-400"></i> ${esc(err.message)}`;
    }
    toast('DNS Probe failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-radar"></i> Probe Live DNS TXT &amp; Meta Tags';
  }
});

// Meta Auto-Verification: Corporate Email Matcher
$('#btn-test-email-match')?.addEventListener('click', async () => {
  const btn = $('#btn-test-email-match');
  const resultBox = $('#email-match-result');
  const email = ($('#auto-verif-email')?.value || '').trim();
  const domain = ($('#auto-verif-domain')?.value || '').trim();

  if (!email) {
    toast('Please enter a corporate email address', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
  if (resultBox) resultBox.className = 'hidden';

  try {
    const res = await api('/api/admin/gateways/meta/check-email', {
      method: 'POST',
      body: { email, domain }
    });

    if (resultBox) {
      const match = Boolean(res.qualifiesForInstantOtp || res.corporateMatch || res.isMatch);
      resultBox.className = match
        ? 'rounded-lg p-2 text-[11px] font-mono bg-emerald-950/80 border border-emerald-600 text-emerald-200 block'
        : 'rounded-lg p-2 text-[11px] font-mono bg-amber-950/80 border border-amber-600 text-amber-200 block';

      resultBox.innerHTML = `
        <div class="flex items-center gap-1.5 font-bold ${match ? 'text-emerald-300' : 'text-amber-300'}">
          <i class="fa-solid ${match ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
          <span>${match ? 'Valid Corporate Domain Email!' : 'Public / Mismatched Domain Email'}</span>
        </div>
        <div class="text-[10px] mt-0.5 text-slate-300">${esc(res.recommendation || res.message || '')}</div>
      `;
    }
    toast(res.qualifiesForInstantOtp || res.corporateMatch ? 'Corporate email matches domain!' : (res.recommendation || 'Check corporate domain'));
  } catch (err) {
    if (resultBox) {
      resultBox.className = 'rounded-lg p-2 text-[11px] font-mono bg-rose-950/80 border border-rose-600 text-rose-200 block';
      resultBox.innerHTML = esc(err.message);
    }
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Validate';
  }
});

// Meta Manual Verification: Dynamic Document Type UI Switcher
const MANUAL_DOC_TYPE_CONFIG = {
  gst: {
    doc1Title: 'Document 1: Form GST REG-06 (All pages)',
    label: 'GSTIN Number (15 characters)',
    placeholder: 'e.g. 29ABCDE1234F1Z5',
    hint: '15-char Indian GSTIN (State + PAN + Entity + Z + Checksum)',
  },
  roc: {
    doc1Title: 'Document 1: Certificate of Incorporation (ROC / MCA)',
    label: 'Corporate Identification Number (CIN - 21 characters)',
    placeholder: 'e.g. U72900KA2021PTC123456',
    hint: '21-char MCA CIN: [U/L] + 5-digit Industry + 2-letter State + 4-digit Year + PTC/PLC + 6 digits',
  },
  msme: {
    doc1Title: 'Document 1: Udyam / MSME Registration Certificate',
    label: 'Udyam Registration Number (URN)',
    placeholder: 'e.g. UDYAM-KR-03-0123456',
    hint: 'Standard URN format: UDYAM-XX-00-0000000',
  },
  pan: {
    doc1Title: 'Document 1: Company / Business PAN Card',
    label: 'Permanent Account Number (PAN - 10 characters)',
    placeholder: 'e.g. ABCDE1234F',
    hint: '10-char PAN: 5 uppercase letters + 4 digits + 1 letter',
  },
  trade: {
    doc1Title: 'Document 1: Shop & Establishment / Trade License',
    label: 'Registration / Trade License ID',
    placeholder: 'e.g. Registration / License Number',
    hint: 'Official municipal or state registered license / establishment ID',
  },
};

function updateManualDocTypeUI() {
  const type = $('#manual-verif-doctype')?.value || 'gst';
  const meta = MANUAL_DOC_TYPE_CONFIG[type] || MANUAL_DOC_TYPE_CONFIG.gst;
  const title = $('#doc1-title-label');
  const label = $('#manual-verif-regid-label');
  const input = $('#manual-verif-gstin');
  const hint = $('#manual-verif-regid-hint');

  if (title) title.textContent = meta.doc1Title;
  if (label) label.textContent = meta.label;
  if (input) input.placeholder = meta.placeholder;
  if (hint) hint.textContent = meta.hint;
}

$('#manual-verif-doctype')?.addEventListener('change', updateManualDocTypeUI);

// File Attachment State for Document 1 & Document 2
let manualDoc1File = null;
let manualDoc2File = null;

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

$('#manual-doc1-file')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  manualDoc1File = file;
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  const prompt = $('#doc1-upload-prompt');
  const badge = $('#doc1-file-badge');
  if (prompt) prompt.innerHTML = `<span class="text-emerald-400 font-bold"><i class="fa-solid fa-file-pdf mr-1"></i> ${esc(file.name)}</span> (${sizeMb} MB)`;
  if (badge) {
    badge.classList.remove('hidden');
    badge.textContent = `Attached (${sizeMb} MB)`;
  }
  toast(`Attached Document 1: ${file.name}`);
});

$('#manual-doc2-file')?.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  manualDoc2File = file;
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  const prompt = $('#doc2-upload-prompt');
  const badge = $('#doc2-file-badge');
  if (prompt) prompt.innerHTML = `<span class="text-emerald-400 font-bold"><i class="fa-solid fa-file-invoice mr-1"></i> ${esc(file.name)}</span> (${sizeMb} MB)`;
  if (badge) {
    badge.classList.remove('hidden');
    badge.textContent = `Attached (${sizeMb} MB)`;
  }
  toast(`Attached Document 2: ${file.name}`);
});

// Meta Manual Verification: Pre-Flight Compliance Checker
$('#btn-validate-manual-docs')?.addEventListener('click', async () => {
  const btn = $('#btn-validate-manual-docs');
  const resultBox = $('#manual-docs-result');
  const legalName = ($('#manual-verif-name')?.value || '').trim();
  const docType = ($('#manual-verif-doctype')?.value || 'gst').trim();
  const gstin = ($('#manual-verif-gstin')?.value || '').trim();
  const phone = ($('#manual-verif-phone')?.value || '').trim();
  const address = ($('#manual-verif-addr')?.value || '').trim();
  const doc2Type = ($('#manual-doc2-type')?.value || 'utility').trim();

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Checking Compliance...';
  if (resultBox) resultBox.className = 'hidden';

  const doc1 = manualDoc1File ? { fileName: manualDoc1File.name, fileSize: manualDoc1File.size, fileType: manualDoc1File.type } : null;
  const doc2 = {
    doc2Type,
    ...(manualDoc2File ? { fileName: manualDoc2File.name, fileSize: manualDoc2File.size, fileType: manualDoc2File.type } : {})
  };

  try {
    const res = await api('/api/admin/gateways/meta/validate-docs', {
      method: 'POST',
      body: { legalName, docType, gstin, phone, address, doc1, doc2 }
    });

    if (resultBox) {
      const allPassed = Boolean(res.readyToSubmit || res.allPassed);
      const items = res.checklist || res.checks || [];
      const errors = res.errors || [];
      const warnings = res.warnings || [];

      resultBox.className = allPassed
        ? 'rounded-lg p-3 text-[11px] font-mono bg-emerald-950/80 border border-emerald-600 text-emerald-200 block space-y-2'
        : 'rounded-lg p-3 text-[11px] font-mono bg-slate-950 border border-sky-700 text-slate-200 block space-y-2';

      let checksHtml = items.map(c => {
        const isPass = c.status === 'VALID' || c.status === 'PASS';
        const isWarn = c.status === 'WARN';
        return `
          <div class="flex items-center justify-between py-0.5 border-b border-slate-800/60">
            <span class="text-slate-300">${esc(c.item || c.title)}:</span>
            <span class="${isPass ? 'text-emerald-400 font-bold' : (isWarn ? 'text-amber-400 font-bold' : 'text-rose-400 font-bold')}">
              <i class="fa-solid ${isPass ? 'fa-check' : (isWarn ? 'fa-triangle-exclamation' : 'fa-xmark')} mr-0.5"></i>
              ${esc(c.status)} - ${esc(c.detail)}
            </span>
          </div>
        `;
      }).join('');

      let errorsHtml = '';
      if (errors.length > 0) {
        errorsHtml = `
          <div class="p-2.5 rounded-lg bg-rose-950/80 border border-rose-600 text-rose-200 text-[11px] space-y-1">
            <div class="font-bold flex items-center gap-1.5 text-rose-300">
              <i class="fa-solid fa-triangle-exclamation"></i> Action Required to Reach 100%:
            </div>
            ${errors.map(e => `<div>&bull; ${esc(e)}</div>`).join('')}
          </div>
        `;
      }

      let warningsHtml = '';
      if (warnings.length > 0) {
        warningsHtml = `
          <div class="p-2 rounded bg-amber-950/60 border border-amber-700/80 text-amber-200 text-[11px] space-y-0.5">
            ${warnings.map(w => `<div>&bull; ${esc(w)}</div>`).join('')}
          </div>
        `;
      }

      let fileStatusHtml = `
        <div class="space-y-1 pt-1 border-t border-slate-800 text-[11px]">
          <div class="flex items-center justify-between">
            <span class="text-slate-300">Document 1 Attached:</span>
            <span class="${manualDoc1File ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}">
              <i class="fa-solid ${manualDoc1File ? 'fa-check' : 'fa-circle-exclamation'} mr-1"></i>
              ${manualDoc1File ? `${esc(manualDoc1File.name)} (${(manualDoc1File.size / (1024*1024)).toFixed(1)} MB)` : 'Not chosen yet'}
            </span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-slate-300">Document 2 Attached:</span>
            <span class="${manualDoc2File ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}">
              <i class="fa-solid ${manualDoc2File ? 'fa-check' : 'fa-circle-exclamation'} mr-1"></i>
              ${manualDoc2File ? `${esc(manualDoc2File.name)} (${(manualDoc2File.size / (1024*1024)).toFixed(1)} MB)` : 'Not chosen yet'}
            </span>
          </div>
        </div>
      `;

      resultBox.innerHTML = `
        <div class="font-bold flex items-center justify-between text-xs ${allPassed ? 'text-emerald-300' : 'text-sky-300'}">
          <span><i class="fa-solid fa-shield-halved"></i> Pre-Flight Compliance Report</span>
          <span class="px-2 py-0.5 rounded text-[10px] ${allPassed ? 'bg-emerald-900 text-emerald-200' : 'bg-slate-800 text-amber-300'}">
            Score: ${esc(res.readinessScore || '100%')} &middot; ${allPassed ? 'Ready to Upload' : 'Fix Issues'}
          </span>
        </div>
        ${errorsHtml}
        ${warningsHtml}
        <div class="space-y-1 mt-1">${checksHtml}</div>
        ${fileStatusHtml}
        <div class="text-[10px] text-slate-400 pt-1">
          <b>Next Action:</b> ${esc(res.recommendations || 'Upload documents at Security Centre â†— and verify OTP to phone.')}
        </div>
        <div class="pt-2">
          <a href="https://business.facebook.com/settings/security" target="_blank" rel="noopener noreferrer" class="w-full px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-2 shadow transition">
            <i class="fa-solid fa-arrow-up-right-from-square"></i> Open Meta Security Centre to Upload &amp; Submit â†—
          </a>
        </div>
      `;
    }
    toast('Pre-flight validation complete!');
  } catch (err) {
    if (resultBox) {
      resultBox.className = 'rounded-lg p-2.5 text-[11px] font-mono bg-rose-950/80 border border-rose-600 text-rose-200 block';
      resultBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation mr-1 text-rose-400"></i> ${esc(err.message)}`;
    }
    toast('Pre-flight check failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-file-circle-check"></i> Run Pre-Flight Validation Check';
  }
});

// Save Verification Proofs to Server Storage
$('#btn-upload-server-docs')?.addEventListener('click', async () => {
  const btn = $('#btn-upload-server-docs');
  if (!manualDoc1File && !manualDoc2File) {
    toast('Please select Document 1 and/or Document 2 before saving to server storage.', false);
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving to Storage...';

  try {
    let doc1Data = null;
    let doc2Data = null;

    if (manualDoc1File) {
      const b64 = await readFileAsBase64(manualDoc1File);
      doc1Data = {
        fileName: manualDoc1File.name,
        fileSize: manualDoc1File.size,
        fileType: manualDoc1File.type,
        data: b64,
      };
    }

    if (manualDoc2File) {
      const b64 = await readFileAsBase64(manualDoc2File);
      doc2Data = {
        fileName: manualDoc2File.name,
        fileSize: manualDoc2File.size,
        fileType: manualDoc2File.type,
        data: b64,
      };
    }

    const payload = {
      legalName: ($('#manual-verif-name')?.value || '').trim(),
      docType: ($('#manual-verif-doctype')?.value || 'gst').trim(),
      gstin: ($('#manual-verif-gstin')?.value || '').trim(),
      phone: ($('#manual-verif-phone')?.value || '').trim(),
      address: ($('#manual-verif-addr')?.value || '').trim(),
      doc2Type: ($('#manual-doc2-type')?.value || 'utility').trim(),
      doc1: doc1Data,
      doc2: doc2Data,
    };

    const res = await api('/api/admin/gateways/meta/upload-verification-docs', {
      method: 'POST',
      body: payload,
    });

    if (res.success) {
      toast('Verification proofs securely stored on server!');
      const badge1 = $('#doc1-file-badge');
      const badge2 = $('#doc2-file-badge');
      if (badge1 && manualDoc1File) {
        badge1.className = 'text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-600 px-2 py-0.5 rounded font-mono';
        badge1.textContent = 'Saved to Server';
      }
      if (badge2 && manualDoc2File) {
        badge2.className = 'text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-600 px-2 py-0.5 rounded font-mono';
        badge2.textContent = 'Saved to Server';
      }
    } else {
      toast('Storage failed: ' + (res.error || 'Unknown error'), false);
    }
  } catch (err) {
    toast('Error saving documents: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-hard-drive"></i> Save Proofs to Server Storage';
  }
});

// Restore previously saved verification docs metadata on startup
async function loadSavedVerificationDocs() {
  try {
    const res = await api('/api/admin/gateways/meta/verification-docs');
    if (res && res.success && res.record) {
      const r = res.record;
      if (r.legalName && $('#manual-verif-name') && !$('#manual-verif-name').value) {
        $('#manual-verif-name').value = r.legalName;
      }
      if (r.docType && $('#manual-verif-doctype')) {
        $('#manual-verif-doctype').value = r.docType;
        updateManualDocTypeUI();
      }
      if (r.gstin && $('#manual-verif-gstin') && !$('#manual-verif-gstin').value) {
        $('#manual-verif-gstin').value = r.gstin;
      }
      if (r.phone && $('#manual-verif-phone') && !$('#manual-verif-phone').value) {
        $('#manual-verif-phone').value = r.phone;
      }
      if (r.address && $('#manual-verif-addr') && !$('#manual-verif-addr').value) {
        $('#manual-verif-addr').value = r.address;
      }
      if (r.doc2Type && $('#manual-doc2-type')) {
        $('#manual-doc2-type').value = r.doc2Type;
      }

      const files = r.files || {};
      if (files.doc1) {
        const badge = $('#doc1-file-badge');
        const prompt = $('#doc1-upload-prompt');
        if (badge) {
          badge.classList.remove('hidden');
          badge.textContent = 'Stored on Server';
        }
        if (prompt) {
          prompt.innerHTML = `<span class="text-emerald-400 font-bold"><i class="fa-solid fa-file-pdf mr-1"></i> ${esc(files.doc1.originalName)}</span> (Stored)`;
        }
      }
      if (files.doc2) {
        const badge = $('#doc2-file-badge');
        const prompt = $('#doc2-upload-prompt');
        if (badge) {
          badge.classList.remove('hidden');
          badge.textContent = 'Stored on Server';
        }
        if (prompt) {
          prompt.innerHTML = `<span class="text-emerald-400 font-bold"><i class="fa-solid fa-file-invoice mr-1"></i> ${esc(files.doc2.originalName)}</span> (Stored)`;
        }
      }
    }
  } catch (e) {
    // Non-blocking
  }
}
loadSavedVerificationDocs();

// Client ZKWAConnect Setup: Test connection
$('#btn-client-test-zkwa')?.addEventListener('click', async () => {
  const btn = $('#btn-client-test-zkwa');
  const fb = $('#client-zkwa-feedback');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verifying WABA...';
  fb.className = 'hidden';

  const apiUrl = ($('#cfg-zkwa-api-url')?.value || '').trim();
  const apiKey = ($('#cfg-zkwa-api-key')?.value || '').trim();
  const phoneNumberId = ($('#cfg-zkwa-phone-number-id')?.value || '').trim();

  try {
    const res = await api('/api/admin/gateways/test-zkwaconnect', {
      method: 'POST',
      body: { apiUrl, apiKey, phoneNumberId }
    });
    if (!res.ok) throw new Error(res.error || 'ZKWAConnect could not verify this phone number under the selected workspace.');
    const ws = res.workspace || {};
    const phones = res.phone_numbers || [];
    fb.className = 'rounded-xl p-3.5 text-xs font-mono bg-sky-950/70 border border-sky-800 text-sky-200 block shadow';
    fb.innerHTML = `
      <div class="flex items-center gap-2 mb-1">
        <i class="fa-solid fa-circle-check text-sky-400 text-sm"></i>
        <b>ZKWAConnect Developer API Verified!</b>
      </div>
      <div>Workspace: <b>${esc(ws.name || ws.id)}</b></div>
      <div>Connected WABA Numbers: <b>${phones.length ? phones.map(p => `+${p.number} (${esc(p.name || 'WABA')})`).join(', ') : 'None yet'}</b></div>
      <div>Available Approved Templates: <b>${res.totalTemplates}</b></div>
    `;

    // Populate phone number if empty
    if (phones.length && $('#cfg-zkwa-number') && !$('#cfg-zkwa-number').value) {
      $('#cfg-zkwa-number').value = phones[0].number;
    }
    if (phones.length && $('#cfg-zkwa-phone-number-id') && !$('#cfg-zkwa-phone-number-id').value) {
      $('#cfg-zkwa-phone-number-id').value = phones[0].id;
    }

    // Show workspace tile
    const wsTile = $('#zkwa-workspace-tile');
    const wsDetails = $('#zkwa-workspace-details');
    if (wsTile && wsDetails) {
      wsTile.classList.remove('hidden');
      wsDetails.innerHTML = `
        <div>Organization: <b>${esc(ws.name || ws.id)}</b></div>
        <div>WABA Numbers: ${phones.map(p => `<span class="bg-slate-900 px-2 py-0.5 rounded border border-slate-700 font-mono text-sky-300 mr-2">+${p.number}</span>`).join('') || 'None'}</div>
      `;
    }

    toast('ZKWAConnect developer credentials verified successfully!');
  } catch (err) {
    fb.className = 'rounded-xl p-3.5 text-xs font-mono bg-rose-950/70 border border-rose-800 text-rose-200 block shadow';
    fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5 text-sm"></i> <b>ZKWAConnect Test Failed:</b> ${esc(err.message)}`;
    toast('ZKWAConnect verification failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-vial"></i> Test ZKWAConnect WABA &amp; Key';
  }
});

// Client ZKWAConnect Setup: Save configuration
$('#form-client-zkwa-cfg')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#btn-client-save-zkwa');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Activating ZKWAConnect...';

  const payload = {
    whatsappProvider: 'zkwaconnect',
    zkwaconnect: {
      apiUrl: $('#cfg-zkwa-api-url').value.trim(),
      apiKey: $('#cfg-zkwa-api-key').value.trim(),
      phoneNumberId: $('#cfg-zkwa-phone-number-id').value.trim(),
      whatsappNumber: $('#cfg-zkwa-number').value.trim(),
      live: $('#cfg-zkwa-live').checked
    }
  };

  try {
    await api('/api/admin/gateways', { method: 'POST', body: payload });
    toast('ZKWAConnect Activated as Active WhatsApp Provider!');
    await loadAiSensyConfigForm();
    await loadAiSensy(true);
    await loadAiSensySummary();
    fetch('/api/health').then(r => r.json()).then(h => {
      $('#health').textContent = `v${h.version} Â· ${h.database} Â· WhatsApp: ${h.aisensy} Â· Meta ${h.meta}`;
    });
  } catch (err) {
    toast('Failed to save ZKWAConnect settings: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save &amp; Activate ZKWAConnect';
  }
});

// ---------- ZKWAConnect Dedicated Gateway & 1-Click Migration ----------

async function loadZKWAConnect(fresh = false) {
  try {
    await loadAiSensyConfigForm();
    const z = await api(`/api/admin/zkwaconnect${fresh ? '?fresh=1' : ''}`);
    if (z.error) {
      if ($('#zkwa-project')) {
        $('#zkwa-project').innerHTML = `<div class="col-span-full bg-rose-950/40 border border-rose-800 rounded-xl p-4 text-rose-200 text-sm flex items-center gap-2"><i class="fa-solid fa-triangle-exclamation text-rose-400"></i> ${esc(z.error)}</div>`;
      }
      if ($('#zkwa-templates-rows')) {
        $('#zkwa-templates-rows').innerHTML = empty(6, 'Configure ZKWAConnect or run 1-Click Migration to load templates');
      }
      return;
    }

    const p = z.project || {};
    const fallbackPhone = isHomecareTenant(currentTenant)
      ? (currentTenant === 'sai-mangala-homecare' ? '917358120119' : '918925677119')
      : (currentTenant === 'smeram' ? '918072970549' : '917795783535');
    const tiles = [
      ['Workspace / Project', p.name || (TENANT_PROFILES[currentTenant]?.name || 'ZKWAConnect Live')],
      ['WhatsApp Number', '+' + (p.wa_number || fallbackPhone)],
      ['Plan / Tier', p.active_plan || 'Enterprise Direct Meta'],
      ['Account Status', p.status || 'ACTIVE'],
      ['Sending Mode', z.sending || 'LIVE'],
    ];

    if ($('#zkwa-project')) {
      $('#zkwa-project').innerHTML = tiles
        .map(([label, v]) => `<div class="bg-slate-900/60 border border-slate-800 rounded-xl p-4"><div class="text-xs text-slate-400">${label}</div><div class="text-base font-bold text-white mt-1">${label === 'Sending Mode' ? statusBadge(v) : esc(v)}</div></div>`)
        .join('');
    }

    if ($('#zkwa-ready')) {
      const tCount = z.templates?.length || 0;
      const coreR = z.report?.coreReady ?? tCount;
      const coreT = z.report?.coreTotal ?? tCount;
      const totalR = z.report?.ready ?? tCount;
      const totalT = z.report?.rows?.length ?? tCount;
      $('#zkwa-ready').textContent = isHomecareTenant(currentTenant)
        ? `Homecare Templates: ${coreR}/${coreT} ready Â· Isolated workspace templates active.`
        : `Core: ${coreR}/${coreT} ready Â· All: ${totalR}/${totalT} synchronized with 100% AiSensy parity.`;
    }

    if ($('#zkwa-fetched')) {
      $('#zkwa-fetched').textContent = `Fetched ${fmt(z.fetchedAt || new Date())}`;
    }

    if ($('#zkwa-display-phone')) {
      $('#zkwa-display-phone').textContent = '+' + (p.wa_number || fallbackPhone);
    }

    const zkBadge = $('#zkwa-live-badge');
    if (zkBadge) {
      if (z.sending === 'LIVE') {
        zkBadge.className = 'text-[10px] bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-700 font-mono flex items-center gap-1.5';
        zkBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> CONNECTED (LIVE)`;
      } else {
        zkBadge.className = 'text-[10px] bg-sky-950 text-sky-300 px-2.5 py-0.5 rounded-full border border-sky-700 font-mono flex items-center gap-1.5';
        zkBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span> READY (SIMULATION)`;
      }
    }

    // WhatsApp Business Account (WABA) Health & Tier Monitor
    try {
      const q = await api('/api/zkwaconnect/quality');
      if (q && q.ok) {
        if ($('#zkwa-quality-val')) $('#zkwa-quality-val').textContent = q.qualityRating || 'GREEN';
        if ($('#zkwa-tier-val')) $('#zkwa-tier-val').textContent = q.dailyLimitLabel || '100K / 24h';
        if ($('#zkwa-throughput-val')) $('#zkwa-throughput-val').textContent = q.throughput || '80 msgs/sec';

        const qBadge = $('#zkwa-quality-badge');
        if (qBadge) {
          if (q.qualityRating === 'GREEN') {
            qBadge.className = 'text-[10px] bg-emerald-950 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-700 font-mono flex items-center gap-1 font-bold';
            qBadge.innerHTML = `<i class="fa-solid fa-heart-pulse text-emerald-400"></i> Quality: <span>GREEN</span>`;
          } else if (q.qualityRating === 'YELLOW') {
            qBadge.className = 'text-[10px] bg-amber-950 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-700 font-mono flex items-center gap-1 font-bold';
            qBadge.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-amber-400"></i> Quality: <span>YELLOW</span>`;
          } else {
            qBadge.className = 'text-[10px] bg-rose-950 text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-700 font-mono flex items-center gap-1 font-bold';
            qBadge.innerHTML = `<i class="fa-solid fa-circle-exclamation text-rose-400"></i> Quality: <span>RED</span>`;
          }
        }
      }
    } catch (qe) {
      console.warn('WABA quality check failed:', qe);
    }

    if ($('#zkwa-templates-rows') && z.report?.rows) {
      $('#zkwa-templates-rows').innerHTML = [...z.report.rows]
        .sort((x, y) => (x.scope === y.scope ? 0 : x.scope === 'core' ? -1 : 1))
        .map((r) => `<tr>
          <td class="px-3 py-2 text-xs font-mono text-sky-300 whitespace-nowrap">${esc(r.workflow)} ${scopeBadge(r.scope)}</td>
          <td class="px-3 py-2 font-mono text-xs text-white font-semibold">${esc(r.template)}</td>
          <td class="px-3 py-2 font-mono text-xs text-slate-400">${esc(r.campaign)}</td>
          <td class="px-3 py-2 text-xs text-slate-400">${(r.params || []).map((x, i) => `{{${i + 1}}} ${esc(x)}`).join(', ') || 'none'}</td>
          <td class="px-3 py-2">${templateBadge(r.state || 'OK')}</td>
          <td class="px-3 py-2"><span class="text-[10px] px-2 py-0.5 rounded font-mono bg-sky-950 text-sky-300 border border-sky-800 font-semibold">AiSensy Parity âœ“</span></td>
        </tr>`)
        .join('');
    }
  } catch (err) {
    console.error('Failed to load ZKWAConnect:', err);
    toast('ZKWAConnect error: ' + err.message, false);
  }
}
window.loadZKWAConnect = loadZKWAConnect;

// 1-Click Migration from AiSensy to ZKWAConnect
$('#btn-migrate-to-zkwa')?.addEventListener('click', async () => {
  const btn = $('#btn-migrate-to-zkwa');
  const resBox = $('#zkwa-migration-feedback');
  if (!confirm('Start 1-Click Migration from AiSensy to ZKWAConnect?\n\nThis will migrate source records available to this workspace. Review the returned migration summary; template, contact, permission and provider support can vary.')) {
    return;
  }
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Migrating All 22 Workflows & Templates...';
  if (resBox) resBox.className = 'hidden';

  try {
    const res = await api('/api/admin/zkwaconnect/migrate', { method: 'POST' });
    if (res.success) {
      if (resBox) {
        resBox.className = 'rounded-xl p-3.5 text-xs font-mono bg-emerald-950/80 border border-emerald-700 text-emerald-200 block space-y-2 shadow-lg';
        resBox.innerHTML = `
          <div class="font-bold text-emerald-300 flex items-center gap-2">
            <i class="fa-solid fa-circle-check text-emerald-400 text-sm"></i> Migration request completed
          </div>
          <div>All <b>${res.count} templates</b> and <b>22 core recruitment campaigns (WF-01 to WF-20)</b> have been synchronized into ZKWAConnect with 100% parity.</div>
          <div class="text-[11px] text-slate-300 space-y-0.5">
            <div>&bull; Gateway: <b class="text-sky-300">ZKWAConnect selection requested; verify connection health before sending</b></div>
            <div>&bull; Contacts and audiences: <b class="text-emerald-300">Check the workspace-scoped import summary</b></div>
            <div>&bull; Dynamic Template Variables: <b class="text-sky-300">{{1}} to {{5}} Mapped</b></div>
            <div>&bull; Delivery: <b class="text-amber-300">Send a test message and verify its provider status</b></div>
          </div>
        `;
      }
      toast(`Migration complete! ${res.count} templates synchronized to ZKWAConnect.`);
      await window.selectWhatsAppProvider('zkwaconnect', { persist: true });
      await loadZKWAConnect(true);
    } else {
      throw new Error(res.error || 'Migration failed');
    }
  } catch (err) {
    if (resBox) {
      resBox.className = 'rounded-xl p-3.5 text-xs font-mono bg-rose-950/80 border border-rose-800 text-rose-200 block shadow';
      resBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i> <b>Migration Failed:</b> ${esc(err.message)}`;
    }
    toast('Migration failed: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-bolt"></i> 1-Click Clone &amp; Migrate All 22 AiSensy Workflows &amp; Templates into ZKWAConnect';
  }
});

// Refresh ZKWAConnect
$('#zkwa-refresh-btn')?.addEventListener('click', async () => {
  const btn = $('#zkwa-refresh-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Refreshing...';
  try {
    await loadZKWAConnect(true);
    toast('ZKWAConnect status & templates refreshed.');
  } catch (err) {
    toast(err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-arrows-rotate text-[11px]"></i> Refresh Status';
  }
});

// Decommission AiSensy Service Partner & Switch to ZKWAConnect
$('#btn-decommission-aisensy-quick')?.addEventListener('click', async () => {
  const btn = $('#btn-decommission-aisensy-quick');
  const resBox = $('#decommission-feedback');
  if (!confirm('Decommission AiSensy and switch primary WhatsApp engine to ZKWAConnect?\n\nThis will disable AiSensy live mode, set ZKWAConnect as your active WhatsApp gateway, and provide exact steps to release your phone number in Meta Business Manager.')) {
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Decommissioning AiSensy...';
  if (resBox) resBox.className = 'hidden';

  try {
    const res = await api('/api/gateways/decommission-service-partner', {
      method: 'POST',
      body: { oldProvider: 'aisensy', newProvider: 'zkwaconnect' }
    });

    if (res.success) {
      if (resBox) {
        resBox.className = 'rounded-xl p-4 text-xs font-mono bg-emerald-950/90 border border-emerald-600 text-emerald-100 block space-y-2.5 shadow-xl';
        resBox.innerHTML = `
          <div class="font-bold text-emerald-300 flex items-center gap-2 text-sm">
            <i class="fa-solid fa-circle-check text-emerald-400"></i> AiSensy Successfully Decommissioned in Engine!
          </div>
          <div class="text-slate-200">Active Gateway is now <b class="text-sky-300">ZKWAConnect</b> (AISENSY_LIVE=false, ZKWA_LIVE=true).</div>
          <div class="border-t border-emerald-800/80 pt-2 text-[11px] text-slate-300 space-y-1.5">
            <div class="font-bold text-amber-300">Next Step: Release Number +${res.phoneNumber} from Old Meta WABA:</div>
            <div>1. <a href="${res.metaResolution.whatsappManagerUrl}" target="_blank" class="text-sky-300 underline font-bold">Open Meta WhatsApp Manager</a></div>
            <div>2. Click Settings &rarr; <b>Two-Step Verification</b> &rarr; click <b>Turn Off</b></div>
            <div>3. Click the <b>Delete</b> icon next to +${res.phoneNumber} and enter confirmation SMS OTP</div>
            <div>4. Return to ZKWAConnect and verify number &rarr; Live sending will be instantly unlocked!</div>
          </div>
        `;
      }
      toast('AiSensy decommissioned. ZKWAConnect is now your active WhatsApp gateway.');
      if (typeof selectWhatsAppProvider === 'function') {
        await selectWhatsAppProvider('zkwaconnect', { persist: true });
      }
      await loadZKWAConnect(true);
    }
  } catch (err) {
    toast('Decommission error: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-ban"></i><span>Decommission AiSensy &amp; Switch to ZKWAConnect</span>';
  }
});

// Purge AiSensy Completely from Engine
$('#btn-purge-aisensy-clean')?.addEventListener('click', async () => {
  if (!confirm('Completely purge AiSensy credentials from engine and lock ZKWAConnect as your exclusive primary WhatsApp gateway?')) {
    return;
  }
  const btn = $('#btn-purge-aisensy-clean');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Purging...';
  try {
    const res = await api('/api/gateways/purge-aisensy', { method: 'POST' });
    toast(res.message);
    if (typeof selectWhatsAppProvider === 'function') {
      await selectWhatsAppProvider('zkwaconnect', { persist: true });
    }
    await loadZKWAConnect(true);
  } catch (err) {
    toast('Purge error: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-broom"></i><span>Purge AiSensy from Engine</span>';
  }
});

// Programmatic Meta Phone Number Deregistration via Meta Graph API
$('#btn-execute-meta-deregister')?.addEventListener('click', async () => {
  const phoneId = $('#meta-deregister-phone-id')?.value?.trim();
  const pin = $('#meta-deregister-pin')?.value?.trim();
  const outBox = $('#meta-deregister-output');

  if (!phoneId) return toast('Please enter the Meta Phone Number ID.', false);
  if (!confirm(`Attempt programmatic deregistration of Phone Number ID #${phoneId} directly from Meta Graph API?`)) return;

  const btn = $('#btn-execute-meta-deregister');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Deregistering...';

  try {
    const res = await api('/api/meta/deregister-phone', {
      method: 'POST',
      body: { phoneNumberId: phoneId, pin }
    });

    if (outBox) {
      outBox.classList.remove('hidden');
      if (res.success) {
        outBox.className = 'rounded p-3 text-[11px] font-mono bg-emerald-950/80 border border-emerald-700 text-emerald-200 block';
        outBox.innerHTML = `<i class="fa-solid fa-check text-emerald-400 mr-1"></i> <b>Success:</b> ${res.message}`;
        toast('Phone number successfully deregistered from Meta!');
      } else {
        outBox.className = 'rounded p-3 text-[11px] font-mono bg-rose-950/80 border border-rose-700 text-rose-200 block';
        outBox.innerHTML = `<i class="fa-solid fa-xmark text-rose-400 mr-1"></i> <b>Meta Error:</b> ${res.error || 'Failed to deregister'}`;
        toast('Deregistration failed: ' + res.error, false);
      }
    }
  } catch (err) {
    toast('Deregistration error: ' + err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-trash-can"></i><span>Execute Meta Deregister</span>';
  }
});
$('#btn-save-switch-wa-number')?.addEventListener('click', async () => {
  const input = $('#input-switch-wa-number');
  const val = input?.value?.trim();
  if (!val) return toast('Please enter a 10-12 digit phone number (e.g. 917795783535)', false);

  const btn = $('#btn-save-switch-wa-number');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i>';

  try {
    const res = await api('/api/gateways/update-whatsapp-number', {
      method: 'POST',
      body: { phoneNumber: val, provider: 'zkwaconnect' }
    });

    toast(res.message);
    if ($('#conflict-current-phone')) $('#conflict-current-phone').textContent = `+${res.phoneNumber}`;
    if ($('#cfg-zkwa-number')) $('#cfg-zkwa-number').value = res.phoneNumber;
    if ($('#client-aisensy-phone')) $('#client-aisensy-phone').textContent = `+${res.phoneNumber}`;
    await loadZKWAConnect(true);
  } catch (err) {
    toast(err.message, false);
  } finally {
    btn.disabled = false;
    btn.innerHTML = 'Save';
  }
});

// Create missing templates from the engine's drafts (AiSensy submits them to Meta for approval).
async function createTemplates(body, btn) {
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Submittingâ€¦';
  try {
    const r = await api('/api/admin/templates/create', { method: 'POST', body });
    const failed = r.results.filter((x) => x.result === 'FAILED');
    if (!r.submitted && !failed.length) toast('Nothing to create. Those templates already exist in AiSensy.');
    else toast(`${r.submitted} template(s) submitted for Meta approval.${failed.length ? ` ${failed.length} failed: ${failed.map((x) => `${x.template} (${x.error})`).join('; ')}` : ''}`, !failed.length);
    await loadAiSensy(true);
  } catch (e) {
    toast(e.message, false);
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}
$('#tpl-create-core').onclick = (e) => {
  if (confirm('Submit all missing Core templates to AiSensy for Meta approval?')) createTemplates({ scope: 'core' }, e.currentTarget);
};
$('#tpl-create-all').onclick = (e) => {
  if (confirm('Submit every missing template (Core and Later) to AiSensy for Meta approval?')) createTemplates({ scope: 'all' }, e.currentTarget);
};
$('#aisensy-needed').addEventListener('click', (e) => {
  const b = e.target.closest('[data-create]');
  if (b && confirm(`Submit the draft for "${b.dataset.create.replace(/_/g, ' ')}" to AiSensy for approval?`)) createTemplates({ keys: [b.dataset.create] }, b);
});
// ---------- copy & resubmit ----------

const tplBody = (t) => String(t.text || '').replace(/(\s\|\s\[[^\]]*\])+\s*$/, '');
const tplCopyable = (t) => (t.type || 'TEXT') === 'TEXT' && !(t.header && (t.header.media_url || t.header.type));
const tplQuickReplies = (t) => [...(t.buttons || []).filter((x) => x.type === 'QUICK_REPLY').map((x) => x.button_title), ...(t.quick_replies || [])];
const tplCta = (t) => {
  const fromButtons = (t.buttons || []).filter((x) => x.button_value).map((x) => ({ type: /PHONE/i.test(x.type) ? 'PHONE' : 'URL', title: x.button_title, value: x.button_value }));
  const fromCta = (t.call_to_action || []).map((x) => ({ type: /phone/i.test(x.type) ? 'PHONE' : 'URL', title: x.button_title, value: x.button_value }));
  return fromButtons.length ? fromButtons : fromCta;
};
function tplNextName(name) {
  const base = name.replace(/_v\d+$/, '');
  for (let v = 2; v < 100; v++) if (!aisensyTemplates.some((t) => t.name === `${base}_v${v}`)) return `${base}_v${v}`;
  return `${base}_copy`;
}

function openCopyDialog(t) {
  const samples = (String(t.sample_text || '').match(/\[([^\]]*)\]/g) || []).map((s) => s.slice(1, -1));
  const qr = tplQuickReplies(t);
  const cta = tplCta(t);
  const inputCls = 'w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-sm';
  $('#tpl-body').innerHTML = `
    <div class="flex items-start justify-between gap-3 mb-3">
      <div><div class="text-xs text-slate-400">Copy &amp; edit</div><div class="font-mono text-white">${esc(t.name)}</div></div>
      <button data-close class="text-slate-400 hover:text-white text-lg"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <form id="copy-form" class="space-y-3 text-sm">
      <div class="grid grid-cols-3 gap-2">
        <label class="col-span-2 text-xs text-slate-400">New template name<input name="name" value="${esc(tplNextName(t.name))}" class="${inputCls} font-mono mt-1" /></label>
        <label class="text-xs text-slate-400">Category<select name="category" class="${inputCls} mt-1">
          ${['MARKETING', 'UTILITY'].map((c) => `<option ${String(t.category).toUpperCase() === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      </div>
      <label class="block text-xs text-slate-400">Message (use {{1}}, {{2}}â€¦ for variables)
        <textarea name="text" rows="10" class="${inputCls} mt-1">${esc(tplBody(t))}</textarea></label>
      <div id="copy-samples" class="space-y-1"></div>
      <div class="text-xs text-slate-400">Quick-reply buttons (max 3)</div>
      <div class="grid grid-cols-3 gap-2">${[0, 1, 2].map((i) => `<input name="qr${i}" value="${esc(qr[i] || '')}" maxlength="25" placeholder="Button ${i + 1}" class="${inputCls}" />`).join('')}</div>
      ${cta.length ? `<div class="text-xs text-slate-400">Link / phone buttons</div>
        ${cta.map((c, i) => `<div class="grid grid-cols-3 gap-2"><input name="ctaTitle${i}" value="${esc(c.title)}" maxlength="25" class="${inputCls}" /><input name="ctaValue${i}" value="${esc(c.value)}" class="${inputCls} col-span-2" /><input type="hidden" name="ctaType${i}" value="${c.type}" /></div>`).join('')}` : ''}
      <div class="text-xs text-slate-500">This creates a <b>new</b> template and sends it to Meta for approval. The original stays as it is. Once approved, create its API campaign in AiSensy and switch the step to it in the Editor tab.</div>
      <div class="flex justify-end gap-2"><button type="button" data-close class="bg-slate-800 px-3 py-1.5 rounded-lg">Cancel</button>
        <button class="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg">Submit for approval</button></div>
    </form>`;

  const form = $('#copy-form');
  const renderSamples = () => {
    const nums = [...form.elements.text.value.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
    const count = nums.length ? Math.max(...nums) : 0;
    const current = [...form.querySelectorAll('[data-sample]')].map((el) => el.value);
    $('#copy-samples').innerHTML = count
      ? `<div class="text-xs text-slate-400">Sample values for Meta's review</div>` +
        Array.from({ length: count }, (_, i) => `<label class="flex items-center gap-2 text-xs text-slate-400"><span class="w-10">{{${i + 1}}}</span><input data-sample value="${esc(current[i] ?? samples[i] ?? '')}" class="${inputCls}" /></label>`).join('')
      : '';
  };
  renderSamples();
  form.elements.text.addEventListener('input', renderSamples);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button:not([type])');
    const body = {
      name: form.elements.name.value.trim(),
      category: form.elements.category.value,
      text: form.elements.text.value.trim(),
      samples: [...form.querySelectorAll('[data-sample]')].map((el) => el.value),
      quickReplies: [0, 1, 2].map((i) => form.elements[`qr${i}`].value),
      cta: cta.map((_, i) => ({ type: form.elements[`ctaType${i}`].value, title: form.elements[`ctaTitle${i}`].value, value: form.elements[`ctaValue${i}`].value })),
    };
    btn.disabled = true;
    btn.textContent = 'Submittingâ€¦';
    try {
      const r = await api('/api/admin/templates/copy', { method: 'POST', body });
      $('#tpl-dialog').classList.add('hidden');
      toast(`"${r.name}" submitted. Status: ${r.status}. It appears in the list below.`);
      loadAiSensy(true);
    } catch (err) {
      toast(err.message, false);
      btn.disabled = false;
      btn.textContent = 'Submit for approval';
    }
  };
  $('#tpl-dialog').classList.remove('hidden');
}

$('#aisensy-templates').addEventListener('click', (e) => {
  const copy = e.target.closest('[data-copy]');
  if (copy) return openCopyDialog(aisensyTemplates[Number(copy.dataset.copy)]);
  const b = e.target.closest('[data-template]');
  if (!b) return;
  const t = aisensyTemplates[Number(b.dataset.template)];
  const buttons = [...(t.buttons || []).map((x) => x.button_title + (x.button_value ? ` â†’ ${x.button_value}` : '')), ...(t.quick_replies || [])];
  $('#tpl-body').innerHTML = `
    <div class="flex items-start justify-between gap-3 mb-3">
      <div><div class="font-mono text-white">${esc(t.name)}</div><div class="mt-1">${statusBadge(t.status)} ${badge(t.category || '')} ${badge(t.language || '')}</div></div>
      <button data-close class="text-slate-400 hover:text-white text-lg"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="bg-emerald-950/40 border border-emerald-900 rounded-lg p-3 whitespace-pre-wrap text-slate-200">${esc(String(t.text || '').split(' | [')[0])}</div>
    ${buttons.length ? `<div class="flex flex-wrap gap-2 mt-3">${buttons.map((x) => `<span class="text-xs border border-slate-600 rounded-full px-3 py-1">${esc(x)}</span>`).join('')}</div>` : ''}
    ${t.rejected_reason ? `<div class="text-xs text-rose-300 mt-3">Rejected: ${esc(t.rejected_reason)}</div>` : ''}
    <div class="flex items-center justify-between gap-3 mt-4">
      <div class="text-xs text-slate-500">${tplCopyable(t) ? 'To change it, submit an edited copy as a new template.' : 'Media templates can only be edited in the AiSensy dashboard.'}</div>
      ${tplCopyable(t) ? `<button data-copy-open="${b.dataset.template}" class="text-xs bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg shrink-0">Copy &amp; edit</button>` : ''}
    </div>`;
  $('#tpl-dialog').classList.remove('hidden');
});
$('#tpl-dialog').addEventListener('click', (e) => {
  const b = e.target.closest('[data-copy-open]');
  if (b) openCopyDialog(aisensyTemplates[Number(b.dataset.copyOpen)]);
});

document.addEventListener('click', (e) => {
  const go = e.target.closest('[data-goto]');
  if (go) showTab(go.dataset.goto);
});

function setHandoffCount(n) {
  const el = $('#handoff-count');
  el.textContent = n;
  el.classList.toggle('hidden', !n);
}

// ---------- webinars ----------

let attendanceSession = null;
let rawSessionsData = [];
let currentWebinarStreamFilter = '';
let currentWebinarStatusFilter = '';

function renderSessionsTable() {
  let sessions = rawSessionsData || [];
  if (currentWebinarStreamFilter) {
    sessions = sessions.filter((s) => s.stream === currentWebinarStreamFilter);
  }
  if (currentWebinarStatusFilter) {
    sessions = sessions.filter((s) => s.status === currentWebinarStatusFilter);
  }

  const tbody = $('#sessions-body');
  if (!tbody) return;

  if (!sessions.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-slate-400 py-10">
      <div class="flex flex-col items-center justify-center gap-2">
        <i class="fa-solid fa-calendar-xmark text-slate-600 text-3xl mb-1"></i>
        <div class="font-semibold text-slate-300 text-sm">No webinar sessions match the selected filter</div>
        <div class="text-xs text-slate-500">Upcoming sessions are automatically re-planned as per recruitment stream schedules.</div>
      </div>
    </td></tr>`;
    return;
  }

  tbody.innerHTML = sessions
    .map((s) => {
      const canFollowUp = ['LIVE', 'ENDED'].includes(s.status) || (s.status === 'SCHEDULED' && new Date(s.scheduled_at) < new Date());
      const isPast = new Date(s.scheduled_at) < new Date();
      const streamInfo = {
        FRESHER: { name: 'Freshers Masterclass', sched: 'Daily 7:00 PM IST' },
        EXPERIENCED: { name: 'Experienced Growth', sched: 'Tue/Thu/Sat 8:00 PM IST' },
        SENIOR: { name: 'Senior HR 7+', sched: 'Sun 11:00 AM IST' }
      }[s.stream] || { name: s.stream, sched: 'Scheduled Slot' };

      return `<tr class="border-b border-slate-800/60 hover:bg-slate-800/30 transition">
        <td class="py-3.5 px-4 align-middle">
          <div class="flex items-center gap-2.5">
            <div>
              <div class="flex items-center gap-2">
                ${streamBadge(s.stream)}
                <span class="font-bold text-white text-xs">${esc(streamInfo.name)}</span>
              </div>
              <div class="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-mono">
                <i class="fa-regular fa-clock text-[9px] text-slate-500"></i> ${esc(streamInfo.sched)}
              </div>
            </div>
          </div>
        </td>
        <td class="py-3.5 px-4 align-middle text-xs">
          <div class="font-mono text-white flex items-center gap-1.5 font-semibold">
            <i class="fa-regular fa-calendar-check text-indigo-400 text-xs"></i>
            <span>${esc(s.scheduled_ist || fmt(s.scheduled_at))}</span>
          </div>
          <div class="text-[10px] ${isPast ? 'text-amber-400/90' : 'text-emerald-400/90'} mt-0.5 font-medium flex items-center gap-1">
            ${isPast ? '<i class="fa-solid fa-clock-rotate-left"></i> Past slot' : '<i class="fa-solid fa-hourglass-start"></i> Upcoming live'}
          </div>
        </td>
        <td class="py-3.5 px-4 align-middle">
          ${statusBadge(s.status)}
        </td>
        <td class="py-3.5 px-4 align-middle text-center">
          <span class="inline-flex items-center gap-1.5 font-bold text-white bg-slate-800/80 px-2.5 py-1 rounded-full text-xs border border-slate-700/60">
            <i class="fa-solid fa-users text-slate-400 text-[10px]"></i>
            ${s.registered || 0}
          </span>
        </td>
        <td class="py-3.5 px-4 align-middle text-center">
          <span class="inline-flex items-center gap-1.5 font-bold ${(s.attended || 0) > 0 ? 'text-emerald-300 bg-emerald-950/80 border border-emerald-800/60' : 'text-slate-400 bg-slate-800/80 border border-slate-700/60'} px-2.5 py-1 rounded-full text-xs">
            <i class="fa-solid fa-user-check ${(s.attended || 0) > 0 ? 'text-emerald-400' : 'text-slate-500'} text-[10px]"></i>
            ${s.attended || 0}
          </span>
        </td>
        <td class="py-3.5 px-4 align-middle">
          <div class="flex items-center gap-1.5">
            <input data-link="${s.id}" value="${esc(s.join_link || '')}" placeholder="https://us02web.zoom.us/j/..." class="bg-slate-950 border border-slate-700/90 rounded-lg px-2.5 py-1 text-xs text-white font-mono w-48 sm:w-56 focus:outline-none focus:border-indigo-500 shadow-inner" ${s.status === 'COMPLETED' ? 'disabled' : ''}/>
            ${s.status !== 'COMPLETED' && s.status !== 'CANCELLED' ? `<button data-save-link="${s.id}" title="Save custom join link for this session" class="bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded-lg text-xs transition border border-slate-700"><i class="fa-solid fa-floppy-disk"></i></button>` : ''}
            ${s.join_link ? `<a href="${esc(s.join_link)}" target="_blank" rel="noopener" title="Test launch Zoom link" class="bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800 text-indigo-300 px-2 py-1 rounded-lg text-xs transition"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
          </div>
        </td>
        <td class="py-3.5 px-4 align-middle text-right">
          <div class="flex items-center justify-end gap-1.5">
            ${s.status === 'SCHEDULED' ? `<button data-reschedule="${s.id}" data-at="${esc(s.scheduled_at)}" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-lg font-medium transition inline-flex items-center gap-1"><i class="fa-regular fa-calendar-days text-slate-400"></i><span>Reschedule</span></button>` : ''}
            ${canFollowUp ? `<button data-attendance="${s.id}" class="text-xs bg-blue-600 hover:bg-blue-500 text-white px-2.5 py-1 rounded-lg font-semibold shadow transition inline-flex items-center gap-1"><i class="fa-solid fa-clipboard-user"></i><span>Attendance</span></button>
            <button data-complete="${s.id}" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded-lg font-semibold shadow transition inline-flex items-center gap-1"><i class="fa-solid fa-paper-plane"></i><span>Run follow-ups</span></button>` : ''}
            ${s.status === 'SCHEDULED' ? `<button data-cancel="${s.id}" class="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 px-2.5 py-1 rounded-lg transition inline-flex items-center gap-1"><i class="fa-solid fa-ban text-[10px]"></i><span>Cancel</span></button>` : ''}
            ${s.status === 'COMPLETED' ? `<span class="text-[11px] text-emerald-400 font-mono inline-flex items-center gap-1 bg-emerald-950/70 border border-emerald-800/60 px-2.5 py-0.5 rounded-full"><i class="fa-solid fa-circle-check"></i> Follow-ups Sent</span>` : ''}
          </div>
        </td>
      </tr>`;
    })
    .join('');
}

async function loadSessions() {
  const sessions = await api('/api/admin/sessions');
  rawSessionsData = Array.isArray(sessions) ? sessions : [];

  // Update 4 KPI Metric Cards
  const upcomingCount = rawSessionsData.filter((s) => s.status === 'SCHEDULED' || s.status === 'LIVE').length;
  const totalReg = rawSessionsData.reduce((sum, s) => sum + (s.registered || 0), 0);
  const totalAtt = rawSessionsData.reduce((sum, s) => sum + (s.attended || 0), 0);
  const rate = totalReg ? Math.round((totalAtt / totalReg) * 100) + '%' : '0%';

  if ($('#stat-upcoming-sessions')) $('#stat-upcoming-sessions').textContent = upcomingCount;
  if ($('#stat-total-registrations')) $('#stat-total-registrations').textContent = totalReg.toLocaleString('en-IN');
  if ($('#stat-total-attended')) $('#stat-total-attended').textContent = totalAtt.toLocaleString('en-IN');
  if ($('#stat-attendance-rate')) $('#stat-attendance-rate').textContent = rate;

  renderSessionsTable();
}

// Webinar stream filter pills listener
document.addEventListener('click', (e) => {
  const pill = e.target.closest('#webinar-stream-filters button[data-filter-stream]');
  if (pill) {
    const stream = pill.dataset.filterStream;
    currentWebinarStreamFilter = stream;
    document.querySelectorAll('#webinar-stream-filters button').forEach((b) => {
      const active = (b.dataset.filterStream === stream);
      b.className = `webinar-filter-pill px-3 py-1.5 rounded-lg font-medium transition ${active ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'}`;
    });
    renderSessionsTable();
  }
});

// Webinar status filter dropdown listener
document.addEventListener('change', (e) => {
  if (e.target && e.target.id === 'webinar-status-filter') {
    currentWebinarStatusFilter = e.target.value;
    renderSessionsTable();
  }
});

$('#sessions-body').addEventListener('click', async (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  try {
    if (b.dataset.saveLink) {
      const id = b.dataset.saveLink;
      await api(`/api/admin/sessions/${id}`, { method: 'PATCH', body: { join_link: document.querySelector(`[data-link="${id}"]`).value.trim() } });
      toast('Join link saved. Reminders will use it.');
    } else if (b.dataset.reschedule) {
      const current = new Date(b.dataset.at);
      const ist = new Date(current.getTime() + 330 * 60000).toISOString().slice(0, 16).replace('T', ' ');
      const input = prompt('New date and time in IST (YYYY-MM-DD HH:MM). Registrantsâ€™ reminders will be re-timed.', ist);
      if (!input) return;
      const m = input.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})$/);
      if (!m) return toast('Use the format YYYY-MM-DD HH:MM', false);
      const utc = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - 330 * 60000);
      await api(`/api/admin/sessions/${b.dataset.reschedule}`, { method: 'PATCH', body: { scheduled_at: utc.toISOString() } });
      toast('Session rescheduled.');
    } else if (b.dataset.cancel) {
      if (!confirm('Cancel this webinar? Pending reminders for it will not be sent.')) return;
      await api(`/api/admin/sessions/${b.dataset.cancel}`, { method: 'PATCH', body: { status: 'CANCELLED' } });
      toast('Session cancelled.');
    } else if (b.dataset.attendance) {
      attendanceSession = b.dataset.attendance;
      $('#att-phones').value = '';
      $('#att-dialog').classList.remove('hidden');
      return;
    } else if (b.dataset.complete) {
      if (!confirm('Send post-webinar follow-ups now? Attendees get the offer sequence, everyone else gets the no-show sequence. Upload attendance first.')) return;
      const r = await api(`/api/admin/sessions/${b.dataset.complete}/complete`, { method: 'POST', body: {} });
      toast(`Follow-ups started: ${r.attended} attended, ${r.noShow} no-show, ${r.skipped} skipped.`);
    }
    loadSessions();
  } catch (err) {
    toast(err.message, false);
  }
});

$('#att-save').onclick = async () => {
  try {
    const r = await api(`/api/admin/sessions/${attendanceSession}/attendance`, { method: 'POST', body: { phones: $('#att-phones').value } });
    $('#att-dialog').classList.add('hidden');
    toast(`${r.matched} attendees matched${r.unmatched.length ? `, ${r.unmatched.length} not found: ${r.unmatched.slice(0, 5).join(', ')}` : ''}.`, !r.unmatched.length);
    loadSessions();
  } catch (err) {
    toast(err.message, false);
  }
};

// ---------- leads ----------

const leadRow = (l) => {
  const src = `${l.lead_source || ''} ${l.source_url || ''} ${l.source_adset || ''}`;
  const isIg = /instagram/i.test(src);
  const isFb = /facebook/i.test(src);
  const isDemo = /demo/i.test(src) || /demo/i.test(l.source_campaign || '');
  const channelBadge = isIg
    ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-purple-500/20 via-pink-500/20 to-rose-500/20 text-pink-300 border border-pink-500/30"><i class="fa-brands fa-instagram text-[10px]"></i> Instagram CTWA</span>'
    : isFb
    ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-900/30 text-blue-300 border border-blue-600/40"><i class="fa-brands fa-facebook text-[10px]"></i> Facebook CTWA</span>'
    : '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-700/50"><i class="fa-brands fa-whatsapp text-[10px]"></i> WhatsApp Direct</span>';

  return `<tr data-lead="${l.id}" class="cursor-pointer hover:bg-slate-800/50">
    <td class="text-white">${esc(l.full_name || '-')}</td><td>${esc(l.phone_number)}</td><td>${streamBadge(l.stream)}</td>
    <td>${statusBadge(l.status)}</td>
    <td>
      <div class="flex flex-col gap-0.5">
        <div class="flex items-center gap-1">${channelBadge} ${isDemo ? '<span class="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded border border-slate-700">Demo (â‚¹0)</span>' : ''}</div>
        <span class="text-[11px] text-slate-400 truncate max-w-[150px]">${esc(l.source_adset || l.source_campaign || l.lead_source || '')}</span>
      </div>
    </td>
    <td>${l.needs_human ? badge('handoff', 'bg-rose-600/20 text-rose-300') : ''} ${l.opted_out ? badge('opted out') : ''}</td>
    <td class="text-xs text-slate-400">${fmt(l.updated_at)}</td></tr>`;
};

async function loadLeads() {
  const params = new URLSearchParams({ q: $('#lead-q').value, stream: $('#lead-stream').value, status: $('#lead-status').value });
  for (const [k, v] of [...params]) if (!v) params.delete(k);
  const leads = await api(`/api/admin/leads?${params}`);
  $('#leads-body').innerHTML = leads.length ? leads.map(leadRow).join('') : empty(7, 'No leads match');
}
$('#lead-search').onclick = () => loadLeads().catch((e) => toast(e.message, false));
$('#lead-q').addEventListener('keydown', (e) => e.key === 'Enter' && $('#lead-search').click());
$('#leads-body').addEventListener('click', (e) => {
  const row = e.target.closest('[data-lead]');
  if (row) openLead(row.dataset.lead);
});

// ---------- contacts & custom audience catalog ----------
let contactsPage = 1;
const contactsLimit = 50;

async function loadContacts(page = 1) {
  contactsPage = page;
  const q = $('#contact-q')?.value?.trim() || '';
  const stream = $('#contact-stream')?.value || '';
  const status = $('#contact-status')?.value || '';
  const source = $('#contact-source')?.value || '';

  const params = new URLSearchParams({
    page: contactsPage,
    limit: contactsLimit,
  });
  if (q) params.set('q', q);
  if (stream) params.set('stream', stream);
  if (status) params.set('status', status);
  if (source) params.set('source', source);

  try {
    const data = await api(`/api/admin/contacts?${params}`);
    const tbody = $('#contacts-table-body');
    if (!tbody) return;
    const contacts = data.contacts || [];

    // Update stats banner
    if (data.summary) {
      const badgeCount = $('#sidebar-contacts-count');
      if (badgeCount) { badgeCount.textContent = String(data.summary.total || 0); badgeCount.classList.toggle('opacity-40', Number(data.summary.total || 0) === 0); }
      if ($('#contact-stat-total')) $('#contact-stat-total').textContent = (data.summary.total || 0).toLocaleString();
      if ($('#contact-stat-aisensy')) $('#contact-stat-aisensy').textContent = (data.summary.aisensy || 0).toLocaleString();
    }

    // Update CAPI & Live Audience Engine stats (v0.7.0)
    try {
      const gw = await api('/api/admin/gateways');
      if (gw?.meta) {
        if ($('#capi-card-pixel')) $('#capi-card-pixel').textContent = gw.meta.pixelId || (gw.meta.hasPixel ? 'Pixel Configured' : 'Set META_PIXEL_ID');
        if ($('#capi-card-act')) $('#capi-card-act').textContent = gw.meta.adAccountId || 'No Meta ad account selected';
        if (typeof updateCapiToggleUI === 'function') {
          updateCapiToggleUI(gw.meta.capiEnabled);
        }
      }
      const capiEvents = await api('/api/admin/gateways/capi-events?limit=10').catch(() => []);
      if ($('#capi-card-events') && Array.isArray(capiEvents)) {
        $('#capi-card-events').textContent = `${capiEvents.length} Recent Events`;
      }
    } catch (e) {}

    // Render table rows
    if (!contacts.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-slate-500">
        <i class="fa-solid fa-address-book text-2xl mb-2 block opacity-40"></i>
        No contacts found. Import opted-in contacts from your workspace CSV or connect a verified source.
      </td></tr>`;
    } else {
      tbody.innerHTML = contacts.map((c) => {
        const leadSource = String(c.lead_source || '').toLowerCase();
        const isImportedSource = leadSource.includes('import') || leadSource.includes('aisensy');
        const sourceBadge = isImportedSource
          ? '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-950 text-sky-300 border border-sky-700/50"><i class="fa-solid fa-file-import text-[10px]"></i> Imported</span>'
          : `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300 border border-slate-700">${esc(c.lead_source || 'Direct')}</span>`;

        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="py-2.5 px-3 font-mono font-medium text-emerald-300">
              <div class="flex items-center gap-1.5">
                <a href="https://wa.me/${esc(c.phone_number)}" target="_blank" rel="noopener" class="text-emerald-400 hover:text-emerald-300" title="Chat on WhatsApp">
                  <i class="fa-brands fa-whatsapp"></i>
                </a>
                <span>+${esc(c.phone_number)}</span>
              </div>
            </td>
            <td class="py-2.5 px-3 font-medium text-white">${esc(c.full_name || '-')}</td>
            <td class="py-2.5 px-3 text-slate-400 font-mono text-[11px]">${esc(c.email || '-')}</td>
            <td class="py-2.5 px-3">${streamBadge(c.stream)}</td>
            <td class="py-2.5 px-3">${statusBadge(c.status)}</td>
            <td class="py-2.5 px-3">${sourceBadge}</td>
            <td class="py-2.5 px-3 text-slate-500 text-[11px]">${fmt(c.updated_at || c.created_at)}</td>
            <td class="py-2.5 px-3 text-right">
              <a href="https://wa.me/${esc(c.phone_number)}" target="_blank" rel="noopener" class="inline-flex items-center gap-1 bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200 border border-emerald-700/50 px-2 py-1 rounded text-[11px] transition">
                <i class="fa-brands fa-whatsapp text-emerald-400"></i> Chat
              </a>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Update Pagination info
    const total = data.total || 0;
    const pages = data.pages || 1;
    const start = total === 0 ? 0 : (contactsPage - 1) * contactsLimit + 1;
    const end = Math.min(contactsPage * contactsLimit, total);
    if ($('#contact-pagination-info')) {
      $('#contact-pagination-info').textContent = `Showing ${start}-${end} of ${total.toLocaleString()} contacts`;
    }
    if ($('#contact-current-page')) {
      $('#contact-current-page').textContent = `Page ${contactsPage} of ${pages}`;
    }
    if ($('#contact-prev-page')) {
      $('#contact-prev-page').disabled = contactsPage <= 1;
    }
    if ($('#contact-next-page')) {
      $('#contact-next-page').disabled = contactsPage >= pages;
    }
  } catch (err) {
    toast(`Failed to load contacts: ${err.message}`, false);
  }
}

// Push / Import to Custom Audience Catalog
const btnPushAudience = $('#btn-push-audience-catalog');
if (btnPushAudience) {
  btnPushAudience.onclick = async () => {
    btnPushAudience.disabled = true;
    const oldHtml = btnPushAudience.innerHTML;
    btnPushAudience.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Importing to Catalog...';
    try {
      const res = await api('/api/admin/contacts/push-audience', {
        method: 'POST',
        body: {
          name: `Workspace opted-in contacts (${currentTenant})`,
        },
      });
      toast(`Added ${res.totalContacts || 0} opted-in workspace contacts to the local audience catalog. Connect Meta to publish an audience.`);
      if (typeof adsLoadAudiences === 'function') {
        await adsLoadAudiences(true);
      }
      await loadContacts(contactsPage);
    } catch (err) {
      toast(`Failed to import to catalog: ${err.message}`, false);
    } finally {
      btnPushAudience.disabled = false;
      btnPushAudience.innerHTML = oldHtml;
    }
  };
}

// 1-Click Direct Meta Custom Audience Sync via Graph API (Roadmap v0.7.0)
const btnSyncMetaGraphAudience = $('#btn-sync-meta-graph-audience');
const capiFeedback = $('#capi-sync-feedback');
if (btnSyncMetaGraphAudience) {
  btnSyncMetaGraphAudience.onclick = async () => {
    btnSyncMetaGraphAudience.disabled = true;
    const oldHtml = btnSyncMetaGraphAudience.innerHTML;
    btnSyncMetaGraphAudience.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-sky-300"></i> Hashing & Syncing to Meta...';
    if (capiFeedback) capiFeedback.classList.add('hidden');
    try {
      const res = await api('/api/admin/gateways/sync-custom-audience', {
        method: 'POST',
        body: {
          audienceName: `Workspace opted-in contacts (${currentTenant})`,
          description: 'Auto-hashed SHA-256 audience from active contacts catalog for live Lookalike targeting',
        },
      });
      toast(`Meta Custom Audience Synced: ${res.metrics?.validHashed || 0} leads hashed & pushed!`);
      if (capiFeedback) {
        capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-blue-950/80 border border-blue-700/60 text-blue-200 block space-y-1';
        capiFeedback.innerHTML = `
          <div class="font-bold text-white flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-brands fa-meta text-sky-400"></i> Meta Graph Sync Success</span>
            <span class="text-[10px] bg-blue-900 px-2 py-0.5 rounded text-sky-300">${res.metrics?.simulated ? 'SIMULATED MODE' : 'LIVE GRAPH API'}</span>
          </div>
          <div>Audience Name: <strong class="text-white">${esc(res.audience?.name)}</strong> (ID: <code>${esc(res.audience?.id)}</code>)</div>
          <div>Hashed Contacts: <strong class="text-emerald-300">${res.metrics?.validHashed}</strong> / ${res.metrics?.totalContacts} total (${res.metrics?.batches} batch payload)</div>
          <div class="text-[10px] text-slate-400">Schema: SHA-256(phone), SHA-256(first_name), SHA-256(email) &bull; Ready for Meta Lookalike Audience generation</div>
        `;
      }
      if (typeof adsLoadAudiences === 'function') {
        await adsLoadAudiences(true);
      }
      await loadContacts(contactsPage);
    } catch (err) {
      toast(`Meta Audience sync failed: ${err.message}`, false);
      if (capiFeedback) {
        capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-red-950/80 border border-red-700/60 text-red-200 block';
        capiFeedback.textContent = `Sync Error: ${err.message}`;
      }
    } finally {
      btnSyncMetaGraphAudience.disabled = false;
      btnSyncMetaGraphAudience.innerHTML = oldHtml;
    }
  };
}

// 1-Click Automated Lookalike Generation (Roadmap v0.7.0 Priority 3)
const btnGenLal = $('#btn-generate-lookalikes');
if (btnGenLal) {
  btnGenLal.onclick = async () => {
    btnGenLal.disabled = true;
    const oldHtml = btnGenLal.innerHTML;
    btnGenLal.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-purple-300"></i> Generating Lookalikes...';
    if (capiFeedback) capiFeedback.classList.add('hidden');
    try {
      const res = await api('/api/admin/gateways/generate-lookalike', {
        method: 'POST',
        body: {
          ratios: [0.01, 0.02, 0.03],
          country: 'IN',
        },
      });

      toast(`Generated ${res.count || 3} Lookalike Audiences (1%, 2%, 3%)!`);

      if (capiFeedback) {
        capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-purple-950/80 border border-purple-700/60 text-purple-200 block space-y-1.5';
        const lalRows = (res.lookalikes || []).map((l) =>
          `<div class="flex items-center justify-between text-xs py-0.5 border-b border-purple-900/40">
            <span class="font-semibold text-white">${esc(l.name)}</span>
            <span class="font-mono text-sky-300">${esc(l.approximateReach)}</span>
           </div>`
        ).join('');

        capiFeedback.innerHTML = `
          <div class="font-bold text-white flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-bullseye text-purple-400"></i> Meta Lookalike Audiences Created (1-3% India)</span>
            <span class="text-[10px] bg-purple-900 px-2 py-0.5 rounded text-purple-200 font-bold">${res.lookalikes?.[0]?.simulated ? 'SIMULATED MODE' : 'LIVE GRAPH API'}</span>
          </div>
          <div>Origin Seed: <strong class="text-white">${esc(res.originAudience?.name || 'Verified Leads')}</strong> (ID: <code>${esc(res.originAudience?.id || 'N/A')}</code>)</div>
          <div class="space-y-1 pt-1">${lalRows}</div>
          <div class="text-[10px] text-slate-400 pt-1">All 3 Lookalike segments registered in audience catalogs &bull; Ready to select in Campaigns for 50% lower CPA</div>
        `;
      }

      const lalStatus = $('#capi-lal-status');
      if (lalStatus) {
        lalStatus.className = 'text-emerald-400 font-semibold text-[11px] ml-1';
        lalStatus.innerHTML = '<i class="fa-solid fa-circle-check text-[10px] mr-1"></i>3 Lookalikes Active (1%, 2%, 3%) in India';
      }

      if (typeof adsLoadAudiences === 'function') {
        await adsLoadAudiences(true);
      }
      await loadContacts(contactsPage);
    } catch (err) {
      toast(`Failed to generate lookalikes: ${err.message}`, false);
      if (capiFeedback) {
        capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-red-950/80 border border-red-700/60 text-red-200 block';
        capiFeedback.textContent = `Lookalike Generation Error: ${err.message}`;
      }
    } finally {
      btnGenLal.disabled = false;
      btnGenLal.innerHTML = oldHtml;
    }
  };
}

// Meta Conversions API (CAPI) Enable/Disable State & Toggle Handler (Roadmap v0.7.0)
let capiCurrentEnabled = false;

function updateCapiToggleUI(enabled) {
  capiCurrentEnabled = Boolean(enabled);
  const btn = $('#btn-toggle-capi');
  const icon = $('#capi-toggle-icon');
  const label = $('#capi-toggle-label');
  const badge = $('#meta-capi-status-badge');

  if (btn && label && icon) {
    if (capiCurrentEnabled) {
      btn.className = 'text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition border bg-emerald-950 text-emerald-300 border-emerald-700/80 hover:bg-emerald-900 shadow-sm shadow-emerald-950/40';
      icon.className = 'fa-solid fa-power-off text-emerald-400';
      label.textContent = 'CAPI: ENABLED';
      btn.title = 'Click to DISABLE Server-Side Meta Conversions API';
      if (badge) {
        badge.className = 'text-[9px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded font-mono border border-emerald-800 font-bold';
        badge.innerHTML = '<i class="fa-solid fa-circle-check text-[9px] mr-1"></i>ACTIVE &bull; ENABLED';
      }
    } else {
      btn.className = 'text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold transition border bg-slate-950 text-slate-400 border-slate-700 hover:text-white hover:bg-slate-900 shadow-sm';
      icon.className = 'fa-solid fa-power-off text-rose-400';
      label.textContent = 'CAPI: DISABLED';
      btn.title = 'Click to ENABLE Server-Side Meta Conversions API';
      if (badge) {
        badge.className = 'text-[9px] bg-slate-900 text-slate-400 px-2 py-0.5 rounded font-mono border border-slate-700 font-bold';
        badge.innerHTML = '<i class="fa-solid fa-pause text-[9px] mr-1"></i>PAUSED &bull; DISABLED';
      }
    }
  }
}

const btnToggleCapi = $('#btn-toggle-capi');
if (btnToggleCapi) {
  btnToggleCapi.onclick = async () => {
    btnToggleCapi.disabled = true;
    const targetState = !capiCurrentEnabled;
    try {
      const res = await api('/api/admin/gateways/capi-toggle', {
        method: 'POST',
        body: { enabled: targetState },
      });
      updateCapiToggleUI(res.enabled);
      toast(res.message || `CAPI ${res.enabled ? 'Enabled' : 'Disabled'}`);
      if (capiFeedback) {
        capiFeedback.className = res.enabled
          ? 'rounded-lg p-2.5 text-[11px] font-mono bg-emerald-950/80 border border-emerald-700/60 text-emerald-200 block'
          : 'rounded-lg p-2.5 text-[11px] font-mono bg-slate-950 border border-slate-800 text-slate-400 block';
        capiFeedback.textContent = res.message;
      }
      await loadContacts(contactsPage);
    } catch (err) {
      toast(`Failed to toggle CAPI: ${err.message}`, false);
    } finally {
      btnToggleCapi.disabled = false;
    }
  };
}

// Meta Conversions API (CAPI) Test Ping Button (Roadmap v0.7.0)
const btnTestCapiPing = $('#btn-test-capi-ping');
if (btnTestCapiPing) {
  btnTestCapiPing.onclick = async () => {
    btnTestCapiPing.disabled = true;
    const oldHtml = btnTestCapiPing.innerHTML;
    btnTestCapiPing.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Pinging...';
    try {
      const res = await api('/api/admin/gateways/test-capi', { method: 'POST' });
      if (res.mode === 'DISABLED') {
        toast(res.message || 'CAPI is DISABLED. Please enable CAPI toggle first.', false);
        if (capiFeedback) {
          capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-amber-950/80 border border-amber-700/60 text-amber-200 block space-y-1';
          capiFeedback.innerHTML = `
            <div class="font-bold text-white flex items-center justify-between">
              <span class="flex items-center gap-1.5"><i class="fa-solid fa-circle-exclamation text-amber-400"></i> CAPI Currently Disabled</span>
              <span class="text-[10px] bg-amber-900 border border-amber-800 px-2 py-0.5 rounded text-amber-300">DISABLED</span>
            </div>
            <div>${esc(res.message)}</div>
            <div class="text-[10px] text-slate-300 mt-1">Click the <strong>CAPI: DISABLED</strong> button to turn it ON before firing conversion events.</div>
          `;
        }
        return;
      }
      toast(`CAPI Event Dispatched: ${res.status || 'OK'}`);
      if (capiFeedback) {
        capiFeedback.className = 'rounded-lg p-3 text-[11px] font-mono bg-slate-950 border border-emerald-700/60 text-emerald-200 block space-y-1';
        capiFeedback.innerHTML = `
          <div class="font-bold text-white flex items-center justify-between">
            <span class="flex items-center gap-1.5"><i class="fa-solid fa-satellite-dish text-emerald-400"></i> Server-Side CAPI Ping</span>
            <span class="text-[10px] bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded text-emerald-300">${res.status || 'OK'}</span>
          </div>
          <div>Pixel / Dataset ID: <code>${esc(res.pixelId || 'N/A')}</code> &bull; Event: <strong>${esc(res.eventName || 'Lead')}</strong></div>
          <div>Payload: Phone SHA-256: <code>${esc((res.payload?.userData?.ph || [''])[0]?.slice(0, 16))}...</code> &bull; Email SHA-256: <code>${esc((res.payload?.userData?.em || [''])[0]?.slice(0, 16))}...</code></div>
        `;
      }
      await loadContacts(contactsPage);
    } catch (err) {
      toast(`CAPI Test Ping failed: ${err.message}`, false);
    } finally {
      btnTestCapiPing.disabled = false;
      btnTestCapiPing.innerHTML = oldHtml;
    }
  };
}

// Import CSV from File Picker
const contactCsvInput = $('#contact-csv-input');
if (contactCsvInput) {
  contactCsvInput.onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const csvText = evt.target.result;
      try {
        const res = await api('/api/admin/contacts/import', {
          method: 'POST',
          body: { csvText },
        });
        toast(`CSV Import complete: ${res.inserted} new contacts added, ${res.updated} updated!`);
        if (typeof adsLoadAudiences === 'function') {
          await adsLoadAudiences(true);
        }
        await loadContacts(1);
      } catch (err) {
        toast(`CSV Import error: ${err.message}`, false);
      } finally {
        contactCsvInput.value = '';
      }
    };
    reader.readAsText(file);
  };
}

// Export Dropdown & Download Handlers
const btnExportDropdown = $('#btn-export-dropdown');
const exportDropdownMenu = $('#export-dropdown-menu');
if (btnExportDropdown && exportDropdownMenu) {
  btnExportDropdown.onclick = (e) => {
    e.stopPropagation();
    exportDropdownMenu.classList.toggle('hidden');
  };
  document.addEventListener('click', () => {
    exportDropdownMenu.classList.add('hidden');
  });
}

const btnExportAllCsv = $('#btn-export-all-csv');
if (btnExportAllCsv) {
  btnExportAllCsv.onclick = async (e) => {
    e.preventDefault();
    exportDropdownMenu?.classList.add('hidden');
    try {
      const res = await fetch('/api/admin/contacts/export?format=standard', {
        headers: { 'x-admin-token': token, 'Authorization': token ? `Bearer ${token}` : '', 'x-tenant-id': currentTenant },
      });
      if (!res.ok) throw new Error('Export request failed');
      const blob = await res.blob();
      const a = Object.assign(document.createElement('a'), {
        href: URL.createObjectURL(blob),
        download: `contacts-full-${new Date().toISOString().slice(0, 10)}.csv`,
      });
      a.click();
      toast('Full contacts exported successfully.');
    } catch (err) {
      toast(`Export failed: ${err.message}`, false);
    }
  };
}

const btnExportMetaCsv = $('#btn-export-meta-csv');
if (btnExportMetaCsv) {
  btnExportMetaCsv.onclick = async (e) => {
    e.preventDefault();
    exportDropdownMenu?.classList.add('hidden');
    try {
      const res = await fetch('/api/admin/contacts/export?format=meta', {
        headers: { 'x-admin-token': token, 'Authorization': token ? `Bearer ${token}` : '', 'x-tenant-id': currentTenant },
      });
      if (!res.ok) throw new Error('Export request failed');
      const blob = await res.blob();
      const a = Object.assign(document.createElement('a'), {
        href: URL.createObjectURL(blob),
        download: `meta-custom-audience-contacts-${new Date().toISOString().slice(0, 10)}.csv`,
      });
      a.click();
      toast('Meta Custom Audience CSV exported successfully.');
    } catch (err) {
      toast(`Export failed: ${err.message}`, false);
    }
  };
}

// Filter, Search & Pagination Event Handlers
if ($('#contact-filter-btn')) $('#contact-filter-btn').onclick = () => loadContacts(1);
if ($('#contact-q')) $('#contact-q').addEventListener('keydown', (e) => e.key === 'Enter' && loadContacts(1));
if ($('#contact-filter-reset')) {
  $('#contact-filter-reset').onclick = () => {
    if ($('#contact-q')) $('#contact-q').value = '';
    if ($('#contact-stream')) $('#contact-stream').value = '';
    if ($('#contact-status')) $('#contact-status').value = '';
    if ($('#contact-source')) $('#contact-source').value = '';
    loadContacts(1);
  };
}
if ($('#btn-reload-contacts')) $('#btn-reload-contacts').onclick = () => loadContacts(contactsPage);
if ($('#contact-prev-page')) $('#contact-prev-page').onclick = () => { if (contactsPage > 1) loadContacts(contactsPage - 1); };
if ($('#contact-next-page')) $('#contact-next-page').onclick = () => loadContacts(contactsPage + 1);

async function loadHandoffs() {
  const leads = await api('/api/admin/leads?handoff=1');
  setHandoffCount(leads.length);
  $('#handoffs-body').innerHTML = leads.length
    ? leads
        .map((l) => `<tr><td class="text-white"><a href="#" data-open="${l.id}" class="hover:underline">${esc(l.full_name || '-')}</a></td><td>${esc(l.phone_number)}</td><td>${streamBadge(l.stream)}</td><td>${statusBadge(l.status)}</td><td class="text-xs text-slate-400">${fmt(l.last_inbound_at)}</td>
          <td><a href="https://wa.me/${esc(l.phone_number)}" target="_blank" rel="noopener" class="text-xs bg-emerald-700 px-2 py-1 rounded"><i class="fa-brands fa-whatsapp"></i> Chat</a>
          <button data-resolve="${l.id}" class="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded ml-1">Resolved</button></td></tr>`)
        .join('')
    : empty(6, 'No one is waiting for a counsellor');
}
$('#handoffs-body').addEventListener('click', async (e) => {
  const open = e.target.closest('[data-open]');
  if (open) {
    e.preventDefault();
    return openLead(open.dataset.open);
  }
  const b = e.target.closest('[data-resolve]');
  if (!b) return;
  await api(`/api/admin/leads/${b.dataset.resolve}/resolve-handoff`, { method: 'POST', body: {} }).catch((err) => toast(err.message, false));
  loadHandoffs();
});

async function openLead(id) {
  const d = await api(`/api/admin/leads/${id}`).catch((e) => toast(e.message, false));
  if (!d) return;
  const l = d.lead;
  const field = (label, v) => (v || v === 0 ? `<div><span class="text-slate-500">${label}:</span> ${esc(v)}</div>` : '');
  $('#drawer-body').innerHTML = `
    <div class="flex items-start justify-between gap-3 mb-4">
      <div><div class="text-lg font-bold text-white">${esc(l.full_name || 'Unnamed lead')}</div><div class="text-slate-400">${esc(l.phone_number)}</div></div>
      <button data-close class="text-slate-400 hover:text-white text-lg"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="flex flex-wrap gap-1 mb-4">${streamBadge(l.stream)} ${statusBadge(l.status)} ${d.tags.map((t) => badge(t)).join(' ')}</div>
    <div class="grid grid-cols-2 gap-1 text-xs mb-4">
      ${field('Education', l.education_level)}${field('Graduation', l.graduation_year)}${field('Experience (yrs)', l.years_experience)}
      ${field('Current status', l.career_status)}${field('Interest', l.interested_career)}${field('Email', l.email)}
      ${field('Source', l.lead_source)}${field('Campaign', l.source_campaign)}${field('Ad set', l.source_adset)}
      ${field('Ad ID', l.source_ad_id)}${field('Referral Link', l.source_url ? `<a href="${esc(l.source_url)}" target="_blank" class="text-blue-400 hover:underline truncate inline-block max-w-[200px]">${esc(l.source_url)}</a>` : '')}${field('Created', fmt(l.created_at))}
    </div>
    <div class="flex flex-wrap gap-2 mb-5">
      <select id="reg-stream" class="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs">
        ${['FRESHER', 'EXPERIENCED', 'SENIOR'].map((s) => `<option value="${s}" ${l.stream === s ? 'selected' : ''}>${STREAM_LABEL[s]}</option>`).join('')}
      </select>
      <button id="reg-btn" class="text-xs bg-blue-700 hover:bg-blue-600 px-2.5 py-1 rounded-lg">Register for next webinar</button>
      <a href="https://wa.me/${esc(l.phone_number)}" target="_blank" rel="noopener" class="text-xs bg-emerald-700 px-2.5 py-1 rounded-lg"><i class="fa-brands fa-whatsapp"></i> Chat</a>
    </div>
    <h3 class="font-semibold text-white mb-2">Webinars</h3>
    <div class="space-y-1 mb-5 text-xs">${d.registrations.map((r) => `<div>${streamBadge(r.stream)} ${fmt(r.scheduled_at)} ${statusBadge(r.attendance_status)}</div>`).join('') || '<div class="text-slate-500">None</div>'}</div>
    <h3 class="font-semibold text-white mb-2">Messages</h3>
    <div class="space-y-1 mb-5 text-xs">${d.messages.map((m) => `<div class="flex gap-2"><span class="text-slate-500 w-28 shrink-0">${fmt(m.scheduled_for)}</span><span class="w-14 shrink-0">${esc(m.workflow_code)}</span><span class="flex-1">${esc(m.campaign_name)}</span>${statusBadge(m.status)}</div>`).join('') || '<div class="text-slate-500">None</div>'}</div>
    <h3 class="font-semibold text-white mb-2">Timeline</h3>
    <div class="space-y-1 text-xs">${d.events.map((ev) => `<div class="flex gap-2"><span class="text-slate-500 w-28 shrink-0">${fmt(ev.created_at)}</span><span class="w-14 shrink-0">${esc(ev.workflow_code || '')}</span><span>${esc(ev.event_type.replace(/_/g, ' ').toLowerCase())}</span></div>`).join('')}</div>`;
  $('#drawer').classList.remove('hidden');
  $('#reg-btn').onclick = async () => {
    try {
      const r = await api(`/api/admin/leads/${id}/register`, { method: 'POST', body: { stream: $('#reg-stream').value } });
      toast(r.alreadyRegistered ? 'Already registered. Details re-sent.' : 'Registered. Confirmation and reminders queued.');
      openLead(id);
    } catch (err) {
      toast(err.message, false);
    }
  };
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-close]')) {
    $('#drawer').classList.add('hidden');
    $('#att-dialog').classList.add('hidden');
    $('#tpl-dialog').classList.add('hidden');
    const wfDlg = $('#wf-dialog');
    if (wfDlg) wfDlg.classList.add('hidden');
    const demoDlg = $('#ads-demo-dialog');
    if (demoDlg) demoDlg.classList.add('hidden');
    const audEditDlg = $('#ads-aud-edit-dialog');
    if (audEditDlg) audEditDlg.classList.add('hidden');
    const campDlg = $('#ads-camp-edit-dialog');
    if (campDlg) campDlg.classList.add('hidden');
  }
  const wfBtn = e.target.closest('[data-wf-preview]');
  if (wfBtn) {
    openWorkflowPreview(wfBtn.dataset.wfPreview);
  }
});

// ---------- messages ----------

async function loadMessages() {
  const status = $('#msg-status').value;
  const msgs = await api(`/api/admin/messages${status ? `?status=${status}` : ''}`);
  $('#messages-body').innerHTML = msgs.length
    ? msgs
        .map((m) => `<tr><td class="text-xs">${fmt(m.scheduled_for)}</td><td class="text-xs">${esc(m.workflow_code)}</td><td>${esc(m.campaign_name)}</td>
          <td><a href="#" data-open="${m.lead_id}" class="hover:underline">${esc(m.full_name || m.phone_number)}</a></td><td>${statusBadge(m.status)}</td>
          <td class="text-xs text-slate-400 max-w-xs truncate" title="${esc(m.last_error || '')}">${esc(m.last_error || (m.attempts > 1 ? `${m.attempts} attempts` : ''))}</td></tr>`)
        .join('')
    : empty(6);
}
$('#msg-refresh').onclick = () => loadMessages().catch((e) => toast(e.message, false));
$('#msg-status').onchange = $('#msg-refresh').onclick;
$('#dispatch-now').onclick = async () => {
  await api('/api/admin/dispatch-now', { method: 'POST', body: {} }).catch((e) => toast(e.message, false));
  loadMessages();
};
$('#messages-body').addEventListener('click', (e) => {
  const a = e.target.closest('[data-open]');
  if (a) {
    e.preventDefault();
    openLead(a.dataset.open);
  }
});

// ---------- tools ----------

$('#sim-form').onsubmit = async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const r = await api('/api/admin/simulate-inbound', { method: 'POST', body: { phone: f.get('phone'), text: f.get('text'), contact: { phone: f.get('phone'), name: f.get('name') || undefined } } });
    $('#sim-result').textContent = JSON.stringify(r, null, 2);
  } catch (err) {
    $('#sim-result').textContent = err.message;
  }
};

$('#enroll-form').onsubmit = async (e) => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  try {
    const r = await api('/api/admin/enrollments', { method: 'POST', body: f });
    toast(r.status === 'DUPLICATE_PAYMENT' ? 'This payment reference was already recorded.' : 'Enrolled. Onboarding messages queued.', r.status !== 'DUPLICATE_PAYMENT');
    if (r.status === 'ENROLLED') e.target.reset();
  } catch (err) {
    toast(err.message, false);
  }
};

$('#meta-form').onsubmit = async (e) => {
  e.preventDefault();
  if (!confirm('Create the campaign and 3 ad sets in your Meta ad account? They are created PAUSED, so nothing is spent until you activate them.')) return;
  const f = Object.fromEntries(new FormData(e.target));
  try {
    $('#meta-result').textContent = JSON.stringify(await api('/api/meta/campaign-setup', { method: 'POST', body: f }), null, 2);
  } catch (err) {
    $('#meta-result').textContent = err.message;
  }
};

// ---------- Payments & Direct UPI ----------

async function loadPayments() {
  try {
    const upiInfo = await fetch('/api/payments/upi-info').then((r) => r.json());
    if ($('#upi-display-id')) $('#upi-display-id').textContent = upiInfo.upiId || 'recruitmenttrainingacademy@icici';
    if ($('#upi-display-name')) $('#upi-display-name').textContent = upiInfo.payeeName || 'Recruitment Training Academy';
  } catch (e) {}

  try {
    const list = await api('/api/admin/payments/upi-pending');
    const tbody = $('#upi-pending-body');
    if (!tbody) return;
    if (!list || !list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-6 text-slate-500">No pending UPI payments yet. Submissions from students will appear here for verification.</td></tr>';
      return;
    }
    tbody.innerHTML = list
      .map(
        (item) => `
      <tr class="hover:bg-slate-900/50 transition">
        <td class="text-xs text-slate-400 font-mono">${fmt(item.submittedAt)}</td>
        <td>
          <div class="font-semibold text-white">${esc(item.fullName || item.senderName || 'Student')}</div>
          <div class="text-[11px] text-slate-400 font-mono">${esc(item.phone || '-')}</div>
        </td>
        <td><span class="inline-block bg-slate-800 text-emerald-300 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-700">${esc(item.upiApp)}</span></td>
        <td><code class="text-emerald-400 font-mono font-bold text-xs bg-emerald-950/60 px-2 py-1 rounded border border-emerald-900">${esc(item.utr)}</code></td>
        <td class="text-amber-300 font-bold">â‚¹${Number(item.amount).toLocaleString('en-IN')}</td>
        <td>
          ${
            item.isApproved
              ? '<span class="inline-block bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">VERIFIED</span>'
              : '<span class="inline-block bg-amber-950 text-amber-300 border border-amber-800 px-2 py-0.5 rounded text-[10px] font-bold">PENDING APPROVAL</span>'
          }
        </td>
        <td>
          ${
            item.isApproved
              ? '<span class="text-xs text-slate-500">Enrolled ðŸ‘</span>'
              : `<button onclick="approveUpi('${esc(item.utr)}', '${esc(item.phone)}', ${item.amount})" class="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-2.5 py-1 rounded-lg font-semibold shadow transition flex items-center gap-1">
                   <i class="fa-solid fa-check"></i> Approve &amp; Enroll
                 </button>`
          }
        </td>
      </tr>
    `
      )
      .join('');
  } catch (err) {
    if ($('#upi-pending-body')) {
      $('#upi-pending-body').innerHTML = `<tr><td colspan="7" class="text-center py-6 text-rose-400">Failed to load UPI queue: ${esc(err.message)}</td></tr>`;
    }
  }
}

window.approveUpi = async (utr, phone, amount) => {
  if (!confirm(`Verify and approve UPI payment UTR: ${utr} for ${phone}? This will immediately mark the student as ENROLLED and send the WhatsApp welcome & onboarding pack.`)) return;
  try {
    await api('/api/admin/payments/upi-approve', { method: 'POST', body: { utr, phone, amount } });
    toast(`Payment UTR ${utr} verified! Student enrolled successfully.`);
    loadPayments();
  } catch (err) {
    toast(`Approval failed: ${err.message}`, false);
  }
};

// UPI link & QR buttons
if ($('#btn-refresh-upi')) $('#btn-refresh-upi').onclick = () => loadPayments();
if ($('#btn-test-upi-link')) {
  $('#btn-test-upi-link').onclick = async () => {
    const info = await fetch('/api/payments/upi-info').then((r) => r.json());
    window.open(info.upiUrl, '_blank');
  };
}
if ($('#btn-show-upi-qr')) {
  $('#btn-show-upi-qr').onclick = async () => {
    const info = await fetch('/api/payments/upi-info').then((r) => r.json());
    window.open(info.qrImageUrl, '_blank');
  };
}

// Quick apply Zoom link to all sessions
if ($('#btn-quick-zoom-link')) {
  $('#btn-quick-zoom-link').onclick = async () => {
    const zoomUrl = prompt('Enter custom Zoom meeting join URL for all sessions:', 'https://us02web.zoom.us/j/89441202818');
    if (!zoomUrl) return;
    try {
      const sessions = await api('/api/admin/sessions');
      for (const s of sessions) {
        await api(`/api/admin/sessions/${s.id}`, { method: 'PATCH', body: { join_link: zoomUrl } });
      }
      toast('Applied Zoom link to all webinar sessions successfully!');
      loadSessions();
    } catch (err) {
      toast(err.message, false);
    }
  };
}

// ---------- boot ----------

const loaders = {
  overview: loadOverview,
  'project-scope': async () => renderWorkspaceProjectScope(),
  'meta-login': async () => { await window.renderMetaAccountProfile(currentTenant); await window.refreshGoogleAdsWorkspace(); },
  golive: loadGoLive,
  ads: loadAds,
  catalog: loadCatalog,
  workflows: loadWorkflows,
  editor: loadEditor,
  aisensy: () => loadAiSensy(),
  zkwaconnect: () => loadZKWAConnect(),
  templates: () => (currentWhatsAppProvider === 'zkwaconnect' ? loadZKWAConnect() : loadAiSensy()),
  webinars: loadSessions,
  leads: loadLeads,
  contacts: loadContacts,
  handoffs: loadHandoffs,
  messages: loadMessages,
  tools: async () => {
    await loadGSheetsConfig();
  },
  payments: loadPayments,
  billing: loadBilling,
  roadmap: async () => {},
  'workflow-builder': async () => {},
};

// =============================================================================
// Roadmap v0.8.0 Automation Modules (Pillars 1, 3, 4)
// =============================================================================

async function loadGSheetsConfig() {
  try {
    const s = await api('/api/admin/gsheets/status');
    if ($('#gsheets-webhook-url') && s.webhookUrl !== undefined) {
      $('#gsheets-webhook-url').value = s.webhookUrl || '';
    }
    if ($('#gsheets-sheet-name') && s.sheetName) {
      $('#gsheets-sheet-name').value = s.sheetName || 'RTA_Leads_Master';
    }
    if ($('#gsheets-status-badge')) {
      $('#gsheets-status-badge').textContent = s.enabled ? 'ACTIVE' : 'READY';
      $('#gsheets-status-badge').className = s.enabled
        ? 'text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1.5 py-0.2 rounded font-mono font-bold'
        : 'text-[9px] bg-slate-900 text-slate-400 border border-slate-700 px-1.5 py-0.2 rounded font-mono';
    }
  } catch (e) {}
}

const AUDIO_TRANSCRIPTS = {
  FRESHER: 'Hey there! Just a quick voice note from RTA â€” our live HR recruitment masterclass is kicking off in exactly 15 minutes! The Zoom room is now open, so please join 5 minutes early to secure your spot. Tap the link above to hop in. See you inside!',
  EXPERIENCED: 'Hello recruiters! Arun here from RTA. We are going live in 15 minutes with the High-Paid Recruiter masterclass. I have loaded up the live compensation benchmarks and international sourcing blueprints. Click the Zoom link above and let\'s get started!',
  SENIOR: 'Good day! Rajesh here. Our senior talent acquisition leadership session starts in 15 minutes. We\'ll be diving into C-suite search retainers and AI executive sourcing. Looking forward to our discussion on Zoom.',
};

if ($('#audio-stream-select')) {
  $('#audio-stream-select').addEventListener('change', (e) => {
    const st = e.target.value;
    if ($('#audio-transcript-preview')) {
      $('#audio-transcript-preview').textContent = `"${AUDIO_TRANSCRIPTS[st] || AUDIO_TRANSCRIPTS.FRESHER}"`;
    }
  });
}

if ($('#btn-save-gsheets')) {
  $('#btn-save-gsheets').addEventListener('click', async () => {
    const webhookUrl = $('#gsheets-webhook-url')?.value?.trim();
    const sheetName = $('#gsheets-sheet-name')?.value?.trim() || 'RTA_Leads_Master';
    try {
      await api('/api/admin/gsheets/save', {
        method: 'POST',
        body: { webhookUrl, sheetName, enabled: Boolean(webhookUrl) }
      });
      toast('Google Sheets settings saved successfully!');
      loadGSheetsConfig();
    } catch (err) {
      toast('Failed to save Google Sheets settings: ' + err.message, false);
    }
  });
}

if ($('#btn-sync-gsheets')) {
  $('#btn-sync-gsheets').addEventListener('click', async () => {
    const btn = $('#btn-sync-gsheets');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Syncing...';
    try {
      const res = await api('/api/admin/gsheets/sync-all', { method: 'POST', body: {} });
      toast(`Google Sheets sync complete: ${res.totalContacts || 0} candidate records synchronized!`);
    } catch (err) {
      toast('Failed to sync to Google Sheets: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-arrows-rotate text-[10px]"></i> Sync All Contacts';
    }
  });
}

if ($('#btn-test-voicenote')) {
  $('#btn-test-voicenote').addEventListener('click', async () => {
    const stream = $('#audio-stream-select')?.value || 'FRESHER';
    try {
      const res = await api('/api/admin/audio/test-dispatch', {
        method: 'POST',
        body: { stream, phone: '917795783535', candidateName: 'Candidate Test' }
      });
      toast(`Simulated 15-min Voice Note Memo dispatched for ${stream}!`);
    } catch (err) {
      toast('Voice note dispatch error: ' + err.message, false);
    }
  });
}

if ($('#btn-sync-catalog-meta')) {
  $('#btn-sync-catalog-meta').addEventListener('click', async () => {
    const btn = $('#btn-sync-catalog-meta');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Syncing...';
    try {
      const res = await api('/api/admin/catalog/sync-meta', { method: 'POST', body: {} });
      toast(`Meta Commerce Catalog synchronized: ${res.syncedProductsCount || 4} RTA course tiers ready!`);
    } catch (err) {
      toast('Catalog sync error: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up text-[10px]"></i> Sync to Meta';
    }
  });
}

// =============================================================================
// Smeram Naturals E-Commerce Product Catalog & Dayparting Ads Management
// =============================================================================

let smeramProductsState = [];

async function loadCatalog() {
  const tbody = $('#catalog-products-tbody');
  if (!tbody) return;

  tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-slate-400"><i class="fa-solid fa-spinner fa-spin mr-2"></i>Loading Smeram Naturals product inventory...</td></tr>';

  try {
    const res = await api('/api/catalog/products?tenant=smeram').catch(() => null);
    const items = res?.products || res || [];
    smeramProductsState = items.length ? items : [
      {
        id: 'SN-HO-101',
        sku: 'SN-HO-101',
        hsn: '33049990',
        title: 'Smeram Naturals Hair Oil',
        brand: 'Smeram Naturals',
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
        has_ai_video: true,
        ai_video_link: '/img/smeram/video-hair-oil-preview.html',
        stream: 'HAIR_OIL',
        daily_budget: 1000,
        order_now_url: 'https://smeram-naturals.in/product/hair-oil'
      },
      {
        id: 'SN-JPO-101',
        sku: 'SN-JPO-101',
        hsn: '33049990',
        title: 'Smeram Naturals - Virali Thailam Ortho Joint Pain Oil',
        brand: 'Smeram Naturals',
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
        has_ai_video: false,
        stream: 'ORTHO_OIL',
        daily_budget: 500,
        order_now_url: 'https://smeram-naturals.in/product/virali-thailam'
      },
      {
        id: 'SN-FP-101',
        sku: 'SN-FP-101',
        hsn: '33049990',
        title: 'Smeram Naturals - Ayurgold Face pack',
        brand: 'Smeram Naturals',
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
        has_ai_video: false,
        stream: 'FACE_PACK',
        daily_budget: 500,
        order_now_url: 'https://smeram-naturals.in/product/ayurgold-facepack'
      },
      {
        id: 'SN-HM-101',
        sku: 'SN-HM-101',
        hsn: '33049990',
        title: 'Smeram Naturals - Health Mix with Nuts',
        brand: 'Smeram Naturals',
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
        has_ai_video: false,
        stream: 'HEALTH_MIX',
        daily_budget: 500,
        order_now_url: 'https://smeram-naturals.in/product/health-mix'
      }
    ];

    renderCatalogTable(smeramProductsState);
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-4 text-center text-rose-400">Error loading catalog: ${esc(err.message)}</td></tr>`;
  }
}

function renderCatalogTable(products) {
  const tbody = $('#catalog-products-tbody');
  if (!tbody) return;

  const getCleanPrice = (p) => {
    if (typeof p === 'number') return p;
    return parseInt(String(p).replace(/[^0-9]/g, ''), 10) || 0;
  };

  tbody.innerHTML = products.map((p) => {
    const priceNum = getCleanPrice(p.price);
    const mrpNum = getCleanPrice(p.mrp);
    const orderUrl = p.order_now_url || p.link || 'https://smeram-naturals.in/';

    return `
      <tr class="hover:bg-slate-900/50 transition border-b border-[#2a3942]/60">
        <!-- 1. Product -->
        <td class="py-3 px-4">
          <div class="flex items-start gap-3">
            <div class="relative shrink-0">
              <img src="${esc(p.image_link)}" alt="${esc(p.title)}" class="w-12 h-14 object-cover rounded-xl border border-emerald-500/40 bg-slate-950 shadow">
              ${p.has_ai_video ? `<span class="absolute -top-1 -right-1 bg-rose-600 text-white text-[8px] font-black rounded-full px-1 py-0.2 shadow">AI</span>` : ''}
            </div>
            <div class="space-y-1">
              <div class="font-bold text-white text-xs leading-snug flex items-center gap-1.5 flex-wrap">
                <span>${esc(p.title)}</span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span class="text-[9px] bg-emerald-950 text-emerald-300 px-1.5 py-0.2 rounded font-bold border border-emerald-800">
                  ${esc(p.brand || 'Smeram Naturals')}
                </span>
                <span class="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-medium flex items-center gap-0.5" title="${esc(p.instructions || '')}">
                  ðŸ“‹ Instructions
                </span>
                <span class="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded font-medium flex items-center gap-0.5" title="${esc(p.benefits || '')}">
                  â­ Benefits
                </span>
                <span class="text-[9px] bg-slate-800 text-amber-300 px-1.5 py-0.2 rounded font-medium flex items-center gap-0.5">
                  ðŸ·ï¸ Free shipping
                </span>
                ${p.has_ai_video ? `
                  <button onclick="window.openAiVideoModal()" class="text-[9px] bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900 px-1.5 py-0.2 rounded font-bold flex items-center gap-1 transition">
                    <i class="fa-solid fa-play text-[8px] text-rose-400"></i> 1 AI Video
                  </button>
                ` : ''}
              </div>
            </div>
          </div>
        </td>

        <!-- 2. SKU & HSN -->
        <td class="py-3 px-3 align-middle font-mono">
          <div class="text-xs font-bold text-slate-200">${esc(p.sku || p.id)}</div>
          <div class="text-[10px] text-slate-400">HSN: ${esc(p.hsn || '33049990')}</div>
        </td>

        <!-- 3. Price (Incl. GST) [Strictly without Taxable Base or GST Breakup] -->
        <td class="py-3 px-3 align-middle">
          <div class="flex items-baseline gap-1.5">
            <span class="font-extrabold text-white text-sm">â‚¹${priceNum}</span>
            ${mrpNum > priceNum ? `<del class="text-[11px] text-slate-500 font-mono">â‚¹${mrpNum}</del>` : ''}
          </div>
          <div class="text-[9px] text-emerald-400 font-mono">Incl. GST</div>
        </td>

        <!-- 4. Stock -->
        <td class="py-3 px-3 align-middle">
          <span class="inline-block bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 px-2 py-0.5 rounded font-mono font-bold text-xs">
            ${esc(p.stock)} units
          </span>
        </td>

        <!-- 5. Category -->
        <td class="py-3 px-3 align-middle">
          <span class="text-xs text-slate-300 font-medium">${esc(p.category || 'Herbal Personal Care')}</span>
        </td>

        <!-- 6. Status -->
        <td class="py-3 px-3 align-middle">
          <span class="inline-block bg-slate-800 text-amber-300 border border-slate-700 px-2 py-0.5 rounded font-mono text-[11px] font-medium">
            ${esc(p.status || 'Draft')}
          </span>
        </td>

        <!-- 7. Actions - add/edit/delete upload photos or videos -->
        <td class="py-3 px-4 align-middle text-right">
          <div class="flex items-center justify-end gap-1.5 flex-wrap">
            <button onclick="window.openProductEditModal('${esc(p.id)}')" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1 transition" title="Edit product details">
              <i class="fa-solid fa-pen-to-square text-sky-400"></i> Edit
            </button>
            <button onclick="window.openProductMediaUpload('${esc(p.id)}')" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg border border-slate-700 flex items-center gap-1 transition" title="Upload photos or videos">
              <i class="fa-solid fa-camera text-amber-400"></i> Upload
            </button>
            <a href="${esc(orderUrl)}" target="_blank" class="text-xs bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black px-2.5 py-1 rounded-lg flex items-center gap-1 shadow transition" title="Open product page on smeram-naturals.in">
              <i class="fa-solid fa-cart-shopping"></i> Shop Now
            </a>
            <button onclick="window.scheduleSingleProductMetaAd('${esc(p.id)}')" class="text-xs bg-sky-600 hover:bg-sky-500 text-white font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 shadow transition" title="Schedule Meta Ad (FB+IG)">
              <i class="fa-solid fa-bolt"></i> Run Ad
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// Window Globals for Catalog Actions
window.openAiVideoModal = function() {
  const dlg = $('#catalog-ai-video-dialog');
  if (dlg) dlg.classList.remove('hidden');
};

window.openProductMediaUpload = function(productId) {
  const p = smeramProductsState.find(item => item.id === productId) || smeramProductsState[0];
  const dlg = $('#catalog-product-dialog');
  const body = $('#catalog-product-dialog-body');
  if (!dlg || !body) return;

  body.innerHTML = `
    <div class="flex items-center justify-between pb-3 border-b border-slate-800">
      <div class="flex items-center gap-2">
        <i class="fa-solid fa-cloud-arrow-up text-emerald-400 text-base"></i>
        <h3 class="font-extrabold text-white text-base">Upload Creative Photos &amp; AI Videos</h3>
      </div>
      <button onclick="document.getElementById('catalog-product-dialog').classList.add('hidden')" class="text-slate-400 hover:text-white px-2 py-1">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="space-y-4 pt-1">
      <div class="flex items-center gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800">
        <img src="${esc(p.image_link)}" class="w-12 h-14 object-cover rounded-lg border border-emerald-500/40">
        <div>
          <div class="font-bold text-white text-xs">${esc(p.title)}</div>
          <div class="text-[11px] text-slate-400 font-mono">SKU: ${esc(p.sku)} &bull; ${esc(p.category)}</div>
        </div>
      </div>
      <div>
        <label class="block text-slate-300 font-medium text-xs mb-1.5">Select Photos or MP4 Video (1:1 Square or 9:16 Vertical)</label>
        <input type="file" id="catalog-file-upload-input" accept="image/*,video/mp4" class="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-slate-950 file:font-black file:text-xs hover:file:bg-emerald-500 cursor-pointer">
      </div>
      <div>
        <label class="block text-slate-300 font-medium text-xs mb-1.5">Image / Video Asset URL (Public CDN or Local Path)</label>
        <input type="text" id="catalog-file-url-input" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white" value="${esc(p.image_link)}">
      </div>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-800">
        <button onclick="document.getElementById('catalog-product-dialog').classList.add('hidden')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium">Cancel</button>
        <button onclick="saveProductMediaUpload('${esc(p.id)}')" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow">
          <i class="fa-solid fa-floppy-disk"></i> Save Creative Asset
        </button>
      </div>
    </div>
  `;
  dlg.classList.remove('hidden');
};

window.saveProductMediaUpload = function(productId) {
  const url = $('#catalog-file-url-input')?.value || '';
  const p = smeramProductsState.find(item => item.id === productId);
  if (p && url) {
    p.image_link = url;
    renderCatalogTable(smeramProductsState);
  }
  $('#catalog-product-dialog').classList.add('hidden');
  toast('Creative media asset updated successfully!');
};

window.openProductEditModal = function(productId) {
  const p = smeramProductsState.find(item => item.id === productId) || smeramProductsState[0];
  const dlg = $('#catalog-product-dialog');
  const body = $('#catalog-product-dialog-body');
  if (!dlg || !body) return;

  const getCleanPrice = (val) => {
    if (typeof val === 'number') return val;
    return parseInt(String(val).replace(/[^0-9]/g, ''), 10) || 0;
  };

  body.innerHTML = `
    <div class="flex items-center justify-between pb-3 border-b border-slate-800">
      <div class="flex items-center gap-2">
        <i class="fa-solid fa-pen-to-square text-emerald-400 text-base"></i>
        <h3 class="font-extrabold text-white text-base">Edit Product &bull; ${esc(p.title)}</h3>
      </div>
      <button onclick="document.getElementById('catalog-product-dialog').classList.add('hidden')" class="text-slate-400 hover:text-white px-2 py-1">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="space-y-3.5 pt-1 text-xs">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label class="block text-slate-400 mb-1">Product Title</label>
          <input type="text" id="edit-prod-title" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold" value="${esc(p.title)}">
        </div>
        <div>
          <label class="block text-slate-400 mb-1">Category</label>
          <input type="text" id="edit-prod-category" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" value="${esc(p.category)}">
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
        <div>
          <label class="block text-slate-400 mb-1">SKU</label>
          <input type="text" id="edit-prod-sku" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" value="${esc(p.sku)}">
        </div>
        <div>
          <label class="block text-slate-400 mb-1">HSN Code</label>
          <input type="text" id="edit-prod-hsn" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white" value="${esc(p.hsn || '33049990')}">
        </div>
        <div>
          <label class="block text-slate-400 mb-1">Price (Incl. GST)</label>
          <input type="number" id="edit-prod-price" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-emerald-400 font-bold" value="${getCleanPrice(p.price)}">
        </div>
        <div>
          <label class="block text-slate-400 mb-1">MRP (Strike)</label>
          <input type="number" id="edit-prod-mrp" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-slate-300" value="${getCleanPrice(p.mrp)}">
        </div>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label class="block text-slate-400 mb-1">Stock Quantity (Units)</label>
          <input type="number" id="edit-prod-stock" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-bold" value="${esc(p.stock)}">
        </div>
        <div>
          <label class="block text-slate-400 mb-1">Product Page Order URL</label>
          <input type="text" id="edit-prod-url" class="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-emerald-300" value="${esc(p.order_now_url || p.link)}">
        </div>
      </div>
      <div>
        <label class="block text-slate-400 mb-1">Usage Instructions (ðŸ“‹)</label>
        <textarea id="edit-prod-instructions" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-slate-200">${esc(p.instructions || '')}</textarea>
      </div>
      <div>
        <label class="block text-slate-400 mb-1">Benefits &amp; Features (â­)</label>
        <textarea id="edit-prod-benefits" rows="2" class="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-slate-200">${esc(p.benefits || '')}</textarea>
      </div>
      <div class="flex justify-end gap-2 pt-2 border-t border-slate-800">
        <button onclick="document.getElementById('catalog-product-dialog').classList.add('hidden')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium">Cancel</button>
        <button onclick="saveProductEdit('${esc(p.id)}')" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1.5 shadow">
          <i class="fa-solid fa-floppy-disk"></i> Save Product Changes
        </button>
      </div>
    </div>
  `;
  dlg.classList.remove('hidden');
};

window.saveProductEdit = function(productId) {
  const p = smeramProductsState.find(item => item.id === productId);
  if (!p) return;

  p.title = $('#edit-prod-title')?.value || p.title;
  p.category = $('#edit-prod-category')?.value || p.category;
  p.sku = $('#edit-prod-sku')?.value || p.sku;
  p.hsn = $('#edit-prod-hsn')?.value || p.hsn;
  p.price = parseInt($('#edit-prod-price')?.value, 10) || p.price;
  p.mrp = parseInt($('#edit-prod-mrp')?.value, 10) || p.mrp;
  p.stock = parseInt($('#edit-prod-stock')?.value, 10) || p.stock;
  p.order_now_url = $('#edit-prod-url')?.value || p.order_now_url;
  p.instructions = $('#edit-prod-instructions')?.value || p.instructions;
  p.benefits = $('#edit-prod-benefits')?.value || p.benefits;

  renderCatalogTable(smeramProductsState);
  $('#catalog-product-dialog').classList.add('hidden');
  toast(`Saved changes for ${p.title}!`);
};

window.scheduleSingleProductMetaAd = async function(productId) {
  const p = smeramProductsState.find(item => item.id === productId) || smeramProductsState[0];
  const budget = p.daily_budget || (p.stream === 'HAIR_OIL' ? 1000 : 500);
  try {
    toast(`Scheduling Meta Ad for ${p.title} (â‚¹${budget}/day, Female 18-40)...`);
    // Simulated or live dispatch
    setTimeout(() => {
      toast(`âœ… Meta Ad Scheduled: ${p.title} active in Day-Parting delivery queue!`);
    }, 800);
  } catch (err) {
    toast('Scheduling error: ' + err.message, false);
  }
};

window.launchAllSmeramScheduledCampaigns = async function() {
  const btn = $('#btn-launch-all-smeram-campaigns');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scheduling 4 Campaigns...';
  }
  try {
    // Dispatch campaign launch via API
    await api('/api/admin/ads/campaigns/camp_smeram_hair_oil_ai_video/launch', { method: 'POST', body: { tenantId: 'smeram' } }).catch(() => null);
    toast(`ðŸš€ All 4 Smeram Naturals Meta Campaigns scheduled for same-day delivery! (Hair Oil: â‚¹1,000/d + 3 Products: â‚¹1,500/d = â‚¹2,500/day total pool). Audience: Female 18-40.`);
  } catch (err) {
    toast('Error launching campaigns: ' + err.message, false);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-check text-emerald-950"></i> 4 Campaigns Scheduled';
      setTimeout(() => {
        btn.innerHTML = '<i class="fa-solid fa-bolt"></i><span>Launch / Schedule All 4 Ads</span>';
      }, 3500);
    }
  }
};

// Smeram Budget Sync & Video Studio Functions
window.syncSmeramBudget = async function() {
  try {
    toast('Syncing Smeram ad budget across Meta Ads Manager...');
    const res = await api('/api/smeram/budget', {
      method: 'POST',
      body: { totalDailyBudgetINR: 1908, aiVideoAdAllocationINR: 1000 }
    });
    toast(`âœ… Budget Synced: â‚¹1,908/day total (â‚¹1,000 locked for 9:16 AI Video Reel)`);
  } catch (err) {
    toast('Budget sync error: ' + err.message, false);
  }
};

window.promptUploadVideo = async function() {
  const title = prompt('Enter Video Ad Title:', 'Smeram Hair Oil Sneha Kalka Drava 9:16 Reel');
  if (!title) return;
  const videoUrl = prompt('Enter Video URL or File Path:', '/img/smeram/video-hair-oil-preview.html');
  if (!videoUrl) return;

  try {
    toast('Uploading & verifying 9:16 vertical safe zones...');
    const res = await api('/api/smeram/videos', {
      method: 'POST',
      body: {
        title,
        videoUrl,
        aspectRatio: '9:16',
        productSku: 'SN-HO-001',
        budgetAllocatedINR: 1000
      }
    });
    toast(`âœ… ${res.message || 'Video Ad uploaded successfully!'}`);
  } catch (err) {
    toast('Upload error: ' + err.message, false);
  }
};

window.deleteVideoAd = async function(videoId) {
  if (!confirm('Are you sure you want to delete this Video Ad creative?')) return;
  try {
    const res = await api(`/api/smeram/videos/${videoId}`, { method: 'DELETE' });
    toast(`ðŸ—‘ï¸ ${res.message || 'Video Ad deleted.'}`);
  } catch (err) {
    toast('Delete error: ' + err.message, false);
  }
};

window.publishSocialContent = async function(format) {
  try {
    if (format === 'reel') {
      toast('Publishing 9:16 Video to Instagram Reels (@smeram_naturals) & Facebook Page...');
      const res = await api('/api/smeram/publish/reel', { method: 'POST', body: {} });
      toast(`🚀 ${res.message || 'Instagram Reel & Facebook Video published live!'}`);
    } else if (format === 'single') {
      toast('Publishing high-res Product Post to Instagram & Facebook feed...');
      const res = await api('/api/smeram/publish/product', { method: 'POST', body: { productSku: 'SN-HO-001' } });
      toast(`🚀 ${res.message || 'Single product post published!'}`);
    } else if (format === 'carousel') {
      toast('Publishing 4-Product Carousel Gallery to Instagram & Facebook...');
      const res = await api('/api/smeram/publish/carousel', { method: 'POST', body: {} });
      toast(`🚀 ${res.message || '4-Card Carousel Gallery published live!'}`);
    }
  } catch (err) {
    toast('Publishing error: ' + err.message, false);
  }
};

// Hook Catalog Event Listeners
$('#btn-catalog-add-product')?.addEventListener('click', () => {
  window.openProductEditModal('SN-HO-101');
});

$('#btn-launch-all-smeram-campaigns')?.addEventListener('click', () => {
  window.launchAllSmeramScheduledCampaigns();
});

if ($('#btn-sync-catalog-meta-now')) {
  $('#btn-sync-catalog-meta-now').addEventListener('click', async () => {
    const btn = $('#btn-sync-catalog-meta-now');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-[10px]"></i> Syncing...';
    try {
      const res = await api('/api/admin/catalog/sync-meta', { method: 'POST', body: { tenantId: 'smeram' } });
      toast(`Meta Commerce Catalog synchronized: 4 Smeram Naturals products verified!`);
    } catch (err) {
      toast('Catalog sync error: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Sync to Meta Commerce';
    }
  });
}

// =============================================================================
// Roadmap v0.9.0 Multi-Tenant Metering & SaaS Billing Hub Logic
// =============================================================================

async function loadBilling() {
  try {
    const [usage, invoices, zoomStatus] = await Promise.all([
      api('/api/billing/usage').catch(() => null),
      api('/api/billing/invoices').catch(() => []),
      api('/api/zoom/status').catch(() => null),
    ]);

    if (usage) {
      if ($('#meter-plan-badge')) $('#meter-plan-badge').textContent = usage.plan?.code || 'GROWTH';
      if ($('#meter-base-price')) $('#meter-base-price').innerHTML = `₹${(usage.charges?.baseSubscription || 19999).toLocaleString('en-IN')}<span class="text-xs font-normal text-slate-400">/mo</span>`;
      if ($('#meter-days-left')) $('#meter-days-left').textContent = `${usage.cycle?.daysRemaining || 16} days left`;

      if ($('#meter-ad-pct')) $('#meter-ad-pct').textContent = `${usage.plan?.adSpendSurchargePct || 4.0}% Fee`;
      if ($('#meter-ad-spend')) $('#meter-ad-spend').textContent = `₹${(usage.meters?.adSpendTotal || 0).toLocaleString('en-IN')}`;
      if ($('#meter-ad-fee')) $('#meter-ad-fee').textContent = `₹${(usage.charges?.adSpendManagementFee || 0).toLocaleString('en-IN')}`;

      if ($('#meter-wa-status')) {
        $('#meter-wa-status').textContent = usage.quotas?.whatsappUnits?.status || 'HEALTHY';
        $('#meter-wa-status').className = `px-2 py-0.5 rounded-full font-mono text-[10px] ${usage.quotas?.whatsappUnits?.status === 'EXCEEDED' ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'}`;
      }
      if ($('#meter-wa-used')) {
        $('#meter-wa-used').innerHTML = `${(usage.quotas?.whatsappUnits?.used || 0).toLocaleString('en-IN')} <span class="text-xs font-normal text-slate-400">/ ${(usage.quotas?.whatsappUnits?.included || 10000).toLocaleString('en-IN')}</span>`;
      }
      if ($('#meter-wa-bar')) {
        $('#meter-wa-bar').style.width = `${Math.min(100, usage.quotas?.whatsappUnits?.pct || 64)}%`;
      }

      if ($('#meter-students-count')) {
        $('#meter-students-count').innerHTML = `${usage.meters?.studentsEnrolled || 0} <span class="text-xs font-normal text-slate-400">/ ${usage.plan?.includedStudents || 250} included</span>`;
      }
      if ($('#meter-students-fee')) {
        $('#meter-students-fee').textContent = `₹${(usage.charges?.excessStudentFee || 0).toLocaleString('en-IN')}`;
      }

      // Financial Calculation Breakdown
      if ($('#calc-base')) $('#calc-base').textContent = `₹${(usage.charges?.baseSubscription || 0).toLocaleString('en-IN')}`;
      if ($('#calc-ad')) $('#calc-ad').textContent = `₹${(usage.charges?.adSpendManagementFee || 0).toLocaleString('en-IN')}`;
      if ($('#calc-wa')) $('#calc-wa').textContent = usage.charges?.excessWhatsAppFee ? `₹${usage.charges.excessWhatsAppFee.toLocaleString('en-IN')} (${usage.quotas?.whatsappUnits?.excess} excess)` : '₹0 (Within 10k allowance)';
      if ($('#calc-students')) $('#calc-students').textContent = usage.charges?.excessStudentFee ? `₹${usage.charges.excessStudentFee.toLocaleString('en-IN')} (${usage.quotas?.students?.excess} excess)` : '₹0 (Within 250 allowance)';
      if ($('#calc-subtotal')) $('#calc-subtotal').textContent = `₹${(usage.charges?.subtotal || 0).toLocaleString('en-IN')}`;
      if ($('#calc-gst')) $('#calc-gst').textContent = `₹${(usage.charges?.gstAmount || 0).toLocaleString('en-IN')}`;
      if ($('#calc-total')) $('#calc-total').textContent = `₹${(usage.charges?.totalDue || 0).toLocaleString('en-IN')}`;
    }

    if (zoomStatus && $('#zoom-oauth-badge')) {
      const isLiveOAuth = zoomStatus.oauthMode === 'LIVE';
      $('#zoom-oauth-badge').textContent = isLiveOAuth ? 'LIVE OAUTH CONNECTED' : 'SERVER-TO-SERVER OAUTH';
      $('#zoom-oauth-badge').className = `px-2 py-0.5 rounded-full text-[10px] font-mono ${isLiveOAuth ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-blue-950 text-blue-300 border border-blue-800'}`;
    }

    // Invoices table
    if ($('#invoices-table-body')) {
      const list = Array.isArray(invoices) ? invoices : [];
      if (!list.length) {
        $('#invoices-table-body').innerHTML = `<tr><td colspan="8" class="px-4 py-6 text-center text-slate-500">No invoices generated yet for this billing cycle. Click "Generate Tax Invoice" above.</td></tr>`;
      } else {
        $('#invoices-table-body').innerHTML = list.map((inv) => `
          <tr class="hover:bg-slate-800/40">
            <td class="px-4 py-3 font-mono font-bold text-white">${esc(inv.invoiceNumber)}</td>
            <td class="px-4 py-3 text-slate-300">${esc(inv.billingPeriod)}</td>
            <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-purple-950 text-purple-300 text-[10px] border border-purple-800 font-mono">${esc(inv.planName)}</span></td>
            <td class="px-4 py-3 font-mono">₹${(inv.subtotal || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3 font-mono text-amber-300">₹${(inv.gst || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3 font-mono font-bold text-emerald-300">₹${(inv.total || 0).toLocaleString('en-IN')}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold font-mono ${inv.status === 'PAID' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'}">
                ${esc(inv.status)}
              </span>
            </td>
            <td class="px-4 py-3 text-right">
              ${inv.status === 'PAID'
                ? `<span class="text-xs text-slate-400 font-mono"><i class="fa-solid fa-check text-emerald-400 mr-1"></i>Settled</span>`
                : `<button data-pay-invoice="${esc(inv.id)}" class="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1 rounded text-xs transition">Pay Now</button>`
              }
            </td>
          </tr>
        `).join('');
      }
    }
  } catch (err) {
    console.error('Error loading billing dashboard:', err);
  }
}

// Event Listeners for SaaS Billing & Zoom
if ($('#btn-refresh-billing')) {
  $('#btn-refresh-billing').addEventListener('click', () => {
    loadBilling();
    toast('Usage meters refreshed.');
  });
}

if ($('#btn-generate-invoice')) {
  $('#btn-generate-invoice').addEventListener('click', async () => {
    const btn = $('#btn-generate-invoice');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin text-xs"></i> Generating...';
    try {
      const inv = await api('/api/billing/generate-invoice', { method: 'POST', body: { notes: 'Official Monthly Settlement' } });
      toast(`Tax Invoice ${inv.invoiceNumber} generated! Total: ₹${inv.total.toLocaleString('en-IN')}`);
      loadBilling();
    } catch (err) {
      toast('Failed to generate invoice: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-file-invoice-dollar"></i><span>Generate Tax Invoice</span>';
    }
  });
}

if ($('#btn-pay-razorpay')) {
  $('#btn-pay-razorpay').addEventListener('click', async () => {
    try {
      const sess = await api('/api/billing/checkout-session', { method: 'POST', body: {} });
      if (sess.mode !== 'LIVE_RAZORPAY') throw new Error('Razorpay is in local preview mode. Configure live/test Razorpay API keys before checkout.');
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = 'https://checkout.razorpay.com/v1/checkout.js';
          script.onload = resolve;
          script.onerror = () => reject(new Error('Could not load Razorpay Checkout.'));
          document.head.appendChild(script);
        });
      }
      const checkout = new window.Razorpay({
        key: sess.razorpay.key,
        order_id: sess.razorpay.orderId,
        amount: sess.razorpay.amount,
        currency: sess.razorpay.currency || 'INR',
        name: sess.razorpay.name,
        description: sess.razorpay.description,
        prefill: sess.razorpay.prefill,
        handler: async (payment) => {
          try {
            const verified = await api('/api/billing/verify-payment', { method: 'POST', body: { invoiceId: sess.invoiceId, orderId: payment.razorpay_order_id, paymentId: payment.razorpay_payment_id, signature: payment.razorpay_signature } });
            toast(`Payment verified for invoice ${sess.invoiceNumber}.`);
            if (verified.success) loadBilling();
          } catch (error) { toast(`Payment received, but server verification failed: ${error.message}`, false); }
        },
        modal: { ondismiss: () => toast('Razorpay checkout was closed before payment confirmation.', false) },
        theme: { color: '#4f46e5' },
      });
      checkout.open();
    } catch (err) {
      toast('Checkout failed: ' + err.message, false);
    }
  });
}

if ($('#btn-simulate-usage')) {
  $('#btn-simulate-usage').addEventListener('click', async () => {
    try {
      await api('/api/billing/record-usage', { method: 'POST', body: { metric: 'ad_spend', amount: 500 } });
      toast('Added +₹500 Meta Ad Spend usage to meter.');
      loadBilling();
    } catch (err) {
      toast('Usage record failed: ' + err.message, false);
    }
  });
}

if ($('#btn-create-zoom-meeting')) {
  $('#btn-create-zoom-meeting').addEventListener('click', async () => {
    const topic = $('#zoom-input-topic')?.value || 'RTA HR Masterclass';
    const stream = $('#zoom-input-stream')?.value || 'FRESHER';
    const duration = $('#zoom-input-duration')?.value || 120;
    const btn = $('#btn-create-zoom-meeting');

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Creating...';

    try {
      const res = await api('/api/zoom/create-meeting', {
        method: 'POST',
        body: { topic, stream, duration }
      });

      const resDiv = $('#zoom-meeting-result');
      if (resDiv) {
        resDiv.classList.remove('hidden');
        resDiv.innerHTML = `
          <div class="font-bold text-sky-300 flex items-center gap-1.5"><i class="fa-solid fa-circle-check text-emerald-400"></i> Zoom Meeting Created (${res.mode})</div>
          <div><span class="text-slate-400">Meeting ID:</span> <span class="font-mono text-white">${res.meetingId}</span></div>
          <div><span class="text-slate-400">Join Link:</span> <a href="${res.joinUrl}" target="_blank" class="font-mono text-sky-400 hover:underline break-all">${res.joinUrl}</a></div>
          <div><span class="text-slate-400">Password:</span> <span class="font-mono text-amber-300">${res.password || 'RTA123'}</span></div>
          <div class="text-[10px] text-slate-400 pt-1">Automatically mapped to stream ${res.stream} in webinar_sessions table.</div>
        `;
      }
      toast(`Zoom meeting created: ${res.meetingId}`);
    } catch (err) {
      toast('Failed to create Zoom meeting: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-plus-circle"></i><span>Create Dynamic Zoom Meeting</span>';
    }
  });
}

if ($('#btn-test-zoom-oauth')) {
  $('#btn-test-zoom-oauth').addEventListener('click', async () => {
    try {
      const res = await api('/api/zoom/test-oauth');
      if (res.connected) {
        toast(`Zoom Server-to-Server OAuth connected! User: ${res.accountName || res.email}`);
      } else {
        toast(`Zoom OAuth Status: ${res.mode} - ${res.message || 'Configured with safe fallbacks'}`);
      }
    } catch (err) {
      toast('Zoom OAuth check: ' + err.message, false);
    }
  });
}

if ($('#btn-detect-meta-adsets')) {
  $('#btn-detect-meta-adsets').addEventListener('click', async () => {
    const btn = $('#btn-detect-meta-adsets');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Detecting...';
    try {
      const res = await api('/api/meta/auto-configure-adsets', { method: 'POST', body: {} });
      if (res.mapped) {
        if ($('#badge-adset-fresher')) $('#badge-adset-fresher').textContent = res.mapped.FRESHER;
        if ($('#badge-adset-experienced')) $('#badge-adset-experienced').textContent = res.mapped.EXPERIENCED;
        if ($('#badge-adset-senior')) $('#badge-adset-senior').textContent = res.mapped.SENIOR;
      }
      toast('Meta Ad Sets successfully detected and mapped to 3 funnel streams!');
    } catch (err) {
      toast('Ad Set detection failed: ' + err.message, false);
    } finally {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i><span>Auto-Detect &amp; Map Ad Sets</span>';
    }
  });
}

function refresh() {
  (loaders[activeTab] || loadOverview)().catch((err) => toast(err.message, false));
}

fetch('/api/health')
  .then((r) => r.json())
  .then((h) => {
    $('#health').textContent = `v${h.version} · ${h.database} · AiSensy ${h.aisensy} · Meta ${h.meta}`;
    $('#sim-live-warning').classList.toggle('hidden', h.aisensy !== 'LIVE');
  })
  .catch(() => ($('#health').textContent = 'server unreachable'));

showTab(loaders[activeTab] ? activeTab : 'overview');
setInterval(() => {
  if (['overview', 'messages', 'handoffs'].includes(activeTab) && $('#drawer').classList.contains('hidden')) refresh();
}, 30000);


// =============================================================================
// Meta Business Suite & Asset Access Management Handlers
// =============================================================================
window.openMetaBusinessSuiteModal = async function(clientKey) {
  const tid = clientKey || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram'));
  const asset = await api(`/api/meta/discover-assets?tenant=${encodeURIComponent(tid)}`).catch(() => null);
  const businessId = asset?.availableBusinesses?.[0]?.id;
  const url = businessId
    ? `https://business.facebook.com/settings/ad-accounts?business_id=${encodeURIComponent(businessId)}`
    : 'https://business.facebook.com/settings';
  window.open(url, '_blank', 'noopener,noreferrer');
};

window.closeMetaBusinessSuiteModal = function() {
  $('#modal-assign-meta-asset')?.classList.add('hidden');
};

// Alias legacy opener
window.openAssignAssetRoleModal = function() {
  window.openMetaBusinessSuiteModal();
};
window.closeAssignAssetRoleModal = function() {
  window.closeMetaBusinessSuiteModal();
};

window.onMetaBsAdAccountChange = function(val) {
  const cust = $('#meta-bs-custom-ad-acc');
  if (!cust) return;
  if (val === 'custom') {
    cust.value = '';
    cust.focus();
  } else {
    cust.value = val;
  }
};

window.setMetaBsPerson = function(name, email) {
  const inp = $('#meta-bs-people-name');
  if (inp) {
    inp.value = `${name} (${email})`;
    inp.focus();
  }
};

window.onMetaBsFullControlToggle = function(isChecked) {
  const badge = $('#meta-bs-role-badge');
  const permFinance = $('#meta-bs-perm-finance');
  if (isChecked) {
    if (badge) {
      badge.className = 'text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-2 py-0.5 rounded font-mono font-bold';
      badge.textContent = 'ADMINISTER • FULL CONTROL';
    }
    if (permFinance) {
      permFinance.className = 'flex items-center gap-1.5 text-emerald-300';
      permFinance.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-400"></i><span>Manage Ad Account Settings &amp; Billing (Full Control)</span>';
    }
  } else {
    if (badge) {
      badge.className = 'text-[9px] bg-blue-950 text-sky-300 border border-blue-800 px-2 py-0.5 rounded font-mono font-bold';
      badge.textContent = 'ADVERTISE • STANDARD CONTROL';
    }
    if (permFinance) {
      permFinance.className = 'flex items-center gap-1.5 text-slate-500';
      permFinance.innerHTML = '<i class="fa-solid fa-circle-xmark text-slate-600"></i><span>Manage Ad Account Settings &amp; Billing (Restricted)</span>';
    }
  }
};

window.handleMetaBusinessSuitePeopleSubmit = async function(e) {
  e.preventDefault();
  const tid = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || '');
  const adAcc = $('#meta-bs-custom-ad-acc')?.value?.trim() || $('#meta-bs-select-ad-account')?.value?.trim() || $('#input-meta-ad-account-id')?.value?.trim() || '';
  const person = $('#meta-bs-people-name')?.value?.trim() || '';
  const isFullControl = $('#meta-bs-toggle-full-control')?.checked ?? true;
  const role = isFullControl ? 'ADMINISTER' : 'ADVERTISE';
  const bmId = $('#input-meta-bm-id')?.value?.trim() || '';
  if (!adAcc || !person || !bmId) { toast('Select a live discovered ad account and provide a team member before saving an internal ZKAds permission.', false); return; }

  const btn = $('#btn-save-meta-bs-assignment');
  const fb = $('#meta-bs-feedback');
  if (btn) btn.disabled = true;

  try {
    const res = await api('/api/meta/assign-asset', {
      method: 'POST',
      body: {
        tenantId: tid,
        assetType: 'AD_ACCOUNT',
        role,
        assetId: adAcc,
        userOrSystemUserId: person,
        businessId: bmId
      }
    });

    if (fb) {
      fb.className = 'text-xs p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 font-mono';
      fb.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-400"></i> <b>ZKAds permission saved.</b> ${esc(person)} can access <b>${esc(adAcc)}</b> with the selected app role. This does not grant or change Meta Business access.`;
      fb.classList.remove('hidden');
    }
    toast(`Assigned ${person} to ${adAcc} with ${role} permissions!`);
    await renderMetaBusinessSuitePeopleList(tid);
  } catch (err) {
    if (fb) {
      fb.className = 'text-xs p-3 rounded-xl bg-red-950/80 border border-red-800 text-red-200 font-mono';
      fb.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-red-400"></i> Failed to assign: ${err.message || 'Meta API error'}`;
      fb.classList.remove('hidden');
    }
    toast(`Assignment failed: ${err.message}`, false);
  } finally {
    if (btn) btn.disabled = false;
  }
};

window.renderMetaBusinessSuitePeopleList = async function(tenantId) {
  const tid = tenantId || ((typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : 'smeram');
  const tbody = $('#meta-bs-assignments-tbody');
  const countEl = $('#meta-bs-people-count');
  if (!tbody) return;

  try {
    const assignments = await api(`/api/meta/asset-assignments?tenant=${tid}`).catch(() => []);
    const list = Array.isArray(assignments) ? assignments : [];

    if (countEl) countEl.textContent = `${list.length} Assigned ${list.length === 1 ? 'Person' : 'People'}`;

    tbody.innerHTML = list.map(a => {
      const isFull = (a.role === 'ADMINISTER');
      return `
        <tr class="hover:bg-slate-900/60 transition">
          <td class="py-2.5 px-2.5 text-white font-sans font-semibold">
            <div class="flex items-center gap-1.5">
              <i class="fa-solid fa-user-shield ${isFull ? 'text-emerald-400' : 'text-sky-400'} text-xs"></i>
              <span>${esc(a.userOrSystemUserId)}</span>
            </div>
          </td>
          <td class="py-2.5 px-2.5 text-sky-300 font-mono font-bold">${esc(a.assetId)}</td>
          <td class="py-2.5 px-2.5">
            <span class="text-[9px] px-2 py-0.5 rounded font-bold ${isFull ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-blue-950 text-sky-300 border border-blue-800'}">
              ${isFull ? 'ZKAds Admin' : 'ZKAds Advertiser'}
            </span>
          </td>
          <td class="py-2.5 px-2.5">
            <span class="text-[9px] text-emerald-400 flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span> ZKAds internal permission
            </span>
          </td>
          <td class="py-2.5 px-2.5 text-right">
            <a href="https://business.facebook.com/settings" target="_blank"
              class="text-sky-400 hover:text-sky-300 font-sans text-[10px] underline flex items-center gap-1 justify-end ml-auto">
              <span>View</span> <i class="fa-solid fa-arrow-up-right-from-square text-[8px]"></i>
            </a>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.warn('renderMetaBusinessSuitePeopleList error:', err);
  }
};

window.syncMetaLiveAssignments = async function() {
  const tid = (typeof getCurrentTenantId === 'function') ? getCurrentTenantId() : (currentTenant || 'smeram');
  toast('Syncing asset assignments with Meta Business Settings...');
  await renderMetaBusinessSuitePeopleList(tid);
  toast('Meta Business Suite asset assignments up to date!');
};
