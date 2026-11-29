<?php

namespace App\Http\Controllers;

use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Reservation listing and status changes used by both portals.
 * Customers only see and cancel their own bookings; staff and admins see every booking.
 */
class ReservationController extends Controller
{
    public function index(Request $request)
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

    public function updateStatus(Request $request, int $id)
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
}
