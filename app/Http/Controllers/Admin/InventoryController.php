<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inventory;
use App\Models\Product;
use Illuminate\Http\Request;

class InventoryController extends Controller
{
    public function index(Product $product)
    {
        return response()->json($product->inventories()->with(['size', 'color'])->get());
    }

    public function store(Request $request, Product $product)
    {
        $data = $request->validate([
            'size_id' => 'nullable|exists:sizes,size_id',
            'color_id' => 'nullable|exists:colors,color_id',
            'price' => 'required|numeric',
            'stock_quantity' => 'required|integer|min:0',
            'sku' => 'required|string|unique:inventories,sku',
            'variant_image' => 'nullable|string'
        ]);

        $inventory = $product->inventories()->create($data);
        return response()->json($inventory->load(['size', 'color']));
    }

    public function update(Request $request, Inventory $inventory)
    {
        $data = $request->validate([
            'size_id' => 'nullable|exists:sizes,size_id',
            'color_id' => 'nullable|exists:colors,color_id',
            'price' => 'required|numeric',
            'stock_quantity' => 'required|integer|min:0',
            'sku' => 'required|string|unique:inventories,sku,' . $inventory->inventory_id . ',inventory_id',
            'variant_image' => 'nullable|string'
        ]);

        $inventory->update($data);
        return response()->json($inventory->load(['size', 'color']));
    }

    public function destroy(Inventory $inventory)
    {
        $inventory->delete();
        return response()->json(['message' => 'Inventory deleted']);
    }
}
