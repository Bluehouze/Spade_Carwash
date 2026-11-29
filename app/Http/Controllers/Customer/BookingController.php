<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Public website data, live availability, and customer bookings.
 */
class BookingController extends Controller
{
    public function business()
    {
        return [
            'settings' => DB::table('business_settings')->find(1),
            'services' => DB::table('wash_services')->where('is_visible', true)->orderBy('id')
                ->get(['id', 'name', 'description', 'price', 'kind']),
            'today' => now()->toDateString(),
        ];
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
        $open = array_values(array_diff($this->times($date, $settings), $reserved));

        if (!$request->boolean('all')) {
            return ['slots' => $open];
        }

        $schedule = [];
        for ($hour = $settings->opens; $hour < $settings->closes; $hour++) {
            $slot = sprintf('%02d:00', $hour);
            $isReserved = in_array($slot, $reserved, true);
            $isFuture = CarbonImmutable::parse("$date $slot")->isFuture();
            $status = $isReserved ? 'booked' : ($isFuture ? 'available' : 'past');
            $schedule[] = [
                'slot' => $slot,
                'status' => $status,
                'available' => $status === 'available',
            ];
        }

        return ['slots' => $open, 'schedule' => $schedule];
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
}
