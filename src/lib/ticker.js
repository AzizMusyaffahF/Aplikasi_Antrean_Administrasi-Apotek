// Detak timer lewat Web Worker: tidak diperlambat browser saat jendela tertutup
// jendela lain / tab di latar. Kalau Worker gagal, pakai setInterval biasa.
export function startTicker(callback, ms) {
  let worker = null;
  let timer = null;
  let url = null;
  const fallback = () => { if (!timer) timer = setInterval(callback, ms); };
  try {
    if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined' && window.URL && window.URL.createObjectURL) {
      const src = 'setInterval(function(){postMessage(1)},' + ms + ');';
      url = window.URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
      worker = new Worker(url);
      worker.onmessage = callback;
      worker.onerror = () => { try { worker.terminate(); } catch (e) { /* abaikan */ } worker = null; fallback(); };
    }
  } catch (e) {
    worker = null;
  }
  if (!worker) fallback();
  return () => {
    if (worker) { try { worker.terminate(); } catch (e) { /* abaikan */ } }
    if (url) { try { window.URL.revokeObjectURL(url); } catch (e) { /* abaikan */ } }
    if (timer) clearInterval(timer);
  };
}
