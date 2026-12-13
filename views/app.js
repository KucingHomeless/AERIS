/* ===== util ===== */
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const fmtTime = (d) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtDate = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

// Ganti kelompok class Tailwind pada elemen: hapus semua nilai di map, pasang milik `key`.
function swapClass(el, map, key) {
  el.classList.remove(...Object.values(map).join(" ").split(" "));
  el.classList.add(...map[key].split(" "));
}

const DOT = {
  idle: "bg-[#9aa5a8]",
  on: "bg-ok ring-[5px] ring-okbg",
  off: "bg-bad ring-[5px] ring-badbg",
};
const setDot = (el, state) => swapClass(el, DOT, state);

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.setAttribute("data-on", "");
  setTimeout(() => t.removeAttribute("data-on"), 1800);
}

/* ===== pengaturan dan riwayat =====
   Keduanya hidup di memori dan hilang saat halaman dimuat ulang.
   Untuk database: isi cfg saat start, lalu simpan di updateConfig, addHistory, clearHistory. */
const cfg = { tMax: 30, rhMax: 60, gasMid: 150, gasBad: 300, url: "", interval: 3 };
let history = [];
const MAX_HISTORY = 100;

const updateConfig = (patch) => Object.assign(cfg, patch);
const getHistory = () => history;
const addHistory = (e) => (history = [e, ...history].slice(0, MAX_HISTORY));
const clearHistory = () => (history = []);

/* ===== status udara dan warna level ===== */
const airLevel = (g) => (g >= cfg.gasBad ? "bad" : g >= cfg.gasMid ? "warn" : "ok");

// [judul, saran, jumlah batang pada skala]
const AIR = {
  ok: ["Baik", "Udara aman untuk bekerja.", 1],
  warn: ["Sedang", "Buka ventilasi ruangan.", 2],
  bad: ["Buruk", "Pakai masker dan nyalakan exhaust.", 3],
};

const TONES = {
  ok: "text-ok bg-okbg border-ok/25",
  warn: "text-warn bg-warnbg border-warn/25",
  bad: "text-bad bg-badbg border-bad/25",
};
const tone = (lv) => TONES[lv];
const setTone = (el, lv) => swapClass(el, TONES, lv);

/* ===== data lewat WiFi =====
   Endpoint mengembalikan JSON: { "suhu": 28.4, "kelembapan": 55, "gas": 120, "umur": 2 }
   "umur" (detik sejak alat terakhir mengirim) opsional. */
const TIMEOUT_MS = 5000;
const STALE_SEC = 30;

async function fetchJson(url) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return await res.json();
  } finally {
    clearTimeout(to);
  }
}

const isStale = (j) => typeof j.umur === "number" && j.umur > STALE_SEC;

async function readWifi() {
  if (!cfg.url) throw new Error("no-url");
  const j = await fetchJson(cfg.url);
  if (isStale(j)) throw new Error("wifi-stale");
  return j;
}

async function testWifi() {
  const out = $("#wifiRes");
  const url = $("#url").value.trim();
  if (!url) {
    out.textContent = "Isi alamat endpoint dulu.";
    return;
  }
  out.textContent = "Menguji…";
  const t0 = performance.now();
  try {
    const j = await fetchJson(url);
    const ms = Math.round(performance.now() - t0);
    if (!["suhu", "kelembapan", "gas"].every((k) => Number.isFinite(+j[k]))) {
      out.textContent = `Server menjawab (${ms} ms), tetapi JSON tidak lengkap. Perlu suhu, kelembapan, dan gas.`;
    } else if (isStale(j)) {
      out.textContent = `Server aktif (${ms} ms), tetapi data terakhir dari alat berumur ${Math.round(j.umur)} detik.`;
    } else {
      out.textContent = `Berhasil (${ms} ms). Data masuk: ${(+j.suhu).toFixed(1)} °C, ${Math.round(j.kelembapan)}%, indeks ${Math.round(j.gas)}.`;
    }
  } catch (e) {
    out.textContent = e.name === "AbortError" ? "Server tidak menjawab dalam 5 detik." : `Gagal: ${e.message}. Cek alamat, jaringan, dan izin CORS server.`;
  }
}

/* ===== siklus pengambilan data ===== */
let timer = null;

async function tick() {
  try {
    render(await readWifi());
  } catch (e) {
    renderOffline(e);
  }
  timer = setTimeout(tick, Math.max(1, cfg.interval) * 1000);
}

function restart() {
  clearTimeout(timer);
  tick();
}

/* ===== dashboard ===== */
const SAVE_EVERY = 3; // simpan ke riwayat setiap 3 pembacaan
let reads = 0;

function setBadge(el, lv, text) {
  setTone(el, lv);
  el.textContent = text;
}

function render(r) {
  const t = +r.suhu;
  const rh = +r.kelembapan;
  const g = +r.gas;
  const al = airLevel(g);

  $("#tempVal").textContent = t.toFixed(1);
  $("#rhVal").textContent = Math.round(rh);
  $("#gasVal").textContent = Math.round(g);
  setBadge($("#tempBadge"), t > cfg.tMax ? "bad" : "ok", t > cfg.tMax ? "Panas" : "Normal");
  setBadge($("#rhBadge"), rh > cfg.rhMax ? "bad" : "ok", rh > cfg.rhMax ? "Lembap" : "Normal");

  setTone($("#airCard"), al);
  $("#airWord").textContent = AIR[al][0];
  $("#airHint").textContent = AIR[al][1];
  $$("#airCard i").forEach((bar, i) => bar.toggleAttribute("data-on", i < AIR[al][2]));

  const msgs = [];
  if (t > cfg.tMax) msgs.push(["bad", `Suhu ${t.toFixed(1)}°C melewati batas ${cfg.tMax}°C. Jauhkan baterai dari panas dan cek pendingin ruangan.`]);
  if (rh > cfg.rhMax) msgs.push(["bad", `Kelembapan ${Math.round(rh)}% melewati batas ${cfg.rhMax}%. Simpan filamen di kotak kedap udara.`]);
  if (al === "bad") msgs.push(["bad", "Kadar gas dan asap tinggi. Nyalakan exhaust dan hentikan penyolderan."]);
  else if (al === "warn") msgs.push(["warn", "Kadar gas dan asap mulai naik. Buka ventilasi."]);
  $("#alerts").innerHTML = msgs.map(([lv, text]) => `<div class="rounded-xl border px-3.5 py-2.5 text-[13.5px] font-medium ${tone(lv)}">${text}</div>`).join("");

  setDot($("#dot"), "on");
  $("#connText").textContent = "Alat terhubung lewat WiFi";
  $("#connSub").textContent = `Lewat server, data terakhir pukul ${fmtTime(new Date())}`;

  if (reads++ % SAVE_EVERY === 0) {
    addHistory({ ts: Date.now(), t, rh, g });
    renderHistory();
  }
}

function renderOffline(err) {
  setDot($("#dot"), "off");
  const why = err && err.message;
  if (why === "no-url") {
    $("#connText").textContent = "Alamat server belum diisi";
    $("#connSub").textContent = "Isi alamat endpoint di Pengaturan.";
  } else if (why === "wifi-stale") {
    $("#connText").textContent = "Alat tidak mengirim data";
    $("#connSub").textContent = "Server aktif, tetapi data terakhir lebih dari 30 detik lalu. Cek WiFi dan daya alat.";
  } else {
    $("#connText").textContent = "Server tidak terjangkau";
    $("#connSub").textContent = "Cek alamat endpoint dan pastikan server satu jaringan dengan perangkat ini.";
  }
}

/* ===== riwayat ===== */
const stat = (value, label) => `<span><b class="font-bold">${value}</b><small class="block text-[11.5px] text-muted">${label}</small></span>`;

function renderHistory() {
  const box = $("#histList");
  const list = getHistory();
  if (!list.length) {
    box.innerHTML = '<p class="px-2 py-7 text-center text-muted">Belum ada data. Riwayat muncul setelah alat mengirim pengukuran.</p>';
    return;
  }
  box.innerHTML = list
    .map((e) => {
      const d = new Date(e.ts);
      const al = airLevel(e.g);
      return `<article class="card grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5">
        <time class="text-sm font-bold">${fmtTime(d)}</time>
        <span class="badge ${tone(al)}">Udara ${AIR[al][0].toLowerCase()}</span>
        <span class="text-xs text-muted">${fmtDate(d)}</span>
        <div class="col-span-full mt-2 flex gap-4 text-[13.5px]">
          ${stat(`${(+e.t).toFixed(1)}°C`, "Suhu")}
          ${stat(`${Math.round(e.rh)}%`, "Kelembapan")}
          ${stat(`${Math.round(e.g)} indeks`, "Gas dan asap")}
        </div>
      </article>`;
    })
    .join("");
}

/* ===== pengaturan ===== */
const FIELDS = ["tMax", "rhMax", "gasMid", "gasBad", "url", "interval"];

function showTab(name) {
  $$("[data-src]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.src === name)));
  $$("[data-p]").forEach((p) => p.classList.toggle("hidden", p.dataset.p !== name));
}

function fillForm() {
  FIELDS.forEach((k) => ($("#" + k).value = cfg[k]));
  showTab("wifi");
}

$$("[data-src]").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.src)));
$("#wifiTest").addEventListener("click", testWifi);

$("#setForm").addEventListener("submit", (e) => {
  e.preventDefault();
  updateConfig({
    tMax: +$("#tMax").value,
    rhMax: +$("#rhMax").value,
    gasMid: +$("#gasMid").value,
    gasBad: +$("#gasBad").value,
    url: $("#url").value.trim(),
    interval: +$("#interval").value || 3,
  });
  restart();
  renderHistory();
  toast("Pengaturan disimpan");
});

$("#clearHist").addEventListener("click", () => {
  clearHistory();
  renderHistory();
  toast("Riwayat dihapus");
});

/* ===== Bluetooth: animasi saja =====
   Tidak memakai Web Bluetooth dan tidak membaca data. Tombol hanya memutar urutan
   mencari, menghubungkan, lalu terhubung. Data dashboard tetap dari endpoint WiFi. */
const BT_NAME = "LabMon-ESP32C3";
const BT_STEP_MS = 1400;

const BT = {
  idle: { text: "Belum terhubung", sub: "Tekan tombol untuk mencari perangkat." },
  scan: { text: "Mencari perangkat…", sub: "Pastikan ESP32-C3 menyala dan dekat." },
  link: { text: "Menghubungkan…", sub: BT_NAME },
  on: { text: `Terhubung ke ${BT_NAME}`, sub: "Koneksi aktif." },
};
const BT_ICON = {
  idle: "bg-[#eceff0] text-muted",
  busy: "bg-ink text-white",
  on: "bg-okbg text-ok",
};
let btTimers = [];

function setBt(state) {
  $("#bleText").textContent = BT[state].text;
  $("#bleSub").textContent = BT[state].sub;
  const busy = state === "scan" || state === "link";
  swapClass($("#bleIcon"), BT_ICON, busy ? "busy" : state);
  $("#blePing").classList.toggle("hidden", !busy);
  $("#bleBtn").hidden = state !== "idle";
  $("#bleOff").hidden = state !== "on";
}

function btConnect() {
  setBt("scan");
  btTimers = [setTimeout(() => setBt("link"), BT_STEP_MS), setTimeout(() => setBt("on"), BT_STEP_MS * 2)];
}

function btDisconnect() {
  btTimers.forEach(clearTimeout);
  setBt("idle");
}

$("#bleBtn").addEventListener("click", btConnect);
$("#bleOff").addEventListener("click", btDisconnect);

/* ===== navigasi ===== */
const TITLES = { dashboard: "Dashboard", riwayat: "Riwayat", pengaturan: "Pengaturan" };

function route() {
  const v = TITLES[location.hash.slice(1)] ? location.hash.slice(1) : "dashboard";
  $$("main > section").forEach((s) => s.classList.toggle("hidden", s.id !== "view-" + v));
  $$("nav a").forEach((a) => (a.dataset.v === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  $("#title").textContent = TITLES[v];
  document.title = TITLES[v] + " | Monitoring Lab";
  window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

/* ===== mulai ===== */
fillForm();
setBt("idle");
renderHistory();
route();
tick();
