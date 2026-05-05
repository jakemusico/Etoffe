<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function getFullReport(Request $request)
    {
        $timeframe = $request->query('timeframe', 'month');
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');

        $range = $this->getDateRange($timeframe, $startDate, $endDate);
        $start = $range['start'];
        $end = $range['end'];

        return response()->json([
            'summary' => $this->getSummary($start, $end),
            'sales_trends' => $this->getSalesTrends($start, $end),
            'product_performance' => $this->getProductPerformance($start, $end),
            'inventory_report' => $this->getInventoryReport(),
            'customer_analytics' => $this->getCustomerAnalytics($start, $end),
            'order_stats' => $this->getOrderStats($start, $end),
            'payment_stats' => $this->getPaymentStats($start, $end),
        ]);
    }

    private function getDateRange($timeframe, $start = null, $end = null)
    {
        $now = Carbon::now();
        switch ($timeframe) {
            case 'today':
                return ['start' => $now->copy()->startOfDay(), 'end' => $now->copy()->endOfDay()];
            case 'week':
                return ['start' => $now->copy()->startOfWeek(), 'end' => $now->copy()->endOfWeek()];
            case 'month':
                return ['start' => $now->copy()->startOfMonth(), 'end' => $now->copy()->endOfMonth()];
            case 'year':
                return ['start' => $now->copy()->startOfYear(), 'end' => $now->copy()->endOfYear()];
            case 'all':
                return ['start' => Carbon::parse('2020-01-01'), 'end' => $now->copy()->endOfDay()];
            case 'custom':
                return [
                    'start' => $start ? Carbon::parse($start)->startOfDay() : $now->copy()->startOfMonth(),
                    'end' => $end ? Carbon::parse($end)->endOfDay() : $now->copy()->endOfDay()
                ];
            default:
                return ['start' => $now->copy()->startOfMonth(), 'end' => $now->copy()->endOfDay()];
        }
    }

    private function getSummary($start, $end)
    {
        $totalSales = Order::where('status', 'delivered')
            ->whereBetween('created_at', [$start, $end])
            ->sum('total_amount');

        $totalOrders = Order::whereBetween('created_at', [$start, $end])->count();
        $totalCustomers = User::where('role_id', 2)->count(); // All customers
        $newCustomers = User::where('role_id', 2)
            ->whereBetween('created_at', [$start, $end])
            ->count();

        $aov = $totalOrders > 0 ? $totalSales / $totalOrders : 0;

        return [
            'total_sales' => $totalSales,
            'total_orders' => $totalOrders,
            'total_customers' => $totalCustomers,
            'new_customers' => $newCustomers,
            'average_order_value' => $aov
        ];
    }

    private function getSalesTrends($start, $end)
    {
        // Determine grouping based on range length
        $days = $start->diffInDays($end);
        
        if ($days <= 31) {
            return Order::where('status', 'delivered')
                ->whereBetween('created_at', [$start, $end])
                ->select(DB::raw('DATE(created_at) as label'), DB::raw('SUM(total_amount) as value'))
                ->groupBy('label')
                ->orderBy('label')
                ->get();
        } else {
            return Order::where('status', 'delivered')
                ->whereBetween('created_at', [$start, $end])
                ->select(DB::raw('DATE_FORMAT(created_at, "%Y-%m") as label'), DB::raw('SUM(total_amount) as value'))
                ->groupBy('label')
                ->orderBy('label')
                ->get();
        }
    }

    private function getProductPerformance($start, $end)
    {
        $bestSelling = DB::table('products')
            ->join('inventories', 'products.id', '=', 'inventories.product_id')
            ->join('order_items', 'inventories.inventory_id', '=', 'order_items.inventory_id')
            ->join('orders', 'order_items.order_id', '=', 'orders.order_id')
            ->where('orders.status', 'delivered')
            ->whereBetween('orders.created_at', [$start, $end])
            ->select(
                'products.name',
                DB::raw('SUM(order_items.quantity) as total_quantity'),
                DB::raw('SUM(order_items.quantity * order_items.price_at_purchase) as total_revenue')
            )
            ->groupBy('products.id', 'products.name')
            ->orderByDesc('total_quantity')
            ->take(10)
            ->get();

        $leastSelling = DB::table('products')
            ->leftJoin('inventories', 'products.id', '=', 'inventories.product_id')
            ->leftJoin('order_items', 'inventories.inventory_id', '=', 'order_items.inventory_id')
            ->leftJoin('orders', 'order_items.order_id', '=', 'orders.order_id')
            ->select(
                'products.name',
                DB::raw('COALESCE(SUM(order_items.quantity), 0) as total_quantity'),
                DB::raw('COALESCE(SUM(order_items.quantity * order_items.price_at_purchase), 0) as total_revenue')
            )
            ->groupBy('products.id', 'products.name')
            ->orderBy('total_quantity')
            ->take(10)
            ->get();

        return [
            'best_selling' => $bestSelling,
            'least_selling' => $leastSelling
        ];
    }

    private function getInventoryReport()
    {
        $lowStock = DB::table('products')
            ->join('inventories', 'products.id', '=', 'inventories.product_id')
            ->select('products.name', DB::raw('SUM(inventories.stock_quantity) as total_stock'))
            ->groupBy('products.id', 'products.name')
            ->having('total_stock', '<=', 10)
            ->orderBy('total_stock')
            ->get();

        $outOfStock = DB::table('products')
            ->join('inventories', 'products.id', '=', 'inventories.product_id')
            ->select('products.name', DB::raw('SUM(inventories.stock_quantity) as total_stock'))
            ->groupBy('products.id', 'products.name')
            ->having('total_stock', '=', 0)
            ->get();

        return [
            'low_stock' => $lowStock,
            'out_of_stock' => $outOfStock,
            'total_items' => Product::count()
        ];
    }

    private function getCustomerAnalytics($start, $end)
    {
        $topCustomers = DB::table('users')
            ->join('profiles', 'users.user_id', '=', 'profiles.user_id')
            ->join('orders', 'users.user_id', '=', 'orders.user_id')
            ->where('orders.status', 'delivered')
            ->whereBetween('orders.created_at', [$start, $end])
            ->select(
                DB::raw('CONCAT(profiles.first_name, " ", profiles.last_name) as name'),
                'users.email',
                DB::raw('COUNT(orders.order_id) as total_purchases'),
                DB::raw('SUM(orders.total_amount) as total_spent')
            )
            ->groupBy('users.user_id', 'profiles.first_name', 'profiles.last_name', 'users.email')
            ->orderByDesc('total_purchases')
            ->take(10)
            ->get();

        return [
            'top_customers' => $topCustomers
        ];
    }

    private function getOrderStats($start, $end)
    {
        $byStatus = Order::whereBetween('created_at', [$start, $end])
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->get();

        $trends = Order::whereBetween('created_at', [$start, $end])
            ->select(DB::raw('DATE(created_at) as label'), DB::raw('COUNT(*) as value'))
            ->groupBy('label')
            ->orderBy('label')
            ->get();

        return [
            'by_status' => $byStatus,
            'trends' => $trends
        ];
    }

    private function getPaymentStats($start, $end)
    {
        $paidVsUnpaid = Order::whereBetween('created_at', [$start, $end])
            ->select('payment_status', DB::raw('COUNT(*) as count'), DB::raw('SUM(total_amount) as revenue'))
            ->groupBy('payment_status')
            ->get();

        $byMethod = Order::whereBetween('created_at', [$start, $end])
            ->select('payment_method', DB::raw('SUM(total_amount) as revenue'))
            ->groupBy('payment_method')
            ->get();

        return [
            'paid_vs_unpaid' => $paidVsUnpaid,
            'by_method' => $byMethod
        ];
    }
}
