<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Admins manage the wash and add-on menu shown to customers.
 */
class ServiceController extends Controller
{
    public function index(Request $request)
    {
        $this->allow($request, 'admin');
        return DB::table('wash_services')->orderBy('id')->get();
    }

    public function save(Request $request, ?int $id = null)
    {
        $this->allow($request, 'admin');
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('wash_services')->ignore($id)],
            'description' => 'required|string|max:500',
            'price' => 'required|numeric|decimal:0,2|min:0.01|max:99999999.99',
            'is_visible' => 'required|boolean',
            'kind' => 'sometimes|required|in:wash,addon',
        ]);
        $data['is_visible'] = $request->boolean('is_visible');

        try {
            if ($id === null) {
                DB::table('wash_services')->insert($data);
            } else {
                abort_unless(DB::table('wash_services')->where('id', $id)->update($data), 404);
            }
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['name' => 'A service with that name already exists.']);
        }

        return response()->json(['message' => $id === null ? 'Service added.' : 'Service updated.'], $id === null ? 201 : 200);
    }
}
