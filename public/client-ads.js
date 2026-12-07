(() => {
  const token = localStorage.getItem('jwtToken') || localStorage.getItem('adminToken') || localStorage.getItem('rtaAdminToken') || '';
  const state = { overview: null, performance: null };
  const el = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const number = (value) => Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const money = (value, currency) => `${escapeHtml(currency || '')} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  async function api(path, options = {}) {
    const response = await fetch(path, { ...options, headers: { Authorization: token ? `Bearer ${token}` : '', 'Content-Type': 'application/json', ...(options.headers || {}) } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
    return result;
  }

  function renderOverview(data) {
    state.overview = data;
    el('portal-client').textContent = data.tenant?.name || 'Advertising overview';
    el('portal-user').textContent = data.user?.name || '';
    const platforms = data.platforms || [];
    el('portal-platforms').innerHTML = platforms.map((platform) => `<div class="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3"><div><div class="font-semibold text-white">${escapeHtml(platform.name)}</div><p class="mt-1 text-[10px] leading-relaxed text-slate-500">${escapeHtml(platform.message)}</p>${platform.connected && platform.accountCount ? `<p class="mt-1 text-[10px] text-slate-400">${Number(platform.accountCount)} authorized ad account${Number(platform.accountCount) === 1 ? '' : 's'}</p>` : ''}</div><span class="shrink-0 rounded-full px-2 py-1 text-[9px] ${platform.authorized ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${platform.authorized ? 'Authorized' : 'Not connected'}</span></div>`).join('');
    const isWorkspaceAdmin = ['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(data.user?.role || '').toUpperCase());
    if (isWorkspaceAdmin) { refreshBilling(); refreshWorkspaceTeam(); }
  }

  async function refreshWorkspaceTeam() {
    const section = el('portal-team');
    if (!section) return;
    section.classList.remove('hidden');
    try {
      const [members, accounts, rules, invitations] = await Promise.all([
        api('/api/team/members'), api('/api/team/ad-accounts'), api('/api/team/ad-account-access'), api('/api/team/invitations'),
      ]);
      const accessHost = el('portal-team-access');
      accessHost.innerHTML = members.length && accounts.length ? members.flatMap(member => accounts.map(account => {
        const accountId = String(account.meta_ad_account_id || account.adAccountId || '').replace(/^act_/, '');
        const rule = rules.find(item => String(item.user_id) === String(member.id) && String(item.ad_account_id).replace(/^act_/, '') === accountId);
        const mode = !rule || !rule.can_read ? 'none' : rule.can_publish ? 'publish' : rule.can_edit ? 'edit' : 'read';
        return `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2"><span>${escapeHtml(member.full_name || member.email)} · ${escapeHtml(account.name || accountId)}</span><span class="flex items-center gap-2"><select class="portal-access-mode rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white" data-user="${escapeHtml(member.id)}" data-account="${escapeHtml(accountId)}"><option value="none" ${mode==='none'?'selected':''}>No access</option><option value="read" ${mode==='read'?'selected':''}>View</option><option value="edit" ${mode==='edit'?'selected':''}>Edit</option><option value="publish" ${mode==='publish'?'selected':''}>Manage</option></select><button type="button" class="text-indigo-300" data-save-portal-access="1" data-user="${escapeHtml(member.id)}" data-account="${escapeHtml(accountId)}">Save</button></span></div>`;
      })).join('') : '<p class="text-slate-500">Assign at least one Meta ad account and add team members to set account access.</p>';
      const pending = invitations.filter(item => item.status === 'PENDING');
      if (pending.length) accessHost.insertAdjacentHTML('beforeend', `<div class="mt-3 border-t border-slate-800 pt-2"><p class="mb-1 text-[10px] font-bold uppercase text-slate-500">Pending invitations</p>${pending.map(item => `<p class="text-[10px] text-slate-400">${escapeHtml(item.email)} · expires ${new Date(item.expires_at).toLocaleDateString()}</p>`).join('')}</div>`);
    } catch (error) { el('portal-team-access').textContent = error.message || 'Could not load team access.'; }
  }

  el('portal-invite-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const invite = await api('/api/team/invitations', { method: 'POST', body: JSON.stringify({ fullName: el('portal-invite-name').value.trim(), email: el('portal-invite-email').value.trim(), role: el('portal-invite-role').value }) });
      el('portal-invite-result').classList.remove('hidden');
      el('portal-invite-result').innerHTML = `Link expires ${escapeHtml(new Date(invite.expiresAt).toLocaleString())}<br><a class="underline" href="${escapeHtml(invite.inviteUrl)}">${escapeHtml(invite.inviteUrl)}</a> <button type="button" data-copy-portal-invite="${escapeHtml(invite.inviteUrl)}" class="mt-1 rounded bg-slate-800 px-2 py-1">Copy link</button>`;
      event.target.reset(); await refreshWorkspaceTeam();
    } catch (error) { el('portal-team-feedback').textContent = error.message || 'Could not create invitation.'; el('portal-team-feedback').className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
  });
  el('portal-invite-result')?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-portal-invite]'); if (!button) return;
    try { await navigator.clipboard.writeText(button.dataset.copyPortalInvite); el('portal-team-feedback').textContent = 'Invitation link copied.'; el('portal-team-feedback').className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-xs text-emerald-300'; }
    catch { el('portal-team-feedback').textContent = 'Select and copy the invitation link.'; }
  });
  el('portal-team-access')?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-save-portal-access]'); if (!button) return;
    const mode = document.querySelector(`.portal-access-mode[data-user="${CSS.escape(button.dataset.user)}"][data-account="${CSS.escape(button.dataset.account)}"]`)?.value || 'none';
    try { await api('/api/team/ad-account-access', { method: 'PUT', body: JSON.stringify({ userId: button.dataset.user, adAccountId: button.dataset.account, canRead: mode !== 'none', canEdit: ['edit','publish'].includes(mode), canPublish: mode === 'publish' }) }); await refreshWorkspaceTeam(); }
    catch (error) { el('portal-team-feedback').textContent = error.message || 'Could not save account access.'; el('portal-team-feedback').className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
  });

  async function refreshBilling() {
    const section = el('portal-billing');
    if (!section) return;
    section.classList.remove('hidden');
    try {
      const data = await api('/api/billing/subscription');
      const current = data.subscription || {};
      const plans = data.plans || [];
      const planSelect = el('portal-plan');
      planSelect.innerHTML = plans.map(plan => `<option value="${escapeHtml(plan.code)}">${escapeHtml(plan.name)} · ₹${number(plan.monthlyPrice)}/mo or ₹${number(plan.annualPrice)}/yr</option>`).join('');
      if (current.planCode && plans.some(plan => plan.code === current.planCode)) planSelect.value = current.planCode;
      el('portal-interval').value = current.billingInterval || 'monthly';
      const text = current.status ? `${current.planName || current.planCode || 'Plan'} · ${current.status} · ${String(current.billingInterval || 'monthly').toUpperCase()}${current.currentPeriodEnd ? ` · renews ${new Date(current.currentPeriodEnd).toLocaleDateString()}` : ''}${current.pendingPlanCode ? ` · ${current.pendingPlanCode} takes effect at renewal` : ''}${current.cancelAtPeriodEnd ? ' · cancellation scheduled' : ''}` : 'No subscription is assigned to this workspace.';
      el('portal-billing-status').textContent = text;
      el('portal-plan-cancel').classList.toggle('hidden', !current.externalSubscriptionId || current.cancelAtPeriodEnd || current.status !== 'ACTIVE');
    } catch (error) { el('portal-billing-status').textContent = error.message || 'Could not load subscription status.'; }
  }

  el('portal-plan-change')?.addEventListener('click', async () => {
    const feedback = el('portal-billing-feedback');
    try {
      const checkout = await api('/api/billing/subscription/checkout', { method: 'POST', body: JSON.stringify({ planCode: el('portal-plan').value, billingInterval: el('portal-interval').value }) });
      if (checkout.status === 'DOWNGRADE_SCHEDULED' || checkout.status === 'ACTIVE') {
        feedback.textContent = checkout.status === 'DOWNGRADE_SCHEDULED' ? `Free plan scheduled for ${checkout.effectiveAt ? new Date(checkout.effectiveAt).toLocaleDateString() : 'the end of this billing cycle'}.` : 'Free plan is now active.';
        feedback.className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-xs text-emerald-300';
        await refreshBilling(); return;
      }
      if (!checkout.checkoutUrl) throw new Error('Razorpay did not return a subscription authorization link.');
      window.location.assign(checkout.checkoutUrl);
    } catch (error) { feedback.textContent = error.message; feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
  });
  el('portal-plan-cancel')?.addEventListener('click', async () => {
    if (!window.confirm('Schedule this subscription to stop at the end of the current billing cycle?')) return;
    const feedback = el('portal-billing-feedback');
    try { await api('/api/billing/subscription/cancel', { method: 'POST', body: '{}' }); feedback.textContent = 'Cancellation is scheduled for the end of this billing cycle.'; feedback.className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-xs text-emerald-300'; await refreshBilling(); }
    catch (error) { feedback.textContent = error.message; feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
  });

  function renderPerformance(data) {
    state.performance = data;
    const rows = data.campaigns || [];
    const totals = data.totals || {};
    const currency = rows.find((row) => row.currency)?.currency || '';
    el('metric-spend').textContent = money(totals.spend, currency);
    el('metric-impressions').textContent = number(totals.impressions);
    el('metric-clicks').textContent = number(totals.clicks);
    el('metric-conversions').textContent = number(totals.conversions);
    el('campaign-count').textContent = `${rows.length} campaign${rows.length === 1 ? '' : 's'}`;
    if (data.source === 'NO_SELECTED_META_ACCOUNT') {
      el('portal-campaigns').innerHTML = '<p class="p-6 text-sm text-slate-400">No Meta ad account is selected for this workspace.</p>';
      return;
    }
    el('portal-campaigns').innerHTML = rows.length ? `<table class="w-full min-w-[720px] text-left text-xs"><thead class="bg-slate-950/70 text-[10px] uppercase text-slate-500"><tr><th class="p-3">Campaign</th><th class="p-3">Status</th><th class="p-3 text-right">Spend</th><th class="p-3 text-right">Impressions</th><th class="p-3 text-right">Clicks</th><th class="p-3 text-right">Conversions</th></tr></thead><tbody>${rows.map((row) => `<tr class="border-t border-slate-800"><td class="p-3"><div class="font-semibold text-white">${escapeHtml(row.name || row.campaignName || 'Campaign')}</div><div class="mt-1 text-[10px] text-slate-500">${escapeHtml(row.objective || 'Meta Ads')}</div></td><td class="p-3"><span class="rounded-full bg-slate-800 px-2 py-1 text-[10px] text-slate-300">${escapeHtml(row.effectiveStatus || row.rawStatus || row.status || 'UNKNOWN')}</span></td><td class="p-3 text-right">${money(row.spend, row.currency || currency)}</td><td class="p-3 text-right">${number(row.impressions)}</td><td class="p-3 text-right">${number(row.clicks)}</td><td class="p-3 text-right">${number(row.conversions)}</td></tr>`).join('')}</tbody></table>` : '<p class="p-6 text-sm text-slate-400">No campaign delivery data returned for this date range.</p>';
  }

  async function refreshNotifications() {
    const host = el('portal-notifications');
    host.textContent = 'Checking client advertising activity…';
    try {
      const data = await api('/api/client/ads/notifications');
      const items = data.notifications || [];
      host.innerHTML = items.length ? items.map((item) => `<div class="rounded-xl border ${item.severity === 'CRITICAL' ? 'border-rose-800 bg-rose-950/30' : item.severity === 'WARNING' ? 'border-amber-900 bg-amber-950/20' : 'border-slate-800 bg-slate-950/60'} p-3"><div class="text-[9px] font-bold uppercase tracking-wider ${item.severity === 'CRITICAL' ? 'text-rose-300' : item.severity === 'WARNING' ? 'text-amber-300' : 'text-slate-500'}">${escapeHtml(item.type.replace(/_/g, ' '))}</div><p class="mt-1 leading-relaxed">${escapeHtml(item.message)}</p></div>`).join('') : '<div class="rounded-xl border border-emerald-900 bg-emerald-950/20 p-3 text-emerald-300">No campaign or connection alerts for this check.</div>';
    } catch (error) { host.innerHTML = `<p class="text-rose-300">${escapeHtml(error.message)}</p>`; }
  }

  async function refreshSupportRequests() {
    const host = el('portal-support-history');
    if (!host) return;
    try {
      const items = await api('/api/support/requests?limit=20');
      host.innerHTML = items.length ? `<div class="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Your recent requests</div>${items.map(item => `<div class="rounded-lg border border-slate-800 bg-slate-950/60 p-2"><div class="flex justify-between gap-2"><b class="text-slate-200">${escapeHtml(item.subject)}</b><span class="text-[9px] text-indigo-300">${escapeHtml(item.status)}</span></div><p class="mt-1 text-[10px] text-slate-500">${escapeHtml(item.priority)} · ${new Date(item.created_at).toLocaleDateString()}</p>${item.resolution_note ? `<p class="mt-1 whitespace-pre-wrap text-[10px] text-emerald-300">${escapeHtml(item.resolution_note)}</p>` : ''}</div>`).join('')}` : '<p class="text-[10px] text-slate-500">You have not submitted a support request.</p>';
    } catch (error) { host.innerHTML = `<p class="text-[10px] text-rose-300">${escapeHtml(error.message)}</p>`; }
  }

  el('portal-support-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = el('portal-support-feedback');
    feedback.textContent = 'Submitting request…';
    feedback.className = 'mt-2 rounded-lg border border-slate-700 bg-slate-950 p-2 text-[10px] text-slate-300';
    try {
      await api('/api/support/requests', { method: 'POST', body: JSON.stringify({
        subject: el('support-subject').value.trim(), message: el('support-message').value.trim(), priority: el('support-priority').value,
      }) });
      el('portal-support-form').reset();
      feedback.textContent = 'Your support request was submitted.';
      feedback.className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-[10px] text-emerald-300';
      await refreshSupportRequests();
    } catch (error) {
      feedback.textContent = error.message || 'Could not submit your support request.';
      feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-[10px] text-rose-300';
    }
  });

  async function refresh() {
    const errorBox = el('portal-error');
    errorBox.classList.add('hidden');
    el('portal-sync').textContent = 'Refreshing authorized account data…';
    try {
      const range = encodeURIComponent(el('portal-range').value);
      const [overview, performance] = await Promise.all([
        api('/api/client/ads/overview'),
        api(`/api/client/ads/performance?datePreset=${range}`),
      ]);
      renderOverview(overview);
      renderPerformance(performance);
      el('portal-sync').textContent = `Updated ${new Date(performance.syncedAt || overview.syncedAt).toLocaleString()} · ${el('portal-range').selectedOptions[0].textContent}`;
      await refreshNotifications();
      await refreshSupportRequests();
    } catch (error) {
      if (/authentication|required|unauthorized/i.test(error.message)) {
        window.location.assign('/login');
        return;
      }
      errorBox.textContent = error.message || 'Could not load your advertising activity.';
      errorBox.classList.remove('hidden');
      el('portal-sync').textContent = 'Advertising data could not be refreshed.';
    }
  }

  function downloadCsv() {
    if (!state.performance) return;
    const rows = state.performance.campaigns || [];
    const header = ['Campaign', 'Objective', 'Status', 'Currency', 'Spend', 'Impressions', 'Reach', 'Clicks', 'Conversions'];
    const quote = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const content = [header, ...rows.map((row) => [row.name || row.campaignName, row.objective, row.effectiveStatus || row.rawStatus || row.status, row.currency, row.spend, row.impressions, row.reach, row.clicks, row.conversions])].map((line) => line.map(quote).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zkads-campaign-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  el('portal-refresh').addEventListener('click', refresh);
  el('portal-range').addEventListener('change', refresh);
  el('portal-csv').addEventListener('click', downloadCsv);
  el('portal-pdf').addEventListener('click', () => window.print());
  el('portal-notify-refresh').addEventListener('click', refreshNotifications);
  el('portal-logout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    ['jwtToken', 'adminToken', 'rtaAdminToken', 'userRole', 'tenantId', 'activeTenant'].forEach((key) => localStorage.removeItem(key));
    window.location.assign('/login');
  });
  refresh();
})();
