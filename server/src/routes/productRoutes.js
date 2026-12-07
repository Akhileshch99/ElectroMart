import { Router } from "express";
import { categories, createProduct, deleteProduct, getProduct, listProducts, updateProduct } from "../controllers/productController.js";
import { protect, requireAdmin } from "../middleware/auth.js";
import multer from "multer";
import { uploadProductImages } from "../controllers/uploadController.js";

const router = Router();
const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 8 }
});

router.get("/", listProducts);
router.get("/categories", categories);
router.get("/:id", getProduct);
router.post("/images", protect, requireAdmin, imageUpload.array("images", 8), uploadProductImages);
router.post("/", protect, requireAdmin, createProduct);
router.put("/:id", protect, requireAdmin, updateProduct);
router.delete("/:id", protect, requireAdmin, deleteProduct);

export default router;
