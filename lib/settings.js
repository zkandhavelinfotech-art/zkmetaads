// Dashboard workflow editor: settings saved in the database (app_settings) and layered over the
// defaults from config.js / .env. Only values that differ from the defaults are stored, so a later
// .env change still applies to anything not edited in the dashboard.
const fs = require('fs');
const path = require('path');
const db = require('../db');
const config = require('../config');
const { parseSchedule } = require('./schedule');

const SETTINGS_KEY = 'editor_overrides';

const LINK_FIELDS = {
  courseUrl: 'COURSE_URL',
  offerPrice: 'OFFER_PRICE',
  replayLink: 'REPLAY_LINK',
  studentCommunityLink: 'STUDENT_COMMUNITY_LINK',
  counsellorPhone: 'COUNSELLOR_PHONE',
  whatsappNumber: 'WHATSAPP_NUMBER',
};

// Snapshot of everything the editor can change, read from the live config.
function current() {
  const toHours = (steps) => Object.fromEntries(steps.map((s) => [s.campaign, s.afterHours]));
  return {
    workflows: Object.fromEntries(config.WORKFLOWS.map((w) => [w.code, config.isWorkflowEnabled(w.code)])),
    streams: Object.fromEntries(
      config.STREAM_ORDER.map((code) => {
        const s = config.STREAMS[code];
        return [code, { schedule: s.schedule, communityLink: s.communityLink, webinarLink: s.webinarLink }];
      })
    ),
    reminders: Object.fromEntries(config.REMINDERS.map((r) => [r.code, r.minutesBefore])),
    followUps: {
      registrationNudges: [...config.FOLLOW_UPS.registrationNudges],
      attendedNotEnrolled: toHours(config.FOLLOW_UPS.attendedNotEnrolled),
      noShow: toHours(config.FOLLOW_UPS.noShow),
      notReadyNurtureHours: config.FOLLOW_UPS.notReadyNurtureHours,
      module1CheckHours: config.FOLLOW_UPS.module1CheckHours,
      courseWeeks: config.FOLLOW_UPS.courseWeeks,
      inactivityDays: config.FOLLOW_UPS.inactivityDays,
    },
    campaigns: Object.fromEntries(
      Object.entries(config.CAMPAIGNS).map(([key, c]) => [key, { campaign: c.campaign, template: c.template, params: [...c.params] }])
    ),
    links: Object.fromEntries(Object.entries(LINK_FIELDS).map(([field, key]) => [field, config[key]])),
  };
}

const DEFAULTS = current();

function apply(s) {
  config.DISABLED_WORKFLOWS.clear();
  for (const [code, on] of Object.entries(s.workflows)) if (!on) config.DISABLED_WORKFLOWS.add(code);
  for (const [code, v] of Object.entries(s.streams)) Object.assign(config.STREAMS[code], v);
  for (const r of config.REMINDERS) r.minutesBefore = s.reminders[r.code];
  const f = config.FOLLOW_UPS;
  f.registrationNudges = [...s.followUps.registrationNudges];
  for (const step of f.attendedNotEnrolled) step.afterHours = s.followUps.attendedNotEnrolled[step.campaign];
  for (const step of f.noShow) step.afterHours = s.followUps.noShow[step.campaign];
  for (const k of ['notReadyNurtureHours', 'module1CheckHours', 'courseWeeks', 'inactivityDays']) f[k] = s.followUps[k];
  for (const [key, c] of Object.entries(s.campaigns)) Object.assign(config.CAMPAIGNS[key], c);
  for (const [field, key] of Object.entries(LINK_FIELDS)) config[key] = s.links[field];
}

// ---------- validation ----------

function validate(input) {
  const errors = [];
  const base = current();
  const s = JSON.parse(JSON.stringify(base));
  const num = (v, label, min, max) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || n > max) {
      errors.push(`${label} must be a number from ${min} to ${max}`);
      return min;
    }
    return n;
  };
  const text = (v, max = 500) => String(v ?? '').trim().slice(0, max);
  const url = (v, label) => {
    const t = text(v);
    if (t && !/^https?:\/\/\S+$/i.test(t)) errors.push(`${label} must start with http:// or https://`);
    return t;
  };

  for (const [code, on] of Object.entries(input.workflows || {})) if (code in s.workflows) s.workflows[code] = Boolean(on);

  for (const [code, v] of Object.entries(input.streams || {})) {
    if (!s.streams[code]) continue;
    const name = config.STREAMS[code].name;
    if (v.schedule !== undefined) {
      try {
        parseSchedule(v.schedule);
        s.streams[code].schedule = text(v.schedule, 30).toUpperCase();
      } catch (err) {
        errors.push(`${name}: ${err.message}`);
      }
    }
    if (v.communityLink !== undefined) s.streams[code].communityLink = url(v.communityLink, `${name} community link`);
    if (v.webinarLink !== undefined) s.streams[code].webinarLink = url(v.webinarLink, `${name} webinar link`);
  }

  for (const [code, v] of Object.entries(input.reminders || {})) {
    if (code in s.reminders) s.reminders[code] = num(v, `${code} minutes before`, 0, 7 * 24 * 60);
  }

  const fu = input.followUps || {};
  if (fu.registrationNudges !== undefined) {
    const list = Array.isArray(fu.registrationNudges) ? fu.registrationNudges : String(fu.registrationNudges).split(',');
    s.followUps.registrationNudges = list
      .map((h) => String(h).trim())
      .filter(Boolean)
      .map((h) => num(h, 'WF-04 follow-up hours', 1, 24 * 30));
  }
  for (const seq of ['attendedNotEnrolled', 'noShow']) {
    for (const [campaign, h] of Object.entries(fu[seq] || {})) {
      if (campaign in s.followUps[seq]) s.followUps[seq][campaign] = num(h, `${campaign} hours`, 0, 24 * 60);
    }
  }
  const limits = { notReadyNurtureHours: [1, 24 * 60], module1CheckHours: [1, 24 * 60], courseWeeks: [0, 52], inactivityDays: [1, 90] };
  for (const [k, [min, max]] of Object.entries(limits)) if (fu[k] !== undefined) s.followUps[k] = num(fu[k], k, min, max);

  for (const [key, v] of Object.entries(input.campaigns || {})) {
    if (!s.campaigns[key]) continue;
    if (v.template !== undefined) {
      const t = text(v.template, 100);
      if (!/^[A-Za-z0-9_.-]+$/.test(t)) errors.push(`${key}: template name may only use letters, numbers, _ . -`);
      else s.campaigns[key].template = t;
    }
    if (v.campaign !== undefined) {
      // AiSensy campaign names can contain spaces and symbols, e.g. "RTA | Progress Follow-up (API)".
      const t = text(v.campaign, 100);
      if (!t || /[\r\n]/.test(t)) errors.push(`${key}: API campaign name is required`);
      else s.campaigns[key].campaign = t;
    }
    if (v.params !== undefined) {
      const params = Array.isArray(v.params) ? v.params : [];
      const bad = params.filter((p) => !config.PARAM_KEYS[p]);
      if (bad.length) errors.push(`${key}: unknown variable value ${bad.join(', ')}`);
      else if (params.length > 10) errors.push(`${key}: at most 10 variables`);
      else s.campaigns[key].params = params;
    }
  }

  const links = input.links || {};
  if (links.courseUrl !== undefined) s.links.courseUrl = url(links.courseUrl, 'Course link') || DEFAULTS.links.courseUrl;
  if (links.replayLink !== undefined) s.links.replayLink = url(links.replayLink, 'Replay link');
  if (links.studentCommunityLink !== undefined) s.links.studentCommunityLink = url(links.studentCommunityLink, 'Student community link');
  if (links.offerPrice !== undefined) s.links.offerPrice = String(num(links.offerPrice, 'Offer price', 0, 10000000));
  for (const [field, label] of [['counsellorPhone', 'Counsellor phone'], ['whatsappNumber', 'WhatsApp number']]) {
    if (links[field] === undefined) continue;
    const digits = String(links[field]).replace(/\D/g, '');
    if (digits && (digits.length < 10 || digits.length > 15)) errors.push(`${label} must be 10-15 digits with country code`);
    else if (!digits && field === 'whatsappNumber') errors.push('WhatsApp number is required');
    else s.links[field] = digits;
  }

  if (errors.length) throw Object.assign(new Error(errors.join('; ')), { status: 400 });
  return s;
}

// ---------- storage ----------

function diff(value, defaults) {
  if (JSON.stringify(value) === JSON.stringify(defaults)) return undefined;
  if (value && typeof value === 'object' && !Array.isArray(value) && defaults && typeof defaults === 'object') {
    const out = {};
    for (const k of Object.keys(value)) {
      const d = diff(value[k], defaults[k]);
      if (d !== undefined) out[k] = d;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return value;
}

function merge(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = k in base ? merge(base[k], v) : out[k];
  return out;
}

async function ensureTable() {
  const time = db.client === 'mysql' ? 'DATETIME(3)' : 'TIMESTAMP WITH TIME ZONE';
  await db.query(
    `CREATE TABLE IF NOT EXISTS app_settings (setting_key VARCHAR(100) PRIMARY KEY, setting_value TEXT NOT NULL, updated_at ${time})`
  );
}

// Small JSON key/value store in app_settings with resilient in-memory & file cache
const SETTINGS_FILE = path.join(__dirname, '..', 'scratch', 'app_settings.json');
const inMemorySettingsCache = {};

function readFileSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) || {};
    }
  } catch (e) {}
  return {};
}

function writeFileSetting(key, data) {
  try {
    const dir = path.dirname(SETTINGS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const current = readFileSettings();
    current[key] = data;
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(current, null, 2), 'utf8');
  } catch (e) {}
}

async function getValue(key, fallback = null) {
  try {
    const res = await db.query('SELECT setting_value FROM app_settings WHERE setting_key = $1', [key]);
    if (res.rows[0]) return JSON.parse(res.rows[0].setting_value);
  } catch (err) {}
  if (key in inMemorySettingsCache) return inMemorySettingsCache[key];
  const fileSettings = readFileSettings();
  if (key in fileSettings) {
    inMemorySettingsCache[key] = fileSettings[key];
    return fileSettings[key];
  }
  return fallback;
}

async function setValue(key, data) {
  inMemorySettingsCache[key] = data;
  writeFileSetting(key, data);
  try {
    const value = JSON.stringify(data ?? null);
    const updated = await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
    if (updated.rowCount) return;
    try {
      await db.query('INSERT INTO app_settings (setting_key, setting_value, updated_at) VALUES ($1, $2, $3)', [key, value, new Date()]);
    } catch (err) {
      if (!db.isDuplicateError(err)) throw err;
      await db.query('UPDATE app_settings SET setting_value = $1, updated_at = $2 WHERE setting_key = $3', [value, new Date(), key]);
    }
  } catch (err) {}
}

const readOverrides = () => getValue(SETTINGS_KEY, {});
const writeOverrides = (overrides) => setValue(SETTINGS_KEY, overrides || {});

async function load() {
  await ensureTable();
  const overrides = await readOverrides();
  try {
    apply(validate(merge(DEFAULTS, overrides)));
  } catch (err) {
    console.error('Saved editor settings are invalid and were ignored:', err.message);
    apply(DEFAULTS);
  }
  return current();
}

// A schedule change drops upcoming sessions nobody has registered for, so they are re-planned
// on the new schedule. Sessions with registrations are kept (reschedule them in the Webinars tab).
async function replanSessions(streamCodes) {
  const kept = {};
  for (const code of streamCodes) {
    await db.query(
      `DELETE FROM webinar_sessions WHERE stream = $1 AND status = 'SCHEDULED' AND scheduled_at > $2
       AND NOT EXISTS (SELECT 1 FROM webinar_registrations r WHERE r.session_id = webinar_sessions.id)`,
      [code, new Date()]
    );
    const left = await db.query(`SELECT COUNT(*) AS n FROM webinar_sessions WHERE stream = $1 AND status = 'SCHEDULED' AND scheduled_at > $2`, [
      code,
      new Date(),
    ]);
    if (Number(left.rows[0].n)) kept[code] = Number(left.rows[0].n);
  }
  return kept;
}

async function save(input) {
  const before = current();
  const next = validate(input);
  apply(next);
  await writeOverrides(diff(next, DEFAULTS));
  const changedSchedules = config.STREAM_ORDER.filter((code) => before.streams[code].schedule !== next.streams[code].schedule);
  const keptSessions = await replanSessions(changedSchedules);
  return { settings: current(), changedSchedules, keptSessions };
}

async function reset() {
  const before = current();
  apply(DEFAULTS);
  await writeOverrides({});
  const changedSchedules = config.STREAM_ORDER.filter((code) => before.streams[code].schedule !== DEFAULTS.streams[code].schedule);
  return { settings: current(), changedSchedules, keptSessions: await replanSessions(changedSchedules) };
}

module.exports = { load, save, reset, current, DEFAULTS, getValue, setValue };
