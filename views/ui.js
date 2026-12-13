export const $ = (id) => document.getElementById(id);
export const $$ = (selector) => document.querySelectorAll(selector);

export const fmtTime = (d) => d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const fmtDate = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

// MySQL memberi 'YYYY-MM-DD HH:MM:SS'
export const parseWaktu = (s) => new Date(String(s).replace(" ", "T"));

// Ganti kelompok class Tailwind pada elemen: hapus semua nilai di map, pasang milik `key`.
export function swapClass(el, map, key) {
  el.classList.remove(...Object.values(map).join(" ").split(" "));
  el.classList.add(...map[key].split(" "));
}

export function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.setAttribute("data-on", "");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.removeAttribute("data-on"), 1800);
}
