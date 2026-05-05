<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function getStats(Request $request)
    {
        $timeframe = $request->query('timeframe', 'today');
        $today = Carbon::today();
        
        // Base query for sales
        $salesQuery = Order::where('status', 'delivered');
        $ordersQuery = Order::query();

        switch ($timeframe) {
            case 'week':
                $salesQuery->where('created_at', '>=', Carbon::now()->startOfWeek());
                $ordersQuery->where('created_at', '>=', Carbon::now()->startOfWeek());
                $label = "This Week";
                break;
            case 'month':
                $salesQuery->where('created_at', '>=', Carbon::now()->startOfMonth());
                $ordersQuery->where('created_at', '>=', Carbon::now()->startOfMonth());
                $label = "This Month";
                break;
            case 'year':
                $salesQuery->where('created_at', '>=', Carbon::now()->startOfYear());
                $ordersQuery->where('created_at', '>=', Carbon::now()->startOfYear());
                $label = "This Year";
                break;
            case 'all':
                $label = "All Time";
                break;
            default: // today
                $salesQuery->whereDate('created_at', $today);
                $ordersQuery->whereDate('created_at', $today);
                $label = "Today";
                break;
        }

        $filteredSales = $salesQuery->sum('total_amount');
        $filteredOrders = $ordersQuery->count();

        // Always keep some globals
        $salesMonthly = Order::whereMonth('created_at', Carbon::now()->month)->where('status', 'delivered')->sum('total_amount');
        $pendingOrders = Order::where('status', 'pending')->count();
        $lowStockCount = \App\Models\Inventory::where('stock_quantity', '<=', 5)->count();

        return response()->json([
            'stats' => [
                'total_sales' => [
                    'value' => $filteredSales,
                    'label' => "Total Sales ($label)",
                    'monthly' => $salesMonthly 
                ],
                'orders' => [
                    'value' => $filteredOrders,
                    'label' => "Orders ($label)"
                ],
                'pending_orders' => [
                    'value' => $pendingOrders,
                ],
                'low_stock' => [
                    'value' => $lowStockCount,
                ]
            ]
        ]);
    }

    public function getSalesAnalytics()
    {
        // Daily sales for line chart (last 7 days)
        $dailySales = Order::where('status', 'delivered')
            ->where('created_at', '>=', Carbon::now()->subDays(7))
            ->select(DB::raw('DATE(created_at) as date'), DB::raw('SUM(total_amount) as total'))
            ->groupBy('date')
            ->get();

        // Category sales for bar chart
        $categorySales = DB::table('categories')
            ->join('products', 'categories.id', '=', 'products.category_id')
            ->join('inventories', 'products.id', '=', 'inventories.product_id')
            ->join('order_items', 'inventories.inventory_id', '=', 'order_items.inventory_id')
            ->join('orders', 'order_items.order_id', '=', 'orders.order_id')
            ->where('orders.status', 'delivered')
            ->select('categories.name', DB::raw('SUM(order_items.quantity) as total_sold'))
            ->groupBy('categories.name')
            ->get();

        return response()->json([
            'daily_sales' => $dailySales,
            'category_sales' => $categorySales
        ]);
    }

    public function getRecentOrders()
    {
        $orders = Order::with(['user', 'items.inventory.product'])
            ->latest()
            ->take(5)
            ->get();

        return response()->json($orders);
    }

    public function getTopSelling()
    {
        $products = DB::table('products')
            ->join('inventories', 'products.id', '=', 'inventories.product_id')
            ->join('order_items', 'inventories.inventory_id', '=', 'order_items.inventory_id')
            ->join('orders', 'order_items.order_id', '=', 'orders.order_id')
            ->where('orders.status', 'delivered')
            ->select(
                'products.id', 
                'products.name', 
                'products.image', 
                DB::raw('SUM(order_items.quantity) as total_sold'),
                DB::raw('SUM(order_items.quantity * order_items.price_at_purchase) as total_revenue')
            )
            ->groupBy('products.id', 'products.name', 'products.image')
            ->orderByDesc('total_sold')
            ->take(5)
            ->get();

        return response()->json($products);
    }

    public function getLowStock()
    {
        $lowStockItems = \App\Models\Inventory::with(['product', 'size', 'color'])
            ->where('stock_quantity', '<=', 5)
            ->get()
            ->map(function($inv) {
                return [
                    'id' => $inv->inventory_id,
                    'name' => $inv->product->name,
                    'size' => $inv->size->size_name ?? 'N/A',
                    'color' => $inv->color->color_name ?? 'N/A',
                    'stock' => $inv->stock_quantity,
                    'image' => $inv->product->image,
                    'status' => $inv->stock_quantity === 0 ? 'Out of Stock' : 'Low Stock'
                ];
            });
 
        return response()->json($lowStockItems);
    }

    public function getAuditLogs()
    {
        $logs = \App\Models\AuditLog::with('user')
            ->latest()
            ->take(100)
            ->get();
        return response()->json($logs);
    }
}
