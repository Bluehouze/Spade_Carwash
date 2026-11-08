<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration {
    public function up(): void
    {
        DB::statement('DROP INDEX reservations_active_slot');
        Schema::table('reservations', function (Blueprint $table) {
            $table->json('service_items')->nullable();
            $table->string('check_in_token', 40)->nullable()->unique();
            $table->timestamp('checked_in_at')->nullable();
            $table->foreignId('checked_in_by')->nullable()->constrained('users')->nullOnDelete();
        });
        $this->restoreActiveSlotIndex();

        DB::table('reservations')->where('status', 'confirmed')->where('date', '>=', now()->toDateString())
            ->eachById(function ($row) {
                DB::table('reservations')->where('id', $row->id)->update(['check_in_token' => Str::random(40)]);
            });
    }

    public function down(): void
    {
        DB::statement('DROP INDEX reservations_active_slot');
        Schema::table('reservations', function (Blueprint $table) {
            $table->dropConstrainedForeignId('checked_in_by');
            $table->dropUnique(['check_in_token']);
            $table->dropColumn(['service_items', 'check_in_token', 'checked_in_at']);
        });
        $this->restoreActiveSlotIndex();
    }

    private function restoreActiveSlotIndex(): void
    {
        DB::statement("CREATE UNIQUE INDEX reservations_active_slot ON reservations (date, slot) WHERE status <> 'cancelled'");
    }
};
