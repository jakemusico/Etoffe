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
        Schema::create('inventories', function (Blueprint $table) {
            $table->id('inventory_id');
            $table->foreignId('product_id')->constrained('products')->onDelete('cascade');
            $table->unsignedBigInteger('size_id')->nullable();
            $table->unsignedBigInteger('color_id')->nullable();
            $table->decimal('price', 10, 2)->comment('Variant-specific price');
            $table->integer('stock_quantity')->default(0);
            $table->string('sku')->unique();
            $table->string('variant_image')->nullable();
            $table->timestamps();

            $table->foreign('size_id')->references('size_id')->on('sizes')->onDelete('set null');
            $table->foreign('color_id')->references('color_id')->on('colors')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('inventories');
    }
};
