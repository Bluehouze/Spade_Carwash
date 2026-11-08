<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('wash_services', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->string('description', 500);
            $table->decimal('price', 10, 2);
            $table->boolean('is_visible')->default(true);
        });
        DB::table('wash_services')->insert([
            ['name' => 'Express Wash', 'price' => 180, 'description' => 'A thorough exterior wash, wheel rinse, and hand dry.'],
            ['name' => 'Inside & Out', 'price' => 350, 'description' => 'Our express wash plus an interior vacuum and dashboard wipe.'],
            ['name' => 'Signature Wash', 'price' => 550, 'description' => 'An inside-and-out clean with tire dressing and spray wax.'],
        ]);
        Schema::table('reservations', function (Blueprint $table) {
            $table->decimal('service_price', 10, 2)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropColumn('service_price');
        });
        Schema::dropIfExists('wash_services');
    }
};
