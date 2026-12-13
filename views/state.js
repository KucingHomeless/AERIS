// Data bersama antar fitur. Nilai awal dipakai sampai pengaturan dari database terbaca.
export const STALE_SEC = 30; // data lebih tua dari ini dianggap alat berhenti mengirim

export const state = {
  pengaturan: { interval_detik: 3, suhu_maks: 30, rh_maks: 60, gas_sedang: 150, gas_buruk: 300 },
  terakhir: null,
  // WiFi = alat (ESP32-C3) mengirim ke server. Kondisi: menunggu | online | offline | kosong | galat
  wifi: { kondisi: "menunggu", umur: null, pesan: "" },
  // Bluetooth = browser ini terhubung ke modul BLE di Arduino. Kondisi: idle | scan | link | on | gagal | takdukung
  ble: { kondisi: "idle", nama: "", pesan: "", waktu: 0 },
};
