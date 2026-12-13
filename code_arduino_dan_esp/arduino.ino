#include <DHT.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// PIN
#define DHT_PIN 9
#define MQ_PIN A0

// KABEL SERIAL (UART hardware: D0 = RX pin 2 chip, D1 = TX pin 3 chip)
// D1 (TX) mengirim data ke ESP32-C3 dan ke modul Bluetooth lewat satu jalur.
// Arduino hanya mengirim, jadi D0 (RX) tidak disambung ke apa pun dan tetap bebas untuk upload program.

// SENSOR
#define DHT_TYPE DHT22

// BATAS KUALITAS UDARA
#define GAS_SEDANG 150
#define GAS_BURUK 300

// OBJEK
DHT dht(DHT_PIN, DHT_TYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2);   // kalau LCD kosong, coba alamat 0x3F

// VARIABEL
unsigned long waktuSebelumnya = 0;
const unsigned long interval = 3000;

// Satu baris data: suhu,kelembapan,gas   contoh: 28.4,55,120
// Format ini yang dibaca ESP32-C3 dan dashboard lewat Bluetooth.
void kirimCsv(Print &tujuan, float suhu, float lembap, int gas) {
  tujuan.print(suhu, 1);
  tujuan.print(",");
  tujuan.print(lembap, 0);
  tujuan.print(",");
  tujuan.println(gas);
}

void setup() {
  // Serial hardware: D1 (TX) ke ESP32-C3 dan modul Bluetooth, sekaligus tampil di Serial Monitor.
  Serial.begin(9600);

  dht.begin();

  lcd.init();
  lcd.backlight();

  lcd.setCursor(0, 0);
  lcd.print("AERIS MONITOR");

  lcd.setCursor(0, 1);
  lcd.print("Starting...");

  delay(2000);
  lcd.clear();
}

void loop() {

  if (millis() - waktuSebelumnya >= interval) {

    waktuSebelumnya = millis();

    // BACA DHT22
    float suhu = dht.readTemperature();
    float lembap = dht.readHumidity();

    // CEK SENSOR
    if (isnan(suhu) || isnan(lembap)) {
      // Awalan '#' = pesan untuk manusia, diabaikan ESP32-C3.
      Serial.println("# DHT22 ERROR");
      lcd.setCursor(0, 0);
      lcd.print("DHT22 ERROR     ");
      return;
    }

    // BACA MQ-135
    int gas = analogRead(MQ_PIN);

    // TENTUKAN STATUS UDARA
    const char* status;

    if (gas >= GAS_BURUK) {
      status = "Buruk";
    }
    else if (gas >= GAS_SEDANG) {
      status = "Sedang";
    }
    else {
      status = "Baik";
    }

    // TAMPILKAN LCD
    lcd.setCursor(0, 0);
    lcd.print("T:");
    lcd.print(suhu, 1);
    lcd.print("C H:");
    lcd.print(lembap, 0);
    lcd.print("%  ");

    lcd.setCursor(0, 1);
    lcd.print("Gas:");
    lcd.print(gas);
    lcd.print(" ");
    lcd.print(status);
    lcd.print("   ");

    // KIRIM DATA ke ESP32-C3 dan Bluetooth (satu jalur D1)
    kirimCsv(Serial, suhu, lembap, gas);

    // CATATAN UNTUK SERIAL MONITOR (diabaikan ESP32-C3 dan dashboard karena berawalan '#')
    Serial.print("# Suhu: ");
    Serial.print(suhu);
    Serial.print(" C | Kelembapan: ");
    Serial.print(lembap);
    Serial.print(" % | Gas: ");
    Serial.println(gas);
  }
}
