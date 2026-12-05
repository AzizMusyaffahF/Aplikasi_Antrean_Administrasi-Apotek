// Bel (Web Audio) + suara (Web Speech). Semua dibungkus try/catch supaya
// browser lama tidak crash: kalau tidak didukung, fungsi diam saja.
let ctx = null;

function getCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch (e) { ctx = null; }
  return ctx;
}

export function playBell() {
  const c = getCtx();
  if (!c) return false;
  try {
    if (c.state === 'suspended' && c.resume) c.resume();
    const t0 = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.exponentialRampToValueAtTime(0.6, t0 + 0.02);
    master.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
    master.connect(c.destination);
    [[880, 1], [1760, 0.4], [2640, 0.15]].forEach((p) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = p[0];
      g.gain.value = p[1];
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + 0.9);
    });
    return true;
  } catch (e) {
    return false;
  }
}

export const speechSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';

function indoVoice() {
  try {
    const v = window.speechSynthesis.getVoices() || [];
    for (let i = 0; i < v.length; i++) if (/^(id|in)([-_]|$)/i.test(v[i].lang)) return v[i];
    return v.length ? null : undefined; // undefined = daftar suara belum dimuat
  } catch (e) {
    return undefined;
  }
}

// 'none' = tidak didukung, 'loading' = belum tahu, 'no-id' = tidak ada suara Indonesia, 'ok'
export function voiceState() {
  if (!speechSupported()) return 'none';
  const v = indoVoice();
  return v === undefined ? 'loading' : v === null ? 'no-id' : 'ok';
}

// Bel dulu, lalu bicara.
export function announce(text) {
  playBell();
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  try { synth.cancel(); } catch (e) { /* abaikan */ }
  setTimeout(() => {
    try {
      const u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'id-ID';
      u.rate = 0.9;
      const v = indoVoice();
      if (v) u.voice = v;
      if (synth.paused) synth.resume();
      synth.speak(u);
    } catch (e) { /* abaikan */ }
  }, 900);
}

export function stopSpeech() {
  if (!speechSupported()) return;
  try { window.speechSynthesis.cancel(); } catch (e) { /* abaikan */ }
}
