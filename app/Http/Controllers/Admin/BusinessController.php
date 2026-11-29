<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Admins edit the business details shown on the public website.
 */
class BusinessController extends Controller
{
    public function update(Request $request)
    {
        $this->allow($request, 'admin');
        $data = $request->validate([
            'name' => 'required|string|max:80', 'tagline' => 'required|string|max:140',
            'address' => 'required|string|max:255', 'phone' => 'required|string|max:40',
            'accent' => ['required', 'regex:/^#[0-9a-fA-F]{6}$/'],
            'opens' => 'required|integer|min:0|max:23', 'closes' => 'required|integer|min:1|max:24|gt:opens',
        ]);
        DB::table('business_settings')->where('id', 1)->update($data);
        return ['message' => 'Website settings saved.'];
    }
}
