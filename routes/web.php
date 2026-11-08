<?php

use App\Http\Controllers\CarwashController as Carwash;
use Illuminate\Support\Facades\Route;

Route::prefix('api')->group(function () {
    Route::get('/business', [Carwash::class, 'business']);
    Route::get('/slots', [Carwash::class, 'slots'])->middleware('throttle:120,1');
    Route::get('/session', [Carwash::class, 'session']);

    Route::middleware('throttle:8,1')->group(function () {
        Route::post('/login', [Carwash::class, 'login']);
        Route::post('/register', [Carwash::class, 'register']);
        Route::post('/forgot-password', [Carwash::class, 'forgotPassword']);
        Route::post('/reset-password', [Carwash::class, 'resetPassword']);
    });

    Route::middleware(['auth', 'throttle:120,1'])->group(function () {
        Route::post('/logout', [Carwash::class, 'logout']);
        Route::get('/reservations', [Carwash::class, 'reservations']);
        Route::post('/reservations', [Carwash::class, 'reserve']);
        Route::post('/reservations/check-in', [Carwash::class, 'checkIn']);
        Route::patch('/reservations/{id}', [Carwash::class, 'reservationStatus'])->whereNumber('id');
        Route::get('/attendance', [Carwash::class, 'attendance']);
        Route::post('/attendance', [Carwash::class, 'clock']);
        Route::get('/employees', [Carwash::class, 'employees']);
        Route::post('/employees', [Carwash::class, 'addEmployee']);
        Route::get('/services', [Carwash::class, 'services']);
        Route::post('/services', [Carwash::class, 'saveService']);
        Route::patch('/services/{id}', [Carwash::class, 'saveService'])->whereNumber('id');
        Route::get('/sales', [Carwash::class, 'sales']);
        Route::post('/sales', [Carwash::class, 'recordSale']);
        Route::patch('/business', [Carwash::class, 'updateBusiness']);
        Route::patch('/profile', [Carwash::class, 'profile']);
        Route::patch('/profile/theme', [Carwash::class, 'theme']);
        Route::put('/password', [Carwash::class, 'password']);
    });
});

Route::view('/', 'carwash');
Route::view('/login', 'carwash')->name('login');
Route::view('/reset-password/{token}', 'carwash')->name('password.reset');
Route::view('/portal', 'carwash');
Route::view('/book', 'carwash');
