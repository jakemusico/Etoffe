import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import Toast from "../../components/ui/Toast";
import "./AdminOrders.css";
import {
    ShoppingBag, User as UserIcon, X, Loader2,
    ChevronRight, Package, Calendar, Hash, CheckCircle2, CheckCircle,
    Clock, Truck, XCircle, RotateCcw, CreditCard, ShieldCheck, Check, Search
} from "lucide-react";

const STATUS_META = {
    pending:          { label: "Pending",          color: "#f59e0b", bg: "#fffbeb", dot: "#f59e0b" },
    processing:       { label: "Processing",       color: "#3b82f6", bg: "#eff6ff", dot: "#3b82f6" },
    shipped:          { label: "Out for Delivery", color: "#8b5cf6", bg: "#f5f3ff", dot: "#8b5cf6" },
    delivered:        { label: "Delivered",        color: "#22c55e", bg: "#f0fdf4", dot: "#22c55e" },
    cancelled:        { label: "Cancelled",        color: "#ef4444", bg: "#fef2f2", dot: "#ef4444" },
    payment_issue:    { label: "Payment Issue",    color: "#dc2626", bg: "#fef2f2", dot: "#dc2626" },
};

const STATUS_ICONS = {
    pending:          <Clock size={13} />,
    processing:       <RotateCcw size={13} />,
    shipped:          <Truck size={13} />,
    delivered:        <CheckCircle2 size={13} />,
    cancelled:        <XCircle size={13} />,
    payment_issue:    <ShieldCheck size={13} />,
};

const STATUS_FILTERS = [
    { label: "All Orders",       value: "" },
    { label: "Pending",          value: "pending" },
    { label: "Processing",       value: "processing" },
    { label: "Out for Delivery", value: "shipped" },
];

const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `/storage/${path.replace(/^\/?storage\//, '')}`;
};

export default function AdminOrders() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedStatus, setSelectedStatus] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [toast, setToast] = useState({ show: false, message: "" });
    const [rejectModal, setRejectModal] = useState({ show: false, reason: "", preset: "" });
    const [verifyModal, setVerifyModal] = useState({ show: false });
    const [couriers, setCouriers] = useState([]);
    const [shippingData, setShippingData] = useState({
        courier_id: "",
        tracking_number: "",
        estimated_delivery: ""
    });

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        setLoading(true);
        const startTime = Date.now();
        try {
            const [ordersRes, couriersRes] = await Promise.all([
                API.get("/admin/orders"),
                API.get("/admin/couriers")
            ]);
            
            const active = (ordersRes.data || []).filter(o => !['delivered', 'cancelled'].includes(o.status));
            setOrders(active);
            setCouriers(couriersRes.data || []);
        } catch (err) {
            console.error("Error loading orders data:", err);
        } finally {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 1500 - elapsed);
            setTimeout(() => setLoading(false), remaining);
        }
    };

    const formatDate = (d) =>
        new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const formatDateTime = (d) =>
        new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const generateTrackingNumber = (courierName, orderId) => {
        if (!courierName || !orderId) return "";
        const prefixes = {
            'J&T Express': 'JNT',
            'LBC Express': 'LBC',
            'Flash Express': 'FLS',
            'Ninja Van': 'NVN',
            '2GO Express': '2GO',
        };
        const prefix = prefixes[courierName] || courierName.substring(0, 3).toUpperCase();
        const random = Math.floor(1000 + Math.random() * 9000);
        return `${prefix}-${String(orderId).padStart(5, '0')}-${random}`;
    };

    const openOrder = (order) => {
        setSelectedOrder(order);
        setSelectedStatus(order.status || 'pending');
        
        let trackingNum = order.shipping?.tracking_number;
        if (!trackingNum && order.shipping?.courier) {
            trackingNum = generateTrackingNumber(order.shipping.courier.courier_name, order.order_id);
        }

        setShippingData({
            courier_id: order.shipping?.courier_id || "",
            tracking_number: trackingNum || "",
            estimated_delivery: order.shipping?.estimated_delivery?.split(' ')[0] || ""
        });
    };

    const closeModal = () => {
        setSelectedOrder(null);
        setSelectedStatus(null);
        setShippingData({ courier_id: "", tracking_number: "", estimated_delivery: "" });
    };

    const updateOrderStatus = async () => {
        if (!selectedOrder || !selectedStatus) return;
        setIsSaving(true);
        try {
            // Update main status
            await API.put(`/admin/orders/${selectedOrder.order_id}/status`, { status: selectedStatus });
            
            // If shipping, update logistics
            if (selectedStatus === 'shipped') {
                // Ensure we have a tracking number if it was auto-generated
                await API.post(`/admin/orders/${selectedOrder.order_id}/shipping`, {
                    ...shippingData,
                    shipping_status: 'shipped'
                });
            }

            setToast({ show: true, message: "Order and Logistics updated!" });
            
            if (['delivered', 'cancelled'].includes(selectedStatus)) {
                setTimeout(() => navigate("/admin/history"), 1000);
            } else {
                loadData();
                closeModal();
            }
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: err.response?.data?.message || "Error updating order" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleConfirmVerify = async () => {
        if (!selectedOrder) return;
        setIsSaving(true);
        try {
            await API.put(`/admin/orders/${selectedOrder.order_id}/status`, { payment_status: 'verified' });
            setToast({ show: true, message: "Payment verified successfully" });
            setOrders(prev => prev.map(o => o.order_id === selectedOrder.order_id ? { ...o, payment_status: 'verified' } : o));
            setSelectedOrder({ ...selectedOrder, payment_status: 'verified' });
            setVerifyModal({ show: false });
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: err.response?.data?.message || "Error verifying payment" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleRejectPayment = async () => {
        if (!selectedOrder || !rejectModal.reason) return;
        setIsSaving(true);
        try {
            const res = await API.put(`/admin/orders/${selectedOrder.order_id}/status`, { 
                payment_status: 'rejected',
                rejection_reason: rejectModal.reason
            });
            
            setToast({ show: true, message: "Payment rejected successfully" });
            
            // Update local state
            setOrders(prev => prev.map(o => o.order_id === selectedOrder.order_id ? { ...o, ...res.data.order } : o));
            
            // Automatically exit modals and go back to orders list
            setTimeout(() => {
                setRejectModal({ show: false, reason: "", preset: "" });
                closeModal();
            }, 600);
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: err.response?.data?.message || "Error rejecting payment" });
        } finally {
            setIsSaving(false);
        }
    };

    // Filter locally for speed
    const filtered = orders.filter(o => {
        const matchStatus = !filterStatus || o.status === filterStatus;
        const term = searchTerm.toLowerCase();
        const matchSearch = !searchTerm
            || o.user?.name?.toLowerCase().includes(term)
            || o.user?.email?.toLowerCase().includes(term)
            || String(o.order_id).includes(term);
        return matchStatus && matchSearch;
    });

    const statusCounts = STATUS_FILTERS.slice(1).reduce((acc, s) => {
        acc[s.value] = orders.filter(o => o.status === s.value).length;
        return acc;
    }, {});

    if (loading) return <LoadingScreen message="Loading order management..." />;
    return (
        <div className="admin-orders-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Manage Orders</h1>
                    <p className="admin-page-subtitle">Real-time oversight of customer orders and logistics for �toffe</p>
                </div>
                <div className="ac-stats" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: '700' }}>
                    <ShoppingBag size={20} />
                    <span>{orders.length} Active Orders</span>
                </div>
            </header>

            {/* Toolbar */}
            <div className="ap-toolbar admin-card" style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '2.5rem', padding: '1.25rem 1.5rem' }}>
                <div className="search-wrapper" style={{ flex: 1, maxWidth: '500px', position: 'relative' }}>
                    <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder="Search by ID, name or email..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="admin-input"
                        style={{ paddingLeft: '3rem' }}
                    />
                </div>
                
                <div className="ap-filters">
                    {STATUS_FILTERS.map(s => (
                        <button
                            key={s.value}
                            className={`filter-chip ${filterStatus === s.value ? "active" : ""}`}
                            onClick={() => setFilterStatus(s.value)}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── Orders Table ── */}
            <div className="admin-table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Amount</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Date</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length > 0 ? filtered.map(o => {
                            const meta = STATUS_META[o.status] || STATUS_META.pending;
                            const icon = STATUS_ICONS[o.status] || STATUS_ICONS.pending;
                            return (
                                <tr key={o.order_id} onClick={() => openOrder(o)}>
                                    <td>
                                        <span className="ao-order-id">#{String(o.order_id).padStart(5, '0')}</span>
                                    </td>
                                    <td>
                                        <div className="ao-customer">
                                            <div className="ao-avatar">
                                                {o.user?.name?.charAt(0)?.toUpperCase() || 'G'}
                                            </div>
                                            <div>
                                                <p className="ao-cname">{o.user?.name || 'Guest'}</p>
                                                <p className="ao-cemail">{o.user?.email || '—'}</p>
                                                {o.user?.phone && <p className="ao-cphone" style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '2px' }}>{o.user.phone}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <span className="ao-item-count">
                                            {(o.items || []).length} item{(o.items || []).length !== 1 ? 's' : ''}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="ao-amount">₱{Number(o.total_amount || 0).toFixed(2)}</span>
                                    </td>
                                    <td>
                                        <span style={{ 
                                            display: 'inline-flex', 
                                            alignItems: 'center', 
                                            gap: '4px',
                                            padding: '4px 8px', 
                                            background: o.payment_method === 'gcash' ? '#eff6ff' : '#f0fdf4', 
                                            color: o.payment_method === 'gcash' ? '#1d4ed8' : '#15803d', 
                                            borderRadius: '6px', 
                                            fontSize: '0.75rem', 
                                            fontWeight: '700',
                                            textTransform: 'uppercase'
                                        }}>
                                            {o.payment_method === 'gcash' ? <CreditCard size={12} /> : <Package size={12} />}
                                            {o.payment_method === 'gcash' ? 'GCash' : 'COD'}
                                        </span>
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span className="ao-status-badge" style={{ color: meta.color, background: meta.bg }}>
                                                {icon} {meta.label}
                                            </span>
                                            {Boolean(o.is_reuploaded) && (
                                                <span className="ao-updated-badge" title="Customer re-uploaded the payment receipt">
                                                    UPDATED
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="ao-date">
                                        {formatDate(o.created_at)}
                                    </td>
                                    <td>
                                        <ChevronRight size={16} className="ao-chevron" />
                                    </td>
                                </tr>
                            );
                        }) : (
                            <tr>
                                <td colSpan="8" className="ao-empty">
                                    <ShoppingBag size={44} strokeWidth={1.2} />
                                    <p>No orders found.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* ── Order Detail Modal ── */}
            {selectedOrder && createPortal(
                <div className="admin-modal-overlay" onClick={closeModal}>
                    <div className="ao-detail-modal" onClick={e => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div className="ao-detail-header">
                            <div className="ao-detail-title-row">
                                <div>
                                    <h3 className="ao-detail-title">Order #{String(selectedOrder.order_id).padStart(5, '0')}</h3>
                                    <p className="ao-detail-sub">{formatDateTime(selectedOrder.created_at)}</p>
                                </div>
                                {(() => {
                                    const m = STATUS_META[selectedOrder.status] || STATUS_META.pending;
                                    return (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <span className="ao-status-badge ao-badge-lg" style={{ color: m.color, background: m.bg }}>
                                                {STATUS_ICONS[selectedOrder.status]} {m.label}
                                            </span>
                                            {Boolean(selectedOrder.is_reuploaded) && (
                                                <span className="ao-updated-badge lg">
                                                    RE-UPLOADED
                                                </span>
                                            )}
                                        </div>
                                    );
                                })()}
                            </div>
                            <button className="ap-modal-close" onClick={closeModal}><X size={18} /></button>
                        </div>

                        {/* Customer Info */}
                        <div className="ao-detail-section">
                            <p className="ao-detail-section-label"><UserIcon size={14} /> Customer Information</p>
                            <div className="ao-detail-customer">
                                <div className="ao-avatar ao-avatar-lg">
                                    {selectedOrder.user?.name?.charAt(0)?.toUpperCase() || 'G'}
                                </div>
                                <div>
                                    <p className="ao-cname">{selectedOrder.user?.name || 'Guest User'}</p>
                                    <p className="ao-cemail">{selectedOrder.user?.email || '—'}</p>
                                    {selectedOrder.user?.phone && (
                                        <p className="ao-cphone" style={{ fontSize: '0.85rem', color: 'var(--muted)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                                            {selectedOrder.user.phone}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Shipping & Logistics Summary */}
                        <div className="ao-detail-section" style={{ background: '#f8fafc', border: '1px solid var(--border-light)', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <p className="ao-detail-section-label" style={{ marginBottom: '12px' }}><Truck size={14} /> Shipping & Logistics</p>
                                {selectedOrder.shipping?.courier ? (
                                    <span style={{ background: 'var(--primary-light)', color: 'var(--primary)', padding: '4px 10px', borderRadius: '50px', fontSize: '0.75rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Truck size={12} /> {selectedOrder.shipping.courier.courier_name}
                                    </span>
                                ) : (
                                    <span style={{ background: '#fff1f2', color: '#e11d48', padding: '4px 10px', borderRadius: '50px', fontSize: '0.75rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px', border: '1px solid #fecdd3' }}>
                                        <XCircle size={12} /> NO COURIER ASSIGNED
                                    </span>
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <div style={{ background: '#fff', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', flexShrink: 0 }}>
                                    <Clock size={16} />
                                </div>
                                <div>
                                    <p style={{ margin: '0 0 4px 0', fontSize: '0.75rem', color: 'var(--muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Delivery Address</p>
                                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink)', lineHeight: '1.4', fontWeight: '500' }}>{selectedOrder.delivery_address || 'No address specified'}</p>
                                </div>
                            </div>
                        </div>

                        {/* Items */}
                        <div className="ao-detail-section">
                            <p className="ao-detail-section-label"><Package size={14} /> Order Items</p>
                            <div className="ao-items-list">
                                {(selectedOrder.items || []).map((item, idx) => {
                                    const inv = item.inventory;
                                    const product = inv?.product || {};
                                    const sizeName = inv?.size?.size_name;
                                    const colorName = inv?.color?.color_name;
                                    
                                    return (
                                        <div key={idx} className="ao-item-row">
                                            <div className="ao-item-img">
                                                {product.image
                                                    ? <img src={getImageUrl(product.image)} alt={product.name} />
                                                    : <Package size={18} strokeWidth={1.5} />
                                                }
                                            </div>
                                            <div className="ao-item-info">
                                                <p className="ao-item-name">{product.name || 'Unknown Item'}</p>
                                                <p className="ao-item-meta">
                                                    Qty: <strong>{item.quantity}</strong>
                                                    {sizeName && <> &nbsp;·&nbsp; Size: <strong>{sizeName}</strong></>}
                                                    {colorName && <> &nbsp;·&nbsp; Color: <strong>{colorName}</strong></>}
                                                </p>
                                            </div>
                                            <p className="ao-item-price">₱{(Number(item.price_at_purchase || 0) * Number(item.quantity || 0)).toFixed(2)}</p>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Payment Details */}
                        <div className="ao-detail-section">
                            <p className="ao-detail-section-label"><CreditCard size={14} /> Payment & Billing</p>
                            <div className="ao-payment-details" style={{ padding: '16px', background: 'var(--bg)', borderRadius: '16px', border: '1px solid var(--border-light)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        {selectedOrder.payment_method === 'gcash' ? (
                                            <div style={{ background: '#0052ff', color: '#fff', padding: '8px', borderRadius: '10px' }}><CreditCard size={20} /></div>
                                        ) : (
                                            <div style={{ background: '#10b981', color: '#fff', padding: '8px', borderRadius: '10px' }}><Package size={20} /></div>
                                        )}
                                        <div>
                                            <p style={{ margin: 0, fontWeight: '800', fontSize: '1rem', color: 'var(--ink)' }}>
                                                {selectedOrder.payment_method === 'gcash' ? 'GCash Transfer' : 'Cash on Delivery'}
                                            </p>
                                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)', fontWeight: '600' }}>
                                                PAYMENT STATUS: <span style={{ color: selectedOrder.payment_status === 'verified' ? '#10b981' : (selectedOrder.payment_status === 'rejected' ? '#ef4444' : '#f59e0b'), textTransform: 'uppercase' }}>{selectedOrder.payment_status || 'Pending'}</span>
                                            </p>
                                        </div>
                                    </div>
                                    {selectedOrder.payment_method === 'gcash' && selectedOrder.payment_status !== 'verified' && (
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button 
                                                className="btn-small-outline" 
                                                style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', borderColor: '#10b981', background: '#f0fdf4', padding: '6px 12px', borderRadius: '8px', fontWeight: '700' }}
                                                onClick={() => setVerifyModal({ show: true })}
                                                disabled={isSaving}
                                            >
                                                <ShieldCheck size={14} />
                                                Verify
                                            </button>
                                            <button 
                                                className="btn-small-outline" 
                                                style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#ef4444', borderColor: '#ef4444', background: '#fef2f2', padding: '6px 12px', borderRadius: '8px', fontWeight: '700' }}
                                                onClick={() => setRejectModal({ show: true, reason: "", preset: "" })}
                                                disabled={isSaving}
                                            >
                                                <XCircle size={14} />
                                                Reject
                                            </button>
                                        </div>
                                    )}
                                </div>
                                {selectedOrder.payment_method === 'gcash' && selectedOrder.payment_receipt && (
                                    <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed var(--border)' }}>
                                        <p style={{ margin: '0 0 10px 0', fontSize: '0.85rem', fontWeight: '700', color: 'var(--ink)' }}>Transaction Receipt:</p>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                            <div style={{ background: '#fff', padding: '6px', borderRadius: '12px', border: '1px solid var(--border-light)', display: 'inline-block', cursor: 'pointer', transition: 'transform 0.2s' }} className="receipt-preview-wrap" onClick={() => window.open(getImageUrl(selectedOrder.payment_receipt), '_blank')}>
                                                <img src={getImageUrl(selectedOrder.payment_receipt)} alt="Payment Receipt" style={{ maxHeight: '140px', maxWidth: '140px', objectFit: 'cover', borderRadius: '8px' }} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <p style={{ margin: '0 0 10px 0', fontSize: '0.8rem', color: 'var(--muted)', lineHeight: '1.4' }}>Please inspect the receipt carefully to ensure the reference number and amount match the order.</p>
                                                <button 
                                                    className="btn-secondary" 
                                                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', fontSize: '0.85rem', fontWeight: '700', width: '100%', justifyContent: 'center' }}
                                                    onClick={(e) => { e.preventDefault(); window.open(getImageUrl(selectedOrder.payment_receipt), '_blank'); }}
                                                >
                                                    <Search size={16} /> View Full Receipt
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Total */}
                        <div className="ao-total-bar">
                            <span style={{ fontSize: '1rem', opacity: 0.9 }}>Order Total</span>
                            <span className="ao-total-price">₱{Number(selectedOrder.total_amount || 0).toFixed(2)}</span>
                        </div>

                        {/* Status Selection (Simplified as dots or chips) */}
                        <div className="ao-detail-section">
                            <p className="ao-detail-section-label" style={{ marginBottom: '1rem' }}><RotateCcw size={14} /> Update Order Progress</p>
                            <div className="ao-status-options">
                                {Object.entries(STATUS_META)
                                    .filter(([key]) => key !== 'payment_issue')
                                    .map(([key, meta]) => {
                                        const isActive = selectedStatus === key;
                                        return (
                                            <button 
                                                key={key}
                                                className={`ao-status-opt ${isActive ? 'active' : ''}`}
                                                onClick={() => setSelectedStatus(key)}
                                                style={{ 
                                                    background: isActive ? meta.bg : '#fff',
                                                    color: isActive ? meta.color : 'var(--muted)',
                                                    borderColor: isActive ? meta.color : 'var(--border-light)'
                                                }}
                                            >
                                                {isActive ? <CheckCircle size={14} /> : <div className="ao-dot-opt" style={{ background: meta.dot }}></div>}
                                                {meta.label}
                                            </button>
                                        );
                                    })}
                            </div>
                        </div>

                        {/* Logistics Form (Visible if status is Shipped) */}
                        {selectedStatus === 'shipped' && (
                            <div className="ao-detail-section" style={{ animation: 'slideDown 0.3s ease', background: '#f5f3ff', border: '1px solid #ddd6fe', margin: '0 2rem 1.5rem 2rem', borderRadius: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', padding: '1.5rem 1.5rem 0 1.5rem' }}>
                                    <p className="ao-detail-section-label" style={{ color: '#7c3aed', margin: 0 }}><Truck size={14} /> Shipping Logistics</p>
                                    {selectedOrder.shipping?.courier && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fff', padding: '6px 12px', borderRadius: '10px', border: '1px solid #ddd6fe', fontSize: '0.8rem', fontWeight: '800' }}>
                                            <span style={{ color: '#7c3aed' }}>COURIER:</span> {selectedOrder.shipping.courier.courier_name}
                                        </div>
                                    )}
                                </div>
                                <div className="ao-shipping-form" style={{ padding: '0 1.5rem 1.5rem 1.5rem' }}>
                                    {!selectedOrder.shipping?.courier && (
                                        <div className="form-group" style={{ marginBottom: '1rem' }}>
                                            <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '6px' }}>Assign Courier (Required)</label>
                                            <select 
                                                className="admin-input" 
                                                value={shippingData.courier_id} 
                                                onChange={e => {
                                                    const cid = e.target.value;
                                                    const courier = couriers.find(c => c.courier_id == cid);
                                                    setShippingData({
                                                        ...shippingData, 
                                                        courier_id: cid,
                                                        tracking_number: generateTrackingNumber(courier?.courier_name, selectedOrder.order_id)
                                                    });
                                                }}
                                                required
                                                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #ef4444', background: '#fff', fontWeight: '600' }}
                                            >
                                                <option value="">Select a courier...</option>
                                                {couriers.map(c => <option key={c.courier_id} value={c.courier_id}>{c.courier_name}</option>)}
                                            </select>
                                        </div>
                                    )}
                                    <div className="form-row" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                        <div className="form-group">
                                            <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '6px' }}>Tracking #</label>
                                            <input 
                                                className="admin-input" 
                                                placeholder="e.g. JNT-123456" 
                                                value={shippingData.tracking_number}
                                                onChange={e => setShippingData({...shippingData, tracking_number: e.target.value})}
                                                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #ddd6fe' }}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#4c1d95', display: 'block', marginBottom: '6px' }}>Est. Delivery</label>
                                            <input 
                                                type="date" 
                                                className="admin-input" 
                                                value={shippingData.estimated_delivery}
                                                onChange={e => setShippingData({...shippingData, estimated_delivery: e.target.value})}
                                                style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #ddd6fe' }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Actions */}
                        <div className="modal-actions" style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn-secondary" onClick={closeModal} style={{ flex: 1, padding: '14px', borderRadius: '12px', fontWeight: '700' }} disabled={isSaving}>
                                Cancel
                            </button>
                            <button
                                className="btn-primary"
                                onClick={updateOrderStatus}
                                disabled={isSaving || selectedStatus === selectedOrder.status}
                                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '14px', borderRadius: '12px', fontWeight: '800', background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', color: 'white', border: 'none', boxShadow: '0 4px 15px rgba(124, 58, 237, 0.25)' }}
                            >
                                {isSaving ? <><Loader2 size={18} className="animate-spin" /> Updating...</> : <><CheckCircle size={18} /> Confirm Changes</>}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />

            {/* ── Verify Confirmation Modal ── */}
            {verifyModal.show && createPortal(
                <div className="admin-modal-overlay" style={{ zIndex: 3000 }} onClick={() => setVerifyModal({ show: false })}>
                    <div className="admin-modal bubble-effect" style={{ maxWidth: '450px' }} onClick={e => e.stopPropagation()}>
                        <div className="ap-modal-header">
                            <div className="ap-modal-icon" style={{ background: '#ecfdf5', color: '#10b981', borderColor: '#d1fae5' }}>
                                <ShieldCheck size={24} />
                            </div>
                            <div>
                                <h3 className="ap-modal-title">Verify Payment</h3>
                                <p className="ap-modal-sub">Confirm that this GCash payment is valid</p>
                            </div>
                        </div>
                        
                        <div style={{ padding: '0 2rem 1.5rem 2rem' }}>
                            <p style={{ margin: 0, fontSize: '0.95rem', color: '#475569', lineHeight: '1.5' }}>
                                Are you sure you want to verify this payment? This will allow the order to proceed to the processing stage.
                            </p>
                        </div>

                        <div className="modal-actions" style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                            <button className="btn-secondary" onClick={() => setVerifyModal({ show: false })} style={{ flex: 1 }}>
                                Cancel
                            </button>
                            <button 
                                className="btn-primary" 
                                style={{ flex: 1, background: '#10b981' }}
                                onClick={handleConfirmVerify}
                                disabled={isSaving}
                            >
                                {isSaving ? "Verifying..." : "Yes, Verify"}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* ── Reject Modal ── */}
            {rejectModal.show && createPortal(
                <div className="admin-modal-overlay" style={{ zIndex: 3000 }} onClick={() => setRejectModal({ ...rejectModal, show: false })}>
                    <div className="admin-modal bubble-effect" style={{ maxWidth: '450px' }} onClick={e => e.stopPropagation()}>
                        <div className="ap-modal-header">
                            <div className="ap-modal-icon" style={{ background: '#fef2f2', color: '#ef4444', borderColor: '#fee2e2' }}>
                                <XCircle size={24} />
                            </div>
                            <div>
                                <h3 className="ap-modal-title">Reject Payment</h3>
                                <p className="ap-modal-sub">Inform the customer about the payment issue</p>
                            </div>
                        </div>

                        <div className="ap-form">
                            <div className="form-group">
                                <label>Quick Reason</label>
                                <select 
                                    className="admin-input"
                                    value={rejectModal.preset}
                                    onChange={e => setRejectModal({ ...rejectModal, preset: e.target.value, reason: e.target.value !== 'Others' ? e.target.value : rejectModal.reason })}
                                >
                                    <option value="">Select a reason...</option>
                                    <option value="Invalid / Fake Receipt">Invalid / Fake Receipt</option>
                                    <option value="Wrong Amount">Wrong Amount</option>
                                    <option value="Blurry / Unclear Receipt">Blurry / Unclear Receipt</option>
                                    <option value="Duplicate Payment">Duplicate Payment</option>
                                    <option value="Others">Others (Type below)</option>
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Detailed Reason</label>
                                <textarea 
                                    className="admin-input"
                                    rows="3"
                                    placeholder="Explain why the payment was rejected..."
                                    value={rejectModal.reason}
                                    onChange={e => setRejectModal({ ...rejectModal, reason: e.target.value })}
                                    style={{ resize: 'none' }}
                                />
                            </div>

                            <div className="modal-actions" style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                                <button className="btn-secondary" onClick={() => setRejectModal({ ...rejectModal, show: false })} style={{ flex: 1 }}>
                                    Cancel
                                </button>
                                <button 
                                    className="btn-primary" 
                                    style={{ flex: 1, background: '#ef4444' }}
                                    disabled={!rejectModal.reason || isSaving}
                                    onClick={handleRejectPayment}
                                >
                                    {isSaving ? "Processing..." : "Confirm Rejection"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

