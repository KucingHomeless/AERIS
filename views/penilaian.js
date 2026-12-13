// Aturan status udara dan warna level. Batas diambil dari pengaturan di database.
import { state } from "./state.js";

export const airLevel = (g) => {
  const p = state.pengaturan;
  return g >= p.gas_buruk ? "bad" : g >= p.gas_sedang ? "warn" : "ok";
};

// [judul, saran, jumlah batang pada skala]
export const AIR = {
  ok: ["Baik", "Udara aman untuk bekerja.", 1],
  warn: ["Sedang", "Buka ventilasi ruangan.", 2],
  bad: ["Buruk", "Pakai masker dan nyalakan exhaust.", 3],
};

export const TONES = {
  ok: "text-ok bg-okbg border-ok/25",
  warn: "text-warn bg-warnbg border-warn/25",
  bad: "text-bad bg-badbg border-bad/25",
};
export const tone = (lv) => TONES[lv];
