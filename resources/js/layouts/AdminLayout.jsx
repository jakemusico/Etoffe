import React from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import ProfileDropdown from "../features/users/components/ProfileDropdown";
import { 
    LayoutDashboard, Users, Package, FolderTree, 
    Settings2, TicketPercent, ShoppingBag, History, 
    BarChart3, Settings, Menu, X, Bell, ChevronRight,
    Circle, Check, ShieldAlert, MessageSquare, LogOut, Truck
} from "lucide-react";
import API from "../services/api";
import Toast from "../components/ui/Toast";
import "./AdminLayout.css";

export default function AdminLayout() {
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
    const [notifications, setNotifications] = React.useState([]);
    const [unreadCount, setUnreadCount] = React.useState(0);
    const [showNotifDropdown, setShowNotifDropdown] = React.useState(false);
    const [toast, setToast] = React.useState({ show: false, message: "", type: "info" });
    const [lastNotifId, setLastNotifId] = React.useState(null);
    
    // Simple breadcrumb logic
    const pathSegments = (location.pathname || '').split('/').filter(Boolean);
    const activePath = pathSegments[pathSegments.length - 1] || "Dashboard";

    const fetchNotifications = async (isInitial = false) => {
        try {
            const response = await API.get('/notifications');
            const data = response.data;
            setNotifications(data);
            
            const unread = data.filter(n => !n.is_read).length;
            setUnreadCount(unread);

            // Check for new notifications to show toast
            if (!isInitial && data.length > 0) {
                const latest = data[0];
                if (lastNotifId && latest.id > lastNotifId) {
                    setToast({
                        show: true,
                        message: latest.title === 'New Order Received' ? `🛍️ ${latest.message}` : latest.message,
                        type: "success"
                    });
                }
                setLastNotifId(latest.id);
            } else if (isInitial && data.length > 0) {
                setLastNotifId(data[0].id);
            }
        } catch (error) {
            console.error("Failed to fetch notifications:", error);
        }
    };

    React.useEffect(() => {
        fetchNotifications(true);
        const interval = setInterval(() => fetchNotifications(), 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, []);

    const markAllAsRead = async () => {
        try {
            await API.post('/notifications/read-all');
            fetchNotifications();
        } catch (error) {
            console.error("Failed to mark all as read:", error);
        }
    };

    const markAsRead = async (id) => {
        try {
            await API.post(`/notifications/${id}/read`);
            fetchNotifications();
        } catch (error) {
            console.error("Failed to mark notification as read:", error);
        }
    };

    const navigate = useNavigate();
    
    const handleLogout = async () => {
        try {
            await API.post("/logout");
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            navigate("/login");
        } catch (err) {
            console.error("Logout failed:", err);
            // Fallback
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            navigate("/login");
        }
    };

    const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

    return (
        <div className={`admin-container ${isSidebarOpen ? 'sidebar-open' : ''}`}>
            {/* ── Sidebar ── */}
            <aside className="admin-sidebar">
                <div className="admin-sidebar-header">
                    <div className="admin-brand-v2">
                        <div className="brand-logo">E</div>
                        <div className="brand-text">
                            <span className="brand-name">{"\u00C9toffe"}</span>
                            <span className="brand-tag">Administrator</span>
                        </div>
                    </div>
                    <button className="mobile-close" onClick={toggleSidebar}><X size={20} /></button>
                </div>

                <nav className="admin-sidebar-nav">
                    <p className="nav-group-label">Core</p>
                    <NavLink to="/admin/dashboard" className={({isActive}) => isActive ? "active" : ""}>
                        <LayoutDashboard size={20} /> <span>Dashboard</span>
                    </NavLink>
                    <NavLink to="/admin/users" className={({isActive}) => isActive ? "active" : ""}>
                        <Users size={20} /> <span>Users</span>
                    </NavLink>

                    <p className="nav-group-label">Inventory</p>
                    <NavLink to="/admin/products" className={({isActive}) => isActive ? "active" : ""}>
                        <Package size={20} /> <span>Products</span>
                    </NavLink>
                    <NavLink to="/admin/categories" className={({isActive}) => isActive ? "active" : ""}>
                        <FolderTree size={20} /> <span>Categories</span>
                    </NavLink>
                    <NavLink to="/admin/attributes" className={({isActive}) => isActive ? "active" : ""}>
                        <Settings2 size={20} /> <span>Attributes</span>
                    </NavLink>

                    <p className="nav-group-label">Sales</p>
                    <NavLink to="/admin/orders" className={({isActive}) => isActive ? "active" : ""}>
                        <ShoppingBag size={20} /> <span>Orders</span>
                    </NavLink>
                    <NavLink to="/admin/discounts" className={({isActive}) => isActive ? "active" : ""}>
                        <TicketPercent size={20} /> <span>Discounts</span>
                    </NavLink>
                    <NavLink to="/admin/reviews" className={({isActive}) => isActive ? "active" : ""}>
                        <MessageSquare size={20} /> <span>Reviews</span>
                    </NavLink>
                    <NavLink to="/admin/couriers" className={({isActive}) => isActive ? "active" : ""}>
                        <Truck size={20} /> <span>Couriers</span>
                    </NavLink>

                    <p className="nav-group-label">System</p>
                    <NavLink to="/admin/history" className={({isActive}) => isActive ? "active" : ""}>
                        <History size={20} /> <span>History</span>
                    </NavLink>
                    <NavLink to="/admin/audit-logs" className={({isActive}) => isActive ? "active" : ""}>
                        <ShieldAlert size={20} /> <span>Audit Logs</span>
                    </NavLink>
                    <NavLink to="/admin/reports" className={({isActive}) => isActive ? "active" : ""}>
                        <BarChart3 size={20} /> <span>Reports</span>
                    </NavLink>

                </nav>

                <div className="admin-sidebar-footer">
                    <button className="footer-link logout-btn-sidebar" onClick={handleLogout}>
                        <LogOut size={18} /> <span>Log Out</span>
                    </button>
                </div>
            </aside>

            {/* Sidebar Overlay */}
            {isSidebarOpen && <div className="sidebar-overlay" onClick={toggleSidebar}></div>}

            {/* ── Main Content Area ── */}
            <div className="admin-main-wrapper">
                <header className="admin-top-header">
                    <div className="header-left">
                        <button className="mobile-toggle" onClick={toggleSidebar}><Menu size={20} /></button>
                        <div className="breadcrumb">
                            <span className="bc-root">Admin</span>
                            <ChevronRight size={14} className="bc-sep" />
                            <span className="active-path">{activePath.charAt(0).toUpperCase() + activePath.slice(1)}</span>
                        </div>
                    </div>
                    <div className="header-right">
                        <div className="header-actions">
                            <div className="notif-wrapper">
                                <button 
                                    className={`header-btn ${showNotifDropdown ? 'active' : ''}`} 
                                    title="Notifications"
                                    onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                                >
                                    <Bell size={20} />
                                    {unreadCount > 0 && <span className="btn-badge">{unreadCount}</span>}
                                </button>

                                {showNotifDropdown && (
                                    <div className="notif-dropdown">
                                        <div className="notif-dropdown-header">
                                            <h3>Notifications</h3>
                                            {unreadCount > 0 && (
                                                <button onClick={markAllAsRead}>Mark all as read</button>
                                            )}
                                        </div>
                                        <div className="notif-dropdown-content">
                                            {notifications.length === 0 ? (
                                                <div className="notif-empty">No notifications yet</div>
                                            ) : (
                                                notifications.map(notif => (
                                                    <div 
                                                        key={notif.id} 
                                                        className={`notif-item ${!notif.is_read ? 'unread' : ''}`}
                                                        onClick={() => markAsRead(notif.id)}
                                                    >
                                                        <div className="notif-icon">
                                                            {notif.title.includes('Order') ? <ShoppingBag size={16} /> : <Bell size={16} />}
                                                        </div>
                                                        <div className="notif-info">
                                                            <div className="notif-title-row">
                                                                <span className="notif-title">{notif.title}</span>
                                                                {!notif.is_read && <Circle size={8} fill="var(--admin-error)" stroke="none" />}
                                                            </div>
                                                            <p className="notif-message">{notif.message}</p>
                                                            <span className="notif-time">
                                                                {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                        <div className="notif-dropdown-footer">
                                            <NavLink to="/admin/history" onClick={() => setShowNotifDropdown(false)}>
                                                View all activity
                                            </NavLink>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="header-divider"></div>
                        <ProfileDropdown />
                    </div>
                    
                    {/* Click outside to close dropdown */}
                    {showNotifDropdown && <div className="dropdown-overlay" onClick={() => setShowNotifDropdown(false)}></div>}
                    
                    <Toast 
                        show={toast.show} 
                        message={toast.message} 
                        type={toast.type} 
                        onClose={() => setToast({ ...toast, show: false })} 
                    />
                </header>

                <main className="admin-view-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
