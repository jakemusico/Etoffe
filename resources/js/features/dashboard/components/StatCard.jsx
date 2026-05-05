import React from 'react';
import { TrendingUp } from 'lucide-react';

const StatCard = ({ title, value, subValue, change, icon: Icon }) => {
    return (
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ 
                width: '42px', height: '42px', 
                background: 'var(--admin-accent-soft)', color: 'var(--admin-ink)', 
                borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' 
            }}>
                {Icon && <Icon size={22} />}
            </div>
            <div>
                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: '700', color: 'var(--admin-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</p>
                <h2 style={{ margin: '4px 0', fontSize: '1.75rem', fontWeight: '900', letterSpacing: '-0.02em' }}>{value}</h2>
                {subValue && <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--admin-muted)' }}>{subValue}</p>}
                {change !== undefined && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '8px', fontSize: '0.8rem', fontWeight: '800', color: change >= 0 ? 'var(--admin-success)' : 'var(--admin-error)' }}>
                        {change >= 0 ? '+' : ''}{change}% <TrendingUp size={14} style={{ transform: change < 0 ? 'rotate(90deg)' : 'none' }} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default StatCard;
