import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API from "../../services/api";
import { getProductImageUrl } from "../../services/imageUrl";
import { ArrowLeft, Star, ShoppingBag, Loader2, Minus, Plus, CheckCircle } from "lucide-react";
import SystemModal from "../../components/ui/SystemModal";
import LoadingScreen from "../../components/ui/LoadingScreen";
import "./ProductDetails.css";

export default function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [addingToCart, setAddingToCart] = useState(false);
    
    // Purchase Selection state
    const [selectedSize, setSelectedSize] = useState(null);
    const [quantity, setQuantity] = useState(1);

    // Reviews state
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [submittingReview, setSubmittingReview] = useState(false);
    
    // Success Modal state
    const [showSuccessModal, setShowSuccessModal] = useState(false);

    useEffect(() => {
        API.get(`/products/${id}`)
            .then((res) => {
                setProduct(res.data);
                setReviews(res.data.reviews || []);
            })
            .catch(() => {
                // handle error
            })
            .finally(() => {
                setLoading(false);
            });
    }, [id]);

    const handleAddToCart = async () => {
        const inventories = product?.inventories || [];
        const availableSizesCount = inventories.filter(inv => inv.stock_quantity > 0).length;

        if (availableSizesCount > 0 && !selectedSize) {
            alert("Please select a size");
            return;
        }

        const selectedInv = inventories.find(inv => inv.size?.size_name === selectedSize);

        setAddingToCart(true);
        try {
            await API.post("/cart/add", {
                product_id: product.id,
                inventory_id: selectedInv ? selectedInv.inventory_id : null,
                quantity: quantity,
                size: selectedSize
            });
            window.dispatchEvent(new Event('cartUpdated'));
            setShowSuccessModal(true);
        } catch (err) {
            alert("Failed to add to cart.");
        } finally {
            setAddingToCart(false);
        }
    };

    const handleContinueShopping = () => {
        setShowSuccessModal(false);
        navigate('/user/shop');
    };

    const handleViewCart = () => {
        setShowSuccessModal(false);
        navigate('/user/cart');
    };

    const handleReviewSubmit = async (e) => {
        e.preventDefault();
        setSubmittingReview(true);
        try {
            const res = await API.post(`/products/${id}/reviews`, { rating, comment });
            setReviews([res.data.review, ...reviews]);
            setComment("");
            setRating(5);
        } catch (err) {
            alert("Failed to submit review.");
        } finally {
            setSubmittingReview(false);
        }
    };

    if (loading) {
        return <LoadingScreen message="Loading product details..." />;
    }

    if (!product) {
        return <LoadingScreen message="Product not found. Returning to Étoffe shop..." />;
    }

    const fallbackImage = "https://placehold.co/500x500?text=No+Image";
    const imagePath = product.image ? `${product.image}?t=${new Date(product.updated_at).getTime()}` : null;
    const imageUrl = getProductImageUrl(imagePath, fallbackImage);

    // Parse sizes from relational inventories
    const inventories = product.inventories || [];
    const sizeMap = inventories
        .filter(inv => inv.stock_quantity > 0)
        .map(inv => ({
            id: inv.inventory_id,
            name: inv.size?.size_name || 'N/A',
            stock: inv.stock_quantity
        }));
    
    // Get unique size names for display
    const availableSizeNames = [...new Set(sizeMap.map(s => s.name))];

    const selectedInventory = inventories.find(inv => inv.size?.size_name === selectedSize);
    const currentStock = selectedInventory ? Number(selectedInventory.stock_quantity) : (product.inventories ? product.inventories.reduce((acc, curr) => acc + Number(curr.stock_quantity), 0) : product.stock);

    return (
        <div className="pd-container fade-in">
            <button className="pd-back-link" onClick={() => navigate('/user/shop')}>
                <ArrowLeft size={16} /> Back to Products
            </button>

            <div className="pd-main">
                {/* Image Section */}
                <div className="pd-image-col">
                    <div className="pd-image-wrapper">
                        <img
                            src={imageUrl}
                            alt={product.name}
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = fallbackImage;
                            }}
                        />
                    </div>
                </div>

                {/* Details Section */}
                <div className="pd-info-col">
                    <span className="pd-category">{product.category ? product.category.name : "Apparel"}</span>
                    <h1 className="pd-title">{product.name}</h1>
                    <p className="pd-price">₱{Number(product.price).toFixed(2)}</p>

                    <p className="pd-desc">
                        {product.description || "Premium quality material. Perfect for everyday wear."}
                    </p>

                    <div className="pd-selection-area">
                        {/* Sizes */}
                        {availableSizeNames.length > 0 && (
                            <div className="pd-select-group">
                                <label className="pd-label">Select Size</label>
                                <div className="pd-sizes-grid">
                                    {availableSizeNames.map(size => (
                                        <button
                                            key={size}
                                            className={`pd-size-btn ${selectedSize === size ? 'selected' : ''}`}
                                            onClick={() => {
                                                setSelectedSize(size);
                                                const sizeInv = inventories.find(inv => inv.size?.size_name === size);
                                                const maxForSize = sizeInv ? Number(sizeInv.stock_quantity) : 0;
                                                if (quantity > maxForSize) {
                                                    setQuantity(Math.max(1, maxForSize));
                                                }
                                            }}
                                        >
                                            {size}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Quantity */}
                        <div className="pd-select-group">
                            <label className="pd-label">Quantity</label>
                            <div className="pd-qty-wrapper">
                                <div className="pd-qty-controls">
                                    <button onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1}>
                                        <Minus size={16} />
                                    </button>
                                    <span className="pd-qty-val">{quantity}</span>
                                    <button onClick={() => setQuantity(quantity + 1)} disabled={quantity >= currentStock || (!selectedSize && availableSizeNames.length > 0)}>
                                        <Plus size={16} />
                                    </button>
                                </div>
                                <span className="pd-stock-info">
                                    {selectedSize ? `${currentStock} available in ${selectedSize}` : `${currentStock} available overall`}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button 
                        className="pd-add-cart-btn" 
                        onClick={handleAddToCart}
                        disabled={addingToCart || (availableSizeNames.length > 0 && !selectedSize) || currentStock <= 0}
                    >
                        {addingToCart ? <Loader2 size={20} className="pd-spinner" /> : <ShoppingBag size={20} />}
                        {currentStock > 0 ? "Add to Cart" : "Sold Out"}
                    </button>
                </div>
            </div>

            {/* Reviews Section */}
            <div className="pd-reviews-section">
                <div className="pd-reviews-header">
                    <h2>Customer Reviews</h2>
                    <span className="pd-review-count">{reviews.length} reviews</span>
                    {reviews.length > 0 && (
                        <Link to="reviews" className="pd-see-all-link">See All Reviews</Link>
                    )}
                </div>

                <div className="pd-reviews-content">
                    <div className="pd-review-form-wrap">
                        <h3>Write a Review</h3>
                        <form className="pd-review-form" onSubmit={handleReviewSubmit}>
                            <div className="pd-form-group">
                                <label>Rating</label>
                                <div className="pd-star-select">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button 
                                            type="button" 
                                            key={star} 
                                            onClick={() => setRating(star)}
                                            className={`pd-star-btn ${rating >= star ? 'active' : ''}`}
                                        >
                                            <Star size={24} fill={rating >= star ? 'currentColor' : 'none'} />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="pd-form-group">
                                <label>Your Comment</label>
                                <textarea
                                    placeholder="What did you like about this product?"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    required
                                    rows={4}
                                />
                            </div>
                            <button type="submit" className="pd-submit-review" disabled={submittingReview}>
                                {submittingReview ? <Loader2 size={16} className="pd-spinner" /> : "Post Review"}
                            </button>
                        </form>
                    </div>

                    <div className="pd-reviews-list">
                        {reviews.length === 0 ? (
                            <div className="pd-no-reviews">
                                <Star size={32} />
                                <p>No reviews yet. Be the first to share your thoughts!</p>
                            </div>
                        ) : (
                            reviews.map((review) => (
                                <div key={review.id} className="pd-review-card">
                                    <div className="pd-review-card-header">
                                        <div className="pd-reviewer-avatar">
                                            {review.user?.name ? review.user.name.charAt(0).toUpperCase() : 'U'}
                                        </div>
                                        <div className="pd-reviewer-info">
                                            <strong>{review.user ? review.user.name : "Anonymous User"}</strong>
                                            <div className="pd-review-stars">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star key={i} size={14} fill={i < review.rating ? '#0f172a' : 'none'} stroke={i < review.rating ? '#0f172a' : '#cbd5e1'} />
                                                ))}
                                            </div>
                                        </div>
                                        <span className="pd-review-date">
                                            {new Date(review.created_at).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="pd-review-text">{review.comment}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <SystemModal 
                show={showSuccessModal}
                title="Added to Cart!"
                message={`${product.name} (${selectedSize}) has been added to your cart.`}
                onConfirm={handleViewCart}
                onCancel={handleContinueShopping}
                confirmText="View Cart"
                cancelText="Continue"
            />
        </div>
    );
}
