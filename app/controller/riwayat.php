<?php

declare(strict_types=1);
require __DIR__ . '/../../config/koneksi.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($in) || ($in['aksi'] ?? '') !== 'hapus') {
        balas(422, ['ok' => false, 'error' => 'Aksi tidak dikenal']);
    }
    db()->exec('DELETE FROM readings');
    balas(200, ['ok' => true]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    balas(405, ['ok' => false, 'error' => 'Gunakan GET atau POST']);
}

$limit = min(200, max(1, (int) ($_GET['limit'] ?? 100)));
$w = KOLOM_WAKTU;

$st = db()->prepare("SELECT id, suhu, kelembapan, gas, $w AS waktu FROM readings ORDER BY id DESC LIMIT :n");
$st->bindValue(':n', $limit, PDO::PARAM_INT);
$st->execute();

$data = array_map(fn($r) => [
    'id'         => (int) $r['id'],
    'suhu'       => (float) $r['suhu'],
    'kelembapan' => (float) $r['kelembapan'],
    'gas'        => (int) $r['gas'],
    'waktu'      => $r['waktu'],
], $st->fetchAll());

balas(200, ['ok' => true, 'data' => $data]);
