<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\AddressController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\Admin\AttributeController;
use App\Http\Controllers\Admin\DiscountController;
use App\Http\Controllers\Admin\InventoryController;
use App\Http\Controllers\Admin\LogisticsController;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

Route::get('/products',             [ProductController::class, 'index']);
Route::get('/products/{id}',        [ProductController::class, 'show']);
Route::get('/categories',           [ProductController::class, 'categories']);
Route::get('/products/{id}/reviews', [ReviewController::class, 'index']);
Route::get('/settings',             [SettingController::class, 'index']);
Route::get('/couriers',             [\App\Http\Controllers\CheckoutController::class, 'couriers']);
Route::get('/payment-methods',      [\App\Http\Controllers\CheckoutController::class, 'paymentMethods']);
Route::post('/discounts/validate', [\App\Http\Controllers\DiscountController::class, 'validateCode']);

Route::middleware('auth:sanctum')->group(function () {
    // Notifications
    Route::get('/notifications',             [NotificationController::class, 'index']);
    Route::post('/notifications/{id}/read',  [NotificationController::class, 'markAsRead']);
    Route::post('/notifications/read-all',   [NotificationController::class, 'markAllAsRead']);
    Route::delete('/notifications/{id}',     [NotificationController::class, 'destroy']);

    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user',    [AuthController::class, 'user']);
    Route::post('/user/profile',      [AuthController::class, 'updateProfile']);
    Route::delete('/user/account',   [AuthController::class, 'deleteAccount']);
    Route::post('/user/change-password', [AuthController::class, 'changePassword']);

    Route::get('/addresses',          [AddressController::class, 'index']);
    Route::post('/addresses',         [AddressController::class, 'store']);
    Route::put('/addresses/{id}',      [AddressController::class, 'update']);
    Route::delete('/addresses/{id}',   [AddressController::class, 'destroy']);
    Route::post('/addresses/{id}/default', [AddressController::class, 'setDefault']);

    Route::get('/cart',               [CartController::class, 'index']);
    Route::post('/cart/add',          [CartController::class, 'add']);
    Route::put('/cart/item/{id}',     [CartController::class, 'updateItem']);
    Route::delete('/cart/item/{id}',  [CartController::class, 'removeItem']);

    Route::post('/checkout',         [OrderController::class, 'checkout']);
    Route::get('/orders',            [OrderController::class, 'index']);
    Route::get('/orders/{id}',       [OrderController::class, 'show']);
    Route::post('/orders/{id}/cancel', [OrderController::class, 'cancelOrder']);
    Route::post('/orders/{id}/update-receipt', [OrderController::class, 'updateReceipt']);

    Route::post('/products/{id}/reviews', [ReviewController::class, 'store']);

    Route::middleware('auth:sanctum')->prefix('admin')->middleware('admin')->group(function () {
        // User management
        Route::get('/users',               [AdminController::class, 'users']);
        Route::post('/users',              [AdminController::class, 'createUser']);
        Route::put('/users/{id}',          [AdminController::class, 'updateUser']);
        Route::delete('/users/{id}',       [AdminController::class, 'deleteUser']);

        // Category management
        Route::get('/categories',          [AdminController::class, 'categories']);
        Route::post('/categories',         [AdminController::class, 'createCategory']);
        Route::put('/categories/{id}',     [AdminController::class, 'updateCategory']);
        Route::delete('/categories/{id}',  [AdminController::class, 'deleteCategory']);

        // Product management (formerly seller feature)
        Route::get('/products',            [AdminController::class, 'products']);
        Route::post('/products',           [AdminController::class, 'createProduct']);
        Route::put('/products/{id}',       [AdminController::class, 'updateProduct']);
        Route::delete('/products/{id}',    [AdminController::class, 'deleteProduct']);

        // Order management (formerly seller feature)
        Route::get('/orders',              [AdminController::class, 'orders']);
        Route::put('/orders/{id}/status',  [AdminController::class, 'updateOrderStatus']);

        // Reports
        Route::get('/reports',             [AdminController::class, 'reports']);
        Route::get('/reports/full',        [\App\Http\Controllers\Admin\ReportController::class, 'getFullReport']);

        // Settings
        Route::post('/settings',           [SettingController::class, 'update']);

        // Dashboard Analytics
        Route::get('/dashboard/stats',       [DashboardController::class, 'getStats']);
        Route::get('/dashboard/analytics',   [DashboardController::class, 'getSalesAnalytics']);
        Route::get('/dashboard/recent-orders', [DashboardController::class, 'getRecentOrders']);
        Route::get('/dashboard/top-selling', [DashboardController::class, 'getTopSelling']);
        Route::get('/dashboard/low-stock',   [DashboardController::class, 'getLowStock']);
        Route::get('/dashboard/audit-logs',  [DashboardController::class, 'getAuditLogs']);

        // Attributes (Sizes & Colors)
        Route::get('/attributes',          [AttributeController::class, 'index']);
        Route::post('/attributes/sizes',   [AttributeController::class, 'storeSize']);
        Route::delete('/attributes/sizes/{size}', [AttributeController::class, 'destroySize']);
        Route::post('/attributes/colors',  [AttributeController::class, 'storeColor']);
        Route::delete('/attributes/colors/{color}', [AttributeController::class, 'destroyColor']);

        // Discounts
        Route::apiResource('discounts', DiscountController::class);

        // Inventory (Variants)
        Route::get('/products/{product}/inventory', [InventoryController::class, 'index']);
        Route::post('/products/{product}/inventory', [InventoryController::class, 'store']);
        Route::put('/inventory/{inventory}', [InventoryController::class, 'update']);
        Route::delete('/inventory/{inventory}', [InventoryController::class, 'destroy']);

        // Logistics
        Route::get('/couriers', [LogisticsController::class, 'listCouriers']);
        Route::post('/couriers', [LogisticsController::class, 'storeCourier']);
        Route::put('/couriers/{id}', [LogisticsController::class, 'updateCourier']);
        Route::delete('/couriers/{id}', [LogisticsController::class, 'deleteCourier']);
        Route::post('/orders/{order}/shipping', [LogisticsController::class, 'updateShipping']);
        Route::get('/reviews', [AdminController::class, 'reviews']);
    });
});
