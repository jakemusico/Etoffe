<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('cart_items', function (Blueprint $table) {
            if (Schema::hasColumn('cart_items', 'product_id')) {
                $table->dropForeign(['product_id']);
                $table->dropColumn('product_id');
            }
            if (!Schema::hasColumn('cart_items', 'inventory_id')) {
                $table->unsignedBigInteger('inventory_id')->nullable()->after('cart_id');
                $table->foreign('inventory_id')->references('inventory_id')->on('inventories')->onDelete('cascade');
            }
        });

        Schema::table('order_items', function (Blueprint $table) {
            if (Schema::hasColumn('order_items', 'product_id')) {
                $table->dropForeign(['product_id']);
                $table->dropColumn('product_id');
            }
            if (!Schema::hasColumn('order_items', 'inventory_id')) {
                $table->unsignedBigInteger('inventory_id')->nullable()->after('order_id');
                $table->foreign('inventory_id')->references('inventory_id')->on('inventories')->onDelete('cascade');
            }
            if (Schema::hasColumn('order_items', 'price') && !Schema::hasColumn('order_items', 'price_at_purchase')) {
                $table->renameColumn('price', 'price_at_purchase');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropForeign(['inventory_id']);
            $table->dropColumn('inventory_id');
            $table->foreignId('product_id')->after('cart_id')->constrained('products')->onDelete('cascade');
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropForeign(['inventory_id']);
            $table->dropColumn('inventory_id');
            $table->foreignId('product_id')->after('order_id')->constrained('products')->onDelete('cascade');
            $table->renameColumn('price_at_purchase', 'price');
        });
    }
};
