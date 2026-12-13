// ESP32-C3 Super Mini: penerus data ATmega328P -> WiFi -> server PHP (terima.php)
//
// Pengaturan Arduino IDE (wajib):
//   Board                : ESP32C3 Dev Module
//   USB CDC On Boot      : Enabled      <- tanpa ini Serial Monitor kosong dan Serial1 di pin 20/21 bentrok
//
// Kabel:
//   ATmega TX (D1)  ->  pembagi tegangan 5V ke 3.3V  ->  GPIO20 (RX)
//   GND ATmega      ->  GND ESP32-C3                (wajib sambung)
//
// Perintah lewat Serial Monitor (115200, newline) untuk tes tanpa Arduino:
//   cek   -> tes jangkauan server dan token
//   test  -> kirim data contoh 28.5,60,120
//   28.4,55,120 -> kirim data sendiri

#include <WiFi.h>
#include <HTTPClient.h>

// ====== ISI SESUAI JARINGANMU ======
const char* WIFI_SSID  = "Rama";
const char* WIFI_PASS  = "admin1234";
// IP laptop server (ipconfig -> IPv4 WiFi), nama folder proyek persis seperti di htdocs/www
const char* SERVER_URL = "http://172.22.157.70/mikom/public/terima.php";
// Sama dengan TOKEN di public/terima.php
const char* API_KEY    = "de591ec7d9cd487c8963c0cb9fd5295a";
// ====================================

#define RX_PIN 20   // dari TX ATmega (lewat pembagi tegangan)
#define TX_PIN 21   // ke RX ATmega (boleh tidak disambung)

String barisAtmega;
String barisUsb;

bool sambungWiFi() {
  if (WiFi.status() == WL_CONNECTED) return true;

  // Saat WiFi mati, coba lagi paling cepat tiap 10 detik supaya data dari Arduino tidak menumpuk.
  static unsigned long terakhirCoba = 0;
  static bool pernahCoba = false;
  if (pernahCoba && millis() - terakhirCoba < 10000) return false;
  pernahCoba = true;
  terakhirCoba = millis();

  Serial.print("Menyambung WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  unsigned long mulai = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - mulai < 15000) {
    delay(300);
    Serial.print('.');
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("IP alat: ");
    Serial.print(WiFi.localIP());
    Serial.printf("  sinyal: %d dBm\n", WiFi.RSSI());
    return true;
  }
  Serial.println("WiFi gagal. Cek nama dan password. ESP32 hanya bisa WiFi 2.4 GHz.");
  return false;
}

// Penjelasan singkat untuk kode balasan yang bukan 201.
void petunjuk(int kode) {
  switch (kode) {
    case 201:
      break;
    case 405:
      Serial.println("=> Server terjangkau dan path benar (405 untuk GET itu normal).");
      break;
    case 401:
      Serial.println("=> Token salah: API_KEY di esp.ino harus sama dengan TOKEN di public/terima.php.");
      break;
    case 404:
      Serial.println("=> Path salah: cek nama folder di SERVER_URL (harus sama dengan folder di htdocs/www).");
      break;
    case 422:
      Serial.println("=> Server menolak isi data (nilai di luar rentang atau bukan angka).");
      break;
    case 500:
      Serial.println("=> Server aktif tetapi database error: MySQL hidup? database.sql sudah di-import ke database 'aeris'?");
      break;
    case -1:
      Serial.println("=> Tidak tersambung ke server. Cek: IP di SERVER_URL benar, Apache hidup, "
                     "Windows Firewall membuka port 80 untuk jaringan Private, "
                     "ESP32 dan laptop satu WiFi tanpa client isolation (WiFi kampus sering memblokir).");
      break;
    case -11:
      Serial.println("=> Server tidak menjawab (timeout). Biasanya firewall laptop memblokir port 80.");
      break;
    default:
      Serial.println("=> Cek balasan server di atas.");
  }
}

// Tes jangkauan: GET ke terima.php. Balasan 405 berarti semuanya beres sampai ke server.
void cekServer() {
  if (!sambungWiFi()) {
    Serial.println("Tes server dilewati: tidak ada WiFi");
    return;
  }
  HTTPClient http;
  http.setConnectTimeout(4000);
  http.setTimeout(5000);
  if (!http.begin(SERVER_URL)) {
    Serial.println("SERVER_URL tidak valid");
    return;
  }
  int kode = http.GET();
  if (kode > 0) Serial.printf("Tes server: HTTP %d\n", kode);
  else Serial.printf("Tes server gagal: %s (%d)\n", http.errorToString(kode).c_str(), kode);
  petunjuk(kode);
  http.end();
}

void kirim(float t, float h, int gas) {
  if (!sambungWiFi()) {
    Serial.println("Data dibuang: tidak ada WiFi");
    return;
  }

  char body[80];
  snprintf(body, sizeof(body), "{\"suhu\":%.1f,\"kelembapan\":%.1f,\"gas\":%d}", t, h, gas);

  HTTPClient http;
  http.setConnectTimeout(4000);
  http.setTimeout(5000);
  if (!http.begin(SERVER_URL)) {
    Serial.println("SERVER_URL tidak valid");
    return;
  }
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-API-Key", API_KEY);

  int kode = http.POST((uint8_t*)body, strlen(body));
  if (kode > 0) {
    Serial.printf("POST %s -> %d\n", body, kode);
    if (kode != 201) Serial.println(http.getString());
  } else {
    Serial.printf("POST gagal: %s (%d)\n", http.errorToString(kode).c_str(), kode);
  }
  petunjuk(kode);
  http.end();
}

// Format utama dari arduino.ino: suhu,kelembapan,gas   (28.4,55,120)
// Format teks lama "Suhu: 28.40 C | Kelembapan: 55.00 % | Gas: 120" juga dikenali.
bool bacaBaris(const char* s, float& t, float& h, int& g) {
  bool ok = (sscanf(s, "%f,%f,%d", &t, &h, &g) == 3) ||
            (sscanf(s, "Suhu: %f C | Kelembapan: %f %% | Gas: %d", &t, &h, &g) == 3);
  if (!ok) return false;
  // Buang data rusak akibat derau kabel. Rentang sama dengan validasi di terima.php.
  return t >= -40 && t <= 80 && h >= 0 && h <= 100 && g >= 0 && g <= 5000;
}

void prosesBaris(String& baris, bool dariUsb) {
  baris.trim();
  if (baris.length() == 0 || baris[0] == '#') return;   // '#' = catatan dari Arduino

  if (dariUsb && baris.equalsIgnoreCase("cek")) {
    cekServer();
    return;
  }
  if (dariUsb && baris.equalsIgnoreCase("test")) {
    kirim(28.5, 60.0, 120);
    return;
  }

  float t, h;
  int gas;
  if (bacaBaris(baris.c_str(), t, h, gas)) {
    kirim(t, h, gas);
  } else {
    Serial.printf("Baris diabaikan: %s\n", baris.c_str());
  }
}

void bacaStream(Stream& sumber, String& buf, bool dariUsb) {
  while (sumber.available()) {
    char c = sumber.read();
    if (c == '\n') {
      prosesBaris(buf, dariUsb);
      buf = "";
    } else if (buf.length() < 90) {
      buf += c;
    }
  }
}

void setup() {
  Serial.begin(115200);
  delay(2000);   // beri waktu Serial Monitor terbuka
  Serial.println("\nAERIS ESP32-C3 siap");

  Serial1.begin(9600, SERIAL_8N1, RX_PIN, TX_PIN);

  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.setAutoReconnect(true);
  // Kalau WiFi sering putus-nyambung di board Super Mini, buka komentar baris ini:
  // WiFi.setTxPower(WIFI_POWER_8_5dBm);

  sambungWiFi();
  cekServer();
}

void loop() {
  bacaStream(Serial1, barisAtmega, false);
  bacaStream(Serial, barisUsb, true);
}
