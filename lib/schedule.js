// Webinar schedule helpers. All schedules are IST (UTC+5:30, no daylight saving).
const IST_OFFSET_MS = 330 * 60 * 1000;
const DAYS = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };

// "SAT 11:00" -> every Saturday; "4TH FRI 19:00" -> 4th Friday of each month.
function parseSchedule(spec) {
  const m = String(spec)
    .trim()
    .toUpperCase()
    .match(/^(?:([1-5])(?:ST|ND|RD|TH)?\s+)?(SUN|MON|TUE|WED|THU|FRI|SAT)[A-Z]*\s+(\d{1,2}):(\d{2})$/);
  if (!m) throw new Error(`Invalid webinar schedule "${spec}". Use e.g. "SAT 11:00" or "4TH FRI 19:00".`);
  return { nth: m[1] ? Number(m[1]) : null, weekday: DAYS[m[2]], hour: Number(m[3]), minute: Number(m[4]) };
}

// First occurrence of the schedule strictly after `after`.
function nextOccurrence(spec, after = new Date()) {
  const rule = typeof spec === 'string' ? parseSchedule(spec) : spec;
  const istNow = new Date(after.getTime() + IST_OFFSET_MS);
  for (let i = 0; i < 400; i++) {
    const day = new Date(Date.UTC(istNow.getUTCFullYear(), istNow.getUTCMonth(), istNow.getUTCDate() + i));
    if (day.getUTCDay() !== rule.weekday) continue;
    if (rule.nth && Math.ceil(day.getUTCDate() / 7) !== rule.nth) continue;
    const at = new Date(
      Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), rule.hour, rule.minute) - IST_OFFSET_MS
    );
    if (at > after) return at;
  }
  throw new Error(`No upcoming date found for schedule "${spec}"`);
}

function formatIST(date) {
  if (!date) return 'TBA';
  return (
    new Date(date).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }) + ' IST'
  );
}

// Split date / time, for templates that show them on separate lines.
const formatISTDate = (date) =>
  date ? new Date(date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'TBA';
const formatISTClock = (date) =>
  date
    ? new Date(date).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase() + ' IST'
    : 'TBA';

module.exports = { parseSchedule, nextOccurrence, formatIST, formatISTDate, formatISTClock };
