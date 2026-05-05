import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import { 
    ChevronLeft, Package, Clock, Truck, CheckCircle, 
    XCircle, AlertTriangle, Hash, Calendar, CreditCard, 
    MapPin, User, ArrowRight, ExternalLink
} from "lucide-react";
import "./UserOrderDetails.css";
import Toast from "../../components/ui/Toast";

export default function UserOrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState({ show: false, message: "", type: "success" });

    useEffect(() => {
        loadOrderDetail();
    }, [id]);

    const loadOrderDetail = async () => {
        try {
            const res = await API.get(`/orders/${id}`);
            setOrder(res.data);
        } catch (err) {
            console.error("Error loading order detail:", err);
            setToast({
                show: true,
                message: "Failed to load order details.",
                type: "error"
            });
        } finally {
            setLoading(false);
        }
    };

    const getStatusMeta = (status) => {
        switch(status?.toLowerCase()) {
            case 'pending': return { label: 'PENDING', color: '#f59e0b', bg: '#fffbeb', icon: <Clock size={20} /> };
            case 'processing': return { label: 'PROCESSING', color: '#3b82f6', bg: '#eff6ff', icon: <Package size={20} /> };
            case 'shipped': return { label: 'OUT FOR DELIVERY', color: '#8b5cf6', bg: '#f5f3ff', icon: <Truck size={20} /> };
            case 'delivered': return { label: 'DELIVERED', color: '#10b981', bg: '#f0fdf4', icon: <CheckCircle size={20} /> };
            case 'cancelled': return { label: 'CANCELLED', color: '#ef4444', bg: '#fef2f2', icon: <XCircle size={20} /> };
            case 'payment_issue': return { label: 'PAYMENT REJECTED', color: '#ef4444', bg: '#fef2f2', icon: <AlertTriangle size={20} /> };
            default: return { label: 'UNKNOWN', color: '#6b7280', bg: '#f3f4f6', icon: <Clock size={20} /> };
        }
    };

    const getImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `/storage/${path}`;
    };

    if (loading) {
        return (
            <div className="uod-loading">
                <div className="uod-spinner"></div>
                <p>Fetching order details...</p>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="uod-error">
                <AlertTriangle size={48} />
                <h2>Order Not Found</h2>
                <p>We couldn't find the order you're looking for.</p>
                <Link to="/user/orders" className="btn-primary">Back to Orders</Link>
            </div>
        );
    }

    const meta = getStatusMeta(order.status);
    const orderDate = new Date(order.created_at).toLocaleString('en-US', { 
        month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' 
    });

    return (
        <div className="uod-container">
            <header className="uod-header">
                <button onClick={() => navigate('/user/orders')} className="uod-back-btn">
                    <ChevronLeft size={20} />
                    Back to Orders
                </button>
                <div className="uod-header-main">
                    <div>
                        <h1>Order #{String(order.order_id).padStart(8, '0').toUpperCase()}</h1>
                        <p className="uod-date">Placed on {orderDate}</p>
                    </div>
                    <div className="uod-status-badge" style={{ color: meta.color, background: meta.bg }}>
                        {meta.icon}
                        <span>{meta.label}</span>
                    </div>
                </div>
            </header>

            <div className="uod-grid">
                <div className="uod-main-content">
                    {/* Items Section */}
                    <section className="uod-section">
                        <div className="uod-section-header">
                            <Package size={18} />
                            <h2>Order Items</h2>
                        </div>
                        <div className="uod-items-list">
                            {order.items?.map((item, idx) => {
                                const inv = item.inventory;
                                const product = inv?.product || {};
                                const sizeName = inv?.size?.size_name || 'N/A';
                                const colorName = inv?.color?.color_name;
                                const price = item.price_at_purchase || product.price || 0;

                                return (
                                    <div key={idx} className="uod-item-card">
                                        <div className="uod-item-img">
                                            {product.image ? (
                                                <img src={getImageUrl(product.image)} alt={product.name} />
                                            ) : (
                                                <Package size={24} color="#ccc" />
                                            )}
                                        </div>
                                        <div className="uod-item-info">
                                            <h3>{product.name || 'Unknown Product'}</h3>
                                            <p className="uod-item-variant">
                                                Size: <strong>{sizeName}</strong>
                                                {colorName && <> • Color: <strong>{colorName}</strong></>}
                                            </p>
                                            <p className="uod-item-qty">Quantity: {item.quantity}</p>
                                        </div>
                                        <div className="uod-item-price">
                                            ₱{Number(price * item.quantity).toFixed(2)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="uod-summary-bar">
                            <div className="uod-summary-row">
                                <span>Subtotal</span>
                                <span>₱{Number(order.total_amount - (order.shipping_fee || 0)).toFixed(2)}</span>
                            </div>
                            {order.shipping_fee > 0 && (
                                <div className="uod-summary-row">
                                    <span>Shipping Fee</span>
                                    <span>₱{Number(order.shipping_fee).toFixed(2)}</span>
                                </div>
                            )}
                            <div className="uod-summary-row total">
                                <span>Total Amount</span>
                                <span>₱{Number(order.total_amount).toFixed(2)}</span>
                            </div>
                        </div>
                    </section>

                    {/* Timeline / Progress Section */}
                    <section className="uod-section">
                        <div className="uod-section-header">
                            <Clock size={18} />
                            <h2>Order Timeline</h2>
                        </div>
                        <div className="uod-timeline">
                            <div className={`uod-timeline-step ${['pending', 'processing', 'shipped', 'delivered'].includes(order.status) ? 'active' : ''}`}>
                                <div className="uod-step-icon"><Clock size={16} /></div>
                                <div className="uod-step-content">
                                    <p className="uod-step-title">Order Placed</p>
                                    <p className="uod-step-desc">Your order has been received and is waiting for verification.</p>
                                </div>
                            </div>
                            <div className={`uod-timeline-step ${['processing', 'shipped', 'delivered'].includes(order.status) ? 'active' : ''}`}>
                                <div className="uod-step-icon"><Package size={16} /></div>
                                <div className="uod-step-content">
                                    <p className="uod-step-title">Processing</p>
                                    <p className="uod-step-desc">Our team is preparing your items for shipment.</p>
                                </div>
                            </div>
                            <div className={`uod-timeline-step ${['shipped', 'delivered'].includes(order.status) ? 'active' : ''}`}>
                                <div className="uod-step-icon"><Truck size={16} /></div>
                                <div className="uod-step-content">
                                    <p className="uod-step-title">Out for Delivery</p>
                                    <p className="uod-step-desc">Your package is on its way to your delivery address.</p>
                                </div>
                            </div>
                            <div className={`uod-timeline-step ${order.status === 'delivered' ? 'active' : ''}`}>
                                <div className="uod-step-icon"><CheckCircle size={16} /></div>
                                <div className="uod-step-content">
                                    <p className="uod-step-title">Delivered</p>
                                    <p className="uod-step-desc">Order has been delivered successfully. Enjoy your purchase!</p>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="uod-sidebar">
                    {/* Delivery Section */}
                    <section className="uod-sidebar-section">
                        <div className="uod-section-header">
                            <MapPin size={18} />
                            <h2>Delivery Details</h2>
                        </div>
                        <div className="uod-sidebar-card">
                            <p className="uod-recipient-name">{order.recipient_name}</p>
                            <p className="uod-recipient-phone">{order.recipient_phone}</p>
                            <p className="uod-delivery-address">{order.delivery_address}</p>
                            
                            {order.shipping?.courier && (
                                <div className="uod-shipping-info">
                                    <div className="uod-courier-tag">
                                        <Truck size={14} />
                                        {order.shipping.courier.courier_name}
                                    </div>
                                    {order.shipping.tracking_number && (
                                        <p className="uod-tracking">Tracking: <span>{order.shipping.tracking_number}</span></p>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Payment Section */}
                    <section className="uod-sidebar-section">
                        <div className="uod-section-header">
                            <CreditCard size={18} />
                            <h2>Payment Method</h2>
                        </div>
                        <div className="uod-sidebar-card">
                            <div className="uod-payment-method">
                                {order.payment_method === 'gcash' ? (
                                    <><div className="uod-pm-icon gcash">G</div> GCash Transfer</>
                                ) : (
                                    <><div className="uod-pm-icon cod">₱</div> Cash on Delivery</>
                                )}
                            </div>
                            <div className="uod-payment-status">
                                Status: <span className={order.payment_status?.toLowerCase()}>{order.payment_status?.toUpperCase() || 'PENDING'}</span>
                            </div>
                            
                            {order.payment_method === 'gcash' && order.payment_receipt && (
                                <button 
                                    className="uod-view-receipt-btn"
                                    onClick={() => window.open(getImageUrl(order.payment_receipt), '_blank')}
                                >
                                    <ExternalLink size={14} />
                                    View Proof of Payment
                                </button>
                            )}
                        </div>
                    </section>


                </div>
            </div>

            <Toast 
                show={toast.show}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast(prev => ({ ...prev, show: false }))}
            />
        </div>
    );
}
