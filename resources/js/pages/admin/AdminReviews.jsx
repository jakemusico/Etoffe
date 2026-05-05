import React, { useEffect, useState } from "react";
import API from "../../services/api";
import LoadingScreen from "../../components/ui/LoadingScreen";
import { Star, MessageSquare, User, Calendar, Loader2, Search, Trash2 } from "lucide-react";
import "./AdminReviews.css";

export default function AdminReviews() {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        fetchReviews();
    }, []);

    const fetchReviews = async () => {
        setLoading(true);
        const startTime = Date.now();
        try {
            const res = await API.get("/admin/reviews");
            setReviews(res.data);
        } catch (err) {
            console.error("Error fetching reviews:", err);
        } finally {
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, 1500 - elapsed);
            setTimeout(() => setLoading(false), remaining);
        }
    };

    const filteredReviews = reviews.filter(r => 
        (r.user?.profile?.first_name + " " + r.user?.profile?.last_name).toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.product?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.comment?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return <LoadingScreen message="Loading customer reviews..." />;
    }

    return (
        <div className="arv-container fade-in">
            <header className="arv-header">
                <div>
                    <h1>Customer Reviews</h1>
                    <p>Manage and monitor customer feedback on products</p>
                </div>
                <div className="arv-search-box">
                    <Search size={18} />
                    <input 
                        type="text" 
                        placeholder="Search customer, product or comment..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </header>

            <div className="arv-grid">
                {filteredReviews.length === 0 ? (
                    <div className="arv-empty">
                        <MessageSquare size={48} strokeWidth={1.5} />
                        <h3>No reviews found</h3>
                        <p>Try adjusting your search or wait for new customer feedback.</p>
                    </div>
                ) : (
                    filteredReviews.map((review) => (
                        <div key={review.id} className="arv-card">
                            <div className="arv-card-top">
                                <div className="arv-user-info">
                                    <div className="arv-avatar">
                                        {review.user?.profile?.first_name ? review.user.profile.first_name[0] : "U"}
                                    </div>
                                    <div>
                                        <strong>
                                            {review.user?.profile 
                                                ? `${review.user.profile.first_name} ${review.user.profile.last_name}`
                                                : "Anonymous User"}
                                        </strong>
                                        <p className="arv-user-email">{review.user?.email}</p>
                                    </div>
                                </div>
                                <div className="arv-rating">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} size={14} fill={i < review.rating ? "#f59e0b" : "none"} stroke={i < review.rating ? "#f59e0b" : "#cbd5e1"} />
                                    ))}
                                </div>
                            </div>

                            <div className="arv-card-body">
                                <div className="arv-product-ref">
                                    <span>Product:</span>
                                    <strong>{review.product?.name || "Deleted Product"}</strong>
                                </div>
                                <p className="arv-comment">"{review.comment}"</p>
                            </div>

                            <div className="arv-card-footer">
                                <div className="arv-date">
                                    <Calendar size={14} />
                                    {new Date(review.created_at).toLocaleDateString()}
                                </div>
                                {/* <button className="arv-delete-btn"><Trash2 size={14} /> Delete</button> */}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
