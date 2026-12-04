<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CarwashTest extends TestCase
{
    use RefreshDatabase;

    private function account(string $role): User
    {
        return User::factory()->create(['role' => $role]);
    }

    public function test_bookings_control_live_availability_and_respect_ownership(): void
    {
        $date = now()->addDay()->toDateString();
        $booking = ['date' => $date, 'slot' => '08:00', 'service' => 'Express Wash', 'vehicle' => 'ABC 123'];
        $customer = $this->account('customer');
        $this->getJson('/api/slots?date='.$date)->assertOk()->assertJsonFragment(['08:00']);
        $this->actingAs($customer)->postJson('/api/reservations', $booking)->assertCreated();
        $id = $this->getJson('/api/reservations')->assertJsonCount(1)->json('0.id');
        $this->getJson('/api/slots?date='.$date)->assertJsonMissing(['08:00']);
        $this->getJson('/api/slots?date='.$date.'&all=1')->assertOk()
            ->assertJsonFragment(['slot' => '08:00', 'status' => 'booked', 'available' => false])
            ->assertJsonFragment(['slot' => '09:00', 'status' => 'available', 'available' => true]);

        $this->actingAs($this->account('customer'))->getJson('/api/reservations')->assertJsonCount(0);
        $this->postJson('/api/reservations', $booking)->assertUnprocessable();
        $this->patchJson('/api/reservations/'.$id, ['status' => 'cancelled'])->assertNotFound();
        $this->actingAs($this->account('staff'))->getJson('/api/reservations')->assertJsonPath('0.customer', $customer->name);
        $this->patchJson('/api/reservations/'.$id, ['status' => 'completed'])->assertForbidden();

        $this->actingAs($customer)->patchJson('/api/reservations/'.$id, ['status' => 'cancelled'])->assertOk();
        $this->getJson('/api/slots?date='.$date)->assertJsonFragment(['08:00']);
        $this->postJson('/api/reservations', $booking)->assertCreated();
    }

    public function test_staff_can_clock_once_and_admin_can_review_attendance_and_record_sales(): void
    {
        $admin = $this->account('admin');
        $this->actingAs($admin)->postJson('/api/employees', [
            'name' => 'Wash attendant', 'email' => 'staff@example.com', 'password' => 'temporary-password',
        ])->assertOk();
        $staff = User::where('email', 'staff@example.com')->firstOrFail();
        $this->assertSame('staff', $staff->role);
        $this->actingAs($staff)->postJson('/api/attendance', ['action' => 'in'])->assertOk();
        $this->postJson('/api/attendance', ['action' => 'in'])->assertConflict();
        $this->postJson('/api/attendance', ['action' => 'out'])->assertOk();
        $this->postJson('/api/attendance', ['action' => 'out'])->assertConflict();
        $this->getJson('/api/sales')->assertForbidden();

        $this->actingAs($admin)->getJson('/api/attendance')->assertJsonPath('0.name', $staff->name);
        $this->postJson('/api/sales', ['description' => 'Walk-in wash', 'amount' => 180, 'method' => 'Cash'])->assertOk();
        $result = $this->getJson('/api/sales')->assertOk()->assertJsonPath('transactions.0.method', 'Cash');
        $this->assertEquals(180, $result->json('total'));
    }

    public function test_service_visibility_and_price_apply_to_new_bookings_only(): void
    {
        $admin = $this->account('admin');
        $customer = $this->account('customer');
        $service = ['name' => 'Quick Rinse', 'description' => 'An exterior rinse.', 'price' => '120.50', 'is_visible' => '1'];

        $this->actingAs($this->account('staff'))->postJson('/api/services', $service)->assertForbidden();
        $this->actingAs($admin)->postJson('/api/services', $service)->assertCreated();
        $id = $this->getJson('/api/business')->assertJsonCount(6, 'services')->json('services.5.id');

        $booking = [
            'date' => now()->addDay()->toDateString(), 'slot' => '08:00', 'vehicle' => 'ABC 123',
            'service_id' => $id, 'service_price' => '120.50',
        ];
        $this->actingAs($customer)->postJson('/api/reservations', $booking)->assertCreated();
        $this->assertDatabaseHas('reservations', ['service' => 'Quick Rinse', 'service_price' => 120.50]);

        $this->actingAs($admin)->patchJson('/api/services/'.$id, array_replace($service, ['price' => '150.00']))->assertOk();
        $booking['slot'] = '09:00';
        $this->actingAs($customer)->postJson('/api/reservations', $booking)->assertUnprocessable()->assertJsonValidationErrors('service');

        $this->actingAs($admin)->patchJson('/api/services/'.$id, array_replace($service, [
            'name' => 'Express Rinse', 'is_visible' => '0',
        ]))->assertOk();
        $this->getJson('/api/business')->assertJsonCount(5, 'services')->assertJsonMissing(['name' => 'Express Rinse']);
        $this->actingAs($customer)->postJson('/api/reservations', $booking)->assertUnprocessable()->assertJsonValidationErrors('service');
        $this->getJson('/api/reservations')->assertJsonPath('0.service', 'Quick Rinse');
        $this->assertDatabaseHas('reservations', ['service' => 'Quick Rinse', 'service_price' => 120.50]);
    }

    public function test_booking_one_wash_with_add_ons_and_scanning_an_arrival(): void
    {
        $this->travelTo(now()->startOfDay()->addHours(7));
        $customer = $this->account('customer');
        $staff = $this->account('staff');
        $admin = $this->account('admin');
        $services = collect($this->getJson('/api/business')->json('services'));
        $washes = $services->where('kind', 'wash')->pluck('id')->all();
        $extras = $services->where('kind', 'addon')->pluck('id')->all();
        $booking = [
            'date' => now()->toDateString(), 'slot' => '09:00', 'vehicle' => 'ABC 123',
            'service_ids' => [$washes[0], ...$extras], 'service_price' => '530.00',
        ];
        $this->actingAs($customer)->postJson('/api/reservations', array_replace($booking, [
            'service_ids' => [$washes[0], $washes[0]],
        ]))->assertUnprocessable()->assertJsonValidationErrors('service_ids.1');
        $this->postJson('/api/reservations', array_replace($booking, ['service_ids' => $washes]))
            ->assertUnprocessable()->assertJsonValidationErrors('service');
        $this->postJson('/api/reservations', array_replace($booking, ['service_ids' => $extras]))
            ->assertUnprocessable()->assertJsonValidationErrors('service');
        $reservation = $this->postJson('/api/reservations', $booking)->assertCreated()->json('reservation');
        $code = ['code' => 'SPADE:'.$reservation['check_in_token']];
        $this->assertDatabaseHas('reservations', ['id' => $reservation['id'], 'service_price' => 530]);
        $this->getJson('/api/reservations')->assertJsonPath('0.service_items.1.name', 'Hand Wax')
            ->assertJsonPath('0.check_in_token', $reservation['check_in_token']);
        $this->postJson('/api/reservations/check-in', $code)->assertForbidden();

        $this->actingAs($staff)->getJson('/api/reservations')->assertJsonMissingPath('0.check_in_token');
        $this->postJson('/api/reservations/check-in', ['code' => 'SPADE:'.str_repeat('Z', 40)])->assertNotFound();
        $this->postJson('/api/reservations/check-in', $code)->assertOk()->assertJsonPath('message', 'Customer checked in.');
        $arrival = $this->getJson('/api/reservations')->assertJsonPath('0.checked_in_by', $staff->id)->json('0.checked_in_at');
        $this->assertNotNull($arrival);
        $this->travel(5)->minutes();
        $this->actingAs($admin)->postJson('/api/reservations/check-in', $code)->assertOk()
            ->assertJsonPath('message', 'Customer is already checked in.');
        $this->getJson('/api/reservations')->assertJsonPath('0.checked_in_at', $arrival)
            ->assertJsonPath('0.checked_in_by', $staff->id);
        $this->actingAs($customer)->patchJson('/api/reservations/'.$reservation['id'], ['status' => 'cancelled'])->assertForbidden();

        $future = $this->postJson('/api/reservations', array_replace($booking, [
            'date' => now()->addDay()->toDateString(),
        ]))->assertCreated()->json('reservation');
        $this->actingAs($admin)->postJson('/api/reservations/check-in', ['code' => 'SPADE:'.$future['check_in_token']])
            ->assertConflict()->assertJsonPath('message', 'This booking is for '.now()->addDay()->format('F j, Y').'. Check-in is available anytime on that date.');

        $late = $this->actingAs($customer)->postJson('/api/reservations', array_replace($booking, [
            'slot' => '10:00',
        ]))->assertCreated()->json('reservation');
        $this->travelTo(now()->startOfDay()->addHours(19));
        $this->getJson('/api/reservations?month='.now()->format('Y-m'))
            ->assertJsonPath('1.check_in_token', $late['check_in_token']);
        $this->actingAs($admin)->postJson('/api/reservations/check-in', ['code' => 'SPADE:'.$late['check_in_token']])
            ->assertOk()->assertJsonPath('message', 'Customer checked in.');
        $this->assertDatabaseHas('reservations', [
            'id' => $late['id'], 'checked_in_at' => now()->toDateTimeString(),
        ]);
    }

    public function test_theme_defaults_to_light_and_is_saved_per_account(): void
    {
        $admin = $this->account('admin');
        $staff = $this->account('staff');

        $this->patchJson('/api/profile/theme', ['theme' => 'dark'])->assertUnauthorized();
        $this->actingAs($admin)->getJson('/api/session')->assertJsonPath('user.theme', 'light');
        $this->patchJson('/api/profile/theme', ['theme' => 'invalid'])->assertUnprocessable();
        $this->patchJson('/api/profile/theme', ['theme' => 'dark'])->assertOk()->assertJsonPath('theme', 'dark');
        $this->actingAs($staff)->getJson('/api/session')->assertJsonPath('user.theme', 'light');
        $this->patchJson('/api/profile/theme', ['theme' => 'comfort'])->assertOk();
        $this->actingAs($admin->fresh())->getJson('/api/session')->assertJsonPath('user.theme', 'dark');
        $this->actingAs($staff->fresh())->getJson('/api/session')->assertJsonPath('user.theme', 'comfort');
    }

    public function test_primary_color_is_validated_saved_per_account_and_can_be_reset(): void
    {
        $customer = User::factory()->create();
        $otherCustomer = User::factory()->create();

        $this->actingAs($customer)->getJson('/api/session')->assertJsonPath('user.primary_color', null);
        $this->patchJson('/api/profile/theme', ['primary_color' => 'red'])->assertUnprocessable();
        $this->patchJson('/api/profile/theme', ['primary_color' => '#b03090'])->assertOk();
        $this->patchJson('/api/profile/theme', ['theme' => 'dark'])->assertOk();

        $this->actingAs($otherCustomer)->getJson('/api/session')->assertJsonPath('user.primary_color', null);
        $this->actingAs($customer->fresh())->getJson('/api/session')
            ->assertJsonPath('user.primary_color', '#b03090')->assertJsonPath('user.theme', 'dark');

        $this->patchJson('/api/profile/theme', ['primary_color' => null])->assertOk();
        $this->actingAs($customer->fresh())->getJson('/api/session')
            ->assertJsonPath('user.primary_color', null)->assertJsonPath('user.theme', 'dark');
    }

    public function test_registration_ignores_supplied_role_and_password_reset_allows_login(): void
    {
        Notification::fake();
        $this->postJson('/api/register', [
            'name' => 'Customer', 'email' => 'CUSTOMER@example.com', 'password' => 'original-password', 'role' => 'admin',
        ])->assertOk()->assertJsonPath('user.role', 'customer');
        $this->postJson('/api/logout')->assertOk();
        $this->postJson('/api/forgot-password', ['email' => 'customer@example.com'])->assertOk();
        $user = User::where('email', 'customer@example.com')->firstOrFail();
        $token = Notification::sent($user, ResetPassword::class)->sole()->token;
        $this->postJson('/api/reset-password', [
            'token' => $token, 'email' => $user->email, 'password' => 'updated-password', 'password_confirmation' => 'updated-password',
        ])->assertOk();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'updated-password'])
            ->assertOk()->assertJsonPath('user.role', 'customer');
    }

    public function test_customer_and_admin_websites_enforce_role_specific_login(): void
    {
        $customer = User::factory()->create(['role' => 'customer', 'password' => 'secret-password']);
        $staff = User::factory()->create(['role' => 'staff', 'password' => 'secret-password']);
        $admin = User::factory()->create(['role' => 'admin', 'password' => 'secret-password']);

        $this->postJson('/api/login', ['email' => $staff->email, 'password' => 'secret-password', 'portal' => 'customer'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/api/login', ['email' => $customer->email, 'password' => 'secret-password', 'portal' => 'admin'])
            ->assertUnprocessable()->assertJsonValidationErrors('email');

        $this->postJson('/api/login', ['email' => $customer->email, 'password' => 'secret-password', 'portal' => 'customer'])
            ->assertOk()->assertJsonPath('user.role', 'customer');
        $this->postJson('/api/logout')->assertOk();

        $this->postJson('/api/login', ['email' => $admin->email, 'password' => 'secret-password', 'portal' => 'admin'])
            ->assertOk()->assertJsonPath('user.role', 'admin');
    }

    public function test_google_login_via_supabase_creates_customer_and_blocks_staff(): void
    {
        Http::fake([
            '*/auth/v1/user' => Http::sequence()
                ->push([
                    'email' => 'Driver@gmail.com',
                    'email_confirmed_at' => now()->toIso8601String(),
                    'user_metadata' => ['full_name' => 'Alex Driver'],
                ], 200)
                ->push([
                    'email' => 'staff@gmail.com',
                    'email_confirmed_at' => now()->toIso8601String(),
                    'user_metadata' => ['full_name' => 'Team Member'],
                ], 200),
        ]);

        $this->postJson('/api/auth/google', ['access_token' => 'valid-token'])
            ->assertOk()
            ->assertJsonPath('user.email', 'driver@gmail.com')
            ->assertJsonPath('user.name', 'Alex Driver')
            ->assertJsonPath('user.role', 'customer');

        $this->postJson('/api/logout')->assertOk();

        User::factory()->create(['email' => 'staff@gmail.com', 'role' => 'staff']);
        $this->postJson('/api/auth/google', ['access_token' => 'staff-token'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_direct_google_oauth_creates_customer_blocks_staff_and_validates_state(): void
    {
        config([
            'app.site' => 'customer',
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'https://spade-carwash.onrender.com/auth/google/callback',
        ]);

        $redirect = $this->get('/auth/google/redirect?next=/book');
        $redirect->assertRedirect();
        $location = (string) $redirect->headers->get('Location');
        $this->assertStringStartsWith('https://accounts.google.com/o/oauth2/v2/auth?', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $params);
        $this->assertSame('test-client-id', $params['client_id'] ?? null);
        $this->assertSame('openid email profile', $params['scope'] ?? null);
        $this->assertNotEmpty($params['state'] ?? null);

        $this->get('/auth/google/callback?code=abc&state=wrong-state')
            ->assertRedirectContains('/login?google_error=');
        $this->assertGuest();

        Http::fake([
            'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'google-access-token'], 200),
            'https://openidconnect.googleapis.com/v1/userinfo' => Http::sequence()
                ->push([
                    'email' => 'Customer.Direct@gmail.com',
                    'email_verified' => true,
                    'name' => 'Jamie Customer',
                ], 200)
                ->push([
                    'email' => 'staff-direct@gmail.com',
                    'email_verified' => true,
                    'name' => 'Staff Member',
                ], 200),
        ]);

        $freshRedirect = $this->get('/auth/google/redirect?next=/book');
        parse_str((string) parse_url((string) $freshRedirect->headers->get('Location'), PHP_URL_QUERY), $freshParams);

        $this->get('/auth/google/callback?code=valid-code&state='.$freshParams['state'])
            ->assertRedirect('/book');
        $this->assertAuthenticated();

        $customer = User::where('email', 'customer.direct@gmail.com')->first();
        $this->assertNotNull($customer);
        $this->assertSame('customer', $customer->role);
        $this->assertSame('Jamie Customer', $customer->name);
        $this->assertNotNull($customer->email_verified_at);

        $this->postJson('/api/logout')->assertOk();

        User::factory()->create(['email' => 'staff-direct@gmail.com', 'role' => 'staff']);
        $staffRedirect = $this->get('/auth/google/redirect');
        parse_str((string) parse_url((string) $staffRedirect->headers->get('Location'), PHP_URL_QUERY), $staffParams);

        $this->get('/auth/google/callback?code=staff-code&state='.$staffParams['state'])
            ->assertRedirectContains('/login?google_error=');
        $this->assertGuest();

        config(['app.site' => 'admin']);
        $this->get('/auth/google/redirect')->assertNotFound();
        $this->get('/auth/google/callback')->assertNotFound();
    }
}
