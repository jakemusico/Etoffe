<?php

namespace App\Http\Controllers;

use App\Models\Courier;
use App\Models\PaymentMethod;

class CheckoutController extends Controller
{
    public function couriers()
    {
        return response()->json(Courier::where('is_active', true)->get());
    }

    public function paymentMethods()
    {
        return response()->json(PaymentMethod::where('is_active', true)->get());
    }
}
