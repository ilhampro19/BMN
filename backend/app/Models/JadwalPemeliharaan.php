<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class JadwalPemeliharaan extends Model
{
    protected $table = 'jadwal_pemeliharaans';

    protected $fillable = [
        'item_id',
        'jenis_pemeliharaan',
        'interval_bulan',
        'tanggal_terakhir',
        'tanggal_berikutnya',
        'penanggung_jawab',
        'rekanan_bengkel',
        'biaya_estimasi',
        'status',
        'keterangan',
    ];

    protected $casts = [
        'interval_bulan' => 'integer',
        'tanggal_terakhir' => 'date',
        'tanggal_berikutnya' => 'date',
        'biaya_estimasi' => 'float',
    ];

    protected $appends = ['sisa_hari', 'status_label'];

    public function getSisaHariAttribute(): ?int
    {
        if (! $this->tanggal_berikutnya) {
            return null;
        }

        return (int) Carbon::now()->startOfDay()->diffInDays(Carbon::parse($this->tanggal_berikutnya)->startOfDay(), false);
    }

    public function getStatusLabelAttribute(): string
    {
        if ($this->status === 'selesai') {
            return 'Selesai';
        }

        $sisa = $this->sisa_hari;
        if ($sisa !== null && $sisa < 0) {
            return 'Terlambat ('.abs($sisa).' hari)';
        }
        if ($sisa !== null && $sisa <= 14) {
            return 'Mendekati ('.$sisa.' hari)';
        }

        return 'Terjadwal';
    }

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }
}
