<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockOpname extends Model
{
    protected $table = 'stock_opnames';

    protected $fillable = [
        'kode_opname',
        'judul_kegiatan',
        'tahun_periode',
        'lokasi_ruangan',
        'tanggal_mulai',
        'tanggal_selesai',
        'petugas_nama',
        'petugas_nip',
        'status',
        'catatan',
        'total_target',
        'total_sesuai',
        'total_selisih',
        'total_temuan_baru',
    ];

    protected $casts = [
        'tanggal_mulai' => 'date',
        'tanggal_selesai' => 'date',
        'total_target' => 'integer',
        'total_sesuai' => 'integer',
        'total_selisih' => 'integer',
        'total_temuan_baru' => 'integer',
    ];

    public function details()
    {
        return $this->hasMany(StockOpnameDetail::class, 'stock_opname_id');
    }
}
