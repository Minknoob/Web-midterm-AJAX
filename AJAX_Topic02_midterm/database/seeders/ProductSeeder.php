<?php

namespace Database\Seeders;

use Faker\Factory as Faker;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ProductSeeder extends Seeder
{
    private const TOTAL = 10000;
    private const CHUNK = 1000;

    public function run(): void
    {
        $faker = Faker::create();
        $faker->seed(503073); // fixed seed: every machine generates the same dataset

        $types = [
            'Laptop' => 'Electronics', 'Phone' => 'Electronics', 'Tablet' => 'Electronics',
            'Monitor' => 'Electronics', 'Keyboard' => 'Accessories', 'Mouse' => 'Accessories',
            'Headphone' => 'Audio', 'Speaker' => 'Audio', 'Camera' => 'Photo', 'Watch' => 'Wearables',
        ];
        $models = ['Pro', 'Air', 'Max', 'Mini', 'Ultra', 'Lite', 'Plus', 'Go'];

        DB::table('products')->truncate();

        for ($i = 0; $i < self::TOTAL / self::CHUNK; $i++) {
            $chunk = [];
            for ($j = 0; $j < self::CHUNK; $j++) {
                $type = $faker->randomElement(array_keys($types));
                $chunk[] = [
                    'name'        => sprintf('%s %s %s %d', $faker->company(), $type, $faker->randomElement($models), $faker->numberBetween(1, 99)),
                    'category'    => $types[$type],
                    'price'       => $faker->randomFloat(2, 5, 3000),
                    'description' => $faker->sentence(14),
                    'created_at'  => now(),
                ];
            }
            DB::table('products')->insert($chunk); // one chunk = 1,000 rows
        }
    }
}
