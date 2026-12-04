<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApi
{
    /**
     * Validasi token Sanctum dari header Authorization: Bearer <token>.
     * Jika token tidak ada atau tidak valid, kembalikan 401.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $bearerToken = $request->bearerToken();

        if (! $bearerToken) {
            return response()->json(['message' => 'Token tidak ditemukan. Silakan login terlebih dahulu.'], 401);
        }

        $accessToken = PersonalAccessToken::findToken($bearerToken);

        if (! $accessToken || ! $accessToken->tokenable) {
            return response()->json(['message' => 'Token tidak valid atau sudah kadaluarsa.'], 401);
        }

        // Periksa masa kedaluwarsa token Sanctum jika disetel
        $expiration = config('sanctum.expiration');
        if ($expiration && $accessToken->created_at && $accessToken->created_at->lte(now()->subMinutes($expiration))) {
            return response()->json(['message' => 'Token telah kadaluarsa. Silakan login kembali.'], 401);
        }

        if ($accessToken->expires_at && $accessToken->expires_at->isPast()) {
            return response()->json(['message' => 'Token telah kadaluarsa. Silakan login kembali.'], 401);
        }

        // Pasang user dengan accessToken ke request agar bisa dipakai controller via $request->user()
        $user = $accessToken->tokenable->withAccessToken($accessToken);
        $request->setUserResolver(fn () => $user);

        return $next($request);
    }
}
