import { CONFIG } from '../config.js';
import { emptyState, rollover, dateStr } from './logic.js';

export function saveState(s) {
  try {
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    return false;
  }
}

const num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
const STATUS = ['idle', 'running', 'confirmed', 'stopped', 'calling', 'finished'];

function cleanHistory(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((h) => h && typeof h.date === 'string')
    .map((h) => ({ date: h.date, total: num(h.total, num(h.dokter, 0) + num(h.trial, 0)), hadir: num(h.hadir, 0), angus: num(h.angus, 0) }));
}

function read(key) {
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
}

// Baca localStorage dengan aman; data rusak diabaikan, bukan bikin crash.
export function boot() {
  const today = dateStr();
  let s = null;
  let wasActive = false;
  const o = read(CONFIG.STORAGE_KEY);
  if (o && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && Array.isArray(o.log)) {
    s = {
      ...emptyState(o.date, cleanHistory(o.history), o.muted),
      current: Math.min(CONFIG.MAX, Math.max(1, Math.floor(num(o.current, 1)))),
      status: STATUS.indexOf(o.status) >= 0 ? o.status : 'idle',
      autoNext: !!o.autoNext,
      frozenMs: num(o.frozenMs, 0),
      log: o.log,
    };
    if (s.status === 'running' || s.status === 'calling') {
      // halaman dibuka ulang saat timer jalan: jangan lanjut diam-diam
      s = { ...s, status: 'stopped', frozenMs: null };
      wasActive = true;
    } else if (s.status !== 'confirmed') {
      s.frozenMs = null;
    }
  } else if (!o) {
    // pertama kali memakai versi ini: pindahkan riwayat dari versi lama (jika ada)
    const old = read(CONFIG.OLD_STORAGE_KEY);
    if (old && old.history) s = emptyState(today, cleanHistory(old.history));
  }
  s = rollover(s || emptyState(today), today);
  return { state: s, wasActive, storageOk: saveState(s) };
}
