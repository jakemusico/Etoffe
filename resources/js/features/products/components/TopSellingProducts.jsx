import React from 'react';
import { TrendingUp, Package } from 'lucide-react';

const TopSellingProducts = ({ products }) => {
    return (
        <div className="admin-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <TrendingUp size={20} /> Best Sellers
                </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {products.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--admin-muted)', padding: '2rem 0' }}>No sales data yet</p>
                ) : (
                    products.map((product, index) => (
                        <div key={product.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: index !== products.length - 1 ? '1px solid var(--admin-border)' : 'none' }}>
                            <div style={{ width: '28px', height: '28px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: '800' }}>
                                {index + 1}
                            </div>
                            <div style={{ width: '42px', height: '42px', background: '#f1f5f9', borderRadius: '8px', overflow: 'hidden' }}>
                                {product.image ? (
                                    <img src={`/storage/${product.image}`} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Package size={18} /></div>
                                )}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{product.name}</div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{product.total_sold} units sold</div>
                            </div>
                            <div style={{ fontWeight: '800', fontSize: '0.9rem', color: 'var(--admin-accent)' }}>
                                ₱{Number(product.total_revenue || 0).toLocaleString()}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default TopSellingProducts;
