<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Color extends Model
{
    use HasFactory;

    protected $primaryKey = 'color_id';
    protected $fillable = ['color_name', 'hex_code'];

    public function inventories()
    {
        return $this->hasMany(Inventory::class, 'color_id', 'color_id');
    }
}
