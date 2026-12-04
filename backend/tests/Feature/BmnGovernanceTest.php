<?php

namespace Tests\Feature;

use App\Models\Item;
use App\Models\KategoriItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BmnGovernanceTest extends TestCase
{
    use RefreshDatabase;

    private function getAuthHeader(string $role = 'admin'): array
    {
        $user = User::create([
            'name' => 'Tester '.$role,
            'email' => 'test.'.$role.'@kemendagri.go.id',
            'password' => Hash::make('password123'),
            'role' => $role,
            'unit_kerja' => 'Subbag BMN & Rumah Tangga',
        ]);

        $token = $user->createToken('test-token')->plainTextToken;

        return ['Authorization' => 'Bearer '.$token];
    }

    private function createKategori(): KategoriItem
    {
        return KategoriItem::create([
            'kategoriItemCode' => 'KAT-TIK',
            'kategoriItemName' => 'Peralatan Komputer & TI Pengawasan',
            'umurEkonomisTahun' => 4,
            'tarifPenyusutanPersen' => 25.00,
        ]);
    }

    public function test_penghapusan_workflow(): void
    {
        $headers = $this->getAuthHeader('admin');
        $kategori = $this->createKategori();
        $item = Item::create([
            'kategori_item_id' => $kategori->id,
            'itemCode' => 'TEST-HAPUS-001',
            'nup' => '9999',
            'kode_bmn' => '3.05.01.04.999',
            'itemName' => 'Printer Rusak Parah Terbakar',
            'tahunPerolehan' => 2018,
            'nilaiPerolehan' => 5000000,
            'nilai_buku' => 500000,
            'kondisi' => 'perhatian',
            'status_penggunaan' => 'digunakan',
            'lokasi_ruangan' => 'Gudang BMN',
        ]);

        // 1. Mengajukan Usulan
        $resStore = $this->withHeaders($headers)
            ->postJson('/api/penghapusan', [
                'item_id' => $item->id,
                'tanggal_usulan' => now()->toDateString(),
                'alasan_penghapusan' => 'rusak_berat',
                'keterangan' => 'Komponen terbakar, biaya perbaikan tak ekonomis.',
            ]);
        $resStore->assertStatus(201);
        $penghapusanId = $resStore->json('id');

        // 2. Operator Memverifikasi
        $resVerify = $this->withHeaders($headers)
            ->postJson("/api/penghapusan/{$penghapusanId}/verify", [
                'catatan_operator' => 'Pemeriksaan fisik sesuai usulan.',
            ]);
        $resVerify->assertStatus(200);

        // 3. Pimpinan Menerbitkan SK
        $resApprove = $this->withHeaders($headers)
            ->postJson("/api/penghapusan/{$penghapusanId}/approve", [
                'nomor_sk' => 'SK/TEST/HAPUS/2026',
                'tanggal_sk' => now()->toDateString(),
                'metode_penghapusan' => 'pemusnahan',
            ]);
        $resApprove->assertStatus(200);

        // 4. Eksekusi Fisik
        $resEksekusi = $this->withHeaders($headers)
            ->postJson("/api/penghapusan/{$penghapusanId}/eksekusi", [
                'tanggal_eksekusi' => now()->toDateString(),
            ]);
        $resEksekusi->assertStatus(200);

        // Verifikasi item diupdate ke dihapuskan
        $this->assertEquals('dihapuskan', $item->fresh()->status_penggunaan);
    }

    public function test_stock_opname_workflow(): void
    {
        $headers = $this->getAuthHeader('admin');
        $kategori = $this->createKategori();
        $item = Item::create([
            'kategori_item_id' => $kategori->id,
            'itemCode' => 'TEST-OPNAME-001',
            'nup' => '1001',
            'kode_bmn' => '3.05.01.04.101',
            'itemName' => 'Laptop ThinkPad Auditor',
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 20000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'lokasi_ruangan' => 'Ruang Irwil I',
        ]);

        // Buka sesi opname
        $resStore = $this->withHeaders($headers)
            ->postJson('/api/stock-opname', [
                'judul_kegiatan' => 'Uji Petik Fisik BMN 2026',
                'tahun_periode' => '2026',
                'lokasi_ruangan' => 'Semua Ruangan',
                'tanggal_mulai' => now()->toDateString(),
                'petugas_nama' => 'Budi Santoso',
            ]);
        $resStore->assertStatus(201);
        $opnameId = $resStore->json('id');

        // Scan item
        $resScan = $this->withHeaders($headers)
            ->postJson("/api/stock-opname/{$opnameId}/scan", [
                'kode' => 'TEST-OPNAME-001',
                'kondisi_fisik' => 'baik',
            ]);
        $resScan->assertStatus(200);

        // Selesai opname
        $resSelesai = $this->withHeaders($headers)
            ->postJson("/api/stock-opname/{$opnameId}/selesai", [
                'update_kondisi_master' => false,
            ]);
        $resSelesai->assertStatus(200);
        $this->assertEquals('selesai', $resSelesai->json('data.status'));
    }

    public function test_jadwal_pemeliharaan_and_alerts(): void
    {
        $headers = $this->getAuthHeader('admin');
        $kategori = $this->createKategori();
        $item = Item::create([
            'kategori_item_id' => $kategori->id,
            'itemCode' => 'TEST-VEH-001',
            'nomor_polisi' => 'B 1234 PQ',
            'jatuh_tempo_pajak_tahunan' => now()->addDays(10)->toDateString(),
            'itemName' => 'Toyota Kijang Innova',
            'tahunPerolehan' => 2022,
            'nilaiPerolehan' => 350000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'lokasi_ruangan' => 'Pool Kendaraan',
        ]);

        // 1. Buat Jadwal
        $resStore = $this->withHeaders($headers)
            ->postJson('/api/jadwal-pemeliharaan', [
                'item_id' => $item->id,
                'jenis_pemeliharaan' => 'Servis Rutin Berkala Mobil',
                'interval_bulan' => 3,
                'tanggal_berikutnya' => now()->addDays(5)->toDateString(),
            ]);
        $resStore->assertStatus(201);

        // 2. Cek Endpoint Alerts
        $resAlerts = $this->withHeaders($headers)->getJson('/api/jadwal-pemeliharaan/alerts');
        $resAlerts->assertStatus(200);
        $resAlerts->assertJsonStructure([
            'pajak_kendaraan',
            'total_pajak_kritis',
            'pemeliharaan_kritis',
            'total_pemeliharaan_kritis',
            'wasrik_overdue',
            'total_wasrik_overdue',
        ]);
        $this->assertEquals(1, $resAlerts->json('total_pajak_kritis'));
    }

    public function test_laporan_resmi_endpoints(): void
    {
        $headers = $this->getAuthHeader('admin');
        $kategori = $this->createKategori();
        Item::create([
            'kategori_item_id' => $kategori->id,
            'itemCode' => 'TEST-LAPORAN-001',
            'itemName' => 'Server Dell PowerEdge',
            'tahunPerolehan' => 2024,
            'nilaiPerolehan' => 100000000,
            'nilai_buku' => 75000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'lokasi_ruangan' => 'Data Center',
        ]);

        // LKB
        $resLkb = $this->withHeaders($headers)->getJson('/api/laporan/lkb');
        $resLkb->assertStatus(200);
        $resLkb->assertJsonStructure(['periode', 'instansi', 'grand_total', 'data']);

        // Buku Inventaris
        $resBi = $this->withHeaders($headers)->getJson('/api/laporan/buku-inventaris');
        $resBi->assertStatus(200);
        $resBi->assertJsonStructure(['instansi', 'tanggal_cetak', 'total_barang', 'items']);

        // Mutasi Periode
        $resMutasi = $this->withHeaders($headers)->getJson('/api/laporan/mutasi-periode?tahun=2026&semester=1');
        $resMutasi->assertStatus(200);
        $resMutasi->assertJsonStructure(['instansi', 'periode', 'summary']);
    }

    public function test_activity_logs_endpoint(): void
    {
        $headers = $this->getAuthHeader('admin');

        $resLogs = $this->withHeaders($headers)->getJson('/api/activity-logs');
        $resLogs->assertStatus(200);
        $this->assertIsArray($resLogs->json());
    }

    public function test_notifications_endpoint(): void
    {
        $headers = $this->getAuthHeader('admin');

        $response = $this->withHeaders($headers)->getJson('/api/notifications');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'total_unread',
            'notifications',
        ]);
    }

    public function test_public_verification_and_asset_check(): void
    {
        $kategori = $this->createKategori();
        $item = Item::create([
            'kategori_item_id' => $kategori->id,
            'itemCode' => 'BMN-PUB-001',
            'nup' => '7777',
            'kode_bmn' => '3.05.01.04.777',
            'itemName' => 'Drone Pemantau Wasrik',
            'tahunPerolehan' => 2025,
            'nilaiPerolehan' => 45000000,
            'kondisi' => 'baik',
            'status_penggunaan' => 'digunakan',
            'lokasi_ruangan' => 'Studio Media Itjen',
        ]);

        // 1. Cek aset via public API dengan kode_bmn
        $resPublicAset = $this->getJson('/api/public/cek-aset/3.05.01.04.777');
        $resPublicAset->assertStatus(200);
        $resPublicAset->assertJson([
            'is_registered' => true,
            'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
        ]);
        $this->assertEquals('Drone Pemantau Wasrik', $resPublicAset->json('item.itemName'));

        // 2. Cek aset yang tidak ada
        $resNotFound = $this->getJson('/api/public/cek-aset/KODE-TIDAK-ADA');
        $resNotFound->assertStatus(404);
        $resNotFound->assertJson(['is_registered' => false]);

        // 3. Validasi dokumen tanpa param nomor dokumen
        $resNoDoc = $this->getJson('/api/public/validasi-dokumen');
        $resNoDoc->assertStatus(400);

        // 4. Validasi dokumen yang tidak ada
        $resDocNotFound = $this->getJson('/api/public/validasi-dokumen?no=DOC-INVALID-123');
        $resDocNotFound->assertStatus(404);
        $resDocNotFound->assertJson(['is_valid' => false]);
    }
}
