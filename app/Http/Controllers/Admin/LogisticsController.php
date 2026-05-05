<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Courier;
use App\Models\Order;
use App\Models\Shipping;
use Illuminate\Http\Request;

class LogisticsController extends Controller
{
    // Couriers
    public function listCouriers()
    {
        return response()->json(Courier::all());
    }

    public function storeCourier(Request $request)
    {
        $data = $request->validate([
            'courier_name' => 'required|string',
            'base_fee' => 'required|numeric',
            'is_active' => 'sometimes|boolean'
        ]);
        $courier = Courier::create($data);
        return response()->json($courier);
    }

    public function updateCourier(Request $request, $id)
    {
        $data = $request->validate([
            'courier_name' => 'sometimes|required|string',
            'base_fee' => 'sometimes|required|numeric',
            'is_active' => 'sometimes|required|boolean'
        ]);
        $courier = Courier::findOrFail($id);
        $courier->update($data);
        return response()->json($courier);
    }

    public function deleteCourier($id)
    {
        $courier = Courier::findOrFail($id);
        $courier->delete();
        return response()->json(['message' => 'Courier deleted']);
    }

    // Shipping Management
    public function updateShipping(Request $request, Order $order)
    {
        $data = $request->validate([
            'courier_id' => 'required|exists:couriers,courier_id',
            'tracking_number' => 'nullable|string',
            'shipping_status' => 'required|string',
            'estimated_delivery' => 'nullable|date'
        ]);

        $shipping = $order->shipping()->updateOrCreate(
            ['order_id' => $order->order_id],
            $data
        );

        return response()->json($shipping);
    }
}
