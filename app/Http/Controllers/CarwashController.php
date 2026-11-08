<?php

namespace App\Http\Controllers;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CarwashController extends Controller
{
    private function account(?User $user): ?array
    {
        return $user ? $user->only('id', 'name', 'email', 'role') + [
            'theme' => $user->theme ?? 'light',
            'primary_color' => $user->primary_color,
        ] : null;
    }

    private function allow(Request $request, string ...$roles): void
    {
        abort_unless(in_array($request->user()->role, $roles, true), 403);
    }

    public function business()
    {
        return [
            'settings' => DB::table('business_settings')->find(1),
            'services' => DB::table('wash_services')->where('is_visible', true)->orderBy('id')
                ->get(['id', 'name', 'description', 'price', 'kind']),
            'today' => now()->toDateString(),
        ];
    }

    public function services(Request $request)
    {
        $this->allow($request, 'admin');
        return DB::table('wash_services')->orderBy('id')->get();
    }

    public function saveService(Request $request, ?int $id = null)
    {
        $this->allow($request, 'admin');
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('wash_services')->ignore($id)],
            'description' => 'required|string|max:500',
            'price' => 'required|numeric|decimal:0,2|min:0.01|max:99999999.99',
            'is_visible' => 'required|boolean',
            'kind' => 'sometimes|required|in:wash,addon',
        ]);
        $data['is_visible'] = $request->boolean('is_visible');

        try {
            if ($id === null) {
                DB::table('wash_services')->insert($data);
            } else {
                abort_unless(DB::table('wash_services')->where('id', $id)->update($data), 404);
            }
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'A service with that name already exists.']);
        }

        return response()->json(['message' => $id === null ? 'Service added.' : 'Service updated.'], $id === null ? 201 : 200);
    }

    public function session(Request $request)
    {
        return ['user' => $this->account($request->user()), 'token' => csrf_token()];
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email|max:255', 'password' => 'required|string|max:255']);
        $data['email'] = strtolower($data['email']);

        if (!Auth::attempt($data)) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        $request->session()->regenerate();
        return $this->session($request);
    }

    private function createUser(Request $request, string $role): User
    {
        $request->merge(['email' => strtolower((string) $request->input('email'))]);
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users',
            'password' => 'required|string|min:12|max:72',
        ]);
        $user = new User($data);
        $user->role = $role;
        $user->save();
        return $user;
    }

    public function register(Request $request)
    {
        abort_if($request->user(), 409, 'Sign out before creating an account.');
        Auth::login($this->createUser($request, 'customer'));
        $request->session()->regenerate();
        return $this->session($request);
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return $this->session($request);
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

    private function times(string $date, object $settings): array
    {
        $times = [];
        for ($hour = $settings->opens; $hour < $settings->closes; $hour++) {
            $slot = sprintf('%02d:00', $hour);
            if (CarbonImmutable::parse("$date $slot")->isFuture()) {
                $times[] = $slot;
            }
        }
        return $times;
    }

    public function slots(Request $request)
    {
        $date = $request->validate(['date' => 'required|date_format:Y-m-d'])['date'];
        $settings = DB::table('business_settings')->find(1);
        $reserved = DB::table('reservations')->where('date', $date)
            ->where('status', '<>', 'cancelled')->pluck('slot')
            ->map(fn ($slot) => substr($slot, 0, 5))->all();
        return ['slots' => array_values(array_diff($this->times($date, $settings), $reserved))];
    }

    public function reserve(Request $request)
    {
        $this->allow($request, 'customer');
        $data = $request->validate([
            'date' => 'required|date_format:Y-m-d|after_or_equal:today|before_or_equal:'.now()->addDays(90)->toDateString(),
            'slot' => 'required|date_format:H:i', 'vehicle' => 'required|string|max:80',
            'service' => 'required_without_all:service_id,service_ids|nullable|string|max:100',
            'service_id' => 'nullable|integer|min:1',
            'service_ids' => 'sometimes|required|array|min:1|max:50',
            'service_ids.*' => 'required|integer|min:1|distinct',
            'service_price' => 'sometimes|required|numeric|decimal:0,2|min:0.01|max:99999999.99',
        ]);
        try {
            $reservation = DB::transaction(function () use ($request, $data) {
                $settings = DB::table('business_settings')->lockForUpdate()->find(1);
                if (!in_array($data['slot'], $this->times($data['date'], $settings), true)) {
                    throw ValidationException::withMessages(['slot' => 'Choose an available time during business hours.']);
                }
                $ids = $data['service_ids'] ?? (isset($data['service_id']) ? [$data['service_id']] : []);
                $services = DB::table('wash_services')->where('is_visible', true);
                if ($ids) {
                    $services->whereIn('id', $ids);
                } else {
                    $services->where('name', $data['service']);
                }
                $items = $services->orderBy('id')->lockForUpdate()->get(['id', 'name', 'price', 'kind']);
                if ($items->count() !== max(1, count($ids))) {
                    throw ValidationException::withMessages(['service' => 'A selected service is no longer available. Refresh to see the current menu.']);
                }
                $washes = $items->where('kind', 'wash');
                if ($washes->count() !== 1) {
                    throw ValidationException::withMessages(['service' => 'Choose exactly one main wash before adding extras.']);
                }
                $wash = $washes->first();
                $items = $items->where('kind', 'addon')->values()->prepend($wash);
                $totalCents = $items->sum(fn ($item) => (int) round($item->price * 100));
                if ($totalCents > 9999999999) {
                    throw ValidationException::withMessages(['service' => 'Choose fewer services to stay within the booking limit.']);
                }
                if (isset($data['service_price']) && (int) round($data['service_price'] * 100) !== $totalCents) {
                    throw ValidationException::withMessages(['service' => 'The total price has changed. Refresh to see the current prices.']);
                }
                $token = Str::random(40);
                $id = DB::table('reservations')->insertGetId([
                    'date' => $data['date'], 'slot' => $data['slot'], 'vehicle' => $data['vehicle'],
                    'service' => $wash->name,
                    'service_items' => $items->toJson(), 'service_price' => $totalCents / 100,
                    'check_in_token' => $token,
                    'user_id' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
                ]);
                return ['id' => $id, 'check_in_token' => $token, 'date' => $data['date'], 'slot' => $data['slot']];
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['slot' => 'Someone booked that time. Choose another slot.']);
        }
        return response()->json(['message' => 'Reservation confirmed.', 'reservation' => $reservation], 201);
    }

    public function checkIn(Request $request)
    {
        $this->allow($request, 'staff', 'admin');
        $token = $request->validate(['code' => 'required|string|regex:/^SPADE:[A-Za-z0-9]{40}$/'])['code'];

        return DB::transaction(function () use ($request, $token) {
            $row = DB::table('reservations')->where('check_in_token', substr($token, 6))->lockForUpdate()->first();
            abort_unless($row, 404, 'No reservation matches this check-in code.');
            abort_if($row->status === 'cancelled', 409, 'This reservation was cancelled.');
            if ($row->date !== now()->toDateString()) {
                $reservationDate = CarbonImmutable::parse($row->date)->format('F j, Y');
                abort(409, "This booking is for {$reservationDate}. Check-in is available anytime on that date.");
            }

            if ($row->checked_in_at) {
                return ['message' => 'Customer is already checked in.', 'date' => $row->date];
            }
            abort_unless($row->status === 'confirmed', 409, 'This reservation is already complete.');
            DB::table('reservations')->where('id', $row->id)->update([
                'checked_in_at' => now(), 'checked_in_by' => $request->user()->id, 'updated_at' => now(),
            ]);

            return ['message' => 'Customer checked in.', 'date' => $row->date];
        });
    }

    public function reservations(Request $request)
    {
        $data = $request->validate(['month' => 'nullable|date_format:Y-m']);
        $query = DB::table('reservations')->join('users', 'users.id', '=', 'reservations.user_id')
            ->select('reservations.*', 'users.name as customer')->orderBy('date')->orderBy('slot');
        $isCustomer = $request->user()->role === 'customer';
        if ($isCustomer) {
            $query->where('user_id', $request->user()->id);
        }
        if (!empty($data['month'])) {
            $first = CarbonImmutable::parse($data['month'].'-01');
            $query->whereBetween('date', [$first->toDateString(), $first->endOfMonth()->toDateString()]);
        }
        return $query->get()->map(function ($row) use ($isCustomer) {
            $row->service_items = $row->service_items ? json_decode($row->service_items, true, flags: JSON_THROW_ON_ERROR) : [];
            if (!$isCustomer || $row->status !== 'confirmed' || $row->checked_in_at) {
                unset($row->check_in_token);
            }
            return $row;
        });
    }

    public function reservationStatus(Request $request, int $id)
    {
        $this->allow($request, 'admin', 'customer');
        $data = $request->validate(['status' => 'required|in:cancelled,completed']);
        $user = $request->user();

        DB::transaction(function () use ($id, $data, $user) {
            $row = DB::table('reservations')->lockForUpdate()->find($id);
            abort_unless($row && ($user->role === 'admin' || $row->user_id == $user->id), 404);
            abort_unless($row->status === 'confirmed', 409, 'This reservation has already been updated.');
            if ($user->role === 'customer') {
                abort_unless(!$row->checked_in_at && $data['status'] === 'cancelled' && CarbonImmutable::parse($row->date.' '.$row->slot)->isFuture(), 403);
            }
            DB::table('reservations')->where('id', $id)->update($data + ['updated_at' => now()]);
        });
        return ['message' => 'Reservation updated.'];
    }

    public function attendance(Request $request)
    {
        $this->allow($request, 'admin', 'staff');
        $data = $request->validate(['month' => 'nullable|date_format:Y-m']);
        $month = CarbonImmutable::parse(($data['month'] ?? now()->format('Y-m')).'-01');
        $query = DB::table('attendance')->join('users', 'users.id', '=', 'attendance.user_id')
            ->select('attendance.*', 'users.name')->orderByDesc('date')->orderBy('name')
            ->whereBetween('date', [$month->toDateString(), $month->endOfMonth()->toDateString()]);
        if ($request->user()->role === 'staff') {
            $query->where('user_id', $request->user()->id);
        }
        return $query->get();
    }

    public function clock(Request $request)
    {
        $this->allow($request, 'staff');
        $action = $request->validate(['action' => 'required|in:in,out'])['action'];
        $now = now();
        $key = ['user_id' => $request->user()->id, 'date' => $now->toDateString()];
        if ($action === 'in') {
            $updated = DB::table('attendance')->insertOrIgnore($key + ['clock_in' => $now]);
        } else {
            $updated = DB::table('attendance')->where($key)->whereNull('clock_out')->update(['clock_out' => $now]);
        }
        abort_unless($updated, 409, 'This attendance action is unavailable. Refresh to see your current status.');
        return ['message' => $action === 'in' ? 'Clocked in.' : 'Clocked out.'];
    }

    public function employees(Request $request)
    {
        $this->allow($request, 'admin');
        return User::where('role', 'staff')->orderBy('name')->get(['id', 'name', 'email', 'created_at']);
    }

    public function addEmployee(Request $request)
    {
        $this->allow($request, 'admin');
        $this->createUser($request, 'staff');
        return ['message' => 'Employee account created.'];
    }

    public function sales(Request $request)
    {
        $this->allow($request, 'admin');
        $data = $request->validate(['month' => 'nullable|date_format:Y-m']);
        $month = CarbonImmutable::parse(($data['month'] ?? now()->format('Y-m')).'-01');
        $query = DB::table('sales')->where('recorded_at', '>=', $month)
            ->where('recorded_at', '<', $month->addMonth());
        return [
            'total' => (clone $query)->sum('amount'),
            'transactions' => $query->join('users', 'users.id', '=', 'sales.user_id')
                ->select('sales.*', 'users.name as cashier')->orderByDesc('sales.id')->get(),
        ];
    }

    public function recordSale(Request $request)
    {
        $this->allow($request, 'admin');
        $data = $request->validate([
            'reservation_id' => 'nullable|integer|exists:reservations,id',
            'description' => 'required|string|max:255',
            'amount' => 'required|numeric|min:0.01|max:99999999.99|decimal:0,2',
            'method' => 'required|in:Cash,Card,E-wallet',
        ]);

        try {
            DB::transaction(function () use ($request, $data) {
                if (!empty($data['reservation_id'])) {
                    $row = DB::table('reservations')->lockForUpdate()->find($data['reservation_id']);
                    abort_unless($row && $row->status === 'completed', 422, 'Choose a completed reservation.');
                }
                DB::table('sales')->insert($data + ['user_id' => $request->user()->id, 'recorded_at' => now()]);
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['reservation_id' => 'This reservation already has a recorded sale.']);
        }
        return ['message' => 'Sale recorded.'];
    }

    public function updateBusiness(Request $request)
    {
        $this->allow($request, 'admin');
        $data = $request->validate([
            'name' => 'required|string|max:80', 'tagline' => 'required|string|max:140',
            'address' => 'required|string|max:255', 'phone' => 'required|string|max:40',
            'accent' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'opens' => 'required|integer|min:0|max:23', 'closes' => 'required|integer|min:1|max:24|gt:opens',
        ]);
        DB::table('business_settings')->where('id', 1)->update($data);
        return ['message' => 'Website settings saved.'];
    }

    public function profile(Request $request)
    {
        $user = $request->user();
        $request->merge(['email' => strtolower((string) $request->input('email'))]);
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'current_password' => 'required|current_password',
        ]);
        $user->update(collect($data)->only('name', 'email')->all());
        return $this->session($request) + ['message' => 'Profile updated.'];
    }

    public function theme(Request $request)
    {
        $data = $request->validate([
            'theme' => [Rule::requiredIf($request->missing('primary_color')), 'in:light,dark,comfort,system'],
            'primary_color' => ['nullable', 'regex:/\A#[0-9a-fA-F]{6}\z/'],
        ]);
        $request->user()->forceFill($data)->save();

        return $data;
    }

    public function password(Request $request)
    {
        $data = $request->validate([
            'current_password' => 'required|current_password',
            'password' => 'required|string|min:12|max:72|confirmed',
        ]);
        $user = $request->user();
        $user->forceFill(['password' => $data['password'], 'remember_token' => Str::random(60)])->save();
        DB::table('sessions')->where('user_id', $user->id)->where('id', '<>', $request->session()->getId())->delete();
        $request->session()->regenerate();
        return $this->session($request) + ['message' => 'Password updated.'];
    }
}
