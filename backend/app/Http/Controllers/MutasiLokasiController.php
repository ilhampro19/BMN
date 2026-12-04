<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\MutasiLokasi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MutasiLokasiController extends Controller
{
    public function index(Request $request)
    {
        $query = MutasiLokasi::with('item.kategoriItem')
            ->orderBy('tanggal_mutasi', 'desc')
            ->orderBy('created_at', 'desc');

        if ($request->filled('status_approval')) {
            $query->where('status_approval', $request->status_approval);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'item_id' => 'required_without:item|nullable|exists:items,id',
            'item' => 'required_without:item_id|nullable|exists:items,id',
            'lokasi_tujuan' => 'required|string|max:255',
            'tanggal_mutasi' => 'required|date',
            'penanggung_jawab' => 'nullable|string|max:255',
            'keterangan' => 'nullable|string',
            'status_approval' => 'nullable|string',
            'foto_fisik' => ['nullable', function ($attribute, $value, $fail) {
                if (request()->hasFile($attribute)) {
                    $file = request()->file($attribute);
                    $allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
                    if (! in_array($file->getMimeType(), $allowedMimes, true)) {
                        $fail('File foto fisik harus berupa gambar (JPEG, PNG, JPG, WEBP).');
                    }
                    if ($file->getSize() > 5 * 1024 * 1024) {
                        $fail('Ukuran file foto fisik tidak boleh melebihi 5MB.');
                    }
                }
            }],
        ]);

        $itemId = $request->item_id ?? $request->item;
        $item = Item::findOrFail($itemId);

        $lokasiAsal = $item->lokasi_ruangan ?: 'Belum Ditentukan';
        // Pengajuan baru selalu berstatus menunggu approval
        $statusApproval = 'menunggu';

        $fotoPath = null;
        if ($request->hasFile('foto_fisik')) {
            $fotoPath = $request->file('foto_fisik')->store('mutasi', 'public');
        } elseif ($request->filled('foto_fisik')) {
            $fotoData = $request->input('foto_fisik');
            if (is_string($fotoData) && str_starts_with($fotoData, 'data:image')) {
                @[$type, $data] = explode(';', $fotoData);
                @[, $data] = explode(',', $data);
                if ($data) {
                    $decoded = base64_decode($data);
                    $fileName = 'mutasi/'.uniqid().'.jpg';
                    Storage::disk('public')->put($fileName, $decoded);
                    $fotoPath = $fileName;
                }
            } else {
                $fotoPath = $fotoData;
            }
        }

        $mutasi = MutasiLokasi::create([
            'item_id' => $itemId,
            'lokasi_asal' => $lokasiAsal,
            'lokasi_tujuan' => $validated['lokasi_tujuan'],
            'tanggal_mutasi' => $validated['tanggal_mutasi'],
            'penanggung_jawab' => $validated['penanggung_jawab'] ?? null,
            'keterangan' => $validated['keterangan'] ?? null,
            'foto_fisik' => $fotoPath,
            'status_approval' => $statusApproval,
        ]);

        $mutasi->load('item.kategoriItem');

        return response()->json($mutasi, 201);
    }

    public function approve(Request $request, $id)
    {
        if ($request->user() && $request->user()->role !== 'pimpinan') {
            return response()->json([
                'message' => 'Hanya Pimpinan (Kuasa Pengguna Barang) yang berwenang menyetujui BAST Mutasi Aset.',
            ], 403);
        }

        $mutasi = MutasiLokasi::findOrFail($id);
        $approverName = $request->user()?->name ?? $request->approved_by ?? 'Inspektur Jenderal Kemendagri';

        $mutasi->update([
            'status_approval' => 'disetujui',
            'catatan_approval' => $request->catatan_approval ?? 'Disetujui pemindahan lokasi BMN.',
            'approved_by' => $approverName,
        ]);

        if ($mutasi->item) {
            $isPengembalian = str_contains((string) $mutasi->keterangan, '[PENGEMBALIAN]');
            $mutasi->item->lokasi_ruangan = $mutasi->lokasi_tujuan;

            if ($isPengembalian) {
                $mutasi->item->penanggung_jawab = 'Subbag BMN & Rumah Tangga';
                $mutasi->item->status_penggunaan = 'idle';

                if (str_contains((string) $mutasi->keterangan, 'Kondisi: rusak_berat')) {
                    $mutasi->item->kondisi = 'perhatian';
                } elseif (str_contains((string) $mutasi->keterangan, 'Kondisi: rusak_ringan')) {
                    $mutasi->item->kondisi = 'evaluasi';
                } elseif (str_contains((string) $mutasi->keterangan, 'Kondisi: baik')) {
                    $mutasi->item->kondisi = 'baik';
                }
            } elseif (! empty($mutasi->penanggung_jawab)) {
                $mutasi->item->penanggung_jawab = $mutasi->penanggung_jawab;
                $mutasi->item->status_penggunaan = 'digunakan';
            }

            $mutasi->item->save();
        }

        $mutasi->load('item.kategoriItem');

        return response()->json([
            'message' => 'Mutasi aset berhasil disetujui dan lokasi resmi diperbarui.',
            'data' => $mutasi,
        ]);
    }

    public function reject(Request $request, $id)
    {
        if ($request->user() && $request->user()->role !== 'pimpinan') {
            return response()->json([
                'message' => 'Hanya Pimpinan (Kuasa Pengguna Barang) yang berwenang menolak BAST Mutasi Aset.',
            ], 403);
        }

        $mutasi = MutasiLokasi::findOrFail($id);

        $mutasi->update([
            'status_approval' => 'ditolak',
            'catatan_approval' => $request->catatan_approval ?? 'Usulan mutasi belum dapat disetujui.',
            'approved_by' => $request->approved_by ?? 'Inspektur Jenderal Kemendagri',
        ]);

        $mutasi->load('item.kategoriItem');

        return response()->json([
            'message' => 'Usulan mutasi telah ditolak.',
            'data' => $mutasi,
        ]);
    }

    public function destroy($id)
    {
        $mutasi = MutasiLokasi::findOrFail($id);
        $mutasi->delete();

        return response()->json([
            'message' => 'Catatan riwayat mutasi berhasil dihapus.',
        ]);
    }
}
