<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\Penghapusan;
use App\Models\Penyusutan;
use App\Services\ActivityLogger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PenghapusanController extends Controller
{
    public function index(Request $request)
    {
        $query = Penghapusan::with('item.kategoriItem')->orderBy('id', 'desc');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('alasan_penghapusan')) {
            $query->where('alasan_penghapusan', $request->alasan_penghapusan);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'item_id' => 'required|exists:items,id',
            'nomor_surat_usulan' => 'nullable|string|max:100',
            'tanggal_usulan' => 'required|date',
            'alasan_penghapusan' => 'required|string|in:rusak_berat,hilang,kedaluwarsa,tidak_ekonomis',
            'keterangan' => 'nullable|string',
            'nilai_taksiran_lelang' => 'nullable|numeric|min:0',
            'foto_kondisi' => ['nullable', function ($attribute, $value, $fail) {
                if (request()->hasFile($attribute)) {
                    $file = request()->file($attribute);
                    $allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
                    if (! in_array($file->getMimeType(), $allowedMimes, true)) {
                        $fail('File foto kondisi harus berupa gambar (JPEG, PNG, JPG, WEBP).');
                    }
                    if ($file->getSize() > 5 * 1024 * 1024) {
                        $fail('Ukuran file foto kondisi tidak boleh melebihi 5MB.');
                    }
                }
            }],
        ]);

        $item = Item::findOrFail($validated['item_id']);

        $fotoPath = null;
        if ($request->hasFile('foto_kondisi')) {
            $fotoPath = $request->file('foto_kondisi')->store('penghapusan', 'public');
        } elseif ($request->filled('foto_kondisi') && is_string($request->foto_kondisi) && str_starts_with($request->foto_kondisi, 'data:image')) {
            $parts = explode(',', $request->foto_kondisi);
            $imageData = base64_decode(end($parts));
            $filename = 'penghapusan/'.uniqid().'.jpg';
            Storage::disk('public')->put($filename, $imageData);
            $fotoPath = $filename;
        }

        $latestPenyusutan = Penyusutan::where('item_id', $item->id)->orderBy('tahun', 'desc')->first();
        $nilaiBukuSaatHapus = ($item->nilai_buku !== null && (float) $item->nilai_buku > 0)
            ? (float) $item->nilai_buku
            : ($latestPenyusutan ? (float) $latestPenyusutan->nilaiBukuAkhir : (float) ($item->nilaiPerolehan ?? 0));

        $penghapusan = Penghapusan::create([
            'item_id' => $item->id,
            'nomor_surat_usulan' => $validated['nomor_surat_usulan'] ?? ('USUL-HAPUS/'.date('Ymd').'/'.$item->id),
            'tanggal_usulan' => $validated['tanggal_usulan'],
            'alasan_penghapusan' => $validated['alasan_penghapusan'],
            'keterangan' => $validated['keterangan'] ?? null,
            'nilai_buku_saat_hapus' => $nilaiBukuSaatHapus,
            'nilai_taksiran_lelang' => $validated['nilai_taksiran_lelang'] ?? 0,
            'foto_kondisi' => $fotoPath,
            'status' => 'diajukan',
        ]);

        // Tandai status penggunaan item sementara
        $item->update([
            'status_penggunaan' => 'diusulkan_hapus',
        ]);

        ActivityLogger::log('CREATE', 'Penghapusan', 'Mengajukan usulan penghapusan BMN: '.$item->itemName.' (NUP: '.$item->nup.')', [
            'item_id' => $item->id,
            'alasan' => $penghapusan->alasan_penghapusan,
            'nomor_surat' => $penghapusan->nomor_surat_usulan,
        ]);

        $penghapusan->load('item.kategoriItem');

        return response()->json($penghapusan, 201);
    }

    public function show($id)
    {
        $penghapusan = Penghapusan::with('item.kategoriItem')->findOrFail($id);

        return response()->json($penghapusan);
    }

    public function verify(Request $request, $id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        $validated = $request->validate([
            'catatan_operator' => 'nullable|string',
            'verified_by_operator' => 'nullable|string|max:255',
            'nilai_taksiran_lelang' => 'nullable|numeric|min:0',
        ]);

        $penghapusan->update([
            'status' => 'diverifikasi_operator',
            'catatan_operator' => $validated['catatan_operator'] ?? 'Fisik barang telah diverifikasi oleh Operator TU dan layak diteruskan untuk SK Penghapusan Pimpinan.',
            'verified_by_operator' => $validated['verified_by_operator'] ?? (auth()->user()?->name ?? 'Operator BMN Itjen'),
            'tanggal_verifikasi_operator' => now(),
            'nilai_taksiran_lelang' => $validated['nilai_taksiran_lelang'] ?? $penghapusan->nilai_taksiran_lelang,
        ]);

        ActivityLogger::log('APPROVE', 'Penghapusan', 'Memverifikasi usulan penghapusan: '.$penghapusan->nomor_surat_usulan, [
            'penghapusan_id' => $penghapusan->id,
        ]);

        $penghapusan->load('item.kategoriItem');

        return response()->json([
            'message' => 'Usulan penghapusan berhasil diverifikasi dan diteruskan ke Pimpinan.',
            'data' => $penghapusan,
        ]);
    }

    public function rejectOperator(Request $request, $id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        $penghapusan->update([
            'status' => 'ditolak_operator',
            'catatan_operator' => $request->catatan_operator ?? 'Usulan penghapusan ditolak di tingkat pemeriksaan Operator.',
            'verified_by_operator' => auth()->user()?->name ?? 'Operator BMN',
            'tanggal_verifikasi_operator' => now(),
        ]);

        if ($penghapusan->item) {
            $penghapusan->item->update(['status_penggunaan' => 'digunakan']);
        }

        ActivityLogger::log('REJECT', 'Penghapusan', 'Menolak usulan penghapusan di tingkat Operator: '.$penghapusan->nomor_surat_usulan);

        $penghapusan->load('item.kategoriItem');

        return response()->json([
            'message' => 'Usulan penghapusan ditolak oleh Operator.',
            'data' => $penghapusan,
        ]);
    }

    public function approve(Request $request, $id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        $validated = $request->validate([
            'nomor_sk' => 'required|string|max:100',
            'tanggal_sk' => 'required|date',
            'pejabat_penetap' => 'nullable|string|max:255',
            'metode_penghapusan' => 'required|string|in:pemusnahan,lelang,hibah,transfer',
            'catatan_pimpinan' => 'nullable|string',
        ]);

        $updateData = [
            'status' => 'disetujui_pimpinan',
            'nomor_sk' => $validated['nomor_sk'],
            'tanggal_sk' => $validated['tanggal_sk'],
            'pejabat_penetap' => $validated['pejabat_penetap'] ?? 'Inspektur Jenderal Kementerian Dalam Negeri',
            'metode_penghapusan' => $validated['metode_penghapusan'],
            'catatan_pimpinan' => $validated['catatan_pimpinan'] ?? 'SK Penghapusan BMN telah diterbitkan dan disetujui.',
            'approved_by_pimpinan' => auth()->user()?->name ?? 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now(),
        ];

        // Jika metode bukan lelang (misal Pemusnahan/Hibah/Transfer), taksiran lelang wajib 0
        if ($validated['metode_penghapusan'] !== 'lelang') {
            $updateData['nilai_taksiran_lelang'] = 0;
        }

        $penghapusan->update($updateData);

        ActivityLogger::log('APPROVE', 'Penghapusan', 'Menyetujui usulan penghapusan & menerbitkan SK: '.$penghapusan->nomor_sk, [
            'penghapusan_id' => $penghapusan->id,
            'metode' => $penghapusan->metode_penghapusan,
        ]);

        $penghapusan->load('item.kategoriItem');

        return response()->json([
            'message' => 'SK Penghapusan BMN berhasil disetujui oleh Pimpinan.',
            'data' => $penghapusan,
        ]);
    }

    public function reject(Request $request, $id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        $penghapusan->update([
            'status' => 'ditolak_pimpinan',
            'catatan_pimpinan' => $request->catatan_pimpinan ?? 'Penerbitan SK Penghapusan belum disetujui Pimpinan.',
            'approved_by_pimpinan' => auth()->user()?->name ?? 'Inspektur Jenderal Kemendagri',
            'tanggal_approval_pimpinan' => now(),
        ]);

        if ($penghapusan->item) {
            $penghapusan->item->update(['status_penggunaan' => 'digunakan']);
        }

        ActivityLogger::log('REJECT', 'Penghapusan', 'Menolak SK Penghapusan BMN: '.$penghapusan->nomor_surat_usulan);

        $penghapusan->load('item.kategoriItem');

        return response()->json([
            'message' => 'Usulan penghapusan ditolak oleh Pimpinan.',
            'data' => $penghapusan,
        ]);
    }

    public function eksekusi(Request $request, $id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        $validated = $request->validate([
            'tanggal_eksekusi' => 'required|date',
            'catatan_eksekusi' => 'nullable|string',
        ]);

        $penghapusan->update([
            'status' => 'selesai_dihapus',
            'tanggal_eksekusi' => $validated['tanggal_eksekusi'],
        ]);

        // Update item menjadi dihapuskan (keluar dari inventaris aktif tapi data tersimpan di arsip)
        if ($penghapusan->item) {
            $penghapusan->item->update([
                'status_penggunaan' => 'dihapuskan',
                'kondisi' => 'perhatian', // atau rusak berat
            ]);
        }

        ActivityLogger::log('EKSEKUSI', 'Penghapusan', 'Eksekusi fisik penghapusan BMN selesai: '.$penghapusan->item?->itemName, [
            'penghapusan_id' => $penghapusan->id,
            'metode' => $penghapusan->metode_penghapusan,
        ]);

        $penghapusan->load('item.kategoriItem');

        return response()->json([
            'message' => 'Eksekusi penghapusan BMN telah selesai dicatat. BAST Penghapusan siap dicetak.',
            'data' => $penghapusan,
        ]);
    }

    public function destroy($id)
    {
        $penghapusan = Penghapusan::findOrFail($id);

        if ($penghapusan->item && $penghapusan->item->status_penggunaan === 'diusulkan_hapus') {
            $penghapusan->item->update(['status_penggunaan' => 'digunakan']);
        }

        $nomor = $penghapusan->nomor_surat_usulan;
        $penghapusan->delete();

        ActivityLogger::log('DELETE', 'Penghapusan', 'Menghapus data usulan penghapusan: '.$nomor);

        return response()->json([
            'message' => 'Data usulan penghapusan berhasil dihapus.',
        ]);
    }
}
