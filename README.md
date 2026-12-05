# Antrean Loket Admin

Aplikasi antrean 1 jalur (maks nomor 100), React + Vite, tanpa backend, data di localStorage. Responsif untuk HP dan desktop.

## Jalankan di laptop (Windows 11)
1. Pasang Node.js LTS (v18 atau lebih baru) dari nodejs.org
2. Di folder proyek: `npm install`
3. Uji coba: `npm run dev` lalu buka alamat yang tampil (mis. http://localhost:5173)
4. Build: `npm run build` (hasilnya folder `dist`)

## Deploy ke Netlify
**Tanpa Git:** setelah `npm run build`, buka https://app.netlify.com/drop lalu seret folder `dist`.
**Dengan Git:** push ke GitHub, di Netlify pilih "Add new site > Import an existing project". Pengaturan build sudah ada di `netlify.toml`.

## Cara kerja tombol
Status nomor aktif: Siap, Berjalan, Dikonfirmasi, Dihentikan, Panggil Terus, Berhenti (batas 100).

Tombol utama
- **Mulai**: panggil nomor aktif, Auto-Next aktif, timer 30 detik (panggilan ke-1/2/3 di detik 0/10/20; detik 30 = ANGUS lalu lanjut nomor berikutnya jika Auto-Next aktif).
- **Konfirmasi**: catat Hadir, timer beku di sisa detik saat itu, nomor tidak pindah. Hanya tombol **Lanjut** yang muncul; Lanjut pindah ke nomor berikutnya dan menjalankan siklus seperti Mulai.
- **Matikan / Nyalakan Auto-Next**: jika mati, timer yang sedang jalan tetap berakhir ANGUS di detik 30 tetapi nomor tidak pindah (pindah manual dengan +1).
- **Berhenti**: hentikan timer/panggilan kapan saja. Mulai memanggil lagi dari awal siklus.
- **Panggil Terus**: ulang suara nomor aktif tiap 10 detik, tanpa ANGUS dan tanpa pindah nomor, sampai Berhenti / Konfirmasi / Mulai.
- **Reset dari 1**: (dengan konfirmasi) nomor ke 1, timer dan Auto-Next mati. Log hari ini dan riwayat tetap.

Kendali cepat & koreksi
- **Panggil Berikutnya (+1)**: pindah dan langsung panggilan ke-1. Jika Auto-Next aktif, timer 30 detik jalan; jika mati, panggil sekali tanpa timer.
- **Anguskan Sekarang**: ANGUS lalu pindah nomor. Jika Auto-Next aktif langsung dipanggil; jika mati hanya pindah.
- **Koreksi Mundur (-1)**, **Set Nomor (1-100)**: timer dihentikan, belum memanggil.
- **Panggil Ulang 1x**: bunyikan sekali saja, tanpa mengubah state.
- **Mute / Unmute**: matikan suara dan bel; layar tetap berkedip.

## Di PC / HP apotek
- Pakai browser dan alamat URL yang sama setiap hari. Data tersimpan per browser + per alamat.
- Jangan pakai mode Incognito/Private, dan jangan aktifkan "hapus data saat browser ditutup".
- Buka satu tab saja. Klik "Tes Suara" tiap pagi. Atur agar layar/PC tidak sleep.
- Windows 7: pakai Chrome 109 atau Firefox ESR 115. Suara Indonesia di Chrome online biasanya ada ("Google Bahasa Indonesia"); tanpa itu bel + layar berkedip tetap bekerja.
- Rutin Export CSV dari Riwayat Harian sebagai cadangan.
- Riwayat dari versi lama dipindahkan otomatis saat pertama dibuka (Total = dokter + cadangan).

## Pengaturan
`src/config.js`: batas nomor, durasi siklus, jeda Panggil Terus, nama loket, kalimat panggilan.

## Struktur
- `src/App.jsx` state, ticker tunggal, aksi tombol
- `src/lib/logic.js` aturan antrean (fungsi murni) + ringkasan + ganti hari
- `src/lib/storage.js` localStorage, auto-reset harian, migrasi riwayat
- `src/lib/audio.js` bel (Web Audio) + suara (Web Speech id-ID)
- `src/lib/ticker.js` detak via Web Worker
- `src/lib/csv.js` export CSV
- `src/components/` LoketPanel, LogPanel, Modals
