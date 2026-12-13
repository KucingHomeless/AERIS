<?php

declare(strict_types=1);

// Nama database. Harus sama dengan yang dibuat database.sql (CREATE DATABASE aeris).
// Semua file PHP (terima.php, terbaru.php, riwayat.php, pengaturan.php) memakai konstanta ini.
const NAMA_DB = 'aerisdb';
const DB_HOST = '127.0.0.1';
const DB_USER = 'root';
const DB_PASS = '';
// Nama kolom waktu di tabel readings. Cek dengan: DESCRIBE readings;
const KOLOM_WAKTU = 'created_at';

function balas(int $kode, array $data)
{
    http_response_code($kode);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

// Error tak terduga keluar sebagai JSON, bukan halaman HTML.
// Hapus pesan error asli kalau server dipakai di luar jaringan lab.
set_exception_handler(function (Throwable $e) {
    balas(500, ['ok' => false, 'error' => $e->getMessage()]);
});

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . NAMA_DB . ';charset=utf8mb4', DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }
    return $pdo;
}
