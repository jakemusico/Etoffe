<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\User;
use App\Models\Product;
use App\Models\Inventory;
use App\Models\Address;
use Illuminate\Database\Seeder;

class TestOrderSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::where('email', 'user@etoffe.com')->first();
        if (!$user) return;

        $address = Address::firstOrCreate([
            'user_id' => $user->user_id,
            'address' => '123 Test St, Test City',
            'recipient_name' => 'Test User',
            'recipient_phone' => '09123456789',
            'is_default' => true
        ]);

        $inventory = Inventory::first();

        $order = Order::create([
            'user_id' => $user->user_id,
            'address_id' => $address->id,
            'subtotal' => 500,
            'shipping_fee' => 50,
            'total_amount' => 550,
            'status' => 'pending',
            'payment_method' => 'cod',
            'payment_status' => 'pending',
            'recipient_name' => 'Test User',
            'recipient_phone' => '09123456789',
            'delivery_address' => '123 Test St, Test City'
        ]);

        $order->items()->create([
            'inventory_id' => $inventory->inventory_id,
            'quantity' => 1,
            'price_at_purchase' => 500
        ]);
    }
}
