import Cart from "../models/Cart.js";
import Wishlist from "../models/Wishlist.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Stripe from "stripe";

export async function getCart(req, res) {
  const cart = await Cart.findOne({ user: req.user.id }).populate("products.product");
  res.json({ cart: cart || { products: [] } });
}

export async function addCartItem(req, res) {
  const quantity = Number(req.body.quantity || 1);
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "Quantity must be a positive whole number" });
  const product = await Product.findById(req.body.productId);
  if (!product) return res.status(404).json({ message: "Product not found" });
  if (product.stock < quantity) return res.status(400).json({ message: "Not enough stock available" });
  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) cart = await Cart.create({ user: req.user.id, products: [] });
  const item = cart.products.find((entry) => entry.product.toString() === product.id);
  if (item) item.quantity = Math.min(item.quantity + quantity, product.stock);
  else cart.products.push({ product: product.id, quantity });
  await cart.save();
  await cart.populate("products.product");
  res.json({ cart });
}

export async function updateCartItem(req, res) {
  const { quantity, savedForLater } = req.body;
  const cart = await Cart.findOne({ user: req.user.id });
  const item = cart?.products.id(req.params.id);
  if (!item) return res.status(404).json({ message: "Cart item not found" });
  if (quantity !== undefined) {
    const product = await Product.findById(item.product);
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1 || Number(quantity) > product.stock) {
      return res.status(400).json({ message: "Quantity is outside the available stock" });
    }
    item.quantity = Number(quantity);
  }
  if (savedForLater !== undefined) item.savedForLater = Boolean(savedForLater);
  await cart.save();
  await cart.populate("products.product");
  res.json({ cart });
}

export async function removeCartItem(req, res) {
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart?.products.id(req.params.id)) return res.status(404).json({ message: "Cart item not found" });
  cart.products.pull(req.params.id);
  await cart.save();
  res.json({ cart });
}

export async function getWishlist(req, res) {
  const wishlist = await Wishlist.findOne({ user: req.user.id }).populate("products");
  res.json({ wishlist: wishlist || { products: [] } });
}

export async function toggleWishlist(req, res) {
  if (!await Product.exists({ _id: req.params.productId })) return res.status(404).json({ message: "Product not found" });
  let wishlist = await Wishlist.findOne({ user: req.user.id });
  if (!wishlist) wishlist = await Wishlist.create({ user: req.user.id, products: [] });
  const exists = wishlist.products.some((id) => id.toString() === req.params.productId);
  if (exists) wishlist.products.pull(req.params.productId);
  else wishlist.products.addToSet(req.params.productId);
  await wishlist.save();
  await wishlist.populate("products");
  res.json({ wishlist });
}

export async function createReview(req, res) {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || typeof req.body.comment !== "string" ||
      !req.body.comment.trim() || req.body.comment.length > 2000) {
    return res.status(400).json({ message: "Provide a rating from 1 to 5 and a comment" });
  }
  if (!await Product.exists({ _id: req.body.productId })) return res.status(404).json({ message: "Product not found" });
  let review;
  try {
    review = await Review.create({
      user: req.user.id, product: req.body.productId, rating, comment: req.body.comment.trim()
    });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "You have already reviewed this product" });
    throw error;
  }
  await refreshRating(req.body.productId);
  res.status(201).json({ review });
}

export async function listReviews(req, res) {
  const reviews = await Review.find({ product: req.params.productId }).populate("user", "name avatar").sort({ createdAt: -1 });
  res.json({ reviews });
}

export async function deleteReview(req, res) {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: "Review not found" });
  if (req.user.role !== "admin" && review.user.toString() !== req.user.id) return res.status(403).json({ message: "Not permitted" });
  await review.deleteOne();
  await refreshRating(review.product);
  res.json({ message: "Review deleted" });
}

async function refreshRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: "$product", average: { $avg: "$rating" }, count: { $sum: 1 } } }
  ]);
  await Product.findByIdAndUpdate(productId, {
    rating: stats ? Math.round(stats.average * 10) / 10 : 0,
    reviewCount: stats?.count || 0
  });
}

export async function createOrder(req, res) {
  const { shippingAddress, paymentMethod } = req.body;
  const requiredAddress = ["fullName", "phone", "street", "city", "state", "postalCode", "country"];
  if (!shippingAddress || typeof shippingAddress !== "object" || Array.isArray(shippingAddress) ||
      requiredAddress.some((field) => typeof shippingAddress[field] !== "string" || !shippingAddress[field].trim()) ||
      !["cod", "stripe"].includes(paymentMethod)) {
    return res.status(400).json({ message: "A shipping address and valid payment method are required" });
  }
  const cart = await Cart.findOne({ user: req.user.id }).populate("products.product");
  const items = (cart?.products || []).filter((item) => !item.savedForLater);
  if (!items.length) return res.status(400).json({ message: "Your cart is empty" });
  for (const item of items) {
    if (!item.product || item.product.stock < item.quantity) return res.status(400).json({ message: "A product is no longer available in the requested quantity" });
  }
  const products = items.map(({ product, quantity }) => ({
    product: product.id, title: product.title, image: product.images[0]?.url || "",
    price: product.discountPrice ?? product.price, quantity
  }));
  const totalPrice = products.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = await Order.create({
    user: req.user.id, products, shippingAddress, paymentMethod,
    paymentStatus: paymentMethod === "cod" ? "pending" : "pending", totalPrice
  });
  let clientSecret;
  if (paymentMethod === "stripe") {
    if (!process.env.STRIPE_SECRET_KEY) {
      await order.deleteOne();
      return res.status(503).json({ message: "Card payments are not configured. Choose cash on delivery." });
    }
    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const intent = await stripe.paymentIntents.create({
        amount: Math.round(totalPrice * 100),
        currency: "inr",
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: order.id, userId: req.user.id }
      }, { idempotencyKey: order.id });
      order.paymentIntentId = intent.id;
      await order.save();
      clientSecret = intent.client_secret;
    } catch (error) {
      await order.deleteOne();
      throw error;
    }
  }
  const reserved = [];
  for (const item of items) {
    const result = await Product.updateOne({ _id: item.product.id, stock: { $gte: item.quantity } }, {
      $inc: { stock: -item.quantity, soldCount: item.quantity }
    });
    if (result.modifiedCount !== 1) {
      for (const reservedItem of reserved) await Product.updateOne({ _id: reservedItem.product.id }, {
        $inc: { stock: reservedItem.quantity, soldCount: -reservedItem.quantity }
      });
      if (order.paymentIntentId) {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        await stripe.paymentIntents.cancel(order.paymentIntentId);
      }
      await order.deleteOne();
      return res.status(409).json({ message: "Stock changed while placing your order. Please review your cart." });
    }
    reserved.push(item);
  }
  cart.products = cart.products.filter((item) => item.savedForLater);
  await cart.save();
  res.status(201).json({ order, clientSecret });
}

export async function listOrders(req, res) {
  const query = req.user.role === "admin" ? {} : { user: req.user.id };
  const orders = await Order.find(query).populate("user", "name email").sort({ createdAt: -1 });
  res.json({ orders });
}

export async function getOrder(req, res) {
  const filter = req.user.role === "admin"
    ? { _id: req.params.id }
    : { _id: req.params.id, user: req.user.id };
  const order = await Order.findOne(filter).populate("user", "name email");
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json({ order });
}

export async function updateOrder(req, res) {
  const { orderStatus, paymentStatus } = req.body;
  if (req.user.role !== "admin" && (paymentStatus || (orderStatus && orderStatus !== "cancelled"))) {
    return res.status(403).json({ message: "Customers may only cancel their own unpaid orders" });
  }
  const updates = {};
  if (orderStatus) {
    if (!["processing", "shipped", "delivered", "cancelled"].includes(orderStatus)) return res.status(400).json({ message: "Invalid order status" });
    updates.orderStatus = orderStatus;
    if (orderStatus === "delivered") updates.deliveredAt = new Date();
  }
  if (paymentStatus) {
    if (!["paid", "failed", "refunded"].includes(paymentStatus)) return res.status(400).json({ message: "Invalid payment status" });
    updates.paymentStatus = paymentStatus;
  }
  const query = req.user.role === "admin" ? { _id: req.params.id } : { _id: req.params.id, user: req.user.id };
  const current = await Order.findOne(query);
  if (!current) return res.status(404).json({ message: "Order not found" });
  if (orderStatus === "cancelled" && req.user.role !== "admin" && ["shipped", "delivered"].includes(current.orderStatus)) {
    return res.status(400).json({ message: "This order can no longer be cancelled" });
  }
  if (orderStatus === "cancelled" && current.paymentStatus === "paid" && req.user.role !== "admin") {
    return res.status(400).json({ message: "Paid orders require a refund before cancellation" });
  }
  if (orderStatus === "cancelled" && current.orderStatus === "cancelled") {
    return res.json({ order: current });
  }
  if (orderStatus === "cancelled" && current.paymentStatus === "paid" && req.user.role === "admin") {
    if (current.paymentMethod === "stripe" && current.paymentIntentId) {
      if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ message: "Stripe refunds are not configured" });
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      await stripe.refunds.create({ payment_intent: current.paymentIntentId }, { idempotencyKey: `refund-${current.id}` });
    }
    updates.paymentStatus = "refunded";
  }
  if (orderStatus === "cancelled" && current.paymentMethod === "stripe" && current.paymentStatus === "pending" && current.paymentIntentId) {
    if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ message: "Stripe cancellation is not configured" });
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    await stripe.paymentIntents.cancel(current.paymentIntentId);
  }
  if (orderStatus === "cancelled") {
    const order = await Order.findOneAndUpdate(
      { ...query, orderStatus: { $ne: "cancelled" } },
      updates,
      { new: true, runValidators: true }
    );
    if (!order) {
      const latest = await Order.findOne(query);
      if (!latest) return res.status(404).json({ message: "Order not found" });
      return res.json({ order: latest });
    }
    for (const item of current.products) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity, soldCount: -item.quantity } });
    }
    return res.json({ order });
  }
  const order = await Order.findOneAndUpdate(query, updates, { new: true, runValidators: true });
  res.json({ order });
}

export async function adminOverview(req, res) {
  const [users, products, orders, revenue] = await Promise.all([
    User.countDocuments({ role: "customer" }), Product.countDocuments(), Order.countDocuments(),
    Order.aggregate([{ $match: { paymentStatus: "paid" } }, { $group: { _id: null, total: { $sum: "$totalPrice" } } }])
  ]);
  res.json({ users, products, orders, revenue: revenue[0]?.total || 0 });
}

export async function adminUsers(req, res) {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json({ users });
}

export async function adminReviews(req, res) {
  const reviews = await Review.find().populate("user", "name email").populate("product", "title").sort({ createdAt: -1 }).limit(100);
  res.json({ reviews });
}

export async function updateUser(req, res) {
  if (req.params.id === req.user.id && req.body.role && req.body.role !== "admin") {
    return res.status(400).json({ message: "You cannot remove your own administrator role" });
  }
  if (req.params.id === req.user.id && req.body.isBlocked === true) {
    return res.status(400).json({ message: "You cannot block your own administrator account" });
  }
  const updates = {};
  if (["customer", "admin"].includes(req.body.role)) updates.role = req.body.role;
  if (typeof req.body.isBlocked === "boolean") updates.isBlocked = req.body.isBlocked;
  const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json({ user });
}

export async function deleteUser(req, res) {
  if (req.params.id === req.user.id) return res.status(400).json({ message: "You cannot delete your own account here" });
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  await Promise.all([
    Cart.deleteOne({ user: user.id }), Wishlist.deleteOne({ user: user.id }),
    Review.deleteMany({ user: user.id })
  ]);
  res.json({ message: "User deleted" });
}
