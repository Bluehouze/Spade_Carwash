<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('business_settings')->where('id', 1)->where('accent', '#c9162b')->update(['accent' => '#3459d1']);
    }

    public function down(): void
    {
        DB::table('business_settings')->where('id', 1)->where('accent', '#3459d1')->update(['accent' => '#c9162b']);
    }
};
