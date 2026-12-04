<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\StockOpname;
use App\Models\StockOpnameDetail;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;

class StockOpnameController extends Controller
{
    public function index(Request $request)
    {
        $query = StockOpname::withCount('details')->orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('tahun_periode')) {
            $query->where('tahun_periode', $request->tahun_periode);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'judul_kegiatan' => 'required|string|max:255',
            'tahun_periode' => 'required|string|max:10',
            'lokasi_ruangan' => 'nullable|string|max:255',
            'tanggal_mulai' => 'required|date',
            'petugas_nama' => 'required|string|max:255',
            'petugas_nip' => 'nullable|string|max:50',
            'catatan' => 'nullable|string',
        ]);

        $kodeOpname = 'OPNAME-'.date('Ymd').'-'.strtoupper(substr(uniqid(), -4));

        $opname = StockOpname::create([
            'kode_opname' => $kodeOpname,
            'judul_kegiatan' => $validated['judul_kegiatan'],
            'tahun_periode' => $validated['tahun_periode'],
            'lokasi_ruangan' => $validated['lokasi_ruangan'] ?? 'Semua Ruangan',
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'petugas_nama' => $validated['petugas_nama'],
            'petugas_nip' => $validated['petugas_nip'] ?? null,
            'catatan' => $validated['catatan'] ?? null,
            'status' => 'berlangsung',
        ]);

        // Populasi target barang otomatis dari master barang aktif (tidak termasuk yang dihapuskan)
        $queryItems = Item::where('status_penggunaan', '!=', 'dihapuskan');
        if (! empty($validated['lokasi_ruangan']) && $validated['lokasi_ruangan'] !== 'Semua Ruangan') {
            $queryItems->where('lokasi_ruangan', $validated['lokasi_ruangan']);
        }

        $items = $queryItems->get();
        foreach ($items as $item) {
            StockOpnameDetail::create([
                'stock_opname_id' => $opname->id,
                'item_id' => $item->id,
                'kode_bmn' => $item->kode_bmn,
                'nup' => (string) $item->nup,
                'nama_barang' => $item->itemName,
                'lokasi_sistem' => $item->lokasi_ruangan,
                'kondisi_sistem' => $item->kondisi,
                'kondisi_fisik' => null,
                'status_verifikasi' => 'belum_diverifikasi',
            ]);
        }

        $opname->update([
            'total_target' => $items->count(),
            'total_selisih' => $items->count(), // Awalnya semua belum diverifikasi / selisih
        ]);

        ActivityLogger::log('CREATE', 'StockOpname', 'Memulai kegiatan Stock Opname / Sensus BMN: '.$opname->judul_kegiatan, [
            'opname_id' => $opname->id,
            'total_target' => $items->count(),
            'ruangan' => $opname->lokasi_ruangan,
        ]);

        $opname->load('details.item');

        return response()->json($opname, 201);
    }

    public function show($id)
    {
        $opname = StockOpname::with(['details.item.kategoriItem'])->findOrFail($id);

        return response()->json($opname);
    }

    /**
     * Verifikasi scan barcode / QR fisik
     */
    public function scan(Request $request, $id)
    {
        $opname = StockOpname::findOrFail($id);

        $validated = $request->validate([
            'kode' => 'required|string', // Kode BMN, itemCode, atau NUP
            'kondisi_fisik' => 'nullable|string|in:baik,evaluasi,perhatian,rusak_berat,hilang',
            'catatan_fisik' => 'nullable|string',
        ]);

        $searchCode = trim($validated['kode']);
        $kondisiFisik = $validated['kondisi_fisik'] ?? 'baik';

        // Cari di details yang sudah ada pada sesi ini
        $detail = StockOpnameDetail::where('stock_opname_id', $opname->id)
            ->where(function ($q) use ($searchCode) {
                $q->where('kode_bmn', $searchCode)
                    ->orWhere('nup', $searchCode)
                    ->orWhereHas('item', function ($iq) use ($searchCode) {
                        $iq->where('itemCode', $searchCode)
                            ->orWhere('kode_bmn', $searchCode)
                            ->orWhere('nomor_polisi', $searchCode)
                            ->orWhere('nomor_seri', $searchCode);
                    });
            })
            ->first();

        if ($detail) {
            // Barang ada di target ruangan
            $statusVerif = ($kondisiFisik === $detail->kondisi_sistem) ? 'sesuai' : 'selisih_kondisi';
            $detail->update([
                'kondisi_fisik' => $kondisiFisik,
                'status_verifikasi' => $statusVerif,
                'catatan_fisik' => $validated['catatan_fisik'] ?? 'Fisik ditemukan dan diverifikasi saat opname.',
                'scanned_at' => now(),
            ]);
            $isTemuanBaru = false;
        } else {
            // Barang tidak ada di target ruangan atau dari ruangan lain (Temuan Baru)
            $item = Item::where('kode_bmn', $searchCode)
                ->orWhere('itemCode', $searchCode)
                ->orWhere('nup', $searchCode)
                ->orWhere('nomor_polisi', $searchCode)
                ->first();

            $detail = StockOpnameDetail::create([
                'stock_opname_id' => $opname->id,
                'item_id' => $item?->id,
                'kode_bmn' => $item?->kode_bmn ?? $searchCode,
                'nup' => (string) ($item?->nup ?? '-'),
                'nama_barang' => $item?->itemName ?? ('Barang Tak Bertuan: '.$searchCode),
                'lokasi_sistem' => $item?->lokasi_ruangan ?? 'Luar Ruangan / Tidak Terdaftar',
                'kondisi_sistem' => $item?->kondisi ?? 'baik',
                'kondisi_fisik' => $kondisiFisik,
                'status_verifikasi' => 'temuan_baru',
                'catatan_fisik' => $validated['catatan_fisik'] ?? 'Barang fisik ditemukan di ruangan ini, namun tercatat di ruangan: '.($item?->lokasi_ruangan ?? 'Tidak Diketahui'),
                'scanned_at' => now(),
            ]);
            $isTemuanBaru = true;
        }

        // Recalculate summary stats
        $totalSesuai = StockOpnameDetail::where('stock_opname_id', $opname->id)->whereIn('status_verifikasi', ['sesuai', 'selisih_kondisi'])->count();
        $totalBelum = StockOpnameDetail::where('stock_opname_id', $opname->id)->where('status_verifikasi', 'belum_diverifikasi')->count();
        $totalTemuanBaru = StockOpnameDetail::where('stock_opname_id', $opname->id)->where('status_verifikasi', 'temuan_baru')->count();

        $opname->update([
            'total_sesuai' => $totalSesuai,
            'total_selisih' => $totalBelum,
            'total_temuan_baru' => $totalTemuanBaru,
        ]);

        $detail->load('item');

        return response()->json([
            'message' => $isTemuanBaru ? 'Peringatan: Barang terdeteksi sebagai Temuan Baru / Pindah Ruangan!' : 'Fisik barang berhasil diverifikasi.',
            'data' => $detail,
            'summary' => [
                'total_target' => $opname->total_target,
                'total_sesuai' => $totalSesuai,
                'total_selisih' => $totalBelum,
                'total_temuan_baru' => $totalTemuanBaru,
            ],
        ]);
    }

    public function updateDetail(Request $request, $id, $detailId)
    {
        $opname = StockOpname::findOrFail($id);
        $detail = StockOpnameDetail::where('stock_opname_id', $opname->id)->findOrFail($detailId);

        $validated = $request->validate([
            'kondisi_fisik' => 'required|string|in:baik,evaluasi,perhatian,rusak_berat,hilang',
            'status_verifikasi' => 'required|string|in:sesuai,tidak_ditemukan,temuan_baru,selisih_kondisi,belum_diverifikasi',
            'catatan_fisik' => 'nullable|string',
        ]);

        $detail->update($validated);

        // Recalculate summary stats
        $totalSesuai = StockOpnameDetail::where('stock_opname_id', $opname->id)->whereIn('status_verifikasi', ['sesuai', 'selisih_kondisi'])->count();
        $totalBelum = StockOpnameDetail::where('stock_opname_id', $opname->id)->where('status_verifikasi', 'belum_diverifikasi')->count();
        $totalTemuanBaru = StockOpnameDetail::where('stock_opname_id', $opname->id)->where('status_verifikasi', 'temuan_baru')->count();

        $opname->update([
            'total_sesuai' => $totalSesuai,
            'total_selisih' => $totalBelum,
            'total_temuan_baru' => $totalTemuanBaru,
        ]);

        return response()->json([
            'message' => 'Status verifikasi fisik barang berhasil diperbarui.',
            'data' => $detail,
        ]);
    }

    public function selesai(Request $request, $id)
    {
        $opname = StockOpname::with('details.item')->findOrFail($id);

        $updateMaster = $request->boolean('update_kondisi_master', true);

        if ($updateMaster) {
            foreach ($opname->details as $det) {
                if ($det->item && $det->kondisi_fisik) {
                    $kondisiBaru = $det->kondisi_fisik;
                    if ($kondisiBaru === 'rusak_berat') {
                        $kondisiBaru = 'perhatian';
                    }
                    if ($kondisiBaru !== 'hilang') {
                        $det->item->update([
                            'kondisi' => $kondisiBaru,
                        ]);
                    }
                }
            }
        }

        $opname->update([
            'status' => 'selesai',
            'tanggal_selesai' => now()->toDateString(),
            'catatan' => $request->catatan ?? $opname->catatan,
        ]);

        ActivityLogger::log('OPNAME', 'StockOpname', 'Menyelesaikan sesi Stock Opname BMN: '.$opname->judul_kegiatan, [
            'opname_id' => $opname->id,
            'total_sesuai' => $opname->total_sesuai,
            'total_selisih' => $opname->total_selisih,
            'total_temuan_baru' => $opname->total_temuan_baru,
        ]);

        return response()->json([
            'message' => 'Sesi Stock Opname telah diselesaikan. Berita Acara Hasil Sensus siap dicetak.',
            'data' => $opname,
        ]);
    }

    public function destroy($id)
    {
        $opname = StockOpname::findOrFail($id);
        $judul = $opname->judul_kegiatan;
        $opname->delete();

        ActivityLogger::log('DELETE', 'StockOpname', 'Menghapus sesi Stock Opname: '.$judul);

        return response()->json([
            'message' => 'Sesi Stock Opname berhasil dihapus.',
        ]);
    }
}
