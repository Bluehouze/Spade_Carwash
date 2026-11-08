<?php

use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Validator;

Artisan::command('carwash:admin', function () {
    $data = Validator::make([
        'name' => $this->ask('Administrator name'),
        'email' => strtolower(trim((string) $this->ask('Email address'))),
        'password' => $this->secret('Password (at least 12 characters)'),
    ], [
        'name' => 'required|string|max:100',
        'email' => 'required|email|max:255|unique:users,email',
        'password' => 'required|string|min:12|max:72',
    ])->validate();

    $admin = new User($data);
    $admin->role = 'admin';
    $admin->save();
    $this->info('Administrator created.');
})->purpose('Create a car wash administrator');
