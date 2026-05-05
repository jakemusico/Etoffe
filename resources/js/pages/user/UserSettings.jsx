import React, { useState, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import {
    User, Save, Loader2, KeyRound, BellRing, ShieldCheck,
    Smartphone, UploadCloud, CheckCircle2, Pencil, X
} from "lucide-react";
import Toast from "../../components/ui/Toast";
import "./UserSettings.css";

export default function UserSettings() {
    const location = useLocation();
    const isAdminMode = location.pathname.startsWith("/admin");

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState("profile");
    const [passwords, setPasswords] = useState({ current: "", newPass: "", confirm: "" });
    const [toast, setToast] = useState({ show: false, message: "", type: "success" });

    // GCash state
    const [gcash, setGcash] = useState({ number: "", qr: null });
    const [gcashPreview, setGcashPreview] = useState(null);
    const [gcashEditing, setGcashEditing] = useState(false);
    const [isSavingGcash, setIsSavingGcash] = useState(false);
    const qrInputRef = useRef(null);

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const [userRes, settRes] = await Promise.all([
                API.get("/user"),
                API.get("/settings").catch(() => ({ data: {} }))
            ]);
            setUser(userRes.data);
            const s = settRes.data || {};
            setGcash({ number: s.gcash_number || "", qr: s.gcash_qr || null });
            if (s.gcash_qr) {
                setGcashPreview(`/storage/${s.gcash_qr.replace(/^storage\//, "")}`);
            }
        } catch (err) {
            console.error("Error fetching settings:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        try {
            await API.post("/user/profile", { 
                first_name: user.first_name, 
                last_name: user.last_name,
                email: user.email, 
                phone: user.phone 
            });
            setToast({ show: true, message: "Profile updated successfully!", type: "success" });
            localStorage.setItem("user", JSON.stringify(user));
            window.dispatchEvent(new Event("userUpdated"));
        } catch (err) {
            setToast({ show: true, message: "Failed to update profile.", type: "error" });
        } finally {
            setIsSaving(false);
        }
    };

    const handlePasswordChange = async (e) => {
        e.preventDefault();
        if (passwords.newPass !== passwords.confirm) {
            setToast({ show: true, message: "New passwords do not match.", type: "error" });
            return;
        }
        setIsSaving(true);
        try {
            await API.put("/user/password", {
                current_password: passwords.current,
                password: passwords.newPass,
                password_confirmation: passwords.confirm,
            });
            setToast({ show: true, message: "Password changed successfully!", type: "success" });
            setPasswords({ current: "", newPass: "", confirm: "" });
        } catch (err) {
            setToast({ show: true, message: err.response?.data?.message || "Failed to update password.", type: "error" });
        } finally {
            setIsSaving(false);
        }
    };

    const handleQrChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setGcash(prev => ({ ...prev, qrFile: file }));
            const reader = new FileReader();
            reader.onloadend = () => setGcashPreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleGcashSave = async (e) => {
        e.preventDefault();
        setIsSavingGcash(true);
        try {
            const data = new FormData();
            data.append("gcash_number", gcash.number);
            if (gcash.qrFile) data.append("gcash_qr", gcash.qrFile);
            await API.post("/admin/settings", data, { headers: { "Content-Type": "multipart/form-data" } });
            setToast({ show: true, message: "GCash settings saved!", type: "success" });
            setGcashEditing(false);
            fetchSettings();
        } catch (err) {
            setToast({ show: true, message: "Failed to save GCash settings.", type: "error" });
        } finally {
            setIsSavingGcash(false);
        }
    };

    if (loading) return <LoadingScreen message="Loading settings..." />;

    const tabs = [
        { id: "profile",  label: "Profile Info",   icon: <User size={18} /> },
        { id: "password", label: "Password",        icon: <KeyRound size={18} /> },
        { id: "notifs",   label: "Notifications",   icon: <BellRing size={18} /> },
        { id: "privacy",  label: "Privacy",         icon: <ShieldCheck size={18} /> },
        ...(isAdminMode ? [{ id: "gcash", label: "GCash / Payment", icon: <Smartphone size={18} /> }] : []),
    ];

    return (
        <div className={`us-container ${isAdminMode ? "page-content-inner" : ""}`}>
            <header className={isAdminMode ? "admin-page-header" : "us-header"}>
                <div>
                    <h1 className={isAdminMode ? "admin-page-title" : ""}>Settings</h1>
                    <p className={isAdminMode ? "admin-page-subtitle" : ""}>
                        Manage your account preferences and security settings.
                    </p>
                </div>
            </header>

            <div className="us-grid">
                {/* ── Left Sidebar ── */}
                <div className="us-sidebar">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            className={`us-nav-btn ${activeTab === tab.id ? "active" : ""}`}
                            onClick={() => setActiveTab(tab.id)}
                        >
                            {tab.icon}
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* ── Main Content ── */}
                <main className="us-main-content">

                    {/* Profile Tab */}
                    {activeTab === "profile" && (
                        <section className="us-section">
                            <h2>Personal Information</h2>
                            <form onSubmit={handleSave} className="us-form">
                                <div className="us-form-group" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label>First Name</label>
                                        <input
                                            type="text"
                                            value={user?.first_name || ""}
                                            onChange={(e) => setUser({ ...user, first_name: e.target.value })}
                                            placeholder="First Name"
                                        />
                                    </div>
                                    <div>
                                        <label>Last Name</label>
                                        <input
                                            type="text"
                                            value={user?.last_name || ""}
                                            onChange={(e) => setUser({ ...user, last_name: e.target.value })}
                                            placeholder="Last Name"
                                        />
                                    </div>
                                </div>
                                <div className="us-form-group">
                                    <label>Email Address</label>
                                    <input type="email" value={user?.email || ""} readOnly className="us-readonly" />
                                    <span className="us-input-hint">Email cannot be changed for security reasons.</span>
                                </div>
                                <div className="us-form-group">
                                    <label>Phone Number</label>
                                    <input
                                        type="text"
                                        value={user?.phone || ""}
                                        onChange={(e) => setUser({ ...user, phone: e.target.value })}
                                        placeholder="e.g. +63 912 345 6789"
                                    />
                                </div>
                                <button type="submit" className="us-save-btn" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                                    Save Changes
                                </button>
                            </form>
                        </section>
                    )}

                    {/* Password Tab */}
                    {activeTab === "password" && (
                        <section className="us-section">
                            <h2>Change Password</h2>
                            <form onSubmit={handlePasswordChange} className="us-form">
                                <div className="us-form-group">
                                    <label>Current Password</label>
                                    <input type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} placeholder="Enter your current password" required />
                                </div>
                                <div className="us-form-group">
                                    <label>New Password</label>
                                    <input type="password" value={passwords.newPass} onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })} placeholder="Enter new password" required />
                                </div>
                                <div className="us-form-group">
                                    <label>Confirm New Password</label>
                                    <input type="password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} placeholder="Confirm new password" required />
                                </div>
                                <button type="submit" className="us-save-btn" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : <KeyRound size={18} />}
                                    Update Password
                                </button>
                            </form>
                        </section>
                    )}

                    {/* Notifications Tab */}
                    {activeTab === "notifs" && (
                        <section className="us-section">
                            <h2>Notification Preferences</h2>
                            <div className="us-notif-list">
                                {[
                                    { label: "Order Updates", desc: "Get notified when your order status changes." },
                                    { label: "Promotions & Offers", desc: "Receive exclusive deals and discounts." },
                                    { label: "New Arrivals", desc: "Be the first to know about new products." },
                                ].map((item, i) => (
                                    <div key={i} className="us-notif-row">
                                        <div>
                                            <p className="us-notif-label">{item.label}</p>
                                            <p className="us-notif-desc">{item.desc}</p>
                                        </div>
                                        <label className="us-toggle">
                                            <input type="checkbox" defaultChecked={i === 0} />
                                            <span className="us-toggle-slider" />
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Privacy Tab */}
                    {activeTab === "privacy" && (
                        <section className="us-section">
                            <h2>Privacy Settings</h2>
                            <div className="us-privacy-info">
                                <ShieldCheck size={48} strokeWidth={1.2} />
                                <h3>Your data is protected</h3>
                                <p>{"\u00C9toffe"} does not sell your personal information to third parties. Your data is used only to improve your shopping experience.</p>
                            </div>
                        </section>
                    )}

                    {/* GCash Tab — Admin Only */}
                    {activeTab === "gcash" && isAdminMode && (
                        <section className="us-section us-gcash-section">
                            {/* Header */}
                            <div className="us-gcash-hd">
                                <div>
                                    <h2>GCash Payment Settings</h2>
                                    <p className="us-gcash-hd-sub">Customers will use these details to send payment during checkout.</p>
                                </div>
                                {!gcashEditing ? (
                                    <button className="us-gcash-edit-trigger" onClick={() => setGcashEditing(true)}>
                                        <Pencil size={15} /> Edit
                                    </button>
                                ) : (
                                    <button className="us-gcash-cancel-trigger" onClick={() => setGcashEditing(false)}>
                                        <X size={15} /> Cancel
                                    </button>
                                )}
                            </div>

                            {/* View Mode */}
                            {!gcashEditing && (
                                <div className="us-gcash-view">
                                    {/* QR */}
                                    <div className="us-gcash-qr-box">
                                        {gcashPreview ? (
                                            <img src={gcashPreview} alt="GCash QR Code" />
                                        ) : (
                                            <div className="us-gcash-qr-empty">
                                                <UploadCloud size={32} strokeWidth={1.5} />
                                                <span>No QR uploaded</span>
                                            </div>
                                        )}
                                        <span className="us-gcash-qr-badge">SCAN TO PAY</span>
                                    </div>

                                    {/* Details */}
                                    <div className="us-gcash-details">
                                        <p className="us-gcash-detail-label">Registered Number</p>
                                        <p className="us-gcash-number-display">
                                            {gcash.number
                                                ? gcash.number.replace(/(\d{4})(\d{3})(\d{4})/, "$1-$2-$3")
                                                : <span className="us-gcash-empty-val">Not set</span>
                                            }
                                        </p>
                                        <span className={`us-gcash-status-badge ${gcash.number ? "active" : "inactive"}`}>
                                            {gcash.number ? "● Active" : "○ Not Configured"}
                                        </span>
                                        <p className="us-gcash-hint">
                                            Click <strong>Edit</strong> to update your GCash number or QR code.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Edit Mode */}
                            {gcashEditing && (
                                <form onSubmit={handleGcashSave} className="us-gcash-edit-form">
                                    {/* QR Upload */}
                                    <div className="us-form-group">
                                        <label>GCash QR Code Image</label>
                                        <div
                                            className="us-gcash-upload-zone"
                                            onClick={() => qrInputRef.current?.click()}
                                        >
                                            <input
                                                ref={qrInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleQrChange}
                                                hidden
                                            />
                                            {gcashPreview ? (
                                                <div className="us-gcash-upload-preview">
                                                    <img src={gcashPreview} alt="QR Preview" />
                                                    <div className="us-gcash-upload-overlay">
                                                        <UploadCloud size={20} />
                                                        <span>Change QR Image</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="us-gcash-upload-placeholder">
                                                    <UploadCloud size={32} strokeWidth={1.5} />
                                                    <span>Click to upload QR code</span>
                                                    <small>PNG or JPG, max 10MB</small>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Number */}
                                    <div className="us-form-group">
                                        <label>GCash Number</label>
                                        <div className="us-gcash-number-input-wrap">
                                            <Smartphone size={18} className="us-gcash-input-icon" />
                                            <input
                                                type="text"
                                                value={gcash.number}
                                                onChange={(e) => setGcash({ ...gcash, number: e.target.value })}
                                                placeholder="e.g. 09092039693"
                                                maxLength={11}
                                                className="us-gcash-number-field"
                                            />
                                        </div>
                                        <span className="us-input-hint">Customers will see this number on the checkout page.</span>
                                    </div>

                                    <button type="submit" className="us-save-btn" disabled={isSavingGcash}>
                                        {isSavingGcash
                                            ? <Loader2 className="animate-spin" size={18} />
                                            : <CheckCircle2 size={18} />
                                        }
                                        Save GCash Settings
                                    </button>
                                </form>
                            )}
                        </section>
                    )}
                </main>
            </div>

            <Toast
                show={toast.show}
                message={toast.message}
                type={toast.type}
                onClose={() => setToast({ ...toast, show: false })}
            />
        </div>
    );
}
