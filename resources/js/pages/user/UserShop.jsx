import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import "./UserShop.css";
import { Search, ShoppingBag } from "lucide-react";
import AddToCartModal from "../../features/orders/components/AddToCartModal";
import SystemModal from "../../components/ui/SystemModal";
import { getProductImageUrl } from "../../services/imageUrl";
import LoadingScreen from "../../components/ui/LoadingScreen";

export default function UserShop() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const navigate = useNavigate();

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [prodRes, catRes] = await Promise.all([
                API.get("/products").catch(() => ({ data: [] })),
                API.get("/categories").catch(() => ({ data: [] }))
            ]);
            const prodData = prodRes.data.data || prodRes.data;
            setProducts(Array.isArray(prodData) ? prodData : []);
            const catData = Array.isArray(catRes.data) ? catRes.data : [];
            setCategories(catData.filter(c => !['dresses','footwear'].includes(c.name.toLowerCase())));
        } catch (err) {
            console.error("Error loading shop data:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddToCartClick = (e, product) => {
        e.preventDefault();
        e.stopPropagation();
        setSelectedProduct(product);
    };

    const handleModalAdd = async (payload) => {
        try {
            await API.post("/cart/add", payload);
            window.dispatchEvent(new Event('cartUpdated'));
            setSuccessMessage("Added to cart successfully!");
            setShowSuccessModal(true);
            setSelectedProduct(null);
        } catch (err) {
            if (err.response?.status === 401) navigate('/login');
        }
    };

    const filtered = products.filter(p => {
        const catMatch = selectedCategory === "all" || String(p.category_id) === String(selectedCategory);
        const searchMatch = (p.name || "").toLowerCase().includes(searchTerm.toLowerCase());
        return catMatch && searchMatch;
    });

    if (loading) return <LoadingScreen message="Loading catalog..." />;

    return (
        <div className="shop-container">

            {/* Top bar: search + category filters */}
            <div className="shop-topbar">
                <div className="shop-search">
                    <Search size={16} className="shop-search-icon" />
                    <input
                        type="text"
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="shop-filters">
                    <button
                        className={`shop-pill ${selectedCategory === "all" ? "active" : ""}`}
                        onClick={() => setSelectedCategory("all")}
                    >
                        ALL
                    </button>
                    {categories.map(c => (
                        <button
                            key={c.id}
                            className={`shop-pill ${String(selectedCategory) === String(c.id) ? "active" : ""}`}
                            onClick={() => setSelectedCategory(c.id)}
                        >
                            {c.name.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>

            {/* Product grid */}
            {filtered.length > 0 ? (
                <div className="shop-grid">
                    {filtered.map(product => (
                        <Link
                            to={`/user/shop/product/${product.id}`}
                            key={product.id}
                            className="shop-card"
                        >
                            <div className="shop-card-img">
                                {product.image
                                    ? <img src={getProductImageUrl(product.image)} alt={product.name} />
                                    : <span>No Image</span>
                                }
                            </div>
                            <div className="shop-card-body">
                                {product.category && <p className="shop-card-cat">{product.category.name}</p>}
                                <h3 className="shop-card-name">{product.name}</h3>
                                
                                <p className="shop-card-desc">
                                    {product.description || "No description available."}
                                </p>

                                <div className="shop-card-meta">
                                    <span className="shop-card-price">₱{Number(product.price || 0).toFixed(2)}</span>
                                    <span className={`shop-card-stock ${product.stock <= 0 ? 'out' : ''}`}>
                                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                                    </span>
                                </div>

                                {product.inventories && product.inventories.length > 0 && (
                                    <div className="shop-card-sizes">
                                        {product.inventories.slice(0, 4).map((inv, idx) => (
                                            <span key={idx} className="shop-size-chip">
                                                {inv.size ? inv.size.size_name : 'One Size'}
                                            </span>
                                        ))}
                                        {product.inventories.length > 4 && <span className="shop-size-more">+{product.inventories.length - 4}</span>}
                                    </div>
                                )}

                                <button
                                    className="shop-card-btn"
                                    onClick={e => handleAddToCartClick(e, product)}
                                    disabled={product.stock <= 0}
                                >
                                    <ShoppingBag size={15} />
                                    {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
                                </button>
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="shop-empty">
                    <h2>No products found</h2>
                    <p>Try adjusting your search or filter.</p>
                    <button onClick={() => { setSearchTerm(""); setSelectedCategory("all"); }}>
                        Clear Filters
                    </button>
                </div>
            )}

            {selectedProduct && (
                <AddToCartModal
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                    onAdd={handleModalAdd}
                />
            )}

            <SystemModal
                show={showSuccessModal}
                title="Added to Cart"
                message={successMessage}
                onConfirm={() => { setShowSuccessModal(false); navigate('/user/cart'); }}
                onCancel={() => setShowSuccessModal(false)}
                confirmText="View Cart"
                cancelText="Continue"
            />
        </div>
    );
}
