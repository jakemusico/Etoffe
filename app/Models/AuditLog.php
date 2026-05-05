<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    use HasFactory;

    protected $primaryKey = 'log_id';
    public $timestamps = false; // Using custom created_at timestamp
    protected $fillable = ['user_id', 'action', 'created_at'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
