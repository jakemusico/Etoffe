import React, { useEffect, useState, useMemo } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import {
    TrendingUp,
    ShoppingBag,
    Users,
    DollarSign,
    Calendar,
    Download,
    ChevronDown,
    ArrowUpRight,
    ArrowDownRight,
    AlertCircle,
    Package,
    CreditCard,
    CheckCircle2,
    XCircle,
    Truck,
    PieChart as PieChartIcon
} from "lucide-react";
import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
    Legend,
    AreaChart,
    Area
} from "recharts";
import "./AdminReports.css";

export default function AdminReports() {
    const [loading, setLoading] = useState(true);
    const [timeframe, setTimeframe] = useState("month");
    const [customRange, setCustomRange] = useState({ start: "", end: "" });
    const [reportData, setReportData] = useState(null);
    const [showRangePicker, setShowRangePicker] = useState(false);

    useEffect(() => {
        loadReport();
    }, [timeframe]);

    const loadReport = async () => {
        setLoading(true);
        try {
            let url = `/admin/reports/full?timeframe=${timeframe}`;
            if (timeframe === 'custom' && customRange.start && customRange.end) {
                url += `&start_date=${customRange.start}&end_date=${customRange.end}`;
            }
            const res = await API.get(url);
            setReportData(res.data);
        } catch (err) {
            console.error("Error loading report:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleApplyCustomRange = () => {
        setTimeframe('custom');
        setShowRangePicker(false);
        loadReport();
    };

    const exportToCSV = (data, filename) => {
        if (!data || data.length === 0) return;
        const headers = Object.keys(data[0]).join(",");
        const rows = data.map(obj => Object.values(obj).join(",")).join("\n");
        const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + rows;
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `${filename}_${new Date().toLocaleDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
    };

    const COLORS = ['#C9996B', '#5C4F4A', '#A39691', '#DCD5D0', '#5C766D', '#D9A05B'];

    if (loading && !reportData) return <LoadingScreen message="Assembling your business intelligence..." />;

    const { summary, sales_trends, product_performance, inventory_report, customer_analytics, order_stats, payment_stats } = reportData || {};

    return (
        <div className="admin-reports-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Executive Reports</h1>
                    <p className="admin-page-subtitle">Deep dive into your sales, inventory, and customer behavior.</p>
                </div>
                
                <div className="report-controls">
                    <div className="timeframe-selector">
                        {['today', 'week', 'month', 'year'].map(t => (
                            <button 
                                key={t} 
                                className={`tf-btn ${timeframe === t ? 'active' : ''}`}
                                onClick={() => setTimeframe(t)}
                            >
                                {t.charAt(0).toUpperCase() + t.slice(1)}
                            </button>
                        ))}
                        <div className="custom-range-wrapper">
                            <button 
                                className={`tf-btn ${timeframe === 'custom' ? 'active' : ''}`}
                                onClick={() => setShowRangePicker(!showRangePicker)}
                            >
                                <Calendar size={14} /> Custom
                            </button>
                            {showRangePicker && (
                                <div className="range-picker-popover admin-card">
                                    <div className="range-inputs">
                                        <input type="date" value={customRange.start} onChange={e => setCustomRange({...customRange, start: e.target.value})} className="admin-input" />
                                        <span>to</span>
                                        <input type="date" value={customRange.end} onChange={e => setCustomRange({...customRange, end: e.target.value})} className="admin-input" />
                                    </div>
                                    <button className="btn-primary" onClick={handleApplyCustomRange}>Apply Range</button>
                                </div>
                            )}
                        </div>
                    </div>
                    <button className="btn-secondary" onClick={() => window.print()}>
                        <Download size={16} /> Export PDF
                    </button>
                </div>
            </header>

            {/* ── Summary Section ── */}
            <div className="dashboard-grid">
                <div className="report-stat-card admin-card">
                    <div className="stat-icon-box"><DollarSign size={24} /></div>
                    <div className="stat-content">
                        <span className="stat-label">Total Sales</span>
                        <h2 className="stat-value">₱{Number(summary?.total_sales || 0).toLocaleString()}</h2>
                        <div className="stat-trend positive">
                            <ArrowUpRight size={14} /> 12% vs last period
                        </div>
                    </div>
                </div>
                <div className="report-stat-card admin-card">
                    <div className="stat-icon-box" style={{ background: '#f0f9ff', color: '#0369a1' }}><ShoppingBag size={24} /></div>
                    <div className="stat-content">
                        <span className="stat-label">Total Orders</span>
                        <h2 className="stat-value">{summary?.total_orders || 0}</h2>
                        <div className="stat-trend positive">
                            <ArrowUpRight size={14} /> 8.4% growth
                        </div>
                    </div>
                </div>
                <div className="report-stat-card admin-card">
                    <div className="stat-icon-box" style={{ background: '#f0fdf4', color: '#15803d' }}><Users size={24} /></div>
                    <div className="stat-content">
                        <span className="stat-label">Total Customers</span>
                        <h2 className="stat-value">{summary?.total_customers || 0}</h2>
                        <span className="stat-sub">{summary?.new_customers || 0} new this period</span>
                    </div>
                </div>
                <div className="report-stat-card admin-card">
                    <div className="stat-icon-box" style={{ background: '#faf5ff', color: '#7e22ce' }}><TrendingUp size={24} /></div>
                    <div className="stat-content">
                        <span className="stat-label">Avg. Order Value</span>
                        <h2 className="stat-value">₱{Number(summary?.average_order_value || 0).toLocaleString()}</h2>
                        <span className="stat-sub">Revenue per single checkout</span>
                    </div>
                </div>
            </div>

            {/* ── Middle: Charts & Analytics ── */}
            <div className="report-row-main">
                <div className="admin-card report-chart-container">
                    <div className="chart-header">
                        <h3>Sales Revenue Trend</h3>
                        <div className="chart-actions">
                            <button className="chart-action-btn" onClick={() => exportToCSV(sales_trends, "sales_trends")}>CSV</button>
                        </div>
                    </div>
                    <div className="chart-body">
                        <ResponsiveContainer width="100%" height={350}>
                            <AreaChart data={sales_trends}>
                                <defs>
                                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="var(--admin-accent)" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="var(--admin-accent)" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} tickFormatter={(val) => `₱${val/1000}k`} />
                                <Tooltip 
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                                    formatter={(value) => [`₱${value.toLocaleString()}`, 'Revenue']}
                                />
                                <Area type="monotone" dataKey="value" stroke="var(--admin-accent)" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="admin-card report-chart-container">
                    <div className="chart-header">
                        <h3>Order Status Distribution</h3>
                    </div>
                    <div className="chart-body" style={{ display: 'flex', alignItems: 'center' }}>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={order_stats?.by_status || []}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="count"
                                    nameKey="status"
                                >
                                    {(order_stats?.by_status || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="report-row-secondary">
                <div className="admin-card">
                    <div className="chart-header">
                        <h3>Best Selling Products</h3>
                    </div>
                    <div className="table-responsive">
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Units Sold</th>
                                    <th style={{ textAlign: 'right' }}>Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {product_performance?.best_selling.map((p, idx) => (
                                    <tr key={idx}>
                                        <td style={{ fontWeight: '700' }}>{p.name}</td>
                                        <td>{p.total_quantity}</td>
                                        <td style={{ textAlign: 'right', fontWeight: '800' }}>₱{Number(p.total_revenue).toLocaleString()}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="admin-card">
                    <div className="chart-header">
                        <h3>Payment Analytics</h3>
                    </div>
                    <div className="payment-stats-grid">
                        <div className="payment-method-box">
                            {payment_stats?.by_method.map((m, idx) => (
                                <div key={idx} className="pm-item">
                                    <div className="pm-info">
                                        <span className="pm-name">{m.payment_method}</span>
                                        <span className="pm-value">₱{Number(m.revenue).toLocaleString()}</span>
                                    </div>
                                    <div className="pm-progress">
                                        <div className="pm-bar" style={{ width: '70%', background: COLORS[idx % COLORS.length] }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="payment-summary">
                            <div className="ps-card">
                                <span>Paid Orders</span>
                                <strong>{payment_stats?.paid_vs_unpaid.find(p => p.payment_status === 'paid')?.count || 0}</strong>
                            </div>
                            <div className="ps-card un">
                                <span>Pending Payment</span>
                                <strong>{payment_stats?.paid_vs_unpaid.find(p => p.payment_status === 'pending')?.count || 0}</strong>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Bottom: Detailed Tables ── */}
            <div className="report-row-detailed">
                <div className="admin-card">
                    <div className="chart-header" style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <Users size={20} color="var(--admin-accent)" />
                            <h3 style={{ margin: 0 }}>Top Customers</h3>
                        </div>
                    </div>
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Customer Name</th>
                                <th>Email</th>
                                <th>Purchases</th>
                                <th style={{ textAlign: 'right' }}>Lifetime Value</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customer_analytics?.top_customers.map((c, idx) => (
                                <tr key={idx}>
                                    <td>{c.name}</td>
                                    <td style={{ color: 'var(--admin-muted)' }}>{c.email}</td>
                                    <td>{c.total_purchases} orders</td>
                                    <td style={{ textAlign: 'right', fontWeight: '800' }}>₱{Number(c.total_spent).toLocaleString()}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="admin-card">
                    <div className="chart-header" style={{ marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <Package size={20} color="var(--admin-accent)" />
                            <h3 style={{ margin: 0 }}>Inventory Health</h3>
                        </div>
                    </div>
                    <div className="inventory-health-content">
                        {inventory_report?.low_stock.length > 0 ? (
                            <div className="stock-alert-list">
                                {inventory_report.low_stock.map((s, idx) => (
                                    <div key={idx} className={`stock-alert-item ${s.total_stock === 0 ? 'critical' : 'warning'}`}>
                                        <div className="sai-info">
                                            <strong>{s.name}</strong>
                                            <span>Current stock: {s.total_stock}</span>
                                        </div>
                                        <span className="sai-badge">{s.total_stock === 0 ? 'Out of Stock' : 'Low Stock'}</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="all-clear">
                                <CheckCircle2 size={40} color="#10b981" />
                                <p>All inventory levels are healthy!</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style>{`
                .report-controls { display: flex; align-items: center; gap: 1.5rem; }
                .timeframe-selector { display: flex; background: #fff; border: 1px solid var(--admin-border); border-radius: 12px; padding: 4px; }
                .tf-btn { border: none; background: transparent; padding: 6px 16px; font-size: 0.85rem; font-weight: 700; border-radius: 8px; cursor: pointer; color: var(--admin-muted); transition: all 0.2s; }
                .tf-btn.active { background: var(--admin-accent); color: #fff; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
                .tf-btn:hover:not(.active) { background: #f1f5f9; color: var(--admin-ink); }
                
                .report-stat-card { display: flex; align-items: center; gap: 1.5rem; padding: 1.75rem !important; }
                .stat-icon-box { width: 56px; height: 56px; border-radius: 16px; background: var(--admin-accent-soft); color: var(--admin-accent); display: flex; align-items: center; justify-content: center; }
                .stat-label { font-size: 0.75rem; font-weight: 800; text-transform: uppercase; color: var(--admin-muted); letter-spacing: 0.05em; display: block; margin-bottom: 4px; }
                .stat-value { font-size: 1.5rem; font-weight: 900; margin: 0; color: var(--admin-ink); }
                .stat-trend { font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 4px; margin-top: 4px; }
                .stat-trend.positive { color: #10b981; }
                .stat-trend.negative { color: #ef4444; }
                .stat-sub { font-size: 0.75rem; color: var(--admin-muted); margin-top: 4px; display: block; }

                .report-row-main { display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; margin-bottom: 2rem; }
                .report-row-secondary { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem; }
                .report-row-detailed { display: grid; grid-template-columns: 1.5fr 1fr; gap: 2rem; }

                .chart-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
                .chart-header h3 { margin: 0; font-size: 1.1rem; font-weight: 800; }
                .chart-action-btn { background: #f8fafc; border: 1px solid #e2e8f0; padding: 4px 10px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; cursor: pointer; }

                .payment-stats-grid { display: flex; flex-direction: column; gap: 1.5rem; }
                .pm-item { margin-bottom: 1rem; }
                .pm-info { display: flex; justify-content: space-between; margin-bottom: 6px; }
                .pm-name { font-size: 0.85rem; font-weight: 700; }
                .pm-value { font-size: 0.85rem; font-weight: 800; }
                .pm-progress { height: 8px; background: #f1f5f9; border-radius: 10px; overflow: hidden; }
                .pm-bar { height: 100%; border-radius: 10px; }

                .payment-summary { display: flex; gap: 1rem; }
                .ps-card { flex: 1; padding: 1.25rem; background: #f0fdf4; border-radius: 12px; border: 1px solid #dcfce7; }
                .ps-card span { font-size: 0.75rem; font-weight: 700; color: #15803d; display: block; }
                .ps-card strong { font-size: 1.25rem; font-weight: 900; color: #166534; }
                .ps-card.un { background: #fef2f2; border-color: #fee2e2; }
                .ps-card.un span { color: #b91c1c; }
                .ps-card.un strong { color: #991b1b; }

                .custom-range-wrapper { position: relative; }
                .range-picker-popover { position: absolute; top: calc(100% + 10px); right: 0; width: 300px; padding: 1.5rem; z-index: 100; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); }
                .range-inputs { display: flex; align-items: center; gap: 10px; margin-bottom: 1rem; }
                .range-inputs span { color: var(--admin-muted); font-size: 0.8rem; }

                .stock-alert-item { display: flex; justify-content: space-between; align-items: center; padding: 1rem; border-radius: 12px; margin-bottom: 0.75rem; border: 1px solid transparent; }
                .stock-alert-item.critical { background: #fef2f2; border-color: #fee2e2; }
                .stock-alert-item.warning { background: #fffbeb; border-color: #fef3c7; }
                .sai-info strong { display: block; font-size: 0.9rem; }
                .sai-info span { font-size: 0.75rem; color: var(--admin-muted); }
                .sai-badge { font-size: 0.7rem; font-weight: 800; text-transform: uppercase; padding: 2px 8px; border-radius: 4px; }
                .critical .sai-badge { background: #fee2e2; color: #ef4444; }
                .warning .sai-badge { background: #fef3c7; color: #d97706; }

                .all-clear { text-align: center; padding: 3rem; }
                .all-clear p { margin-top: 1rem; color: var(--admin-muted); font-weight: 600; }

                @media print {
                    .admin-sidebar, .admin-top-header, .report-controls, .chart-actions { display: none !important; }
                    .admin-view-content { padding: 0 !important; }
                    .admin-card { border: none !important; box-shadow: none !important; }
                }
            `}</style>
        </div>
    );
}
