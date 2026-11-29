<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Abort with a 403 unless the signed-in user has one of the given roles.
     */
    protected function allow(Request $request, string ...$roles): void
    {
        abort_unless(in_array($request->user()->role, $roles, true), 403);
    }

    /**
     * The signed-in account and a fresh CSRF token, as sent to the browser.
     */
    protected function sessionPayload(Request $request): array
    {
        return ['user' => $this->account($request->user()), 'token' => csrf_token()];
    }

    /**
     * Validate the request and create an account with the given role.
     */
    protected function createUser(Request $request, string $role): User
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

    private function account(?User $user): ?array
    {
        return $user ? $user->only('id', 'name', 'email', 'role') + [
            'theme' => $user->theme ?? 'light',
            'primary_color' => $user->primary_color,
        ] : null;
    }
}
