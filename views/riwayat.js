import { $, fmtTime, fmtDate, parseWaktu } from "./ui.js";
import { AIR, tone, airLevel } from "./penilaian.js";
import { ambilRiwayat } from "./api.js";

const stat = (nilai, label) => `<span><b class="font-bold">${nilai}</b><small class="block text-[11.5px] text-muted">${label}</small></span>`;

// Semua nilai di template ini angka atau tanggal terformat, bukan teks bebas.
function kartu(e) {
  const d = parseWaktu(e.waktu);
  const al = airLevel(e.gas);
  return `<article class="card grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5">
    <time class="text-sm font-bold">${fmtTime(d)}</time>
    <span class="badge ${tone(al)}">Udara ${AIR[al][0].toLowerCase()}</span>
    <span class="text-xs text-muted">${fmtDate(d)}</span>
    <div class="col-span-full mt-2 flex gap-4 text-[13.5px]">
      ${stat(`${e.suhu.toFixed(1)}°C`, "Suhu")}
      ${stat(`${Math.round(e.kelembapan)}%`, "Kelembapan")}
      ${stat(`${Math.round(e.gas)} indeks`, "Gas dan asap")}
    </div>
  </article>`;
}

const KOSONG = '<p class="px-2 py-7 text-center text-muted">Belum ada data. Riwayat muncul setelah alat mengirim pengukuran.</p>';

export async function muatRiwayat() {
  const box = $("histList");
  try {
    const { data } = await ambilRiwayat(100);
    box.innerHTML = data.length ? data.map(kartu).join("") : KOSONG;
  } catch (err) {
    box.textContent = "";
    const p = document.createElement("p");
    p.className = "px-2 py-7 text-center text-muted";
    p.textContent = `Riwayat gagal dimuat: ${err.message}`;
    box.append(p);
  }
}
