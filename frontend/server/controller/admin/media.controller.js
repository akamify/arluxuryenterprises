import { createProductUploadSignature } from "../../config/cloudinary.js";

export const signProductUpload = (req, res) => {
    const publicId = String(req.body?.publicId || "").trim();
    const folder = String(req.body?.folder || "products").trim();
    const allowedFolders = new Set(["products", "banners", "settings", "testimonials"]);
    if (!publicId || !/^[a-zA-Z0-9_-]+$/.test(publicId) || !allowedFolders.has(folder)) {
        return res.status(400).json({ status: false, message: "A valid publicId is required." });
    }
    return res.json({ status: true, upload: createProductUploadSignature(publicId, folder) });
};