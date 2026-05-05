import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import API from "../../services/api";
import {
    ShoppingBag, User as UserIcon, X, Loader2,
    ChevronRight, Package, CheckCircle2,
    Clock, Truck, XCircle, RotateCcw, History, Search
} from "lucide-react";

const STATUS_META = {
    delivered: { label: "Delivered", color: "#22c55e", bg: "#f0fdf4" },
    cancelled: { label: "Cancelled", color: "#ef4444", bg: "#fef2f2" },
};

const STATUS_ICONS = {
    delivered: <CheckCircle2 size={13} />,
    cancelled: <XCircle size={13} />,
};

const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `/storage/${path.replace(/^\/?storage\//, '')}`;
};

export default function AdminHistory() {
    const [orders, setOrders] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("delivered");

    useEffect(() => { loadData(); }, []);

    const loadData = () => {
        setLoading(true);
        API.get("/admin/orders")
            .then(res => {
                const history = (res.data || []).filter(o => ['delivered', 'cancelled'].includes(o.status));
                setOrders(history);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    const formatDate = (d) =>
        new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const filtered = orders.filter(o => {
        const term = searchTerm.toLowerCase();
        const matchesTab = o.status === activeTab;
        const matchesSearch = !searchTerm
            || o.user?.name?.toLowerCase().includes(term)
            || o.user?.email?.toLowerCase().includes(term)
            || String(o.order_id).includes(term);
        
        return matchesTab && matchesSearch;
    });

    const getTabCount = (status) => orders.filter(o => o.status === status).length;

    return (
        <div className="admin-history-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Order History</h1>
                    <p className="admin-page-subtitle">Archive of all completed and cancelled orders for �toffe</p>
                </div>
                <div className="ac-stats" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: '700' }}>
                    <History size={20} />
                    <span>{orders.length} Archived Orders</span>
                </div>
            </header>

            {/* Toolbar */}
            <div className="ap-toolbar admin-card" style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '2.5rem', padding: '1.25rem 1.5rem' }}>
                <div className="search-wrapper" style={{ flex: 1, maxWidth: '500px', position: 'relative' }}>
                    <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder={`Search ${activeTab === 'delivered' ? 'completed' : 'cancelled'} history...`}
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="admin-input"
                        style={{ paddingLeft: '3rem' }}
                    />
                </div>
                
                <div className="ap-filters">
                    <button 
                        className={`filter-chip ${activeTab === 'delivered' ? 'active' : ''}`} 
                        onClick={() => setActiveTab('delivered')}
                    >
                        Completed
                    </button>
                    <button 
                        className={`filter-chip ${activeTab === 'cancelled' ? 'active' : ''}`} 
                        onClick={() => setActiveTab('cancelled')}
                    >
                        Cancelled
                    </button>
                </div>
            </div>

            <div className="admin-table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Amount</th>
                            <th>Status</th>
                            <th>Completed Date</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan="6" style={{ padding: '4rem', textAlign: 'center' }}><Loader2 className="animate-spin" /> Loading history...</td></tr>
                        ) : filtered.length > 0 ? filtered.map(o => {
                            const meta = STATUS_META[o.status] || STATUS_META.delivered;
                            const icon = STATUS_ICONS[o.status] || STATUS_ICONS.delivered;
                            return (
                                <tr key={o.order_id}>
                                    <td style={{ fontWeight: '800' }}>#{String(o.order_id).padStart(5, '0')}</td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '32px', height: '32px', background: '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.8rem' }}>
                                                {o.user?.name?.charAt(0)?.toUpperCase() || 'G'}
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{o.user?.name || 'Guest'}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{o.user?.email || '—'}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ fontWeight: '800' }}>₱{Number(o.total_amount || 0).toLocaleString()}</td>
                                    <td>
                                        <span style={{ 
                                            padding: '4px 12px', borderRadius: '50px', fontSize: '0.7rem', fontWeight: '800', textTransform: 'uppercase',
                                            background: meta.bg, color: meta.color, border: `1px solid ${meta.color}20`
                                        }}>
                                            {meta.label}
                                        </span>
                                    </td>
                                    <td style={{ color: 'var(--admin-muted)', fontSize: '0.85rem' }}>{formatDate(o.updated_at)}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button className="btn-table-icon" onClick={() => setSelectedOrder(o)}><ChevronRight size={16} /></button>
                                    </td>
                                </tr>
                            );
                        }) : (
                            <tr>
                                <td colSpan="6" style={{ padding: '4rem', textAlign: 'center', color: 'var(--admin-muted)' }}>
                                    <History size={44} strokeWidth={1.2} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                    <p>No archived orders found.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {selectedOrder && createPortal(
                <div className="admin-modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div className="admin-modal" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Order Summary</h3>
                            <button className="btn-table-icon" onClick={() => setSelectedOrder(null)}><X size={20} /></button>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                            <div className="admin-card" style={{ background: '#f8fafc', padding: '1.5rem', border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <div style={{ width: '48px', height: '48px', background: '#fff', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '900', border: '1px solid #e2e8f0' }}>
                                        #{String(selectedOrder.order_id).padStart(3, '0')}
                                    </div>
                                    <div>
                                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: '800' }}>{selectedOrder.user?.name}</p>
                                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--admin-muted)' }}>{selectedOrder.user?.email}</p>
                                    </div>
                                </div>
                            </div>

                            <div style={{ padding: '0 0.5rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                    <span style={{ color: 'var(--admin-muted)', fontWeight: '600' }}>Status</span>
                                    <span style={{ fontWeight: '800', textTransform: 'uppercase', color: STATUS_META[selectedOrder.status]?.color }}>{selectedOrder.status}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                                    <span style={{ color: 'var(--admin-muted)', fontWeight: '600' }}>Total Paid</span>
                                    <span style={{ fontWeight: '900', fontSize: '1.25rem' }}>₱{Number(selectedOrder.total_amount).toLocaleString()}</span>
                                </div>
                            </div>

                            <button className="btn-primary" style={{ width: '100%' }} onClick={() => setSelectedOrder(null)}>Close Archive</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
