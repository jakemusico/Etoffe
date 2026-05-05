<?php
require __DIR__.'/../vendor/autoload.php';
$app = require_once __DIR__.'/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use App\Models\Notification;
use App\Models\User;

$notifs = Notification::all();
echo "Total notifications: " . $notifs->count() . "\n";
foreach ($notifs as $n) {
    echo "ID: {$n->id}, UserID: {$n->user_id}, Title: {$n->title}, Read: " . ($n->is_read ? 'Yes' : 'No') . "\n";
}

$admins = User::where('role_id', 1)->get();
echo "Total admins: " . $admins->count() . "\n";
foreach ($admins as $a) {
    echo "Admin ID: {$a->user_id}, Email: {$a->email}\n";
}
