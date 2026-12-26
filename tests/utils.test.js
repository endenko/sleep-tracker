import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dateStr, addDays, parseTime, durationMinutes, formatDuration, durationHours,
  normalizeEntry, normalizeState, avgDuration, bestNight, qualityAverage,
  sleepStreak, weekSleep, searchEntries, sortEntries, qualityLabel, weekStart,
} from '../js/utils.js';
import { SEED_ENTRIES } from '../js/data.js';

test('dateStr and addDays', () => {
  assert.equal(dateStr(new Date(2026, 11, 26)), '2026-12-26');
  assert.equal(dateStr(addDays(new Date(2026, 0, 31), 1)), '2026-02-01');
});

test('parseTime parses valid and rejects invalid', () => {
  assert.deepEqual(parseTime('23:30'), { hours: 23, minutes: 30 });
  assert.equal(parseTime('25:00'), null);
  assert.equal(parseTime('garbage'), null);
});

test('durationMinutes handles overnight', () => {
  assert.equal(durationMinutes('23:00', '07:00'), 8 * 60);
  assert.equal(durationMinutes('22:30', '06:00'), 7 * 60 + 30);
  assert.equal(durationMinutes('23:30', '06:30'), 7 * 60);
});

test('formatDuration renders hours and minutes', () => {
  assert.equal(formatDuration(480), '8h 0p');
  assert.equal(formatDuration(510), '8h 30p');
});

test('durationHours returns 1-decimal', () => {
  assert.equal(durationHours('23:00', '07:00'), 8);
});

test('normalizeEntry coerces', () => {
  const e = normalizeEntry({ date: 'bogus', bedtime: '25:00', waketime: '07:00', quality: 9, notes: '  hello  ' });
  assert.equal(e.bedtime, '23:00'); // fallback
  assert.equal(e.quality, 5);
  assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(e.notes, 'hello');
});

test('normalizeState strips invalid entries', () => {
  const s = normalizeState({ entries: [null, { date: '2026-12-26', bedtime: '23:00', waketime: '07:00', quality: 4 }] });
  assert.equal(s.entries.length, 1);
});

test('avgDuration computes mean', () => {
  const entries = [
    { bedtime: '23:00', waketime: '07:00' },
    { bedtime: '23:30', waketime: '06:30' },
  ];
  const avg = avgDuration(entries);
  assert.equal(avg, 7.5);
});

test('bestNight returns longest', () => {
  const entries = [
    { date: '2026-12-24', bedtime: '22:00', waketime: '07:30', quality: 5 },
    { date: '2026-12-25', bedtime: '23:30', waketime: '06:00', quality: 3 },
  ];
  const best = bestNight(entries);
  assert.equal(best.date, '2026-12-24');
  assert.equal(best.hours, 9.5);
});

test('qualityAverage computes mean', () => {
  const entries = [{ quality: 5 }, { quality: 3 }, { quality: 4 }];
  assert.equal(qualityAverage(entries), 4);
});

test('sleepStreak counts consecutive days ending today', () => {
  const today = dateStr();
  const entries = [
    { date: today },
    { date: dateStr(addDays(new Date(today + 'T00:00:00'), -1)) },
    { date: dateStr(addDays(new Date(today + 'T00:00:00'), -2)) },
    { date: dateStr(addDays(new Date(today + 'T00:00:00'), -5)) },
  ];
  assert.equal(sleepStreak(entries, today), 3);
});

test('weekSleep returns 7 days', () => {
  const start = weekStart(new Date(2026, 11, 26));
  const week = weekSleep([{ date: '2026-12-21', bedtime: '23:00', waketime: '07:00' }], start);
  assert.equal(week.length, 7);
  assert.equal(week[0].date, '2026-12-21');
});

test('searchEntries filters', () => {
  const entries = [
    { date: '2026-12-26', bedtime: '23:00', waketime: '07:00', notes: 'ngon', quality: 4 },
    { date: '2026-12-25', bedtime: '01:00', waketime: '08:00', notes: 'lệch', quality: 2 },
  ];
  assert.equal(searchEntries(entries, 'ngon').length, 1);
  assert.equal(searchEntries(entries, '2026-12-25').length, 1);
});

test('sortEntries sorts by date/duration/quality', () => {
  const entries = [
    { date: '2026-12-24', bedtime: '23:00', waketime: '07:00', quality: 4 },
    { date: '2026-12-26', bedtime: '22:00', waketime: '07:00', quality: 5 },
    { date: '2026-12-25', bedtime: '23:30', waketime: '06:30', quality: 3 },
  ];
  assert.equal(sortEntries(entries, 'date')[0].date, '2026-12-26');
  assert.equal(sortEntries(entries, 'duration')[0].date, '2026-12-26'); // 9h vs 8h
  assert.equal(sortEntries(entries, 'quality')[0].date, '2026-12-26');
});

test('qualityLabel maps levels', () => {
  assert.ok(qualityLabel(5).includes('Xuất sắc'));
  assert.ok(qualityLabel(1).includes('Rất kém'));
});

test('seed entries structure', () => {
  assert.ok(SEED_ENTRIES.length >= 6);
  SEED_ENTRIES.forEach(e => assert.ok(e.mood !== undefined || e.quality !== undefined));
});
