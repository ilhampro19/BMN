<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ApiAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_request_is_rejected(): void
    {
        $response = $this->getJson('/api/item');

        $response->assertStatus(401)
            ->assertJson([
                'message' => 'Token tidak ditemukan. Silakan login terlebih dahulu.',
            ]);
    }

    public function test_request_with_invalid_token_is_rejected(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer invalid-token-12345')
            ->getJson('/api/item');

        $response->assertStatus(401)
            ->assertJson([
                'message' => 'Token tidak valid atau sudah kadaluarsa.',
            ]);
    }

    public function test_successful_login_returns_token_and_grants_access(): void
    {
        $user = User::create([
            'name' => 'Admin Test',
            'email' => 'admin.test@kemendagri.go.id',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'unit_kerja' => 'Subbag BMN',
        ]);

        $loginResponse = $this->postJson('/api/users/login', [
            'email' => 'admin.test@kemendagri.go.id',
            'password' => 'password123',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJsonStructure([
                'token',
                'user' => ['id', 'name', 'email', 'role', 'unit_kerja'],
            ]);

        $token = $loginResponse->json('token');

        // Request ke protected endpoint dengan Bearer token
        $protectedResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/item');

        $protectedResponse->assertStatus(200);
    }

    public function test_logout_revokes_token(): void
    {
        $user = User::create([
            'name' => 'Operator Test',
            'email' => 'operator.test@kemendagri.go.id',
            'password' => Hash::make('password123'),
            'role' => 'operator',
            'unit_kerja' => 'Wilayah I',
        ]);

        $loginResponse = $this->postJson('/api/users/login', [
            'email' => 'operator.test@kemendagri.go.id',
            'password' => 'password123',
        ]);

        $token = $loginResponse->json('token');

        // Logout
        $logoutResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/users/logout');

        $logoutResponse->assertStatus(200)
            ->assertJson(['message' => 'Berhasil logout.']);

        // Mengakses protected endpoint dengan token yang sudah dicabut harus 401
        $retryResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/item');

        $retryResponse->assertStatus(401);
    }
}
