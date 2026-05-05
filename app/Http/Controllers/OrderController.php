<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function checkout(Request $request)
    {
        $user = $request->user();

        if ($user->role === 'admin') {
            return response()->json(['message' => 'Admins cannot place orders'], 403);
        }

        $cart = Cart::where('user_id', $user->id)->first();

        if (!$cart || $cart->items()->count() === 0) {
            return response()->json(['message' => 'Your cart is empty'], 400);
        }

        $cart->load('items.inventory.product.category', 'items.inventory.size', 'items.inventory.color');

        // Support selective checkout
        $selectedIds = $request->input('selected_items', []);
        $items = $cart->items;
        if (!empty($selectedIds)) {
            $items = $items->filter(fn($i) => in_array($i->id, $selectedIds));
        }

        if ($items->isEmpty()) {
            return response()->json(['message' => 'No items selected'], 400);
        }

        // Compute total
        $totalPrice = 0;
        foreach ($items as $item) {
            $price = $item->inventory->price ?? $item->inventory->product->price ?? 0;
            $totalPrice += $price * $item->quantity;
        }

        // Add shipping fee
        $shippingFee = $request->input('shipping_fee', 0);
        $totalPrice += $shippingFee;

        // Apply Discount
        $discountAmount = 0;
        $discountId = $request->input('discount_id');
        if ($discountId) {
            $discount = \App\Models\Discount::find($discountId);
            if ($discount) {
                if ($discount->discount_type === 'percentage') {
                    $discountAmount = ($totalPrice - $shippingFee) * ($discount->value / 100);
                } else {
                    $discountAmount = $discount->value;
                }
                $totalPrice = max(0, $totalPrice - $discountAmount);
            }
        }

        $receiptPath = null;
        if ($request->hasFile('receipt')) {
            $receiptPath = $request->file('receipt')->store('receipts', 'public');
        }

        $paymentStatus = $request->paymentMethod === 'gcash' ? 'pending' : 'verified';

        $order = Order::create([
            'user_id'          => $user->user_id,
            'address_id'       => $request->address_id,
            'recipient_name'   => $request->recipient_name,
            'recipient_phone'  => $request->recipient_phone,
            'delivery_address' => $request->address,
            'payment_method'   => $request->paymentMethod,
            'payment_receipt'  => $receiptPath,
            'payment_status'   => $paymentStatus,
            'subtotal'         => $totalPrice - $shippingFee + $discountAmount,
            'discount_total'   => $discountAmount,
            'shipping_fee'     => $shippingFee,
            'total_amount'     => $totalPrice,
            'status'           => 'pending',
        ]);

        // Create Payment record
        $pm = \App\Models\PaymentMethod::where('method_name', 'LIKE', $request->paymentMethod)->first();
        \App\Models\Payment::create([
            'order_id'    => $order->order_id,
            'method_id'   => $pm ? $pm->method_id : null,
            'amount'      => $totalPrice,
            'status'      => $paymentStatus,
            'paid_at'     => $paymentStatus === 'verified' ? now() : null,
        ]);

        if ($discountId) {
            \App\Models\OrderDiscount::create([
                'order_id' => $order->order_id,
                'discount_id' => $discountId
            ]);
        }

        // Create Shipping record if courier is provided
        if ($request->has('courier_id')) {
            \App\Models\Shipping::create([
                'order_id' => $order->order_id,
                'courier_id' => $request->courier_id,
                'shipping_status' => 'pending'
            ]);
        }

        foreach ($items as $item) {
            $inventory = $item->inventory;
            $price     = $inventory->price ?? $inventory->product->price ?? 0;

            OrderItem::create([
                'order_id'     => $order->order_id,
                'inventory_id' => $inventory->inventory_id,
                'quantity'     => $item->quantity,
                'price_at_purchase' => $price,
            ]);

            // Decrement inventory stock
            $inventory->decrement('stock_quantity', $item->quantity);
        }

        // Remove only checked-out items
        $cart->items()->whereIn('id', $items->pluck('id'))->delete();

        // Notify User
        \App\Models\Notification::create([
            'user_id' => $user->id,
            'title'   => 'Order Placed',
            'message' => "Order #{$order->order_id} has been placed successfully.",
            'type'    => 'success',
            'data'    => ['order_id' => $order->order_id]
        ]);

        // Notify Admins
        $admins = \App\Models\User::where('role_id', 1)->get();
        foreach ($admins as $admin) {
            \App\Models\Notification::create([
                'user_id' => $admin->user_id,
                'title'   => 'New Order Received',
                'message' => "Order #{$order->order_id} was placed by {$request->recipient_name}.",
                'type'    => 'info',
                'data'    => ['order_id' => $order->order_id]
            ]);
        }

        return response()->json([
            'message' => 'Order placed successfully',
            'order'   => $order,
        ], 201);
    }

    public function index(Request $request)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Use admin/orders endpoint'], 403);
        }

        $orders = Order::where('user_id', $request->user()->user_id)
            ->with(['items.inventory.product', 'items.inventory.size', 'items.inventory.color'])
            ->latest()
            ->get();

        return response()->json($orders);
    }

    public function show(Request $request, $id)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Use admin/orders endpoint'], 403);
        }

        $order = Order::where('user_id', $request->user()->user_id)
            ->with(['items.inventory.product', 'items.inventory.size', 'items.inventory.color'])
            ->findOrFail($id);

        return response()->json($order);
    }

    public function updateStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:pending,processing,shipped,delivered,cancelled',
        ]);

        $order = Order::findOrFail($id);
        $order->update(['status' => $request->status]);

        return response()->json([
            'message' => 'Order status updated',
            'order'   => $order,
        ]);
    }
    public function cancelOrder(Request $request, $id)
    {
        $order = Order::where('user_id', $request->user()->user_id)->findOrFail($id);

        if ($order->status !== 'pending') {
            return response()->json(['message' => 'Only pending orders can be cancelled'], 400);
        }

        $order->update(['status' => 'cancelled']);

        \App\Models\Notification::create([
            'user_id' => $order->user_id,
            'title'   => 'Order Cancelled',
            'message' => "Order #{$order->order_id} has been successfully cancelled.",
            'type'    => 'info',
            'data'    => ['order_id' => $order->order_id]
        ]);

        // Return stock
        foreach ($order->items as $item) {
            if ($item->inventory) {
                $item->inventory->increment('stock_quantity', $item->quantity);
            }
        }

        return response()->json([
            'message' => 'Order cancelled successfully',
            'order'   => $order,
        ]);
    }

    public function updateReceipt(Request $request, $id)
    {
        $order = Order::where('user_id', $request->user()->user_id)->findOrFail($id);

        if ($order->payment_status !== 'rejected') {
            return response()->json(['message' => 'Only rejected payments can be updated'], 400);
        }

        $request->validate([
            'receipt' => 'required|image|max:204800',
        ]);

        if ($request->hasFile('receipt')) {
            // Delete old receipt if exists
            if ($order->payment_receipt) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($order->payment_receipt);
            }
            
            $path = $request->file('receipt')->store('receipts', 'public');
            $order->update([
                'payment_receipt' => $path,
                'payment_status'  => 'pending',
                'status'          => 'pending',
                'rejection_reason' => null,
                'is_reuploaded'   => true,
            ]);

            \App\Models\Notification::create([
                'user_id' => $order->user_id,
                'title'   => 'Receipt Updated',
                'message' => "Your new receipt for Order #{$order->order_id} has been submitted and is pending verification.",
                'type'    => 'info',
                'data'    => ['order_id' => $order->order_id]
            ]);
        }

        return response()->json([
            'message' => 'Receipt updated successfully',
            'order'   => $order,
        ]);
    }
}
