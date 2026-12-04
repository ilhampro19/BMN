<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class PeminjamanWasrik extends Model
{
    protected $table = 'peminjaman_wasriks';

    protected $fillable = [
        'item_id',
        'tipe_peminjaman',
        'jenis_kendaraan',
        'nomor_polisi',
        'warna',
        'no_rangka',
        'no_mesin',
        'tahun_pembuatan',
        'kelengkapan',
        'nama_peminjam',
        'nip_peminjam',
        'jabatan_tim',
        'no_surat_tugas',
        'tujuan_wilayah',
        'tanggal_berangkat',
        'tanggal_kembali',
        'status',
        'kondisi_kembali',
        'keterangan',
        'pihak_pertama_nama',
        'pihak_pertama_nip',
        'pihak_pertama_jabatan',
        'mengetahui_nama',
        'mengetahui_nip',
        'mengetahui_jabatan',
        'catatan_approval',
        'approved_by',
        'foto_kembali',
        'tanggal_pengajuan_kembali',
        'catatan_kembali',
        'catatan_approval_kembali',
        'approved_kembali_by',
    ];

    protected $casts = [
        'kelengkapan' => 'array',
        'tanggal_pengajuan_kembali' => 'datetime',
        'tanggal_berangkat' => 'date',
        'tanggal_kembali' => 'date',
    ];

    protected $appends = [
        'foto_kembali_url',
        'is_overdue',
        'hari_terlambat',
    ];

    public function getFotoKembaliUrlAttribute(): ?string
    {
        if (! $this->foto_kembali) {
            return null;
        }

        if (str_starts_with($this->foto_kembali, 'data:image/') || str_starts_with($this->foto_kembali, 'http://') || str_starts_with($this->foto_kembali, 'https://')) {
            return $this->foto_kembali;
        }

        return asset('storage/'.$this->foto_kembali);
    }

    public function getIsOverdueAttribute(): bool
    {
        if ($this->status !== 'dipinjam' || ! $this->tanggal_kembali) {
            return false;
        }

        return Carbon::now()->startOfDay()->gt(Carbon::parse($this->tanggal_kembali)->startOfDay());
    }

    public function getHariTerlambatAttribute(): int
    {
        if (! $this->is_overdue) {
            return 0;
        }

        return (int) Carbon::parse($this->tanggal_kembali)->startOfDay()->diffInDays(Carbon::now()->startOfDay());
    }

    public function toArray()
    {
        $array = parent::toArray();
        $array['_id'] = $this->id;

        return $array;
    }

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }
}
