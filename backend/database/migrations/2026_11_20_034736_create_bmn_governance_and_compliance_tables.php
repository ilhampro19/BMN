<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Tabel Penghapusan / Pemindahtanganan Aset (Disposal BMN)
        Schema::create('penghapusans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->string('nomor_surat_usulan')->nullable();
            $table->date('tanggal_usulan');
            $table->string('alasan_penghapusan'); // rusak_berat, hilang, kedaluwarsa, tidak_ekonomis
            $table->text('keterangan')->nullable();
            $table->string('nomor_sk')->nullable();
            $table->date('tanggal_sk')->nullable();
            $table->string('pejabat_penetap')->nullable();
            $table->string('metode_penghapusan')->nullable(); // pemusnahan, lelang, hibah, transfer
            $table->decimal('nilai_buku_saat_hapus', 15, 2)->default(0);
            $table->decimal('nilai_taksiran_lelang', 15, 2)->default(0);
            $table->string('dokumen_pendukung')->nullable();
            $table->string('foto_kondisi')->nullable();
            $table->string('status')->default('diajukan'); // diajukan, diverifikasi_operator, disetujui_pimpinan, selesai_dihapus, ditolak_operator, ditolak_pimpinan
            $table->text('catatan_operator')->nullable();
            $table->string('verified_by_operator')->nullable();
            $table->dateTime('tanggal_verifikasi_operator')->nullable();
            $table->text('catatan_pimpinan')->nullable();
            $table->string('approved_by_pimpinan')->nullable();
            $table->dateTime('tanggal_approval_pimpinan')->nullable();
            $table->date('tanggal_eksekusi')->nullable();
            $table->timestamps();
        });

        // 2. Tabel Sensus / Stock Opname Fisik BMN
        Schema::create('stock_opnames', function (Blueprint $table) {
            $table->id();
            $table->string('kode_opname')->unique();
            $table->string('judul_kegiatan');
            $table->string('tahun_periode');
            $table->string('lokasi_ruangan')->nullable();
            $table->date('tanggal_mulai');
            $table->date('tanggal_selesai')->nullable();
            $table->string('petugas_nama');
            $table->string('petugas_nip')->nullable();
            $table->string('status')->default('draft'); // draft, berlangsung, selesai
            $table->text('catatan')->nullable();
            $table->integer('total_target')->default(0);
            $table->integer('total_sesuai')->default(0);
            $table->integer('total_selisih')->default(0);
            $table->integer('total_temuan_baru')->default(0);
            $table->timestamps();
        });

        // 3. Detail Hasil Scan / Cek Fisik Stock Opname
        Schema::create('stock_opname_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('stock_opname_id')->constrained('stock_opnames')->cascadeOnDelete();
            $table->foreignId('item_id')->nullable()->constrained('items')->nullOnDelete();
            $table->string('kode_bmn')->nullable();
            $table->string('nup')->nullable();
            $table->string('nama_barang');
            $table->string('lokasi_sistem')->nullable();
            $table->string('kondisi_sistem')->nullable();
            $table->string('kondisi_fisik')->nullable(); // baik, evaluasi, perhatian, rusak_berat, hilang
            $table->string('status_verifikasi')->default('belum_diverifikasi'); // sesuai, tidak_ditemukan, temuan_baru, selisih_kondisi, belum_diverifikasi
            $table->text('catatan_fisik')->nullable();
            $table->dateTime('scanned_at')->nullable();
            $table->timestamps();
        });

        // 4. Jadwal Pemeliharaan Rutin / Berkala (Preventive Maintenance)
        Schema::create('jadwal_pemeliharaans', function (Blueprint $table) {
            $table->id();
            $table->foreignId('item_id')->constrained('items')->cascadeOnDelete();
            $table->string('jenis_pemeliharaan'); // servis_berkala, ganti_oli, cuci_ac, kalibrasi, tune_up
            $table->integer('interval_bulan')->default(3);
            $table->date('tanggal_terakhir')->nullable();
            $table->date('tanggal_berikutnya');
            $table->string('penanggung_jawab')->nullable();
            $table->string('rekanan_bengkel')->nullable();
            $table->decimal('biaya_estimasi', 15, 2)->nullable();
            $table->string('status')->default('terjadwal'); // terjadwal, mendekati, terlambat, selesai
            $table->text('keterangan')->nullable();
            $table->timestamps();
        });

        // 5. Tambah Kolom Pajak & STNK pada Tabel Items (Kendaraan)
        Schema::table('items', function (Blueprint $table) {
            if (! Schema::hasColumn('items', 'jatuh_tempo_pajak_tahunan')) {
                $table->date('jatuh_tempo_pajak_tahunan')->nullable()->after('nomor_polisi');
            }
            if (! Schema::hasColumn('items', 'jatuh_tempo_stnk')) {
                $table->date('jatuh_tempo_stnk')->nullable()->after('jatuh_tempo_pajak_tahunan');
            }
        });

        // 6. Jejak Audit & Keamanan (Activity Audit Logs)
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('user_name')->nullable();
            $table->string('role')->nullable();
            $table->string('action'); // CREATE, UPDATE, DELETE, APPROVE, REJECT, OPNAME, EKSEKUSI
            $table->string('module'); // Barang, Peminjaman, Servis, Mutasi, Penghapusan, StockOpname, Pemeliharaan, Users
            $table->text('description');
            $table->string('ip_address')->nullable();
            $table->text('user_agent')->nullable();
            $table->json('properties')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activity_logs');

        Schema::table('items', function (Blueprint $table) {
            if (Schema::hasColumn('items', 'jatuh_tempo_stnk')) {
                $table->dropColumn('jatuh_tempo_stnk');
            }
            if (Schema::hasColumn('items', 'jatuh_tempo_pajak_tahunan')) {
                $table->dropColumn('jatuh_tempo_pajak_tahunan');
            }
        });

        Schema::dropIfExists('jadwal_pemeliharaans');
        Schema::dropIfExists('stock_opname_details');
        Schema::dropIfExists('stock_opnames');
        Schema::dropIfExists('penghapusans');
    }
};
