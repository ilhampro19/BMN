<?php

namespace Database\Seeders;

use App\Models\ActivityLog;
use App\Models\Item;
use App\Models\JadwalPemeliharaan;
use App\Models\KategoriItem;
use App\Models\MutasiLokasi;
use App\Models\PeminjamanWasrik;
use App\Models\PengajuanServis;
use App\Models\Penghapusan;
use App\Models\Penyusutan;
use App\Models\Renovasi;
use App\Models\StockOpname;
use App\Models\StockOpnameDetail;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class BmnDemoSeeder extends Seeder
{
    public function run(): void
    {
        // =========================================================================
        // 0. KOSONGKAN SEMUA DATA TRANSAKSI & BARANG (MASTER USER/PEGAWAI/KATEGORI UTUH)
        // =========================================================================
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
        DB::table('items')->truncate();
        Schema::enableForeignKeyConstraints();

        // Ambil Master Kategori & Users yang sudah ada
        $katTik = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-TIK'],
            ['kategoriItemName' => 'Peralatan Komputer & TI Pengawasan', 'umurEkonomisTahun' => 4, 'tarifPenyusutanPersen' => 25.00]
        );
        $katKnd = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-KND'],
            ['kategoriItemName' => 'Kendaraan Operasional Pengawasan', 'umurEkonomisTahun' => 8, 'tarifPenyusutanPersen' => 12.50]
        );
        $katMbl = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-MBL'],
            ['kategoriItemName' => 'Mebel & Alat Kantor', 'umurEkonomisTahun' => 5, 'tarifPenyusutanPersen' => 20.00]
        );
        $katBgn = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-BGN'],
            ['kategoriItemName' => 'Gedung & Bangunan Kantor Itjen', 'umurEkonomisTahun' => 20, 'tarifPenyusutanPersen' => 5.00]
        );
        $katStu = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-STU'],
            ['kategoriItemName' => 'Alat Studio, Komunikasi & Audio Visual', 'umurEkonomisTahun' => 5, 'tarifPenyusutanPersen' => 20.00]
        );
        $katJrn = KategoriItem::firstOrCreate(
            ['kategoriItemCode' => 'KAT-JRN'],
            ['kategoriItemName' => 'Alat Pemancar, Jaringan & Server Data Center', 'umurEkonomisTahun' => 10, 'tarifPenyusutanPersen' => 10.00]
        );

        $admin = User::where('role', 'admin')->first();
        $operator = User::where('role', 'operator')->first();
        $staf = User::where('role', 'staf')->first();
        $pimpinan = User::where('role', 'pimpinan')->first();

        // =========================================================================
        // 1. MASTER ASET BMN (14 ASET: 10 BARANG UMUM/TIK/GEDUNG + 4 KENDARAAN DINAS)
        // =========================================================================

        // --- A. KENDARAAN DINAS OPERASIONAL (4 UNIT) ---

        // 1. Innova Zenix - Sedang Dipinjam Wasrik (Sisa 3 Hari) + Pajak Jatuh Tempo 12 Hari Lagi
        $mobilZenix = Item::create([
            'kategori_item_id' => $katKnd->id,
            'itemCode' => 'BMN-ITJ-2024-KND01',
            'nup' => '0001',
            'kode_bmn' => '3.02.01.01.002',
            'itemName' => 'Toyota Innova Zenix 2.0 V CVT (Mobil Wasrik)',
            'jenis_kendaraan' => 'Mobil Dinas Operasional MPV',
            'merk_tipe' => 'Toyota Innova Zenix 2.0 V Gasoline CVT',
            'nomor_seri' => 'MHFAG4880P2001140',
            'nomor_polisi' => 'B 2418 PQJ',
            'jatuh_tempo_pajak_tahunan' => now()->addDays(12)->toDateString(),
            'jatuh_tempo_stnk' => now()->addYears(3)->toDateString(),
            'no_rangka' => 'MHFAG4880P2001140',
            'no_mesin' => 'M20A-FKS1092841',
            'warna' => 'Hitam Metalik',
            'kelengkapan_standar' => ['STNK Asli', 'Kunci Utama & Cadangan', 'Ban Serep', 'Dongkrak', 'P3K'],
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 475000000,
            'nilai_buku' => 356250000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam_kendaraan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Dinas Gedung B',
            'unit_kerja' => 'Inspektorat Wilayah I',
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
        ]);

        // 2. Honda CR-V - Sedang Menunggu ACC BAST Pengembalian Wasrik + Pajak Kedaluwarsa 5 Hari Lalu
        $mobilCrv = Item::create([
            'kategori_item_id' => $katKnd->id,
            'itemCode' => 'BMN-ITJ-2022-KND02',
            'nup' => '0002',
            'kode_bmn' => '3.02.01.01.002',
            'itemName' => 'Honda CR-V 2.0 Prestige (Mobil Pengawasan)',
            'jenis_kendaraan' => 'Mobil Dinas Operasional SUV',
            'merk_tipe' => 'Honda CR-V 2.0 Prestige A/T',
            'nomor_seri' => 'MHFRW1880KJ001602',
            'nomor_polisi' => 'B 1072 PQI',
            'jatuh_tempo_pajak_tahunan' => now()->subDays(5)->toDateString(),
            'jatuh_tempo_stnk' => now()->addYear()->toDateString(),
            'no_rangka' => 'MHFRW1880KJ001602',
            'no_mesin' => 'L15BJ1132034',
            'warna' => 'Hitam Metalik',
            'kelengkapan_standar' => ['STNK Asli', 'Kunci Kontak', 'Ban Serep', 'Tool Kit Set'],
            'tahunPerolehan' => 2022,
            'nilaiPerolehan' => 535000000,
            'nilai_buku' => 267500000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam_kendaraan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Dinas Gedung Itjen',
            'unit_kerja' => 'Inspektorat Wilayah IV',
            'penanggung_jawab' => 'Dr. Arsan Latif, M.Si',
        ]);

        // 3. Toyota Fortuner - BAST Penyerahan Aktif (Pimpinan) + Pajak Aman
        $mobilFortuner = Item::create([
            'kategori_item_id' => $katKnd->id,
            'itemCode' => 'BMN-ITJ-2023-KND03',
            'nup' => '0003',
            'kode_bmn' => '3.02.01.01.001',
            'itemName' => 'Toyota Fortuner 2.8 VRZ GR Sport (Mobil Jabatan)',
            'jenis_kendaraan' => 'Kendaraan Dinas Jabatan Pimpinan',
            'merk_tipe' => 'Toyota Fortuner 2.8 VRZ GR Sport A/T',
            'nomor_seri' => 'MHFXG5880NJ009182',
            'nomor_polisi' => 'B 1974 PIK',
            'jatuh_tempo_pajak_tahunan' => now()->addMonths(5)->toDateString(),
            'jatuh_tempo_stnk' => now()->addYears(2)->toDateString(),
            'no_rangka' => 'MHFXG5880NJ009182',
            'no_mesin' => '1GD-FTV8819231',
            'warna' => 'Putih Mutiara',
            'kelengkapan_standar' => ['STNK Asli', 'Smart Key 2 Unit', 'Buku Manual', 'P3K'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 615000000,
            'nilai_buku' => 384375000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Utama Gedung Itjen',
            'unit_kerja' => 'Sekretariat Inspektorat Jenderal',
            'penanggung_jawab' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
        ]);

        // 4. Yamaha NMAX - Punya BAST Pengembalian BELUM DI-ACC Pimpinan + Servis Disetujui Pimpinan (Siap Selesai)
        $motorNmax = Item::create([
            'kategori_item_id' => $katKnd->id,
            'itemCode' => 'BMN-ITJ-2023-MTR01',
            'nup' => '0004',
            'kode_bmn' => '3.02.01.02.001',
            'itemName' => 'Yamaha NMAX 155 Connected ABS (Motor Kurir)',
            'jenis_kendaraan' => 'Sepeda Motor Dinas Operasional',
            'merk_tipe' => 'Yamaha NMAX 155 Connected ABS',
            'nomor_seri' => 'MH3SG5210PK004128',
            'nomor_polisi' => 'B 3240 PJQ',
            'jatuh_tempo_pajak_tahunan' => now()->addDays(22)->toDateString(),
            'jatuh_tempo_stnk' => now()->addYears(2)->toDateString(),
            'no_rangka' => 'MH3SG5210PK004128',
            'no_mesin' => 'G3J4E0918231',
            'warna' => 'Hitam Doff',
            'kelengkapan_standar' => ['STNK Asli', 'Remote Keyless', 'Helm Dinas SNI'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 35000000,
            'nilai_buku' => 21875000,
            'kondisi' => 'evaluasi',
            'status_penggunaan' => 'dalam_perbaikan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Parkiran Motor Subbag Rumah Tangga',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
        ]);

        // --- B. PERALATAN TIK, MEBEL, STUDIO, SERVER & GEDUNG (10 UNIT) ---

        // 5. Laptop ThinkPad T14 Gen 4 - BAST Penyerahan Aktif ke Siti Rahmawati (Bisa Klik Kembalikan!) + Pengingat Servis 5 Hari Lagi
        $laptopThinkpad = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2025-LTP01',
            'nup' => '0001',
            'kode_bmn' => '3.10.01.02.002',
            'itemName' => 'Laptop Lenovo ThinkPad T14 Gen 4 Auditor',
            'merk_tipe' => 'Lenovo ThinkPad T14 Gen 4 Core i7 16GB/512GB',
            'nomor_seri' => 'PF-2025-001',
            'kelengkapan_standar' => ['Unit Laptop', 'Charger USB-C 65W', 'Tas Ransel ThinkPad'],
            'tahunPerolehan' => 2025,
            'nilaiPerolehan' => 25800000, // 24jt + 1.8jt kapitalisasi
            'nilai_buku' => 19350000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.02.03 - Ruang Tim Wasrik',
            'unit_kerja' => 'Inspektorat Wilayah I',
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
        ]);

        // 6. Laptop HP ENVY X360 - Punya BAST Penyerahan (Disetujui) + BAST Pengembalian BELUM DI-ACC Pimpinan!
        $laptopEnvy = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2024-LTP02',
            'nup' => '0002',
            'kode_bmn' => '3.10.01.02.002',
            'itemName' => 'Laptop HP ENVY X360 13 Touch 2-in-1',
            'merk_tipe' => 'HP ENVY X360 13 Ryzen 7 16GB/512GB',
            'nomor_seri' => '5CD14209X8',
            'kelengkapan_standar' => ['Unit Laptop', 'Stylus Pen', 'Charger 65W', 'Sleeve Bag'],
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 18500000,
            'nilai_buku' => 9250000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.03.01 - Ruang Auditor Irwil II',
            'unit_kerja' => 'Inspektorat Wilayah II',
            'penanggung_jawab' => 'Rizky Pratama, S.Tr.IP',
        ]);

        // 7. Laptop MacBook Pro 14 - Sedang Dipinjam Wasrik & OVERDUE (Lewat 3 Hari!)
        $laptopMacbook = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2024-LTP03',
            'nup' => '0003',
            'kode_bmn' => '3.10.01.02.001',
            'itemName' => 'Apple MacBook Pro 14 M3 Pro (Audit Forensik)',
            'merk_tipe' => 'MacBook Pro 14 M3 Pro 18GB/512GB',
            'nomor_seri' => 'C02YM4K8MD6R',
            'kelengkapan_standar' => ['Unit MacBook', 'MagSafe Charger', 'Hardcase'],
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 34000000,
            'nilai_buku' => 17000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam_wasrik',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.02.03 - Ruang Tim Wasrik',
            'unit_kerja' => 'Inspektorat Wilayah III',
            'penanggung_jawab' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
        ]);

        // 8. Drone DJI Mavic - Pengajuan Pinjam Wasrik Baru (Menunggu ACC Pimpinan)
        $droneDji = Item::create([
            'kategori_item_id' => $katStu->id,
            'itemCode' => 'BMN-ITJ-2025-STU01',
            'nup' => '0001',
            'kode_bmn' => '3.06.01.01.045',
            'itemName' => 'Drone DJI Mavic 3 Pro (Inspeksi Lapangan)',
            'merk_tipe' => 'DJI Mavic 3 Pro Fly More Combo',
            'nomor_seri' => 'DJI-MV3P-8821',
            'kelengkapan_standar' => ['Unit Drone', 'Remote RC Pro', '3 Baterai', 'Tas Pelindung'],
            'tahunPerolehan' => 2025,
            'nilaiPerolehan' => 38000000,
            'nilai_buku' => 30400000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.01.01 - UNIT LAYANAN ADMINISTRASI',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // 9. Printer HP LaserJet - Mutasi Ruangan Disetujui + Pengajuan Servis Diajukan Staf (Menunggu Verif Operator)
        $printerHp = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2023-PRT01',
            'nup' => '0005',
            'kode_bmn' => '3.10.02.03.003',
            'itemName' => 'Printer HP LaserJet Enterprise M507dn',
            'merk_tipe' => 'HP LaserJet Enterprise M507dn Duplex',
            'nomor_seri' => 'PHB8K22104',
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 11500000,
            'nilai_buku' => 2875000,
            'kondisi' => 'evaluasi',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
        ]);

        // 10. AC Split Daikin - Usulan Mutasi Ruangan (Menunggu ACC Pimpinan) + Servis Rutin Diverifikasi Operator (Menunggu ACC Pimpinan)
        $acDaikin = Item::create([
            'kategori_item_id' => $katMbl->id,
            'itemCode' => 'BMN-ITJ-2023-MBL01',
            'nup' => '0010',
            'kode_bmn' => '3.05.02.04.004',
            'itemName' => 'AC Split Inverter Daikin 2 PK Ruang Rapat',
            'merk_tipe' => 'Daikin FTKQ50UVM4 2 PK Inverter',
            'nomor_seri' => 'DKN-2PK-9921',
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 9800000,
            'nilai_buku' => 3920000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'unit_kerja' => 'Sekretariat Inspektorat Jenderal',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // 11. Server Data Center - Aset Strategis + Gedung (Renovasi Kapitalisasi)
        $serverDell = Item::create([
            'kategori_item_id' => $katJrn->id,
            'itemCode' => 'BMN-ITJ-2024-SRV01',
            'nup' => '0001',
            'kode_bmn' => '3.10.01.01.007',
            'itemName' => 'Server Dell PowerEdge R750 (SIM-BMN Itjen)',
            'merk_tipe' => 'Dell PowerEdge R750 Dual Xeon 128GB RAM',
            'nomor_seri' => 'DL-R750-77410',
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 145000000,
            'nilai_buku' => 116000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'L01.01.01 - UNIT LAYANAN ADMINISTRASI',
            'unit_kerja' => 'Sekretariat Inspektorat Jenderal',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // --- C. ASET DALAM SIKLUS PENGHAPUSAN (3 UNIT BERBEDA TAHAP & METODE) ---

        // 12. Printer Rusak Berat - Usulan Penghapusan Baru (Diajukan -> Menunggu Verif Operator)
        $printerRusak = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2019-PRT09',
            'nup' => '0009',
            'kode_bmn' => '3.10.02.03.003',
            'itemName' => 'Printer Epson L1455 Multifungsi (Rusak Berat)',
            'merk_tipe' => 'Epson L1455 A3 Wi-Fi Duplex',
            'nomor_seri' => 'EPS-1455-2019',
            'tahunPerolehan' => 2019,
            'nilaiPerolehan' => 12500000,
            'nilai_buku' => 0,
            'kondisi' => 'perhatian',
            'status_penggunaan' => 'diusulkan_hapus',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'Gudang BMN Gedung Itjen',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Subbag BMN & Rumah Tangga',
        ]);

        // 13. Laptop Tua 2020 - Penghapusan Diverifikasi Operator (Menunggu SK Pimpinan -> Taksiran Lelang Rp 3.500.000!)
        $laptopLama = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2020-LTP11',
            'nup' => '0011',
            'kode_bmn' => '3.10.01.02.002',
            'itemName' => 'Laptop Dell Latitude 5410 (Habis Masa Manfaat)',
            'merk_tipe' => 'Dell Latitude 5410 Core i5 Gen 10',
            'nomor_seri' => 'DL-5410-2020',
            'tahunPerolehan' => 2020,
            'nilaiPerolehan' => 19500000,
            'nilai_buku' => 0,
            'kondisi' => 'perhatian',
            'status_penggunaan' => 'diusulkan_hapus',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Gudang BMN Gedung Itjen',
            'unit_kerja' => 'Inspektorat Wilayah I',
            'penanggung_jawab' => 'Subbag BMN & Rumah Tangga',
        ]);

        // 14. Mesin Fotokopi Rusak Total - SK Terbit Pemusnahan (Siap Klik Selesai Eksekusi!)
        $fotokopiRusak = Item::create([
            'kategori_item_id' => $katMbl->id,
            'itemCode' => 'BMN-ITJ-2018-MBL08',
            'nup' => '0008',
            'kode_bmn' => '3.05.01.04.001',
            'itemName' => 'Mesin Fotokopi Canon iR 2525 (Terbakar Korsleting)',
            'merk_tipe' => 'Canon imageRUNNER 2525',
            'nomor_seri' => 'CNN-2525-1804',
            'tahunPerolehan' => 2018,
            'nilaiPerolehan' => 28000000,
            'nilai_buku' => 0,
            'kondisi' => 'perhatian',
            'status_penggunaan' => 'diusulkan_hapus',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'Gudang BMN Gedung Itjen',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Subbag BMN & Rumah Tangga',
        ]);

        // 15. PC Workstation Tua 2018 - Sudah Selesai Dihapus (Lelang KPKNL -> Masuk Buku Arsip Aset Dihapuskan!)
        $pcDihapus = Item::create([
            'kategori_item_id' => $katTik->id,
            'itemCode' => 'BMN-ITJ-2018-PC01',
            'nup' => '0015',
            'kode_bmn' => '3.10.01.02.001',
            'itemName' => 'PC Desktop Lenovo ThinkCentre M910t (Eks Lelang)',
            'merk_tipe' => 'Lenovo ThinkCentre M910t Core i7',
            'nomor_seri' => 'LN-M910T-1892',
            'tahunPerolehan' => 2018,
            'nilaiPerolehan' => 16500000,
            'nilai_buku' => 0,
            'kondisi' => 'perhatian',
            'status_penggunaan' => 'dihapuskan',
            'sifat_aset' => 'terikat_ruangan',
            'lokasi_ruangan' => 'Gudang BMN Gedung Itjen',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Subbag BMN & Rumah Tangga',
        ]);

        // =========================================================================
        // 2. BERITA ACARA (BAST) PENYERAHAN, MUTASI RUANGAN & BAST PENGEMBALIAN BELUM ACC
        //    Sesuai permintaan user:
        //    - BAST Penyerahan sendiri (disetujui, aktif dipegang pegawai -> tombol Kembalikan siap!)
        //    - BAST Pengembalian sendiri yang BELUM DI-ACC Pimpinan (status_approval = 'menunggu')!
        // =========================================================================

        // 2A. BAST PENYERAHAN SENDIRI (BARANG) — Disetujui & Aktif di Siti Rahmawati (ada tombol Cetak + Kembalikan)
        MutasiLokasi::create([
            'item_id' => $laptopThinkpad->id,
            'lokasi_asal' => 'Gudang BMN Gedung Itjen',
            'lokasi_tujuan' => 'L01.02.03 - Ruang Tim Wasrik',
            'tanggal_mutasi' => now()->subDays(18)->toDateString(),
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: 1 Unit Laptop; 1 Charger USB-C 65W; 1 Tas Ransel] Penyerahan laptop kerja operasional Auditor Irwil I.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui penyerahan aset kerja pegawai.',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
        ]);

        // 2B. BAST PENYERAHAN SENDIRI (KENDARAAN) — Disetujui & Aktif di Sekretaris Itjen (ada tombol BAST Kendaraan + Kembalikan)
        MutasiLokasi::create([
            'item_id' => $mobilFortuner->id,
            'lokasi_asal' => 'Pool Kendaraan Dinas Gedung Itjen',
            'lokasi_tujuan' => 'Pool Kendaraan Utama Gedung Itjen',
            'tanggal_mutasi' => now()->subDays(30)->toDateString(),
            'penanggung_jawab' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: STNK Asli; Smart Key 2 Unit; Buku Manual; P3K] Penyerahan kendaraan dinas jabatan Sekretaris Itjen.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui penyerahan kendaraan dinas jabatan.',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
        ]);

        // 2C. BAST PENYERAHAN LALU BAST PENGEMBALIAN BELUM DI-ACC PIMPINAN (BARANG - HP ENVY X360)
        MutasiLokasi::create([
            'item_id' => $laptopEnvy->id,
            'lokasi_asal' => 'Gudang BMN Gedung Itjen',
            'lokasi_tujuan' => 'L01.03.01 - Ruang Auditor Irwil II',
            'tanggal_mutasi' => now()->subDays(25)->toDateString(),
            'penanggung_jawab' => 'Rizky Pratama, S.Tr.IP',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: 1 Unit Laptop; 1 Stylus Pen; 1 Charger 65W] Penyerahan perangkat kerja PPUPD Irwil II.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui oleh Kuasa Pengguna Barang.',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
        ]);

        MutasiLokasi::create([
            'item_id' => $laptopEnvy->id,
            'lokasi_asal' => 'L01.03.01 - Ruang Auditor Irwil II',
            'lokasi_tujuan' => 'Gudang BMN Gedung Itjen',
            'tanggal_mutasi' => now()->toDateString(),
            'penanggung_jawab' => 'Rizky Pratama, S.Tr.IP',
            'keterangan' => '[PENGEMBALIAN][KELENGKAPAN: 1 Unit Laptop; 1 Stylus Pen; 1 Charger 65W] Pengembalian aset dari Rizky Pratama, S.Tr.IP ke Gudang BMN Gedung Itjen. Kondisi: baik. Pegawai pindah tugas ke unit lain, barang lengkap dan mulus.',
            'status_approval' => 'menunggu', // BELUM DI-ACC PIMPINAN!
        ]);

        // 2D. BAST PENYERAHAN LALU BAST PENGEMBALIAN BELUM DI-ACC PIMPINAN (KENDARAAN - YAMAHA NMAX)
        MutasiLokasi::create([
            'item_id' => $motorNmax->id,
            'lokasi_asal' => 'Pool Kendaraan Dinas Gedung Itjen',
            'lokasi_tujuan' => 'Parkiran Motor Subbag Rumah Tangga',
            'tanggal_mutasi' => now()->subDays(20)->toDateString(),
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: STNK Asli; Remote Keyless; Helm Dinas SNI] Penyerahan sepeda motor dinas operasional kurir surat.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui penggunaan operasional Subbag Rumah Tangga.',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
        ]);

        MutasiLokasi::create([
            'item_id' => $motorNmax->id,
            'lokasi_asal' => 'Parkiran Motor Subbag Rumah Tangga',
            'lokasi_tujuan' => 'Pool Kendaraan Dinas Gedung Itjen',
            'tanggal_mutasi' => now()->toDateString(),
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
            'keterangan' => '[PENGEMBALIAN][KELENGKAPAN: STNK Asli; Remote Keyless; Helm Dinas SNI] Pengembalian aset dari Budi Santoso, S.Sos ke Pool Kendaraan Dinas Gedung Itjen. Kondisi: baik. Dikembalikan ke pool pasca selesai penugasan kurir triwulan IV.',
            'status_approval' => 'menunggu', // BELUM DI-ACC PIMPINAN!
        ]);

        // 2E. BAST MUTASI RUANGAN (1 Disetujui + 1 Menunggu ACC Pimpinan)
        MutasiLokasi::create([
            'item_id' => $printerHp->id,
            'lokasi_asal' => 'L01.01.01 - UNIT LAYANAN ADMINISTRASI',
            'lokasi_tujuan' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'tanggal_mutasi' => now()->subDays(10)->toDateString(),
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
            'keterangan' => '[MUTASI_RUANGAN][KELENGKAPAN: KIR Ruangan] Pemindahan printer untuk mendukung pencetakan bahan rapat lantai 1.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui mutasi antar ruangan.',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
        ]);

        MutasiLokasi::create([
            'item_id' => $acDaikin->id,
            'lokasi_asal' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'lokasi_tujuan' => 'L01.01.01 - UNIT LAYANAN ADMINISTRASI',
            'tanggal_mutasi' => now()->toDateString(),
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'keterangan' => '[MUTASI_RUANGAN][KELENGKAPAN: KIR Ruangan] Usulan relokasi unit AC ke ruang pelayanan administrasi.',
            'status_approval' => 'menunggu',
        ]);

        // =========================================================================
        // 3. PENGAJUAN SERVIS (SEMUA TAHAP: DIAJUKAN, VERIF OPERATOR, ACC PIMPINAN, SELESAI)
        // =========================================================================

        // 3A. Diajukan Staf (Menunggu Verifikasi Operator)
        PengajuanServis::create([
            'item_id' => $printerHp->id,
            'nama_pemohon' => 'Budi Santoso, S.Sos',
            'nip_pemohon' => '19850412 200812 1 001',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'lokasi_barang' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'kategori_servis' => 'perbaikan_ringan',
            'deskripsi_kerusakan' => 'Paper jam berulang pada tray penarik kertas dan hasil cetak bergaris hitam.',
            'tanggal_pengajuan' => now()->toDateString(),
            'nomor_nota_dinas' => '700.1.2/4/Set.Itjen',
            'status' => 'diajukan',
            'estimasi_biaya' => 850000,
        ]);

        // 3B. Diverifikasi Operator (Menunggu ACC Pimpinan TTE)
        PengajuanServis::create([
            'item_id' => $acDaikin->id,
            'nama_pemohon' => 'Budi Santoso, S.Sos',
            'nip_pemohon' => '19850412 200812 1 001',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'lokasi_barang' => 'L01.01.07 - RUANG RAPAT KECIL LANTAI 1',
            'kategori_servis' => 'pemeliharaan_berkala',
            'deskripsi_kerusakan' => 'Pembersihan berkala (cuci AC) dan penambahan freon R32 karena hembusan kurang dingin.',
            'tanggal_pengajuan' => now()->subDays(1)->toDateString(),
            'nomor_nota_dinas' => '700.1.2/3/Set.Itjen',
            'status' => 'diverifikasi_operator',
            'estimasi_biaya' => 650000,
            'catatan_operator' => 'Telah dicek teknisi gedung, tekanan freon berkurang dan evaporator kotor. Layak diteruskan ke Pimpinan.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subHours(6),
        ]);

        // 3C. Disetujui Pimpinan (Sedang Di Bengkel -> Siap Klik Selesai oleh Admin/Operator)
        PengajuanServis::create([
            'item_id' => $motorNmax->id,
            'nama_pemohon' => 'Budi Santoso, S.Sos',
            'nip_pemohon' => '19850412 200812 1 001',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'lokasi_barang' => 'Parkiran Motor Subbag Rumah Tangga',
            'kategori_servis' => 'servis_berkala_oli',
            'deskripsi_kerusakan' => 'Servis berkala 10.000 km, ganti oli mesin/gardan, dan penggantian kampas rem belakang.',
            'tanggal_pengajuan' => now()->subDays(3)->toDateString(),
            'nomor_nota_dinas' => '700.1.2/2/Set.Itjen',
            'status' => 'disetujui_pimpinan',
            'estimasi_biaya' => 550000,
            'catatan_operator' => 'Rincian biaya bengkel resmi Yamaha telah diverifikasi sesuai standar.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subDays(2),
            'catatan_pimpinan' => 'Disetujui pelaksanaan servis rutin kendaraan operasional.',
            'approved_by_pimpinan' => 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now()->subDays(1),
        ]);

        // 3D. Selesai (Tercatat di Renovasi sebagai Kapitalisasi Rp 1.800.000)
        PengajuanServis::create([
            'item_id' => $laptopThinkpad->id,
            'nama_pemohon' => 'Budi Santoso, S.Sos',
            'nip_pemohon' => '19850412 200812 1 001',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'lokasi_barang' => 'L01.02.03 - Ruang Tim Wasrik',
            'kategori_servis' => 'ganti_sparepart',
            'deskripsi_kerusakan' => 'Upgrade SSD NVMe 1TB dan penggantian baterai original untuk peningkatan performa audit lapangan.',
            'tanggal_pengajuan' => now()->subDays(14)->toDateString(),
            'nomor_nota_dinas' => '700.1.2/1/Set.Itjen',
            'status' => 'selesai',
            'estimasi_biaya' => 1800000,
            'catatan_operator' => 'Diverifikasi fisik, part original bergaransi resmi.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subDays(13),
            'catatan_pimpinan' => 'Disetujui untuk peningkatan kapasitas kerja auditor.',
            'approved_by_pimpinan' => 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now()->subDays(12),
        ]);

        // =========================================================================
        // 4. PEMINJAMAN WASRIK & KENDARAAN (DIAJUKAN, AKTIF, OVERDUE, MENUNGGU ACC KEMBALI, SELESAI)
        // =========================================================================

        // 4A. Diajukan Baru (Menunggu ACC Pimpinan)
        PeminjamanWasrik::create([
            'item_id' => $droneDji->id,
            'tipe_peminjaman' => 'wasrik',
            'nama_peminjam' => 'Siti Rahmawati, S.E.',
            'nip_peminjam' => '19920820 201503 2 003',
            'jabatan_tim' => 'Auditor Ahli Pertama Pada Inspektorat Wilayah I',
            'no_surat_tugas' => 'ST-130/WASRIK/ITJEN/XII/2026',
            'tujuan_wilayah' => 'Pemeriksaan Fisik Infrastruktur Pemda Prov. Banten',
            'tanggal_berangkat' => now()->addDays(1)->toDateString(),
            'tanggal_kembali' => now()->addDays(5)->toDateString(),
            'status' => 'diajukan',
            'keterangan' => 'Permohonan pinjam drone untuk dokumentasi udara proyek daerah.',
        ]);

        // 4B. Aktif Bertugas (Sisa 3 Hari - Mobil Innova Zenix)
        PeminjamanWasrik::create([
            'item_id' => $mobilZenix->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Mobil Dinas Operasional MPV',
            'nomor_polisi' => 'B 2418 PQJ',
            'nama_peminjam' => 'Siti Rahmawati, S.E.',
            'nip_peminjam' => '19920820 201503 2 003',
            'jabatan_tim' => 'Ketua Tim Wasrik Inspektorat Wilayah I',
            'no_surat_tugas' => 'ST-125/WASRIK/ITJEN/XI/2026',
            'tujuan_wilayah' => 'Audit Reguler Pemda Prov. Jawa Barat (Bandung)',
            'tanggal_berangkat' => now()->subDays(1)->toDateString(),
            'tanggal_kembali' => now()->addDays(3)->toDateString(),
            'status' => 'dipinjam',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
            'catatan_approval' => 'Disetujui penugasan kendaraan dinas.',
        ]);

        // 4C. Aktif Bertugas & OVERDUE (Terlambat 3 Hari! -> Memicu Alarm Merah & Lonceng!)
        PeminjamanWasrik::create([
            'item_id' => $laptopMacbook->id,
            'tipe_peminjaman' => 'wasrik',
            'nama_peminjam' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
            'nip_peminjam' => '19730609 199311 1 002',
            'jabatan_tim' => 'Pengendali Mutu Inspektorat Wilayah III',
            'no_surat_tugas' => 'ST-118/WASRIK/ITJEN/XI/2026',
            'tujuan_wilayah' => 'Audit Khusus Pengadaan Daerah Prov. Sulawesi Selatan',
            'tanggal_berangkat' => now()->subDays(10)->toDateString(),
            'tanggal_kembali' => now()->subDays(3)->toDateString(),
            'status' => 'dipinjam',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
            'catatan_approval' => 'Disetujui untuk audit digital forensik.',
        ]);

        // 4D. MENUNGGU ACC BAST PENGEMBALIAN WASRIK (Kendaraan CR-V -> Belum Di-ACC Pimpinan!)
        PeminjamanWasrik::create([
            'item_id' => $mobilCrv->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Mobil Dinas Operasional SUV',
            'nomor_polisi' => 'B 1072 PQI',
            'nama_peminjam' => 'Dr. Arsan Latif, M.Si',
            'nip_peminjam' => '19690905 199203 1 003',
            'jabatan_tim' => 'Inspektur Wilayah IV',
            'no_surat_tugas' => 'ST-115/WASRIK/ITJEN/XI/2026',
            'tujuan_wilayah' => 'Evaluasi Kinerja Pemda Prov. Lampung',
            'tanggal_berangkat' => now()->subDays(6)->toDateString(),
            'tanggal_kembali' => now()->toDateString(),
            'status' => 'menunggu_kembali', // BELUM DI-ACC PIMPINAN!
            'approved_by' => 'Inspektur Jenderal Kemendagri',
            'kondisi_kembali' => 'baik',
            'catatan_kembali' => 'Mobil kembali ke pool, STNK dan kunci lengkap, bodi mulus tanpa lecet.',
            'tanggal_pengajuan_kembali' => now()->subHours(2),
        ]);

        // 4E. Selesai / Kembali (Riwayat Wasrik Laptop ThinkPad -> Bisa Uji Link Publik Validasi!)
        PeminjamanWasrik::create([
            'item_id' => $laptopThinkpad->id,
            'tipe_peminjaman' => 'wasrik',
            'nama_peminjam' => 'Rizky Pratama, S.Tr.IP',
            'nip_peminjam' => '19960114 201908 1 002',
            'jabatan_tim' => 'PPUPD Ahli Pertama Inspektorat Wilayah II',
            'no_surat_tugas' => 'ST-095/WASRIK/ITJEN/XI/2026',
            'tujuan_wilayah' => 'Audit Kinerja Pemda Prov. Jawa Tengah',
            'tanggal_berangkat' => now()->subDays(12)->toDateString(),
            'tanggal_kembali' => now()->subDays(8)->toDateString(),
            'status' => 'kembali',
            'approved_by' => 'Inspektur Jenderal Kemendagri',
            'kondisi_kembali' => 'baik',
            'catatan_kembali' => 'Laptop kembali lengkap bersama charger dan tas ransel.',
            'catatan_approval_kembali' => 'Fisik telah diperiksa dan diterima lengkap.',
            'approved_kembali_by' => 'Inspektur Jenderal Kemendagri',
            'tanggal_pengajuan_kembali' => now()->subDays(8),
        ]);

        // =========================================================================
        // 5. PENGINGAT SERVIS RUTIN BERKALA (KRITIS, TERLAMBAT, TERJADWAL AMAN)
        // =========================================================================

        // 5A. Jatuh Tempo 5 Hari Lagi (Alarm Kuning + Muncul di Lonceng Staf/Admin/Operator + Tombol Selesai Aktif!)
        JadwalPemeliharaan::create([
            'item_id' => $laptopThinkpad->id,
            'jenis_pemeliharaan' => 'Pemeliharaan Preventif & Cleaning Hardware (Laptop/PC)',
            'interval_bulan' => 6,
            'tanggal_terakhir' => now()->subMonths(6)->addDays(5)->toDateString(),
            'tanggal_berikutnya' => now()->addDays(5)->toDateString(),
            'status' => 'terjadwal',
            'keterangan' => 'Pembersihan kipas pendingin, cek baterai, dan update keamanan sistem.',
        ]);

        // 5B. Terlambat 2 Hari (Alarm Merah Urgent + Muncul di Lonceng!)
        JadwalPemeliharaan::create([
            'item_id' => $mobilZenix->id,
            'jenis_pemeliharaan' => 'Servis Berkala & Ganti Oli Mesin',
            'interval_bulan' => 3,
            'tanggal_terakhir' => now()->subMonths(3)->subDays(2)->toDateString(),
            'tanggal_berikutnya' => now()->subDays(2)->toDateString(),
            'status' => 'terjadwal',
            'keterangan' => 'Ganti oli mesin 0W-20, filter oli, dan pemeriksaan rem sebelum tugas luar kota.',
        ]);

        // 5C. Terjadwal Aman 3 Bulan Lagi (Tombol Selesai Terkunci -> Badge Menunggu Jadwal!)
        JadwalPemeliharaan::create([
            'item_id' => $acDaikin->id,
            'jenis_pemeliharaan' => 'Pembersihan & Cuci AC Ruangan Berkala',
            'interval_bulan' => 3,
            'tanggal_terakhir' => now()->toDateString(),
            'tanggal_berikutnya' => now()->addMonths(3)->toDateString(),
            'status' => 'terjadwal',
            'keterangan' => 'Cuci filter unit indoor & outdoor serta pengecekan tekanan freon.',
        ]);

        // =========================================================================
        // 6. SENSUS FISIK / STOCK OPNAME (1 SELESAI + 1 SEDANG BERLANGSUNG)
        // =========================================================================

        // 6A. Sesi Selesai (Semester I 2026 -> Siap Cetak BAST Sensus Berlogo!)
        $opnameSelesai = StockOpname::create([
            'kode_opname' => 'OPNAME-20260615-S01',
            'judul_kegiatan' => 'Sensus Fisik BMN Semester I Tahun 2026',
            'tahun_periode' => '2026',
            'lokasi_ruangan' => 'Semua Ruangan',
            'tanggal_mulai' => '2026-06-15',
            'tanggal_selesai' => '2026-06-18',
            'petugas_nama' => 'Admin BMN Itjen',
            'petugas_nip' => '19850412 200812 1 001',
            'status' => 'selesai',
            'catatan' => 'Seluruh aset aktif berhasil diverifikasi fisik 100% sesuai buku inventaris.',
            'total_target' => 3,
            'total_sesuai' => 3,
            'total_selisih' => 0,
            'total_temuan_baru' => 0,
        ]);

        foreach ([$laptopThinkpad, $printerHp, $serverDell] as $itemOp) {
            StockOpnameDetail::create([
                'stock_opname_id' => $opnameSelesai->id,
                'item_id' => $itemOp->id,
                'kode_bmn' => $itemOp->kode_bmn,
                'nup' => $itemOp->nup,
                'nama_barang' => $itemOp->itemName,
                'lokasi_sistem' => $itemOp->lokasi_ruangan,
                'kondisi_sistem' => $itemOp->kondisi,
                'kondisi_fisik' => $itemOp->kondisi,
                'status_verifikasi' => 'sesuai',
                'catatan_fisik' => 'Terverifikasi fisik sesuai label QR.',
                'scanned_at' => '2026-06-16 10:30:00',
            ]);
        }

        // 6B. Sesi Sedang Berlangsung (Semester II 2026 -> Muncul di Lonceng & Siap Uji Scan!)
        $opnameAktif = StockOpname::create([
            'kode_opname' => 'OPNAME-20261201-S02',
            'judul_kegiatan' => 'Uji Petik Sensus BMN Semester II 2026',
            'tahun_periode' => '2026',
            'lokasi_ruangan' => 'Semua Ruangan',
            'tanggal_mulai' => now()->toDateString(),
            'petugas_nama' => 'Operator TU Irwil I',
            'petugas_nip' => '19920820 201503 2 003',
            'status' => 'berlangsung',
            'total_target' => 4,
            'total_sesuai' => 2,
            'total_selisih' => 2,
            'total_temuan_baru' => 0,
        ]);

        foreach ([$laptopThinkpad, $serverDell] as $itemDone) {
            StockOpnameDetail::create([
                'stock_opname_id' => $opnameAktif->id,
                'item_id' => $itemDone->id,
                'kode_bmn' => $itemDone->kode_bmn,
                'nup' => $itemDone->nup,
                'nama_barang' => $itemDone->itemName,
                'lokasi_sistem' => $itemDone->lokasi_ruangan,
                'kondisi_sistem' => $itemDone->kondisi,
                'kondisi_fisik' => 'baik',
                'status_verifikasi' => 'sesuai',
                'catatan_fisik' => 'Terverifikasi via scan sistem.',
                'scanned_at' => now()->subHour(),
            ]);
        }
        foreach ([$printerHp, $acDaikin] as $itemPending) {
            StockOpnameDetail::create([
                'stock_opname_id' => $opnameAktif->id,
                'item_id' => $itemPending->id,
                'kode_bmn' => $itemPending->kode_bmn,
                'nup' => $itemPending->nup,
                'nama_barang' => $itemPending->itemName,
                'lokasi_sistem' => $itemPending->lokasi_ruangan,
                'kondisi_sistem' => $itemPending->kondisi,
                'status_verifikasi' => 'belum_dicek',
            ]);
        }

        // =========================================================================
        // 7. PENYUSUTAN NILAI BUKU & RENOVASI / KAPITALISASI
        // =========================================================================
        $penyusutanRows = [
            [$laptopThinkpad, 2026, 25800000, 6450000, 6450000, 19350000, 25, 'baik'],
            [$mobilZenix, 2026, 475000000, 59375000, 118750000, 356250000, 25, 'baik'],
            [$mobilCrv, 2026, 535000000, 66875000, 267500000, 267500000, 50, 'baik'],
            [$mobilFortuner, 2026, 615000000, 76875000, 230625000, 384375000, 37.5, 'baik'],
            [$serverDell, 2026, 145000000, 14500000, 29000000, 116000000, 20, 'baik'],
            [$printerHp, 2026, 11500000, 2875000, 8625000, 2875000, 75, 'evaluasi'],
        ];

        foreach ($penyusutanRows as [$it, $thn, $awal, $beban, $akum, $buku, $pct, $st]) {
            Penyusutan::create([
                'item_id' => $it->id,
                'tahun' => $thn,
                'nilaiAwal' => $awal,
                'bebanPenyusutan' => $beban,
                'akumulasiPenyusutan' => $akum,
                'nilaiBukuAkhir' => $buku,
                'persenUmur' => $pct,
                'status' => $st,
            ]);
        }

        Renovasi::create([
            'item_id' => $laptopThinkpad->id,
            'tanggal_renovasi' => now()->subDays(11)->toDateString(),
            'biaya_renovasi' => 1800000,
            'tambah_umur_tahun' => 1,
            'kapitalisasi' => true,
            'deskripsi' => 'Upgrade SSD NVMe 1TB & baterai original — dikapitalisasi ke nilai perolehan aset (PSAP 07).',
        ]);

        Renovasi::create([
            'item_id' => $mobilFortuner->id,
            'tanggal_renovasi' => now()->subDays(22)->toDateString(),
            'biaya_renovasi' => 2450000,
            'tambah_umur_tahun' => 0,
            'kapitalisasi' => false,
            'deskripsi' => 'Servis berkala 40.000 km, penggantian oli mesin, filter solar, dan spooring (Beban Rutin).',
        ]);

        Renovasi::create([
            'item_id' => $serverDell->id,
            'tanggal_renovasi' => now()->subDays(35)->toDateString(),
            'biaya_renovasi' => 15000000,
            'tambah_umur_tahun' => 2,
            'kapitalisasi' => true,
            'deskripsi' => 'Penambahan modul RAM ECC 64GB dan RAID Storage Enterprise Data Center Itjen.',
        ]);

        // =========================================================================
        // 8. PENGHAPUSAN BMN (4 SKENARIO LENGKAP: DIAJUKAN, LELANG SIAP SK, PEMUSNAHAN SK TERBIT, ARSIP SELESAI)
        // =========================================================================

        // 8A. Diajukan Baru (Menunggu Verif Operator)
        Penghapusan::create([
            'item_id' => $printerRusak->id,
            'nomor_surat_usulan' => 'ND-052/ITJEN/2026',
            'tanggal_usulan' => now()->toDateString(),
            'alasan_penghapusan' => 'rusak_berat',
            'keterangan' => 'Head print dan mainboard rusak parah, suku cadang sudah discontinue.',
            'nilai_buku_saat_hapus' => 0,
            'nilai_taksiran_lelang' => 0,
            'status' => 'diajukan',
        ]);

        // 8B. Diverifikasi Operator (Menunggu SK Pimpinan -> Ada Taksiran Lelang Rp 3.500.000 -> Auto Default Lelang KPKNL!)
        Penghapusan::create([
            'item_id' => $laptopLama->id,
            'nomor_surat_usulan' => 'ND-048/ITJEN/2026',
            'tanggal_usulan' => now()->subDays(4)->toDateString(),
            'alasan_penghapusan' => 'kedaluwarsa',
            'keterangan' => 'Masa manfaat habis (6 tahun), unit masih menyala layak jual melalui Lelang KPKNL.',
            'nilai_buku_saat_hapus' => 0,
            'nilai_taksiran_lelang' => 3500000,
            'status' => 'diverifikasi_operator',
            'catatan_operator' => 'Fisik diperiksa panitia penghapusan, layak dilelang KPKNL dengan limit Rp 3.500.000.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subDays(2),
        ]);

        // 8C. SK Terbit (Pemusnahan -> Tanpa Nilai Lelang -> Siap Klik Selesai Eksekusi!)
        Penghapusan::create([
            'item_id' => $fotokopiRusak->id,
            'nomor_surat_usulan' => 'ND-041/ITJEN/2026',
            'tanggal_usulan' => now()->subDays(9)->toDateString(),
            'alasan_penghapusan' => 'rusak_berat',
            'keterangan' => 'Korsleting listrik pada unit fuser, tidak memiliki nilai ekonomis.',
            'nomor_sk' => 'SK-HAPUS/2026/002',
            'tanggal_sk' => now()->subDays(3)->toDateString(),
            'pejabat_penetap' => 'Inspektur Jenderal Kementerian Dalam Negeri',
            'metode_penghapusan' => 'pemusnahan',
            'nilai_buku_saat_hapus' => 0,
            'nilai_taksiran_lelang' => 0,
            'status' => 'disetujui_pimpinan',
            'catatan_operator' => 'Terverifikasi rusak total, direkomendasikan pemusnahan.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subDays(6),
            'catatan_pimpinan' => 'Disetujui penghapusan melalui pemusnahan fisik.',
            'approved_by_pimpinan' => 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now()->subDays(3),
        ]);

        // 8D. Selesai Dihapus (Masuk Buku Arsip -> Metode Lelang KPKNL -> Bisa Uji Link Validasi Publik!)
        Penghapusan::create([
            'item_id' => $pcDihapus->id,
            'nomor_surat_usulan' => 'ND-019/ITJEN/2026',
            'tanggal_usulan' => now()->subDays(45)->toDateString(),
            'alasan_penghapusan' => 'tidak_ekonomis',
            'keterangan' => 'Perangkat PC tahun 2018 telah dilelang melalui KPKNL Jakarta I dan disetor ke Kas Negara (PNBP).',
            'nomor_sk' => 'SK-HAPUS/2026/001',
            'tanggal_sk' => now()->subDays(30)->toDateString(),
            'pejabat_penetap' => 'Inspektur Jenderal Kementerian Dalam Negeri',
            'metode_penghapusan' => 'lelang',
            'nilai_buku_saat_hapus' => 0,
            'nilai_taksiran_lelang' => 2750000,
            'status' => 'selesai_dihapus',
            'catatan_operator' => 'Lolos penilaian teknis KPKNL.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => now()->subDays(40),
            'catatan_pimpinan' => 'SK Penghapusan Lelang KPKNL ditetapkan.',
            'approved_by_pimpinan' => 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now()->subDays(30),
            'tanggal_eksekusi' => now()->subDays(15)->toDateString(),
        ]);

        // =========================================================================
        // 9. JEJAK AUDIT SISTEM (15 LOG REALISTIS -> LANGSUNG UJI PAGINATION HAL 1 & 2!)
        // =========================================================================
        $logEntries = [
            [$admin, 'CREATE', 'Barang', 'Mendaftarkan master BMN baru: Laptop Lenovo ThinkPad T14 Gen 4 Auditor (NUP: 0001)', ['item_id' => $laptopThinkpad->id, 'kode_bmn' => '3.10.01.02.002'], 18],
            [$admin, 'CREATE', 'Barang', 'Mendaftarkan armada dinas: Toyota Innova Zenix 2.0 V CVT [B 2418 PQJ]', ['item_id' => $mobilZenix->id, 'nopol' => 'B 2418 PQJ'], 17],
            [$pimpinan, 'APPROVE', 'Mutasi', 'Mengesahkan BAST Penyerahan Laptop ThinkPad T14 Gen 4 kepada Siti Rahmawati, S.E.', ['item_id' => $laptopThinkpad->id], 16],
            [$staf, 'CREATE', 'Servis', 'Mengajukan Nota Dinas servis 700.1.2/1/Set.Itjen untuk upgrade SSD & baterai Laptop ThinkPad', ['estimasi' => 1800000], 14],
            [$operator, 'APPROVE', 'Servis', 'Verifikasi teknis Tahap 1 Nota Dinas 700.1.2/1/Set.Itjen selesai', ['verifikator' => 'Operator TU Irwil I'], 13],
            [$pimpinan, 'APPROVE', 'Servis', 'Persetujuan TTE BSrE Nota Dinas 700.1.2/1/Set.Itjen senilai Rp 1.800.000', ['status' => 'disetujui_pimpinan'], 12],
            [$admin, 'UPDATE', 'Servis', 'Menyelesaikan servis & mengkapitalisasi biaya Rp 1.800.000 ke nilai buku Laptop ThinkPad', ['kapitalisasi' => true], 11],
            [$pimpinan, 'APPROVE', 'Peminjaman', 'Menyetujui SIPB Wasrik ST-095/WASRIK/ITJEN/XI/2026 untuk Rizky Pratama, S.Tr.IP', ['no_st' => 'ST-095/WASRIK/ITJEN/XI/2026'], 10],
            [$pimpinan, 'APPROVE', 'Peminjaman', 'Menyetujui BAST Pengembalian Wasrik ST-095/WASRIK/ITJEN/XI/2026 (Kondisi: Baik)', ['kondisi_kembali' => 'baik'], 8],
            [$pimpinan, 'APPROVE', 'Penghapusan', 'Menerbitkan SK Penghapusan SK-HAPUS/2026/001 (Lelang KPKNL) untuk PC ThinkCentre M910t', ['nomor_sk' => 'SK-HAPUS/2026/001'], 7],
            [$admin, 'EKSEKUSI', 'Penghapusan', 'Eksekusi penghapusan & pencatatan Buku Arsip untuk PC ThinkCentre M910t (Lelang KPKNL)', ['metode' => 'lelang'], 6],
            [$operator, 'APPROVE', 'Penghapusan', 'Memverifikasi fisik usulan penghapusan ND-048/ITJEN/2026 (Laptop Dell Latitude 5410)', ['taksiran_lelang' => 3500000], 2],
            [$admin, 'CREATE', 'Pemeliharaan', 'Menambahkan pengingat servis rutin 6 bulanan untuk Laptop ThinkPad T14 Gen 4', ['interval_bulan' => 6], 1],
            [$operator, 'OPNAME', 'StockOpname', 'Membuka sesi Uji Petik Sensus BMN Semester II 2026 (4 target aset)', ['kode_opname' => 'OPNAME-20261201-S02'], 0],
            [$admin, 'CREATE', 'Mutasi', 'Mengajukan BAST Pengembalian Laptop HP ENVY X360 & Yamaha NMAX (Menunggu ACC Pimpinan)', ['status_approval' => 'menunggu'], 0],
        ];

        foreach ($logEntries as $idx => [$actor, $action, $module, $desc, $props, $daysAgo]) {
            $log = ActivityLog::create([
                'user_id' => $actor?->id,
                'user_name' => $actor?->name ?? 'Admin BMN Itjen',
                'role' => $actor?->role ?? 'admin',
                'action' => $action,
                'module' => $module,
                'description' => $desc,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'SIM-BMN Itjen Kemendagri',
                'properties' => $props,
            ]);
            $log->created_at = now()->subDays($daysAgo)->subMinutes(15 - $idx);
            $log->save();
        }
    }
}
