<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Carbon\CarbonImmutable;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Admins review monthly sales and record new transactions.
 */
class SalesController extends Controller
{
    public function index(Request $request)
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

    public function store(Request $request)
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
}
