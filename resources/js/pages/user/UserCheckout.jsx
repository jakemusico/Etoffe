import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import "./UserCheckout.css";
import { ArrowLeft, MapPin, CreditCard, ShieldCheck, Truck, Loader2, Package, UploadCloud } from "lucide-react";
import SystemModal from "../../components/ui/SystemModal";
import { createPortal } from "react-dom";

export default function UserCheckout() {
    const location  = useLocation();
    const navigate  = useNavigate();
    const selectedItemIds = location.state?.selectedItems || [];

    const [cart,              setCart]              = useState(null);
    const [loading,           setLoading]           = useState(true);
    const [processing,        setProcessing]        = useState(false);
    const [error,             setError]             = useState("");
    const [showSuccessModal,  setShowSuccessModal]  = useState(false);
    const [addresses,         setAddresses]         = useState([]);
    const [showAddressModal,  setShowAddressModal]  = useState(false);
    const [couriers,          setCouriers]          = useState([]);
    const [paymentMethods,    setPaymentMethods]    = useState([]);
    const [receipt,           setReceipt]           = useState(null);
    const [receiptName,       setReceiptName]       = useState("");
    const [settings,          setSettings]          = useState({});
    const [selectedCourier,   setSelectedCourier]   = useState(null);
    const [discountCode,      setDiscountCode]      = useState("");
    const [appliedDiscount,   setAppliedDiscount]   = useState(null);
    const [discountLoading,   setDiscountLoading]   = useState(false);
    const [discountError,     setDiscountError]     = useState("");

    const [formData, setFormData] = useState({
        recipient_name:  "",
        recipient_phone: "",
        address:         "",
        address_id:      null,
        paymentMethod:   "cod",
    });

    useEffect(() => {
        const fetchAll = async () => {
            try {
                // Cart
                const cartRes = await API.get("/cart");
                const allItems = cartRes.data.items || [];
                const filteredItems = selectedItemIds.length > 0
                    ? allItems.filter(item => selectedItemIds.includes(item.id))
                    : allItems;
                setCart({ ...cartRes.data, items: filteredItems });

                // Addresses
                const addrRes = await API.get("/addresses").catch(() => ({ data: [] }));
                setAddresses(addrRes.data || []);
                const def = (addrRes.data || []).find(a => a.is_default);
                if (def) {
                    setFormData(prev => ({
                        ...prev,
                        address:         def.address,
                        address_id:      def.id,
                        recipient_name:  def.recipient_name,
                        recipient_phone: def.recipient_phone,
                    }));
                }

                // Couriers
                const courierRes = await API.get("/couriers").catch(() => ({ data: [] }));
                const courierList = courierRes.data || [];
                setCouriers(courierList);
                if (courierList.length > 0) setSelectedCourier(courierList[0]);

                // Payment methods
                const pmRes = await API.get("/payment-methods").catch(() => ({ data: [] }));
                const pmList = pmRes.data || [];
                setPaymentMethods(pmList);
                if (pmList.length > 0) {
                    setFormData(prev => ({ ...prev, paymentMethod: pmList[0].method_name?.toLowerCase() || "cod" }));
                }

                // Settings
                const settRes = await API.get("/settings").catch(() => ({ data: {} }));
                setSettings(settRes.data || {});
            } catch (err) {
                console.error("Checkout load error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    // Helper: get product/price from an inventory-based cart item
    const getItemProduct = (item) => item.inventory?.product || {};
    const getItemPrice   = (item) => {
        const inv = item.inventory;
        return Number(inv?.price ?? inv?.product?.price ?? 0);
    };
    const getItemLabel   = (item) => {
        const inv = item.inventory;
        const parts = [];
        if (inv?.color?.color_name) parts.push(inv.color.color_name);
        if (inv?.size?.size_name)   parts.push(inv.size.size_name);
        return parts.join(" / ");
    };

    const subtotal     = (cart?.items || []).reduce((sum, item) => sum + getItemPrice(item) * item.quantity, 0);
    const shippingFee  = selectedCourier ? Number(selectedCourier.base_fee || 0) : 0;
    const shipping     = shippingFee;

    // Discount calculation
    let discountAmount = 0;
    if (appliedDiscount) {
        const dVal = Number(appliedDiscount.value || 0);
        if (appliedDiscount.discount_type === "percentage") {
            discountAmount = subtotal * (dVal / 100);
        } else {
            discountAmount = dVal;
        }
    }

    const total = Math.max(0, subtotal + shipping - discountAmount);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleApplyDiscount = async () => {
        if (!discountCode.trim()) return;
        setDiscountLoading(true);
        setDiscountError("");
        try {
            const res = await API.post("/discounts/validate", { code: discountCode });
            setAppliedDiscount(res.data);
            setDiscountError("");
        } catch (err) {
            setAppliedDiscount(null);
            setDiscountError(err.response?.data?.message || "Invalid discount code");
        } finally {
            setDiscountLoading(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) { setReceipt(file); setReceiptName(file.name); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.address || !formData.recipient_name || !formData.recipient_phone) {
            setError("Please fill in all shipping and contact details.");
            return;
        }
        if (formData.paymentMethod === "gcash" && !receipt) {
            setError("Please upload your GCash payment receipt.");
            return;
        }

        setProcessing(true);
        setError("");

        try {
            const data = new FormData();
            data.append("recipient_name",  formData.recipient_name);
            data.append("recipient_phone", formData.recipient_phone);
            data.append("address",         formData.address);
            data.append("paymentMethod",   formData.paymentMethod);
            data.append("shipping_fee",    shipping);
            if (selectedCourier) data.append("courier_id", selectedCourier.courier_id);
            if (appliedDiscount) data.append("discount_id", appliedDiscount.discount_id);
            selectedItemIds.forEach(id => data.append("selected_items[]", id));
            if (formData.address_id) data.append("address_id", formData.address_id);
            if (receipt) data.append("receipt", receipt);

            await API.post("/checkout", data, { headers: { "Content-Type": "multipart/form-data" } });

            window.dispatchEvent(new Event("cartUpdated"));
            setShowSuccessModal(true);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Checkout failed. Please try again.");
        } finally {
            setProcessing(false);
        }
    };

    const handleSelectAddress = (addr) => {
        setFormData(prev => ({
            ...prev,
            address:         addr.address,
            address_id:      addr.id,
            recipient_name:  addr.recipient_name,
            recipient_phone: addr.recipient_phone,
        }));
        setShowAddressModal(false);
    };

    if (loading) return <LoadingScreen message="Securing your checkout..." />;

    if (!cart || !cart.items || cart.items.length === 0) {
        return (
            <div className="uch-empty">
                <Package size={48} strokeWidth={1.5} />
                <h2>No items to checkout</h2>
                <p>Go back to your cart and select items to checkout.</p>
                <Link to="/user/cart" className="uch-back-btn">Return to Cart</Link>
            </div>
        );
    }

    return (
        <div className="uch-container">
            <header className="uch-header">
                <button onClick={() => navigate(-1)} className="uch-back-link">
                    <ArrowLeft size={18} /> Back to Bag
                </button>
                <h1>Checkout</h1>
            </header>

            <form className="uch-layout" onSubmit={handleSubmit}>
                {/* ── Left Column ── */}
                <div className="uch-main-col">

                    {/* Shipping Address */}
                    <section className="uch-section">
                        <div className="uch-section-title">
                            <div className="uch-title-left">
                                <MapPin size={20} />
                                <h2>Shipping Address</h2>
                            </div>
                            {addresses.length > 0 && (
                                <button type="button" className="uch-change-btn" onClick={() => setShowAddressModal(true)}>
                                    Change
                                </button>
                            )}
                        </div>
                        <div className="uch-form-grid">
                            <div className="uch-form-group half">
                                <label>Recipient Name</label>
                                <input type="text" name="recipient_name" placeholder="Full Name"
                                    value={formData.recipient_name} onChange={handleInputChange} required />
                            </div>
                            <div className="uch-form-group half">
                                <label>Contact Number</label>
                                <input type="text" name="recipient_phone" placeholder="e.g. 09XXXXXXXXX"
                                    value={formData.recipient_phone} onChange={handleInputChange} required />
                            </div>
                            <div className="uch-form-group full">
                                <label>Full Delivery Address</label>
                                <textarea name="address" placeholder="House/Unit No., Street, Barangay, City, Province"
                                    value={formData.address} onChange={handleInputChange} required rows="3" />
                            </div>
                        </div>
                    </section>

                    {/* Courier / Shipping */}
                    <section className="uch-section">
                        <div className="uch-section-title">
                            <div className="uch-title-left">
                                <Truck size={20} />
                                <h2>Shipping Courier</h2>
                            </div>
                        </div>
                        {couriers.length === 0 ? (
                            <p className="uch-no-data">No couriers available right now.</p>
                        ) : (
                            <div className="uch-courier-grid">
                                {couriers.map(c => (
                                    <label
                                        key={c.courier_id}
                                        className={`uch-courier-card ${selectedCourier?.courier_id === c.courier_id ? "active" : ""}`}
                                        onClick={() => setSelectedCourier(c)}
                                    >
                                        <input type="radio" name="courier" value={c.courier_id}
                                            checked={selectedCourier?.courier_id === c.courier_id}
                                            onChange={() => setSelectedCourier(c)} />
                                        <div className="uch-courier-info">
                                            <span className="uch-courier-name">{c.courier_name}</span>
                                            <span className="uch-courier-fee">
                                                ₱{Number(c.base_fee).toFixed(2)}
                                            </span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}

                    </section>

                    {/* Payment Method */}
                    <section className="uch-section">
                        <div className="uch-section-title">
                            <div className="uch-title-left">
                                <CreditCard size={20} />
                                <h2>Payment Method</h2>
                            </div>
                        </div>
                        <div className="uch-payment-options">
                            {/* Always show COD */}
                            <label className={`uch-pay-card ${formData.paymentMethod === "cod" ? "active" : ""}`}>
                                <input type="radio" name="paymentMethod" value="cod"
                                    checked={formData.paymentMethod === "cod"} onChange={handleInputChange} />
                                <div className="uch-pay-body">
                                    <span className="uch-pay-label">Cash on Delivery</span>
                                    <span className="uch-pay-desc">Pay when you receive the package</span>
                                </div>
                            </label>
                            <label className={`uch-pay-card ${formData.paymentMethod === "gcash" ? "active" : ""}`}>
                                <input type="radio" name="paymentMethod" value="gcash"
                                    checked={formData.paymentMethod === "gcash"} onChange={handleInputChange} />
                                <div className="uch-pay-body">
                                    <span className="uch-pay-label">GCash</span>
                                    <span className="uch-pay-desc">Pay via GCash QR or Number</span>
                                </div>
                            </label>
                            {/* Dynamic methods from DB (not cod/gcash to avoid duplicates) */}
                            {paymentMethods
                                .filter(pm => !["cod", "gcash"].includes(pm.method_name?.toLowerCase()))
                                .map(pm => (
                                    <label key={pm.method_id}
                                        className={`uch-pay-card ${formData.paymentMethod === pm.method_name?.toLowerCase() ? "active" : ""}`}>
                                        <input type="radio" name="paymentMethod" value={pm.method_name?.toLowerCase()}
                                            checked={formData.paymentMethod === pm.method_name?.toLowerCase()}
                                            onChange={handleInputChange} />
                                        <div className="uch-pay-body">
                                            <span className="uch-pay-label">{pm.method_name}</span>
                                        </div>
                                    </label>
                                ))
                            }
                        </div>

                        {/* GCash upload section */}
                        {formData.paymentMethod === "gcash" && (
                            <div className="uch-gcash-section">
                                <div className="uch-gcash-content">
                                    <div className="uch-qr-container">
                                        <div className="uch-qr-wrap">
                                            <img
                                                src={settings.gcash_qr ? `/storage/${settings.gcash_qr.replace(/^storage\//, "")}` : "/images/gcash_qr.png"}
                                                alt="GCash QR Code"
                                            />
                                        </div>
                                        <div className="uch-qr-badge">SCAN TO PAY</div>
                                    </div>
                                    
                                    <div className="uch-gcash-details">
                                        <div className="uch-info-row">
                                            <span className="uch-info-label">GCash Number</span>
                                            <h3 className="uch-info-value">
                                                {(settings.gcash_number || "09092039693").replace(/(\d{4})(\d{3})(\d{4})/, '$1-$2-$3')}
                                            </h3>
                                        </div>
                                        
                                        <p className="uch-gcash-hint">
                                            Scan the QR code or send to the number above, then upload your proof of payment.
                                        </p>
                                        
                                        <div className="uch-upload-area">
                                            <label htmlFor="receipt-upload" className="uch-upload-button">
                                                <UploadCloud size={20} />
                                                <span>{receiptName ? receiptName : "Upload Payment Receipt"}</span>
                                                <input id="receipt-upload" type="file" accept="image/png,image/jpeg"
                                                    onChange={handleFileChange} hidden />
                                            </label>
                                            {receipt && <div className="uch-upload-success"><ShieldCheck size={14} /> Receipt attached</div>}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                {/* ── Right Column: Order Summary ── */}
                <div className="uch-side-col">
                    <div className="uch-summary-card">
                        <h3>Order Summary</h3>

                        <div className="uch-items-preview">
                            {cart.items.map(item => {
                                const product = getItemProduct(item);
                                const price   = getItemPrice(item);
                                const label   = getItemLabel(item);
                                return (
                                    <div key={item.id} className="uch-preview-item">
                                        <div className="uch-preview-img">
                                            {product.image
                                                ? <img src={`/storage/${product.image}`} alt={product.name} />
                                                : <div className="uch-no-img"><Package size={20} /></div>
                                            }
                                        </div>
                                        <div className="uch-preview-info">
                                            <p className="uch-preview-name">{product.name || "—"}</p>
                                            <p className="uch-preview-meta">
                                                Qty: {item.quantity}
                                                {label && ` • ${label}`}
                                            </p>
                                            <p className="uch-preview-price">₱{(price * item.quantity).toFixed(2)}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="uch-summary-lines">
                            <div className="uch-line">
                                <span>Subtotal ({cart.items.length} item{cart.items.length !== 1 ? "s" : ""})</span>
                                <span>₱{subtotal.toFixed(2)}</span>
                            </div>
                            <div className="uch-line">
                                <span>Shipping ({selectedCourier?.courier_name || "—"})</span>
                                <span>₱{shipping.toFixed(2)}</span>
                            </div>

                            {appliedDiscount && (
                                <div className="uch-line" style={{ color: "#10b981", fontWeight: "600" }}>
                                    <span>Discount ({appliedDiscount.code})</span>
                                    <span>- ₱{discountAmount.toFixed(2)}</span>
                                </div>
                            )}

                            <div className="uch-line-total">
                                <span>Total</span>
                                <span>₱{total.toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Discount Code Input */}
                        <div className="uch-promo-box">
                            <p className="uch-promo-label">Promo Code</p>
                            <div className="uch-promo-input-group">
                                <input
                                    type="text"
                                    placeholder="Enter code"
                                    value={discountCode}
                                    onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                                    className="uch-promo-input"
                                    disabled={appliedDiscount}
                                />
                                {appliedDiscount ? (
                                    <button
                                        type="button"
                                        className="uch-promo-btn remove"
                                        onClick={() => { setAppliedDiscount(null); setDiscountCode(""); }}
                                    >
                                        Remove
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="uch-promo-btn apply"
                                        onClick={handleApplyDiscount}
                                        disabled={discountLoading || !discountCode}
                                    >
                                        {discountLoading ? "..." : "Apply"}
                                    </button>
                                )}
                            </div>
                            {discountError && <p className="uch-promo-error">{discountError}</p>}
                            {appliedDiscount && <p className="uch-promo-success">✓ Code applied successfully!</p>}
                        </div>

                        {error && <div className="uch-error-msg">{error}</div>}

                        <button
                            type="submit"
                            className="uch-place-order-btn"
                            disabled={processing || (formData.paymentMethod === "gcash" && !receipt)}
                        >
                            {processing ? <Loader2 className="uch-spin" size={20} /> : <ShieldCheck size={20} />}
                            {processing ? "Processing..." : "Place Order Now"}
                        </button>


                    </div>
                </div>
            </form>

            <SystemModal
                show={showSuccessModal}
                title="Order Confirmed!"
                message="Thank you! Your order has been placed successfully. We'll notify you when it ships."
                onConfirm={() => { setShowSuccessModal(false); navigate("/user/orders"); }}
                confirmText="View My Orders"
                type="alert"
            />

            {/* Address Selection Modal */}
            {showAddressModal && createPortal(
                <div className="uo-modal-overlay" onClick={() => setShowAddressModal(false)}>
                    <div className="uch-addr-modal" onClick={e => e.stopPropagation()}>
                        <div className="uch-addr-modal-header">
                            <h3>Select Shipping Address</h3>
                            <button type="button" onClick={() => setShowAddressModal(false)}>✕</button>
                        </div>
                        <div className="uch-addr-modal-body">
                            {addresses.map(addr => (
                                <div
                                    key={addr.id}
                                    className={`uch-addr-card ${formData.address === addr.address ? "active" : ""}`}
                                    onClick={() => handleSelectAddress(addr)}
                                >
                                    <div className="uch-addr-card-top">
                                        <span className="uch-addr-label">{addr.label}</span>
                                        {addr.is_default && <span className="uch-default-pill">Default</span>}
                                    </div>
                                    <div className="uch-addr-card-contact">
                                        <strong>{addr.recipient_name}</strong> • {addr.recipient_phone}
                                    </div>
                                    <p className="uch-addr-card-text">{addr.address}</p>
                                </div>
                            ))}
                        </div>
                        <div className="uch-addr-modal-footer">
                            <Link to="/user/settings" className="uch-manage-link">Manage Addresses in Settings</Link>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

