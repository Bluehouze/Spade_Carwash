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

        $meta = is_array($profile['user_metadata'] ?? null) ? $profile['user_metadata'] : [];
        $name = trim((string) ($meta['full_name'] ?? $meta['name'] ?? strstr($email, '@', true)));
        if (!$this->loginOrCreateGoogleCustomer($request, $email, $name)) {
            throw ValidationException::withMessages(['email' => 'Staff and administrators must sign in on the Admin & Staff website.']);
        }

        return $this->sessionPayload($request);
    }

    public function googleRedirect(Request $request)
    {
        abort_if($this->isAdminSite($request), 404);

        $clientId = trim((string) config('services.google.client_id'));
        $clientSecret = trim((string) config('services.google.client_secret'));
        if ($clientId === '' || $clientSecret === '') {
            return redirect('/login?google_error='.urlencode('Google sign-in is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your server environment.'));
        }

        $state = Str::random(40);
        $next = $this->safeInternalRedirect((string) $request->query('next', '/portal'));
        $request->session()->put([
            'google_oauth_state' => $state,
            'google_oauth_next' => $next,
        ]);

        $authorizeUrl = 'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query([
            'client_id' => $clientId,
            'redirect_uri' => $this->googleRedirectUri(),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'prompt' => 'select_account',
        ]);

        return redirect()->away($authorizeUrl);
    }

    public function googleCallback(Request $request)
    {
        abort_if($this->isAdminSite($request), 404);

        // Preserve Option 1 (Supabase hash fragment) SPA pass-through when called without OAuth query params.
        if (!$request->has('code') && !$request->has('error') && !$request->has('state')) {
            return view('customer');
        }

        $fail = fn (string $message) => redirect('/login?google_error='.urlencode($message));
        $expectedState = (string) $request->session()->pull('google_oauth_state', '');
        $next = $this->safeInternalRedirect((string) $request->session()->pull('google_oauth_next', '/portal'));

        if ($request->filled('error')) {
            return $fail('Google sign-in was cancelled or denied. Please try again.');
        }

        $code = (string) $request->query('code', '');
        $state = (string) $request->query('state', '');
        if ($code === '' || $expectedState === '' || !hash_equals($expectedState, $state)) {
            return $fail('Google sign-in session expired. Please try again.');
        }

        $clientId = trim((string) config('services.google.client_id'));
        $clientSecret = trim((string) config('services.google.client_secret'));
        if ($clientId === '' || $clientSecret === '') {
            return $fail('Google sign-in is not configured yet.');
        }

        $tokenResponse = Http::asForm()->timeout(10)->post('https://oauth2.googleapis.com/token', [
            'code' => $code,
            'client_id' => $clientId,
            'client_secret' => $clientSecret,
            'redirect_uri' => $this->googleRedirectUri(),
            'grant_type' => 'authorization_code',
        ]);
        $accessToken = (string) ($tokenResponse->json('access_token') ?? '');
        if (!$tokenResponse->successful() || $accessToken === '') {
            return $fail('Google sign-in could not be completed. Please try again.');
        }

        $profileResponse = Http::timeout(10)
            ->withToken($accessToken)
            ->get('https://openidconnect.googleapis.com/v1/userinfo');
        if (!$profileResponse->successful()) {
            return $fail('Google sign-in could not verify your account. Please try again.');
        }

        $profile = $profileResponse->json();
        $email = strtolower(trim((string) ($profile['email'] ?? '')));
        $verified = filter_var($profile['email_verified'] ?? false, FILTER_VALIDATE_BOOL);
        if ($email === '' || !$verified) {
            return $fail('Your Google account email must be verified to sign in.');
        }

        $name = trim((string) ($profile['name'] ?? $profile['given_name'] ?? strstr($email, '@', true)));
        if (!$this->loginOrCreateGoogleCustomer($request, $email, $name)) {
            return $fail('Staff and administrators must sign in on the Admin & Staff website.');
        }

        return redirect($next);
    }

    private function isAdminSite(Request $request): bool
    {
        return (config('app.site') ?: ($request->getPort() === 8001 ? 'admin' : 'customer')) === 'admin';
    }

    private function safeInternalRedirect(string $target): string
    {
        if (str_starts_with($target, '/') && !str_starts_with($target, '//') && !str_contains($target, "\n") && !str_contains($target, "\r")) {
            return $target;
        }

        return '/portal';
    }

    private function googleRedirectUri(): string
    {
        return trim((string) config('services.google.redirect')) ?: url('/auth/google/callback');
    }

    private function loginOrCreateGoogleCustomer(Request $request, string $email, string $displayName): ?User
    {
        $user = User::where('email', $email)->first();
        if ($user) {
            if ($user->role !== 'customer') {
                return null;
            }
        } else {
            $user = new User([
                'name' => Str::limit($displayName !== '' ? $displayName : 'Customer', 100, ''),
                'email' => $email,
                'password' => Str::random(32),
            ]);
            $user->role = 'customer';
            $user->email_verified_at = now();
            $user->save();
        }

        Auth::login($user);
        $request->session()->regenerate();

        return $user;
    }
}
