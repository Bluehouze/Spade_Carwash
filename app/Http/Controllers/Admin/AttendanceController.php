<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Staff clock in and out; admins review everyone's attendance.
 */
class AttendanceController extends Controller
{
    public function index(Request $request)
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
}
