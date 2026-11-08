<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const DEFAULTS = [
        'name' => ['Tideway', 'Spade'],
        'tagline' => ['A cleaner car. A brighter day.', 'A sharp clean. A better drive.'],
        'accent' => ['#087a9b', '#c9162b'],
    ];

    public function up(): void
    {
        foreach (self::DEFAULTS as $field => [$previous, $current]) {
            DB::table('business_settings')->where('id', 1)->where($field, $previous)->update([$field => $current]);
        }
    }

    public function down(): void
    {
        foreach (self::DEFAULTS as $field => [$previous, $current]) {
            DB::table('business_settings')->where('id', 1)->where($field, $current)->update([$field => $previous]);
        }
    }
};
