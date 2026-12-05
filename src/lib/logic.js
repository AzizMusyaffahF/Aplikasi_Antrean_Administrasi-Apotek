// Logika murni (tanpa React, tanpa suara). Setiap aksi menerima state dan
// mengembalikan { s: stateBaru, call: nomorYangHarusDibunyikan | null }.
// Hanya ada satu timer global (lihat tick) sehingga tidak mungkin ada double-timer.
import { CONFIG } from '../config.js';

const MAX = CONFIG.MAX;
export const pad = (n) => (n < 10 ? '0' : '') + n;
export const dateStr = (d) => {
  d = d || new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
export const timeStr = (d) => pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());

// status: idle | running | confirmed | stopped | calling | finished
export function emptyState(date, history, muted) {
  return {
    v: 2, date, current: 1, status: 'idle', autoNext: false, muted: !!muted,
    callCount: 0, startedAt: null, frozenMs: null, lastCallAt: null,
    log: [], history: history || [],
  };
}

const CLEAR = { callCount: 0, startedAt: null, frozenMs: null, lastCallAt: null };
const out = (s, call) => ({ s, call: call || null });
const noop = (s) => out(s, null);
const halt = (s) => ({ ...s, status: 'stopped', ...CLEAR });
const done = (s) => ({ ...s, status: 'finished', ...CLEAR });
const inList = (x, list) => list.indexOf(x) >= 0;

// Ringkasan satu hari: total = jumlah nomor berbeda yang dipanggil.
export function summarize(s) {
  const seen = {};
  let hadir = 0, angus = 0;
  s.log.forEach((e) => {
    if (e.status === 'Dipanggil') seen[e.number] = 1;
    else if (e.status === 'Hadir') hadir++;
    else if (e.status === 'Angus') angus++;
  });
  return { date: s.date, total: Object.keys(seen).length, hadir, angus };
}

// Ganti hari: simpan ringkasan hari lama ke history, mulai hari baru dari nomor 1.
export function rollover(s, today) {
  if (s.date === today) return s;
  const history = s.history.filter((h) => h.date !== s.date);
  if (s.log.length > 0) history.push(summarize(s));
  history.sort((a, b) => (a.date < b.date ? -1 : 1));
  return emptyState(today, history, s.muted);
}

export function addLog(s, number, status, now) {
  const d = now || new Date();
  const last = s.log.length ? s.log[s.log.length - 1] : null;
  if (last && last.number === number && last.status === status) return s; // jangan dobel berturut-turut
  const entry = { id: d.getTime() + '-' + s.log.length, time: timeStr(d), number, status };
  return { ...s, log: s.log.concat(entry) };
}

// Mulai siklus 30 detik di nomor aktif; panggilan ke-1 langsung.
const begin = (s, d) => ({
  ...addLog(s, s.current, 'Dipanggil', d),
  status: 'running', callCount: 1, startedAt: d.getTime(), frozenMs: null, lastCallAt: d.getTime(),
});

/* ---------------- 6 tombol utama ---------------- */

// Mulai: panggil nomor aktif, Auto-Next aktif, timer 30 detik.
export function mulai(s, now) {
  if (!inList(s.status, ['idle', 'stopped', 'calling'])) return noop(s);
  return out(begin({ ...s, autoNext: true }, now || new Date()), s.current);
}

// Konfirmasi: hadir. Timer berhenti di sisa detik saat ini, nomor tidak pindah.
export function konfirmasi(s, now) {
  if (!inList(s.status, ['running', 'calling'])) return noop(s);
  const d = now || new Date();
  const frozen = s.status === 'running' ? Math.min(CONFIG.CYCLE_MS, Math.max(0, d.getTime() - s.startedAt)) : 0;
  return out({ ...addLog(s, s.current, 'Hadir', d), status: 'confirmed', startedAt: null, lastCallAt: null, frozenMs: frozen }, null);
}

// Lanjut (hanya setelah Konfirmasi): pindah nomor, Auto-Next aktif lagi, seperti Mulai.
export function lanjut(s, now) {
  if (s.status !== 'confirmed') return noop(s);
  if (s.current >= MAX) return out(done(s), null);
  const base = { ...s, current: s.current + 1, autoNext: true };
  return out(begin(base, now || new Date()), base.current);
}

export const toggleAutoNext = (s) => out({ ...s, autoNext: !s.autoNext }, null);

// Berhenti: hentikan timer/panggilan kapan saja (tanpa perlu Konfirmasi).
export function berhenti(s) {
  return inList(s.status, ['running', 'calling']) ? out(halt(s), null) : noop(s);
}

// Panggil Terus: ulangi suara nomor aktif tiap REPEAT_MS, tanpa pindah nomor dan tanpa ANGUS.
export function panggilTerus(s, now) {
  if (!inList(s.status, ['idle', 'stopped', 'running'])) return noop(s);
  const d = now || new Date();
  return out({
    ...addLog(s, s.current, 'Dipanggil', d),
    status: 'calling', callCount: 0, startedAt: null, frozenMs: null, lastCallAt: d.getTime(),
  }, s.current);
}

// Reset dari 1: bersihkan state aktif. Log hari ini & riwayat tetap ada.
export const reset = (s) => out({ ...emptyState(s.date, s.history, s.muted), log: s.log }, null);

/* ---------------- 6 tombol kendali cepat & koreksi ---------------- */

// +1: pindah ke nomor berikutnya dan langsung bunyikan panggilan pertama.
export function plus1(s, now) {
  if (s.current >= MAX) return noop(s);
  const d = now || new Date();
  const base = { ...s, current: s.current + 1 };
  if (s.autoNext) return out(begin(base, d), base.current);
  // mode manual: panggil sekali, tanpa timer
  return out(halt(addLog(base, base.current, 'Dipanggil', d)), base.current);
}

// Anguskan Sekarang: nomor aktif ANGUS, pindah ke berikutnya tanpa menunggu timer.
export function angusNow(s, now) {
  if (!inList(s.status, ['running', 'calling', 'stopped'])) return noop(s);
  const d = now || new Date();
  const logged = addLog(s, s.current, 'Angus', d);
  if (s.current >= MAX) return out(done(logged), null);
  const base = { ...logged, current: s.current + 1 };
  return s.autoNext ? out(begin(base, d), base.current) : out(halt(base), null);
}

// Koreksi Mundur (-1): minimal 1. Timer dihentikan supaya tidak ada yang berjalan diam-diam.
export function minus1(s) {
  if (s.current <= 1) return noop(s);
  return out(halt({ ...s, current: s.current - 1 }), null);
}

// Panggil Ulang 1x: bunyikan sekali saja, tanpa mengubah state.
export const callOnce = (s) => out(s, s.current);

export const toggleMute = (s) => out({ ...s, muted: !s.muted }, null);

// Set Nomor: loncat ke nomor 1..MAX. Timer dihentikan, belum memanggil.
export function setNumber(s, n) {
  n = parseInt(n, 10);
  if (!(n >= 1 && n <= MAX)) return noop(s);
  const base = { ...s, current: n };
  return out(s.status === 'idle' ? { ...base, ...CLEAR } : halt(base), null);
}

/* ---------------- timer tunggal ---------------- */

export const expectedCalls = (ms) => (ms >= 2 * CONFIG.CALL_STEP_MS ? 3 : ms >= CONFIG.CALL_STEP_MS ? 2 : 1);

// Dipanggil terus-menerus oleh ticker (5x per detik). Memakai jam sebenarnya,
// jadi tetap akurat walau browser sempat melambat.
export function tick(s, nowMs) {
  if (s.status === 'running') {
    const el = nowMs - s.startedAt;
    if (el >= CONFIG.CYCLE_MS) {
      const d = new Date(nowMs);
      const logged = addLog(s, s.current, 'Angus', d);
      if (s.current >= MAX) return out(done(logged), null);
      if (s.autoNext) {
        const base = { ...logged, current: s.current + 1 };
        return out(begin(base, d), base.current);
      }
      return out(halt(logged), null); // Auto-Next mati: ANGUS, tapi nomor tidak pindah
    }
    const want = expectedCalls(el);
    if (s.callCount < want) return out({ ...s, callCount: want, lastCallAt: nowMs }, s.current);
  } else if (s.status === 'calling' && nowMs - s.lastCallAt >= CONFIG.REPEAT_MS) {
    return out({ ...s, lastCallAt: nowMs }, s.current);
  }
  return noop(s);
}
