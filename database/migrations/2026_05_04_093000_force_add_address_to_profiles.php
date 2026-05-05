<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('profiles') && !Schema::hasColumn('profiles', 'address')) {
            Schema::table('profiles', function (Blueprint $table) {
                $table->text('address')->nullable()->after('phone');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('profiles', 'address')) {
            Schema::table('profiles', function (Blueprint $table) {
                $table->dropColumn('address');
            });
        }
    }
};
