<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Order;
use App\Models\Product;
use App\Models\Category;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    // USER MANAGEMENT
    public function users(Request $request)
    {
        $query = User::with('profile');

        if ($request->has('search') && $request->search != '') {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->whereHas('profile', function($pq) use ($search) {
                    $pq->where('first_name', 'LIKE', "%{$search}%")
                       ->orWhere('last_name', 'LIKE', "%{$search}%");
                })
                ->orWhere('email', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('role_id') && $request->role_id != '') {
            $query->where('role_id', $request->role_id);
        }

        $users = $query->latest()->get();

        return response()->json($users);
    }

    public function updateUser(Request $request, $id)
    {
        $request->validate([
            'role_id' => 'sometimes|required|exists:roles,role_id',
            'status'  => 'sometimes|required|in:active,suspended',
            'first_name' => 'sometimes|required|string',
            'last_name' => 'sometimes|required|string',
            'phone'   => 'sometimes|nullable|string',
        ]);

        $user = User::findOrFail($id);
        
        if ($request->has('role_id')) {
            $user->role_id = $request->role_id;
        }
        $user->save();

        if ($request->hasAny(['first_name', 'last_name', 'phone'])) {
            $user->profile()->updateOrCreate(
                ['user_id' => $user->user_id],
                $request->only(['first_name', 'last_name', 'phone'])
            );
        }

        // Add Audit Log
        if ($request->user()) {
            \App\Models\AuditLog::create([
                'user_id' => $request->user()->user_id,
                'action'  => "Updated User: {$user->email} (ID: {$user->user_id})"
            ]);
        }

        return response()->json([
            'message' => 'User updated successfully',
            'user'    => $user->load('profile'),
        ]);
    }

    public function deleteUser($id)
    {
        $user = User::findOrFail($id);
        $user->delete(); // This is now a soft delete

        return response()->json(['message' => 'User deleted']);
    }

    public function createUser(Request $request)
    {
        $validated = $request->validate([
            'first_name' => 'required|string|max:255',
            'last_name'  => 'required|string|max:255',
            'email'    => 'required|email|unique:users',
            'password' => 'required|string|min:8',
            'role_id'  => 'sometimes|required|exists:roles,role_id',
        ]);

        $user = User::create([
            'email'    => $validated['email'],
            'password_hash' => bcrypt($validated['password']),
            'role_id'  => $request->role_id ?? 2,
        ]);

        $user->profile()->create([
            'first_name' => $validated['first_name'],
            'last_name'  => $validated['last_name'],
        ]);

        return response()->json([
            'message' => 'User created successfully',
            'user'    => $user->load('profile'),
        ], 201);
    }
    public function categories()
    {
        return response()->json(Category::all());
    }

    public function createCategory(Request $request)
    {
        $request->validate(['name' => 'required|string|max:255']);

        $category = Category::create(['name' => $request->name]);

        return response()->json([
            'message'  => 'Category created',
            'category' => $category,
        ], 201);
    }

    public function updateCategory(Request $request, $id)
    {
        $request->validate(['name' => 'required|string|max:255']);

        $category = Category::findOrFail($id);
        $category->update(['name' => $request->name]);

        return response()->json([
            'message'  => 'Category updated',
            'category' => $category,
        ]);
    }

    public function deleteCategory($id)
    {
        $category = Category::findOrFail($id);
        $category->delete();

        return response()->json(['message' => 'Category deleted']);
    }

    // PRODUCT MANAGEMENT (formerly seller feature)
    public function products(Request $request)
    {
        $query = Product::with(['category', 'seller', 'inventories.size', 'inventories.color']);

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('description', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('category_id') && $request->category_id != '') {
            $query->where('category_id', $request->category_id);
        }

        $products = $query->latest()->get();

        return response()->json($products);
    }

    public function createProduct(Request $request)
    {
        $validated = $request->validate([
            'category_id'    => 'required|exists:categories,id',
            'name'           => 'required|string|max:255',
            'description'    => 'nullable|string',
            'price'          => 'required|numeric|min:0',
            'image'          => 'nullable|image|max:204800',
            'variants'       => 'required|string', // JSON array of variants
        ]);

        $imagePath = null;
        if ($request->hasFile('image')) {
            try {
                $imagePath = $request->file('image')->store('products', 'public');
                \App\Helpers\ImageProcessor::processProductImage($imagePath, 800);
            } catch (\Exception $e) {
                if ($imagePath) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($imagePath);
                }
                return response()->json([
                    'message' => 'Failed to process image',
                    'error' => $e->getMessage()
                ], 400);
            }
        }

        $product = Product::create([
            'seller_id'      => $request->user()->id,
            'category_id'    => $validated['category_id'],
            'name'           => $validated['name'],
            'description'    => $validated['description'] ?? null,
            'price'          => $validated['price'],
            'image'          => $imagePath,
        ]);

        if ($request->has('variants')) {
            $variants = json_decode($request->variants, true);
            if (is_array($variants)) {
                foreach ($variants as $v) {
                    $product->inventories()->create([
                        'size_id' => !empty($v['size_id']) ? $v['size_id'] : null,
                        'color_id' => !empty($v['color_id']) ? $v['color_id'] : null,
                        'stock_quantity' => (int)($v['stock_quantity'] ?? 0),
                        'price' => $v['price'] ?? $product->price,
                        'sku' => !empty($v['sku']) ? $v['sku'] : (strtoupper(substr($product->name, 0, 3)) . '-' . rand(1000, 9999)),
                    ]);
                }
            }
        }

        // Add Audit Log
        if ($request->user()) {
            \App\Models\AuditLog::create([
                'user_id' => $request->user()->user_id,
                'action'  => "Created Product: {$product->name} (ID: {$product->id})"
            ]);
        }

        return response()->json([
            'message' => 'Product created successfully',
            'product' => $product->load('inventories'),
        ], 201);
    }

    public function updateProduct(Request $request, $id)
    {
        $product = Product::findOrFail($id);

        $validated = $request->validate([
            'category_id'    => 'sometimes|exists:categories,id',
            'name'           => 'sometimes|string|max:255',
            'description'    => 'nullable|string',
            'price'          => 'sometimes|numeric|min:0',
            'image'          => 'nullable|image|max:204800',
            'variants'       => 'nullable|string',
        ]);

        if ($request->hasFile('image')) {
            try {
                if ($product->image) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete($product->image);
                }
                $imagePath = $request->file('image')->store('products', 'public');
                \App\Helpers\ImageProcessor::processProductImage($imagePath, 800);
                $validated['image'] = $imagePath;
            } catch (\Exception $e) {
                return response()->json([
                    'message' => 'Failed to process image',
                    'error' => $e->getMessage()
                ], 400);
            }
        }

        $product->update($validated);

        if ($request->has('variants')) {
            $variants = json_decode($request->variants, true);
            if (is_array($variants)) {
                // Keep track of variant IDs to delete the ones not sent in the request
                $updatedIds = [];

                foreach ($variants as $v) {
                    $inventory = null;
                    if (!empty($v['inventory_id'])) {
                        $inventory = $product->inventories()->find($v['inventory_id']);
                    }

                    if ($inventory) {
                        $inventory->update([
                            'size_id' => !empty($v['size_id']) ? $v['size_id'] : null,
                            'color_id' => !empty($v['color_id']) ? $v['color_id'] : null,
                            'stock_quantity' => (int)($v['stock_quantity'] ?? 0),
                            'price' => $v['price'] ?? $product->price,
                            'sku' => !empty($v['sku']) ? $v['sku'] : $inventory->sku,
                        ]);
                    } else {
                        $inventory = $product->inventories()->updateOrCreate(
                            [
                                'inventory_id' => $v['inventory_id'] ?? null,
                            ],
                            [
                                'size_id' => !empty($v['size_id']) ? $v['size_id'] : null,
                                'color_id' => !empty($v['color_id']) ? $v['color_id'] : null,
                                'stock_quantity' => (int)($v['stock_quantity'] ?? 0),
                                'price' => $v['price'] ?? $product->price,
                                'sku' => !empty($v['sku']) ? $v['sku'] : (strtoupper(substr($product->name, 0, 3)) . '-' . rand(1000, 9999)),
                            ]
                        );
                    }
                    $updatedIds[] = $inventory->inventory_id;
                }

                // Delete variants that were removed in the UI
                $product->inventories()->whereNotIn('inventory_id', $updatedIds)->delete();
            }
        }

        return response()->json([
            'message' => 'Product updated successfully',
            'product' => $product->load('inventories'),
        ]);
    }

    public function deleteProduct($id)
    {
        $product = Product::findOrFail($id);

        if ($product->image) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($product->image);
        }

        $product->delete();

        return response()->json(['message' => 'Product deleted']);
    }

    // ORDER MANAGEMENT (formerly seller feature)
    public function orders(Request $request)
    {
        $orders = Order::with(['items.inventory.product', 'items.inventory.size', 'items.inventory.color', 'user.profile', 'shipping.courier'])
            ->latest()
            ->get();

        return response()->json($orders);
    }

    public function updateOrderStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'sometimes|required|in:pending,processing,shipped,delivered,payment_issue,cancelled',
            'payment_status' => 'sometimes|required|in:pending,verified,rejected',
            'rejection_reason' => 'sometimes|nullable|string',
        ]);

        $order = Order::findOrFail($id);

        if ($request->has('status') && in_array($request->status, ['processing', 'shipped', 'delivered'])) {
            $paymentStatus = $request->has('payment_status') ? $request->payment_status : $order->payment_status;
            
            if ($order->payment_method === 'gcash' && $paymentStatus !== 'verified') {
                return response()->json([
                    'message' => 'Cannot process order: Payment must be verified first.',
                ], 400);
            }
        }

        $data = $request->only(['status', 'payment_status', 'rejection_reason']);
        
        if ($request->payment_status === 'rejected') {
            $data['rejected_at'] = now();
            $data['status'] = 'payment_issue';
            $data['is_reuploaded'] = false;
        }

        if ($request->payment_status === 'verified') {
            $data['is_reuploaded'] = false;
        }

        $order->update($data);

        // Sync to payments table
        if ($request->has('payment_status')) {
            $payment = \App\Models\Payment::where('order_id', $order->order_id)->first();
            if ($payment) {
                $payment->update([
                    'status' => $request->payment_status,
                    'paid_at' => $request->payment_status === 'verified' ? now() : $payment->paid_at
                ]);
            }
        }

        // Create Notification
        if ($request->has('status') || $request->has('payment_status')) {
            $title = "Order Updated";
            $message = "Order #{$order->order_id} is now " . str_replace('_', ' ', $order->status) . ".";
            $type = 'info';

            if ($request->payment_status === 'rejected') {
                $title = "Payment Issue";
                $message = "Payment for Order #{$order->order_id} was rejected: " . ($order->rejection_reason ?: 'Invalid receipt');
                $type = 'error';
            } elseif ($request->payment_status === 'verified') {
                $title = "Payment Verified";
                $message = "Your payment for Order #{$order->order_id} has been verified.";
                $type = 'success';
            } elseif ($order->status === 'delivered') {
                $title = "Order Delivered";
                $message = "Great news! Order #{$order->order_id} has been delivered successfully.";
                $type = 'success';
            } elseif ($order->status === 'shipped') {
                $title = "Order Out for Delivery";
                $message = "Your order #{$order->order_id} is on its way to you!";
                $type = 'info';
            }

            // Notify User
            \App\Models\Notification::create([
                'user_id' => $order->user_id,
                'title'   => $title,
                'message' => $message,
                'type'    => $type,
                'data'    => ['order_id' => $order->order_id]
            ]);

            // Notify Admins (Order Update Logs)
            $admins = \App\Models\User::where('role_id', 1)->get();
            foreach ($admins as $admin) {
                \App\Models\Notification::create([
                    'user_id' => $admin->user_id,
                    'title'   => "Order #{$order->order_id} Updated",
                    'message' => "Order status changed to {$order->status} by Admin.",
                    'type'    => 'info',
                    'data'    => ['order_id' => $order->order_id]
                ]);
            }
        }

        // Add Audit Log
        if ($request->user()) {
            \App\Models\AuditLog::create([
                'user_id' => $request->user()->user_id,
                'action'  => "Updated Order #{$order->order_id} status to {$order->status}"
            ]);
        }

        return response()->json([
            'message' => 'Order updated',
            'order'   => $order,
        ]);
    }

    // REPORTS
    public function reports()
    {
        $totalProducts = Product::count();
        $totalOrders = Order::count();
        $totalRevenue = Order::where('status', '!=', 'cancelled')->sum('total_amount');

        return response()->json([
            'total_users'       => User::count(),
            'total_products'    => $totalProducts,
            'total_orders'      => $totalOrders,
            'total_revenue'     => $totalRevenue,
            'users_by_role'     => [
                'admin' => User::where('role', 'admin')->count(),
                'user'  => User::where('role', 'user')->count(),
            ],
            'orders_by_status' => [
                'pending'          => Order::where('status', 'pending')->count(),
                'processing'       => Order::where('status', 'processing')->count(),
                'shipped'          => Order::where('status', 'shipped')->count(),
                'delivered'        => Order::where('status', 'delivered')->count(),
            ],
        ]);
    }

    public function reviews()
    {
        $reviews = \App\Models\Review::with(['user.profile', 'product'])
            ->latest()
            ->get();

        return response()->json($reviews);
    }
}
