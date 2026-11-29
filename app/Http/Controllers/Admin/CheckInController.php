<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Staff and admins scan a customer's booking QR code to record their arrival.
 */
class CheckInController extends Controller
{
    public function store(Request $request)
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
}
