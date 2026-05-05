<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Discount;
use Illuminate\Http\Request;

class DiscountController extends Controller
{
    public function index()
    {
        return response()->json(Discount::latest()->get());
    }

    public function store(Request $request)
    {
        try {
            $data = $request->validate([
                'code' => 'required|string|unique:discounts,code',
                'discount_type' => 'required|string',
                'value' => 'required|numeric',
                'start_date' => 'required|date',
                'end_date' => 'required|date|after_or_equal:start_date',
                'usage_limit' => 'nullable|integer'
            ]);

            $discount = Discount::create($data);
            return response()->json($discount);
        } catch (\Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function update(Request $request, Discount $discount)
    {
        try {
            $data = $request->validate([
                'code' => 'required|string|unique:discounts,code,' . $discount->discount_id . ',discount_id',
                'discount_type' => 'required|string',
                'value' => 'required|numeric',
                'start_date' => 'required|date',
                'end_date' => 'required|date|after_or_equal:start_date',
                'usage_limit' => 'nullable|integer'
            ]);

            $discount->update($data);
            return response()->json($discount);
        } catch (\Exception $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function destroy(Discount $discount)
    {
        $discount->delete();
        return response()->json(['message' => 'Discount deleted']);
    }
}
