import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, useReducedMotion } from "motion/react";
import IntroAnimation from "./components/IntroAnimation";
import AuthPage from "./pages/Auth/AuthPage";
import AdminLogin from "./pages/Admin/AdminLogin";
import AdminPage from "./pages/Admin/AdminPage";
import ProductsPage from "./pages/Products/ProductsPage";
import ProductPage from "./pages/Products/ProductPage";
import SavedPage from "./pages/Orders/SavedPage";
import OrderPage from "./pages/Orders/OrderPage";
import OrdersPage from "./pages/Orders/OrdersPage";
import InfoPage from "./pages/About/InfoPage";
import HomePage from "./pages/Home/HomePage";

function seenIntro() {
  try { return sessionStorage.getItem("zaina-intro") === "1"; } catch { return false; }
}

export default function App() {
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const [intro, setIntro] = useState(() => !seenIntro());

  const finish = () => {
    try { sessionStorage.setItem("zaina-intro", "1"); } catch { /* storage blocked */ }
    setIntro(false);
  };
  const showIntro = intro && !reduced && !window.location.pathname.startsWith("/admin");

  return (
    <>
      <AnimatePresence>{showIntro && <IntroAnimation key="intro" onDone={finish} />}</AnimatePresence>
      {!showIntro && (
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/collections" element={<ProductsPage />} />
          <Route path="/offers" element={<InfoPage page="offers" />} />
          <Route path="/blog" element={<InfoPage page="blog" />} />
          <Route path="/products/:id" element={<ProductPage />} />
          <Route path="/cart" element={<SavedPage key="cart" type="cart" />} />
          <Route path="/wishlist" element={<SavedPage key="wishlist" type="wishlist" />} />
          <Route path="/order" element={<OrderPage />} />
          <Route path="/about" element={<InfoPage page="about" />} />
          <Route path="/craft" element={<InfoPage page="craft" />} />
          <Route path="/contact" element={<InfoPage page="contact" />} />
          <Route path="/policies" element={<InfoPage page="policies" />} />
          <Route path="/my-orders" element={<OrdersPage key="mine" />} />
          <Route path="/admin/orders" element={<OrdersPage key="admin" admin />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/register" element={<AuthPage key="register" mode="register" />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      )}
    </>
  );
}
