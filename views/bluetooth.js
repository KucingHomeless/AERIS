// Bluetooth sungguhan lewat Web Bluetooth: browser terhubung langsung ke modul BLE di Arduino
// (HM-10, AT-09, JDY-23, BT05) dan membaca baris "suhu,kelembapan,gas" yang dikirim arduino.ino.
// Tidak lewat ESP32-C3 dan tidak lewat server.
//
// Syarat: Chrome atau Edge (Android atau desktop), halaman dibuka lewat https atau http://localhost.
// Modul klasik seperti HC-05 dan HC-06 tidak bisa dipakai karena Web Bluetooth hanya mendukung BLE.
import { $, swapClass } from "./ui.js";
import { state } from "./state.js";
import { setBle, catatDataBle, ringkasBle } from "./status.js";

// Layanan serial yang umum di modul BLE UART. Harus didaftarkan agar browser mau membukanya.
const LAYANAN = [
  0xffe0, // HM-10, AT-09, JDY-23, BT05
  0xfff0, // beberapa klon JDY
  0xffb0,
  "6e400001-b5a3-f393-e0a9-e50e24dcca9e", // Nordic UART
];
const COBA_ULANG = 3;
const JEDA_ULANG_MS = 2000;

const BT_ICON = {
  idle: "bg-[#eceff0] text-muted",
  busy: "bg-ink text-white",
  on: "bg-okbg text-ok",
  off: "bg-badbg text-bad",
};

let perangkat = null;
let manual = false; // true saat pengguna menekan Putuskan: jangan sambung ulang otomatis
let mengulang = false; // true selama loop sambung ulang berjalan
let sisa = "";
const dekoder = new TextDecoder();
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));

function alasanTidakDidukung() {
  if (!("bluetooth" in navigator)) {
    return "Browser ini tidak mendukung Web Bluetooth. Pakai Chrome atau Edge di Android atau komputer. iPhone dan Firefox tidak bisa.";
  }
  if (!window.isSecureContext) {
    return "Web Bluetooth hanya jalan di https atau http://localhost. Buka dashboard lewat http://localhost/…, atau lihat README untuk HP.";
  }
  return "";
}

// Satu baris dari Arduino: 28.4,55,120. Baris berawalan '#' adalah catatan dan diabaikan.
export function bacaBaris(teks) {
  const s = teks.trim();
  if (!s || s[0] === "#") return null;
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(-?\d+)$/.exec(s);
  if (!m) return null;
  const suhu = Number(m[1]);
  const kelembapan = Number(m[2]);
  const gas = Number(m[3]);
  // Rentang sama dengan validasi di terima.php. Potongan baris akibat paket BLE terpotong ikut tersaring.
  if (suhu < -40 || suhu > 80 || kelembapan < 0 || kelembapan > 100 || gas < 0 || gas > 5000) return null;
  return { suhu, kelembapan, gas };
}

// Modul BLE memecah data per paket (maks 20 byte), jadi satu baris bisa tiba terpotong.
export function olahPaket(teks) {
  sisa += teks;
  if (sisa.length > 200) sisa = sisa.slice(-200);
  const baris = sisa.split("\n");
  sisa = baris.pop();
  for (const b of baris) {
    const r = bacaBaris(b);
    if (!r) continue;
    catatDataBle();
    document.dispatchEvent(new CustomEvent("ble:data", { detail: { ...r, waktu: new Date() } }));
  }
}

function saatData(e) {
  olahPaket(dekoder.decode(e.target.value));
}

async function cariKarakteristik(server) {
  for (const layanan of await server.getPrimaryServices()) {
    const daftar = await layanan.getCharacteristics();
    const c = daftar.find((k) => k.properties.notify || k.properties.indicate);
    if (c) return c;
  }
  throw new Error("Modul ini tidak punya saluran notifikasi. Pakai modul BLE 4.0 seperti HM-10, bukan HC-05.");
}

function pesanGalat(err) {
  if (err?.name === "SecurityError") return "Izin Bluetooth ditolak oleh browser.";
  if (err?.name === "NetworkError") return "Perangkat tidak terjangkau. Dekatkan HP atau laptop ke modul dan pastikan Arduino menyala.";
  return err?.message || "Tidak diketahui";
}

// Mengembalikan "" jika berhasil, atau pesan galat jika gagal. Pemanggil yang memutuskan cara menampilkan galat.
async function hubungkan(dev) {
  setBle("link", { nama: dev.name || "Perangkat BLE" });
  try {
    const server = await dev.gatt.connect();
    const karakter = await cariKarakteristik(server);
    karakter.addEventListener("characteristicvaluechanged", saatData);
    await karakter.startNotifications();
    sisa = "";
    setBle("on", { nama: dev.name || "Perangkat BLE" });
    return "";
  } catch (err) {
    try {
      dev.gatt.disconnect();
    } catch {}
    return pesanGalat(err);
  }
}

async function saatTerputus() {
  // Sambung ulang hanya untuk koneksi yang sempat aktif. Kegagalan saat menyambung tidak diulang di sini.
  if (manual || !perangkat || mengulang || state.ble.kondisi !== "on") return;
  mengulang = true;
  const dev = perangkat;
  let galat = "";
  try {
    for (let i = 1; i <= COBA_ULANG; i++) {
      setBle("link", { nama: dev.name || "Perangkat BLE", pesan: `Menyambung ulang (${i}/${COBA_ULANG})…` });
      await tunggu(JEDA_ULANG_MS);
      if (manual || perangkat !== dev) return;
      galat = await hubungkan(dev);
      if (!galat) return;
    }
    setBle("gagal", { pesan: `Koneksi terputus dan gagal tersambung ulang (${galat}). Tekan Hubungkan perangkat.` });
  } finally {
    mengulang = false;
  }
}

async function sambung() {
  const alasan = alasanTidakDidukung();
  if (alasan) {
    setBle("takdukung", { pesan: alasan });
    return;
  }
  manual = false;
  setBle("scan");
  let dev;
  try {
    dev = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: LAYANAN });
  } catch (err) {
    // NotFoundError = jendela pilih perangkat ditutup tanpa memilih
    setBle(err?.name === "NotFoundError" ? "idle" : "gagal", { pesan: pesanGalat(err) });
    return;
  }
  if (perangkat && perangkat !== dev) perangkat.removeEventListener("gattserverdisconnected", saatTerputus);
  perangkat = dev;
  dev.addEventListener("gattserverdisconnected", saatTerputus);
  const galat = await hubungkan(dev);
  if (galat) setBle("gagal", { pesan: galat });
}

function putus() {
  manual = true;
  if (perangkat?.gatt?.connected) perangkat.gatt.disconnect();
  setBle("idle");
}

function tampilPanel() {
  const b = ringkasBle();
  const k = state.ble.kondisi;
  $("bleText").textContent = b.judul;
  $("bleSub").textContent = b.sub;
  swapClass($("bleIcon"), BT_ICON, b.dot);
  $("blePing").classList.toggle("hidden", !(k === "scan" || k === "link"));
  $("bleBtn").hidden = k === "scan" || k === "link" || k === "on";
  $("bleOff").hidden = !(k === "on" || k === "link");
}

export function pasangBluetooth() {
  document.addEventListener("koneksi:berubah", tampilPanel);
  $("bleBtn").addEventListener("click", sambung);
  $("bleOff").addEventListener("click", putus);
  const alasan = alasanTidakDidukung();
  if (alasan) setBle("takdukung", { pesan: alasan });
  else tampilPanel();
}
