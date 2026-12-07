import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  addCartItem, adminOverview, adminUsers, createOrder, createReview, deleteReview,
  adminReviews, deleteUser, getCart, getOrder, getWishlist, listOrders, listReviews, removeCartItem,
  toggleWishlist, updateCartItem, updateOrder, updateUser
} from "../controllers/commerceController.js";
import { protect, requireAdmin } from "../middleware/auth.js";

const router = Router();
const checkoutLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: "draft-7", legacyHeaders: false });

router.use(protect);
router.get("/cart", getCart);
router.post("/cart", addCartItem);
router.put("/cart/:id", updateCartItem);
router.delete("/cart/:id", removeCartItem);
router.get("/wishlist", getWishlist);
router.put("/wishlist/:productId", toggleWishlist);
router.post("/reviews", createReview);
router.get("/reviews/:productId", listReviews);
router.delete("/reviews/:id", deleteReview);
router.post("/orders", checkoutLimiter, createOrder);
router.get("/orders", listOrders);
router.get("/orders/:id", getOrder);
router.put("/orders/:id", updateOrder);
router.get("/admin/overview", requireAdmin, adminOverview);
router.get("/admin/users", requireAdmin, adminUsers);
router.get("/admin/reviews", requireAdmin, adminReviews);
router.put("/admin/users/:id", requireAdmin, updateUser);
router.delete("/admin/users/:id", requireAdmin, deleteUser);

export default router;
