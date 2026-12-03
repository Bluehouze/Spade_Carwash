<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Sign-in, sign-up, and password recovery shared by customers, staff, and admins.
 */
class AuthController extends Controller
{
    public function session(Request $request)
    {
        return $this->sessionPayload($request);
    }

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email|max:255',
            'password' => 'required|string|max:255',
            'portal' => 'nullable|in:customer,admin',
        ]);
        $credentials = [
            'email' => strtolower($data['email']),
            'password' => $data['password'],
        ];

        if (!Auth::attempt($credentials)) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        $role = $request->user()->role;
        $portal = $data['portal'] ?? null;
        if ($portal === 'customer' && $role !== 'customer') {
            Auth::logout();
            throw ValidationException::withMessages(['email' => 'Staff and administrators must sign in on the Admin & Staff website.']);
        }
        if ($portal === 'admin' && !in_array($role, ['admin', 'staff'], true)) {
            Auth::logout();
            throw ValidationException::withMessages(['email' => 'This website is for staff and administrators only.']);
        }

        $request->session()->regenerate();
        return $this->sessionPayload($request);
    }

    public function register(Request $request)
    {
        abort_if($request->user(), 409, 'Sign out before creating an account.');
        Auth::login($this->createUser($request, 'customer'));
        $request->session()->regenerate();
        return $this->sessionPayload($request);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return $this->sessionPayload($request);
    }

    public function forgotPassword(Request $request)
    {
        $data = $request->validate(['email' => 'required|email|max:255']);
        Password::sendResetLink(['email' => strtolower($data['email'])]);
        return ['message' => 'If this email belongs to an account, a reset link has been sent.'];
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email|max:255', 'token' => 'required|string',
            'password' => 'required|string|min:12|max:72|confirmed',
        ]);
        $data['email'] = strtolower($data['email']);
        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            DB::table('sessions')->where('user_id', $user->id)->delete();
        });
        if ($status !== Password::PasswordReset) {
            throw ValidationException::withMessages(['email' => __($status)]);
        }
        return ['message' => 'Password reset. You can now log in.'];
    }

    public function google(Request $request)
    {
        $data = $request->validate(['access_token' => 'required|string|max:4096']);
        $supabaseUrl = rtrim((string) config('services.supabase.url'), '/');
        $publishableKey = (string) config('services.supabase.publishable_key');

        if ($supabaseUrl === '' || $publishableKey === '') {
            throw ValidationException::withMessages(['email' => 'Google sign-in is not configured yet.']);
        }

        $response = Http::timeout(10)
            ->withHeaders([
                'apikey' => $publishableKey,
                'Authorization' => 'Bearer '.$data['access_token'],
            ])
            ->get($supabaseUrl.'/auth/v1/user');

        if (!$response->successful()) {
            throw ValidationException::withMessages(['email' => 'Google sign-in could not be verified. Please try again.']);
        }

        $profile = $response->json();
        $email = strtolower(trim((string) ($profile['email'] ?? '')));
        $verified = !empty($profile['email_confirmed_at']) || !empty($profile['confirmed_at']);
        if ($email === '' || !$verified) {
            throw ValidationException::withMessages(['email' => 'Your Google account email must be verified to sign in.']);
        }

        $user = User::where('email', $email)->first();
        if ($user) {
            if ($user->role !== 'customer') {
                throw ValidationException::withMessages(['email' => 'Staff and administrators must sign in on the Admin & Staff website.']);
            }
        } else {
            $meta = is_array($profile['user_metadata'] ?? null) ? $profile['user_metadata'] : [];
            $name = trim((string) ($meta['full_name'] ?? $meta['name'] ?? strstr($email, '@', true)));
            $user = new User([
                'name' => Str::limit($name !== '' ? $name : 'Customer', 100, ''),
                'email' => $email,
                'password' => Str::random(32),
            ]);
            $user->role = 'customer';
            $user->email_verified_at = now();
            $user->save();
        }

        Auth::login($user);
        $request->session()->regenerate();
        return $this->sessionPayload($request);
    }
}
