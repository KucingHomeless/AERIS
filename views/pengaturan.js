import { $, $$, toast } from "./ui.js";
import { state } from "./state.js";
import { ambilPengaturan, simpanPengaturan, hapusRiwayat, ambilTerbaru } from "./api.js";

// id input di index.php -> nama kolom di tabel pengaturan
const FIELD = {
  interval: "interval_detik",
  tMax: "suhu_maks",
  rhMax: "rh_maks",
  gasMid: "gas_sedang",
  gasBad: "gas_buruk",
};

function tampilTab(nama) {
  $$("[data-src]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.src === nama)));
  $$("[data-p]").forEach((p) => p.classList.toggle("hidden", p.dataset.p !== nama));
}

function isiForm() {
  for (const [id, kolom] of Object.entries(FIELD)) $(id).value = state.pengaturan[kolom];
}

export async function muatPengaturan() {
  try {
    const { data } = await ambilPengaturan();
    Object.assign(state.pengaturan, data);
  } catch (err) {
    // Server belum siap: pakai nilai awal dari state.js supaya polling tetap jalan.
    toast(`Pengaturan memakai nilai awal: ${err.message}`);
  }
  isiForm();
}

async function ujiKoneksi() {
  const out = $("wifiRes");
  out.textContent = "Menguji…";
  const t0 = performance.now();
  try {
    const r = await ambilTerbaru();
    const ms = Math.round(performance.now() - t0);
    if (r.kosong) out.textContent = `Server menjawab (${ms} ms), tetapi tabel readings masih kosong.`;
    else if (r.umur > 30) out.textContent = `Server aktif (${ms} ms), tetapi data terakhir berumur ${r.umur} detik.`;
    else out.textContent = `Berhasil (${ms} ms). Data masuk: ${r.suhu.toFixed(1)} °C, ${Math.round(r.kelembapan)}%, indeks ${Math.round(r.gas)}.`;
  } catch (err) {
    out.textContent = `Gagal: ${err.message}`;
  }
}

async function simpan(e) {
  e.preventDefault();
  const baru = {};
  for (const [id, kolom] of Object.entries(FIELD)) baru[kolom] = Number($(id).value);
  try {
    const { data } = await simpanPengaturan(baru);
    Object.assign(state.pengaturan, data);
    isiForm();
    document.dispatchEvent(new CustomEvent("pengaturan:berubah"));
    toast("Pengaturan disimpan");
  } catch (err) {
    toast(err.message);
  }
}

async function hapus() {
  if (!confirm("Hapus semua riwayat pengukuran?")) return;
  try {
    await hapusRiwayat();
    document.dispatchEvent(new CustomEvent("riwayat:dihapus"));
    toast("Riwayat dihapus");
  } catch (err) {
    toast(err.message);
  }
}

export function pasangPengaturan() {
  $$("[data-src]").forEach((b) => b.addEventListener("click", () => tampilTab(b.dataset.src)));
  $("wifiTest").addEventListener("click", ujiKoneksi);
  $("setForm").addEventListener("submit", simpan);
  $("clearHist").addEventListener("click", hapus);
  tampilTab("wifi");
}
