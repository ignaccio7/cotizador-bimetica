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
            ['username' => 'admin'],
            [
                'name' => 'Admin Bimetica',
                'email' => 'admin@bimetica.bo',
                'password' => bcrypt('password'),
                'role' => User::ROLE_ADMIN,
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['username' => 'nestor'],
            [
                'name' => 'Nestor Rojas',
                'email' => 'nestorignaciorg@gmail.com',
                'password' => bcrypt('password'),
                'role' => User::ROLE_SELLER,
                'email_verified_at' => now(),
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
