import { createProductUploadSignature } from "../../config/cloudinary.js";

export const signReviewUpload = (req, res) => {
    const publicId = String(req.body?.publicId || "").trim();
    if (!publicId || !/^review-[a-zA-Z0-9_-]+$/.test(publicId)) {
        return res.status(400).json({ status: false, message: "A valid review image is required." });
    }
    return res.json({
        status: true,
        upload: createProductUploadSignature(publicId, "reviews"),
    });
};
