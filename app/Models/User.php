<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

use Illuminate\Database\Eloquent\SoftDeletes;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    protected $primaryKey = 'user_id';

    protected $fillable = [
        'email',
        'password_hash',
        'role_id',
    ];

    protected $appends = [
        'id',
        'name',
        'first_name',
        'last_name',
        'phone',
        'address',
        'role',
        'status',
    ];

    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
        ];
    }

    /**
     * Override the password attribute name for Auth.
     */
    public function getAuthPassword()
    {
        return $this->password_hash;
    }

    public function getIdAttribute()
    {
        return $this->user_id;
    }

    public function getFirstNameAttribute()
    {
        return $this->profile?->first_name;
    }

    public function getLastNameAttribute()
    {
        return $this->profile?->last_name;
    }

    public function getNameAttribute()
    {
        if ($this->profile) {
            return trim("{$this->profile->first_name} {$this->profile->last_name}");
        }
        return "User #{$this->user_id}";
    }

    public function getPhoneAttribute()
    {
        return $this->profile?->phone;
    }

    public function getAddressAttribute()
    {
        return $this->defaultAddress?->address;
    }

    public function getRoleAttribute()
    {
        return $this->role_id === 1 ? 'admin' : 'user';
    }

    public function getStatusAttribute()
    {
        return 'active';
    }

    public function products()
    {
        return $this->hasMany(Product::class, 'seller_id');
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function reviews()
    {
        return $this->hasMany(Review::class);
    }

    public function cart()
    {
        return $this->hasOne(Cart::class);
    }

    public function role()
    {
        return $this->belongsTo(Role::class, 'role_id');
    }

    public function profile()
    {
        return $this->hasOne(Profile::class, 'user_id');
    }

    public function auditLogs()
    {
        return $this->hasMany(AuditLog::class);
    }

    public function addresses()
    {
        return $this->hasMany(Address::class, 'user_id');
    }

    public function defaultAddress()
    {
        return $this->hasOne(Address::class, 'user_id')->where('is_default', true);
    }

    public function notifications()
    {
        return $this->hasMany(Notification::class);
    }
}
