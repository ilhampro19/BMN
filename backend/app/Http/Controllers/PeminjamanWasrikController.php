<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\PeminjamanWasrik;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class PeminjamanWasrikController extends Controller
{
    public function index(Request $request)
    {
        $query = PeminjamanWasrik::with('item.kategoriItem')->orderBy('id', 'desc');

        if ($request->filled('tipe_peminjaman')) {
            $query->where('tipe_peminjaman', $request->tipe_peminjaman);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('nama_peminjam')) {
            $query->where('nama_peminjam', 'like', '%'.$request->nama_peminjam.'%');
        }

        if ($request->filled('nip_peminjam')) {
            $query->where('nip_peminjam', $request->nip_peminjam);
        }

        return response()->json($query->get());
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'item_id' => 'required|exists:items,id',
            'tipe_peminjaman' => 'nullable|in:wasrik,kendaraan',
            'jenis_kendaraan' => 'nullable|string|max:100',
            'nomor_polisi' => 'nullable|string|max:50',
            'warna' => 'nullable|string|max:50',
            'no_rangka' => 'nullable|string|max:100',
            'no_mesin' => 'nullable|string|max:100',
            'tahun_pembuatan' => 'nullable|string|max:20',
            'kelengkapan' => 'nullable',
            'nama_peminjam' => 'required|string|max:255',
            'nip_peminjam' => 'nullable|string|max:50',
            'jabatan_tim' => 'nullable|string|max:255',
            'no_surat_tugas' => 'required|string|max:255',
            'tujuan_wilayah' => 'nullable|string|max:255',
            'tanggal_berangkat' => 'required|date',
            'tanggal_kembali' => 'required|date|after_or_equal:tanggal_berangkat',
            'keterangan' => 'nullable|string',
            'status' => 'nullable|string',
            'pihak_pertama_nama' => 'nullable|string|max:255',
            'pihak_pertama_nip' => 'nullable|string|max:50',
            'pihak_pertama_jabatan' => 'nullable|string|max:255',
            'mengetahui_nama' => 'nullable|string|max:255',
            'mengetahui_nip' => 'nullable|string|max:50',
            'mengetahui_jabatan' => 'nullable|string|max:255',
        ]);

        $item = Item::findOrFail($validated['item_id']);
        $initialStatus = $request->status ?? 'diajukan';
        $tipePeminjaman = $validated['tipe_peminjaman'] ?? 'wasrik';

        // Barang yang sedang dalam perbaikan/servis tidak dapat dipinjam
        $blockedStatuses = ['dalam_perbaikan'];
        if (in_array($item->status_penggunaan, $blockedStatuses)) {
            return response()->json([
                'message' => 'Barang ini sedang dalam proses perbaikan/servis dan tidak dapat dipinjam.',
            ], 422);
        }

        // Barang yang sudah dipinjam tidak dapat dipinjam lagi
        $dipinjamStatuses = ['dipinjam_wasrik', 'dipinjam_kendaraan', 'dipinjam'];
        if (in_array($item->status_penggunaan, $dipinjamStatuses)) {
            return response()->json([
                'message' => 'Barang ini sedang dipinjam dan tidak dapat dipinjam kembali sebelum dikembalikan.',
            ], 422);
        }

        $peminjaman = PeminjamanWasrik::create([
            'item_id' => $validated['item_id'],
            'tipe_peminjaman' => $tipePeminjaman,
            'jenis_kendaraan' => $validated['jenis_kendaraan'] ?? null,
            'nomor_polisi' => $validated['nomor_polisi'] ?? null,
            'warna' => $validated['warna'] ?? null,
            'no_rangka' => $validated['no_rangka'] ?? null,
            'no_mesin' => $validated['no_mesin'] ?? null,
            'tahun_pembuatan' => $validated['tahun_pembuatan'] ?? null,
            'kelengkapan' => $validated['kelengkapan'] ?? null,
            'nama_peminjam' => $validated['nama_peminjam'],
            'nip_peminjam' => $validated['nip_peminjam'] ?? null,
            'jabatan_tim' => $validated['jabatan_tim'] ?? ($tipePeminjaman === 'kendaraan' ? 'Penerima Kendaraan Dinas' : 'Anggota Tim Wasrik'),
            'no_surat_tugas' => $validated['no_surat_tugas'],
            'tujuan_wilayah' => $validated['tujuan_wilayah'] ?? ($tipePeminjaman === 'kendaraan' ? 'Operasional Kedinasan' : '-'),
            'tanggal_berangkat' => $validated['tanggal_berangkat'],
            'tanggal_kembali' => $validated['tanggal_kembali'],
            'status' => $initialStatus,
            'keterangan' => $validated['keterangan'] ?? null,
            'pihak_pertama_nama' => $validated['pihak_pertama_nama'] ?? 'Andi Agung Febrianto, S.STP, M.Kessos',
            'pihak_pertama_nip' => $validated['pihak_pertama_nip'] ?? '19900217 201206 1 002',
            'pihak_pertama_jabatan' => $validated['pihak_pertama_jabatan'] ?? 'Kepala Bagian Umum dan Keuangan pada Inspektorat Jenderal Kementerian Dalam Negeri',
            'mengetahui_nama' => $validated['mengetahui_nama'] ?? 'Dr. Ir. Bachril Bakri, M.App.Sc',
            'mengetahui_nip' => $validated['mengetahui_nip'] ?? '19661122 199303 1 001',
            'mengetahui_jabatan' => $validated['mengetahui_jabatan'] ?? 'Sekretaris Inspektorat Jenderal',
        ]);

        // Jika langsung dipinjam, update status aset
        if ($initialStatus === 'dipinjam') {
            $item->update([
                'status_penggunaan' => $tipePeminjaman === 'kendaraan' ? 'dipinjam_kendaraan' : 'dipinjam_wasrik',
            ]);
        }

        $peminjaman->load('item.kategoriItem');

        return response()->json($peminjaman, 201);
    }

    public function show($id)
    {
        $peminjaman = PeminjamanWasrik::with('item.kategoriItem')->findOrFail($id);

        return response()->json($peminjaman);
    }

    public function approve(Request $request, $id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        $peminjaman->update([
            'status' => 'dipinjam',
            'catatan_approval' => $request->catatan_approval ?? 'Disetujui untuk pelaksanaan penugasan wasrik.',
            'approved_by' => $request->approved_by ?? 'Inspektur Jenderal Kemendagri',
        ]);

        if ($peminjaman->item) {
            $peminjaman->item->update([
                'status_penggunaan' => $peminjaman->tipe_peminjaman === 'kendaraan' ? 'dipinjam_kendaraan' : 'dipinjam_wasrik',
            ]);
        }

        $peminjaman->load('item.kategoriItem');

        return response()->json([
            'message' => 'Permohonan peminjaman berhasil disetujui.',
            'data' => $peminjaman,
        ]);
    }

    public function reject(Request $request, $id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        $peminjaman->update([
            'status' => 'ditolak',
            'catatan_approval' => $request->catatan_approval ?? 'Permohonan belum dapat disetujui.',
            'approved_by' => $request->approved_by ?? 'Inspektur Jenderal Kemendagri',
        ]);

        if ($peminjaman->item) {
            $peminjaman->item->update([
                'status_penggunaan' => 'digunakan',
            ]);
        }

        $peminjaman->load('item.kategoriItem');

        return response()->json([
            'message' => 'Permohonan peminjaman telah ditolak.',
            'data' => $peminjaman,
        ]);
    }

    public function kembali(Request $request, $id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        $validated = $request->validate([
            'kondisi_kembali' => 'required|in:baik,evaluasi,perhatian',
            'catatan' => 'nullable|string',
            'keterangan' => 'nullable|string',
            'tanggal_kembali' => 'nullable|date',
            'foto_kembali' => ['nullable', function ($attribute, $value, $fail) {
                if (request()->hasFile($attribute)) {
                    $file = request()->file($attribute);
                    $allowedMimes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
                    if (! in_array($file->getMimeType(), $allowedMimes, true)) {
                        $fail('File foto bukti pengembalian harus berupa gambar (JPEG, PNG, JPG, WEBP).');
                    }
                    if ($file->getSize() > 5 * 1024 * 1024) {
                        $fail('Ukuran file foto bukti pengembalian tidak boleh melebihi 5MB.');
                    }
                }
            }],
        ]);

        $fotoPath = $peminjaman->foto_kembali;
        if ($request->hasFile('foto_kembali')) {
            $fotoPath = $request->file('foto_kembali')->store('peminjaman-kembali', 'public');
        } elseif ($request->hasFile('foto')) {
            $fotoPath = $request->file('foto')->store('peminjaman-kembali', 'public');
        } elseif ($request->filled('foto_kembali') && is_string($request->foto_kembali)) {
            $fotoInput = $request->foto_kembali;
            if (str_starts_with($fotoInput, 'data:image')) {
                $parts = explode(',', $fotoInput);
                $imageData = base64_decode(end($parts));
                $filename = 'peminjaman-kembali/'.uniqid().'.jpg';
                Storage::disk('public')->put($filename, $imageData);
                $fotoPath = $filename;
            } else {
                $fotoPath = $fotoInput;
            }
        }

        $catatan = $validated['catatan'] ?? $validated['keterangan'] ?? $peminjaman->keterangan;
        // Default pengembalian memerlukan verifikasi fisik dan approval sebelum status resmi 'kembali'
        $isLangsung = $request->has('langsung_kembali') ? $request->boolean('langsung_kembali') : false;

        if ($isLangsung) {
            $peminjaman->update([
                'status' => 'kembali',
                'kondisi_kembali' => $validated['kondisi_kembali'],
                'foto_kembali' => $fotoPath,
                'catatan_kembali' => $catatan,
                'catatan_approval_kembali' => 'Pengembalian fisik diverifikasi dan disetujui.',
                'approved_kembali_by' => auth()->user()?->name ?? 'Pengelola BMN Itjen Kemendagri',
                'tanggal_pengajuan_kembali' => now(),
                'tanggal_kembali' => $validated['tanggal_kembali'] ?? now()->toDateString(),
            ]);

            if ($peminjaman->item) {
                $peminjaman->item->update([
                    'status_penggunaan' => 'digunakan',
                    'kondisi' => $validated['kondisi_kembali'],
                ]);
            }
        } else {
            $peminjaman->update([
                'status' => 'menunggu_kembali',
                'kondisi_kembali' => $validated['kondisi_kembali'],
                'foto_kembali' => $fotoPath,
                'catatan_kembali' => $catatan,
                'tanggal_pengajuan_kembali' => now(),
                'tanggal_kembali' => $validated['tanggal_kembali'] ?? now()->toDateString(),
            ]);
        }

        $peminjaman->load('item.kategoriItem');

        return response()->json([
            'message' => 'Pengembalian aset berhasil diproses dan BAST Pengembalian siap dicetak.',
            'data' => $peminjaman,
        ]);
    }

    public function approveKembali(Request $request, $id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        $kondisiKembali = $request->kondisi_kembali ?? $peminjaman->kondisi_kembali ?? 'baik';
        $approvedBy = $request->approved_kembali_by ?? $request->approved_by ?? (auth()->user()?->name ?? 'Pengelola BMN / Pimpinan');
        $catatanApproval = $request->catatan_approval_kembali ?? $request->catatan ?? 'Pemeriksaan fisik selesai dan pengembalian BAST disetujui.';

        $peminjaman->update([
            'status' => 'kembali',
            'kondisi_kembali' => $kondisiKembali,
            'catatan_approval_kembali' => $catatanApproval,
            'approved_kembali_by' => $approvedBy,
        ]);

        // Kembalikan status aset fisik ke digunakan
        if ($peminjaman->item) {
            $peminjaman->item->update([
                'status_penggunaan' => 'digunakan',
                'kondisi' => $kondisiKembali,
            ]);
        }

        $peminjaman->load('item.kategoriItem');

        return response()->json([
            'message' => 'Persetujuan pengembalian BAST berhasil diproses. Status aset telah dikembalikan.',
            'data' => $peminjaman,
        ]);
    }

    public function rejectKembali(Request $request, $id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        $catatanApproval = $request->catatan_approval_kembali ?? $request->catatan ?? 'Pengembalian belum dapat diterima karena fisik/kelengkapan belum sesuai.';

        $peminjaman->update([
            'status' => 'dipinjam',
            'catatan_approval_kembali' => $catatanApproval,
        ]);

        $peminjaman->load('item.kategoriItem');

        return response()->json([
            'message' => 'Pengajuan pengembalian ditolak. Status barang tetap dipinjam.',
            'data' => $peminjaman,
        ]);
    }

    public function destroy($id)
    {
        $peminjaman = PeminjamanWasrik::findOrFail($id);

        if ($peminjaman->status === 'dipinjam' && $peminjaman->item) {
            $peminjaman->item->update([
                'status_penggunaan' => 'digunakan',
            ]);
        }

        $peminjaman->delete();

        return response()->json([
            'message' => 'Catatan peminjaman wasrik berhasil dihapus.',
        ]);
    }
}
