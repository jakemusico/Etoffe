import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { Plus, Trash2, Ticket, Calendar, Hash, Users, Loader2, X } from "lucide-react";
import Toast from "../../components/ui/Toast";
import SystemModal from "../../components/ui/SystemModal";
import "./AdminDiscounts.css";

export default function AdminDiscounts() {
    const [discounts, setDiscounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({
        code: "", discount_type: "percentage", value: "", start_date: "", end_date: "", usage_limit: ""
    });
    const [isSaving, setIsSaving] = useState(false);
    const [toast, setToast] = useState({ show: false, message: "" });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const res = await API.get("/admin/discounts");
            setDiscounts(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            const res = await API.post("/admin/discounts", formData);
            setDiscounts([res.data, ...discounts]);
            setShowModal(false);
            setFormData({ code: "", discount_type: "percentage", value: "", start_date: "", end_date: "", usage_limit: "" });
            setToast({ show: true, message: "Discount code created!" });
        } catch (err) {
            setToast({ show: true, message: "Error creating discount." });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            await API.delete(`/admin/discounts/${id}`);
            setDiscounts(discounts.filter(d => d.discount_id !== id));
            setToast({ show: true, message: "Discount deleted." });
        } catch (err) {
            setToast({ show: true, message: "Error deleting discount." });
        }
    };

    if (loading) return <div className="admin-loading-screen"><Loader2 className="animate-spin" /></div>;

    return (
        <div className="admin-discounts-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Promotions & Discounts</h1>
                    <p className="admin-page-subtitle">Drive sales with custom coupon codes and limited-time offers.</p>
                </div>
                <button className="btn-primary" onClick={() => setShowModal(true)}>
                    <Plus size={18} /> New Coupon
                </button>
            </header>

            <div className="discounts-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '2rem' }}>
                {discounts.length === 0 && <div className="empty-state" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '5rem', color: 'var(--admin-muted)' }}>No active promotions.</div>}
                {discounts.map(discount => (
                    <div key={discount.discount_id} className="admin-card" style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--admin-accent-soft)', padding: '0.5rem 1rem', borderRadius: '10px' }}>
                                <Ticket size={20} />
                                <span style={{ fontWeight: '800', letterSpacing: '0.05em' }}>{discount.code}</span>
                            </div>
                            <button className="btn-table-icon" style={{ color: 'var(--admin-error)' }} onClick={() => handleDelete(discount.discount_id)}>
                                <Trash2 size={18} />
                            </button>
                        </div>

                        <div className="discount-details" style={{ display: 'grid', gap: '1rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.95rem' }}>
                                <Hash size={16} color="var(--admin-muted)" />
                                <span style={{ fontWeight: '700' }}>{discount.discount_type === 'percentage' ? `${discount.value}% OFF` : `₱${discount.value} OFF`}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--admin-muted)' }}>
                                <Calendar size={16} />
                                <span>{new Date(discount.start_date).toLocaleDateString()} - {new Date(discount.end_date).toLocaleDateString()}</span>
                            </div>
                            {discount.usage_limit && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.85rem', color: 'var(--admin-muted)' }}>
                                    <Users size={16} />
                                    <span>Limit: {discount.usage_limit} uses</span>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {showModal && (
                <div className="admin-modal-overlay">
                    <div className="admin-modal bubble-effect">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '800' }}>Create New Discount</h3>
                            <button onClick={() => setShowModal(false)} className="btn-table-icon"><X /></button>
                        </div>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                            <div className="form-group">
                                <label>Promo Code</label>
                                <input 
                                    className="admin-input" 
                                    placeholder="e.g. SUMMER50" 
                                    value={formData.code}
                                    onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})}
                                    required
                                />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="form-group">
                                    <label>Type</label>
                                    <select className="admin-input" value={formData.discount_type} onChange={e => setFormData({...formData, discount_type: e.target.value})}>
                                        <option value="percentage">Percentage (%)</option>
                                        <option value="fixed">Fixed Amount (₱)</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Value</label>
                                    <input className="admin-input" type="number" value={formData.value} onChange={e => setFormData({...formData, value: e.target.value})} required />
                                </div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                                <div className="form-group">
                                    <label>Start Date</label>
                                    <input className="admin-input" type="date" value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} required />
                                </div>
                                <div className="form-group">
                                    <label>End Date</label>
                                    <input className="admin-input" type="date" value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} required />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Usage Limit (Optional)</label>
                                <input className="admin-input" type="number" placeholder="No limit" value={formData.usage_limit} onChange={e => setFormData({...formData, usage_limit: e.target.value})} />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" /> : "Create Promotion"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}
