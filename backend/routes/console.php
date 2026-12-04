<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('bmn:reset-data', function () {
    Schema::disableForeignKeyConstraints();
    DB::table('activity_logs')->truncate();
    DB::table('stock_opname_details')->truncate();
    DB::table('stock_opnames')->truncate();
    DB::table('penghapusans')->truncate();
    DB::table('jadwal_pemeliharaans')->truncate();
    DB::table('peminjaman_wasriks')->truncate();
    DB::table('pengajuan_servis')->truncate();
    DB::table('mutasi_lokasis')->truncate();
    DB::table('renovasis')->truncate();
    DB::table('penyusutans')->truncate();
    DB::table('personal_access_tokens')->truncate();
    DB::table('items')->truncate();
    Schema::enableForeignKeyConstraints();

    $this->info('Semua data barang dan transaksi operasional berhasil dikosongkan!');
    $this->info('Master Pengguna (4 Akun), Master Pegawai, dan Master Kategori tetap tersimpan.');
})->purpose('Kosongkan data barang dan transaksi operasional untuk latihan praktik');
