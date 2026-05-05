<?php

namespace App\Http\Controllers;

use App\Models\Discount;
use Illuminate\Http\Request;
use Carbon\Carbon;

class DiscountController extends Controller
{
    public function validateCode(Request $request)
    {
        $request->validate([
            'code' => 'required|string',
        ]);

        $discount = Discount::where('code', $request->code)->first();

        if (!$discount) {
            return response()->json(['message' => 'Invalid discount code'], 404);
        }

        $now = Carbon::now();
        $startDate = Carbon::parse($discount->start_date);
        $endDate = Carbon::parse($discount->end_date)->endOfDay();

        if ($now->lt($startDate)) {
            return response()->json(['message' => 'This discount is not yet active'], 400);
        }

        if ($now->gt($endDate)) {
            return response()->json(['message' => 'This discount code has expired'], 400);
        }

        if ($discount->usage_limit !== null) {
            $usedCount = \App\Models\OrderDiscount::where('discount_id', $discount->discount_id)->count();
            if ($usedCount >= $discount->usage_limit) {
                return response()->json(['message' => 'This discount code has reached its usage limit'], 400);
            }
        }

        return response()->json([
            'message'       => 'Discount code applied!',
            'discount_id'   => $discount->discount_id,
            'code'          => $discount->code,
            'discount_type' => $discount->discount_type,
            'value'         => $discount->value,
        ]);
    }
}
