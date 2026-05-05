import React from 'react';
import { Eye, CheckCircle, Clock, ShoppingBag } from 'lucide-react';

const RecentOrdersTable = ({ orders, onMarkCompleted }) => {
    const getStatusStyles = (status) => {
        const s = status.toLowerCase();
        if (s === 'delivered') return { background: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0' };
        if (s === 'pending') return { background: '#fffbeb', color: '#d97706', borderColor: '#fef3c7' };
        if (s === 'processing') return { background: '#eff6ff', color: '#2563eb', borderColor: '#dbeafe' };
        return { background: '#f8fafc', color: '#64748b', borderColor: '#e2e8f0' };
    };

    return (
        <div className="admin-table-wrapper" style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Recent Sales</h3>
                <button 
                    onClick={() => window.location.href = '/admin/orders'}
                    style={{ background: 'none', border: 'none', fontSize: '0.75rem', fontWeight: '800', color: 'var(--admin-muted)', cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                >
                    View All Activity
                </button>
            </div>
            <div className="admin-table-container" style={{ border: 'none', borderRadius: 0 }}>
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Status</th>
                            <th>Amount</th>
                            <th style={{ textAlign: 'right' }}>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {orders.length === 0 ? (
                            <tr><td colSpan="5" style={{ padding: '4rem', textAlign: 'center', color: 'var(--admin-muted)' }}>No recent orders found</td></tr>
                        ) : (
                            orders.map(order => {
                                const styles = getStatusStyles(order.status);
                                return (
                                    <tr key={order.order_id}>
                                        <td style={{ fontWeight: '800' }}>#{String(order.order_id || '').padStart(5, '0')}</td>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <div style={{ width: '32px', height: '32px', background: '#f1f5f9', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: '800' }}>
                                                    {(order.user?.name || 'G').charAt(0)}
                                                </div>
                                                <div>
                                                    <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{order.user?.name || 'Guest'}</div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{order.email || order.user?.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            <span style={{ 
                                                padding: '4px 12px', borderRadius: '50px', fontSize: '0.7rem', fontWeight: '800', textTransform: 'uppercase',
                                                background: styles.background, color: styles.color, border: `1px solid ${styles.borderColor}`
                                            }}>
                                                {order.status}
                                            </span>
                                        </td>
                                        <td style={{ fontWeight: '800' }}>₱{Number(order.total_amount || 0).toLocaleString()}</td>
                                        <td style={{ textAlign: 'right', color: 'var(--admin-muted)', fontSize: '0.85rem' }}>
                                            {new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default RecentOrdersTable;
