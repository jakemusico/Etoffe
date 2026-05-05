import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Package, ChevronRight, X } from 'lucide-react';

const LowStockAlert = ({ products }) => {
    const [showModal, setShowModal] = useState(false);

    // Filter items based on exact stock rules
    const outOfStockItems = products.filter(p => p.stock === 0);
    const lowStockItems = products.filter(p => p.stock > 0 && p.stock <= 5);

    const getImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `/storage/${path.replace(/^\/?storage\//, '')}`;
    };

    return (
        <>
            <div 
                className="admin-card" 
                onClick={() => products.length > 0 && setShowModal(true)}
                style={{ cursor: products.length > 0 ? 'pointer' : 'default', transition: 'all 0.3s ease', border: products.length > 0 ? '1px solid #fee2e2' : '1px solid var(--admin-border)' }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>Inventory Status</h3>
                    <span style={{ 
                        padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: '800',
                        background: products.length > 0 ? '#fef2f2' : '#f0fdf4',
                        color: products.length > 0 ? '#ef4444' : '#10b981'
                    }}>
                        {products.length} Issues
                    </span>
                </div>
                
                <div style={{ padding: '1rem 0', textAlign: 'center' }}>
                    {products.length === 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                            <div style={{ background: '#f0fdf4', color: '#10b981', padding: '12px', borderRadius: '50%' }}>
                                <CheckCircle size={32} />
                            </div>
                            <p style={{ color: 'var(--admin-muted)', fontWeight: '700', fontSize: '0.9rem' }}>All stock levels healthy</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                            <div style={{ background: '#fef2f2', color: '#ef4444', padding: '12px', borderRadius: '50%' }}>
                                <AlertCircle size={32} />
                            </div>
                            <div style={{ textAlign: 'center' }}>
                                <p style={{ color: 'var(--admin-ink)', fontWeight: '800', fontSize: '1.1rem', margin: '0 0 4px' }}>
                                    {products.length} Inventory Alerts
                                </p>
                                <p style={{ color: 'var(--admin-muted)', fontSize: '0.8rem', fontWeight: '600' }}>
                                    {outOfStockItems.length} out of stock, {lowStockItems.length} low stock
                                </p>
                            </div>
                            <div style={{ 
                                display: 'flex', alignItems: 'center', gap: '4px', 
                                color: '#ef4444', fontSize: '0.75rem', fontWeight: '800', 
                                textTransform: 'uppercase', marginTop: '0.5rem', letterSpacing: '0.05em'
                            }}>
                                Resolve Issues <ChevronRight size={14} />
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Detailed Modal List */}
            {showModal && (
                <div className="admin-modal-overlay" style={{ zIndex: 3000 }} onClick={() => setShowModal(false)}>
                    <div className="admin-modal" style={{ maxWidth: '600px', padding: 0, overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
                        <div style={{ padding: '1.5rem 2rem', borderBottom: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ background: '#fef2f2', color: '#ef4444', padding: '8px', borderRadius: '10px' }}>
                                    <AlertCircle size={22} />
                                </div>
                                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Stock Alerts</h3>
                            </div>
                            <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--admin-muted)' }}>
                                <X size={24} />
                            </button>
                        </div>
                        
                        <div style={{ maxHeight: '50vh', overflowY: 'auto', padding: '1.5rem' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {products.map(product => (
                                    <div key={product.id} style={{ 
                                        display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', 
                                        background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '16px' 
                                    }}>
                                        <div style={{ width: '50px', height: '50px', borderRadius: '10px', overflow: 'hidden', background: '#fff', flexShrink: 0 }}>
                                            {product.image ? (
                                                <img src={getImageUrl(product.image)} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            ) : (
                                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1' }}>
                                                    <Package size={20} />
                                                </div>
                                            )}
                                        </div>
                                        
                                        <div style={{ flex: 1 }}>
                                            <p style={{ margin: '0 0 4px', fontWeight: '700', color: 'var(--admin-ink)', fontSize: '0.9rem' }}>{product.name}</p>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {product.size && (
                                                    <span style={{ 
                                                        background: '#fff', padding: '2px 8px', borderRadius: '6px', 
                                                        fontSize: '0.65rem', fontWeight: '800', border: '1px solid #e2e8f0', color: 'var(--admin-muted)'
                                                    }}>
                                                        {product.size}
                                                    </span>
                                                )}
                                                <span style={{ color: product.stock === 0 ? '#ef4444' : '#f59e0b', fontSize: '0.7rem', fontWeight: '800', textTransform: 'uppercase' }}>
                                                    {product.status}
                                                </span>
                                            </div>
                                        </div>

                                        <div style={{ textAlign: 'right' }}>
                                            <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: '900', color: product.stock === 0 ? '#ef4444' : 'var(--admin-ink)' }}>
                                                {product.stock}
                                            </p>
                                            <span style={{ fontSize: '0.65rem', color: 'var(--admin-muted)', textTransform: 'uppercase', fontWeight: '700' }}>In Stock</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ padding: '1.5rem 2rem', borderTop: '1px solid var(--admin-border)', display: 'flex', justifyContent: 'flex-end', background: '#fff' }}>
                            <button 
                                className="btn-primary" 
                                onClick={() => {
                                    setShowModal(false);
                                    window.location.href = '/admin/products';
                                }}
                            >
                                Manage Inventory
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default LowStockAlert;
