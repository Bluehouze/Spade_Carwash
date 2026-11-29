<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Admins manage staff accounts.
 */
class EmployeeController extends Controller
{
    public function index(Request $request)
    {
        $this->allow($request, 'admin');
        return User::where('role', 'staff')->orderBy('name')->get(['id', 'name', 'email', 'created_at']);
    }

    public function store(Request $request)
    {
        $this->allow($request, 'admin');
        $this->createUser($request, 'staff');
        return ['message' => 'Employee account created.'];
    }
}
