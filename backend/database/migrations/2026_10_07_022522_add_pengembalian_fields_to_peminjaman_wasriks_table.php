<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('peminjaman_wasriks', function (Blueprint $table) {
            if (! Schema::hasColumn('peminjaman_wasriks', 'foto_kembali')) {
                $table->longText('foto_kembali')->nullable()->after('kondisi_kembali');
            }
            if (! Schema::hasColumn('peminjaman_wasriks', 'tanggal_pengajuan_kembali')) {
                $table->dateTime('tanggal_pengajuan_kembali')->nullable()->after('foto_kembali');
            }
            if (! Schema::hasColumn('peminjaman_wasriks', 'catatan_kembali')) {
                $table->text('catatan_kembali')->nullable()->after('tanggal_pengajuan_kembali');
            }
            if (! Schema::hasColumn('peminjaman_wasriks', 'catatan_approval_kembali')) {
                $table->text('catatan_approval_kembali')->nullable()->after('catatan_kembali');
            }
            if (! Schema::hasColumn('peminjaman_wasriks', 'approved_kembali_by')) {
                $table->string('approved_kembali_by')->nullable()->after('catatan_approval_kembali');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('peminjaman_wasriks', function (Blueprint $table) {
            $columns = [
                'foto_kembali',
                'tanggal_pengajuan_kembali',
                'catatan_kembali',
                'catatan_approval_kembali',
                'approved_kembali_by',
            ];

            foreach ($columns as $column) {
                if (Schema::hasColumn('peminjaman_wasriks', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
