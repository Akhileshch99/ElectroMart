import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Star } from "lucide-react";
import api from "../services/api";
import { useToast } from "../hooks/useToast";
import { formatINR } from "../utils/currency";

export default function ProductCard({ product }) {
  const toast = useToast();
  const image = product.images?.[0]?.url;
  async function addToCart() {
    try {
      await api.post("/cart", { productId: product._id, quantity: 1 });
      toast("Added to your cart");
    } catch (error) { toast(error.message); }
  }
  async function addToWishlist() {
    try {
      await api.put(`/wishlist/${product._id}`);
      toast("Wishlist updated");
    } catch (error) { toast(error.message); }
  }
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link to={`/products/${product._id}`} aria-label={`View ${product.title}`}>
          {image ? <img src={image} alt={product.title} loading="lazy" /> : <div className="image-placeholder">ElectroMart</div>}
        </Link>
        {product.featured && <span className="badge">Featured</span>}
        <button className="icon-button wishlist-button" onClick={addToWishlist} aria-label="Add to wishlist"><Heart size={18} /></button>
      </div>
      <div className="product-card-body">
        <p className="eyebrow">{product.brand || product.category}</p>
        <Link className="product-title" to={`/products/${product._id}`}>{product.title}</Link>
        <div className="rating"><Star size={15} fill="currentColor" /> {Number(product.rating || 0).toFixed(1)} <span>({product.reviewCount || 0})</span></div>
        <div className="product-card-bottom">
          <div>
            <strong>{formatINR(product.discountPrice ?? product.price)}</strong>
            {product.discountPrice && <del>{formatINR(product.price)}</del>}
          </div>
          <button className="add-button" onClick={addToCart} disabled={!product.stock} aria-label="Add to cart">
            <ShoppingBag size={17} /> {product.stock ? "Add" : "Sold out"}
          </button>
        </div>
      </div>
    </article>
  );
}
