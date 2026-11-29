<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/**
 * Profile, appearance, and password settings available to every signed-in role.
 */
class AccountController extends Controller
{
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
        return $this->sessionPayload($request) + ['message' => 'Profile updated.'];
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
        return $this->sessionPayload($request) + ['message' => 'Password updated.'];
    }
}
