<?php

namespace App\Models;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;

class Item extends Model
{
    protected $table = 'items';

    protected $fillable = [
        'kategori_item_id',
        'itemCode',
        'nup',
        'kode_bmn',
        'itemName',
        'jenis_kendaraan',
        'merk_tipe',
        'nomor_seri',
        'nomor_polisi',
        'jatuh_tempo_pajak_tahunan',
        'jatuh_tempo_stnk',
        'no_rangka',
        'no_mesin',
        'warna',
        'kelengkapan_standar',
        'tahunPerolehan',
        'nilaiPerolehan',
        'nilai_buku',
        'kondisi',
        'status_penggunaan',
        'sifat_aset',
        'lokasi_ruangan',
        'unit_kerja',
        'penanggung_jawab',
        'foto',
    ];

    protected $appends = ['foto_url', 'pajak_sisa_hari', 'status_pajak'];

    public function getFotoUrlAttribute(): ?string
    {
        if (! $this->foto) {
            return null;
        }

        if (str_starts_with($this->foto, 'http://') || str_starts_with($this->foto, 'https://') || str_starts_with($this->foto, 'data:')) {
            return $this->foto;
        }

        return asset('storage/'.$this->foto);
    }

    public function getPajakSisaHariAttribute(): ?int
    {
        if (! $this->jatuh_tempo_pajak_tahunan) {
            return null;
        }

        return (int) Carbon::now()->startOfDay()->diffInDays(Carbon::parse($this->jatuh_tempo_pajak_tahunan)->startOfDay(), false);
    }

    public function getStatusPajakAttribute(): ?string
    {
        if (! $this->jatuh_tempo_pajak_tahunan) {
            return null;
        }

        $sisa = $this->pajak_sisa_hari;
        if ($sisa < 0) {
            return 'Kedaluwarsa ('.abs($sisa).' hari)';
        }
        if ($sisa <= 30) {
            return 'Jatuh Tempo ('.$sisa.' hari)';
        }

        return 'Aktif';
    }

    protected $casts = [
        'tahunPerolehan' => 'integer',
        'nilaiPerolehan' => 'float',
        'nilai_buku' => 'float',
        'kelengkapan_standar' => 'array',
        'jatuh_tempo_pajak_tahunan' => 'date',
        'jatuh_tempo_stnk' => 'date',
    ];

    public function toArray()
    {
        $array = parent::toArray();
        $array['_id'] = $this->id;
        if (isset($array['kategori_item'])) {
            $array['kategoriItem'] = $array['kategori_item'];
        }

        return $array;
    }

    public function kategoriItem()
    {
        return $this->belongsTo(KategoriItem::class, 'kategori_item_id');
    }

    public function penyusutans()
    {
        return $this->hasMany(Penyusutan::class, 'item_id');
    }

    public function renovasis()
    {
        return $this->hasMany(Renovasi::class, 'item_id');
    }

    public function mutasiLokasis()
    {
        return $this->hasMany(MutasiLokasi::class, 'item_id');
    }

    public function peminjamanWasriks()
    {
        return $this->hasMany(PeminjamanWasrik::class, 'item_id');
    }

    public function pengajuanServises()
    {
        return $this->hasMany(PengajuanServis::class, 'item_id');
    }

    public function penghapusans()
    {
        return $this->hasMany(Penghapusan::class, 'item_id');
    }

    public function jadwalPemeliharaans()
    {
        return $this->hasMany(JadwalPemeliharaan::class, 'item_id');
    }
}
