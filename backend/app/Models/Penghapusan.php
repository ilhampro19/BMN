<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Penghapusan extends Model
{
    protected $table = 'penghapusans';

    protected $fillable = [
        'item_id',
        'nomor_surat_usulan',
        'tanggal_usulan',
        'alasan_penghapusan',
        'keterangan',
        'nomor_sk',
        'tanggal_sk',
        'pejabat_penetap',
        'metode_penghapusan',
        'nilai_buku_saat_hapus',
        'nilai_taksiran_lelang',
        'dokumen_pendukung',
        'foto_kondisi',
        'status',
        'catatan_operator',
        'verified_by_operator',
        'tanggal_verifikasi_operator',
        'catatan_pimpinan',
        'approved_by_pimpinan',
        'tanggal_approval_pimpinan',
        'tanggal_eksekusi',
    ];

    protected $casts = [
        'tanggal_usulan' => 'date',
        'tanggal_sk' => 'date',
        'tanggal_eksekusi' => 'date',
        'nilai_buku_saat_hapus' => 'float',
        'nilai_taksiran_lelang' => 'float',
        'tanggal_verifikasi_operator' => 'datetime',
        'tanggal_approval_pimpinan' => 'datetime',
    ];

    protected $appends = ['foto_kondisi_url'];

    public function getFotoKondisiUrlAttribute(): ?string
    {
        if (! $this->foto_kondisi) {
            return null;
        }

        if (str_starts_with($this->foto_kondisi, 'http://') || str_starts_with($this->foto_kondisi, 'https://') || str_starts_with($this->foto_kondisi, 'data:')) {
            return $this->foto_kondisi;
        }

        return asset('storage/'.$this->foto_kondisi);
    }

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }
}
