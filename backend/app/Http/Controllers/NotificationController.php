<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\JadwalPemeliharaan;
use App\Models\MutasiLokasi;
use App\Models\PeminjamanWasrik;
use App\Models\PengajuanServis;
use App\Models\Penghapusan;
use App\Models\StockOpname;
use Carbon\Carbon;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $role = $user?->role ?? 'staf';
        $today = Carbon::now()->startOfDay();

        $notifications = [];

        // 1. Alert Wasrik Overdue (Untuk Semua Role Manajemen)
        $wasrikOverdue = PeminjamanWasrik::with('item')
            ->where('status', 'dipinjam')
            ->where('tanggal_kembali', '<', $today->toDateString())
            ->get();

        foreach ($wasrikOverdue as $wo) {
            $hari = Carbon::parse($wo->tanggal_kembali)->startOfDay()->diffInDays($today);
            $notifications[] = [
                'id' => 'wasrik-overdue-'.$wo->id,
                'type' => 'wasrik_overdue',
                'title' => 'Peminjaman Wasrik Terlambat',
                'description' => "{$wo->nama_peminjam} - {$wo->item?->itemName} (Terlambat {$hari} hari dari {$wo->tanggal_kembali})",
                'time' => $wo->tanggal_kembali,
                'url' => '/peminjaman-wasrik',
                'severity' => 'urgent',
            ];
        }

        // 2. Alert Pajak Kendaraan Jatuh Tempo / Kedaluwarsa
        $kendaraanPajak = Item::whereNotNull('nomor_polisi')
            ->whereNotNull('jatuh_tempo_pajak_tahunan')
            ->where('status_penggunaan', '!=', 'dihapuskan')
            ->get()
            ->filter(function ($item) use ($today) {
                $tgl = Carbon::parse($item->jatuh_tempo_pajak_tahunan)->startOfDay();

                return $today->diffInDays($tgl, false) <= 30;
            });

        foreach ($kendaraanPajak as $kp) {
            $sisa = (int) $today->diffInDays(Carbon::parse($kp->jatuh_tempo_pajak_tahunan)->startOfDay(), false);
            $label = $sisa < 0 ? 'Kedaluwarsa '.abs($sisa).' hari lalu' : "Jatuh tempo {$sisa} hari lagi";
            $notifications[] = [
                'id' => 'pajak-kendaraan-'.$kp->id,
                'type' => 'pajak',
                'title' => 'Pajak Kendaraan Dinas',
                'description' => "Plat {$kp->nomor_polisi} ({$kp->itemName}): {$label}",
                'time' => $kp->jatuh_tempo_pajak_tahunan?->toDateString(),
                'url' => '/pemeliharaan-berkala',
                'severity' => $sisa < 0 ? 'urgent' : 'warning',
            ];
        }

        // 2B. Alert Pengingat Servis Rutin Berkala (<= 14 hari atau Terlambat)
        $jadwalKritis = JadwalPemeliharaan::with('item')
            ->where('status', '!=', 'selesai')
            ->get()
            ->filter(function ($j) use ($today) {
                if (! $j->tanggal_berikutnya) {
                    return false;
                }
                $tgl = Carbon::parse($j->tanggal_berikutnya)->startOfDay();

                return $today->diffInDays($tgl, false) <= 14;
            });

        foreach ($jadwalKritis as $jk) {
            $sisa = (int) $today->diffInDays(Carbon::parse($jk->tanggal_berikutnya)->startOfDay(), false);
            $label = $sisa < 0
                ? 'Terlambat '.abs($sisa).' hari'
                : ($sisa === 0 ? 'Jatuh tempo HARI INI' : "Jatuh tempo {$sisa} hari lagi");

            $isStaf = $role === 'staf';
            $notifications[] = [
                'id' => 'jadwal-servis-'.$jk->id,
                'type' => 'pemeliharaan',
                'title' => $isStaf ? 'Pengingat Ajukan Servis Rutin BMN' : 'Pengingat Servis Rutin Berkala',
                'description' => "{$jk->item?->itemName} — {$jk->jenis_pemeliharaan} ({$label})".($isStaf ? '. Klik untuk ajukan servis.' : ''),
                'time' => Carbon::parse($jk->tanggal_berikutnya)->format('d M Y'),
                'url' => $isStaf ? '/pengajuan-servis' : '/pemeliharaan-berkala',
                'severity' => $sisa <= 0 ? 'urgent' : 'warning',
            ];
        }

        // 3. Notifikasi Berdasarkan Role:
        // A. OPERATOR & ADMIN
        if (in_array($role, ['operator', 'admin'])) {
            // Pengajuan Servis Baru
            $servisBaru = PengajuanServis::with('item')->where('status', 'diajukan')->get();
            foreach ($servisBaru as $sb) {
                $notifications[] = [
                    'id' => 'servis-baru-'.$sb->id,
                    'type' => 'servis',
                    'title' => 'Usulan Servis Perlu Verifikasi Operator',
                    'description' => "{$sb->nama_pemohon} ({$sb->unit_kerja}): {$sb->deskripsi_kerusakan}",
                    'time' => $sb->created_at?->diffForHumans() ?? 'Baru saja',
                    'url' => '/approval?tab=servis',
                    'severity' => 'info',
                ];
            }

            // Usulan Penghapusan Baru
            $hapusBaru = Penghapusan::with('item')->where('status', 'diajukan')->get();
            foreach ($hapusBaru as $hb) {
                $notifications[] = [
                    'id' => 'hapus-baru-'.$hb->id,
                    'type' => 'penghapusan',
                    'title' => 'Usulan Penghapusan BMN Menunggu Pemeriksaan',
                    'description' => "{$hb->item?->itemName} (NUP: {$hb->item?->nup}) alasan: {$hb->alasan_penghapusan}",
                    'time' => $hb->created_at?->diffForHumans() ?? 'Baru saja',
                    'url' => '/penghapusan',
                    'severity' => 'info',
                ];
            }
        }

        // B. PIMPINAN & ADMIN
        if (in_array($role, ['pimpinan', 'admin'])) {
            // Peminjaman Wasrik Baru & Pengembalian (Menunggu ACC Pimpinan)
            $wasrikBaru = PeminjamanWasrik::with('item')->where('status', 'diajukan')->get();
            foreach ($wasrikBaru as $wb) {
                $notifications[] = [
                    'id' => 'wasrik-baru-'.$wb->id,
                    'type' => 'peminjaman',
                    'title' => 'Persetujuan Peminjaman Wasrik Baru',
                    'description' => "{$wb->nama_peminjam} mengajukan pinjam {$wb->item?->itemName} untuk {$wb->tujuan_wilayah}",
                    'time' => $wb->created_at?->diffForHumans() ?? 'Baru saja',
                    'url' => '/approval?tab=wasrik',
                    'severity' => 'info',
                ];
            }

            $wasrikKembali = PeminjamanWasrik::with('item')->where('status', 'menunggu_kembali')->get();
            foreach ($wasrikKembali as $wk) {
                $notifications[] = [
                    'id' => 'wasrik-kembali-'.$wk->id,
                    'type' => 'peminjaman',
                    'title' => 'Verifikasi BAST Pengembalian Wasrik',
                    'description' => "{$wk->nama_peminjam} mengembalikan {$wk->item?->itemName}. Kondisi: {$wk->kondisi_kembali}",
                    'time' => $wk->updated_at?->diffForHumans() ?? 'Baru saja',
                    'url' => '/approval?tab=wasrik',
                    'severity' => 'warning',
                ];
            }
            // Servis Menunggu Approval Pimpinan
            $servisPimpinan = PengajuanServis::with('item')->where('status', 'diverifikasi_operator')->get();
            foreach ($servisPimpinan as $sp) {
                $notifications[] = [
                    'id' => 'servis-pimpinan-'.$sp->id,
                    'type' => 'servis',
                    'title' => 'Persetujuan Anggaran Servis BMN',
                    'description' => "{$sp->item?->itemName} - Est. Biaya: Rp ".number_format($sp->estimasi_biaya, 0, ',', '.').' (Diverifikasi Operator)',
                    'time' => $sp->tanggal_verifikasi_operator ?? 'Baru saja',
                    'url' => '/approval?tab=servis',
                    'severity' => 'warning',
                ];
            }

            // Mutasi Menunggu Approval Pimpinan
            $mutasiPimpinan = MutasiLokasi::with('item')->where('status_approval', 'menunggu')->get();
            foreach ($mutasiPimpinan as $mp) {
                $notifications[] = [
                    'id' => 'mutasi-pimpinan-'.$mp->id,
                    'type' => 'mutasi',
                    'title' => 'Usulan Mutasi Ruangan Aset',
                    'description' => "{$mp->item?->itemName} dari {$mp->lokasi_asal} ke {$mp->lokasi_tujuan}",
                    'time' => $mp->created_at?->diffForHumans() ?? 'Baru saja',
                    'url' => '/approval?tab=mutasi',
                    'severity' => 'info',
                ];
            }

            // Penghapusan Menunggu SK Pimpinan
            $hapusPimpinan = Penghapusan::with('item')->where('status', 'diverifikasi_operator')->get();
            foreach ($hapusPimpinan as $hp) {
                $notifications[] = [
                    'id' => 'hapus-pimpinan-'.$hp->id,
                    'type' => 'penghapusan',
                    'title' => 'Penerbitan SK Penghapusan BMN',
                    'description' => "{$hp->item?->itemName} (NUP: {$hp->item?->nup}) telah lolos uji operator dan siap penetapan SK.",
                    'time' => $hp->tanggal_verifikasi_operator ?? 'Baru saja',
                    'url' => '/penghapusan',
                    'severity' => 'warning',
                ];
            }
        }

        // C. SENSUS STOCK OPNAME BERLANGSUNG
        $opnameAktif = StockOpname::where('status', 'berlangsung')->first();
        if ($opnameAktif) {
            $notifications[] = [
                'id' => 'opname-aktif-'.$opnameAktif->id,
                'type' => 'opname',
                'title' => 'Sensus BMN Sedang Berlangsung',
                'description' => "{$opnameAktif->judul_kegiatan} ({$opnameAktif->lokasi_ruangan}): {$opnameAktif->total_sesuai}/{$opnameAktif->total_target} barang terscan.",
                'time' => 'Sedang berjalan',
                'url' => '/stock-opname',
                'severity' => 'info',
            ];
        }

        return response()->json([
            'total_unread' => count($notifications),
            'notifications' => array_values($notifications),
        ]);
    }
}
