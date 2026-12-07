import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ArrowRight, CheckCircle2, Package, ShieldCheck, Truck } from "lucide-react";
import ProductCard from "../components/ProductCard";
import api from "../services/api";
import { fetchProducts } from "../redux/slices/productsSlice";
import { clearAuthError, fetchMe, signIn, signUp } from "../redux/slices/authSlice";
import { useToast } from "../hooks/useToast";
import { formatINR as money } from "../utils/currency";

function ProductGrid({ products, loading }) {
  if (loading) return <div className="product-grid">{[1, 2, 3, 4].map((id) => <div className="skeleton" key={id} />)}</div>;
  if (!products.length) return <div className="empty-state"><Package size={32} /><h3>No products found</h3><p>Try another search or browse all products.</p><Link className="button button-outline" to="/shop">Browse products</Link></div>;
  return <div className="product-grid">{products.map((product) => <ProductCard key={product._id} product={product} />)}</div>;
}

export function HomePage() {
  const dispatch = useDispatch();
  const { items, status } = useSelector((state) => state.products);
  const [bestSellers, setBestSellers] = useState([]);
  const [bestSellerLoading, setBestSellerLoading] = useState(true);
  const [bestSellerError, setBestSellerError] = useState("");
  useEffect(() => { dispatch(fetchProducts({ featured: true, limit: 4 })); }, [dispatch]);
  useEffect(() => {
    api.get("/products", { params: { sort: "popular", limit: 4 } })
      .then(({ data }) => setBestSellers(data.products))
      .catch((error) => setBestSellerError(error.message))
      .finally(() => setBestSellerLoading(false));
  }, []);
  const categories = [
    ["Smartphones", "01", "For all the ways you connect"],
    ["Laptops", "02", "Power your next big idea"],
    ["Audio", "03", "Hear every little detail"],
    ["Gaming", "04", "Level up your setup"]
  ];
  return (
    <>
      <section className="hero">
        <div className="hero-orb orb-one" /><div className="hero-orb orb-two" />
        <div className="container hero-content">
          <div className="hero-copy"><span className="hero-kicker">THE NEXT GENERATION IS HERE</span><h1>Make room for<br /><em>what’s next.</em></h1><p>Discover the tech that moves you. Curated essentials, all in one place.</p><Link className="button button-light" to="/shop">Explore the collection <ArrowRight size={17} /></Link><div className="hero-proof"><span><CheckCircle2 size={16} /> Authentic brands</span><span><Truck size={16} /> Fast delivery</span></div></div>
          <div className="hero-art"><div className="hero-product"><div className="phone-screen"><div className="screen-glow" /><div className="screen-time">9:41</div><div className="screen-pill" /></div></div><div className="hero-caption">01 / ALWAYS IN SYNC</div></div>
        </div>
        <div className="hero-pagination"><span className="active" /><span /><span /></div>
      </section>
      <section className="container section-block">
        <div className="section-heading"><div><p className="eyebrow">FIND YOUR NEXT FAVORITE</p><h2>Shop by category</h2></div><Link className="link-arrow" to="/shop">All categories <ArrowRight size={16} /></Link></div>
        <div className="category-grid">{categories.map(([name, number, tagline]) => <Link className="category-tile" to={`/shop?category=${encodeURIComponent(name)}`} key={name}><span className="category-number">{number}</span><div><h3>{name}</h3><p>{tagline}</p></div><ArrowRight size={19} /></Link>)}</div>
      </section>
      <section className="section-tint"><div className="container section-block"><div className="section-heading"><div><p className="eyebrow">HANDPICKED FOR YOU</p><h2>Featured finds</h2></div><Link className="link-arrow" to="/shop">Shop everything <ArrowRight size={16} /></Link></div><ProductGrid products={items} loading={status === "loading"} /></div></section>
      <section className="container section-block"><div className="section-heading"><div><p className="eyebrow">CUSTOMER FAVORITES</p><h2>Best sellers</h2></div><Link className="link-arrow" to="/shop?sort=popular">Shop best sellers <ArrowRight size={16} /></Link></div>{bestSellerError && <div className="notice notice-error">{bestSellerError}</div>}<ProductGrid products={bestSellers} loading={bestSellerLoading} /></section>
      <section className="container promise-row"><div><ShieldCheck /><strong>Genuine products</strong><span>Quality you can trust</span></div><div><Truck /><strong>Fast, free shipping</strong><span>Delivered across India</span></div><div><CheckCircle2 /><strong>Easy returns</strong><span>30 days to decide</span></div></section>
    </>
  );
}

export function ShopPage() {
  const dispatch = useDispatch();
  const { items, status, pagination } = useSelector((state) => state.products);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [minPrice, setMinPrice] = useState(params.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") || "");
  const category = params.get("category") || "";
  const brand = params.get("brand") || "";
  const sort = params.get("sort") || "newest";
  useEffect(() => {
    setQuery(params.get("q") || "");
    setMinPrice(params.get("minPrice") || "");
    setMaxPrice(params.get("maxPrice") || "");
    dispatch(fetchProducts({ q: params.get("q") || "", category, brand, minPrice, maxPrice, sort, page: 1 }));
  }, [dispatch, params, category, brand, minPrice, maxPrice, sort]);
  function applyFilters(event) {
    event.preventDefault();
    const next = new URLSearchParams(params);
    query.trim() ? next.set("q", query.trim()) : next.delete("q");
    minPrice ? next.set("minPrice", minPrice) : next.delete("minPrice");
    maxPrice ? next.set("maxPrice", maxPrice) : next.delete("maxPrice");
    setParams(next);
  }
  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  }
  const brands = [...new Set(items.map((product) => product.brand).filter(Boolean))].sort();
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">THE ELECTROMART EDIT</p><h1>{category || (params.get("q") ? `Results for “${params.get("q")}”` : "Shop all products")}</h1><p>Thoughtful tech, made to fit your everyday.</p></div></div>
    <div className="shop-toolbar"><form className="filter-search" onSubmit={applyFilters}><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products..." /><input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="Min ₹" aria-label="Minimum price in rupees" /><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Max ₹" aria-label="Maximum price in rupees" /><button className="button button-primary">Apply</button></form><div className="filter-selects"><select value={category} onChange={(event) => setFilter("category", event.target.value)} aria-label="Filter by category"><option value="">All categories</option>{["Smartphones", "Laptops", "Tablets", "Audio", "Gaming", "Wearables", "Accessories", "Home electronics"].map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={brand} onChange={(event) => setFilter("brand", event.target.value)} aria-label="Filter by brand"><option value="">All brands</option>{brands.map((item) => <option key={item} value={item}>{item}</option>)}</select><select value={sort} onChange={(event) => setFilter("sort", event.target.value)} aria-label="Sort products"><option value="newest">Newest</option><option value="popular">Best selling</option><option value="rating">Top rated</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select></div></div>
    {status === "error" && <div className="notice notice-error">Unable to load products. Check that the API is running and MongoDB is configured.</div>}
    <ProductGrid products={items} loading={status === "loading"} />
    {pagination?.pages > 1 && <div className="pagination"><button disabled={pagination.page <= 1} onClick={() => dispatch(fetchProducts({ q: params.get("q") || "", category, brand, minPrice, maxPrice, sort, page: pagination.page - 1 }))}>Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button disabled={pagination.page >= pagination.pages} onClick={() => dispatch(fetchProducts({ q: params.get("q") || "", category, brand, minPrice, maxPrice, sort, page: pagination.page + 1 }))}>Next</button></div>}
  </section>;
}

export function ProductPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const toast = useToast();
  useEffect(() => {
    setData(null);
    setError("");
    setSelectedImage(0);
    api.get(`/products/${id}`).then(({ data: result }) => setData(result)).catch((reason) => setError(reason.message));
  }, [id]);
  async function addToCart() {
    try { await api.post("/cart", { productId: id, quantity }); toast("Added to your cart"); }
    catch (reason) { toast(reason.message); }
  }
  async function addReview(event) {
    event.preventDefault();
    try {
      await api.post("/reviews", { productId: id, rating: Number(rating), comment });
      setComment("");
      const { data: result } = await api.get(`/products/${id}`);
      setData(result);
      toast("Thanks for sharing your review");
    } catch (reason) { toast(reason.message); }
  }
  if (error) return <div className="container page-section"><div className="notice notice-error">{error}</div><Link to="/shop">Back to shop</Link></div>;
  if (!data) return <div className="container page-section"><div className="skeleton detail-skeleton" /></div>;
  const { product, reviews, related } = data;
  return <div className="container page-section">
    <div className="breadcrumb"><Link to="/">Home</Link> / <Link to="/shop">Shop</Link> / {product.title}</div>
    <div className="product-detail"><div><div className="detail-image">{product.images?.[selectedImage]?.url ? <img src={product.images[selectedImage].url} alt={`${product.title} image ${selectedImage + 1}`} /> : <div className="image-placeholder">ElectroMart</div>}</div>{product.images?.length > 1 && <div className="image-thumbnails">{product.images.map((image, index) => <button className={selectedImage === index ? "selected" : ""} key={image.publicId || image.url} onClick={() => setSelectedImage(index)} aria-label={`View image ${index + 1}`}><img src={image.url} alt="" /></button>)}</div>}</div><div className="detail-copy"><p className="eyebrow">{product.brand} · {product.category}</p><h1>{product.title}</h1><div className="rating">★ {Number(product.rating || 0).toFixed(1)} <span>({product.reviewCount || 0} reviews)</span></div><div className="detail-price">{money(product.discountPrice ?? product.price)} {product.discountPrice && <del>{money(product.price)}</del>}</div><p className="detail-description">{product.description}</p><p className={product.stock ? "stock-ok" : "stock-out"}>{product.stock ? `${product.stock} in stock` : "Currently unavailable"}</p><div className="purchase-row"><input type="number" min="1" max={product.stock} value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))} aria-label="Quantity" /><button className="button button-primary" disabled={!product.stock} onClick={addToCart}>Add to cart</button></div><div className="trust-note"><ShieldCheck size={18} /> Secure checkout · Easy 30-day returns</div>
      {product.specifications && Object.keys(product.specifications).length > 0 && <div className="specs"><h3>Specifications</h3>{Object.entries(product.specifications).map(([key, value]) => <div key={key}><span>{key}</span><strong>{String(value)}</strong></div>)}</div>}</div></div>
    <section className="review-section"><div className="section-heading"><div><p className="eyebrow">CUSTOMER VOICES</p><h2>Reviews</h2></div></div><form className="review-form" onSubmit={addReview}><select value={rating} onChange={(event) => setRating(event.target.value)} aria-label="Rating">{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}</select><input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Share your experience..." required /><button className="button button-primary">Post review</button></form><div className="review-list">{reviews.map((review) => <article className="review" key={review._id}><strong>{review.user?.name || "Customer"}</strong><span className="rating">★ {review.rating}</span><p>{review.comment}</p></article>)}</div></section>
    {related.length > 0 && <section className="section-block"><div className="section-heading"><div><p className="eyebrow">YOU MAY ALSO LIKE</p><h2>Related products</h2></div></div><ProductGrid products={related} /></section>}
  </div>;
}

export function AuthPage({ mode }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { error } = useSelector((state) => state.auth);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [notice, setNotice] = useState("");
  useEffect(() => () => dispatch(clearAuthError()), [dispatch]);
  async function submit(event) {
    event.preventDefault();
    if (mode === "forgot") {
      try { const { data } = await api.post("/auth/forgot-password", { email: form.email }); setNotice(data.message); }
      catch (reason) { setNotice(reason.message); }
      return;
    }
    const action = mode === "register" ? signUp : signIn;
    const result = await dispatch(action(form));
    if (action.fulfilled.match(result)) navigate("/");
  }
  const title = mode === "register" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";
  return <section className="auth-page"><div className="auth-card"><div className="auth-mark">E</div><p className="eyebrow">GOOD TO HAVE YOU HERE</p><h1>{title}</h1><p className="muted">{mode === "forgot" ? "We’ll email you a secure password reset link." : "Your next favorite piece of tech is just around the corner."}</p>
    {notice && <div className="notice">{notice}</div>}{error && <div className="notice notice-error">{error}</div>}
    <form className="stack-form" onSubmit={submit}>{mode === "register" && <label>Full name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength="2" autoComplete="name" /></label>}<label>Email address<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required autoComplete="email" /></label>{mode !== "forgot" && <label>Password<input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} minLength="8" required autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>}<button className="button button-primary button-full">{mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</button></form>
    {mode === "login" && <Link className="center-link" to="/forgot-password">Forgot your password?</Link>}
    <p className="auth-switch">{mode === "register" ? "Already have an account?" : "New to ElectroMart?"} <Link to={mode === "register" ? "/login" : "/register"}>{mode === "register" ? "Sign in" : "Create account"}</Link></p>
  </div></section>;
}

export function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function submit(event) {
    event.preventDefault();
    try { const { data } = await api.post(`/auth/reset-password/${token}`, { password }); setMessage(data.message); window.setTimeout(() => navigate("/login"), 1200); }
    catch (error) { setMessage(error.message); }
  }
  return <section className="auth-page"><div className="auth-card"><h1>Choose a new password</h1>{message && <div className="notice">{message}</div>}<form className="stack-form" onSubmit={submit}><label>New password<input type="password" minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="button button-primary button-full">Reset password</button></form></div></section>;
}

export function CartPage() {
  const [cart, setCart] = useState(null);
  const [error, setError] = useState("");
  const toast = useToast();
  async function load() {
    try { const { data } = await api.get("/cart"); setCart(data.cart); }
    catch (reason) { setError(reason.message); }
  }
  useEffect(() => { load(); }, []);
  async function update(item, changes) {
    try { await api.put(`/cart/${item._id}`, changes); await load(); }
    catch (reason) { toast(reason.message); }
  }
  async function remove(item) {
    try { await api.delete(`/cart/${item._id}`); await load(); }
    catch (reason) { toast(reason.message); }
  }
  if (error) return <div className="container page-section"><div className="notice notice-error">{error}</div><Link to="/login">Sign in to view your cart</Link></div>;
  if (!cart) return <div className="container page-section"><div className="skeleton detail-skeleton" /></div>;
  const active = cart.products.filter((item) => !item.savedForLater);
  const saved = cart.products.filter((item) => item.savedForLater);
  const subtotal = active.reduce((sum, item) => sum + (item.product?.discountPrice ?? item.product?.price ?? 0) * item.quantity, 0);
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">YOUR BAG</p><h1>Shopping cart</h1><p>{active.length} items ready for their new home.</p></div></div>
    {!cart.products.length ? <div className="empty-state"><Package size={34} /><h2>Your cart is waiting</h2><p>Find something that makes your day a little better.</p><Link className="button button-primary" to="/shop">Start shopping</Link></div> : <div className="cart-layout"><div className="cart-items">{[...active, ...saved].map((item) => <article className="cart-item" key={item._id}><Link to={`/products/${item.product?._id}`} className="cart-thumb">{item.product?.images?.[0]?.url ? <img src={item.product.images[0].url} alt="" /> : "EM"}</Link><div className="cart-product-info"><Link to={`/products/${item.product?._id}`}><strong>{item.product?.title || "Unavailable product"}</strong></Link><span>{item.product?.brand} · {money(item.product?.discountPrice ?? item.product?.price)}</span><div className="cart-line-actions"><button onClick={() => update(item, { savedForLater: !item.savedForLater })}>{item.savedForLater ? "Move to cart" : "Save for later"}</button><button onClick={() => remove(item)}>Remove</button></div></div>{!item.savedForLater && <div className="cart-item-end"><input type="number" min="1" max={item.product?.stock || 1} value={item.quantity} onChange={(event) => update(item, { quantity: Number(event.target.value) })} aria-label="Quantity" /><strong>{money((item.product?.discountPrice ?? item.product?.price ?? 0) * item.quantity)}</strong></div>}</article>)}</div><aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Shipping</span><span>Free</span></div><div className="summary-total"><span>Total</span><strong>{money(subtotal)}</strong></div><Link className="button button-primary button-full" to="/checkout">Continue to checkout</Link><p className="muted small">Free shipping across India. No extra shipping charge is applied.</p></aside></div>}
  </section>;
}

function StripePaymentForm({ clientSecret, onComplete, onError }) {
  const [stripeState, setStripeState] = useState({ stripe: null, elements: null, loading: true });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
    if (!key) { setStripeState({ stripe: null, elements: null, loading: false }); return; }
    import("@stripe/stripe-js").then(({ loadStripe }) => loadStripe(key)).then(async (stripe) => {
      if (!stripe || !active) return;
      const elements = stripe.elements({ clientSecret, appearance: { theme: "stripe" } });
      const paymentElement = elements.create("payment");
      paymentElement.mount("#stripe-payment-element");
      setStripeState({ stripe, elements, loading: false });
    }).catch((error) => { if (active) onError(error.message); });
    return () => { active = false; };
  }, [clientSecret, onError]);
  async function pay() {
    if (!stripeState.stripe || !stripeState.elements) return;
    setBusy(true);
    const result = await stripeState.stripe.confirmPayment({
      elements: stripeState.elements,
      confirmParams: { return_url: `${window.location.origin}/orders` },
      redirect: "if_required"
    });
    setBusy(false);
    if (result.error) onError(result.error.message);
    else onComplete();
  }
  return <div className="stripe-panel"><div id="stripe-payment-element" />{!stripeState.loading && !stripeState.stripe && <p className="notice notice-error">Set VITE_STRIPE_PUBLISHABLE_KEY to enable card checkout.</p>}<button className="button button-primary button-full" disabled={busy || stripeState.loading || !stripeState.stripe} onClick={pay}>{busy ? "Processing..." : "Pay securely"}</button></div>;
}

export function CheckoutPage() {
  const [form, setForm] = useState({ fullName: "", phone: "", street: "", city: "", state: "", postalCode: "", country: "", paymentMethod: "cod" });
  const [payment, setPayment] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const toast = useToast();
  const addressFields = useMemo(() => [["fullName", "Full name"], ["phone", "Phone"], ["street", "Street address"], ["city", "City"], ["state", "State / region"], ["postalCode", "Postal code"], ["country", "Country"]], []);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/orders", {
        shippingAddress: Object.fromEntries(addressFields.map(([key]) => [key, form[key]])),
        paymentMethod: form.paymentMethod
      });
      if (form.paymentMethod === "stripe") setPayment({ clientSecret: data.clientSecret, orderId: data.order._id });
      else { toast("Order placed successfully"); navigate("/orders"); }
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  if (payment) return <section className="auth-page"><div className="auth-card checkout-card"><p className="eyebrow">SECURE CHECKOUT</p><h1>Payment details</h1><p className="muted">Your payment information is encrypted and processed securely by Stripe.</p><StripePaymentForm clientSecret={payment.clientSecret} onError={setMessage} onComplete={() => navigate("/orders")} />{message && <div className="notice notice-error">{message}</div>}</div></section>;
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">ALMOST THERE</p><h1>Checkout</h1><p>Shipping to {user?.name || "your address"}.</p></div></div><div className="checkout-layout"><form className="checkout-form" onSubmit={submit}><h2>Shipping address</h2><div className="address-grid">{addressFields.map(([key, label]) => <label key={key} className={key === "street" ? "span-2" : ""}>{label}<input required value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>)}</div><h2>Payment method</h2><label className="payment-choice"><input type="radio" name="payment" value="cod" checked={form.paymentMethod === "cod"} onChange={() => setForm({ ...form, paymentMethod: "cod" })} /> Cash on delivery</label><label className="payment-choice"><input type="radio" name="payment" value="stripe" checked={form.paymentMethod === "stripe"} onChange={() => setForm({ ...form, paymentMethod: "stripe" })} /> Credit or debit card <span>Powered by Stripe</span></label>{message && <div className="notice notice-error">{message}</div>}<button className="button button-primary" disabled={busy}>{busy ? "Placing order..." : "Place order"}</button></form><aside className="order-summary"><h2>Good choice.</h2><p>Enjoy quick delivery and a 30-day return window.</p><div><ShieldCheck size={18} /> Protected checkout</div><div><Truck size={18} /> Delivery updates</div></aside></div></section>;
}

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get("/orders")
      .then(({ data }) => {
        if (active) setOrders(data.orders);
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <section className="container page-section">
      <div className="page-title">
        <div><p className="eyebrow">YOUR PURCHASES</p><h1>Order history</h1></div>
      </div>
      {loading ? <div className="skeleton detail-skeleton" />
        : error ? <div className="notice notice-error">{error}</div>
          : !orders.length ? <div className="empty-state"><Package size={32} /><h2>No orders yet</h2><Link className="button button-primary" to="/shop">Explore the shop</Link></div>
            : <div className="orders-list">{orders.map((order) => (
              <article className="order-card" key={order._id}>
                <div className="order-card-head">
                  <div><span className="muted small">ORDER PLACED</span><strong>{new Date(order.createdAt).toLocaleDateString()}</strong></div>
                  <div><span className="muted small">TOTAL</span><strong>{money(order.totalPrice)}</strong></div>
                  <div><span className="muted small">STATUS</span><span className={`status-pill status-${order.orderStatus}`}>{order.orderStatus}</span></div>
                </div>
                {order.products.map((item, index) => (
                  <div className="order-line" key={`${order._id}-${index}`}>
                    <span>{item.title} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong>
                  </div>
                ))}
                <div className="order-actions">
                  <span>Payment: {order.paymentStatus}</span>
                  <Link to={`/orders/${order._id}`}>View my order →</Link>
                </div>
              </article>
            ))}</div>}
    </section>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get(`/orders/${id}`).then(({ data }) => setOrder(data.order)).catch((reason) => setError(reason.message)); }, [id]);
  if (error) return <section className="container page-section"><div className="notice notice-error">{error}</div><Link to="/orders">Back to your orders</Link></section>;
  if (!order) return <section className="container page-section"><div className="skeleton detail-skeleton" /></section>;
  const stages = ["pending", "processing", "shipped", "delivered"];
  const stageIndex = stages.indexOf(order.orderStatus);
  return <section className="container page-section invoice-page"><div className="page-title"><div><p className="eyebrow">ORDER DETAILS</p><h1>Order tracking</h1><p>Order #{order._id} · placed {new Date(order.createdAt).toLocaleDateString()}</p></div><button className="button button-outline no-print" onClick={() => window.print()}>Print / save invoice</button></div>
    <div className="tracking-progress">{order.orderStatus === "cancelled" ? <div className="notice notice-error">This order was cancelled.</div> : stages.map((stage, index) => <div className={`tracking-stage ${index <= stageIndex ? "complete" : ""}`} key={stage}><span>{index < stageIndex ? "✓" : index + 1}</span><strong>{stage}</strong></div>)}</div>
    <div className="invoice-layout"><div className="admin-panel"><h2>Items</h2>{order.products.map((item, index) => <div className="order-line" key={`${item.product}-${index}`}><span>{item.title} × {item.quantity}</span><strong>{money(item.price * item.quantity)}</strong></div>)}<div className="order-line invoice-total"><strong>Total</strong><strong>{money(order.totalPrice)}</strong></div></div><div className="admin-panel"><h2>Delivery & payment</h2><p>{order.shippingAddress.fullName}</p><p>{order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}</p><p>{order.shippingAddress.country} · {order.shippingAddress.phone}</p><p>Payment method: {order.paymentMethod === "cod" ? "Cash on delivery" : "Card"}</p><p>Payment status: {order.paymentStatus}</p>{order.deliveredAt && <p>Delivered on: {new Date(order.deliveredAt).toLocaleDateString()}</p>}</div></div>
  </section>;
}

export function WishlistPage() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/wishlist").then(({ data }) => setProducts(data.wishlist.products)).catch((reason) => setError(reason.message)); }, []);
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">SAVED FOR LATER</p><h1>Your wishlist</h1></div></div>{error && <div className="notice notice-error">{error}</div>}<ProductGrid products={products} /></section>;
}

export function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [message, setMessage] = useState("");
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", password: "" });
  useEffect(() => setForm({ name: user?.name || "", phone: user?.phone || "" }), [user]);
  async function save(event) {
    event.preventDefault();
    try { await api.put("/auth/profile", form); await dispatch(fetchMe()); setMessage("Profile updated."); }
    catch (error) { setMessage(error.message); }
  }
  async function changePassword(event) {
    event.preventDefault();
    try {
      const { data } = await api.put("/auth/change-password", passwordForm);
      setMessage(data.message);
      setPasswordForm({ currentPassword: "", password: "" });
    } catch (error) { setMessage(error.message); }
  }
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">ACCOUNT SETTINGS</p><h1>Your profile</h1><p>Manage your personal information.</p></div></div><div className="profile-sections"><form className="profile-form" onSubmit={save}><h2>Personal details</h2><label>Name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label><label>Email<input value={user?.email || ""} disabled /></label><label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>{message && <div className="notice">{message}</div>}<button className="button button-primary">Save changes</button><Link to="/orders">View your orders →</Link></form><form className="profile-form" onSubmit={changePassword}><h2>Change password</h2><label>Current password<input type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} required /></label><label>New password<input type="password" minLength="8" autoComplete="new-password" value={passwordForm.password} onChange={(event) => setPasswordForm({ ...passwordForm, password: event.target.value })} required /></label><button className="button button-outline">Update password</button></form></div></section>;
}

export function InfoPage({ type }) {
  const content = {
    about: ["A little about ElectroMart", "We bring together thoughtful electronics from trusted brands, with straightforward service and support from checkout to delivery."],
    contact: ["We’re here to help", "For order, product, or account support, email support@electromart.example. Please include your order number when contacting us about a purchase."],
    faq: ["Frequently asked questions", "Shipping: Free shipping across India. Returns: Start a return within 30 days of delivery. Payments: Pay securely by card or choose cash on delivery where available. Orders: Sign in and open Order history to follow your shipment."]
  };
  const [title, description] = content[type];
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">ELECTROMART</p><h1>{title}</h1></div></div><div className="info-copy"><p>{description}</p>{type === "contact" && <a className="button button-primary" href="mailto:support@electromart.example">Email support</a>}</div></section>;
}

export function AdminPage() {
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [product, setProduct] = useState({ title: "", description: "", category: "Smartphones", price: "", stock: "", brand: "" });
  const [imageFile, setImageFile] = useState(null);
  const toast = useToast();
  const load = () => Promise.all([
    api.get("/admin/overview"), api.get("/orders"), api.get("/admin/users"),
    api.get("/admin/reviews"), api.get("/products", { params: { limit: 50 } })
  ]).then(([overview, orderData, userData, reviewData, productData]) => {
    setStats(overview.data);
    setOrders(orderData.data.orders);
    setUsers(userData.data.users);
    setReviews(reviewData.data.reviews);
    setProducts(productData.data.products);
  }).catch((reason) => setError(reason.message));
  useEffect(() => { load(); }, []);
  async function createProduct(event) {
    event.preventDefault();
    try {
      let images = [];
      if (imageFile?.length) {
        const formData = new FormData();
        for (const file of imageFile) formData.append("images", file);
        const { data } = await api.post("/products/images", formData, { headers: { "Content-Type": "multipart/form-data" } });
        images = data.images;
      }
      await api.post("/products", { ...product, price: Number(product.price), stock: Number(product.stock), images });
      setProduct({ title: "", description: "", category: "Smartphones", price: "", stock: "", brand: "" });
      setImageFile(null);
      await load();
      toast("Product created");
    }
    catch (reason) { toast(reason.message); }
  }
  async function updateStatus(order, orderStatus) {
    try { await api.put(`/orders/${order._id}`, { orderStatus }); await load(); }
    catch (reason) { toast(reason.message); }
  }
  async function updateUser(user, updates) {
    try { await api.put(`/admin/users/${user._id}`, updates); await load(); }
    catch (reason) { toast(reason.message); }
  }
  async function deleteProduct(productId) {
    try { await api.delete(`/products/${productId}`); await load(); toast("Product deleted"); }
    catch (reason) { toast(reason.message); }
  }
  async function deleteReview(reviewId) {
    try { await api.delete(`/reviews/${reviewId}`); await load(); toast("Review removed"); }
    catch (reason) { toast(reason.message); }
  }
  return <section className="container page-section"><div className="page-title"><div><p className="eyebrow">STORE OPERATIONS</p><h1>Admin dashboard</h1></div></div>{error && <div className="notice notice-error">{error}</div>}
    <div className="stats-grid">{stats && [["Customers", stats.users], ["Products", stats.products], ["Orders", stats.orders], ["Revenue", money(stats.revenue)]].map(([label, value]) => <div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="admin-grid">    <section className="admin-panel"><h2>Add a product</h2><form className="stack-form" onSubmit={createProduct}><label>Product name<input value={product.title} onChange={(event) => setProduct({ ...product, title: event.target.value })} required /></label><label>Description<textarea value={product.description} onChange={(event) => setProduct({ ...product, description: event.target.value })} required /></label><div className="address-grid"><label>Category<input value={product.category} onChange={(event) => setProduct({ ...product, category: event.target.value })} required /></label><label>Brand<input value={product.brand} onChange={(event) => setProduct({ ...product, brand: event.target.value })} /></label><label>Price<input type="number" min="0" step="0.01" value={product.price} onChange={(event) => setProduct({ ...product, price: event.target.value })} required /></label><label>Stock<input type="number" min="0" value={product.stock} onChange={(event) => setProduct({ ...product, stock: event.target.value })} required /></label></div><label>Product images (up to 8, 5 MB each)<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={(event) => setImageFile(Array.from(event.target.files || []))} /></label><button className="button button-primary">Create product</button></form></section>
      <section className="admin-panel"><h2>Recent orders</h2>{orders.slice(0, 8).map((order) => <div className="admin-order" key={order._id}><div><strong>{order.user?.name || "Customer"}</strong><span>{money(order.totalPrice)} · {order.orderStatus}</span></div><select value={order.orderStatus} onChange={(event) => updateStatus(order, event.target.value)} aria-label="Update order status">{["pending", "processing", "shipped", "delivered", "cancelled"].map((status) => <option key={status} value={status}>{status}</option>)}</select></div>)}</section>
      <section className="admin-panel"><h2>Products</h2>{products.slice(0, 12).map((item) => <div className="admin-order" key={item._id}><div><strong>{item.title}</strong><span>{money(item.discountPrice ?? item.price)} · {item.stock} in stock</span></div><button className="text-button" onClick={() => deleteProduct(item._id)}>Delete</button></div>)}</section>
      <section className="admin-panel"><h2>Customer accounts</h2>{users.slice(0, 12).map((item) => <div className="admin-order" key={item._id}><div><strong>{item.name}</strong><span>{item.email} · {item.role}{item.isBlocked ? " · blocked" : ""}</span></div><div className="admin-user-actions"><select value={item.role} onChange={(event) => updateUser(item, { role: event.target.value })} aria-label={`Role for ${item.name}`}><option value="customer">Customer</option><option value="admin">Admin</option></select><button className="text-button" onClick={() => updateUser(item, { isBlocked: !item.isBlocked })}>{item.isBlocked ? "Unblock" : "Block"}</button></div></div>)}</section>
      <section className="admin-panel"><h2>Recent reviews</h2>{reviews.slice(0, 12).map((item) => <div className="admin-order" key={item._id}><div><strong>{item.product?.title || "Product"} · {item.rating}★</strong><span>{item.user?.name || "Customer"}: {item.comment}</span></div><button className="text-button" onClick={() => deleteReview(item._id)}>Remove</button></div>)}</section></div>
  </section>;
}
