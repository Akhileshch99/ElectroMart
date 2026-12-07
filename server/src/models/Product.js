import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  description: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true, index: true },
  brand: { type: String, trim: true, default: "" },
  price: { type: Number, required: true, min: 0 },
  discountPrice: { type: Number, min: 0, default: null },
  stock: { type: Number, required: true, min: 0, default: 0 },
  specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
  images: [{ url: String, publicId: String }],
  rating: { type: Number, min: 0, max: 5, default: 0 },
  reviewCount: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  soldCount: { type: Number, default: 0 }
}, { timestamps: true });

productSchema.index({ title: "text", description: "text", brand: "text", category: "text" });
export default mongoose.model("Product", productSchema);
