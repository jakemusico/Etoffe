import React, { useEffect, useState } from "react";
import API from "../../services/api";
import {
    DollarSign,
    ShoppingBag,
    Clock,
    AlertTriangle,
    Plus,
    Package,
    ArrowUpRight
} from 'lucide-react';
import StatCard from "../../features/dashboard/components/StatCard";
import RecentOrdersTable from "../../features/orders/components/RecentOrdersTable";
import LoadingScreen from "../../components/ui/LoadingScreen";

import LowStockAlert from "../../features/products/components/LowStockAlert";
import TopSellingProducts from "../../features/products/components/TopSellingProducts";
import SystemModal from "../../components/ui/SystemModal";
import Toast from "../../components/ui/Toast";

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [analytics, setAnalytics] = useState({ daily_sales: [], category_sales: [] });
    const [recentOrders, setRecentOrders] = useState([]);
    const [topSelling, setTopSelling] = useState([]);
    const [lowStock, setLowStock] = useState([]);
    const [allProducts, setAllProducts] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [timeframe, setTimeframe] = useState('today');

    const [toast, setToast] = useState({ show: false, message: "" });
    const [alertModal, setAlertModal] = useState({ show: false, message: "", title: "" });

    useEffect(() => {
        loadDashboardData();
    }, [timeframe]);

    const loadDashboardData = async () => {
        setLoading(true);
        const startTime = Date.now();
        try {
            const [s, a, o, t, l, p] = await Promise.all([
                API.get(`/admin/dashboard/stats?timeframe=${timeframe}`),
                API.get("/admin/dashboard/analytics"),
                API.get("/admin/dashboard/recent-orders"),
                API.get("/admin/dashboard/top-selling"),
                API.get("/admin/dashboard/low-stock"),
                API.get("/admin/products")
            ]);
            setStats(s.data.stats);
            setAnalytics(a.data);
            setRecentOrders(o.data);
            setTopSelling(t.data);
            setLowStock(l.data);
            setAllProducts(p.data);
        } catch (err) {
            console.error(err);
            setAlertModal({ show: true, title: "Data Error", message: "Failed to load dashboard metrics." });
        } finally {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 1500 - elapsed);
            setTimeout(() => setLoading(false), remaining);
        }
    };

    const handleMarkCompleted = async (orderId) => {
        try {
            await API.put(`/admin/orders/${orderId}/status`, { status: 'delivered' });
            setToast({ show: true, message: "Order marked as delivered" });
            loadDashboardData();
        } catch (err) {
            setAlertModal({ show: true, title: "Error", message: "Failed to update order." });
        }
    };

    if (loading && !stats) {
        return <LoadingScreen message="Preparing your dashboard..." />;
    }

    return (
        <div className="admin-dashboard-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Dashboard Overview</h1>
                    <p className="admin-page-subtitle">Real-time performance metrics for {"\u00C9toffe"}</p>
                </div>
                <div className="header-actions" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div className="timeframe-selector" style={{ background: '#fff', padding: '4px', borderRadius: '12px', border: '1px solid var(--admin-border)', display: 'flex' }}>
                        {['today', 'week', 'month', 'all'].map((tf) => (
                            <button
                                key={tf}
                                onClick={() => setTimeframe(tf)}
                                style={{
                                    padding: '6px 16px',
                                    borderRadius: '8px',
                                    fontSize: '0.85rem',
                                    fontWeight: '700',
                                    background: timeframe === tf ? 'var(--admin-accent)' : 'transparent',
                                    color: timeframe === tf ? '#fff' : 'var(--admin-muted)',
                                    transition: 'all 0.2s',
                                    textTransform: 'capitalize'
                                }}
                            >
                                {tf}
                            </button>
                        ))}
                    </div>
                    
                    <button
                        onClick={() => window.location.href = '/admin/products'}
                        className="btn-secondary"
                        style={{ padding: '10px 16px' }}
                    >
                        <Package size={18} /> Manage
                    </button>
                </div>
            </header>

            <div className="dashboard-grid">
                <StatCard
                    title={stats?.total_sales.label || "Total Sales"}
                    value={`₱${Number(stats?.total_sales.value || 0).toLocaleString()}`}
                    icon={DollarSign}
                    color="#000"
                />
                <StatCard
                    title={stats?.orders.label || "Orders"}
                    value={stats?.orders.value || 0}
                    icon={ShoppingBag}
                    color="#000"
                />
                <StatCard
                    title="Monthly Sales (Global)"
                    value={`₱${Number(stats?.total_sales.monthly || 0).toLocaleString()}`}
                    icon={ArrowUpRight}
                    color="#000"
                />

            </div>

            <div className="dashboard-main-content">
                <div className="content-left">
                    <div className="dashboard-table-container admin-card">
                        <RecentOrdersTable
                            orders={recentOrders}
                            onMarkCompleted={handleMarkCompleted}
                        />
                    </div>
                </div>
                
                <div className="content-right" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <TopSellingProducts products={topSelling} />
                    <LowStockAlert products={lowStock} />
                </div>
            </div>

            {/* All Products Section */}
            <div className="admin-card" style={{ marginTop: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0 }}>Product Catalog</h2>
                        <p style={{ color: 'var(--admin-muted)', fontSize: '0.9rem' }}>Quick overview of all available items</p>
                    </div>
                    <button onClick={() => window.location.href = '/admin/products'} className="btn-secondary">View All</button>
                </div>
                
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', 
                    gap: '1.5rem' 
                }}>
                    {allProducts.map(product => {
                        const totalStock = (product.inventories || []).reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0);
                        return (
                            <div 
                                key={product.id} 
                                className="product-mini-card"
                                onClick={() => window.location.href = `/admin/products`}
                                style={{
                                    background: '#fff',
                                    border: '1px solid var(--admin-border)',
                                    borderRadius: '16px',
                                    padding: '12px',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                <div style={{ 
                                    width: '100%', 
                                    aspectRatio: '1/1', 
                                    borderRadius: '12px', 
                                    overflow: 'hidden',
                                    background: '#f8fafc',
                                    marginBottom: '12px'
                                }}>
                                    {product.image ? (
                                        <img 
                                            src={product.image.startsWith('http') ? product.image : `/storage/${product.image}`} 
                                            alt={product.name}
                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        />
                                    ) : (
                                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--admin-muted)' }}>
                                            <Package size={32} />
                                        </div>
                                    )}
                                </div>
                                <h4 style={{ fontSize: '0.9rem', fontWeight: '700', margin: '0 0 4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{product.name}</h4>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: '800', color: 'var(--admin-accent)' }}>₱{Number(product.price).toLocaleString()}</span>
                                    <span style={{ fontSize: '0.7rem', fontWeight: '700', color: totalStock <= 5 ? 'var(--admin-error)' : 'var(--admin-muted)' }}>
                                        {totalStock} in stock
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <style>{`
                .product-mini-card:hover {
                    transform: translateY(-4px);
                    box-shadow: var(--admin-shadow-hover);
                    border-color: var(--admin-accent) !important;
                }
            `}</style>

            <SystemModal
                show={alertModal.show}
                title={alertModal.title}
                message={alertModal.message}
                type="alert"
                onConfirm={() => setAlertModal({ show: false, message: "", title: "" })}
            />

            <Toast
                show={toast.show}
                message={toast.message}
                onClose={() => setToast({ show: false, message: "" })}
            />
        </div>
    );
}
