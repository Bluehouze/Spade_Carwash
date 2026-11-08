<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('wash_services', function (Blueprint $table) {
            $table->string('kind', 12)->default('wash');
        });

        DB::table('wash_services')->insertOrIgnore([
            ['name' => 'Hand Wax', 'description' => 'A hand-applied wax finish for extra shine.', 'price' => 100, 'kind' => 'addon'],
            ['name' => 'Protective Coating', 'description' => 'A spray sealant for extra paint protection.', 'price' => 250, 'kind' => 'addon'],
        ]);
    }

    public function down(): void
    {
        Schema::table('wash_services', function (Blueprint $table) {
            $table->dropColumn('kind');
        });
    }
};
