<?php

declare(strict_types=1);
require __DIR__ . '/../../config/koneksi.php';

function bacaPengaturan(): array
{
    $r = db()->query(
        'SELECT interval_detik, suhu_maks, rh_maks, gas_sedang, gas_buruk FROM pengaturan WHERE id = 1'
    )->fetch();
    if (!$r) {
        balas(500, ['ok' => false, 'error' => 'Baris pengaturan belum ada. Jalankan database.sql']);
    }
    return [
        'interval_detik' => (int) $r['interval_detik'],
        'suhu_maks'      => (float) $r['suhu_maks'],
        'rh_maks'        => (float) $r['rh_maks'],
        'gas_sedang'     => (int) $r['gas_sedang'],
        'gas_buruk'      => (int) $r['gas_buruk'],
    ];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input') ?: '', true);
    $aturan = [
        'interval_detik' => [1, 600],
        'suhu_maks'      => [0, 80],
        'rh_maks'        => [0, 100],
        'gas_sedang'     => [0, 5000],
        'gas_buruk'      => [0, 5000],
    ];
    foreach ($aturan as $k => [$min, $max]) {
        if (!is_array($in) || !isset($in[$k]) || !is_numeric($in[$k]) || $in[$k] < $min || $in[$k] > $max) {
            balas(422, ['ok' => false, 'error' => "Field $k harus angka $min sampai $max"]);
        }
    }
    if ($in['gas_buruk'] <= $in['gas_sedang']) {
        balas(422, ['ok' => false, 'error' => 'gas_buruk harus lebih besar dari gas_sedang']);
    }

    db()->prepare(
        'UPDATE pengaturan SET interval_detik = ?, suhu_maks = ?, rh_maks = ?, gas_sedang = ?, gas_buruk = ? WHERE id = 1'
    )->execute([
        (int) $in['interval_detik'],
        (float) $in['suhu_maks'],
        (float) $in['rh_maks'],
        (int) $in['gas_sedang'],
        (int) $in['gas_buruk'],
    ]);
} elseif ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    balas(405, ['ok' => false, 'error' => 'Gunakan GET atau POST']);
}

balas(200, ['ok' => true, 'data' => bacaPengaturan()]);
