import React from 'react';

export const LogPanel = React.memo(function LogPanel({ log }) {
  const rows = log.slice(-200).reverse();
  return (
    <section className="card">
      <h2>Log Aktivitas Hari Ini</h2>
      {rows.length === 0 ? (
        <p className="sub">Belum ada aktivitas. Tekan Mulai untuk memanggil nomor pertama.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>Jam</th><th>Nomor</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>{e.time}</td>
                  <td className="n">{e.number}</td>
                  <td><span className={'tag ' + e.status}>{e.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {log.length > 200 && <p className="sub">Menampilkan 200 aktivitas terbaru.</p>}
    </section>
  );
});
