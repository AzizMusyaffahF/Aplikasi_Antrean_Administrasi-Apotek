// Semua angka & kalimat penting ada di sini supaya mudah diubah.
export const CONFIG = {
  STORAGE_KEY: 'apotek-antrean-v2',
  OLD_STORAGE_KEY: 'apotek-antrean-v1', // hanya dibaca sekali untuk memindahkan riwayat lama
  MAX: 100,              // batas nomor antrean
  CYCLE_MS: 30000,       // 30 detik per nomor (10s x 3)
  CALL_STEP_MS: 10000,   // panggilan ke-1 detik 0, ke-2 detik 10, ke-3 detik 20
  REPEAT_MS: 10000,      // jeda ulang suara pada mode "Panggil Terus"
  FLASH_MS: 4000,        // lama layar berkedip saat memanggil
  LOKET: 'Loket Admin',
};

export const sayText = (n) => 'Panggilan atas nomor ' + n + ', segera ke ' + CONFIG.LOKET;
