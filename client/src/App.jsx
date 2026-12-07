import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Layout from "./components/Layout";
import { fetchMe } from "./redux/slices/authSlice";
import {
  AdminPage, AuthPage, CartPage, CheckoutPage, HomePage, OrderDetailPage, OrdersPage, ProductPage,
  ProfilePage, InfoPage, ResetPasswordPage, ShopPage, WishlistPage
} from "./pages/Pages";

function RequireUser({ children }) {
  const { user, status } = useSelector((state) => state.auth);
  if (status === "loading" || status === "idle") return <div className="route-loading">Loading your ElectroMart...</div>;
  return user ? children : <Navigate to="/login" replace />;
}

function RequireAdmin({ children }) {
  const user = useSelector((state) => state.auth.user);
  return user?.role === "admin" ? children : <Navigate to="/" replace />;
}

function AppRoutes() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.auth.status);
  useEffect(() => { if (status === "idle") dispatch(fetchMe()); }, [dispatch, status]);
  return <BrowserRouter><Routes><Route element={<Layout />}>
    <Route index element={<HomePage />} />
    <Route path="shop" element={<ShopPage />} />
    <Route path="products/:id" element={<ProductPage />} />
    <Route path="login" element={<AuthPage mode="login" />} />
    <Route path="register" element={<AuthPage mode="register" />} />
    <Route path="forgot-password" element={<AuthPage mode="forgot" />} />
    <Route path="reset-password/:token" element={<ResetPasswordPage />} />
    <Route path="cart" element={<CartPage />} />
    <Route path="checkout" element={<RequireUser><CheckoutPage /></RequireUser>} />
    <Route path="orders" element={<RequireUser><OrdersPage /></RequireUser>} />
    <Route path="orders/:id" element={<RequireUser><OrderDetailPage /></RequireUser>} />
    <Route path="wishlist" element={<RequireUser><WishlistPage /></RequireUser>} />
    <Route path="profile" element={<RequireUser><ProfilePage /></RequireUser>} />
    <Route path="admin" element={<RequireUser><RequireAdmin><AdminPage /></RequireAdmin></RequireUser>} />
    <Route path="about" element={<InfoPage type="about" />} />
    <Route path="contact" element={<InfoPage type="contact" />} />
    <Route path="faq" element={<InfoPage type="faq" />} />
    <Route path="*" element={<main className="container page-section"><h1>Page not found</h1><a href="/">Back home</a></main>} />
  </Route></Routes></BrowserRouter>;
}

export default AppRoutes;
