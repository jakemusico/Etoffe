<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\User;
use App\Models\Profile;

return new class extends Migration
{
    public function up(): void
    {
        // Find all users who do not have a profile record
        $usersWithoutProfile = User::doesntHave('profile')->get();

        foreach ($usersWithoutProfile as $user) {
            // Create a basic profile using their email as a fallback name
            $emailParts = explode('@', $user->email);
            $name = ucwords(str_replace(['.', '_', '-'], ' ', $emailParts[0]));
            
            Profile::create([
                'user_id'    => $user->user_id,
                'first_name' => $name,
                'last_name'  => '(User)',
                'phone'      => '',
            ]);
        }
    }

    public function down(): void
    {
        // No reverse needed
    }
};
