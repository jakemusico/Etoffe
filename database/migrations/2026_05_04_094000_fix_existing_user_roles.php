<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\User;
use App\Models\Role;

return new class extends Migration
{
    public function up(): void
    {
        // Ensure roles exist first
        Role::firstOrCreate(['role_id' => 1], ['role_name' => 'Admin']);
        Role::firstOrCreate(['role_id' => 2], ['role_name' => 'User']);

        // Update existing users
        // Set user_id 1 to Admin
        User::where('user_id', 1)->update(['role_id' => 1]);
        
        // Set all other NULL roles to User (role_id 2)
        User::whereNull('role_id')->update(['role_id' => 2]);
    }

    public function down(): void
    {
        // No reverse needed for data fix
    }
};
