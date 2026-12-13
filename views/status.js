// Status koneksi WiFi (alat -> server) dan Bluetooth (browser -> modul di Arduino).
// Setiap perubahan memperbarui kartu status di Pengaturan dan memunculkan pemberitahuan singkat.
import { $, swapClass, toast } from "./ui.js";
import { state } from "./state.js";

export const BLE_STALE_MS = 15000; // data Bluetooth lebih tua dari ini dianggap tidak mengalir

const DOT = {
  idle: "bg-[#9aa5a8]",
  busy: "bg-warn ring-[5px] ring-warnbg",
  on: "bg-ok ring-[5px] ring-okbg",
  off: "bg-bad ring-[5px] ring-badbg",
};

export function fmtUmur(detik) {
  const s = Math.max(0, Math.round(detik));
  if (s < 60) return `${s} detik`;
  if (s < 3600) return `${Math.floor(s / 60)} menit`;
  return `${Math.floor(s / 3600)} jam`;
}

export const bleSegar = () => state.ble.kondisi === "on" && Date.now() - state.ble.waktu < BLE_STALE_MS;

function umumkan() {
  document.dispatchEvent(new CustomEvent("koneksi:berubah"));
}

export function setWifi(kondisi, { umur = null, pesan = "" } = {}) {
  const w = state.wifi;
  const lama = w.kondisi;
  Object.assign(w, { kondisi, umur, pesan });
  // Tidak ada pemberitahuan untuk pembacaan pertama setelah halaman dibuka.
  if (lama !== "menunggu" && lama !== kondisi) {
    if (kondisi === "online") toast("WiFi: alat terhubung");
    else if (kondisi === "offline") toast("WiFi: alat terputus");
    else if (kondisi === "galat") toast("Server tidak terjangkau");
  }
  umumkan();
}

export function setBle(kondisi, { nama, pesan = "" } = {}) {
  const b = state.ble;
  const lama = b.kondisi;
  b.kondisi = kondisi;
  if (nama !== undefined) b.nama = nama;
  b.pesan = pesan;
  if (kondisi !== "on") b.waktu = 0;
  if (lama !== kondisi) {
    if (kondisi === "on") toast(`Bluetooth terhubung: ${b.nama}`);
    else if (lama === "on") {
      toast("Bluetooth terputus");
      document.dispatchEvent(new CustomEvent("ble:putus"));
    } else if (kondisi === "gagal") toast("Bluetooth gagal terhubung");
  }
  umumkan();
}

export function catatDataBle() {
  state.ble.waktu = Date.now();
  umumkan();
}

export function ringkasWifi() {
  const { kondisi, umur, pesan } = state.wifi;
  switch (kondisi) {
    case "online":
      return { dot: "on", judul: "Terhubung", sub: `Data masuk ${fmtUmur(umur)} lalu` };
    case "offline":
      return { dot: "off", judul: "Terputus", sub: `Data terakhir ${fmtUmur(umur)} lalu. Cek WiFi dan daya ESP32-C3.` };
    case "kosong":
      return { dot: "idle", judul: "Belum ada data", sub: "Menunggu kiriman pertama dari ESP32-C3." };
    case "galat":
      return { dot: "off", judul: "Tidak diketahui", sub: `Browser tidak bisa menghubungi server: ${pesan}` };
    default:
      return { dot: "idle", judul: "Memeriksa…", sub: "" };
  }
}

export function ringkasBle() {
  const { kondisi, nama, pesan, waktu } = state.ble;
  switch (kondisi) {
    case "scan":
      return { dot: "busy", judul: "Mencari perangkat…", sub: "Pilih modul Bluetooth di jendela yang muncul." };
    case "link":
      return { dot: "busy", judul: "Menyambung…", sub: pesan || nama };
    case "on": {
      const data = waktu ? `data ${fmtUmur((Date.now() - waktu) / 1000)} lalu` : "menunggu data pertama";
      return { dot: "on", judul: "Terhubung", sub: `${nama} · ${data}` };
    }
    case "gagal":
      return { dot: "off", judul: "Gagal terhubung", sub: pesan };
    case "takdukung":
      return { dot: "idle", judul: "Tidak didukung", sub: pesan };
    default:
      return { dot: "idle", judul: "Belum terhubung", sub: "Buka tab Bluetooth untuk menyambung." };
  }
}

function render() {
  const w = ringkasWifi();
  swapClass($("stWifiDot"), DOT, w.dot);
  $("stWifiText").textContent = w.judul;
  $("stWifiSub").textContent = w.sub;

  const b = ringkasBle();
  swapClass($("stBleDot"), DOT, b.dot);
  $("stBleText").textContent = b.judul;
  $("stBleSub").textContent = b.sub;
}

export function pasangStatus() {
  document.addEventListener("koneksi:berubah", render);
  render();
}
