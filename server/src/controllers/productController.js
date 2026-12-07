import Product from "../models/Product.js";
import Review from "../models/Review.js";

export async function listProducts(req, res) {
  const { q, category, brand, minPrice, maxPrice, sort = "newest", featured, page = 1, limit = 12 } = req.query;
  const filter = {};
  if (q) filter.$text = { $search: String(q).slice(0, 100) };
  if (category) filter.category = category;
  if (brand) filter.brand = brand;
  if (featured === "true") filter.featured = true;
  if (minPrice || maxPrice) filter.price = {};
  if (minPrice) filter.price.$gte = Math.max(0, Number(minPrice));
  if (maxPrice) filter.price.$lte = Math.max(0, Number(maxPrice));
  const sortOptions = {
    newest: { createdAt: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 },
    rating: { rating: -1 }, popular: { soldCount: -1 }
  };
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(limit) || 12));
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOptions[sort] || sortOptions.newest)
      .skip((currentPage - 1) * pageSize).limit(pageSize),
    Product.countDocuments(filter)
  ]);
  res.json({ products, pagination: { page: currentPage, limit: pageSize, total, pages: Math.ceil(total / pageSize) } });
}

export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  const [reviews, related] = await Promise.all([
    Review.find({ product: product.id }).populate("user", "name avatar").sort({ createdAt: -1 }).limit(20),
    Product.find({ category: product.category, _id: { $ne: product.id } }).limit(4)
  ]);
  res.json({ product, reviews, related });
}

export async function categories(req, res) {
  const categories = await Product.distinct("category");
  res.json({ categories });
}

export async function createProduct(req, res) {
  const product = await Product.create(req.body);
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: "Product not found" });
  await Review.deleteMany({ product: product.id });
  res.json({ message: "Product deleted" });
}
