import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import SystemModal from "../../components/ui/SystemModal";
import Toast from "../../components/ui/Toast";
import "./AdminProducts.css";
import { Edit2, Trash2, PackagePlus, X, Loader2, UploadCloud, Package, Palette, Ruler, PlusCircle, Search } from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "4XL"];

const defaultSizeInventory = () =>
    SIZES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});

export default function AdminProducts() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [formData, setFormData] = useState({
        name: "", price: "", description: "", category_id: ""
    });
    const [variants, setVariants] = useState([]);
    const [globalColor, setGlobalColor] = useState("");
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterCategory, setFilterCategory] = useState("");
    const [confirmModal, setConfirmModal] = useState({ show: false, id: null });
    const [alertModal, setAlertModal] = useState({ show: false, message: "", title: "" });
    const [toast, setToast] = useState({ show: false, message: "" });
    const [allSizes, setAllSizes] = useState([]);
    const [allColors, setAllColors] = useState([]);
    const [showQuickCategory, setShowQuickCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");

    useEffect(() => { loadData(); }, [searchTerm, filterCategory]);

    const loadData = async () => {
        setLoading(true);
        const startTime = Date.now();
        try {
            const [prodRes, catRes, attrRes] = await Promise.all([
                API.get("/admin/products", { params: { search: searchTerm, category_id: filterCategory } }),
                API.get("/admin/categories"),
                API.get("/admin/attributes")
            ]);

            setProducts(prodRes.data || []);
            setCategories((catRes.data || []).filter(c => !['dresses', 'footwear'].includes(c.name.toLowerCase())));
            setAllSizes(attrRes.data.sizes || []);
            setAllColors(attrRes.data.colors || []);
        } catch (err) {
            console.error("Error loading products data:", err);
            setToast({ show: true, message: "Failed to load inventory." });
        } finally {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 1500 - elapsed);
            setTimeout(() => setLoading(false), remaining);
        }
    };

    const getImageUrl = (path) => {
        if (!path) return null;
        if (path.startsWith('http') || path.startsWith('data:')) return path;
        const cleanPath = path.replace(/^public\//, '').replace(/^\/?storage\//, '');
        return `/storage/${cleanPath}`;
    };

    const generateSKU = (categoryId, colorId, sizeId) => {
        if (!categoryId || !colorId || !sizeId) return "";
        const catName = categories.find(c => String(c.id) === String(categoryId))?.name || "";
        const colName = allColors.find(c => String(c.color_id) === String(colorId))?.color_name || "";
        const szName = allSizes.find(s => String(s.size_id) === String(sizeId))?.size_name || "";

        const getCode = (str) => {
            if (!str) return "XXX";
            if (str.toLowerCase().includes('shirt')) return 'SHRT';
            if (str.length <= 3) return str.toUpperCase();
            const consonants = str.replace(/[aeiou\s-]/gi, '');
            return (consonants.length >= 3 ? consonants.substring(0, 3) : str.substring(0, 3)).toUpperCase();
        };

        const catCode = getCode(catName);
        const colCode = getCode(colName);
        const szCode = getCode(szName);
        const prodCode = getCode(formData.name);
        
        return `${prodCode || catCode}-${colCode}-${szCode}`;
    };

    const openAddModal = () => {
        setEditingProduct(null);
        setFormData({ name: "", price: "", description: "", category_id: "" });
        setVariants([]);
        setGlobalColor("");
        setImageFile(null);
        setImagePreview(null);
        setShowModal(true);
    };

    const openEditModal = (product) => {
        setEditingProduct(product);
        setFormData({
            name: product.name,
            price: product.price,
            description: product.description || "",
            category_id: product.category_id
        });
        
        // Extract global color from first variant if available
        if (product.inventories && product.inventories.length > 0) {
            setGlobalColor(product.inventories[0].color_id);
            setVariants(product.inventories.map(inv => ({
                inventory_id: inv.inventory_id,
                size_id: inv.size_id,
                stock_quantity: inv.stock_quantity,
                sku: inv.sku
            })));
        } else {
            setGlobalColor("");
            setVariants([]);
        }
        
        setImageFile(null);
        setImagePreview(product.image ? getImageUrl(product.image) : null);
        setShowModal(true);
    };

    const handleDelete = (id) => {
        setConfirmModal({ show: true, id });
    };

    const confirmDelete = async () => {
        try {
            await API.delete(`/admin/products/${confirmModal.id}`);
            setToast({ show: true, message: "Product removed from inventory." });
            loadData();
        } catch (err) {
            console.error(err);
            setToast({ show: true, message: "Error deleting product." });
        } finally {
            setConfirmModal({ show: false, id: null });
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => setImagePreview(reader.result);
            reader.readAsDataURL(file);
        }
    };

    const handleQuickCategorySubmit = async () => {
        if (!newCategoryName.trim()) return;
        try {
            const res = await API.post("/admin/categories", { name: newCategoryName });
            setCategories([...categories, res.data]);
            setFormData({ ...formData, category_id: res.data.id });
            setShowQuickCategory(false);
            setNewCategoryName("");
            setToast({ show: true, message: "Category added!" });
        } catch (err) {
            setToast({ show: true, message: "Error adding category." });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);

        try {
            const data = new FormData();
            data.append("name", formData.name);
            data.append("price", formData.price);
            data.append("description", formData.description);
            data.append("category_id", formData.category_id);
            data.append("color_id", globalColor);
            
            const variantsWithColor = variants.map(v => ({
                ...v,
                color_id: globalColor
            }));
            
            data.append("variants", JSON.stringify(variantsWithColor));
            if (imageFile) data.append("image", imageFile);

            if (editingProduct) {
                // Laravel workaround for multipart PUT
                data.append("_method", "PUT");
                await API.post(`/admin/products/${editingProduct.id}`, data);
                setToast({ show: true, message: "Product updated successfully!" });
            } else {
                await API.post("/admin/products", data);
                setToast({ show: true, message: "Product created successfully!" });
            }

            setShowModal(false);
            loadData();
        } catch (err) {
            console.error(err);
            setAlertModal({ 
                show: true, 
                title: "Save Error", 
                message: err.response?.data?.message || "Failed to save product. Please check your inputs." 
            });
        } finally {
            setIsSaving(false);
        }
    };

    if (loading && products.length === 0) return <LoadingScreen message="Managing your inventory..." />;

    return (
        <div className="admin-products-page page-content-inner">
            <header className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Product Inventory</h1>
                    <p className="admin-page-subtitle">Manage your SKUs and stock levels for {"\u00C9toffe"}</p>
                </div>
                <button className="btn-primary" onClick={openAddModal}>
                    <PackagePlus size={20} /> Add Product
                </button>
            </header>

            <div className="ap-toolbar">
                <div className="search-wrapper" style={{ flex: 1, maxWidth: '400px', position: 'relative' }}>
                    <Search className="search-icon" size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="admin-input"
                        style={{ paddingLeft: '3rem' }}
                    />
                </div>
                
                <div className="ap-filters">
                    <button 
                        className={`filter-chip ${filterCategory === "" ? "active" : ""}`}
                        onClick={() => setFilterCategory("")}
                    >
                        All
                    </button>
                    {categories.map(cat => (
                        <button 
                            key={cat.id}
                            className={`filter-chip ${String(filterCategory) === String(cat.id) ? "active" : ""}`}
                            onClick={() => setFilterCategory(cat.id)}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>
            </div>

            <section className="ap-grid">
                {products.length === 0 && !loading && (
                    <div className="ap-empty">
                        <Package size={48} strokeWidth={1.5} />
                        <p>No products found</p>
                    </div>
                )}
                {products.map(p => {
                    const totalStock = (p.inventories || []).reduce((sum, v) => sum + Number(v.stock_quantity || 0), 0);
                    const isLow = totalStock <= 5;
                    return (
                        <div key={p.id} className="ap-card">
                            <div className="ap-card-img">
                                {p.image
                                    ? <img src={getImageUrl(p.image)} alt={p.name} />
                                    : <div className="ap-no-img"><Package size={36} strokeWidth={1} /></div>
                                }
                                {isLow && <span className="ap-low-badge">Low Stock</span>}
                            </div>

                            <div className="ap-card-body">
                                <p className="ap-card-cat">{p.category?.name || "Uncategorized"}</p>
                                <h4 className="ap-card-name font-heading">{p.name}</h4>
                                <p className="ap-card-price">₱{Number(p.price || 0).toFixed(2)}</p>

                                {p.inventories && p.inventories.length > 0 && (
                                    <div className="ap-size-row">
                                        {p.inventories.map((v, idx) => (
                                            <div key={idx} className={`ap-size-chip ${v.stock_quantity === 0 ? 'ap-size-empty' : ''}`} title={`${v.color?.color_name || ''} - ${v.size?.size_name || ''}`}>
                                                <span className="ap-size-label">{v.size?.size_name || '—'}</span>
                                                <span className="ap-size-qty">{v.stock_quantity}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <div className="ap-stock-line">
                                    <span className={`ap-stock-text ${isLow ? 'ap-stock-low' : ''}`}>
                                        {isLow ? '⚠ ' : ''}Total stock: {totalStock}
                                    </span>
                                </div>
                            </div>

                            <div className="ap-card-actions">
                                <button className="ap-btn-edit" onClick={() => openEditModal(p)}>
                                    <Edit2 size={15} /> <span>Edit</span>
                                </button>
                                <button className="ap-btn-delete" onClick={() => handleDelete(p.id)}>
                                    <Trash2 size={15} /> <span>Delete</span>
                                </button>
                            </div>
                        </div>
                    );
                })}
            </section>

            {showModal && createPortal(
                <div className="admin-modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="admin-modal bubble-effect ap-modal" onClick={e => e.stopPropagation()}>
                        <button className="ap-modal-close" onClick={() => setShowModal(false)}><X size={20} /></button>

                        <div className="ap-modal-header">
                            <div className="ap-modal-icon">{editingProduct ? <Edit2 size={26} /> : <PackagePlus size={26} />}</div>
                            <div>
                                <h3 className="ap-modal-title font-heading">{editingProduct ? "Edit Product" : "New Product"}</h3>
                                <p className="ap-modal-sub">Manage inventory details for storefront.</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="admin-form ap-form">
                            <div className="form-group">
                                <label>Product Name</label>
                                <input placeholder="e.g. Classic White T-Shirt" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required className="admin-input" disabled={isSaving} />
                            </div>

                            <div className="ap-form-row">
                                <div className="form-group">
                                    <label>Category</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <select value={formData.category_id} onChange={e => setFormData({ ...formData, category_id: e.target.value })} required className="admin-input" disabled={isSaving} style={{ flex: 1 }}>
                                            <option value="">Select Category</option>
                                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                        </select>
                                        <button type="button" className="btn-secondary" style={{ width: '42px', height: '42px', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} onClick={() => setShowQuickCategory(true)}><PlusCircle size={20} /></button>
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Price (₱)</label>
                                    <input placeholder="0.00" type="number" step="0.01" value={formData.price} onChange={e => setFormData({ ...formData, price: e.target.value })} required className="admin-input" disabled={isSaving} />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Product Color</label>
                                <select value={globalColor} onChange={e => setGlobalColor(e.target.value)} required className="admin-input" disabled={isSaving}>
                                    <option value="">Select Color</option>
                                    {allColors.map(c => <option key={c.color_id} value={c.color_id}>{c.color_name}</option>)}
                                </select>
                            </div>

                            <div className="form-group">
                                <div className="ap-variant-header">
                                    <label>Product Variants</label>
                                    <button type="button" className="btn-small-outline" onClick={() => {
                                        const freeSize = allSizes.find(s => s.size_name === 'Free Size');
                                        const isAccessory = String(formData.category_id) === "4"; // Accessories ID
                                        const defaultSizeId = (isAccessory && freeSize) ? freeSize.size_id : "";
                                        const newVariant = { 
                                            size_id: defaultSizeId, 
                                            stock_quantity: "", 
                                            sku: generateSKU(formData.category_id, globalColor, defaultSizeId)
                                        };
                                        setVariants([...variants, newVariant]);
                                    }}>
                                        <PlusCircle size={14} /> Add Variant
                                    </button>
                                </div>
                                <div className="ap-variant-list">
                                    {variants.map((v, idx) => (
                                        <div key={idx} className="ap-variant-row">
                                            <select className="admin-input sm" value={v.size_id} onChange={e => {
                                                const newV = [...variants];
                                                newV[idx].size_id = e.target.value;
                                                newV[idx].sku = generateSKU(formData.category_id, globalColor, e.target.value);
                                                setVariants(newV);
                                            }}>
                                                <option value="">Size</option>
                                                {allSizes.map(s => <option key={s.size_id} value={s.size_id}>{s.size_name}</option>)}
                                            </select>
                                            <input type="number" placeholder="Stock" className="admin-input sm" value={v.stock_quantity} onChange={e => {
                                                const newV = [...variants];
                                                newV[idx].stock_quantity = e.target.value;
                                                setVariants(newV);
                                            }} />
                                            <input placeholder="SKU" className="admin-input sm" value={v.sku} onChange={e => {
                                                const newV = [...variants];
                                                newV[idx].sku = e.target.value;
                                                setVariants(newV);
                                            }} />
                                            <button type="button" className="btn-delete" onClick={() => setVariants(variants.filter((_, i) => i !== idx))}><X size={14} /></button>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Description</label>
                                <textarea placeholder="Product details..." value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="admin-input" rows="3" disabled={isSaving}></textarea>
                            </div>

                            <div className="form-group">
                                <label>Product Image</label>
                                <div className="ap-upload-zone" onClick={() => document.getElementById('ap-image-input').click()}>
                                    <input id="ap-image-input" type="file" accept="image/*" onChange={handleImageChange} hidden />
                                    {imagePreview ? (
                                        <div className="ap-preview-wrap">
                                            <img src={imagePreview} alt="Preview" className="ap-preview-img" />
                                            <div className="ap-preview-overlay">Change Image</div>
                                        </div>
                                    ) : (
                                        <div className="ap-upload-placeholder">
                                            <UploadCloud size={32} />
                                            <span>Click to upload product photo</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="ap-modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)} disabled={isSaving}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={isSaving}>
                                    {isSaving ? <Loader2 className="animate-spin" size={18} /> : <PackagePlus size={18} />}
                                    {editingProduct ? "Save Changes" : "Create Product"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {showQuickCategory && createPortal(
                <div className="admin-modal-overlay" style={{ zIndex: 1001 }}>
                    <div className="admin-modal bubble-effect" style={{ maxWidth: '350px', padding: '1.5rem' }}>
                        <h4 style={{ marginBottom: '1rem', fontWeight: '700' }}>Quick Add Category</h4>
                        <input className="admin-input" placeholder="Category Name" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} autoFocus />
                        <div className="modal-actions" style={{ marginTop: '1.5rem', display: 'flex', gap: '10px' }}>
                            <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => setShowQuickCategory(false)}>Cancel</button>
                            <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={handleQuickCategorySubmit}>Add</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            <SystemModal show={confirmModal.show} title="Delete Product" message="Are you sure you want to remove this item?" onConfirm={confirmDelete} onCancel={() => setConfirmModal({ show: false, id: null })} />
            <SystemModal show={alertModal.show} title={alertModal.title} message={alertModal.message} type="alert" onConfirm={() => setAlertModal({ show: false, message: "", title: "" })} />
            <Toast show={toast.show} message={toast.message} onClose={() => setToast({ show: false, message: "" })} />
        </div>
    );
}
