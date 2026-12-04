<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Admin;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\Customer;
use App\Http\Controllers\ReservationController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    // Public website (customer side)
    Route::get('/business', [Customer\BookingController::class, 'business']);
    Route::get('/slots', [Customer\BookingController::class, 'slots'])->middleware('throttle:120,1');

    // Authentication (shared)
    Route::get('/session', [AuthController::class, 'session']);
    Route::middleware('throttle:8,1')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/auth/google', [AuthController::class, 'google']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    Route::middleware(['auth', 'throttle:120,1'])->group(function () {
        // Shared by every signed-in role
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/reservations', [ReservationController::class, 'index']);
        Route::patch('/reservations/{id}', [ReservationController::class, 'updateStatus'])->whereNumber('id');
        Route::patch('/profile', [AccountController::class, 'profile']);
        Route::patch('/profile/theme', [AccountController::class, 'theme']);
        Route::put('/password', [AccountController::class, 'password']);

        // Customer
        Route::post('/reservations', [Customer\BookingController::class, 'reserve']);

        // Admin and staff
        Route::post('/reservations/check-in', [Admin\CheckInController::class, 'store']);
        Route::get('/attendance', [Admin\AttendanceController::class, 'index']);
        Route::post('/attendance', [Admin\AttendanceController::class, 'clock']);
        Route::get('/employees', [Admin\EmployeeController::class, 'index']);
        Route::post('/employees', [Admin\EmployeeController::class, 'store']);
        Route::get('/services', [Admin\ServiceController::class, 'index']);
        Route::post('/services', [Admin\ServiceController::class, 'save']);
        Route::patch('/services/{id}', [Admin\ServiceController::class, 'save'])->whereNumber('id');
        Route::get('/sales', [Admin\SalesController::class, 'index']);
        Route::post('/sales', [Admin\SalesController::class, 'store']);
        Route::patch('/business', [Admin\BusinessController::class, 'update']);
    });
});

$siteView = fn (Request $request) => view(
    (config('app.site') ?: ($request->getPort() === 8001 ? 'admin' : 'customer')) === 'admin'
        ? 'admin'
        : 'customer'
);

Route::get('/', $siteView);
Route::get('/login', $siteView)->name('login');
Route::get('/reset-password/{token}', $siteView)->name('password.reset');
Route::get('/portal', $siteView);
Route::get('/book', $siteView);
Route::get('/terms', $siteView);
Route::get('/auth/google/redirect', [AuthController::class, 'googleRedirect'])->middleware('throttle:20,1');
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback'])->middleware('throttle:20,1');
