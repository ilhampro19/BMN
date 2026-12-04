<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MutasiLokasi extends Model
{
    protected $table = 'mutasi_lokasis';

    protected $fillable = [
        'item_id',
        'lokasi_asal',
        'lokasi_tujuan',
        'tanggal_mutasi',
        'penanggung_jawab',
        'keterangan',
        'foto_fisik',
        'status_approval',
        'catatan_approval',
        'approved_by',
    ];

    protected $appends = ['foto_fisik_url'];

    public function getFotoFisikUrlAttribute(): ?string
    {
        if (! $this->foto_fisik) {
            return null;
        }

        if (str_starts_with($this->foto_fisik, 'http://') || str_starts_with($this->foto_fisik, 'https://') || str_starts_with($this->foto_fisik, 'data:')) {
            return $this->foto_fisik;
        }

        return asset('storage/'.$this->foto_fisik);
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
