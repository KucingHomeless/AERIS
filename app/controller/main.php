<?php

declare(strict_types=1);
require __DIR__ . '/../../config/koneksi.php';

$w = KOLOM_WAKTU;
$r = db()->query(
    "SELECT id, suhu, kelembapan, gas, $w AS waktu,
            TIMESTAMPDIFF(SECOND, $w, NOW()) AS umur
     FROM readings ORDER BY id DESC LIMIT 1"
)->fetch();

if (!$r) {
    balas(200, ['ok' => true, 'kosong' => true]);
}

balas(200, [
    'ok'         => true,
    'id'         => (int) $r['id'],
    'suhu'       => (float) $r['suhu'],
    'kelembapan' => (float) $r['kelembapan'],
    'gas'        => (int) $r['gas'],
    'waktu'      => $r['waktu'],
    'umur'       => max(0, (int) $r['umur']),   // detik sejak alat terakhir mengirim
]);
