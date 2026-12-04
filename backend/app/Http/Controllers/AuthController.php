<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        // Auto-provision demo account if not exists
        if (! $user && $request->password === 'password123') {
            $demoAccounts = [
                'admin.bmn@kemendagri.go.id' => [
                    'name' => 'Admin BMN Itjen',
                    'role' => 'admin',
                    'unit_kerja' => 'Subbag BMN & Rumah Tangga',
                ],
                'operator.irwil1@kemendagri.go.id' => [
                    'name' => 'Operator TU Irwil I',
                    'role' => 'operator',
                    'unit_kerja' => 'Inspektorat Wilayah I',
                ],
                'staf.budi@kemendagri.go.id' => [
                    'name' => 'Budi Santoso, S.Sos (Staf Pelaksana)',
                    'role' => 'staf',
                    'unit_kerja' => 'Bagian Umum & Kepegawaian',
                ],
                'irjen@kemendagri.go.id' => [
                    'name' => 'Inspektur Jenderal Kemendagri',
                    'role' => 'pimpinan',
                    'unit_kerja' => 'Pimpinan Itjen',
                ],
            ];

            if (isset($demoAccounts[$request->email])) {
                $acc = $demoAccounts[$request->email];
                $user = User::create([
                    'name' => $acc['name'],
                    'email' => $request->email,
                    'password' => Hash::make('password123'),
                    'role' => $acc['role'],
                    'unit_kerja' => $acc['unit_kerja'],
                ]);
            }
        }

        $isValid = false;
        if ($user && Hash::check($request->password, $user->password)) {
            $isValid = true;
        }

        if (! $isValid) {
            return response()->json([
                'message' => 'Email atau password salah.',
            ], 401);
        }

        // Hapus token lama milik user ini (opsional: satu sesi per user)
        $user->tokens()->delete();

        // Buat token Sanctum yang tersimpan di database
        $token = $user->createToken('bmn-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                '_id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role ?? 'admin',
                'unit_kerja' => $user->unit_kerja ?? 'Inspektorat Jenderal',
                'photo' => $user->photo,
                'photo_url' => $user->photo ? asset('storage/'.$user->photo) : null,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        // Hapus token yang sedang dipakai
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Berhasil logout.']);
    }

    public function verifyPassword(Request $request)
    {
        $request->validate([
            'password' => 'required|string',
        ]);

        $user = $request->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (Hash::check($request->password, $user->password)) {
            return response()->json(['valid' => true, 'message' => 'Password terverifikasi.']);
        }

        return response()->json(['valid' => false, 'message' => 'Password akun yang Anda masukkan salah.'], 422);
    }
}
