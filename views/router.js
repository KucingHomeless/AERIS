import { $, $$ } from "./ui.js";

const TITLES = { dashboard: "Dashboard", riwayat: "Riwayat", pengaturan: "Pengaturan" };
const pendengar = [];

export const saatPindah = (fn) => pendengar.push(fn);

export function halamanAktif() {
  const h = location.hash.slice(1);
  return TITLES[h] ? h : "dashboard";
}

function tampil() {
  const v = halamanAktif();
  $$("main > section").forEach((s) => s.classList.toggle("hidden", s.id !== "view-" + v));
  $$("nav a").forEach((a) => (a.dataset.v === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  $("title").textContent = TITLES[v];
  document.title = TITLES[v] + " | Monitoring Lab";
  window.scrollTo(0, 0);
  pendengar.forEach((fn) => fn(v));
}

export function mulaiRouter() {
  window.addEventListener("hashchange", tampil);
  tampil();
}
