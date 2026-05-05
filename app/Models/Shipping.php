<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shipping extends Model
{
    use HasFactory;

    protected $primaryKey = 'shipping_id';
    protected $fillable = ['order_id', 'courier_id', 'tracking_number', 'shipping_status', 'estimated_delivery'];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function courier()
    {
        return $this->belongsTo(Courier::class, 'courier_id');
    }
}
