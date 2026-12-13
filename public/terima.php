<?php

declare(strict_types=1);
require __DIR__ . '/../config/koneksi.php';

// Harus sama persis dengan API_KEY di code_arduino_dan_esp/esp.ino
const TOKEN = 'de591ec7d9cd487c8963c0cb9fd5295a';

// Buka alamat ini di browser HP untuk tes jangkauan jaringan.
// Balasan {"ok":false,"error":"Gunakan POST"} berarti server terjangkau dan path benar.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    balas(405, ['ok' => false, 'error' => 'Gunakan POST']);
}
if (!hash_equals(TOKEN, $_SERVER['HTTP_X_API_KEY'] ?? '')) {
    balas(401, ['ok' => false, 'error' => 'Token salah']);
}

$d = json_decode(file_get_contents('php://input') ?: '', true);
$batas = ['suhu' => [-40, 80], 'kelembapan' => [0, 100], 'gas' => [0, 5000]];

foreach ($batas as $kolom => [$min, $max]) {
    if (!is_array($d) || !isset($d[$kolom]) || !is_numeric($d[$kolom])) {
        balas(422, ['ok' => false, 'error' => "Field $kolom harus angka"]);
    }
    if ($d[$kolom] < $min || $d[$kolom] > $max) {
        balas(422, ['ok' => false, 'error' => "Field $kolom di luar rentang"]);
    }
}

db()->prepare('INSERT INTO readings (suhu, kelembapan, gas) VALUES (?, ?, ?)')
    ->execute([(float) $d['suhu'], (float) $d['kelembapan'], (int) $d['gas']]);

balas(201, ['ok' => true]);
