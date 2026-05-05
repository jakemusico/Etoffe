import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import SystemModal from "../../components/ui/SystemModal";
import Toast from "../../components/ui/Toast";
import { Truck, Plus, Edit2, Trash2, X, Loader2, Check, ShieldAlert } from "lucide-react";
import "./AdminCouriers.css";

export default function AdminCouriers() {
    const [couriers, setCouriers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingCourier, setEditingCourier] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [formData, setFormData] = useState({ courier_name: "", base_fee: "", is_active: true });
    const [toast, setToast] = useState({ show: false, message: "" });
    const [confirmModal, setConfirmModal] = useState({ show: false, id: null });

    useEffect(() => { fetchCouriers(); }, []);

    const fetchCouriers = async () => {
        setLoading(true);
        try {
            const res = await API.get("/admin/couriers");
            setCouriers(res.data || []);
        } catch (err) {
            console.error("Error fetching couriers:", err);
            setToast({ show: true, message: "Failed to load couriers." });
        } finally {
            setLoading(false);
        }
    };

    const openAddModal = () => {
        setEditingCourier(null);
        setFormData({ courier_name: "", base_fee: "", is_active: true });
        setShowModal(true);
    };

    const openEditModal = (courier) => {
        setEditingCourier(courier);
        setFormData({
            courier_name: courier.courier_name,
            base_fee: courier.base_fee,
            is_active: !!courier.is_active
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            if (editingCourier) {
                await API.put(`/admin/couriers/${editingCourier.courier_id}`, formData);
                setToast({ show: true, message: "Courier updated successfully!" });
            } else {
                await API.post("/admin/couriers", formData);
                setToast({ show: true, message: "Courier added successfully!" });
            }
            setShowModal(false);
            fetchCouriers();
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: "Error saving courier." });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = (id) => {
        setConfirmModal({ show: true, id });
    };

    const confirmDelete = async () => {
        try {
            await API.delete(`/admin/couriers/${confirmModal.id}`);
            setToast({ show: true, message: "Courier removed." });
            fetchCouriers();
        } catch (err) {
            setToast({ show: true, message: "Error deleting courier." });
        } finally {
            setConfirmModal({ show: false, id: null });
        }
    };

    if (loading && couriers.length === 0) return <LoadingScreen message="Loading couriers..." />;

    return (
        <div className="admin-couriers-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Couriers & Logistics</h1>
                    <p className="admin-page-subtitle">Manage shipping providers and base delivery fees.</p>
                </div>
                <button className="btn-primary" onClick={openAddModal}>
                    <Plus size={20} /> Add Courier
                </button>
            </header>

            <div className="ac-grid">
                {couriers.length === 0 && !loading && (
                    <div className="ac-empty">
                        <Truck size={48} strokeWidth={1.5} />
                        <p>No couriers configured yet.</p>
                    </div>
                )}
                {couriers.map(c => (
                    <div key={c.courier_id} className={`ac-card ${!c.is_active ? 'inactive' : ''}`}>
                        <div className="ac-card-icon">
                            <Truck size={28} />
                        </div>
                        <div className="ac-card-info">
                            <div className="ac-card-header">
                                <h3>{c.courier_name}</h3>
                                <span className={`ac-status-badge ${c.is_active ? 'active' : 'inactive'}`}>
                                    {c.is_active ? "Active" : "Inactive"}
                                </span>
                            </div>
                            <div className="ac-card-meta">
                                <span className="ac-fee-label">Standard Delivery Fee</span>
                                <p className="ac-card-fee">
                                    P{c.base_fee ? Number(c.base_fee).toFixed(2) : "0.00"}
                                </p>
                            </div>
                        </div>
                        <div className="ac-card-actions">
                            <button className="ac-btn-edit" onClick={() => openEditModal(c)} title="Edit">
                                <Edit2 size={16} />
                            </button>
                            <button className="ac-btn-delete" onClick={() => handleDelete(c.courier_id)} title="Delete">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {showModal && createPortal(
                <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="admin-modal ac-modal" onClick={e => e.stopPropagation()}>
                        <button className="ac-modal-close" onClick={() => setShowModal(false)}><X size={20} /></button>
                        
                        <div className="ac-modal-header">
                            <div className="ac-modal-icon">
                                <Truck size={24} />
                            </div>
                            <div>
                                <h3 className="ac-modal-title">{editingCourier ? "Edit Courier" : "New Courier"}</h3>
                                <p className="ac-modal-sub">Configure shipping provider details.</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="ac-form">
                            <div className="form-group">
                                <label>Courier Name</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. Lalamove, J&T Express" 
                                    value={formData.courier_name}
                                    onChange={e => setFormData({ ...formData, courier_name: e.target.value })}
                                    required
                                    className="admin-input"
                                />
                            </div>
                            <div className="form-group">
                                <label>Base Shipping Fee (₱)</label>
                                <input 
                                    type="number" 
                                    step="0.01"
                                    placeholder="0.00" 
                                    value={formData.base_fee}
                                    onChange={e => setFormData({ ...formData, base_fee: e.target.value })}
                                    required
                                    className="admin-input"
                                />
                            </div>
                            <div className="form-group ac-toggle-group">
                                <label className="ac-toggle">
                                    <input 
                                        type="checkbox" 
                                        checked={formData.is_active}
                                        onChange={e => setFormData({ ...formData, is_active: e.target.checked })}
                                    />
                                    <span className="ac-toggle-slider"></span>
                                    <span className="ac-toggle-label">Active & Available for Checkout</span>
                                </label>
                            </div>

                            <div className="ac-modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : (editingCourier ? "Save Changes" : "Create Courier")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            <SystemModal 
                show={confirmModal.show} 
                title="Delete Courier" 
                message="Are you sure you want to remove this courier? This may affect existing orders linked to this provider." 
                onConfirm={confirmDelete} 
                onCancel={() => setConfirmModal({ show: false, id: null })} 
            />
            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}
