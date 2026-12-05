import React, { useState } from 'react';
import { CONFIG } from '../config.js';
import { summarize } from '../lib/logic.js';
import { toCsv, downloadCsv } from '../lib/csv.js';

export function Modal({ title, onClose, children }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({ title, text, yesLabel, onYes, onNo }) {
  return (
    <Modal title={title} onClose={onNo}>
      <p className="confirmTxt">{text}</p>
      <div className="grid">
        <button className="btn w50" onClick={onNo}>Batal</button>
        <button className="btn danger w50" onClick={onYes}>{yesLabel}</button>
      </div>
    </Modal>
  );
}

export function SetNumberModal({ current, onSave, onClose }) {
  const [val, setVal] = useState(String(current));
  const n = parseInt(val, 10);
  const ok = /^\d+$/.test(val) && n >= 1 && n <= CONFIG.MAX;
  return (
    <Modal title="Set Nomor" onClose={onClose}>
      <p className="sub">Pindah langsung ke nomor 1 sampai {CONFIG.MAX}. Timer dihentikan dan suara belum dibunyikan.</p>
      <input
        className="numInput"
        type="number"
        inputMode="numeric"
        min="1"
        max={CONFIG.MAX}
        value={val}
        autoFocus
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && ok) onSave(n); }}
      />
      {!ok && <p className="err">Masukkan angka 1 sampai {CONFIG.MAX}.</p>}
      <div className="grid">
        <button className="btn w50" onClick={onClose}>Batal</button>
        <button className="btn primary w50" onClick={() => onSave(n)} disabled={!ok}>Pindah ke nomor ini</button>
      </div>
    </Modal>
  );
}

export function HistoryModal({ state, onClose }) {
  const all = [summarize(state)].concat(state.history.slice().reverse());

  const exportHistory = () => {
    const head = ['Tanggal', 'Total Antrean', 'Hadir', 'Angus'];
    const body = all.map((r) => [r.date, r.total, r.hadir, r.angus]);
    downloadCsv('riwayat-antrean-' + state.date + '.csv', toCsv([head].concat(body)));
  };
  const exportToday = () => {
    const head = ['Tanggal', 'Jam', 'Nomor', 'Status'];
    const body = state.log.map((e) => [state.date, e.time, e.number, e.status]);
    downloadCsv('log-antrean-' + state.date + '.csv', toCsv([head].concat(body)));
  };

  return (
    <Modal title="Riwayat Harian" onClose={onClose}>
      <div className="scroll tall">
        <table>
          <thead>
            <tr><th>Tanggal</th><th>Total Antrean</th><th>Hadir</th><th>Angus</th></tr>
          </thead>
          <tbody>
            {all.map((r, i) => (
              <tr key={r.date}>
                <td>{r.date}{i === 0 ? ' (hari ini)' : ''}</td>
                <td className="n">{r.total}</td><td className="n">{r.hadir}</td><td className="n">{r.angus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sub">Total Antrean = jumlah nomor berbeda yang dipanggil pada hari itu.</p>
      <div className="grid">
        <button className="btn primary w50" onClick={exportHistory}>Export CSV (Riwayat)</button>
        <button className="btn w50" onClick={exportToday}>Export CSV (Log Hari Ini)</button>
        <button className="btn w100" onClick={onClose}>Tutup</button>
      </div>
    </Modal>
  );
}
