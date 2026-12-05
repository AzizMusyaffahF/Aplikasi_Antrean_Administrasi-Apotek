import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { CONFIG, sayText } from './config.js';
import * as Q from './lib/logic.js';
import { boot, saveState } from './lib/storage.js';
import { announce, stopSpeech, voiceState, speechSupported } from './lib/audio.js';
import { startTicker } from './lib/ticker.js';
import { LoketPanel } from './components/LoketPanel.jsx';
import { LogPanel } from './components/LogPanel.jsx';
import { HistoryModal, ConfirmModal, SetNumberModal } from './components/Modals.jsx';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function useVoiceState() {
  const [v, setV] = useState(voiceState());
  useEffect(() => {
    const update = () => setV(voiceState());
    let synth = null;
    if (speechSupported()) {
      synth = window.speechSynthesis;
      if (synth.addEventListener) synth.addEventListener('voiceschanged', update);
      else synth.onvoiceschanged = update;
    }
    const t = setTimeout(update, 1500);
    return () => {
      clearTimeout(t);
      if (synth && synth.removeEventListener) synth.removeEventListener('voiceschanged', update);
    };
  }, []);
  return v;
}

export default function App() {
  const first = useRef(null);
  if (!first.current) first.current = boot();

  const [state, setState] = useState(first.current.state);
  const ref = useRef(first.current.state); // selalu berisi state terbaru (anti data basi di timer)
  const [now, setNow] = useState(Date.now());
  const [storageOk, setStorageOk] = useState(first.current.storageOk);
  const [info, setInfo] = useState(first.current.wasActive
    ? 'Halaman dibuka ulang, jadi timer dihentikan. Tekan Mulai untuk melanjutkan.' : '');
  const [flash, setFlash] = useState(false);
  const [modal, setModal] = useState(null); // 'history' | 'reset' | 'setnum' | null
  const voice = useVoiceState();
  const flashTimer = useRef(null);

  const commit = useCallback((next) => {
    ref.current = next;
    setState(next);
    setStorageOk(saveState(next));
  }, []);

  // Satu pintu untuk semua aksi: simpan state, bunyikan suara, kedipkan layar.
  const apply = useCallback((r) => {
    const prev = ref.current;
    if (r.s !== prev) commit(r.s);
    if (r.call) {
      if (!r.s.muted) announce(sayText(r.call));
      setFlash(true);
      clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(false), CONFIG.FLASH_MS);
    }
    if (r.s.status === 'finished' && prev.status !== 'finished' && !r.s.muted) {
      announce('Antrean telah mencapai nomor ' + CONFIG.MAX + ' dan berhenti');
    }
  }, [commit]);

  // Satu-satunya timer: detak 5x per detik, cek ganti hari + siklus 10-10-10 dari jam sebenarnya.
  useEffect(() => {
    let lastSec = 0;
    return startTicker(() => {
      const t = Date.now();
      const s = ref.current;
      const today = Q.dateStr(new Date(t));
      if (s.date !== today) {
        commit(Q.rollover(s, today));
        setInfo('Hari berganti. Nomor kembali ke 1 dan ringkasan kemarin tersimpan di Riwayat Harian.');
      } else {
        apply(Q.tick(s, t));
      }
      const sec = Math.floor(t / 1000);
      if (sec !== lastSec) { lastSec = sec; setNow(t); }
    }, 200);
  }, [commit, apply]);

  const act = useMemo(() => ({
    mulai: () => { setInfo(''); apply(Q.mulai(ref.current)); },
    konfirmasi: () => apply(Q.konfirmasi(ref.current)),
    lanjut: () => apply(Q.lanjut(ref.current)),
    autoNext: () => apply(Q.toggleAutoNext(ref.current)),
    berhenti: () => apply(Q.berhenti(ref.current)),
    panggilTerus: () => apply(Q.panggilTerus(ref.current)),
    askReset: () => setModal('reset'),
    plus1: () => apply(Q.plus1(ref.current)),
    angusNow: () => apply(Q.angusNow(ref.current)),
    minus1: () => apply(Q.minus1(ref.current)),
    callOnce: () => apply(Q.callOnce(ref.current)),
    mute: () => {
      const r = Q.toggleMute(ref.current);
      if (r.s.muted) stopSpeech();
      apply(r);
    },
    askSetNum: () => setModal('setnum'),
  }), [apply]);

  const doReset = () => { apply(Q.reset(ref.current)); setModal(null); setInfo(''); };
  const doSetNumber = (n) => { apply(Q.setNumber(ref.current, n)); setModal(null); };

  const testSound = () => {
    if (state.muted) { setInfo('Suara sedang di-mute. Tekan Unmute Suara dulu untuk tes.'); return; }
    setInfo('');
    announce('Tes suara. ' + sayText(1));
  };

  const d = new Date(now);
  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Antrean Loket Admin</h1>
          <div className="date">{HARI[d.getDay()]}, {state.date}</div>
        </div>
        <div className="clock">{Q.timeStr(d)}</div>
        <div className="actions">
          <button className="btn small" onClick={testSound}>Tes Suara</button>
          <button className="btn small" onClick={() => setModal('history')}>Riwayat Harian</button>
        </div>
      </header>

      {voice === 'none' && (
        <div className="banner warn">Browser ini tidak mendukung suara otomatis. Aplikasi tetap jalan: bunyi bel dan layar berkedip saat memanggil.</div>
      )}
      {voice === 'no-id' && (
        <div className="banner warn">Suara bahasa Indonesia belum ditemukan di perangkat ini. Suara bisa tidak keluar atau berlogat lain; bel dan layar berkedip tetap aktif.</div>
      )}
      {!storageOk && (
        <div className="banner danger">Penyimpanan browser tidak bisa dipakai. Data hari ini tidak akan tersimpan jika halaman ditutup.</div>
      )}
      {info && <div className="banner info">{info}</div>}

      <div className="layout">
        <div className="colMain">
          <LoketPanel s={state} now={now} flash={flash} act={act} />
        </div>
        <div className="colLog">
          <LogPanel log={state.log} />
        </div>
      </div>

      {modal === 'history' && <HistoryModal state={state} onClose={() => setModal(null)} />}
      {modal === 'setnum' && <SetNumberModal current={state.current} onSave={doSetNumber} onClose={() => setModal(null)} />}
      {modal === 'reset' && (
        <ConfirmModal
          title="Reset antrean dari 1?"
          text="Nomor kembali ke 1, timer dan Auto-Next dimatikan. Log hari ini dan riwayat tetap tersimpan."
          yesLabel="Ya, reset dari 1"
          onYes={doReset}
          onNo={() => setModal(null)}
        />
      )}
    </div>
  );
}
