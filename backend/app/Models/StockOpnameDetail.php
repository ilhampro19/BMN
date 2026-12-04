<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StockOpnameDetail extends Model
{
    protected $table = 'stock_opname_details';

    protected $fillable = [
        'stock_opname_id',
        'item_id',
        'kode_bmn',
        'nup',
        'nama_barang',
        'lokasi_sistem',
        'kondisi_sistem',
        'kondisi_fisik',
        'status_verifikasi',
        'catatan_fisik',
        'scanned_at',
    ];

    protected $casts = [
        'scanned_at' => 'datetime',
    ];

    public function stockOpname()
    {
        return $this->belongsTo(StockOpname::class, 'stock_opname_id');
    }

    public function item()
    {
        return $this->belongsTo(Item::class, 'item_id');
    }
}
