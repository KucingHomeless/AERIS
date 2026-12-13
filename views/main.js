import { state, STALE_SEC } from "./state.js";
import { ambilTerbaru } from "./api.js";
import { mulaiRouter, saatPindah, halamanAktif } from "./router.js";
import { tampilkan, tampilkanOffline } from "./dashboard.js";
import { muatRiwayat } from "./riwayat.js";
import { muatPengaturan, pasangPengaturan } from "./pengaturan.js";
import { pasangBluetooth } from "./bluetooth.js";
import { pasangStatus, setWifi, bleSegar } from "./status.js";

let timer = null;
let siklus = 0; // naik tiap restart, supaya hanya satu rantai polling yang hidup
let idRiwayat = null; // id pembacaan terakhir yang sudah diperhitungkan untuk riwayat

async function tick(milik) {
  try {
    const r = await ambilTerbaru();
    if (milik !== siklus) return;
    state.terakhir = r;

    // Status WiFi alat selalu diperbarui dari server, apa pun jalur yang sedang tampil di dashboard.
    if (r.kosong) setWifi("kosong");
    else if (r.umur > STALE_SEC) setWifi("offline", { umur: r.umur });
    else setWifi("online", { umur: r.umur });

    // Selama Bluetooth mengalirkan data, dashboard memakai data langsung dari alat.
    if (!bleSegar()) {
      if (r.kosong) tampilkanOffline("kosong");
      else if (r.umur > STALE_SEC) tampilkanOffline("tertunda");
      else tampilkan(r);
    }

    if (!r.kosong && r.id !== idRiwayat) {
      idRiwayat = r.id;
      if (halamanAktif() === "riwayat") muatRiwayat();
    }
  } catch (err) {
    if (milik !== siklus) return;
    setWifi("galat", { pesan: err.message });
    if (!bleSegar()) tampilkanOffline("galat", err.message);
  }
  timer = setTimeout(() => tick(milik), Math.max(1, state.pengaturan.interval_detik) * 1000);
}

function restart() {
  clearTimeout(timer);
  tick(++siklus);
}

async function mulai() {
  pasangPengaturan();
  pasangStatus();
  pasangBluetooth();
  await muatPengaturan();

  saatPindah((halaman) => {
    if (halaman === "riwayat") muatRiwayat();
  });
  mulaiRouter();
  restart();

  document.addEventListener("pengaturan:berubah", restart);
  document.addEventListener("riwayat:dihapus", () => {
    idRiwayat = null;
    muatRiwayat();
    restart();
  });
  document.addEventListener("ble:data", (e) => tampilkan(e.detail, "ble"));
  document.addEventListener("ble:putus", restart); // kembali ke data server segera
}

mulai();
