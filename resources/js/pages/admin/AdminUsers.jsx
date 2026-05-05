import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { Users, Search, UserPlus, Mail, Shield, Trash2, Loader2, Edit2, X } from "lucide-react";
import { createPortal } from "react-dom";
import Toast from "../../components/ui/Toast";
import SystemModal from "../../components/ui/SystemModal";

export default function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [toast, setToast] = useState({ show: false, message: "" });
    const [deleteModal, setDeleteModal] = useState({ show: false, userId: null });
    const [editModal, setEditModal] = useState({ show: false, user: null });
    const [isSaving, setIsSaving] = useState(false);
    const [selectedRole, setSelectedRole] = useState("");

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        setLoading(true);
        const startTime = Date.now();
        try {
            const res = await API.get("/admin/users");
            setUsers(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error("Error loading users:", err);
            setToast({ show: true, message: "Failed to load users." });
        } finally {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 1500 - elapsed);
            setTimeout(() => setLoading(false), remaining);
        }
    };

    const handleDeleteUser = async () => {
        try {
            await API.delete(`/admin/users/${deleteModal.userId}`);
            setUsers(users.filter(u => u.id !== deleteModal.userId));
            setToast({ show: true, message: "User deleted successfully." });
        } catch (err) {
            setToast({ show: true, message: "Error deleting user." });
        } finally {
            setDeleteModal({ show: false, userId: null });
        }
    };

    const handleOpenEdit = (user) => {
        setEditModal({ show: true, user });
        setSelectedRole(user.role || 'customer');
    };

    const handleUpdateRole = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await API.put(`/admin/users/${editModal.user.id}/role`, { role: selectedRole });
            setUsers(users.map(u => u.id === editModal.user.id ? { ...u, role: selectedRole } : u));
            setToast({ show: true, message: "User role updated successfully!" });
            setEditModal({ show: false, user: null });
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: "Error updating user role." });
        } finally {
            setIsSaving(false);
        }
    };

    const filteredUsers = users.filter(u => 
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) return <LoadingScreen message="Loading user directory..." />;

    return (
        <div className="admin-users-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">User Management</h1>
                    <p className="admin-page-subtitle">Manage accounts and permissions for the {"\u00C9toffe"} platform.</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div className="search-wrapper" style={{ position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                        <input 
                            type="text" 
                            className="admin-input" 
                            placeholder="Search users..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ paddingLeft: '40px', width: '300px' }}
                        />
                    </div>
                </div>
            </header>

            <div className="admin-table-container admin-card">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Joined</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.length > 0 ? filteredUsers.map(user => (
                            <tr key={user.id}>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800' }}>
                                            {user.name?.[0] || 'U'}
                                        </div>
                                        <span style={{ fontWeight: '700' }}>{user.name}</span>
                                    </div>
                                </td>
                                <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--admin-muted)' }}>
                                        <Mail size={14} /> {user.email}
                                    </div>
                                </td>
                                <td>
                                    <span style={{ 
                                        padding: '4px 10px', 
                                        borderRadius: '50px', 
                                        fontSize: '0.75rem', 
                                        fontWeight: '800', 
                                        background: user.role === 'admin' ? '#fef2f2' : '#f0fdf4',
                                        color: user.role === 'admin' ? '#ef4444' : '#22c55e',
                                        textTransform: 'uppercase'
                                    }}>
                                        {user.role || 'customer'}
                                    </span>
                                </td>
                                <td style={{ color: 'var(--admin-muted)', fontSize: '0.85rem' }}>
                                    {new Date(user.created_at).toLocaleDateString()}
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                        <button 
                                            className="btn-icon" 
                                            style={{ 
                                                color: 'var(--admin-accent)', 
                                                background: 'var(--admin-surface)',
                                                border: '1px solid var(--admin-border)',
                                                borderRadius: '8px',
                                                padding: '6px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                            onClick={() => handleOpenEdit(user)}
                                            title="Edit Role"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button 
                                            className="btn-icon" 
                                            style={{ 
                                                color: '#ef4444',
                                                background: 'var(--admin-surface)',
                                                border: '1px solid var(--admin-border)',
                                                borderRadius: '8px',
                                                padding: '6px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                            onClick={() => setDeleteModal({ show: true, userId: user.id })}
                                            title="Delete User"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan="5" style={{ textAlign: 'center', padding: '4rem' }}>
                                    <Users size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                                    <p style={{ color: 'var(--admin-muted)' }}>No users found.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <SystemModal 
                show={deleteModal.show}
                title="Delete User"
                message="Are you sure you want to permanently delete this user account? This cannot be undone."
                onConfirm={handleDeleteUser}
                onCancel={() => setDeleteModal({ show: false, userId: null })}
            />

            {editModal.show && createPortal(
                <div className="admin-modal-overlay" onClick={() => setEditModal({ show: false, user: null })}>
                    <div className="admin-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '400px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Edit User Role</h3>
                            <button 
                                onClick={() => setEditModal({ show: false, user: null })}
                                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', padding: '5px', cursor: 'pointer' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
                            <div style={{ 
                                width: '64px', 
                                height: '64px', 
                                borderRadius: '50%', 
                                background: 'var(--admin-accent-soft)', 
                                color: 'var(--admin-accent)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.5rem',
                                fontWeight: '800',
                                margin: '0 auto 1rem'
                            }}>
                                {editModal.user.name?.[0]}
                            </div>
                            <h4 style={{ margin: 0 }}>{editModal.user.name}</h4>
                            <p style={{ color: 'var(--admin-muted)', fontSize: '0.9rem', margin: '4px 0' }}>{editModal.user.email}</p>
                        </div>

                        <form onSubmit={handleUpdateRole}>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', fontWeight: '700', color: 'var(--admin-muted)' }}>ASSIGN ROLE</label>
                                <select 
                                    className="admin-input"
                                    value={selectedRole}
                                    onChange={(e) => setSelectedRole(e.target.value)}
                                    style={{ width: '100%' }}
                                >
                                    <option value="customer">Customer</option>
                                    <option value="admin">Administrator</option>
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: '12px', marginTop: '2rem' }}>
                                <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setEditModal({ show: false, user: null })}>Cancel</button>
                                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : "Update Role"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}
