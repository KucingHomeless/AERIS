import { $, $$, fmtTime, parseWaktu, swapClass } from "./ui.js";
import { AIR, TONES, tone, airLevel } from "./penilaian.js";
import { state } from "./state.js";

const DOT = {
  idle: "bg-[#9aa5a8]",
  on: "bg-ok ring-[5px] ring-okbg",
  off: "bg-bad ring-[5px] ring-badbg",
};
const setDot = (kondisi) => swapClass($("dot"), DOT, kondisi);
const setTone = (el, lv) => swapClass(el, TONES, lv);

function setBadge(el, lv, teks) {
  setTone(el, lv);
  el.textContent = teks;
}

function setPeringatan(daftar) {
  $("alerts").replaceChildren(
    ...daftar.map(([lv, teks]) => {
      const d = document.createElement("div");
      d.className = `rounded-xl border px-3.5 py-2.5 text-[13.5px] font-medium ${tone(lv)}`;
      d.textContent = teks;
      return d;
    })
  );
}

export function tampilkan(r, sumber = "wifi") {
  const p = state.pengaturan;
  const t = r.suhu;
  const rh = r.kelembapan;
  const g = r.gas;
  const al = airLevel(g);

  $("tempVal").textContent = t.toFixed(1);
  $("rhVal").textContent = Math.round(rh);
  $("gasVal").textContent = Math.round(g);
  setBadge($("tempBadge"), t > p.suhu_maks ? "bad" : "ok", t > p.suhu_maks ? "Panas" : "Normal");
  setBadge($("rhBadge"), rh > p.rh_maks ? "bad" : "ok", rh > p.rh_maks ? "Lembap" : "Normal");

  setTone($("airCard"), al);
  $("airWord").textContent = AIR[al][0];
  $("airHint").textContent = AIR[al][1];
  $$("#airCard i").forEach((bar, i) => bar.toggleAttribute("data-on", i < AIR[al][2]));

  const pesan = [];
  if (t > p.suhu_maks) pesan.push(["bad", `Suhu ${t.toFixed(1)}°C melewati batas ${p.suhu_maks}°C. Jauhkan baterai dari panas dan cek pendingin ruangan.`]);
  if (rh > p.rh_maks) pesan.push(["bad", `Kelembapan ${Math.round(rh)}% melewati batas ${p.rh_maks}%. Simpan filamen di kotak kedap udara.`]);
  if (al === "bad") pesan.push(["bad", "Kadar gas dan asap tinggi. Nyalakan exhaust dan hentikan penyolderan."]);
  else if (al === "warn") pesan.push(["warn", "Kadar gas dan asap mulai naik. Buka ventilasi."]);
  setPeringatan(pesan);

  setDot("on");
  const waktu = r.waktu instanceof Date ? r.waktu : parseWaktu(r.waktu);
  if (sumber === "ble") {
    $("connText").textContent = "Alat terhubung lewat Bluetooth";
    $("connSub").textContent = `Langsung dari alat, data terakhir pukul ${fmtTime(waktu)}`;
  } else {
    $("connText").textContent = "Alat terhubung lewat WiFi";
    $("connSub").textContent = `Lewat server, data terakhir pukul ${fmtTime(waktu)}`;
  }
}

// sebab: 'kosong' | 'tertunda' | 'galat'
export function tampilkanOffline(sebab, pesan = "") {
  if (sebab === "kosong") {
    setDot("idle");
    $("connText").textContent = "Belum ada data";
    $("connSub").textContent = "Menunggu kiriman pertama dari ESP32-C3.";
    return;
  }
  setDot("off");
  if (sebab === "tertunda") {
    $("connText").textContent = "Alat tidak mengirim data";
    $("connSub").textContent = "Server aktif, tetapi data terakhir lebih dari 30 detik lalu. Cek WiFi dan daya alat.";
  } else {
    $("connText").textContent = "Server tidak terjangkau";
    $("connSub").textContent = pesan || "Cek XAMPP dan pastikan perangkat ini satu jaringan dengan server.";
  }
}
