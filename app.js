// SleepTracker — app logic
import {
  STORAGE_KEY, dateStr, addDays, parseTime, durationMinutes, formatDuration,
  durationHours, normalizeEntry, normalizeState, avgDuration, bestNight,
  qualityAverage, sleepStreak, weekSleep, searchEntries, sortEntries, qualityLabel, weekStart,
  genId,
} from './js/utils.js';
import { SEED_ENTRIES } from './js/data.js';

const $ = id => document.getElementById(id);

let currentWeek = weekStart(new Date());
let quality = 3;
let editingId = null;

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    if (!normalized.entries.length) return seed();
    return normalized;
  } catch {
    return seed();
  }
}

function seed() {
  const today = new Date();
  const entries = SEED_ENTRIES.map(s => {
    let date;
    if (s.date === 'today') date = dateStr(today);
    else if (/^-(\d+)d$/.test(s.date)) {
      const n = Number(s.date.match(/^-(\d+)d$/)[1]);
      date = dateStr(addDays(today, -n));
    } else date = dateStr(today);
    return normalizeEntry({ ...s, date, createdAt: new Date().toISOString() });
  }).filter(Boolean);
  const s = normalizeState({ entries });
  save(s);
  return s;
}

function save(s = state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2200);
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function setView(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
  if (name === 'dashboard') renderDashboard();
  if (name === 'history') renderHistory();
  if (name === 'log') renderLog();
}

// ---------- dashboard ----------
function renderDashboard() {
  const today = dateStr();
  const entries = state.entries;
  const avg = avgDuration(entries);
  const best = bestNight(entries);
  const qAvg = qualityAverage(entries);
  const streak = sleepStreak(entries, today);

  $('statsGrid').innerHTML = `
    <div class="stat-card"><div class="label">Trung bình</div><div class="value">${avg}h</div><div class="sub">mỗi đêm</div></div>
    <div class="stat-card"><div class="label">Chuỗi ngày</div><div class="value">🔥 ${streak}</div><div class="sub">ngày liên tiếp</div></div>
    <div class="stat-card"><div class="label">Giấc tốt nhất</div><div class="value gold">${best ? `${best.hours}h` : '—'}</div><div class="sub">${best ? best.date : ''}</div></div>
    <div class="stat-card"><div class="label">Chất lượng TB</div><div class="value">${qAvg} / 5</div><div class="sub">tổng thể</div></div>
  `;

  // week bars
  const week = weekSleep(entries, currentWeek);
  const maxHours = Math.max(8, ...week.map(d => d.hours));
  $('weekBars').innerHTML = week.map(d => {
    const isToday = d.date === today;
    const height = d.hours ? Math.max(10, (d.hours / maxHours) * 100) : 4;
    const dayLabel = ['CN','T2','T3','T4','T5','T6','T7'][new Date(d.date + 'T00:00:00').getDay()];
    return `
      <div class="week-bar ${isToday ? 'today' : ''}">
        <div class="bar-track"><div class="bar-fill" style="height:${height}%"></div></div>
        <div class="bar-label">${dayLabel}</div>
        <div class="bar-value">${d.hours ? d.hours.toFixed(1) + 'h' : '—'}</div>
      </div>`;
  }).join('');

  // recent 5
  const recent = [...entries].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5);
  $('recentSleep').innerHTML = recent.length
    ? recent.map(e => {
        const h = durationHours(e.bedtime, e.waketime);
        const stars = '★'.repeat(e.quality) + '☆'.repeat(5 - e.quality);
        return `
          <div class="recent-item">
            <div class="recent-emoji">😴</div>
            <div class="recent-info">
              <div class="recent-title">${escapeHtml(e.date)}</div>
              <div class="recent-meta">${e.bedtime} → ${e.waketime} · ${formatDuration(durationMinutes(e.bedtime, e.waketime))}</div>
            </div>
            <div class="recent-stars">${stars}</div>
          </div>`;
      }).join('')
    : '<div class="empty">Chưa có giấc ngủ nào 😴</div>';

  $('topbarStats').innerHTML = `<span class="stat-pill">😴 <strong>${avg}h</strong></span><span class="stat-pill">🔥 <strong>${streak}</strong> ngày</span>`;
}

// ---------- history ----------
function renderHistory() {
  const q = $('searchInput').value;
  const sortBy = $('sortBy').value;
  const filtered = searchEntries(state.entries, q);
  const sorted = sortEntries(filtered, sortBy);
  $('historyList').innerHTML = sorted.length
    ? sorted.map(e => {
        const h = durationHours(e.bedtime, e.waketime);
        const stars = '★'.repeat(e.quality) + '☆'.repeat(5 - e.quality);
        return `
          <div class="sleep-row">
            <div class="sleep-info">
              <div class="sleep-date">${escapeHtml(e.date)}</div>
              <div class="sleep-meta">${e.bedtime} → ${e.waketime}${e.notes ? ` · ${escapeHtml(e.notes)}` : ''}</div>
            </div>
            <div class="sleep-quality"><span style="color:var(--gold);letter-spacing:1px">${stars}</span></div>
            <div class="sleep-duration">${h ? h.toFixed(1) + 'h' : '—'}</div>
            <button class="sleep-del" data-action="delete" data-id="${e.id}" aria-label="Xóa">✕</button>
          </div>`;
      }).join('')
    : '<div class="empty">Không tìm thấy giấc ngủ</div>';

  $('historyList').querySelectorAll('[data-action="delete"]').forEach(btn => {
    btn.addEventListener('click', () => deleteEntry(btn.dataset.id));
  });
}

function deleteEntry(id) {
  const e = state.entries.find(x => x.id === id);
  state.entries = state.entries.filter(x => x.id !== id);
  save();
  renderHistory();
  renderDashboard();
  toast(`Đã xóa giấc ngủ ${e ? e.date : ''}`);
}

// ---------- log ----------
function renderLog() {
  $('fDate').value = $('fDate').value || dateStr();
  updateDurationPreview();
}

function updateDurationPreview() {
  const h = durationHours($('fBedtime').value, $('fWaketime').value);
  $('durationPreview').textContent = `Thời gian ngủ: ${h ? h.toFixed(1) + 'h' : '—'}`;
}

function renderQualitySelector() {
  $('qualitySelector').querySelectorAll('button').forEach(btn => {
    btn.classList.toggle('on', Number(btn.dataset.q) === quality);
  });
}

function startEdit(id) {
  const e = state.entries.find(x => x.id === id);
  if (!e) return;
  editingId = id;
  quality = e.quality;
  $('fDate').value = e.date;
  $('fBedtime').value = e.bedtime;
  $('fWaketime').value = e.waketime;
  $('fNotes').value = e.notes || '';
  $('logTitle').textContent = '✏️ Sửa giấc ngủ';
  $('btnCancelEdit').style.display = 'inline-block';
  setView('log');
  renderQualitySelector();
  updateDurationPreview();
}

function cancelEdit() {
  editingId = null;
  quality = 3;
  $('logTitle').textContent = '➕ Ghi giấc ngủ';
  $('btnCancelEdit').style.display = 'none';
  $('sleepForm').reset();
  $('fBedtime').value = '23:00';
  $('fWaketime').value = '07:00';
  $('fDate').value = dateStr();
  renderQualitySelector();
  updateDurationPreview();
}

function submitSleep(e) {
  e.preventDefault();
  const payload = {
    id: editingId || genId('sl'),
    date: $('fDate').value || dateStr(),
    bedtime: $('fBedtime').value,
    waketime: $('fWaketime').value,
    quality,
    notes: $('fNotes').value,
    createdAt: editingId ? state.entries.find(x => x.id === editingId)?.createdAt : new Date().toISOString(),
  };
  const entry = normalizeEntry(payload);
  if (!entry) { toast('Dữ liệu không hợp lệ'); return; }
  if (editingId) {
    state.entries = state.entries.map(x => x.id === editingId ? entry : x);
    toast('Đã cập nhật giấc ngủ');
  } else {
    state.entries.push(entry);
    toast('Đã lưu giấc ngủ');
  }
  save();
  cancelEdit();
  setView('history');
  renderDashboard();
}

// ---------- init ----------
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.view)));
  $('searchInput').addEventListener('input', () => renderHistory());
  $('sortBy').addEventListener('change', () => renderHistory());
  $('sleepForm').addEventListener('submit', submitSleep);
  $('btnCancelEdit').addEventListener('click', () => { cancelEdit(); setView('history'); });
  $('qualitySelector').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      quality = Number(btn.dataset.q);
      renderQualitySelector();
    });
  });
  ['fBedtime', 'fWaketime'].forEach(id => {
    $(id).addEventListener('change', updateDurationPreview);
    $(id).addEventListener('input', updateDurationPreview);
  });
  $('fDate').value = dateStr();
  renderQualitySelector();
  updateDurationPreview();
  renderDashboard();
});
