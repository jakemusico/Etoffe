<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Courier extends Model
{
    use HasFactory;

    protected $primaryKey = 'courier_id';
    protected $fillable = ['courier_name', 'base_fee', 'is_active'];

    public function shippings()
    {
        return $this->hasMany(Shipping::class, 'courier_id');
    }
}
