<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function index(Request $request)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Admins cannot access cart'], 403);
        }

        $cart = Cart::firstOrCreate(['user_id' => $request->user()->id]);

        $cart->load('items.inventory.product.category', 'items.inventory.size', 'items.inventory.color');

        return response()->json($cart);
    }

    public function add(Request $request)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Admins cannot add items to cart'], 403);
        }

        $request->validate([
            'inventory_id' => 'nullable|exists:inventories,inventory_id',
            'product_id'   => 'nullable|exists:products,id',
            'size'         => 'nullable|string',
            'quantity'     => 'sometimes|integer|min:1',
        ]);

        $inventoryId = $request->inventory_id;

        // Fallback for old frontend structure
        if (!$inventoryId && $request->product_id) {
            $inventory = \App\Models\Inventory::where('product_id', $request->product_id)
                ->when($request->size, function($q) use ($request) {
                    $q->whereHas('size', function($sq) use ($request) {
                        $sq->where('name', $request->size);
                    });
                })
                ->first();
            
            if ($inventory) {
                $inventoryId = $inventory->inventory_id;
            } else {
                return response()->json(['message' => 'Selected product variant not found'], 404);
            }
        }

        if (!$inventoryId) {
            return response()->json(['message' => 'Inventory ID or Product details required'], 400);
        }

        $cart = Cart::firstOrCreate(['user_id' => $request->user()->id]);
        $quantity = $request->input('quantity', 1);

        $cartItem = CartItem::where('cart_id', $cart->id)
            ->where('inventory_id', $inventoryId)
            ->first();

        if ($cartItem) {
            $cartItem->quantity += $quantity;
            $cartItem->save();
        } else {
            $cartItem = CartItem::create([
                'cart_id'      => $cart->id,
                'inventory_id' => $inventoryId,
                'quantity'     => $quantity,
            ]);
        }

        $cart->load('items.inventory.product', 'items.inventory.size', 'items.inventory.color');

        return response()->json([
            'message' => 'Product added to cart',
            'cart'    => $cart,
        ]);
    }

    public function updateItem(Request $request, $id)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Admins cannot modify cart'], 403);
        }

        $request->validate([
            'quantity' => 'required|integer|min:1',
        ]);

        $cart = Cart::where('user_id', $request->user()->id)->firstOrFail();
        $cartItem = CartItem::where('cart_id', $cart->id)->findOrFail($id);

        $cartItem->update(['quantity' => $request->quantity]);
        $cart->load('items.inventory.product.category', 'items.inventory.size', 'items.inventory.color');

        return response()->json([
            'message' => 'Cart item updated',
            'cart'    => $cart,
        ]);
    }

    public function removeItem(Request $request, $id)
    {
        if ($request->user()->role === 'admin') {
            return response()->json(['message' => 'Admins cannot modify cart'], 403);
        }

        $cart = Cart::where('user_id', $request->user()->id)->firstOrFail();
        $cartItem = CartItem::where('cart_id', $cart->id)->findOrFail($id);

        $cartItem->delete();
        $cart->load('items.inventory.product.category', 'items.inventory.size', 'items.inventory.color');

        return response()->json([
            'message' => 'Item removed from cart',
            'cart'    => $cart,
        ]);
    }
}
