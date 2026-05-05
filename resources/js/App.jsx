import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import AdminLayout from "./layouts/AdminLayout";
import UserLayout from "./layouts/UserLayout";

import ProductDetails from "./pages/public/ProductDetails";
import UserCheckout from "./pages/user/UserCheckout";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import ProductReviews from "./pages/public/ProductReviews";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminReports from "./pages/admin/AdminReports";
import AdminHistory from "./pages/admin/AdminHistory";
import AdminAttributes from "./pages/admin/AdminAttributes";
import AdminDiscounts from "./pages/admin/AdminDiscounts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminCouriers from "./pages/admin/AdminCouriers";

import UserDashboard from "./pages/user/UserDashboard";
import UserOrders from "./pages/user/UserOrders";
import UserOrderDetails from "./pages/user/UserOrderDetails";
import UserShop from "./pages/user/UserShop";
import UserCart from "./pages/user/UserCart";
import UserProfile from "./pages/user/UserProfile";
import UserSettings from "./pages/user/UserSettings";

import "./styles/global.css";
import "../css/tailwind.css";

function App() {

    return (
        <BrowserRouter>
            <div className="app-wrapper">
                <Routes>
                    {/* Landing Page (Public) - Now using the improved design layout */}
                    <Route path="/" element={<UserLayout />}>
                        <Route index element={<UserDashboard />} />
                        <Route path="products" element={<UserShop />} />
                        <Route path="product/:id" element={<ProductDetails />} />
                        <Route path="product/:id/reviews" element={<ProductReviews />} />
                        <Route path="cart" element={<UserCart />} />
                        <Route path="login" element={<Login />} />
                        <Route path="register" element={<Register />} />
                    </Route>

                    {/* Admin Routes */}
                    <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<AdminDashboard />} />
                        <Route path="users" element={<AdminUsers />} />
                        <Route path="products" element={<AdminProducts />} />
                        <Route path="categories" element={<AdminCategories />} />
                        <Route path="attributes" element={<AdminAttributes />} />
                        <Route path="discounts" element={<AdminDiscounts />} />
                        <Route path="orders" element={<AdminOrders />} />
                        <Route path="history" element={<AdminHistory />} />
                        <Route path="reports" element={<AdminReports />} />
                        <Route path="audit-logs" element={<AdminAuditLogs />} />
                        <Route path="reviews" element={<AdminReviews />} />
                        <Route path="couriers" element={<AdminCouriers />} />
                        <Route path="profile" element={<UserProfile />} />
                        <Route path="settings" element={<UserSettings />} />
                    </Route>

                    {/* Authenticated User Routes */}
                    <Route path="/user" element={<UserLayout />}>
                        <Route index element={<Navigate to="dashboard" replace />} />
                        <Route path="dashboard" element={<UserDashboard />} />
                        <Route path="orders" element={<UserOrders />} />
                        <Route path="orders/:id" element={<UserOrderDetails />} />
                        <Route path="shop" element={<UserShop />} />
                        <Route path="shop/product/:id" element={<ProductDetails />} />
                        <Route path="shop/product/:id/reviews" element={<ProductReviews />} />
                        <Route path="cart" element={<UserCart />} />
                        <Route path="profile" element={<UserProfile />} />
                        <Route path="settings" element={<UserSettings />} />
                        <Route path="cart/checkout" element={<UserCheckout />} />
                    </Route>

                    {/* Catch All - Redirect to Home */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </div>
        </BrowserRouter>
    );
}

export default App;
