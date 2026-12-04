<?php

namespace Database\Seeders;

use App\Models\Item;
use App\Models\KategoriItem;
use App\Models\MutasiLokasi;
use App\Models\Pegawai;
use App\Models\PeminjamanWasrik;
use App\Models\PengajuanServis;
use App\Models\Penyusutan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // =========================================================================
        // 1. MASTER PEGAWAI RESMI INSPEKTORAT JENDERAL KEMENDAGRI
        // =========================================================================
        $pegawais = [
            [
                'nip' => '19661122 199303 1 001',
                'nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
                'jabatan' => 'Sekretaris Inspektorat Jenderal',
                'unit_kerja' => 'Sekretariat Inspektorat Jenderal',
                'no_hp' => '081288991001',
                'email' => 'bachril.bakri@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19900217 201206 1 002',
                'nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
                'jabatan' => 'Kepala Bagian Umum dan Keuangan',
                'unit_kerja' => 'Bagian Umum dan Keuangan',
                'no_hp' => '081377882002',
                'email' => 'andi.agung@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19670815 199303 1 001',
                'nama' => 'Dr. Drs. Teguh Narutomo, M.M.',
                'jabatan' => 'Inspektur Wilayah I',
                'unit_kerja' => 'Inspektorat Wilayah I',
                'no_hp' => '081199223003',
                'email' => 'teguh.narutomo@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19780512 199711 1 001',
                'nama' => 'Dedi Winarwan, S.STP, M.Si',
                'jabatan' => 'Inspektur Wilayah II',
                'unit_kerja' => 'Inspektorat Wilayah II',
                'no_hp' => '081233445004',
                'email' => 'dedi.winarwan@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19730609 199311 1 002',
                'nama' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
                'jabatan' => 'Inspektur Wilayah III',
                'unit_kerja' => 'Inspektorat Wilayah III',
                'no_hp' => '081355667005',
                'email' => 'andi.yusuf@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19690905 199203 1 003',
                'nama' => 'Dr. Arsan Latif, M.Si',
                'jabatan' => 'Inspektur Wilayah IV',
                'unit_kerja' => 'Inspektorat Wilayah IV',
                'no_hp' => '081188334006',
                'email' => 'arsan.latif@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19850412 200812 1 001',
                'nama' => 'Budi Santoso, S.Sos',
                'jabatan' => 'Pengadministrasi BMN & Rumah Tangga',
                'unit_kerja' => 'Bagian Umum dan Keuangan',
                'no_hp' => '085211223344',
                'email' => 'staf.budi@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19920820 201503 2 003',
                'nama' => 'Siti Rahmawati, S.E.',
                'jabatan' => 'Auditor Ahli Pertama Irwil I',
                'unit_kerja' => 'Inspektorat Wilayah I',
                'no_hp' => '081299887766',
                'email' => 'siti.rahmawati@kemendagri.go.id',
                'status' => 'aktif',
            ],
            [
                'nip' => '19960114 201908 1 002',
                'nama' => 'Rizky Pratama, S.Tr.IP',
                'jabatan' => 'PPUPD Ahli Pertama Irwil II',
                'unit_kerja' => 'Inspektorat Wilayah II',
                'no_hp' => '081344556677',
                'email' => 'rizky.pratama@kemendagri.go.id',
                'status' => 'aktif',
            ],
        ];

        foreach ($pegawais as $pegawai) {
            Pegawai::create($pegawai);
        }

        // =========================================================================
        // 2. AKUN PENGGUNA (4 ROLE ITJEN KEMENDAGRI)
        // =========================================================================
        $users = [
            [
                'name' => 'Admin BMN Itjen',
                'email' => 'admin.bmn@kemendagri.go.id',
                'role' => 'admin',
                'unit_kerja' => 'Subbag BMN & Rumah Tangga',
                'password' => Hash::make('password123'),
            ],
            [
                'name' => 'Operator TU Irwil I',
                'email' => 'operator.irwil1@kemendagri.go.id',
                'role' => 'operator',
                'unit_kerja' => 'Inspektorat Wilayah I',
                'password' => Hash::make('password123'),
            ],
            [
                'name' => 'Budi Santoso, S.Sos',
                'email' => 'staf.budi@kemendagri.go.id',
                'role' => 'staf',
                'unit_kerja' => 'Bagian Umum dan Keuangan',
                'password' => Hash::make('password123'),
            ],
            [
                'name' => 'Inspektur Jenderal Kemendagri',
                'email' => 'irjen@kemendagri.go.id',
                'role' => 'pimpinan',
                'unit_kerja' => 'Pimpinan Itjen',
                'password' => Hash::make('password123'),
            ],
        ];

        foreach ($users as $user) {
            User::create($user);
        }

        // =========================================================================
        // 3. KATEGORI ITEM BMN (STANDAR SAKTI KEMENKEU)
        // =========================================================================
        $kategoriTik = KategoriItem::create([
            'kategoriItemCode' => 'KAT-TIK',
            'kategoriItemName' => 'Peralatan Komputer & TI Pengawasan',
            'umurEkonomisTahun' => 4,
            'tarifPenyusutanPersen' => 25.00,
        ]);

        $kategoriKnd = KategoriItem::create([
            'kategoriItemCode' => 'KAT-KND',
            'kategoriItemName' => 'Kendaraan Operasional Pengawasan',
            'umurEkonomisTahun' => 8,
            'tarifPenyusutanPersen' => 12.50,
        ]);

        $kategoriMbl = KategoriItem::create([
            'kategoriItemCode' => 'KAT-MBL',
            'kategoriItemName' => 'Mebel & Alat Kantor',
            'umurEkonomisTahun' => 5,
            'tarifPenyusutanPersen' => 20.00,
        ]);

        $kategoriBgn = KategoriItem::create([
            'kategoriItemCode' => 'KAT-BGN',
            'kategoriItemName' => 'Gedung & Bangunan Kantor Itjen',
            'umurEkonomisTahun' => 20,
            'tarifPenyusutanPersen' => 5.00,
        ]);

        $kategoriStu = KategoriItem::create([
            'kategoriItemCode' => 'KAT-STU',
            'kategoriItemName' => 'Alat Studio, Komunikasi & Audio Visual',
            'umurEkonomisTahun' => 5,
            'tarifPenyusutanPersen' => 20.00,
        ]);

        $kategoriJrn = KategoriItem::create([
            'kategoriItemCode' => 'KAT-JRN',
            'kategoriItemName' => 'Alat Pemancar, Jaringan & Server Data Center',
            'umurEkonomisTahun' => 10,
            'tarifPenyusutanPersen' => 10.00,
        ]);

        // =========================================================================
        // 4. MASTER BARANG BMN (ITEMS)
        // =========================================================================

        // Kendaraan 1 - Innova Zenix (Sedang Dipinjam - Sisa 1 Hari)
        $mobilZenix = Item::create([
            'kategori_item_id' => $kategoriKnd->id,
            'itemCode' => '3.02.01.01.002.1',
            'nup' => '0001',
            'kode_bmn' => '3.02.01.01.002',
            'itemName' => 'Toyota Innova Zenix 2.0 V CVT (Mobil Wasrik)',
            'jenis_kendaraan' => 'Kendaraan Dinas Operasional MPV',
            'merk_tipe' => 'Toyota Innova Zenix 2.0 V Gasoline CVT',
            'nomor_seri' => 'MHFAG4880P2001140',
            'nomor_polisi' => 'B 2418 PQJ',
            'no_rangka' => 'MHFAG4880P2001140',
            'no_mesin' => 'M20A-FKS1092841',
            'warna' => 'Hitam Metalik',
            'kelengkapan_standar' => ['STNK Asli', 'Kunci Kontak Utama & Cadangan', 'Ban Serep', 'Dongkrak & Kunci Roda', 'Segitiga Pengaman', 'Kotak P3K'],
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 475000000.00,
            'nilai_buku' => 356250000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Dinas Gedung B',
            'unit_kerja' => 'Inspektorat Wilayah I',
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
        ]);

        // Kendaraan 2 - Honda CR-V (Sedang Dipinjam - Sisa 3 Hari)
        $mobilCrv = Item::create([
            'kategori_item_id' => $kategoriKnd->id,
            'itemCode' => '3.02.01.01.002.17',
            'nup' => '0017',
            'kode_bmn' => '3.02.01.01.002',
            'itemName' => 'Honda CR-V 2.0 Prestige (Mobil Pengawasan)',
            'jenis_kendaraan' => 'Kendaraan Dinas Operasional SUV',
            'merk_tipe' => 'Honda CR-V 2.0 Prestige A/T',
            'nomor_seri' => 'MHFRW1880KJ001602',
            'nomor_polisi' => 'B 1072 PQI',
            'no_rangka' => 'MHFRW1880KJ001602',
            'no_mesin' => 'L15BJ1132034',
            'warna' => 'Hitam Metalik',
            'kelengkapan_standar' => ['STNK Asli', 'Kunci Kontak', 'Ban Serep', 'Tool Kit Set', 'Buku Servis Berkala'],
            'tahunPerolehan' => 2021,
            'nilaiPerolehan' => 535000000.00,
            'nilai_buku' => 334375000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Dinas Gedung Itjen',
            'unit_kerja' => 'Inspektorat Wilayah IV',
            'penanggung_jawab' => 'Dr. Arsan Latif, M.Si',
        ]);

        // Kendaraan 3 - Toyota Fortuner (Tersedia / Digunakan Pimpinan)
        $mobilFortuner = Item::create([
            'kategori_item_id' => $kategoriKnd->id,
            'itemCode' => '3.02.01.01.001.5',
            'nup' => '0005',
            'kode_bmn' => '3.02.01.01.001',
            'itemName' => 'Toyota Fortuner 2.8 VRZ GR Sport (Mobil Dinas Pimpinan)',
            'jenis_kendaraan' => 'Kendaraan Dinas Jabatan Pimpinan',
            'merk_tipe' => 'Toyota Fortuner 2.8 VRZ GR Sport 4x2 A/T',
            'nomor_seri' => 'MHFXG5880NJ009182',
            'nomor_polisi' => 'B 1974 PIK',
            'no_rangka' => 'MHFXG5880NJ009182',
            'no_mesin' => '1GD-FTV8819231',
            'warna' => 'Putih Mutiara',
            'kelengkapan_standar' => ['STNK Asli', 'Smart Key 2 Unit', 'Buku Manual', 'Ban Cadangan', 'P3K'],
            'tahunPerolehan' => 2022,
            'nilaiPerolehan' => 615000000.00,
            'nilai_buku' => 461250000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Pool Kendaraan Utama Gedung Itjen',
            'unit_kerja' => 'Sekretariat Inspektorat Jenderal',
            'penanggung_jawab' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
        ]);

        // Kendaraan 4 - Yamaha NMAX (Idle / Siap Peminjaman Tugas)
        $motorNmax = Item::create([
            'kategori_item_id' => $kategoriKnd->id,
            'itemCode' => '3.02.01.02.001.22',
            'nup' => '0022',
            'kode_bmn' => '3.02.01.02.001',
            'itemName' => 'Yamaha NMAX 155 Connected ABS (Motor Kurir Pengawasan)',
            'jenis_kendaraan' => 'Sepeda Motor Dinas Operasional',
            'merk_tipe' => 'Yamaha NMAX 155 Connected / ABS',
            'nomor_seri' => 'MH3SG5210PK004128',
            'nomor_polisi' => 'B 3240 PJQ',
            'no_rangka' => 'MH3SG5210PK004128',
            'no_mesin' => 'G3J4E0918231',
            'warna' => 'Hitam Doff',
            'kelengkapan_standar' => ['STNK Asli', 'Kunci Remote Keyless', 'Helm Dinas SNI', 'Jas Hujan Kemendagri'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 35000000.00,
            'nilai_buku' => 26250000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'idle',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Parkiran Motor Subbag Rumah Tangga',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // Laptop 1 - Lenovo ThinkPad T14s (Menunggu Persetujuan Kembali)
        $laptopThinkpad = Item::create([
            'kategori_item_id' => $kategoriTik->id,
            'itemCode' => '3.10.01.02.002.45',
            'nup' => '0045',
            'kode_bmn' => '3.10.01.02.002',
            'itemName' => 'Laptop Lenovo ThinkPad T14s Gen 3 Core i7',
            'merk_tipe' => 'ThinkPad T14s Gen 3 Intel Core i7-1260P 16GB/512GB',
            'nomor_seri' => 'PF-39A88B',
            'kelengkapan_standar' => ['Unit Laptop', 'Adaptor Charger 65W USB-C', 'Tas Ransel ThinkPad', 'Wireless Mouse'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 24500000.00,
            'nilai_buku' => 18375000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'dipinjam',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.02.03 - Ruang Tim Wasrik',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
        ]);

        // Laptop 2 - HP ENVY X360 (Digunakan Pejabat - Sudah BAST Penyerahan)
        $laptopEnvy = Item::create([
            'kategori_item_id' => $kategoriTik->id,
            'itemCode' => '3.10.01.02.002.46',
            'nup' => '0046',
            'kode_bmn' => '3.10.01.02.002',
            'itemName' => 'Laptop HP ENVY X360 13 Touch 2-in-1',
            'merk_tipe' => 'HP ENVY X360 13 AY1054AU Ryzen 7 5800U',
            'nomor_seri' => '5CD14209X8',
            'kelengkapan_standar' => ['Unit Laptop Touchscreen', 'Stylus Pen HP', 'Charger Type-C 65W', 'Sleeve Bag'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 18500000.00,
            'nilai_buku' => 13875000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.03.01 - Ruang Auditor Irwil III',
            'unit_kerja' => 'Inspektorat Wilayah III',
            'penanggung_jawab' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
        ]);

        // Laptop 3 - Apple MacBook Pro 14 (Digunakan Auditor Digital Forensik)
        $laptopMacbook = Item::create([
            'kategori_item_id' => $kategoriTik->id,
            'itemCode' => '3.10.01.02.001.12',
            'nup' => '0012',
            'kode_bmn' => '3.10.01.02.001',
            'itemName' => 'Apple MacBook Pro 14 M2 Pro 16GB/512GB',
            'merk_tipe' => 'MacBook Pro 14 Inch Apple M2 Pro Space Gray',
            'nomor_seri' => 'C02H18X9Q05D',
            'kelengkapan_standar' => ['MacBook Pro 14', 'Power Adapter 67W', 'Kabel USB-C ke MagSafe 3', 'Leather Sleeve'],
            'tahunPerolehan' => 2023,
            'nilaiPerolehan' => 32000000.00,
            'nilai_buku' => 24000000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'L01.02.01 - Ruang Pemeriksa Irwil I',
            'unit_kerja' => 'Inspektorat Wilayah I',
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
        ]);

        // Mebel 1 - Meja Rapat Oval Jati (Digunakan Ruang Rapat Pimpinan)
        $mejaRapat = Item::create([
            'kategori_item_id' => $kategoriMbl->id,
            'itemCode' => '3.05.01.04.001.3',
            'nup' => '0003',
            'kode_bmn' => '3.05.01.04.001',
            'itemName' => 'Meja Rapat Oval Kayu Jati 12 Kursi Pimpinan',
            'merk_tipe' => 'Custom Solid Teakwood Oval 420x150 cm',
            'nomor_seri' => 'MJ-JTI-2020-03',
            'tahunPerolehan' => 2020,
            'nilaiPerolehan' => 45000000.00,
            'nilai_buku' => 9000000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Ruang Rapat Pimpinan Lt. 2',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // Studio / AV 1 - Smart TV Sony Bravia 75 Inch
        $tvSony = Item::create([
            'kategori_item_id' => $kategoriStu->id,
            'itemCode' => '3.05.02.01.005.8',
            'nup' => '0008',
            'kode_bmn' => '3.05.02.01.005',
            'itemName' => 'Smart TV Sony Bravia 75 Inch 4K UHD XR-75X90K',
            'merk_tipe' => 'Sony Bravia XR-75X90K Cognitive Processor XR',
            'nomor_seri' => 'SN-SNY-758921',
            'kelengkapan_standar' => ['Unit Smart TV 75"', 'Remote Control Pintar', 'Wall Bracket Heavy Duty', 'Kabel HDMI 2.1 5m'],
            'tahunPerolehan' => 2022,
            'nilaiPerolehan' => 28000000.00,
            'nilai_buku' => 16800000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Command Center & Ruang Rapat Khusus',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // Elektronik / AC - AC Daikin Cassette 3 PK (Kondisi Rusak / Perlu Servis)
        $acDaikin = Item::create([
            'kategori_item_id' => $kategoriMbl->id,
            'itemCode' => '3.05.02.06.002.15',
            'nup' => '0015',
            'kode_bmn' => '3.05.02.06.002',
            'itemName' => 'AC Daikin Cassette Inverter 3 PK SkyAir',
            'merk_tipe' => 'Daikin FCF71CVM 3 PK R32 Inverter',
            'nomor_seri' => 'DKN-CS-88912',
            'tahunPerolehan' => 2021,
            'nilaiPerolehan' => 16500000.00,
            'nilai_buku' => 6600000.00,
            'kondisi' => 'rusak_ringan',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Ruang Kerja Auditor Irwil II Lt. 2',
            'unit_kerja' => 'Inspektorat Wilayah II',
            'penanggung_jawab' => 'Dedi Winarwan, S.STP, M.Si',
        ]);

        // Jaringan 1 - Server Dell PowerEdge R750 (Data Center Itjen)
        $serverDell = Item::create([
            'kategori_item_id' => $kategoriJrn->id,
            'itemCode' => '3.10.02.03.001.2',
            'nup' => '0002',
            'kode_bmn' => '3.10.02.03.001',
            'itemName' => 'Server Dell PowerEdge R750 Rackmount 2U',
            'merk_tipe' => 'Dell PowerEdge R750 Dual Xeon Silver 4314 / 64GB / 4x1.92TB SSD',
            'nomor_seri' => 'SRV-DEL-750-X992',
            'kelengkapan_standar' => ['Chassis 2U', 'Rail Kit Rack', 'Dual Power Supply Redundant 800W', 'Dokumentasi Lisensi Enterprise'],
            'tahunPerolehan' => 2022,
            'nilaiPerolehan' => 145000000.00,
            'nilai_buku' => 101500000.00,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'sifat_aset' => 'bergerak',
            'lokasi_ruangan' => 'Data Center Gedung Utama Lt. 1',
            'unit_kerja' => 'Bagian Umum dan Keuangan',
            'penanggung_jawab' => 'Budi Santoso, S.Sos',
        ]);

        // =========================================================================
        // 5. TRANSAKSI PEMINJAMAN WASRIK & KENDARAAN (KASUS LENGKAP & HITUNGAN SISA HARI)
        // =========================================================================

        // Kasus 1: SISA 1 HARI (TOMBOL / BADGE WARNA MERAH)
        // Tanggal berangkat: 2026-10-04, Tanggal kembali: 2026-10-08 (Besok! Sisa 1 hari dari 2026-10-07)
        PeminjamanWasrik::create([
            'item_id' => $mobilZenix->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Kendaraan Dinas Operasional MPV',
            'nomor_polisi' => 'B 2418 PQJ',
            'warna' => 'Hitam Metalik',
            'no_rangka' => 'MHFAG4880P2001140',
            'no_mesin' => 'M20A-FKS1092841',
            'tahun_pembuatan' => '2024',
            'kelengkapan' => ['STNK Asli', 'Kunci Kontak Utama & Cadangan', 'Ban Serep', 'Dongkrak & Kunci Roda'],
            'nama_peminjam' => 'Siti Rahmawati, S.E.',
            'nip_peminjam' => '19920820 201503 2 003',
            'jabatan_tim' => 'Ketua Tim Wasrik Irwil I',
            'no_surat_tugas' => 'ST-700.1.2/104/Itjen/2026',
            'tujuan_wilayah' => 'Wasrik Khusus Pengawasan Penyelenggaraan Pemda Kab. Serang, Banten',
            'tanggal_berangkat' => '2026-10-04',
            'tanggal_kembali' => '2026-10-08', // SISA 1 HARI!
            'status' => 'dipinjam',
            'keterangan' => 'Peminjaman kendaraan dinas untuk mobilisasi tim audit investigatif lapangan.',
            'pihak_pertama_nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => '19900217 201206 1 002',
            'pihak_pertama_jabatan' => 'Kepala Bagian Umum dan Keuangan',
            'mengetahui_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => '19661122 199303 1 001',
            'mengetahui_jabatan' => 'Sekretaris Inspektorat Jenderal',
            'catatan_approval' => 'Disetujui untuk penugasan tim audit Irwil I sesuai Surat Perintah Tugas.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // Kasus 2: SISA 3 HARI (BADGE WARNA KUNING)
        // Tanggal berangkat: 2026-10-05, Tanggal kembali: 2026-10-10 (Sisa 3 hari)
        PeminjamanWasrik::create([
            'item_id' => $mobilCrv->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Kendaraan Dinas Operasional SUV',
            'nomor_polisi' => 'B 1072 PQI',
            'warna' => 'Hitam Metalik',
            'no_rangka' => 'MHFRW1880KJ001602',
            'no_mesin' => 'L15BJ1132034',
            'tahun_pembuatan' => '2021',
            'kelengkapan' => ['STNK Asli', 'Kunci Kontak', 'Ban Serep', 'Buku Servis Berkala'],
            'nama_peminjam' => 'Dr. Arsan Latif, M.Si',
            'nip_peminjam' => '19690905 199203 1 003',
            'jabatan_tim' => 'Pengendali Mutu / Inspektur Wilayah IV',
            'no_surat_tugas' => 'ST-700.1.2/112/Itjen/2026',
            'tujuan_wilayah' => 'Supervisi Tindak Lanjut Hasil Pemeriksaan BPK Perwakilan Jawa Barat, Bandung',
            'tanggal_berangkat' => '2026-10-05',
            'tanggal_kembali' => '2026-10-10', // SISA 3 HARI!
            'status' => 'dipinjam',
            'keterangan' => 'Peminjaman kendaraan dinas pimpinan untuk monitoring kepatuhan tindak lanjut LHP BPK.',
            'pihak_pertama_nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => '19900217 201206 1 002',
            'pihak_pertama_jabatan' => 'Kepala Bagian Umum dan Keuangan',
            'mengetahui_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => '19661122 199303 1 001',
            'mengetahui_jabatan' => 'Sekretaris Inspektorat Jenderal',
            'catatan_approval' => 'Disetujui dengan pengemudi dinas Bagian Umum.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // Kasus 3: MENUNGGU PERSETUJUAN PENGEMBALIAN (SUDAH UPLOAD FOTO FISIK & CATATAN KEMBALI)
        // Tanggal kembali: 2026-10-07 (Hari ini)
        PeminjamanWasrik::create([
            'item_id' => $laptopThinkpad->id,
            'tipe_peminjaman' => 'laptop',
            'jenis_kendaraan' => null,
            'nomor_polisi' => null,
            'warna' => null,
            'no_rangka' => null,
            'no_mesin' => null,
            'tahun_pembuatan' => '2023',
            'kelengkapan' => ['Unit Laptop', 'Adaptor Charger 65W USB-C', 'Tas Ransel ThinkPad', 'Wireless Mouse'],
            'nama_peminjam' => 'Budi Santoso, S.Sos',
            'nip_peminjam' => '19850412 200812 1 001',
            'jabatan_tim' => 'Anggota Tim Entry Wasrik Terpadu',
            'no_surat_tugas' => 'ST-700.1.2/095/Itjen/2026',
            'tujuan_wilayah' => 'Pengolahan & Digitalisasi Hasil Reviu Kinerja Pemda Prov. Banten',
            'tanggal_berangkat' => '2026-09-28',
            'tanggal_kembali' => '2026-10-07',
            'status' => 'menunggu_kembali',
            'keterangan' => 'Peminjaman unit laptop penunjang input data audit SAKIP.',
            'pihak_pertama_nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => '19900217 201206 1 002',
            'pihak_pertama_jabatan' => 'Kepala Bagian Umum dan Keuangan',
            'mengetahui_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => '19661122 199303 1 001',
            'mengetahui_jabatan' => 'Sekretaris Inspektorat Jenderal',
            'catatan_approval' => 'Disetujui.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'foto_kembali' => null,
            'tanggal_pengajuan_kembali' => '2026-10-07 09:30:00',
            'catatan_kembali' => 'Pekerjaan entry selesai. Kondisi laptop fisik bersih dan berfungsi normal 100%, charger dan tas lengkap.',
            'kondisi_kembali' => 'baik',
        ]);

        // Kasus 4: PENGAJUAN PINJAM BARU (MENUNGGU PERSETUJUAN PIMPINAN)
        PeminjamanWasrik::create([
            'item_id' => $motorNmax->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Sepeda Motor Dinas Operasional',
            'nomor_polisi' => 'B 3240 PJQ',
            'warna' => 'Hitam Doff',
            'no_rangka' => 'MH3SG5210PK004128',
            'no_mesin' => 'G3J4E0918231',
            'tahun_pembuatan' => '2023',
            'kelengkapan' => ['STNK Asli', 'Kunci Remote Keyless', 'Helm Dinas SNI'],
            'nama_peminjam' => 'Rizky Pratama, S.Tr.IP',
            'nip_peminjam' => '19960114 201908 1 002',
            'jabatan_tim' => 'PPUPD Ahli Pertama Irwil II',
            'no_surat_tugas' => 'ST-700.1.2/120/Itjen/2026',
            'tujuan_wilayah' => 'Pengantaran Berkas Rahasia Pengawasan ke Kantor BPK RI Pusat, Jakarta',
            'tanggal_berangkat' => '2026-10-09',
            'tanggal_kembali' => '2026-10-12',
            'status' => 'diajukan',
            'keterangan' => 'Pengantaran fisik dokumen hasil gelar perkara pengawasan khusus.',
            'pihak_pertama_nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => '19900217 201206 1 002',
            'pihak_pertama_jabatan' => 'Kepala Bagian Umum dan Keuangan',
            'mengetahui_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => '19661122 199303 1 001',
            'mengetahui_jabatan' => 'Sekretaris Inspektorat Jenderal',
        ]);

        // Kasus 5: SUDAH SELESAI / PENGEMBALIAN TELAH DISETUJUI
        PeminjamanWasrik::create([
            'item_id' => $mobilFortuner->id,
            'tipe_peminjaman' => 'kendaraan',
            'jenis_kendaraan' => 'Kendaraan Dinas Jabatan Pimpinan',
            'nomor_polisi' => 'B 1974 PIK',
            'warna' => 'Putih Mutiara',
            'no_rangka' => 'MHFXG5880NJ009182',
            'no_mesin' => '1GD-FTV8819231',
            'tahun_pembuatan' => '2022',
            'kelengkapan' => ['STNK Asli', 'Smart Key 2 Unit', 'Buku Manual', 'Ban Cadangan', 'P3K'],
            'nama_peminjam' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'nip_peminjam' => '19661122 199303 1 001',
            'jabatan_tim' => 'Sekretaris Inspektorat Jenderal',
            'no_surat_tugas' => 'ST-700.1.2/078/Itjen/2026',
            'tujuan_wilayah' => 'Rakor Nasional Pengawasan Intern Pemerintah (APIP), Yogyakarta',
            'tanggal_berangkat' => '2026-09-10',
            'tanggal_kembali' => '2026-09-15',
            'status' => 'kembali',
            'keterangan' => 'Perjalanan dinas darat pengawalan kegiatan Rakor Nasional APIP.',
            'pihak_pertama_nama' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => '19900217 201206 1 002',
            'pihak_pertama_jabatan' => 'Kepala Bagian Umum dan Keuangan',
            'mengetahui_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => '19661122 199303 1 001',
            'mengetahui_jabatan' => 'Sekretaris Inspektorat Jenderal',
            'catatan_approval' => 'Disetujui.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'tanggal_pengajuan_kembali' => '2026-09-15 16:00:00',
            'catatan_kembali' => 'Kendaraan telah tiba kembali di Pool Jakarta. Kondisi prima dan bersih, tangki bensin terisi penuh.',
            'kondisi_kembali' => 'baik',
            'catatan_approval_kembali' => 'Telah diperiksa oleh staf rumah tangga dan diverifikasi kelengkapannya.',
            'approved_kembali_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // =========================================================================
        // 6. TRANSAKSI MUTASI LOKASI & BAST (PENYERAHAN & MUTASI ANTAR RUANGAN)
        // =========================================================================

        // BAST 1: Penyerahan Laptop HP ENVY ke Inspektur Wilayah III (Disetujui)
        MutasiLokasi::create([
            'item_id' => $laptopEnvy->id,
            'lokasi_asal' => 'L01.01.01 - Gudang Subbag BMN & Rumah Tangga',
            'lokasi_tujuan' => 'L01.03.01 - Ruang Auditor Irwil III',
            'tanggal_mutasi' => '2026-01-15',
            'penanggung_jawab' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: 1 Unit Laptop Touchscreen; Stylus Pen HP; Charger Type-C 65W; Sleeve Bag] Penyerahan fasilitas kerja dinas Laptop HP ENVY X360 untuk menunjang tugas dinas Inspektur Wilayah III.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui untuk pemenuhan sarana pengawasan Irwil III.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // BAST 2: Penyerahan MacBook Pro ke Auditor Irwil I (Disetujui)
        MutasiLokasi::create([
            'item_id' => $laptopMacbook->id,
            'lokasi_asal' => 'L01.01.01 - Gudang Subbag BMN & Rumah Tangga',
            'lokasi_tujuan' => 'L01.02.01 - Ruang Pemeriksa Irwil I',
            'tanggal_mutasi' => '2026-02-01',
            'penanggung_jawab' => 'Siti Rahmawati, S.E.',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: MacBook Pro 14; Power Adapter 67W; Kabel USB-C MagSafe 3; Leather Sleeve] Penyerahan sarana kerja laptop spesifikasi tinggi untuk forensik audit digital.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui sesuai Nota Dinas Kebutuhan Audit Forensik Irwil I.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // BAST 3: Mutasi Antar Ruangan - Meja Rapat Pimpinan (Disetujui)
        MutasiLokasi::create([
            'item_id' => $mejaRapat->id,
            'lokasi_asal' => 'L01.01.01 - Gudang Subbag BMN & Rumah Tangga',
            'lokasi_tujuan' => 'Ruang Rapat Pimpinan Lt. 2',
            'tanggal_mutasi' => '2026-03-01',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'keterangan' => 'Penataan ulang ruang rapat lantai 2 untuk persiapan evaluasi Akuntabilitas Kinerja Pemda se-Indonesia.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui dan instalasi meja rapat telah selesai dilakukan.',
            'approved_by' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
        ]);

        // BAST 4: Mutasi Antar Ruangan - Smart TV Sony Bravia (Pending Approval)
        MutasiLokasi::create([
            'item_id' => $tvSony->id,
            'lokasi_asal' => 'L01.03.02 - Ruang Aula Barat',
            'lokasi_tujuan' => 'Command Center & Ruang Rapat Khusus',
            'tanggal_mutasi' => '2026-10-06',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'keterangan' => 'Pemindahan Smart TV untuk pemasangan monitor display utama di ruang Command Center Pengawasan Terpadu.',
            'status_approval' => 'pending',
            'catatan_approval' => null,
            'approved_by' => null,
        ]);

        // BAST 5: Pengembalian Aset Fasilitas ke Gudang Subbag BMN (Disetujui)
        MutasiLokasi::create([
            'item_id' => $laptopThinkpad->id,
            'lokasi_asal' => 'L01.03.01 - Ruang Auditor Irwil III',
            'lokasi_tujuan' => 'L01.01.01 - Gudang Subbag BMN & Rumah Tangga',
            'tanggal_mutasi' => '2026-03-10',
            'penanggung_jawab' => 'Andi Agung Febrianto, S.STP, M.Kessos',
            'keterangan' => '[PENGEMBALIAN][KELENGKAPAN: Unit Laptop; Adaptor Charger 65W; Tas Ransel; Mouse] Pengembalian unit laptop fasilitas kerja ke Gudang BMN untuk rotasi pemeliharaan berkala.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui. Unit laptop telah disimpan kembali dalam kondisi fisik baik di Gudang BMN.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // BAST 6: BAST Penyerahan Kendaraan Dinas Honda CR-V ke Irwil IV (Disetujui)
        MutasiLokasi::create([
            'item_id' => $mobilCrv->id,
            'lokasi_asal' => 'Pool Kendaraan Dinas Utama Gedung Itjen',
            'lokasi_tujuan' => 'Inspektorat Wilayah IV',
            'tanggal_mutasi' => '2026-02-15',
            'penanggung_jawab' => 'Dr. Arsan Latif, M.Si',
            'keterangan' => '[PENYERAHAN][KELENGKAPAN: 1. STNK Asli; 2. Kunci Kontak Utama; 3. Ban Serep; 4. Tool Kit Set] Penyerahan fasilitas mobil dinas operasional Honda CR-V untuk penunjang pengawasan Inspektur Wilayah IV.',
            'status_approval' => 'disetujui',
            'catatan_approval' => 'Disetujui oleh Kepala Bagian Umum dan Keuangan.',
            'approved_by' => 'Andi Agung Febrianto, S.STP, M.Kessos',
        ]);

        // =========================================================================
        // 7. TRANSAKSI PENGAJUAN SERVIS & PEMELIHARAAN BMN
        // =========================================================================

        // Servis 1: Disetujui Pimpinan
        PengajuanServis::create([
            'item_id' => $laptopEnvy->id,
            'nama_barang_custom' => null,
            'nama_pemohon' => 'Dr. Drs. Andi Muhammad Yusuf, M.Si',
            'nip_pemohon' => '19730609 199311 1 002',
            'unit_kerja' => 'Inspektorat Wilayah III',
            'lokasi_barang' => 'Ruang Inspektur III Lt. 3',
            'kategori_servis' => 'ganti_sparepart',
            'nomor_nota_dinas' => 'ND-700.1.2/015/Insp.III/2026',
            'deskripsi_kerusakan' => 'Baterai laptop bocor / cepat drop dan kipas pendingin mengeluarkan suara mendengung saat menjalankan kompilasi data LHP.',
            'tanggal_pengajuan' => '2026-09-20',
            'estimasi_biaya' => 1250000.00,
            'status' => 'disetujui_pimpinan',
            'catatan_operator' => 'Telah dicek oleh tim IT Subbag BMN. Rekomendasi ganti baterai internal original dan pembersihan fan pendingin.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => '2026-09-21 10:15:00',
            'catatan_pimpinan' => 'Disetujui untuk perbaikan segera dengan anggaran pemeliharaan rutin.',
            'approved_by_pimpinan' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'tanggal_approval_pimpinan' => '2026-09-22 14:00:00',
        ]);

        // Servis 2: Selesai (Kendaraan Dinas CR-V)
        PengajuanServis::create([
            'item_id' => $mobilCrv->id,
            'nama_barang_custom' => null,
            'nama_pemohon' => 'Dr. Arsan Latif, M.Si',
            'nip_pemohon' => '19690905 199203 1 003',
            'unit_kerja' => 'Inspektorat Wilayah IV',
            'lokasi_barang' => 'Pool Kendaraan Dinas Gedung Itjen',
            'kategori_servis' => 'tuneup_mesin',
            'nomor_nota_dinas' => 'ND-700.1.2/032/Insp.IV/2026',
            'deskripsi_kerusakan' => 'Servis berkala 50.000 KM, tune up sistem bahan bakar, penggantian oli mesin full synthetic, ganti kampas rem depan, dan rotasi balancing ban.',
            'tanggal_pengajuan' => '2026-08-15',
            'estimasi_biaya' => 4500000.00,
            'status' => 'selesai',
            'catatan_operator' => 'Kendaraan telah dibawa ke bengkel resmi rekanan Honda. Pengerjaan selesai sesuai standar SOP.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => '2026-08-16 09:00:00',
            'catatan_pimpinan' => 'Disetujui.',
            'approved_by_pimpinan' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'tanggal_approval_pimpinan' => '2026-08-16 11:30:00',
        ]);

        // Servis 3: Diverifikasi Operator (AC Daikin Rusak)
        PengajuanServis::create([
            'item_id' => $acDaikin->id,
            'nama_barang_custom' => null,
            'nama_pemohon' => 'Dedi Winarwan, S.STP, M.Si',
            'nip_pemohon' => '19780512 199711 1 001',
            'unit_kerja' => 'Inspektorat Wilayah II',
            'lokasi_barang' => 'Ruang Kerja Auditor Irwil II Lt. 2',
            'kategori_servis' => 'perbaikan_ac',
            'nomor_nota_dinas' => 'ND-700.1.2/044/Insp.II/2026',
            'deskripsi_kerusakan' => 'Kompresor indoor/outdoor tidak berputar, hembusan udara hangat, lampu indikator timer kedip error code U4.',
            'tanggal_pengajuan' => '2026-10-02',
            'estimasi_biaya' => 2800000.00,
            'status' => 'diverifikasi_operator',
            'catatan_operator' => 'Pemeriksaan teknisi vendor menyimpulkan perlu penggantian PCB modul inverter outdoor dan pengisian freon R32.',
            'verified_by_operator' => 'Operator TU Irwil I',
            'tanggal_verifikasi_operator' => '2026-10-03 13:45:00',
        ]);

        // =========================================================================
        // 8. RIWAYAT PENYUSUTAN / DEPRESIASI ASET TAHUN 2026
        // =========================================================================
        $asetPenyusutan = [
            [
                'item_id' => $mobilZenix->id,
                'tahun' => 2026,
                'nilaiAwal' => 475000000.00,
                'bebanPenyusutan' => 59375000.00,
                'akumulasiPenyusutan' => 118750000.00,
                'nilaiBukuAkhir' => 356250000.00,
                'persenUmur' => 25.00,
                'status' => 'optimal',
            ],
            [
                'item_id' => $mobilCrv->id,
                'tahun' => 2026,
                'nilaiAwal' => 535000000.00,
                'bebanPenyusutan' => 66875000.00,
                'akumulasiPenyusutan' => 200625000.00,
                'nilaiBukuAkhir' => 334375000.00,
                'persenUmur' => 37.50,
                'status' => 'evaluasi',
            ],
            [
                'item_id' => $mobilFortuner->id,
                'tahun' => 2026,
                'nilaiAwal' => 615000000.00,
                'bebanPenyusutan' => 76875000.00,
                'akumulasiPenyusutan' => 153750000.00,
                'nilaiBukuAkhir' => 461250000.00,
                'persenUmur' => 25.00,
                'status' => 'optimal',
            ],
            [
                'item_id' => $laptopThinkpad->id,
                'tahun' => 2026,
                'nilaiAwal' => 24500000.00,
                'bebanPenyusutan' => 6125000.00,
                'akumulasiPenyusutan' => 6125000.00,
                'nilaiBukuAkhir' => 18375000.00,
                'persenUmur' => 25.00,
                'status' => 'optimal',
            ],
            [
                'item_id' => $laptopEnvy->id,
                'tahun' => 2026,
                'nilaiAwal' => 18500000.00,
                'bebanPenyusutan' => 4625000.00,
                'akumulasiPenyusutan' => 4625000.00,
                'nilaiBukuAkhir' => 13875000.00,
                'persenUmur' => 25.00,
                'status' => 'optimal',
            ],
            [
                'item_id' => $laptopMacbook->id,
                'tahun' => 2026,
                'nilaiAwal' => 32000000.00,
                'bebanPenyusutan' => 8000000.00,
                'akumulasiPenyusutan' => 8000000.00,
                'nilaiBukuAkhir' => 24000000.00,
                'persenUmur' => 25.00,
                'status' => 'optimal',
            ],
            [
                'item_id' => $serverDell->id,
                'tahun' => 2026,
                'nilaiAwal' => 145000000.00,
                'bebanPenyusutan' => 14500000.00,
                'akumulasiPenyusutan' => 43500000.00,
                'nilaiBukuAkhir' => 101500000.00,
                'persenUmur' => 30.00,
                'status' => 'optimal',
            ],
        ];

        foreach ($asetPenyusutan as $penyusutan) {
            Penyusutan::create($penyusutan);
        }
    }
}
