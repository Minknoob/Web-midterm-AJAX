<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        // Previous Node versions stored demo prices as 100,000–999,000 VND-like values.
        // Only rows clearly created by the realtime demo are normalized; seeded products are untouched.
        DB::table('products')
            ->where('description', 'Automatically added demo product')
            ->where('price', '>=', 1000)
            ->update(['price' => DB::raw('ROUND(price / 1000, 2)')]);
    }

    public function down(): void
    {
        // Intentionally irreversible: converted demo prices are valid USD values and should remain so.
    }
};
