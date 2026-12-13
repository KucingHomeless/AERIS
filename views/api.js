// Semua komunikasi ke server PHP ada di file ini.
const BASE = new URL('../public/', import.meta.url);

async function minta(path, opsi = {}, batasMs = 5000) {
const ctrl = new AbortController();
const timer = setTimeout(() => ctrl.abort(), batasMs);
try {
const res = await fetch(new URL(path, BASE), { ...opsi, signal: ctrl.signal, cache: 'no-store' });
const data = await res.json().catch(() => null);
if (!res.ok || !data || data.ok === false) {
throw new Error(data?.error || `Server membalas ${res.status}`);
}
return data;
} catch (err) {
if (err.name === 'AbortError') throw new Error('Server tidak menjawab dalam 5 detik');
if (err instanceof TypeError) throw new Error('Server tidak terjangkau');
throw err;
} finally {
clearTimeout(timer);
}
}

const kirimJson = (path, body) =>
minta(path, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(body),
});

export const ambilTerbaru = () => minta('terbaru.php');
export const ambilRiwayat = (limit = 100) => minta(`riwayat.php?limit=${limit}`);
export const hapusRiwayat = () => kirimJson('riwayat.php', { aksi: 'hapus' });
export const ambilPengaturan = () => minta('pengaturan.php');
export const simpanPengaturan = (p) => kirimJson('pengaturan.php', p);