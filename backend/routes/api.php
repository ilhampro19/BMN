<?php

use App\Http\Controllers\ActivityLogController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ItemController;
use App\Http\Controllers\JadwalPemeliharaanController;
use App\Http\Controllers\KategoriItemController;
use App\Http\Controllers\LaporanBmnController;
use App\Http\Controllers\MutasiLokasiController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PegawaiController;
use App\Http\Controllers\PeminjamanWasrikController;
use App\Http\Controllers\PengajuanServisController;
use App\Http\Controllers\PenghapusanController;
use App\Http\Controllers\PenyusutanController;
use App\Http\Controllers\PublicVerificationController;
use App\Http\Controllers\RenovasiController;
use App\Http\Controllers\StockOpnameController;
use App\Http\Controllers\UserController;
use App\Http\Middleware\AuthenticateApi;
use Illuminate\Support\Facades\Route;

// ─── PUBLIC (dengan Rate Limiting) ──────────────────────────────────────────
Route::post('/users/login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Validasi Publik TTE & Scanner Stiker QR BMN (Tanpa Perlu Login)
Route::get('/public/validasi-dokumen', [PublicVerificationController::class, 'verifikasiDokumen'])->middleware('throttle:30,1');
Route::get('/public/cek-aset/{kode}', [PublicVerificationController::class, 'cekAset'])->middleware('throttle:60,1');

// ─── PROTECTED (perlu token Bearer) ───────────────────────────────────────────
Route::middleware(AuthenticateApi::class)->group(function () {

    // Auth – Logout & Verifikasi Password
    Route::post('/users/logout', [AuthController::class, 'logout']);
    Route::post('/users/verify-password', [AuthController::class, 'verifyPassword']);

    // Profil Mandiri (Setiap User Terotentikasi)
    Route::post('/profile/update', [UserController::class, 'updateProfile']);

    // Pusat Notifikasi Lonceng Real-Time
    Route::get('/notifications', [NotificationController::class, 'index']);

    // ─── READ-ONLY / UMUM UNTUK SEMUA ROLE TEROTENTIKASI ───────────────────
    Route::get('/kategori-item', [KategoriItemController::class, 'index']);
    Route::get('/kategori-item/{id}', [KategoriItemController::class, 'show']);

    Route::get('/item', [ItemController::class, 'index']);
    Route::get('/item/{id}', [ItemController::class, 'show']);

    Route::get('/penyusutan', [PenyusutanController::class, 'index']);
    Route::get('/renovasi', [RenovasiController::class, 'index']);

    Route::get('/pegawai', [PegawaiController::class, 'index']);
    Route::get('/pegawai/{id}', [PegawaiController::class, 'show']);

    Route::get('/mutasi-lokasi', [MutasiLokasiController::class, 'index']);
    Route::post('/mutasi-lokasi', [MutasiLokasiController::class, 'store']);

    Route::get('/peminjaman-wasrik', [PeminjamanWasrikController::class, 'index']);
    Route::post('/peminjaman-wasrik', [PeminjamanWasrikController::class, 'store']);
    Route::get('/peminjaman-wasrik/{id}', [PeminjamanWasrikController::class, 'show']);
    Route::post('/peminjaman-wasrik/{id}/kembali', [PeminjamanWasrikController::class, 'kembali']);

    Route::get('/pengajuan-servis', [PengajuanServisController::class, 'index']);
    Route::get('/pengajuan-servis/{id}', [PengajuanServisController::class, 'show']);

    // Pengajuan Servis (Rutin maupun Perbaikan) khusus Staf / Pemakai Barang
    Route::middleware('role:staf')->group(function () {
        Route::post('/pengajuan-servis', [PengajuanServisController::class, 'store']);
    });

    // 1. Penghapusan / Disposal Aset (Usulan dapat dibuat oleh staf/operator/admin)
    Route::get('/penghapusan', [PenghapusanController::class, 'index']);
    Route::post('/penghapusan', [PenghapusanController::class, 'store']);
    Route::get('/penghapusan/{id}', [PenghapusanController::class, 'show']);

    // 2. Sensus / Stock Opname (Melihat data sensus)
    Route::get('/stock-opname', [StockOpnameController::class, 'index']);
    Route::get('/stock-opname/{id}', [StockOpnameController::class, 'show']);

    // 3. Pemeliharaan Berkala & Alert Pajak / Jatuh Tempo
    Route::get('/jadwal-pemeliharaan', [JadwalPemeliharaanController::class, 'index']);
    Route::get('/jadwal-pemeliharaan/alerts', [JadwalPemeliharaanController::class, 'alerts']);

    // 5. Laporan Resmi Penatausahaan BMN (LKB, Buku Inventaris, Mutasi Periode)
    Route::get('/laporan/lkb', [LaporanBmnController::class, 'lkb']);
    Route::get('/laporan/buku-inventaris', [LaporanBmnController::class, 'bukuInventaris']);
    Route::get('/laporan/mutasi-periode', [LaporanBmnController::class, 'mutasiPeriode']);

    // ─── PIMPINAN SAJA (Persetujuan Pinjam & Kembali Wasrik oleh KPB/Pimpinan) ──
    Route::middleware('role:pimpinan')->group(function () {
        // Approval Peminjaman Wasrik & Kendaraan (Pinjam & Pengembalian)
        Route::post('/peminjaman-wasrik/{id}/approve', [PeminjamanWasrikController::class, 'approve']);
        Route::post('/peminjaman-wasrik/{id}/reject', [PeminjamanWasrikController::class, 'reject']);
        Route::post('/peminjaman-wasrik/{id}/approve-kembali', [PeminjamanWasrikController::class, 'approveKembali']);
        Route::post('/peminjaman-wasrik/{id}/reject-kembali', [PeminjamanWasrikController::class, 'rejectKembali']);
    });

    // ─── OPERATOR & ADMIN (Pengelolaan Aset & Verifikasi) ───────────────────
    Route::middleware('role:admin,operator')->group(function () {
        // Master Kategori
        Route::post('/kategori-item', [KategoriItemController::class, 'store']);
        Route::put('/kategori-item/{id}', [KategoriItemController::class, 'update']);

        // Master Item (Barang BMN)
        Route::post('/item', [ItemController::class, 'store']);
        Route::post('/item/import', [ItemController::class, 'importBatch']);
        Route::put('/item/{id}', [ItemController::class, 'update']);

        // Master Pegawai
        Route::post('/pegawai', [PegawaiController::class, 'store']);
        Route::post('/pegawai/import', [PegawaiController::class, 'importBatch']);
        Route::put('/pegawai/{id}', [PegawaiController::class, 'update']);

        // Operasional Aset
        Route::post('/penyusutan', [PenyusutanController::class, 'store']);
        Route::post('/renovasi', [RenovasiController::class, 'store']);

        // Verifikasi Servis oleh Operator
        Route::post('/pengajuan-servis/{id}/verify', [PengajuanServisController::class, 'verify']);
        Route::post('/pengajuan-servis/{id}/reject-operator', [PengajuanServisController::class, 'rejectOperator']);
        Route::post('/pengajuan-servis/{id}/selesai', [PengajuanServisController::class, 'selesai']);

        // 1. Verifikasi Penghapusan oleh Operator & Eksekusi Fisik
        Route::post('/penghapusan/{id}/verify', [PenghapusanController::class, 'verify']);
        Route::post('/penghapusan/{id}/reject-operator', [PenghapusanController::class, 'rejectOperator']);
        Route::post('/penghapusan/{id}/eksekusi', [PenghapusanController::class, 'eksekusi']);

        // 2. Operasional Sensus / Stock Opname
        Route::post('/stock-opname', [StockOpnameController::class, 'store']);
        Route::post('/stock-opname/{id}/scan', [StockOpnameController::class, 'scan']);
        Route::put('/stock-opname/{id}/detail/{detailId}', [StockOpnameController::class, 'updateDetail']);
        Route::post('/stock-opname/{id}/selesai', [StockOpnameController::class, 'selesai']);

        // 3. Manajemen Jadwal Pemeliharaan Berkala
        Route::post('/jadwal-pemeliharaan', [JadwalPemeliharaanController::class, 'store']);
        Route::put('/jadwal-pemeliharaan/{id}', [JadwalPemeliharaanController::class, 'update']);
        Route::post('/jadwal-pemeliharaan/{id}/selesai', [JadwalPemeliharaanController::class, 'tandaiSelesai']);
    });

    // ─── PIMPINAN SAJA (Persetujuan BAST Mutasi Aset oleh Kuasa Pengguna Barang) ──
    Route::middleware('role:pimpinan')->group(function () {
        Route::post('/mutasi-lokasi/{id}/approve', [MutasiLokasiController::class, 'approve']);
        Route::post('/mutasi-lokasi/{id}/reject', [MutasiLokasiController::class, 'reject']);
    });

    // ─── PIMPINAN & ADMIN (Persetujuan Strategis & Anggaran) ───────────────
    Route::middleware('role:pimpinan,admin')->group(function () {
        // Persetujuan Pengajuan Servis / Anggaran
        Route::post('/pengajuan-servis/{id}/approve', [PengajuanServisController::class, 'approvePimpinan']);
        Route::post('/pengajuan-servis/{id}/reject', [PengajuanServisController::class, 'rejectPimpinan']);

        // Persetujuan SK Penghapusan Aset BMN
        Route::post('/penghapusan/{id}/approve', [PenghapusanController::class, 'approve']);
        Route::post('/penghapusan/{id}/reject', [PenghapusanController::class, 'reject']);

        // 6. Jejak Audit & Log Aktivitas (Admin & Pimpinan)
        Route::get('/activity-logs', [ActivityLogController::class, 'index']);
    });

    // ─── ADMIN KHUSUS (Super Administrator / Manajemen Pengguna & Hapus Data)
    Route::middleware('role:admin')->group(function () {
        // Manajemen Pengguna
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::get('/users/{id}', [UserController::class, 'show']);
        Route::put('/users/{id}', [UserController::class, 'update']);
        Route::post('/users/{id}/reset-password', [UserController::class, 'resetPassword']);
        Route::delete('/users/{id}', [UserController::class, 'destroy']);

        // Tindakan Penghapusan Data Sensitif
        Route::delete('/kategori-item/{id}', [KategoriItemController::class, 'destroy']);
        Route::delete('/item/{id}', [ItemController::class, 'destroy']);
        Route::delete('/pegawai/{id}', [PegawaiController::class, 'destroy']);
        Route::delete('/renovasi/{id}', [RenovasiController::class, 'destroy']);
        Route::delete('/mutasi-lokasi/{id}', [MutasiLokasiController::class, 'destroy']);
        Route::delete('/peminjaman-wasrik/{id}', [PeminjamanWasrikController::class, 'destroy']);
        Route::delete('/pengajuan-servis/{id}', [PengajuanServisController::class, 'destroy']);
        Route::delete('/penghapusan/{id}', [PenghapusanController::class, 'destroy']);
        Route::delete('/stock-opname/{id}', [StockOpnameController::class, 'destroy']);
        Route::delete('/jadwal-pemeliharaan/{id}', [JadwalPemeliharaanController::class, 'destroy']);
    });
});
