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

  async function downloadReportFile(url, fallbackName) {
    const response = await fetch(url, { headers: { Authorization: token ? `Bearer ${token}` : '' } });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || `Report download failed (${response.status}).`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('content-disposition') || '';
    const filename = disposition.match(/filename="?([^";]+)"?/i)?.[1] || fallbackName;
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = objectUrl; link.download = filename; link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  function downloadCurrentReport(format) {
    const from = el('portal-report-from')?.value || '';
    const to = el('portal-report-to')?.value || '';
    if (!from || !to || from > to) {
      const feedback = el('portal-report-feedback');
      feedback.textContent = 'Choose a valid report start and end date.';
      feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300';
      return;
    }
    const query = new URLSearchParams({ from, to, format });
    downloadReportFile(`/api/client/ads/report/file?${query}`, `zkads-report-${from}-${to}.${format}`).catch(error => {
      const feedback = el('portal-report-feedback');
      feedback.textContent = error.message || 'Could not download the report.';
      feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300';
    });
  }

  async function refreshMfaStatus() {
    const status = await api('/api/auth/mfa/status');
    el('portal-mfa-status').textContent = status.enabled ? 'Authenticator-based multi-factor authentication is enabled for this account.' : status.setupPending ? 'MFA setup is waiting for a verification code.' : 'Protect sign-in with a time-based authenticator code.';
    el('portal-mfa-setup-form').classList.toggle('hidden', status.enabled);
    el('portal-mfa-enroll').classList.toggle('hidden', !status.setupPending);
    el('portal-mfa-disable-form').classList.toggle('hidden', !status.enabled);
    if (status.setupPending && status.setupSecret) el('portal-mfa-secret').textContent = status.setupSecret;
    return status;
  }

  el('portal-mfa-setup-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const setup = await api('/api/auth/mfa/setup', { method: 'POST', body: JSON.stringify({ password: el('portal-mfa-setup-password').value }) });
      el('portal-mfa-secret').textContent = setup.secret;
      el('portal-mfa-enroll').classList.remove('hidden');
      el('portal-mfa-status').textContent = 'Scan or enter the secret in an authenticator app, then verify a code.';
      el('portal-mfa-setup-password').value = '';
    } catch (error) { showMfaFeedback(error.message, true); }
  });

  function showMfaFeedback(message, isError = false) {
    const feedback = el('portal-mfa-feedback');
    feedback.textContent = message;
    feedback.className = `mt-2 rounded-lg border p-2 text-xs ${isError ? 'border-rose-900 bg-rose-950/30 text-rose-300' : 'border-emerald-900 bg-emerald-950/30 text-emerald-300'}`;
  }

  el('portal-mfa-enable-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const result = await api('/api/auth/mfa/enable', { method: 'POST', body: JSON.stringify({ code: el('portal-mfa-enable-code').value }) });
      el('portal-mfa-enable-code').value = '';
      el('portal-mfa-recovery-codes').textContent = (result.recoveryCodes || []).join('\n');
      el('portal-mfa-recovery').classList.remove('hidden');
      showMfaFeedback('MFA is enabled. Your next sign-in will ask for an authenticator code.');
      await refreshMfaStatus();
    } catch (error) { showMfaFeedback(error.message || 'Could not enable MFA.', true); }
  });

  el('portal-mfa-copy-recovery')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(el('portal-mfa-recovery-codes').textContent); showMfaFeedback('Recovery codes copied. Store them somewhere safe.'); }
    catch { showMfaFeedback('Select and copy the recovery codes, then store them somewhere safe.', true); }
  });

  el('portal-mfa-disable-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await api('/api/auth/mfa/disable', { method: 'POST', body: JSON.stringify({ password: el('portal-mfa-password').value, code: el('portal-mfa-disable-code').value }) });
      event.currentTarget.reset();
      showMfaFeedback('MFA has been disabled for this account.');
      await refreshMfaStatus();
    } catch (error) { showMfaFeedback(error.message || 'Could not disable MFA.', true); }
  });

  function renderOverview(data) {
    state.overview = data;
    el('portal-client').textContent = data.tenant?.name || 'Advertising overview';
    el('portal-user').textContent = data.user?.name || '';
    const platforms = data.platforms || [];
    el('portal-platforms').innerHTML = platforms.map((platform) => `<div class="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3"><div><div class="font-semibold text-white">${escapeHtml(platform.name)}</div><p class="mt-1 text-[10px] leading-relaxed text-slate-500">${escapeHtml(platform.message)}</p>${platform.connected && platform.accountCount ? `<p class="mt-1 text-[10px] text-slate-400">${Number(platform.accountCount)} authorized ad account${Number(platform.accountCount) === 1 ? '' : 's'}</p>` : ''}</div><span class="shrink-0 rounded-full px-2 py-1 text-[9px] ${platform.authorized ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'}">${platform.authorized ? 'Authorized' : 'Not connected'}</span></div>`).join('');
    const isWorkspaceAdmin = ['SUPERADMIN','AGENCY_OWNER','AGENCY_ADMIN','CLIENT_ADMIN'].includes(String(data.user?.role || '').toUpperCase());
    state.canManageReports = isWorkspaceAdmin;
    el('portal-report-schedule-form')?.classList.toggle('hidden', !isWorkspaceAdmin);
    if (isWorkspaceAdmin) { refreshBilling(); refreshWorkspaceTeam(); }
  }

  async function loadReportSchedules() {
    const host = el('portal-report-schedules');
    if (!host) return;
    try {
      const [schedules, delivery] = await Promise.all([api('/api/client/ads/report-schedules'), api('/api/client/ads/report-delivery/status')]);
      const description = document.querySelector('#portal-report-schedule-form')?.previousElementSibling;
      if (description) description.textContent = delivery.emailConfigured ? 'Download reports here or email a PDF to the recipient set on each schedule.' : 'Download reports here. Email delivery becomes available after the platform configures its sender.';
      host.innerHTML = schedules.length ? schedules.map(schedule => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"><div><div class="font-semibold text-white">${escapeHtml(schedule.name)}</div><div class="text-[10px] text-slate-500">${escapeHtml(schedule.frequency)} Â· ${escapeHtml(schedule.time)} IST Â· ${schedule.lastRunAt ? `Last generated ${escapeHtml(new Date(schedule.lastRunAt).toLocaleString())}` : 'Waiting for first run'}${schedule.emailTo ? ` Â· Email: ${escapeHtml(schedule.emailTo)} (${escapeHtml(schedule.lastDeliveryStatus || 'PENDING')})` : ' Â· In-app only'}${schedule.lastError ? ` Â· ${escapeHtml(schedule.lastError)}` : ''}${schedule.lastDeliveryError ? ` Â· Delivery issue: ${escapeHtml(schedule.lastDeliveryError)}` : ''}</div></div><div class="no-print flex gap-2">${schedule.hasReport ? `<button type="button" class="text-emerald-300 hover:text-white" data-schedule-download="${escapeHtml(schedule.id)}" data-format="pdf">PDF</button><button type="button" class="text-emerald-300 hover:text-white" data-schedule-download="${escapeHtml(schedule.id)}" data-format="excel">Excel</button>` : ''}${state.canManageReports ? `<button type="button" class="text-rose-300 hover:text-white" data-schedule-remove="${escapeHtml(schedule.id)}">Remove</button>` : ''}</div></div>`).join('') : '<p class="text-slate-500">No reports scheduled for this workspace.</p>';
    } catch (error) { host.textContent = error.message || 'Could not load scheduled reports.'; }
  }

  function updateReportDayOptions() {
    const frequency = el('portal-report-frequency')?.value;
    const day = el('portal-report-day');
    if (!day) return;
    if (frequency === 'WEEKLY') {
      day.innerHTML = '<option value="1">Monday</option><option value="2">Tuesday</option><option value="3">Wednesday</option><option value="4">Thursday</option><option value="5">Friday</option><option value="6">Saturday</option><option value="0">Sunday</option>';
      day.classList.remove('hidden');
    } else if (frequency === 'MONTHLY') {
      day.innerHTML = Array.from({ length: 28 }, (_, index) => `<option value="${index + 1}">Day ${index + 1}</option>`).join('');
      day.classList.remove('hidden');
    } else day.classList.add('hidden');
  }

  el('portal-report-frequency')?.addEventListener('change', updateReportDayOptions);
  updateReportDayOptions();
  el('portal-report-schedule-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = el('portal-report-feedback');
    try {
      const frequency = el('portal-report-frequency').value;
      const emailTo = el('portal-report-email').value.trim();
      await api('/api/client/ads/report-schedules', { method: 'POST', body: JSON.stringify({ name: el('portal-report-schedule-name').value.trim(), frequency, day: Number(el('portal-report-day').value || 1), time: el('portal-report-time').value, emailTo }) });
      event.currentTarget.reset();
      el('portal-report-time').value = '09:00';
      updateReportDayOptions();
      feedback.textContent = emailTo ? 'Report schedule saved. A PDF will be emailed after each scheduled run.' : 'Report schedule saved. The report will be generated in this workspace for download.';
      feedback.className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-xs text-emerald-300';
      await loadReportSchedules();
    } catch (error) {
      feedback.textContent = error.message || 'Could not create the report schedule.';
      feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300';
    }
  });
  el('portal-report-schedules')?.addEventListener('click', async (event) => {
    const remove = event.target.closest('[data-schedule-remove]');
    const download = event.target.closest('[data-schedule-download]');
    try {
      if (remove) {
        await api(`/api/client/ads/report-schedules/${encodeURIComponent(remove.dataset.scheduleRemove)}`, { method: 'DELETE' });
        await loadReportSchedules();
      }
      if (download) {
        const format = download.dataset.format || 'pdf';
        await downloadReportFile(`/api/client/ads/report-schedules/${encodeURIComponent(download.dataset.scheduleDownload)}/latest/file?format=${encodeURIComponent(format)}`, `zkads-scheduled-report.${format}`);
      }
    } catch (error) {
      const feedback = el('portal-report-feedback');
      feedback.textContent = error.message || 'Could not complete the scheduled report action.';
      feedback.className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300';
    }
  });

  async function refreshWorkspaceTeam() {
    const section = el('portal-team');
    if (!section) return;
    section.classList.remove('hidden');
    try {
      const [members, accounts, rules, invitations, googleRules, googleStatus] = await Promise.all([
        api('/api/team/members'), api('/api/team/ad-accounts'), api('/api/team/ad-account-access'), api('/api/team/invitations'),
        api('/api/team/google-account-access'), api('/api/google-ads/readiness'),
      ]);
      const accessHost = el('portal-team-access');
      accessHost.innerHTML = members.length && accounts.length ? members.flatMap(member => accounts.map(account => {
        const accountId = String(account.meta_ad_account_id || account.adAccountId || '').replace(/^act_/, '');
        const rule = rules.find(item => String(item.user_id) === String(member.id) && String(item.ad_account_id).replace(/^act_/, '') === accountId);
        const mode = !rule || !rule.can_read ? 'none' : rule.can_publish ? 'publish' : rule.can_edit ? 'edit' : 'read';
        return `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2"><span>${escapeHtml(member.full_name || member.email)} Ãƒâ€šÃ‚Â· ${escapeHtml(account.name || accountId)}</span><span class="flex items-center gap-2"><select class="portal-access-mode rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white" data-user="${escapeHtml(member.id)}" data-account="${escapeHtml(accountId)}"><option value="none" ${mode==='none'?'selected':''}>No access</option><option value="read" ${mode==='read'?'selected':''}>View</option><option value="edit" ${mode==='edit'?'selected':''}>Edit</option><option value="publish" ${mode==='publish'?'selected':''}>Manage</option></select><button type="button" class="text-indigo-300" data-save-portal-access="1" data-user="${escapeHtml(member.id)}" data-account="${escapeHtml(accountId)}">Save</button></span></div>`;
      })).join('') : '<p class="text-slate-500">Assign at least one Meta ad account and add team members to set account access.</p>';
      const googleHost = el('portal-google-team-access');
      const googleNote = el('portal-google-access-note');
      state.googleCustomerId = googleStatus.customerId || null;
      if (!googleStatus.liveConnectionVerified || !googleStatus.customerId) {
        googleNote.textContent = 'Google Ads account permissions become available after an administrator connects Google Ads and verifies a customer account.';
        googleHost.innerHTML = '<p class="text-slate-500">No verified Google Ads customer account is selected.</p>';
      } else {
        googleNote.textContent = `Verified Google Ads customer ${googleStatus.customerId}. Owners and admins retain full access.`;
        googleHost.innerHTML = members.map(member => {
          const rule = googleRules.find(item => String(item.user_id) === String(member.id) && String(item.customer_id) === String(googleStatus.customerId));
          const mode = !rule || !rule.can_read ? 'none' : rule.can_publish ? 'publish' : rule.can_edit ? 'edit' : 'read';
          return `<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2"><span>${escapeHtml(member.full_name || member.email)} Ãƒâ€šÃ‚Â· Google Ads ${escapeHtml(googleStatus.customerId)}</span><span class="flex items-center gap-2"><select class="portal-google-access-mode rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white" data-user="${escapeHtml(member.id)}"><option value="none" ${mode==='none'?'selected':''}>No access</option><option value="read" ${mode==='read'?'selected':''}>View</option><option value="edit" ${mode==='edit'?'selected':''}>Edit drafts</option><option value="publish" ${mode==='publish'?'selected':''}>Publish</option></select><button type="button" class="text-indigo-300" data-save-google-access="1" data-user="${escapeHtml(member.id)}">Save</button></span></div>`;
        }).join('') || '<p class="text-slate-500">Add team members to assign Google Ads access.</p>';
      }
      const pending = invitations.filter(item => item.status === 'PENDING');
      if (pending.length) accessHost.insertAdjacentHTML('beforeend', `<div class="mt-3 border-t border-slate-800 pt-2"><p class="mb-1 text-[10px] font-bold uppercase text-slate-500">Pending invitations</p>${pending.map(item => `<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 py-1"><p class="text-[10px] text-slate-400">${escapeHtml(item.email)} Ã‚Â· ${escapeHtml(item.role)} Ã‚Â· expires ${new Date(item.expires_at).toLocaleDateString()}</p><button type="button" data-revoke-portal-invite="${escapeHtml(item.id)}" class="text-[10px] font-semibold text-rose-300 hover:text-rose-200">Revoke</button></div>`).join('')}</div>`);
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
    const revoke = event.target.closest('[data-revoke-portal-invite]');
    if (revoke) {
      try {
        await api(`/api/team/invitations/${encodeURIComponent(revoke.dataset.revokePortalInvite)}`, { method: 'DELETE' });
        el('portal-team-feedback').textContent = 'Invitation revoked. Its link can no longer be accepted.';
        el('portal-team-feedback').className = 'mt-2 rounded-lg border border-emerald-900 bg-emerald-950/30 p-2 text-xs text-emerald-300';
        await refreshWorkspaceTeam();
      } catch (error) {
        el('portal-team-feedback').textContent = error.message || 'Could not revoke invitation.';
        el('portal-team-feedback').className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300';
      }
      return;
    }    const button = event.target.closest('[data-save-portal-access]'); if (!button) return;
    const mode = document.querySelector(`.portal-access-mode[data-user="${CSS.escape(button.dataset.user)}"][data-account="${CSS.escape(button.dataset.account)}"]`)?.value || 'none';
    try { await api('/api/team/ad-account-access', { method: 'PUT', body: JSON.stringify({ userId: button.dataset.user, adAccountId: button.dataset.account, canRead: mode !== 'none', canEdit: ['edit','publish'].includes(mode), canPublish: mode === 'publish' }) }); await refreshWorkspaceTeam(); }
    catch (error) { el('portal-team-feedback').textContent = error.message || 'Could not save account access.'; el('portal-team-feedback').className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
  });
  el('portal-google-team-access')?.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-save-google-access]'); if (!button) return;
    const mode = document.querySelector(`.portal-google-access-mode[data-user="${CSS.escape(button.dataset.user)}"]`)?.value || 'none';
    const customerId = state.googleCustomerId;
    try {
      await api('/api/team/google-account-access', { method: 'PUT', body: JSON.stringify({ userId: button.dataset.user, customerId, canRead: mode !== 'none', canEdit: ['edit','publish'].includes(mode), canPublish: mode === 'publish' }) });
      await refreshWorkspaceTeam();
    } catch (error) { el('portal-team-feedback').textContent = error.message || 'Could not save Google Ads account access.'; el('portal-team-feedback').className = 'mt-2 rounded-lg border border-rose-900 bg-rose-950/30 p-2 text-xs text-rose-300'; }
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
      planSelect.innerHTML = plans.map(plan => `<option value="${escapeHtml(plan.code)}">${escapeHtml(plan.name)} Ãƒâ€šÃ‚Â· ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¹${number(plan.monthlyPrice)}/mo or ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¹${number(plan.annualPrice)}/yr</option>`).join('');
      if (current.planCode && plans.some(plan => plan.code === current.planCode)) planSelect.value = current.planCode;
      el('portal-interval').value = current.billingInterval || 'monthly';
      const text = current.status ? `${current.planName || current.planCode || 'Plan'} Ãƒâ€šÃ‚Â· ${current.status} Ãƒâ€šÃ‚Â· ${String(current.billingInterval || 'monthly').toUpperCase()}${current.currentPeriodEnd ? ` Ãƒâ€šÃ‚Â· renews ${new Date(current.currentPeriodEnd).toLocaleDateString()}` : ''}${current.pendingPlanCode ? ` Ãƒâ€šÃ‚Â· ${current.pendingPlanCode} takes effect at renewal` : ''}${current.cancelAtPeriodEnd ? ' Ãƒâ€šÃ‚Â· cancellation scheduled' : ''}` : 'No subscription is assigned to this workspace.';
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
    el('portal-campaigns').innerHTML = rows.length ? `<div class="grid gap-3 lg:grid-cols-2">${rows.map((row) => `<article class="min-w-0 rounded-xl border border-slate-800 bg-slate-950/55 p-3 sm:p-4"><div class="flex flex-wrap items-start justify-between gap-3"><div class="min-w-0"><h4 class="break-words text-sm font-semibold text-white">${escapeHtml(row.name || row.campaignName || 'Campaign')}</h4><p class="mt-1 text-xs text-slate-500">${escapeHtml(row.objective || 'Meta Ads')}</p></div><span class="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] font-semibold text-slate-300">${escapeHtml(row.effectiveStatus || row.rawStatus || row.status || 'UNKNOWN')}</span></div><dl class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"><div class="rounded-lg bg-slate-900/80 p-2.5"><dt class="text-[10px] text-slate-500">Spend</dt><dd class="mt-1 break-words text-xs font-semibold text-white">${money(row.spend, row.currency || currency)}</dd></div><div class="rounded-lg bg-slate-900/80 p-2.5"><dt class="text-[10px] text-slate-500">Impressions</dt><dd class="mt-1 text-xs font-semibold text-white">${number(row.impressions)}</dd></div><div class="rounded-lg bg-slate-900/80 p-2.5"><dt class="text-[10px] text-slate-500">Clicks</dt><dd class="mt-1 text-xs font-semibold text-white">${number(row.clicks)}</dd></div><div class="rounded-lg bg-slate-900/80 p-2.5"><dt class="text-[10px] text-slate-500">Conversions</dt><dd class="mt-1 text-xs font-semibold text-white">${number(row.conversions)}</dd></div></dl></article>`).join('')}</div>` : '<p class="p-6 text-sm text-slate-400">No campaign delivery data returned for this date range.</p>';
  }

  async function refreshNotifications() {
    const host = el('portal-notifications');
    host.textContent = 'Checking client advertising activityÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦';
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
      host.innerHTML = items.length ? `<div class="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">Your recent requests</div>${items.map(item => `<div class="rounded-lg border border-slate-800 bg-slate-950/60 p-2"><div class="flex justify-between gap-2"><b class="text-slate-200">${escapeHtml(item.subject)}</b><span class="text-[9px] text-indigo-300">${escapeHtml(item.status)}</span></div><p class="mt-1 text-[10px] text-slate-500">${escapeHtml(item.priority)} Ãƒâ€šÃ‚Â· ${new Date(item.created_at).toLocaleDateString()}</p>${item.resolution_note ? `<p class="mt-1 whitespace-pre-wrap text-[10px] text-emerald-300">${escapeHtml(item.resolution_note)}</p>` : ''}</div>`).join('')}` : '<p class="text-[10px] text-slate-500">You have not submitted a support request.</p>';
    } catch (error) { host.innerHTML = `<p class="text-[10px] text-rose-300">${escapeHtml(error.message)}</p>`; }
  }

  el('portal-support-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const feedback = el('portal-support-feedback');
    feedback.textContent = 'Submitting requestÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦';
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
    el('portal-sync').textContent = 'Refreshing authorized account dataÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦';
    try {
      const range = encodeURIComponent(el('portal-range').value);
      const [overview, performance] = await Promise.all([
        api('/api/client/ads/overview'),
        api(`/api/client/ads/performance?datePreset=${range}`),
      ]);
      renderOverview(overview);
      renderPerformance(performance);
      await refreshMfaStatus();
      await loadReportSchedules();
      el('portal-sync').textContent = `Updated ${new Date(performance.syncedAt || overview.syncedAt).toLocaleString()} Ãƒâ€šÃ‚Â· ${el('portal-range').selectedOptions[0].textContent}`;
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

  el('portal-refresh').addEventListener('click', refresh);
  el('portal-range').addEventListener('change', refresh);
  const reportEnd = new Date();
  const reportStart = new Date(reportEnd); reportStart.setUTCDate(reportStart.getUTCDate() - 29);
  el('portal-report-to').value = reportEnd.toISOString().slice(0, 10);
  el('portal-report-from').value = reportStart.toISOString().slice(0, 10);
  el('portal-csv').addEventListener('click', () => downloadCurrentReport('csv'));
  el('portal-excel').addEventListener('click', () => downloadCurrentReport('excel'));
  el('portal-pdf').addEventListener('click', () => downloadCurrentReport('pdf'));
  el('portal-notify-refresh').addEventListener('click', refreshNotifications);
  el('portal-logout').addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    ['jwtToken', 'adminToken', 'rtaAdminToken', 'userRole', 'tenantId', 'activeTenant'].forEach((key) => localStorage.removeItem(key));
    window.location.assign('/login');
  });
  refresh();
})();
