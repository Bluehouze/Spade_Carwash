<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('role')->default('customer');
        });
        Schema::create('business_settings', function (Blueprint $table) {
            $table->id();
            foreach (['name', 'tagline', 'address', 'phone', 'accent'] as $field) {
                $table->string($field);
            }
            $table->unsignedTinyInteger('opens');
            $table->unsignedTinyInteger('closes');
        });
        DB::table('business_settings')->insert([
            'id' => 1, 'name' => 'Shine Bay', 'tagline' => 'A fresh start for every drive.',
            'address' => 'Quezon City, Metro Manila', 'phone' => '0917 555 0142',
            'accent' => '#0b715a', 'opens' => 8, 'closes' => 18,
        ]);

        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained();
            $table->date('date');
            $table->time('slot');
            $table->string('service');
            $table->string('vehicle', 80);
            $table->string('status')->default('confirmed');
            $table->timestamps();
        });
        DB::statement("CREATE UNIQUE INDEX reservations_active_slot ON reservations (date, slot) WHERE status <> 'cancelled'");

        Schema::create('attendance', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained();
            $table->date('date');
            $table->timestamp('clock_in');
            $table->timestamp('clock_out')->nullable();
            $table->unique(['user_id', 'date']);
        });
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reservation_id')->nullable()->unique()->constrained();
            $table->foreignId('user_id')->constrained();
            $table->string('description');
            $table->decimal('amount', 10, 2);
            $table->string('method');
            $table->timestamp('recorded_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sales');
        Schema::dropIfExists('attendance');
        Schema::dropIfExists('reservations');
        Schema::dropIfExists('business_settings');
        Schema::table('users', fn (Blueprint $table) => $table->dropColumn('role'));
    }
};
