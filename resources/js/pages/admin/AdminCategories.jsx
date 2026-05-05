import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import SystemModal from "../../components/ui/SystemModal";
import Toast from "../../components/ui/Toast";
import { FolderPlus, Trash2, Edit2, Search, X, Loader2, Tag } from "lucide-react";
import "./AdminCategories.css";

export default function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({ name: "" });
    const [isSaving, setIsSaving] = useState(false);
    const [toast, setToast] = useState({ show: false, message: "" });
    const [confirmDelete, setConfirmDelete] = useState({ show: false, id: null });

    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        setLoading(true);
        try {
            const res = await API.get("/admin/categories");
            setCategories(res.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const openAddModal = () => {
        setEditingCategory(null);
        setFormData({ name: "" });
        setShowModal(true);
    };

    const openEditModal = (cat) => {
        setEditingCategory(cat);
        setFormData({ name: cat.name });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            if (editingCategory) {
                await API.put(`/admin/categories/${editingCategory.id}`, formData);
                setToast({ show: true, message: "Category updated successfully" });
            } else {
                await API.post("/admin/categories", formData);
                setToast({ show: true, message: "Category created successfully" });
            }
            loadCategories();
            setShowModal(false);
        } catch (err) {
            setToast({ show: true, message: "Error saving category" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!confirmDelete.id) return;
        try {
            await API.delete(`/admin/categories/${confirmDelete.id}`);
            setToast({ show: true, message: "Category deleted" });
            loadCategories();
            setConfirmDelete({ show: false, id: null });
        } catch (err) {
            setToast({ show: true, message: "Cannot delete category (it may have products)" });
        }
    };

    const filtered = categories.filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="admin-categories-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Product Categories</h1>
                    <p className="admin-page-subtitle">Organize your products for better navigation and store discovery.</p>
                </div>
                <button className="btn-primary" onClick={openAddModal}>
                    <FolderPlus size={18} /> Add Category
                </button>
            </header>

            <div className="ac-toolbar admin-card" style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem', marginBottom: '2.5rem' }}>
                <div className="search-wrapper" style={{ flex: 1, maxWidth: '500px', position: 'relative' }}>
                    <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input 
                        type="text" 
                        placeholder="Search categories..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="admin-input"
                        style={{ paddingLeft: '3rem' }}
                    />
                </div>
                <div className="ac-stats" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: '700' }}>
                    <Tag size={18} />
                    <span>{categories.length} Categories</span>
                </div>
            </div>

            {loading ? <LoadingScreen message="Loading categories..." /> : (
                <div className="ac-grid">
                    {filtered.map(cat => (
                        <div key={cat.id} className="ac-card admin-card" style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', padding: '1.5rem' }}>
                            <div className="ac-card-icon" style={{ width: '54px', height: '54px', background: 'var(--admin-accent)', color: '#fff', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyCenter: 'center', justifyContent: 'center' }}>
                                <Tag size={24} />
                            </div>
                            <div className="ac-card-info" style={{ flex: 1 }}>
                                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800' }}>{cat.name}</h3>
                            </div>
                            <div className="ac-card-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                                <button className="btn-table-icon" onClick={() => openEditModal(cat)}><Edit2 size={16} /></button>
                                <button className="btn-table-icon" style={{ color: 'var(--admin-error)' }} onClick={() => setConfirmDelete({ show: true, id: cat.id })}><Trash2 size={16} /></button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="admin-modal-overlay">
                    <div className="admin-modal bubble-effect">
                        <div className="ap-modal-header">
                            <h3 className="ap-modal-title">{editingCategory ? "Edit Category" : "New Category"}</h3>
                            <button className="ap-modal-close" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="ap-form">
                            <div className="form-group">
                                <label>Category Name</label>
                                <input 
                                    className="admin-input"
                                    placeholder="e.g. Summer Collection"
                                    value={formData.name}
                                    onChange={e => setFormData({ name: e.target.value })}
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSaving}>
                                    {isSaving ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <SystemModal 
                show={confirmDelete.show}
                title="Delete Category?"
                message="Are you sure? This action cannot be undone if the category is empty."
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete({ show: false, id: null })}
                type="danger"
            />

            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}

