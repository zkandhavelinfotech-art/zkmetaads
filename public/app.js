// Landing page: one card per program stream. Each button opens WhatsApp with that stream's
// prefilled message; AiSensy then sends it to /api/webhooks/aisensy, which registers the lead.
const STYLES = {
  FRESHER: { icon: 'fa-graduation-cap', accent: 'from-emerald-500 to-emerald-700', ring: 'border-emerald-500/30', audience: 'Freshers who want a job in HR / Recruitment' },
  EXPERIENCED: { icon: 'fa-briefcase', accent: 'from-blue-500 to-blue-700', ring: 'border-blue-500/30', audience: 'Recruiters with 2-6 years who want a high-paying TA job' },
  SENIOR: { icon: 'fa-users', accent: 'from-violet-500 to-violet-700', ring: 'border-violet-500/30', audience: 'Job seekers with 7+ years of experience' },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function card(p) {
  const st = STYLES[p.code] || STYLES.FRESHER;
  return `
    <article class="bg-slate-900/60 border ${st.ring} rounded-2xl p-6 flex flex-col">
      <div class="w-12 h-12 rounded-full bg-gradient-to-br ${st.accent} flex items-center justify-center mb-4">
        <i class="fa-solid ${st.icon} text-white text-lg"></i>
      </div>
      <h2 class="text-lg font-bold text-white">${esc(p.name)}</h2>
      <p class="text-sm text-slate-400 mt-1">${esc(st.audience)}</p>
      <p class="text-sm text-slate-300 mt-3 font-semibold">${esc(p.program)}</p>
      <p class="text-xs text-slate-400 mt-4 flex items-center gap-2"><i class="fa-regular fa-calendar"></i> Next webinar: ${esc(p.nextWebinar)}</p>
      <a href="${esc(p.whatsappUrl)}" target="_blank" rel="noopener"
         class="mt-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-3 rounded-xl flex items-center justify-center gap-2">
        <i class="fa-brands fa-whatsapp text-lg"></i> Register via WhatsApp (Free)
      </a>
    </article>`;
}

fetch('/api/public/programs')
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((data) => {
    document.getElementById('programs').innerHTML = data.programs.map(card).join('');
    const link = document.getElementById('course-link');
    link.href = data.courseUrl;
    link.textContent = `View Recruitment Internship Program details (₹${Number(data.price).toLocaleString('en-IN')})`;
  })
  .catch(() => {
    document.getElementById('programs').innerHTML =
      '<p class="md:col-span-3 text-center text-slate-400 text-sm">Programs are loading slowly. Please refresh in a moment.</p>';
  });
