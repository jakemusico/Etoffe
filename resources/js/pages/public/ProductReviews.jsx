import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { getProductImageUrl } from "../../services/imageUrl";
import { ArrowLeft, Star, MessageSquare, User, Calendar, Loader2 } from "lucide-react";
import "./ProductReviews.css";

export default function ProductReviews() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [product, setProduct] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            const [prodRes, revRes] = await Promise.all([
                API.get(`/products/${id}`),
                API.get(`/products/${id}/reviews`)
            ]);
            setProduct(prodRes.data);
            setReviews(revRes.data || []);
        } catch (err) {
            console.error("Error fetching reviews:", err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return <LoadingScreen message="Fetching customer feedback..." />;
    }

    if (!product) {
        return (
            <div className="prv-empty">
                <h2>Product not found</h2>
                <Link to="/user/shop" className="btn-primary">Return to Shop</Link>
            </div>
        );
    }

    const avgRating = reviews.length > 0 
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
        : 0;

    const ratingCounts = [5, 4, 3, 2, 1].map(star => ({
        star,
        count: reviews.filter(r => r.rating === star).length,
        percent: reviews.length > 0 ? (reviews.filter(r => r.rating === star).length / reviews.length) * 100 : 0
    }));

    return (
        <div className="prv-container fade-in">
            <header className="prv-header">
                <button onClick={() => navigate(-1)} className="prv-back-link">
                    <ArrowLeft size={18} /> Back
                </button>
                <h1>Customer Reviews</h1>
            </header>

            <div className="prv-layout">
                {/* Sidebar: Product Info & Summary */}
                <aside className="prv-sidebar">
                    <div className="prv-product-card">
                        <div className="prv-product-img">
                            <img src={getProductImageUrl(product.image)} alt={product.name} />
                        </div>
                        <div className="prv-product-info">
                            <Link to={`/product/${id}`} className="prv-product-name">{product.name}</Link>
                            <p className="prv-product-price">₱{Number(product.price).toFixed(2)}</p>
                        </div>
                    </div>

                    <div className="prv-summary-card">
                        <div className="prv-avg-box">
                            <span className="prv-avg-val">{avgRating}</span>
                            <div className="prv-avg-stars">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={18} fill={i < Math.round(avgRating) ? "#f59e0b" : "none"} stroke={i < Math.round(avgRating) ? "#f59e0b" : "#cbd5e1"} />
                                ))}
                            </div>
                            <p className="prv-total-rev">{reviews.length} total reviews</p>
                        </div>

                        <div className="prv-rating-bars">
                            {ratingCounts.map(item => (
                                <div key={item.star} className="prv-bar-row">
                                    <span className="prv-star-label">{item.star} <Star size={12} fill="currentColor" /></span>
                                    <div className="prv-bar-bg">
                                        <div className="prv-bar-fill" style={{ width: `${item.percent}%` }}></div>
                                    </div>
                                    <span className="prv-count-label">{item.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </aside>

                {/* Main Content: Reviews List */}
                <main className="prv-main">
                    <div className="prv-list-header">
                        <h2>All Reviews</h2>
                        <div className="prv-filters">
                            {/* Potential filters could go here */}
                        </div>
                    </div>

                    <div className="prv-reviews-list">
                        {reviews.length === 0 ? (
                            <div className="prv-no-reviews">
                                <MessageSquare size={48} strokeWidth={1} />
                                <p>No reviews yet for this product.</p>
                                <Link to={`/product/${id}`} className="btn-secondary">Be the first to review</Link>
                            </div>
                        ) : (
                            reviews.map((review) => (
                                <div key={review.id} className="prv-review-card">
                                    <div className="prv-rev-header">
                                        <div className="prv-rev-user">
                                            <div className="prv-avatar">
                                                {review.user?.name ? review.user.name.charAt(0).toUpperCase() : 'U'}
                                            </div>
                                            <div>
                                                <p className="prv-username">{review.user ? review.user.name : "Anonymous User"}</p>
                                                <div className="prv-rev-meta">
                                                    <div className="prv-rev-stars">
                                                        {[...Array(5)].map((_, i) => (
                                                            <Star key={i} size={14} fill={i < review.rating ? "#f59e0b" : "none"} stroke={i < review.rating ? "#f59e0b" : "#cbd5e1"} />
                                                        ))}
                                                    </div>
                                                    <span className="prv-dot">•</span>
                                                    <span className="prv-date">{new Date(review.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="prv-rev-body">
                                        <p className="prv-rev-comment">{review.comment}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
