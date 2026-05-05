<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Discount extends Model
{
    use HasFactory;

    protected $primaryKey = 'discount_id';
    protected $fillable = ['code', 'discount_type', 'value', 'start_date', 'end_date', 'usage_limit'];

    public function orders()
    {
        return $this->hasMany(OrderDiscount::class, 'discount_id');
    }
}
