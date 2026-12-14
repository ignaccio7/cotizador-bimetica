<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@bimetica.bo'],
            [
                'name' => 'Admin Bimetica',
                'password' => bcrypt('password'),
                'role' => User::ROLE_ADMIN,
            ]
        );

        User::updateOrCreate(
            ['email' => 'nestorignaciorg@gmail.com'],
            [
                'name' => 'Nestor Rojas',
                'password' => bcrypt('password'),
                'role' => User::ROLE_SELLER,
            ]
        );

        $this->call([
            ServiceSeeder::class,
            VariableSeeder::class,
            FormulaSeeder::class,
            ParameterSeeder::class,
            SettingSeeder::class,
            ContractTemplateSeeder::class,
        ]);
    }
}
