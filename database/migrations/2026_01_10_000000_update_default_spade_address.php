<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('business_settings')
            ->where('id', 1)
            ->where('address', 'Quezon City, Metro Manila')
            ->update([
                'address' => 'Pangasinan-Nueva Vizcaya Rd, Carmay East, Rosales, Pangasinan',
            ]);
    }

    public function down(): void
    {
        DB::table('business_settings')
            ->where('id', 1)
            ->where('address', 'Pangasinan-Nueva Vizcaya Rd, Carmay East, Rosales, Pangasinan')
            ->update([
                'address' => 'Quezon City, Metro Manila',
            ]);
    }
};
