import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { Plus, Trash2, Palette, Ruler, Loader2 } from "lucide-react";
import Toast from "../../components/ui/Toast";
import "./AdminAttributes.css";

export default function AdminAttributes() {
    const [sizes, setSizes] = useState([]);
    const [colors, setColors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newSize, setNewSize] = useState("");
    const [newColor, setNewColor] = useState({ name: "", hex: "#000000" });
    const [toast, setToast] = useState({ show: false, message: "" });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const res = await API.get("/admin/attributes");
            setSizes(res.data.sizes);
            setColors(res.data.colors);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddSize = async (e) => {
        e.preventDefault();
        if (!newSize) return;
        try {
            const res = await API.post("/admin/attributes/sizes", { size_name: newSize });
            setSizes([...sizes, res.data]);
            setNewSize("");
            setToast({ show: true, message: "Size added!" });
        } catch (err) {
            setToast({ show: true, message: "Error adding size." });
        }
    };

    const handleDeleteSize = async (id) => {
        try {
            await API.delete(`/admin/attributes/sizes/${id}`);
            setSizes(sizes.filter(s => s.size_id !== id));
            setToast({ show: true, message: "Size removed." });
        } catch (err) {
            setToast({ show: true, message: "Error deleting size." });
        }
    };

    const handleAddColor = async (e) => {
        e.preventDefault();
        if (!newColor.name) return;
        try {
            const res = await API.post("/admin/attributes/colors", { 
                color_name: newColor.name, 
                hex_code: newColor.hex 
            });
            setColors([...colors, res.data]);
            setNewColor({ name: "", hex: "#000000" });
            setToast({ show: true, message: "Color added!" });
        } catch (err) {
            setToast({ show: true, message: "Error adding color." });
        }
    };

    const handleDeleteColor = async (id) => {
        try {
            await API.delete(`/admin/attributes/colors/${id}`);
            setColors(colors.filter(c => c.color_id !== id));
            setToast({ show: true, message: "Color removed." });
        } catch (err) {
            setToast({ show: true, message: "Error deleting color." });
        }
    };

    if (loading) { return <LoadingScreen message="Loading attributes..." />; }

    return (
        <div className="admin-attributes-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Global Attributes</h1>
                    <p className="admin-page-subtitle">Manage sizes and colors used across your {"\u00C9toffe"} inventory.</p>
                </div>
            </header>

            <div className="attributes-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2.5rem' }}>
                {/* Sizes Section */}
                <section className="admin-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '2rem' }}>
                        <div style={{ width: '42px', height: '42px', background: 'var(--admin-accent-soft)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Ruler size={20} />
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Size Management</h3>
                    </div>
                    
                    <form onSubmit={handleAddSize} style={{ display: 'flex', gap: '10px', marginBottom: '2rem' }}>
                        <input 
                            type="text" 
                            placeholder="Add size (e.g. XL, 42)" 
                            value={newSize}
                            onChange={(e) => setNewSize(e.target.value)}
                            className="admin-input"
                            style={{ flex: 1 }}
                        />
                        <button type="submit" className="btn-primary" style={{ padding: '0 1.25rem' }}>
                            <Plus size={20} />
                        </button>
                    </form>
 
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '10px' }}>
                        {sizes.map(size => (
                            <div key={size.size_id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{size.size_name}</span>
                                <button onClick={() => handleDeleteSize(size.size_id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
 
                {/* Colors Section */}
                <section className="admin-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '2rem' }}>
                        <div style={{ width: '42px', height: '42px', background: 'var(--admin-accent-soft)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Palette size={20} />
                        </div>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Color Palette</h3>
                    </div>
 
                    <form onSubmit={handleAddColor} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '10px', marginBottom: '2rem' }}>
                        <input 
                            type="text" 
                            placeholder="Color name" 
                            value={newColor.name}
                            onChange={(e) => setNewColor({ ...newColor, name: e.target.value })}
                            className="admin-input"
                        />
                        <input 
                            type="color" 
                            value={newColor.hex}
                            onChange={(e) => setNewColor({ ...newColor, hex: e.target.value })}
                            style={{ width: '50px', height: '100%', padding: '4px', border: '1px solid #e2e8f0', borderRadius: '12px', cursor: 'pointer' }}
                        />
                        <button type="submit" className="btn-primary" style={{ padding: '0 1.25rem' }}>
                            <Plus size={20} />
                        </button>
                    </form>
 
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {colors.map(color => (
                            <div key={color.color_id} style={{ display: 'flex', alignItems: 'center', background: '#f8fafc', padding: '0.75rem 1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ width: '24px', height: '24px', borderRadius: '6px', backgroundColor: color.hex_code, border: '2px solid #fff', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}></div>
                                <div style={{ flex: 1, marginLeft: '1rem' }}>
                                    <div style={{ fontWeight: '700', fontSize: '0.9rem' }}>{color.color_name}</div>
                                    <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase' }}>{color.hex_code}</div>
                                </div>
                                <button onClick={() => handleDeleteColor(color.color_id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px' }}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}


