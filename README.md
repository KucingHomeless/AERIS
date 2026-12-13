# AERIS (kacanghijau)

Alur data: DHT22 + MQ-135 → ATmega328P → (serial) → ESP32-C3 → WiFi → `public/terima.php` → MySQL `aeris` → dashboard.

## 1. Server (Laragon / XAMPP)
1. Taruh folder ini di `www` (Laragon) atau `htdocs` (XAMPP). Nama folder dipakai di `SERVER_URL` pada `esp.ino`.
2. Nyalakan Apache dan MySQL.
3. phpMyAdmin → Import → `database.sql`. Ini membuat database `aeris` dengan tabel `readings` dan `pengaturan`.
4. Buka `http://localhost/kacanghijau/public/` untuk dashboard.

## 2. Buka port 80 di laptop (Windows)
Windows Firewall memblokir koneksi masuk dari ESP secara bawaan. Buat aturan sekali saja, PowerShell sebagai Administrator:

    netsh advfirewall firewall add rule name="Apache 80 AERIS" dir=in action=allow protocol=TCP localport=80 profile=private,domain

Pastikan WiFi laptop bertipe **Private** (Settings → Network → Properties).

## 3. Arduino (ATmega328P)
Upload `code_arduino_dan_esp/arduino.ino`. Pin D1 (TX, pin 3 chip) mengirim `suhu,kelembapan,gas` ke ESP, ke modul Bluetooth, dan ke Serial Monitor lewat satu jalur.
D0 (RX, pin 2 chip) tidak disambung ke ESP maupun modul Bluetooth, jadi tetap bebas untuk upload lewat USB-serial.

## 4. ESP32-C3 Super Mini
Arduino IDE: Board `ESP32C3 Dev Module`, **USB CDC On Boot: Enabled**.
Edit di `esp.ino`: `WIFI_SSID`, `WIFI_PASS`, dan IP di `SERVER_URL` (hasil `ipconfig`, IPv4 adapter WiFi laptop).

Kabel serial (satu jalur D1 untuk dua penerima):

| Dari | Ke |
|---|---|
| ATmega D1 (TX) | pembagi tegangan, lalu GPIO20 ESP32-C3 dan RXD modul Bluetooth |
| ATmega GND | GND ESP32-C3 dan GND modul Bluetooth |
| ATmega D0 (RX) | tidak disambung |

Pembagi tegangan: D1 → 1 kΩ → titik tengah, titik tengah → 2 kΩ → GND. Titik tengah itu yang disambung ke GPIO20 dan ke RXD modul (keduanya logika 3.3V).

## 5. Tes bertahap (Serial Monitor ESP, 115200)
| Langkah | Hasil yang benar |
|---|---|
| Boot | `Tes server: HTTP 405` dan `=> Server terjangkau` |
| Ketik `test` + Enter | `POST {...} -> 201` |
| Arduino menyala | `POST {...} -> 201` setiap 3 detik |
| Dashboard | angka berubah, titik hijau |

Kalau gagal, ESP mencetak penyebabnya sendiri:

| Pesan | Artinya |
|---|---|
| `-1` / `-11` | Jaringan: IP salah, Apache mati, firewall, atau WiFi kampus memblokir antar perangkat. Pakai hotspot HP untuk tes. Tes dari HP: buka `http://IP/kacanghijau/public/terima.php`, harus muncul `Gunakan POST` |
| `401` | `API_KEY` di esp.ino tidak sama dengan `TOKEN` di terima.php |
| `404` | Nama folder di `SERVER_URL` salah |
| `500` | MySQL mati atau `database.sql` belum di-import |
| `Baris diabaikan` terus | Kabel ke ATmega salah pin, GND belum tersambung, atau baud tidak 9600 |

## 6. Status koneksi di Pengaturan
Halaman Pengaturan menampilkan dua kartu status dan memunculkan pemberitahuan setiap kali status berubah.

| Kartu | Arti |
|---|---|
| WiFi alat | Hijau jika ESP32-C3 mengirim data ke server dalam 30 detik terakhir. Merah jika data berhenti masuk. Dibaca dari server, jadi status ini nyata, bukan tebakan. |
| Bluetooth | Hijau jika browser ini tersambung ke modul Bluetooth di Arduino dan menerima data. |

## 7. Bluetooth langsung ke Arduino
Bluetooth di dashboard memakai Web Bluetooth dan tersambung **langsung ke modul di Arduino**, tanpa lewat ESP32-C3 dan tanpa server.

1. Modul harus BLE 4.0: HM-10, AT-09, JDY-23, atau BT05. HC-05 dan HC-06 adalah Bluetooth klasik dan tidak bisa dibuka browser.
2. Kabel modul: VCC ke 3.3V atau 5V sesuai modulnya, GND ke GND, RXD ke titik tengah pembagi tegangan yang sama dengan GPIO20 ESP (lihat bagian 4). TXD tidak disambung.
3. Pengaturan → Bluetooth → Hubungkan perangkat → pilih modul (nama bawaan HMSoft, BT05, atau JDY-23).
4. Selama tersambung, dashboard memakai data langsung dari alat. Jika putus, dashboard kembali memakai data server dan mencoba menyambung ulang 3 kali.

Syarat browser: Chrome atau Edge di Android atau komputer. iPhone dan Firefox tidak mendukung Web Bluetooth.
Halaman harus dibuka lewat `https` atau `http://localhost`. Membuka lewat `http://192.168.x.x` di HP membuat tombol menolak dengan pesan penjelasan. Solusi di Chrome HP:
buka `chrome://flags/#unsafely-treat-insecure-origin-as-secure`, isi `http://192.168.x.x` (IP laptop), ubah ke Enabled, lalu Relaunch.
