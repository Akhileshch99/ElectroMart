import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Search, ShoppingCart, UserRound, Menu, Moon, Sun, Zap, Heart } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { signOut } from "../redux/slices/authSlice";

export default function Layout() {
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(localStorage.getItem("electromart-theme") === "dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("electromart-theme", dark ? "dark" : "light");
  }, [dark]);

  function search(event) {
    event.preventDefault();
    navigate(`/shop${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
    setMenuOpen(false);
  }

  async function logout() {
    await dispatch(signOut());
    navigate("/");
  }

  return (
    <>
      <div className="announcement"><Zap size={14} /> Free shipping across India <span>·</span> 30-day easy returns</div>
      <header className="site-header">
        <div className="nav-main container">
          <button className="icon-button mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Menu /></button>
          <Link className="brand" to="/"><span className="brand-icon"><Zap size={20} fill="currentColor" /></span> Electro<span>Mart</span></Link>
          <form className="search-box" onSubmit={search}>
            <Search size={19} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search phones, laptops, accessories..." aria-label="Search products" />
            <button type="submit">Search</button>
          </form>
          <div className="nav-actions">
            <button className="icon-button" onClick={() => setDark(!dark)} aria-label="Toggle dark mode">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
            <Link className="nav-icon" to="/wishlist"><Heart size={19} /><span>Wishlist</span></Link>
            <Link className="nav-icon" to="/cart"><ShoppingCart size={20} /><span>Cart</span></Link>
            {user ? <div className="account-menu"><Link className="nav-icon" to="/profile"><UserRound size={20} /><span>{user.name.split(" ")[0]}</span></Link><button className="text-button" onClick={logout}>Sign out</button></div>
              : <Link className="nav-icon" to="/login"><UserRound size={20} /><span>Account</span></Link>}
          </div>
        </div>
        <nav className={`category-nav ${menuOpen ? "open" : ""}`}>
          <div className="container category-nav-inner">
            <NavLink to="/shop">All products</NavLink>
            {["Smartphones", "Laptops", "Audio", "Gaming", "Wearables", "Home electronics"].map((item) =>
              <NavLink key={item} to={`/shop?category=${encodeURIComponent(item)}`}>{item}</NavLink>)}
            {user?.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
          </div>
        </nav>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="container footer-grid">
          <div><Link className="brand footer-brand" to="/"><span className="brand-icon"><Zap size={20} fill="currentColor" /></span> Electro<span>Mart</span></Link><p>Better tech. Better everyday.</p></div>
          <div><strong>Shop</strong><Link to="/shop">All products</Link><Link to="/shop?category=Smartphones">Smartphones</Link><Link to="/shop?category=Laptops">Laptops</Link></div>
          <div><strong>Support</strong><Link to="/orders">Order tracking</Link><Link to="/profile">My account</Link><Link to="/about">About us</Link><Link to="/faq">FAQs</Link><Link to="/contact">Contact us</Link></div>
          <div><strong>Need a hand?</strong><p>Our support team can help with orders, products, and account questions.</p><a href="mailto:support@electromart.example">Contact customer support</a></div>
        </div>
        <div className="container copyright">© {new Date().getFullYear()} ElectroMart. All rights reserved.</div>
      </footer>
    </>
  );
}
