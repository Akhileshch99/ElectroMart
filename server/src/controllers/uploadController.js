import { Readable } from "node:stream";
import configuredCloudinary from "../config/cloudinary.js";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

export async function uploadProductImages(req, res, next) {
  const files = req.files || [];
  if (!files.length || files.some((file) => !allowedTypes.has(file.mimetype))) {
    return res.status(400).json({ message: "Upload one or more JPEG, PNG, WebP, or AVIF images" });
  }
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
    return res.status(503).json({ message: "Image storage is not configured" });
  }
  try {
    configuredCloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET
    });
    const images = await Promise.all(files.map((file) => new Promise((resolve, reject) => {
      const stream = configuredCloudinary.uploader.upload_stream({ folder: "electromart/products", resource_type: "image" }, (error, uploaded) => {
        if (error) reject(error);
        else resolve({ url: uploaded.secure_url, publicId: uploaded.public_id });
      });
      Readable.from(file.buffer).pipe(stream);
    })));
    res.status(201).json({ images });
  } catch (error) {
    next(error);
  }
}
