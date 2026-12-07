const crypto = require('crypto');
const settings = require('./settings');
const reporting = require('./ads-reporting');

const KEY = 'ads_report_schedules';
const TIME_ZONE = 'Asia/Kolkata';

async function list() { return (await settings.getValue(KEY, [])) || []; }

async function create(payload = {}) {
  const name = String(payload.name || 'Scheduled advertising report').trim().slice(0, 100);
  const frequency = String(payload.frequency || '').toUpperCase();
  const time = String(payload.time || '09:00');
  const clientId = String(payload.clientId || 'all');
  const day = Number(payload.day || 1);
  if (!['DAILY', 'WEEKLY', 'MONTHLY'].includes(frequency)) throw Object.assign(new Error('Choose a daily, weekly, or monthly schedule.'), { status: 400 });
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Object.assign(new Error('Choose a valid 24-hour generation time.'), { status: 400 });
  if (frequency === 'WEEKLY' && (!Number.isInteger(day) || day < 0 || day > 6)) throw Object.assign(new Error('Choose a valid weekday.'), { status: 400 });
  if (frequency === 'MONTHLY' && (!Number.isInteger(day) || day < 1 || day > 28)) throw Object.assign(new Error('Choose a day from 1 to 28.'), { status: 400 });
  const schedules = await list();
  const schedule = { id: crypto.randomUUID(), name, frequency, time, clientId, day, createdAt: new Date().toISOString(), lastRunKey: null, lastRunAt: null, lastReport: null, lastError: null };
  schedules.push(schedule);
  await settings.setValue(KEY, schedules);
  return schedule;
}

async function remove(id) {
  const schedules = await list();
  const next = schedules.filter(item => item.id !== id);
  if (next.length === schedules.length) throw Object.assign(new Error('Report schedule not found.'), { status: 404 });
  await settings.setValue(KEY, next);
  return { success: true, id };
}

function localParts(date = new Date()) {
  const pieces = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(date);
  return Object.fromEntries(pieces.map(part => [part.type, part.value]));
}

function previousPeriod(schedule, parts) {
  const today = new Date(`${parts.year}-${parts.month}-${parts.day}T00:00:00Z`);
  if (schedule.frequency === 'DAILY') {
    today.setUTCDate(today.getUTCDate() - 1);
    const date = today.toISOString().slice(0, 10);
    return { from: date, to: date };
  }
  if (schedule.frequency === 'WEEKLY') {
    const currentMonday = new Date(today);
    currentMonday.setUTCDate(today.getUTCDate() - ((today.getUTCDay() + 6) % 7));
    const end = new Date(currentMonday); end.setUTCDate(end.getUTCDate() - 1);
    const start = new Date(end); start.setUTCDate(end.getUTCDate() - 6);
    return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
  }
  const firstThisMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const end = new Date(firstThisMonth); end.setUTCDate(end.getUTCDate() - 1);
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

async function runDueSchedules(now = new Date()) {
  const parts = localParts(now);
  const currentMinute = `${parts.hour}:${parts.minute}`;
  const schedules = await list();
  let changed = false;
  for (const item of schedules) {
    if (item.time !== currentMinute) continue;
    if (item.frequency === 'WEEKLY') {
      const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
      if (weekday !== Number(item.day)) continue;
    }
    if (item.frequency === 'MONTHLY' && Number(parts.day) !== Number(item.day)) continue;
    const runKey = `${parts.year}-${parts.month}-${parts.day}`;
    if (item.lastRunKey === runKey) continue;
    const range = previousPeriod(item, parts);
    try {
      const report = await reporting.generateAgencyReport({ clientId: item.clientId || 'all', ...range });
      item.lastReport = report;
      item.lastError = null;
      item.lastRunAt = now.toISOString();
    } catch (error) {
      item.lastError = error.message || 'Scheduled report generation failed.';
      item.lastRunAt = now.toISOString();
    }
    item.lastRunKey = runKey;
    changed = true;
  }
  if (changed) await settings.setValue(KEY, schedules);
  return { checkedAt: now.toISOString(), schedulesRun: schedules.filter(item => item.lastRunKey === `${parts.year}-${parts.month}-${parts.day}`).length };
}

module.exports = { list, create, remove, runDueSchedules };
