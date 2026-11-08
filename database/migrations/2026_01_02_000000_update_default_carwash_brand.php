<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    private const ORIGINAL = [
        'name' => 'Shine Bay',
        'tagline' => 'A fresh start for every drive.',
        'accent' => '#0b715a',
    ];

    private const TIDEWAY = [
        'name' => 'Tideway',
        'tagline' => 'A cleaner car. A brighter day.',
        'accent' => '#087a9b',
    ];

    public function up(): void
    {
        $this->replaceDefaults(self::ORIGINAL, self::TIDEWAY);
    }

    public function down(): void
    {
        $this->replaceDefaults(self::TIDEWAY, self::ORIGINAL);
    }

    private function replaceDefaults(array $previous, array $next): void
    {
        foreach ($previous as $field => $value) {
            DB::table('business_settings')->where('id', 1)->where($field, $value)->update([$field => $next[$field]]);
        }
    }
};
