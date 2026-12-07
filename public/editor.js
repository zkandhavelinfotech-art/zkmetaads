// Workflow editor tab. Loaded before admin.js and uses its helpers ($, esc, api, toast, badge,
// statusBadge, templateBadge) at call time.
const ED = { data: null, s: null, bound: false };
const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ED_INPUT = 'bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-sm';

const edClone = (v) => JSON.parse(JSON.stringify(v));
const edDirty = () => JSON.stringify(ED.s) !== JSON.stringify(ED.data.settings);
const edMarkDirty = () => $('#ed-dirty').classList.toggle('hidden', !edDirty());

function edSet(path, value) {
  const keys = path.split('.');
  let obj = ED.s;
  for (const k of keys.slice(0, -1)) obj = obj[k];
  obj[keys[keys.length - 1]] = value;
  edMarkDirty();
}

function edParseSchedule(spec) {
  const m = String(spec).toUpperCase().match(/^(?:([1-5])(?:ST|ND|RD|TH)?\s+)?(SUN|MON|TUE|WED|THU|FRI|SAT)[A-Z]*\s+(\d{1,2}):(\d{2})$/);
  if (!m) return { nth: '', day: 'SAT', time: '11:00' };
  return { nth: m[1] || '', day: m[2], time: `${m[3].padStart(2, '0')}:${m[4]}` };
}
const edScheduleSpec = ({ nth, day, time }) => `${nth ? `${nth}${['', 'ST', 'ND', 'RD', 'TH', 'TH'][nth]} ` : ''}${day} ${time}`;
const edScheduleText = ({ nth, day, time }) => {
  const [h, m] = time.split(':').map(Number);
  const clock = `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  return `${nth ? `${['', '1st', '2nd', '3rd', '4th', '5th'][nth]} ${DAY_NAMES[DAY_CODES.indexOf(day)]} of every month` : `Every ${DAY_NAMES[DAY_CODES.indexOf(day)]}`}, ${clock} IST`;
};

function edTemplateState(c) {
  const t = ED.data.templates.find((x) => x.name === c.template);
  if (!ED.data.templates.length) return null; // AiSensy not reachable: unknown
  if (!t) return 'MISSING';
  if (t.status !== 'APPROVED') return t.status;
  if (t.total_parameters !== c.params.length) return 'PARAM_MISMATCH';
  return 'OK';
}

// ---------- sections ----------

function edRenderWorkflows() {
  const { workflows, campaigns } = ED.data;
  const withMessages = new Set(Object.values(campaigns).map((c) => c.code));
  const stages = [...new Set(workflows.map((w) => w.stage))];
  $('#ed-workflows').innerHTML = stages
    .map((stage) => `<div><div class="text-xs uppercase tracking-wide text-slate-500 mb-2">${esc(stage)}</div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">${workflows
        .filter((w) => w.stage === stage)
        .map((w) => {
          const toggleable = withMessages.has(w.code);
          const on = ED.s.workflows[w.code];
          return `<label class="flex items-center justify-between gap-3 border border-slate-800 rounded-lg px-3 py-2 ${toggleable ? 'cursor-pointer hover:bg-slate-800/40' : 'opacity-60'}">
            <span class="min-w-0"><span class="text-xs font-mono text-blue-300">${esc(w.code)}</span> <span class="text-sm text-white">${esc(w.name)}</span></span>
            ${toggleable ? `<input type="checkbox" data-wf="${esc(w.code)}" ${on ? 'checked' : ''} class="w-4 h-4 accent-emerald-500 shrink-0" />` : '<span class="text-[11px] text-slate-500 shrink-0">always on</span>'}
          </label>`;
        })
        .join('')}</div></div>`)
    .join('');
}

function edParamSelect(key, i, value) {
  const opts = Object.entries(ED.data.paramKeys)
    .map(([k, p]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${esc(p.label)}</option>`)
    .join('');
  return `<span class="inline-flex items-center gap-1 mr-1 mb-1"><span class="text-[11px] text-slate-500">{{${i + 1}}}</span><select data-param="${key}" data-index="${i}" class="${ED_INPUT} text-xs py-0.5">${opts}</select></span>`;
}

function edRenderCampaigns() {
  const names = ED.data.templates.map((t) => `<option value="${esc(t.name)}">${esc(t.status)}, ${t.total_parameters} variables</option>`).join('');
  $('#ed-template-list').innerHTML = names;
  $('#ed-campaigns').innerHTML = Object.entries(ED.s.campaigns)
    .map(([key, c]) => {
      const meta = ED.data.campaigns[key];
      const state = edTemplateState(c);
      const t = ED.data.templates.find((x) => x.name === c.template);
      const hint = t && t.total_parameters !== c.params.length ? `<div class="text-[11px] text-amber-300 mt-1">Template has ${t.total_parameters} variables</div>` : '';
      return `<tr class="align-top ${ED.s.workflows[meta.code] ? '' : 'opacity-50'}">
        <td class="text-xs font-mono text-blue-300 pt-3">${esc(meta.code)}</td>
        <td class="pt-3"><div class="text-xs text-white">${esc(key.replace(/_/g, ' '))} ${scopeBadge(meta.scope)}</div>${meta.to === 'counsellor' ? '<div class="text-[11px] text-slate-500">sent to counsellor</div>' : ''}</td>
        <td><input list="ed-template-list" data-cfield="template" data-key="${key}" value="${esc(c.template)}" class="${ED_INPUT} font-mono text-xs w-56" /></td>
        <td><input data-cfield="campaign" data-key="${key}" value="${esc(c.campaign)}" class="${ED_INPUT} font-mono text-xs w-56" /></td>
        <td class="whitespace-normal min-w-[18rem]">${c.params.map((p, i) => edParamSelect(key, i, p)).join('')}
          <span class="inline-flex gap-1"><button data-addparam="${key}" class="text-xs bg-slate-800 hover:bg-slate-700 rounded px-1.5" title="Add variable">+</button>${c.params.length ? `<button data-delparam="${key}" class="text-xs bg-slate-800 hover:bg-slate-700 rounded px-1.5" title="Remove last variable">&minus;</button>` : ''}</span>${hint}</td>
        <td class="pt-3">${templateBadge(state)}</td>
        <td class="pt-2">${ED.data.drafts[key] ? `<button data-draft="${key}" class="text-xs bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded">Draft</button>` : ''}</td>
      </tr>`;
    })
    .join('');
}

function edRenderStreams() {
  $('#ed-streams').innerHTML = Object.entries(ED.s.streams || {})
    .map(([code, st]) => {
      const sch = edParseSchedule(st.schedule || 'DAILY 09:00');
      const info = (ED.data.streams && ED.data.streams[code]) || { name: code, program: '' };
      return `<div class="border border-slate-800 rounded-lg p-3 space-y-2 text-sm" data-stream="${code}">
        <div><span class="font-semibold text-white">${esc(info.name)}</span><div class="text-xs text-slate-400">${esc(info.program)}</div></div>
        <div class="flex flex-wrap gap-2">
          <select data-sch="freq" class="${ED_INPUT}"><option value="">Weekly</option>${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${String(sch.nth) === String(n) ? 'selected' : ''}>${['', '1st', '2nd', '3rd', '4th', '5th'][n]} of month</option>`).join('')}</select>
          <select data-sch="day" class="${ED_INPUT}">${DAY_CODES.map((d, i) => `<option value="${d}" ${d === sch.day ? 'selected' : ''}>${DAY_NAMES[i]}</option>`).join('')}</select>
          <input data-sch="time" type="time" value="${sch.time}" class="${ED_INPUT}" />
        </div>
        <div class="text-xs text-emerald-300" data-sch-text>${esc(edScheduleText(sch))}</div>
        <label class="block text-xs text-slate-400">Community group link (WF-05)
          <input data-path="streams.${code}.communityLink" value="${esc(st.communityLink)}" placeholder="https://chat.whatsapp.com/..." class="${ED_INPUT} w-full mt-1" /></label>
        <label class="block text-xs text-slate-400">Default webinar join link
          <input data-path="streams.${code}.webinarLink" value="${esc(st.webinarLink)}" placeholder="https://zoom.us/j/..." class="${ED_INPUT} w-full mt-1" /></label>
      </div>`;
    })
    .join('');
}

const edNumberRow = (label, path, value, unit, help = '') => `
  <label class="flex items-center justify-between gap-3 text-sm">
    <span class="text-slate-300">${label}${help ? `<span class="block text-[11px] text-slate-500">${help}</span>` : ''}</span>
    <span class="flex items-center gap-2 shrink-0"><input data-path="${path}" data-num="1" type="number" min="0" value="${esc(value)}" class="${ED_INPUT} w-24 text-right" /><span class="text-xs text-slate-500 w-12">${unit}</span></span>
  </label>`;

function edRenderTimings() {
  const names = { 'WF-06': 'Reminder 1', 'WF-07': 'Reminder 2', 'WF-08': 'Reminder 3', 'WF-09': 'Reminder 4', 'WF-10': 'Live start message' };
  const human = (m) => (m >= 1440 && m % 1440 === 0 ? `${m / 1440} day(s)` : m >= 60 && m % 60 === 0 ? `${m / 60} hour(s)` : `${m} min`);
  $('#ed-reminders').innerHTML = Object.entries(ED.s.reminders)
    .map(([code, m]) => edNumberRow(`${code} ${names[code] || ''}`, `reminders.${code}`, m, 'min', `${human(Number(m))} before start`))
    .join('');

  const f = ED.s.followUps;
  const label = (k) => k.replace(/_/g, ' ');
  $('#ed-followups').innerHTML = `
    <label class="flex items-center justify-between gap-3 text-sm">
      <span class="text-slate-300">WF-04 registration nudges<span class="block text-[11px] text-slate-500">Hours after the invite, comma-separated</span></span>
      <input data-nudges="1" value="${esc(f.registrationNudges.join(', '))}" class="${ED_INPUT} w-36 text-right" />
    </label>
    <div class="text-xs text-slate-500 pt-2">WF-13A Attended, not enrolled</div>
    ${Object.entries(f.attendedNotEnrolled).map(([c, h]) => edNumberRow(label(c), `followUps.attendedNotEnrolled.${c}`, h, 'hours')).join('')}
    <div class="text-xs text-slate-500 pt-2">WF-13B No-show</div>
    ${Object.entries(f.noShow).map(([c, h]) => edNumberRow(label(c), `followUps.noShow.${c}`, h, 'hours')).join('')}
    <div class="text-xs text-slate-500 pt-2">Other</div>
    ${edNumberRow('"Not now" nurture message', 'followUps.notReadyNurtureHours', f.notReadyNurtureHours, 'hours')}
    ${edNumberRow('WF-16 Module 1 check', 'followUps.module1CheckHours', f.module1CheckHours, 'hours', 'after enrolling')}
    ${edNumberRow('WF-17 Weekly session reminders', 'followUps.courseWeeks', f.courseWeeks, 'weeks')}
    ${edNumberRow('WF-18 Inactivity check', 'followUps.inactivityDays', f.inactivityDays, 'days', 'quiet for this long')}`;
}

function edRenderLinks() {
  const fields = [
    ['courseUrl', 'Course / enrollment link', 'https://...'],
    ['offerPrice', 'Offer price (₹)', '4999'],
    ['replayLink', 'Default webinar replay link', 'https://...'],
    ['studentCommunityLink', 'Student community link (WF-15)', 'https://chat.whatsapp.com/...'],
    ['whatsappNumber', 'WhatsApp business number', '917795783535'],
    ['counsellorPhone', 'Counsellor phone for alerts (WF-19)', '91XXXXXXXXXX'],
  ];
  $('#ed-links').innerHTML = fields
    .map(([k, label, ph]) => `<label class="block text-xs text-slate-400">${label}
      <input data-path="links.${k}" value="${esc(ED.s.links[k])}" placeholder="${ph}" class="${ED_INPUT} w-full mt-1" /></label>`)
    .join('');
}

function edRenderAll() {
  edRenderWorkflows();
  edRenderCampaigns();
  edRenderStreams();
  edRenderTimings();
  edRenderLinks();
  edMarkDirty();
}

// ---------- drafts ----------

function edDraftText(key) {
  const d = ED.data.drafts[key];
  const c = { ...ED.s.campaigns[key], ...(d.template ? { template: d.template, params: d.params } : {}) };
  const samples = c.params.map((p, i) => `{{${i + 1}}} = ${ED.data.paramKeys[p]?.sample || p}`);
  return [
    `Template name: ${c.template}   [${ED.data.campaigns[key].scope === 'core' ? 'CORE - needed to launch' : 'LATER - optional extra'}]`,
    `Category: ${d.category}`,
    `Language: English`,
    '',
    d.body,
    '',
    d.buttons?.length ? `Quick-reply buttons: ${d.buttons.join(' | ')}` : 'Buttons: none',
    samples.length ? `Sample values: ${samples.join(', ')}` : '',
  ]
    .filter((x) => x !== undefined)
    .join('\n');
}

function edShowDraft(key) {
  const d = ED.data.drafts[key];
  const c = { ...ED.s.campaigns[key], ...(d.template ? { template: d.template, params: d.params } : {}) };
  $('#tpl-body').innerHTML = `
    <div class="flex items-start justify-between gap-3 mb-3">
      <div><div class="text-xs text-slate-400">Draft for ${esc(ED.data.campaigns[key].code)}</div><div class="font-mono text-white">${esc(c.template)}</div>
        <div class="mt-1">${badge(d.category)} ${badge('English')}</div></div>
      <button data-close class="text-slate-400 hover:text-white text-lg"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="bg-emerald-950/40 border border-emerald-900 rounded-lg p-3 whitespace-pre-wrap text-slate-200">${esc(d.body)}</div>
    ${d.buttons?.length ? `<div class="flex flex-wrap gap-2 mt-3">${d.buttons.map((b) => `<span class="text-xs border border-slate-600 rounded-full px-3 py-1">${esc(b)}</span>`).join('')}</div>` : ''}
    <div class="text-xs text-slate-400 mt-3">Sample values for Meta review: ${c.params.map((p, i) => `{{${i + 1}}} ${esc(ED.data.paramKeys[p]?.sample || p)}`).join(', ') || 'none'}</div>
    <ol class="text-xs text-slate-400 mt-3 list-decimal list-inside space-y-1">
      <li>In AiSensy, create a template named <b class="font-mono text-slate-200">${esc(c.template)}</b> with this text and buttons.</li>
      <li>Once approved, create an API campaign named <b class="font-mono text-slate-200">${esc(c.campaign)}</b> using it.</li>
      <li>Click <b>Refresh from AiSensy</b> on the AiSensy tab. This step then shows <b>Ready</b>.</li>
    </ol>
    <div class="flex gap-2 justify-end mt-4"><button data-copydraft="${key}" class="text-xs bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 rounded-lg">Copy draft</button></div>`;
  $('#tpl-dialog').classList.remove('hidden');
}

async function edCopy(text, what) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} copied.`);
  } catch (e) {
    toast('Copy failed. Select the text and copy it manually.', false);
  }
}

// ---------- events ----------

function edBind() {
  if (ED.bound) return;
  ED.bound = true;
  const panel = document.querySelector('[data-panel="editor"]');

  panel.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.wf) {
      edSet(`workflows.${el.dataset.wf}`, el.checked);
      edRenderCampaigns();
    } else if (el.dataset.param) {
      ED.s.campaigns[el.dataset.param].params[Number(el.dataset.index)] = el.value;
      edMarkDirty();
      edRenderCampaigns();
    } else if (el.dataset.cfield) {
      const c = ED.s.campaigns[el.dataset.key];
      c[el.dataset.cfield] = el.value.trim();
      // Picking an existing template: size the variable list to match it.
      const t = el.dataset.cfield === 'template' && ED.data.templates.find((x) => x.name === c.template);
      if (t) {
        while (c.params.length < t.total_parameters) c.params.push('name');
        c.params.length = t.total_parameters;
      }
      edMarkDirty();
      edRenderCampaigns();
    } else if (el.dataset.sch) {
      const box = el.closest('[data-stream]');
      const sch = {
        nth: box.querySelector('[data-sch="freq"]').value,
        day: box.querySelector('[data-sch="day"]').value,
        time: box.querySelector('[data-sch="time"]').value || '11:00',
      };
      edSet(`streams.${box.dataset.stream}.schedule`, edScheduleSpec(sch));
      box.querySelector('[data-sch-text]').textContent = edScheduleText(sch);
    } else if (el.dataset.nudges) {
      ED.s.followUps.registrationNudges = el.value.split(',').map((x) => x.trim()).filter(Boolean).map(Number);
      edMarkDirty();
    } else if (el.dataset.path) {
      edSet(el.dataset.path, el.dataset.num ? Number(el.value) : el.value.trim());
      if (el.dataset.path.startsWith('reminders.')) edRenderTimings();
    }
  });

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.addparam) {
      ED.s.campaigns[b.dataset.addparam].params.push('name');
      edMarkDirty();
      edRenderCampaigns();
    } else if (b.dataset.delparam) {
      ED.s.campaigns[b.dataset.delparam].params.pop();
      edMarkDirty();
      edRenderCampaigns();
    } else if (b.dataset.draft) {
      edShowDraft(b.dataset.draft);
    }
  });

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copydraft]');
    if (b) edCopy(edDraftText(b.dataset.copydraft), 'Draft');
  });

  $('#ed-copy-drafts').onclick = () => {
    // Core steps first, so the launch-critical templates are at the top of the list.
    const missing = Object.keys(ED.data.drafts)
      .filter((k) => ['MISSING', null].includes(edTemplateState(ED.s.campaigns[k])))
      .sort((x, y) => (ED.data.campaigns[x].scope === 'core' ? 0 : 1) - (ED.data.campaigns[y].scope === 'core' ? 0 : 1));
    if (!missing.length) return toast('No missing templates. Every step has a template in AiSensy.');
    edCopy(missing.map(edDraftText).join('\n\n------------------------------\n\n'), `${missing.length} drafts`);
  };

  $('#ed-save').onclick = async () => {
    const btn = $('#ed-save');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const r = await api('/api/admin/settings', { method: 'PUT', body: ED.s });
      ED.data.settings = r.settings;
      ED.s = edClone(r.settings);
      edRenderAll();
      const kept = Object.entries(r.keptSessions || {});
      toast(
        `Saved.${r.changedSchedules.length ? ` Webinar dates re-planned for ${r.changedSchedules.join(', ')}.` : ''}${kept.length ? ` Sessions with registrations kept for ${kept.map(([k]) => k).join(', ')}; move them in the Webinars tab.` : ''}`
      );
    } catch (err) {
      toast(err.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save changes';
    }
  };

  $('#ed-discard').onclick = () => {
    ED.s = edClone(ED.data.settings);
    edRenderAll();
  };

  $('#ed-reset').onclick = async () => {
    if (!confirm('Reset every editor setting to the defaults from config.js and .env?')) return;
    try {
      const r = await api('/api/admin/settings/reset', { method: 'POST', body: {} });
      ED.data.settings = r.settings;
      ED.s = edClone(r.settings);
      edRenderAll();
      toast('All settings reset to defaults.');
    } catch (err) {
      toast(err.message, false);
    }
  };

  window.addEventListener('beforeunload', (e) => {
    if (ED.s && edDirty()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
}

async function loadEditor() {
  if (ED.s && edDirty()) return; // keep unsaved edits when switching tabs
  ED.data = await api('/api/admin/settings');
  ED.s = edClone(ED.data.settings);
  edBind();
  edRenderAll();
}
