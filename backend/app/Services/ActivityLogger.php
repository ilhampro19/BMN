<?php

namespace App\Services;

use App\Models\ActivityLog;
use Illuminate\Support\Facades\Request;

class ActivityLogger
{
    /**
     * Catat aktivitas audit secara aman
     */
    public static function log(string $action, string $module, string $description, ?array $properties = null): ?ActivityLog
    {
        try {
            $user = auth()->user();

            return ActivityLog::create([
                'user_id' => $user?->id,
                'user_name' => $user?->name ?? 'Sistem',
                'role' => $user?->role ?? 'system',
                'action' => strtoupper($action),
                'module' => $module,
                'description' => $description,
                'ip_address' => Request::ip(),
                'user_agent' => Request::userAgent(),
                'properties' => $properties,
            ]);
        } catch (\Throwable $e) {
            // Jangan memutus proses utama jika logging audit gagal
            report($e);

            return null;
        }
    }
}
