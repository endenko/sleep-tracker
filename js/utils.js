// SleepTracker — pure helpers
export const STORAGE_KEY = 'sleep-tracker:state:v1';

export function dateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(d, n) {
  const out = new Date(d);
  out.setDate(out.getDate() + n);
  return out;
}

export function parseTime(hhmm) {
  const m = String(hhmm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return { hours: h, minutes: min };
}

export function durationMinutes(bedtime, waketime) {
  const bed = parseTime(bedtime);
  const wake = parseTime(waketime);
  if (!bed || !wake) return null;
  const bedMin = bed.hours * 60 + bed.minutes;
  const wakeMin = wake.hours * 60 + wake.minutes;
  let diff = wakeMin - bedMin;
  if (diff < 0) diff += 24 * 60; // overnight
  return diff;
}

export function formatDuration(minutes) {
  const m = Math.round(Number(minutes) || 0);
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return `${h}h ${rest}p`;
}

export function durationHours(bedtime, waketime) {
  const m = durationMinutes(bedtime, waketime);
  return m == null ? 0 : Math.round((m / 60) * 10) / 10;
}

export function normalizeEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date || '') ? raw.date : dateStr();
  const bedtime = parseTime(raw.bedtime) ? raw.bedtime : '23:00';
  const waketime = parseTime(raw.waketime) ? raw.waketime : '07:00';
  const quality = Math.max(1, Math.min(5, Math.round(Number(raw.quality) || 3)));
  const notes = String(raw.notes || '').trim().slice(0, 300);
  return {
    id: raw.id || genId('sl'),
    date,
    bedtime,
    waketime,
    quality,
    notes,
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export function normalizeState(raw) {
  const base = { version: 1, entries: [] };
  if (!raw || typeof raw !== 'object') return base;
  const entries = Array.isArray(raw.entries) ? raw.entries.map(normalizeEntry).filter(Boolean) : [];
  return { version: 1, entries };
}

export function avgDuration(entries) {
  const valid = (entries || []).map(e => durationHours(e.bedtime, e.waketime)).filter(h => h > 0);
  if (!valid.length) return 0;
  return Math.round((valid.reduce((s, h) => s + h, 0) / valid.length) * 10) / 10;
}

export function bestNight(entries) {
  let best = null;
  (entries || []).forEach(e => {
    const h = durationHours(e.bedtime, e.waketime);
    if (!best || h > best.hours) best = { date: e.date, hours: h, quality: e.quality };
  });
  return best;
}

export function qualityAverage(entries) {
  const valid = (entries || []).filter(e => e.quality > 0);
  if (!valid.length) return 0;
  return Math.round((valid.reduce((s, e) => s + e.quality, 0) / valid.length) * 10) / 10;
}

export function sleepStreak(entries, today = dateStr()) {
  const dates = new Set((entries || []).map(e => e.date));
  if (!dates.has(today)) return 0;
  let count = 0;
  let d = new Date(today + 'T00:00:00');
  while (dates.has(dateStr(d))) {
    count++;
    d = addDays(d, -1);
  }
  return count;
}

export function weekSleep(entries, weekStartDate) {
  const start = weekStartDate instanceof Date ? weekStartDate : new Date(weekStartDate + 'T00:00:00');
  const days = Array.from({ length: 7 }, (_, i) => dateStr(addDays(start, i)));
  return days.map(d => {
    const day = (entries || []).filter(e => e.date === d);
    const hours = day.length ? durationHours(day[0].bedtime, day[0].waketime) : 0;
    return { date: d, hours, count: day.length };
  });
}

export function searchEntries(entries, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return entries;
  return (entries || []).filter(e =>
    e.date.includes(q)
    || (e.notes || '').toLowerCase().includes(q)
    || e.bedtime.includes(q)
    || e.waketime.includes(q)
  );
}

export function sortEntries(entries, sortBy) {
  const arr = [...(entries || [])];
  if (sortBy === 'duration') return arr.sort((a, b) => durationHours(b.bedtime, b.waketime) - durationHours(a.bedtime, a.waketime));
  if (sortBy === 'date' || sortBy === 'default') return arr.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (sortBy === 'quality') return arr.sort((a, b) => b.quality - a.quality);
  return arr;
}

export function qualityLabel(q) {
  return ({ 1: 'Rất kém 😩', 2: 'Kém 😔', 3: 'Bình thường 😐', 4: 'Tốt 🙂', 5: 'Xuất sắc 😄' })[Number(q)] || 'Bình thường 😐';
}

export function genId(prefix = 'sl') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function weekStart(d = new Date()) {
  const out = new Date(d);
  const day = out.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  out.setDate(out.getDate() + offset);
  out.setHours(0, 0, 0, 0);
  return out;
}
