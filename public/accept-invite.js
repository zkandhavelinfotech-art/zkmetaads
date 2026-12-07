(() => {
  const params = new URLSearchParams(location.search);
  const token = params.get('token') || '';
  const form = document.getElementById('invite-form');
  const feedback = document.getElementById('invite-feedback');
  if (!token) {
    feedback.textContent = 'This invitation link is missing its token. Ask your workspace administrator to send a new invitation.';
    feedback.className = 'mt-3 rounded-lg border border-rose-900 bg-rose-950/30 p-3 text-xs text-rose-300';
    form.classList.add('hidden');
    return;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const response = await fetch('/api/team-invitations/accept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, password: document.getElementById('invite-password').value, fullName: document.getElementById('invite-name').value.trim() }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Could not accept this invitation.');
      feedback.textContent = 'Your workspace account is ready. Sign in to continue.';
      feedback.className = 'mt-3 rounded-lg border border-emerald-900 bg-emerald-950/30 p-3 text-xs text-emerald-300';
      form.reset(); form.classList.add('hidden');
      setTimeout(() => location.assign('/login'), 1200);
    } catch (error) {
      feedback.textContent = error.message || 'Could not accept this invitation.';
      feedback.className = 'mt-3 rounded-lg border border-rose-900 bg-rose-950/30 p-3 text-xs text-rose-300';
    }
  });
})();
