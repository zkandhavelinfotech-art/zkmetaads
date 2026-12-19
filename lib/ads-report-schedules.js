const crypto = require('crypto');
const settings = require('./settings');
const reporting = require('./ads-reporting');

const KEY = 'ads_report_schedules';
const TIME_ZONE = 'Asia/Kolkata';

function keyFor(tenantId = 'global') {
  const tid = String(tenantId || 'global').trim().toLowerCase();
  return tid === 'global' ? KEY : `${KEY}_${tid}`;
}

async function list(tenantId = 'global') { return (await settings.getValue(keyFor(tenantId), [])) || []; }

async function create(payload = {}, tenantId = 'global') {
  const tid = String(tenantId || 'global').trim().toLowerCase();
  const name = String(payload.name || 'Scheduled advertising report').trim().slice(0, 100);
  const frequency = String(payload.frequency || '').toUpperCase();
  const time = String(payload.time || '09:00');
  const emailTo = String(payload.emailTo || '').trim().toLowerCase();
  const clientId = tid === 'global' ? String(payload.clientId || 'all') : tid;
  const day = Number(payload.day || 1);
  if (!['DAILY', 'WEEKLY', 'MONTHLY'].includes(frequency)) throw Object.assign(new Error('Choose a daily, weekly, or monthly schedule.'), { status: 400 });
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Object.assign(new Error('Choose a valid 24-hour generation time.'), { status: 400 });
  if (frequency === 'WEEKLY' && (!Number.isInteger(day) || day < 0 || day > 6)) throw Object.assign(new Error('Choose a valid weekday.'), { status: 400 });
  if (frequency === 'MONTHLY' && (!Number.isInteger(day) || day < 1 || day > 28)) throw Object.assign(new Error('Choose a day from 1 to 28.'), { status: 400 });
  if (emailTo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTo)) throw Object.assign(new Error('Enter a valid report recipient email.'), { status: 400, code: 'REPORT_EMAIL_INVALID' });
  if (emailTo && !require('./report-delivery').isConfigured()) throw Object.assign(new Error('Email delivery is not configured yet. Ask your platform administrator to configure the report sender.'), { status: 503, code: 'REPORT_EMAIL_NOT_CONFIGURED' });
  const schedules = await list(tid);
  const schedule = { id: crypto.randomUUID(), name, frequency, time, clientId, day, emailTo: emailTo || null, createdAt: new Date().toISOString(), lastRunKey: null, lastRunAt: null, lastReport: null, lastError: null, lastDeliveryStatus: emailTo ? 'PENDING_FIRST_RUN' : 'IN_APP_ONLY', lastDeliveryAt: null, lastDeliveryError: null };
  schedules.push(schedule);
  await settings.setValue(keyFor(tid), schedules);
  return { ...schedule, tenantId: tid };
}

async function remove(id, tenantId = 'global') {
  const tid = String(tenantId || 'global').trim().toLowerCase();
  const schedules = await list(tid);
  const next = schedules.filter(item => item.id !== id);
  if (next.length === schedules.length) throw Object.assign(new Error('Report schedule not found.'), { status: 404 });
  await settings.setValue(keyFor(tid), next);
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
  const tenants = await require('../db').query('SELECT id FROM tenants ORDER BY id ASC').catch(() => ({ rows: [] }));
  const buckets = [{ tenantId: 'global', schedules: await list('global') }];
  for (const tenant of tenants.rows || []) buckets.push({ tenantId: String(tenant.id).toLowerCase(), schedules: await list(String(tenant.id)) });
  let changed = false;
  let schedulesRun = 0;
  for (const bucket of buckets) for (const item of bucket.schedules) {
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
      const report = await reporting.generateAgencyReport({ clientId: bucket.tenantId === 'global' ? (item.clientId || 'all') : bucket.tenantId, ...range });
      item.lastReport = report;
      item.lastError = null;
      item.lastRunAt = now.toISOString();
      if (item.emailTo) {
        try {
          let delivery;
          for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
              delivery = await require('./report-delivery').sendScheduledReport({ to: item.emailTo, report, idempotencyKey: `ads-report:${item.id}:${runKey}:${item.emailTo}` });
              break;
            } catch (error) {
              if (attempt === 2 || (error.status && error.status < 500 && error.status !== 429)) throw error;
              await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
            }
          }
          item.lastDeliveryStatus = 'DELIVERED';
          item.lastDeliveryAt = delivery.deliveredAt;
          item.lastDeliveryError = null;
        } catch (error) {
          item.lastDeliveryStatus = 'FAILED';
          item.lastDeliveryAt = now.toISOString();
          item.lastDeliveryError = String(error.message || 'Email report delivery failed.').slice(0, 500);
        }
      } else item.lastDeliveryStatus = 'IN_APP_ONLY';
    } catch (error) {
      item.lastError = error.message || 'Scheduled report generation failed.';
      item.lastRunAt = now.toISOString();
    }
    item.lastRunKey = runKey;
    changed = true;
    schedulesRun += 1;
  }
  if (changed) for (const bucket of buckets) await settings.setValue(keyFor(bucket.tenantId), bucket.schedules);
  return { checkedAt: now.toISOString(), schedulesRun };
}

module.exports = { list, create, remove, runDueSchedules };
