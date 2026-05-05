<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        Role::updateOrCreate(['role_id' => 1], ['role_name' => 'Admin', 'is_active' => true]);
        Role::updateOrCreate(['role_id' => 2], ['role_name' => 'User', 'is_active' => true]);
    }
}
