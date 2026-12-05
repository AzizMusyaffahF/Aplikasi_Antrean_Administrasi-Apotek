import React from 'react';
import { CONFIG } from '../config.js';
import { pad } from '../lib/logic.js';

const LABEL = {
  idle: 'Siap, tekan Mulai',
  running: 'Berjalan',
  confirmed: 'Dikonfirmasi, tekan Lanjut',
  stopped: 'Dihentikan',
  calling: 'Panggil Terus',
  finished: 'Berhenti: batas ' + CONFIG.MAX,
};

export const LoketPanel = React.memo(function LoketPanel({ s, now, flash, act }) {
  const st = s.status;
  const running = st === 'running';
  const calling = st === 'calling';
  const confirmed = st === 'confirmed';
  const finished = st === 'finished';

  let remain = CONFIG.CYCLE_MS / 1000;
  if (running) remain = Math.ceil((CONFIG.CYCLE_MS - (now - s.startedAt)) / 1000);
  else if (confirmed) remain = Math.ceil((CONFIG.CYCLE_MS - (s.frozenMs || 0)) / 1000);
  remain = Math.max(0, Math.min(CONFIG.CYCLE_MS / 1000, remain));

  const last = s.log.length ? s.log[s.log.length - 1] : null;
  const angusHold = st === 'stopped' && last && last.status === 'Angus' && last.number === s.current;
  const showCalls = running || confirmed;

  return (
    <section className="card">
      <div className={'display' + (flash ? ' flash' : '')}>
        <div className="dispTop">
          <span className="label">Nomor aktif (maks {CONFIG.MAX})</span>
          <span className={'state ' + st}>{LABEL[st]}</span>
        </div>
        <div className="num">{s.current}</div>
        <div className="chips">
          <span className={'chip ' + (s.autoNext ? 'on' : 'off')}>Auto-Next: {s.autoNext ? 'AKTIF' : 'MATI'}</span>
          <span className={'chip ' + (s.muted ? 'muted' : 'on')}>Suara: {s.muted ? 'MUTE' : 'MENYALA'}</span>
        </div>
        <div className="timerRow">
          <div className={'countdown' + (running && remain <= 10 ? ' warn' : '') + (confirmed ? ' frozen' : '') + (running || confirmed ? '' : ' off')}>
            00:{pad(remain)}
          </div>
          <div>
            <div className="calls">
              {[1, 2, 3].map((i) => (
                <span key={i} className={'pill' + (showCalls && s.callCount >= i ? ' on' : '')}>{i}/3</span>
              ))}
            </div>
            <div className="callTxt">
              {showCalls ? 'Panggilan ke-' + s.callCount + ' dari 3'
                : calling ? 'Diulang tiap ' + CONFIG.REPEAT_MS / 1000 + ' detik' : 'Timer belum berjalan'}
            </div>
          </div>
        </div>
      </div>

      {finished && (
        <div className="banner danger">
          Nomor {CONFIG.MAX} sudah selesai. Antrean berhenti otomatis. Gunakan Reset dari 1, atau Koreksi / Set Nomor jika perlu.
        </div>
      )}
      {angusHold && (
        <div className="banner warn">
          Nomor {s.current} ANGUS. Auto-Next mati, jadi nomor tidak pindah. Tekan Panggil Berikutnya (+1) untuk lanjut.
        </div>
      )}

      <h3 className="secTitle main">Tombol Utama</h3>
      {confirmed ? (
        <div className="grid">
          <button className="btn huge ok w100" onClick={act.lanjut}>Lanjut</button>
        </div>
      ) : (
        <div className="grid">
          <button className="btn big ok w100" onClick={act.mulai} disabled={!(st === 'idle' || st === 'stopped' || calling)}>Mulai</button>
          <button className="btn big primary w100" onClick={act.konfirmasi} disabled={!(running || calling)}>Konfirmasi</button>
          <button className="btn amber w50" onClick={act.berhenti} disabled={!(running || calling)}>Berhenti</button>
          <button className="btn w50" onClick={act.panggilTerus} disabled={!(st === 'idle' || st === 'stopped' || running)}>
            {calling ? 'Panggil Terus (aktif)' : 'Panggil Terus'}
          </button>
          <button className="btn w50" onClick={act.autoNext}>{s.autoNext ? 'Matikan Auto-Next' : 'Nyalakan Auto-Next'}</button>
          <button className="btn danger w50" onClick={act.askReset}>Reset dari 1</button>
        </div>
      )}

      <div className="quick">
        <h3 className="secTitle">Kendali Cepat &amp; Koreksi</h3>
        <div className="grid">
          <button className="btn w50" onClick={act.plus1} disabled={s.current >= CONFIG.MAX}>Panggil Berikutnya (+1)</button>
          <button className="btn w50" onClick={act.angusNow} disabled={!(running || calling || st === 'stopped')}>Anguskan Sekarang</button>
          <button className="btn w50" onClick={act.minus1} disabled={s.current <= 1}>Koreksi Mundur (-1)</button>
          <button className="btn w50" onClick={act.callOnce}>Panggil Ulang 1x</button>
          <button className="btn w50" onClick={act.mute}>{s.muted ? 'Unmute Suara' : 'Mute Suara'}</button>
          <button className="btn w50" onClick={act.askSetNum}>Set Nomor</button>
        </div>
      </div>
    </section>
  );
});
