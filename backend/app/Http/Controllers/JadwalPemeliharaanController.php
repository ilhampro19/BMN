<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\JadwalPemeliharaan;
use App\Models\PeminjamanWasrik;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\Request;

class JadwalPemeliharaanController extends Controller
{
    public function index(Request $request)
    {
        $query = JadwalPemeliharaan::with('item.kategoriItem')->orderBy('tanggal_berikutnya', 'asc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('item_id')) {
            $query->where('item_id', $request->item_id);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'item_id' => 'required|exists:items,id',
            'jenis_pemeliharaan' => 'required|string|max:255',
            'interval_bulan' => 'required|integer|min:1|max:60',
            'tanggal_terakhir' => 'nullable|date',
            'tanggal_berikutnya' => 'required|date',
            'penanggung_jawab' => 'nullable|string|max:255',
            'rekanan_bengkel' => 'nullable|string|max:255',
            'biaya_estimasi' => 'nullable|numeric|min:0',
            'keterangan' => 'nullable|string',
        ]);

        $jadwal = JadwalPemeliharaan::create([
            'item_id' => $validated['item_id'],
            'jenis_pemeliharaan' => $validated['jenis_pemeliharaan'],
            'interval_bulan' => $validated['interval_bulan'],
            'tanggal_terakhir' => $validated['tanggal_terakhir'] ?? null,
            'tanggal_berikutnya' => $validated['tanggal_berikutnya'],
            'penanggung_jawab' => $validated['penanggung_jawab'] ?? null,
            'rekanan_bengkel' => $validated['rekanan_bengkel'] ?? null,
            'biaya_estimasi' => $validated['biaya_estimasi'] ?? 0,
            'keterangan' => $validated['keterangan'] ?? null,
            'status' => 'terjadwal',
        ]);

        ActivityLogger::log('CREATE', 'Pemeliharaan', 'Menambahkan jadwal pemeliharaan berkala: '.$jadwal->jenis_pemeliharaan.' untuk aset #'.$jadwal->item_id);

        $jadwal->load('item.kategoriItem');

        return response()->json($jadwal, 201);
    }

    public function update(Request $request, $id)
    {
        $jadwal = JadwalPemeliharaan::findOrFail($id);

        $validated = $request->validate([
            'jenis_pemeliharaan' => 'required|string|max:255',
            'interval_bulan' => 'required|integer|min:1|max:60',
            'tanggal_terakhir' => 'nullable|date',
            'tanggal_berikutnya' => 'required|date',
            'penanggung_jawab' => 'nullable|string|max:255',
            'rekanan_bengkel' => 'nullable|string|max:255',
            'biaya_estimasi' => 'nullable|numeric|min:0',
            'keterangan' => 'nullable|string',
            'status' => 'nullable|string|in:terjadwal,mendekati,terlambat,selesai',
        ]);

        $jadwal->update($validated);

        ActivityLogger::log('UPDATE', 'Pemeliharaan', 'Memperbarui jadwal pemeliharaan berkala ID: '.$jadwal->id);

        $jadwal->load('item.kategoriItem');

        return response()->json($jadwal);
    }

    public function tandaiSelesai(Request $request, $id)
    {
        $jadwal = JadwalPemeliharaan::findOrFail($id);

        $tanggalPelaksanaan = $request->tanggal_pelaksanaan ?? now()->toDateString();
        $berikutnya = Carbon::parse($tanggalPelaksanaan)->addMonths($jadwal->interval_bulan)->toDateString();

        $jadwal->update([
            'tanggal_terakhir' => $tanggalPelaksanaan,
            'tanggal_berikutnya' => $berikutnya,
            'status' => 'terjadwal',
            'keterangan' => ($jadwal->keterangan ? $jadwal->keterangan.' | ' : '').'Servis rutin selesai pada '.$tanggalPelaksanaan.'. Jadwal berikutnya: '.$berikutnya,
        ]);

        ActivityLogger::log('APPROVE', 'Pemeliharaan', 'Menyelesaikan pemeliharaan berkala: '.$jadwal->jenis_pemeliharaan.'. Jadwal otomatis diperpanjang ke: '.$berikutnya);

        $jadwal->load('item.kategoriItem');

        return response()->json([
            'message' => 'Pemeliharaan berkala selesai dicatat. Jadwal otomatis diperpanjang ke '.$berikutnya,
            'data' => $jadwal,
        ]);
    }

    public function destroy($id)
    {
        $jadwal = JadwalPemeliharaan::findOrFail($id);
        $jadwal->delete();

        ActivityLogger::log('DELETE', 'Pemeliharaan', 'Menghapus jadwal pemeliharaan ID: '.$id);

        return response()->json([
            'message' => 'Jadwal pemeliharaan berhasil dihapus.',
        ]);
    }

    /**
     * Ringkasan seluruh alert jatuh tempo:
     * - Pajak Kendaraan Dinas (< 30 hari atau kedaluwarsa)
     * - Jadwal Servis Rutin (< 14 hari atau terlambat)
     * - Peminjaman Wasrik Terlambat (Overdue)
     */
    public function alerts()
    {
        $today = Carbon::now()->startOfDay();

        // 1. Pajak Kendaraan
        $kendaraanPajak = Item::whereNotNull('nomor_polisi')
            ->whereNotNull('jatuh_tempo_pajak_tahunan')
            ->where('status_penggunaan', '!=', 'dihapuskan')
            ->get()
            ->filter(function ($item) use ($today) {
                $tglPajak = Carbon::parse($item->jatuh_tempo_pajak_tahunan)->startOfDay();
                $diff = $today->diffInDays($tglPajak, false);

                return $diff <= 30; // Jatuh tempo dalam 30 hari atau sudah lewat
            })
            ->values();

        // 2. Jadwal Pemeliharaan
        $jadwalKritis = JadwalPemeliharaan::with('item')
            ->where('status', '!=', 'selesai')
            ->get()
            ->filter(function ($jadwal) use ($today) {
                $tglNext = Carbon::parse($jadwal->tanggal_berikutnya)->startOfDay();
                $diff = $today->diffInDays($tglNext, false);

                return $diff <= 14; // Mendekati dalam 14 hari atau lewat
            })
            ->values();

        // 3. Peminjaman Wasrik Overdue
        $wasrikOverdue = PeminjamanWasrik::with('item')
            ->where('status', 'dipinjam')
            ->where('tanggal_kembali', '<', $today->toDateString())
            ->get();

        return response()->json([
            'pajak_kendaraan' => $kendaraanPajak,
            'total_pajak_kritis' => $kendaraanPajak->count(),
            'pemeliharaan_kritis' => $jadwalKritis,
            'total_pemeliharaan_kritis' => $jadwalKritis->count(),
            'wasrik_overdue' => $wasrikOverdue,
            'total_wasrik_overdue' => $wasrikOverdue->count(),
            'total_semua_alert' => $kendaraanPajak->count() + $jadwalKritis->count() + $wasrikOverdue->count(),
        ]);
    }
}
