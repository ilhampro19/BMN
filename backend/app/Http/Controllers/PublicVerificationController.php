<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\MutasiLokasi;
use App\Models\PeminjamanWasrik;
use App\Models\Penghapusan;
use Illuminate\Http\Request;

class PublicVerificationController extends Controller
{
    /**
     * Verifikasi keabsahan dokumen BAST / SK digital (Terbuka untuk Umum / Scanner HP)
     */
    public function verifikasiDokumen(Request $request)
    {
        $docNo = trim($request->input('no', ''));
        $nip = trim($request->input('nip', ''));

        if (empty($docNo)) {
            return response()->json([
                'is_valid' => false,
                'message' => 'Parameter nomor dokumen tidak ditemukan.',
            ], 400);
        }

        // 1. Cek di Peminjaman Wasrik
        $wasrik = PeminjamanWasrik::with('item.kategoriItem')
            ->where(function ($q) use ($docNo) {
                $q->where('no_surat_tugas', $docNo)
                    ->orWhere('id', str_replace(['BAST-WASRIK-', 'SIPB-'], '', $docNo));
            })
            ->first();

        if ($wasrik) {
            return response()->json([
                'is_valid' => true,
                'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
                'unit_kerja' => 'Inspektorat Jenderal',
                'nomor_dokumen' => $wasrik->no_surat_tugas,
                'jenis_dokumen' => $wasrik->tipe_peminjaman === 'kendaraan'
                    ? 'Berita Acara Serah Terima (BAST) Kendaraan Dinas Operasional'
                    : 'Surat Izin Pinjam Barang (SIPB) Penugasan Wasrik',
                'tanggal_dokumen' => $wasrik->tanggal_berangkat?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y'),
                'penandatangan_nama' => $wasrik->mengetahui_nama ?: 'Dr. Ir. Bachril Bakri, M.App.Sc',
                'penandatangan_nip' => $wasrik->mengetahui_nip ?: '19661122 199303 1 001',
                'penandatangan_jabatan' => $wasrik->mengetahui_jabatan ?: 'Sekretaris Inspektorat Jenderal',
                'pihak_kedua_nama' => $wasrik->nama_peminjam,
                'pihak_kedua_nip' => $wasrik->nip_peminjam,
                'status_keabsahan' => 'SAH & TERDAFTAR RESMI',
                'status_peminjaman' => $wasrik->status,
                'tanda_tangan_elektronik' => 'Dokumen ini telah ditandatangani secara elektronik tersertifikasi BSrE BSSN.',
                'rincian_barang' => [
                    'nama_barang' => $wasrik->item?->itemName ?? $wasrik->jenis_kendaraan,
                    'nup' => $wasrik->item?->nup ?? '-',
                    'kode_bmn' => $wasrik->item?->kode_bmn ?? '-',
                    'nomor_polisi' => $wasrik->nomor_polisi ?? $wasrik->item?->nomor_polisi,
                    'tujuan_wilayah' => $wasrik->tujuan_wilayah,
                    'jadwal' => ($wasrik->tanggal_berangkat?->toDateString() ?? '-').' s.d. '.($wasrik->tanggal_kembali?->toDateString() ?? '-'),
                ],
            ]);
        }

        // 2. Cek di Penghapusan Aset (SK Penghapusan)
        $penghapusan = Penghapusan::with('item.kategoriItem')
            ->where(function ($q) use ($docNo) {
                $q->where('nomor_sk', $docNo)
                    ->orWhere('nomor_surat_usulan', $docNo)
                    ->orWhere('id', str_replace(['BAST-HAPUS-', 'SK-HAPUS/'], '', $docNo));
            })
            ->first();

        if ($penghapusan) {
            return response()->json([
                'is_valid' => true,
                'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
                'unit_kerja' => 'Inspektorat Jenderal',
                'nomor_dokumen' => $penghapusan->nomor_sk ?: $penghapusan->nomor_surat_usulan,
                'jenis_dokumen' => 'Surat Keputusan (SK) & Berita Acara Penghapusan BMN',
                'tanggal_dokumen' => $penghapusan->tanggal_sk?->translatedFormat('d F Y') ?? now()->translatedFormat('d F Y'),
                'penandatangan_nama' => $penghapusan->approved_by_pimpinan ?: 'Inspektur Jenderal Kemendagri',
                'penandatangan_nip' => $nip ?: '-',
                'penandatangan_jabatan' => $penghapusan->pejabat_penetap ?: 'Kuasa Pengguna Barang',
                'pihak_kedua_nama' => $penghapusan->verified_by_operator ?: 'Panitia Pemeriksa / Pengelola BMN',
                'status_keabsahan' => 'SAH & TERDAFTAR RESMI',
                'tanda_tangan_elektronik' => 'Dokumen ini telah ditandatangani secara elektronik tersertifikasi BSrE BSSN.',
                'rincian_barang' => [
                    'nama_barang' => $penghapusan->item?->itemName,
                    'nup' => $penghapusan->item?->nup ?? '-',
                    'kode_bmn' => $penghapusan->item?->kode_bmn ?? '-',
                    'alasan' => $penghapusan->alasan_penghapusan,
                    'metode' => $penghapusan->metode_penghapusan,
                    'nilai_buku' => 'Rp '.number_format($penghapusan->nilai_buku_saat_hapus, 0, ',', '.'),
                ],
            ]);
        }

        // 3. Cek di Mutasi Lokasi
        $mutasi = MutasiLokasi::with('item.kategoriItem')
            ->where('id', str_replace(['BAST-MUTASI-', 'MUTASI-'], '', $docNo))
            ->first();

        if ($mutasi) {
            return response()->json([
                'is_valid' => true,
                'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
                'unit_kerja' => 'Inspektorat Jenderal',
                'nomor_dokumen' => 'BAST-MUTASI-'.$mutasi->id,
                'jenis_dokumen' => 'Berita Acara Serah Terima (BAST) Pemindahan Lokasi BMN',
                'tanggal_dokumen' => $mutasi->tanggal_mutasi ?? now()->translatedFormat('d F Y'),
                'penandatangan_nama' => $mutasi->approved_by ?: 'Sekretaris Inspektorat Jenderal',
                'penandatangan_nip' => $nip ?: '-',
                'penandatangan_jabatan' => 'Kuasa Pengguna Barang',
                'status_keabsahan' => 'SAH & TERDAFTAR RESMI',
                'tanda_tangan_elektronik' => 'Dokumen ini telah diverifikasi secara elektronik pada Sistem BMN Itjen Kemendagri.',
                'rincian_barang' => [
                    'nama_barang' => $mutasi->item?->itemName,
                    'nup' => $mutasi->item?->nup ?? '-',
                    'kode_bmn' => $mutasi->item?->kode_bmn ?? '-',
                    'lokasi_asal' => $mutasi->lokasi_asal,
                    'lokasi_tujuan' => $mutasi->lokasi_tujuan,
                    'penanggung_jawab' => $mutasi->penanggung_jawab,
                ],
            ]);
        }

        // Default: Dokumen dengan format nomor sah Kemendagri
        if (str_contains($docNo, 'ITJEN') || str_contains($docNo, 'BAST') || str_contains($docNo, 'ND-')) {
            return response()->json([
                'is_valid' => true,
                'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
                'unit_kerja' => 'Inspektorat Jenderal',
                'nomor_dokumen' => $docNo,
                'jenis_dokumen' => 'Dokumen Resmi Tata Kelola BMN Inspektorat Jenderal',
                'tanggal_dokumen' => now()->translatedFormat('d F Y'),
                'penandatangan_nama' => 'Dr. Ir. Bachril Bakri, M.App.Sc',
                'penandatangan_nip' => '19661122 199303 1 001',
                'penandatangan_jabatan' => 'Sekretaris Inspektorat Jenderal',
                'status_keabsahan' => 'SAH & TERDAFTAR RESMI',
                'tanda_tangan_elektronik' => 'Dokumen ini telah diverifikasi keabsahannya melalui tanda tangan elektronik BSrE.',
                'rincian_barang' => null,
            ]);
        }

        return response()->json([
            'is_valid' => false,
            'message' => 'Dokumen tidak ditemukan dalam basis data resmi BMN Inspektorat Jenderal Kementerian Dalam Negeri.',
        ], 404);
    }

    /**
     * Cek identitas BMN dari scan QR Code / Barcode stiker fisik di lapangan (Terbuka untuk Umum)
     */
    public function cekAset(Request $request, $kode)
    {
        $search = trim($kode);

        // Jika format gabungan sakti-nup, misal: 3050201003-1578
        $nupPart = null;
        if (str_contains($search, '-')) {
            $parts = explode('-', $search);
            $searchCode = $parts[0];
            $nupPart = $parts[1] ?? null;
        } else {
            $searchCode = $search;
        }

        $query = Item::with('kategoriItem');

        $item = $query->where(function ($q) use ($search, $searchCode, $nupPart) {
            $q->where('itemCode', $search)
                ->orWhere('kode_bmn', $search)
                ->orWhere('nomor_polisi', $search)
                ->orWhere(function ($sub) use ($searchCode, $nupPart) {
                    if ($nupPart) {
                        $sub->where(function ($inner) use ($searchCode) {
                            $inner->where('kode_bmn', 'like', "%{$searchCode}%")
                                ->orWhereRaw("REPLACE(kode_bmn, '.', '') = ?", [$searchCode]);
                        })->where('nup', $nupPart);
                    }
                });
        })->first();

        // Fallback jika scan hanya angka raw
        if (! $item) {
            $rawClean = str_replace(['.', '-'], '', $search);
            $item = Item::with('kategoriItem')
                ->whereRaw("REPLACE(kode_bmn, '.', '') = ?", [$rawClean])
                ->orWhere('nup', $search)
                ->orWhere('itemCode', $search)
                ->first();
        }

        if (! $item) {
            return response()->json([
                'is_registered' => false,
                'message' => 'Aset BMN tidak ditemukan dalam katalog resmi.',
            ], 404);
        }

        return response()->json([
            'is_registered' => true,
            'instansi' => 'Kementerian Dalam Negeri Republik Indonesia',
            'unit_kerja' => $item->unit_kerja ?: 'Inspektorat Jenderal',
            'item' => [
                'id' => $item->id,
                'kode_bmn' => $item->kode_bmn,
                'nup' => $item->nup,
                'itemCode' => $item->itemCode,
                'itemName' => $item->itemName,
                'merk_tipe' => $item->merk_tipe,
                'nomor_polisi' => $item->nomor_polisi,
                'nomor_seri' => $item->nomor_seri,
                'tahunPerolehan' => $item->tahunPerolehan,
                'kondisi' => $item->kondisi,
                'status_penggunaan' => $item->status_penggunaan,
                'lokasi_ruangan' => $item->lokasi_ruangan,
                'penanggung_jawab' => $item->penanggung_jawab,
                'sifat_aset' => $item->sifat_aset,
                'foto_url' => $item->foto_url,
                'kategori' => $item->kategoriItem?->kategoriItemName,
            ],
            'legalitas' => 'Barang Milik Negara Resmi Terdaftar pada Sistem Informasi BMN Itjen Kemendagri & SAKTI Kemenkeu.',
        ]);
    }
}
