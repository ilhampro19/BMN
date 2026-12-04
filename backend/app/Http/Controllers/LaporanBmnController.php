<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\KategoriItem;
use App\Models\MutasiLokasi;
use App\Models\Penghapusan;
use App\Models\Renovasi;
use Illuminate\Http\Request;

class LaporanBmnController extends Controller
{
    /**
     * 1. Laporan Kondisi Barang (LKB)
     * Rekapitulasi kondisi BMN (Baik, Evaluasi/Rusak Ringan, Perhatian/Rusak Berat) per kategori
     */
    public function lkb(Request $request)
    {
        $kategoris = KategoriItem::with(['items' => function ($q) {
            $q->where('status_penggunaan', '!=', 'dihapuskan');
        }])->get();

        $data = $kategoris->map(function ($kat) {
            $items = $kat->items;
            $baik = $items->where('kondisi', 'baik');
            $evaluasi = $items->where('kondisi', 'evaluasi');
            $perhatian = $items->where('kondisi', 'perhatian');

            return [
                'kategori_id' => $kat->id,
                'kode_kategori' => $kat->kategoriItemCode,
                'nama_kategori' => $kat->kategoriItemName,
                'total_unit' => $items->count(),
                'unit_baik' => $baik->count(),
                'unit_evaluasi' => $evaluasi->count(),
                'unit_perhatian' => $perhatian->count(),
                'total_nilai_perolehan' => (float) $items->sum('nilaiPerolehan'),
                'total_nilai_buku' => (float) $items->sum('nilai_buku'),
            ];
        });

        $grandTotal = [
            'total_unit' => $data->sum('total_unit'),
            'unit_baik' => $data->sum('unit_baik'),
            'unit_evaluasi' => $data->sum('unit_evaluasi'),
            'unit_perhatian' => $data->sum('unit_perhatian'),
            'total_nilai_perolehan' => (float) $data->sum('total_nilai_perolehan'),
            'total_nilai_buku' => (float) $data->sum('total_nilai_buku'),
        ];

        return response()->json([
            'periode' => date('Y'),
            'instansi' => 'Inspektorat Jenderal Kementerian Dalam Negeri',
            'grand_total' => $grandTotal,
            'data' => $data,
        ]);
    }

    /**
     * 2. Buku Inventaris (BI) & Daftar Barang Kuasa Pengguna (DBKP)
     */
    public function bukuInventaris(Request $request)
    {
        $query = Item::with('kategoriItem')
            ->where('status_penggunaan', '!=', 'dihapuskan')
            ->orderBy('kategori_item_id')
            ->orderBy('itemCode')
            ->orderBy('nup');

        if ($request->filled('kategori_id')) {
            $query->where('kategori_item_id', $request->kategori_id);
        }

        if ($request->filled('lokasi_ruangan')) {
            $query->where('lokasi_ruangan', $request->lokasi_ruangan);
        }

        if ($request->filled('kondisi')) {
            $query->where('kondisi', $request->kondisi);
        }

        $items = $query->get();

        return response()->json([
            'instansi' => 'Inspektorat Jenderal Kementerian Dalam Negeri',
            'kode_uapb' => '010.01.0000',
            'tanggal_cetak' => now()->translatedFormat('d F Y'),
            'total_barang' => $items->count(),
            'total_nilai_perolehan' => (float) $items->sum('nilaiPerolehan'),
            'total_nilai_buku' => (float) $items->sum('nilai_buku'),
            'items' => $items,
        ]);
    }

    /**
     * 3. Laporan Mutasi & Perubahan BMN Periode (Semesteran / Tahunan)
     */
    public function mutasiPeriode(Request $request)
    {
        $tahun = $request->input('tahun', date('Y'));
        $semester = $request->input('semester', '1'); // 1, 2, atau full

        if ($semester === '1') {
            $startDate = "$tahun-01-01";
            $endDate = "$tahun-06-30";
            $periodeNama = "Semester I Tahun $tahun";
        } elseif ($semester === '2') {
            $startDate = "$tahun-07-01";
            $endDate = "$tahun-12-31";
            $periodeNama = "Semester II Tahun $tahun";
        } else {
            $startDate = "$tahun-01-01";
            $endDate = "$tahun-12-31";
            $periodeNama = "Tahun Anggaran $tahun";
        }

        // 1. Pengadaan Baru
        $barangBaru = Item::whereBetween('created_at', [$startDate, $endDate])->count();
        $nilaiPengadaan = Item::whereBetween('created_at', [$startDate, $endDate])->sum('nilaiPerolehan');

        // 2. Mutasi Antar-Ruangan
        $mutasiLokasi = MutasiLokasi::where('status_approval', 'disetujui')
            ->whereBetween('tanggal_mutasi', [$startDate, $endDate])
            ->count();

        // 3. Pemeliharaan / Kapitalisasi Renovasi
        $renovasiCount = Renovasi::whereBetween('tanggal_renovasi', [$startDate, $endDate])->count();
        $nilaiRenovasi = Renovasi::whereBetween('tanggal_renovasi', [$startDate, $endDate])->sum('biaya_renovasi');

        // 4. Penghapusan Selesai
        $penghapusanSelesai = Penghapusan::where('status', 'selesai_dihapus')
            ->whereBetween('tanggal_eksekusi', [$startDate, $endDate])
            ->get();

        $totalHapusUnit = $penghapusanSelesai->count();
        $totalHapusNilaiBuku = $penghapusanSelesai->sum('nilai_buku_saat_hapus');

        // 5. Total Aktif Saat Ini
        $totalAktifUnit = Item::where('status_penggunaan', '!=', 'dihapuskan')->count();
        $totalAktifNilai = Item::where('status_penggunaan', '!=', 'dihapuskan')->sum('nilaiPerolehan');

        return response()->json([
            'instansi' => 'Inspektorat Jenderal Kementerian Dalam Negeri',
            'periode' => $periodeNama,
            'summary' => [
                'barang_baru_unit' => $barangBaru,
                'nilai_pengadaan' => (float) $nilaiPengadaan,
                'mutasi_lokasi_unit' => $mutasiLokasi,
                'renovasi_unit' => $renovasiCount,
                'nilai_renovasi' => (float) $nilaiRenovasi,
                'penghapusan_unit' => $totalHapusUnit,
                'nilai_buku_penghapusan' => (float) $totalHapusNilaiBuku,
                'total_aktif_unit' => $totalAktifUnit,
                'total_aktif_nilai' => (float) $totalAktifNilai,
            ],
            'penghapusan_list' => $penghapusanSelesai->load('item'),
        ]);
    }
}
