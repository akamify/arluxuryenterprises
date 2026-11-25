import Products from "../../model/product.model.js";
import Reviews from "../../model/review.model.js";
import Profile from "../../model/profile.model.js";
import { uploadToCloudinary } from "../../config/cloudinary.js";
import { clearPublicProductCache } from "../../utils/cache.js";
export const addProductReview = async (req, res) => {
  try {
    const {
      product_id,
      review_rate,
      review_text,
      review_title,
      user_name,
      email,
      user_email,
    } = req.body || {};

    const pid = Number(product_id);
    const ratingNum = Number(review_rate);
    if (!pid || Number.isNaN(pid)) {
      return res.status(400).json({ status: false, message: "product_id required" });
    }
    if (!ratingNum || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ status: false, message: "rating 1-5 required" });
    }

    // Resolve display name priority: profile.name (by email) > provided user_name > email local-part > Anonymous
    const emailVal = (email || user_email || "").trim();
    let displayName = (user_name || "").trim();
    if (!displayName && emailVal) {
      const profile = await Profile.findOne({ email: emailVal }).lean();
      displayName = profile?.name?.trim() || "";
      if (!displayName) {
        displayName = emailVal.split("@")[0] || "";
      }
    }
    if (!displayName) displayName = "Anonymous";

    let imageUrl = "";
    if (req.body?.reviewImageUrl) {
      imageUrl = String(req.body.reviewImageUrl);
    } else if (req.file && req.file.buffer) {
      try {
        const uploadRes = await uploadToCloudinary(
          req.file.buffer,
          `${pid}-${Date.now()}`,
          req.file.mimetype || "image/jpeg"
        );
        imageUrl = uploadRes.secure_url || uploadRes.url || "";
      } catch (err) {
        console.error("Cloudinary review upload failed:", err);
        return res.status(500).json({ status: false, message: "Image upload failed" });
      }
    }

    const review = await Reviews.create({
      product_id: pid,
      rating: ratingNum,
      comment: review_text || "",
      user: displayName,
      review_title: review_title || "",
      review_image: imageUrl,
    });
    clearPublicProductCache();

    const shaped = {
      id: review._id,
      review_rate: review.rating,
      review_text: review.comment,
      review_title: review.review_title,
      review_image: review.review_image,
      user_name: review.user,
      helpfulCount: review.helpfulCount || 0,
      helpfulByCurrentUser: false,
      createdAt: review.createdAt,
    };

    return res.status(201).json({ status: true, review: shaped, message: "Review added" });
  } catch (error) {
    console.error("addProductReview error:", error);
    return res.status(500).json({ status: false, message: "Failed to add review" });
  }
};
export const getProductReviews = async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const reviews = await Reviews.find({ product_id: pid }).sort({
      createdAt: -1,
    });
    const mapped = reviews.map((r) => ({
      id: r._id,
      review_rate: r.rating,
      review_text: r.comment,
      review_title: r.review_title,
      review_image: r.review_image,
      user_name: r.user || "Anonymous",
      helpfulCount: r.helpfulCount || 0,
      createdAt: r.createdAt,
    }));
    return res.status(200).json({ status: true, reviews: mapped });
  } catch (error) {
    console.error("getProductReviews error:", error);
    return res.status(500).json({ status: false, message: "Server error" });
  }
};

const asImages = (review) => {
  const value = review.review_image || review.image || review.images || review.review_images || "";
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
};

export const listPublicReviews = async (req, res) => {
  try {
    const minRating = Math.max(1, Math.min(5, Number(req.query.minRating) || 3));
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 40));
    const rows = await Reviews.find({
      status: { $nin: ["REJECTED", "rejected"] },
      rating: { $gte: minRating },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const productIds = [...new Set(rows.map((review) => Number(review.product_id)).filter(Boolean))];
    const products = productIds.length
      ? await Products.find({ product_id: { $in: productIds } }).select("product_id name title").lean()
      : [];
    const productMap = new Map(products.map((product) => [Number(product.product_id), product]));

    const reviews = rows.map((review) => {
      const product = productMap.get(Number(review.product_id));
      return {
        id: review._id,
        user: review.user || review.user_name || review.userName || review.name || review.customerName || "Customer",
        rating: Number(review.review_rate || review.rating || 0),
        text: review.review_text || review.text || review.review || review.message || review.comment || "",
        images: asImages(review),
        productId: review.product_id,
        productName: product?.name || product?.title || "",
        helpfulCount: review.helpfulCount || 0,
        createdAt: review.createdAt,
      };
    });

    return res.status(200).json({ status: true, reviews });
  } catch (error) {
    console.error("listPublicReviews error:", error);
    return res.status(200).json({ status: true, reviews: [] });
  }
};

const normalizeHelpfulVoter = (value) =>
  String(value || "")
    .trim()
    .slice(0, 160)
    .replace(/[^\w@.:-]/g, "");

export const toggleReviewHelpful = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const voterKey = normalizeHelpfulVoter(
      req.body?.voterKey ||
        req.body?.email ||
        req.headers["x-user-token"] ||
        req.ip
    );

    if (!reviewId) {
      return res.status(400).json({ status: false, message: "Review id is required" });
    }
    if (!voterKey || voterKey.length < 8) {
      return res.status(400).json({ status: false, message: "Helpful voter is required" });
    }

    const review = await Reviews.findById(reviewId);
    if (!review) return res.status(404).json({ status: false, message: "Review not found" });

    const voters = Array.isArray(review.helpfulVoters) ? review.helpfulVoters : [];
    const existingIndex = voters.indexOf(voterKey);
    const helpful = existingIndex < 0;

    if (helpful) {
      voters.push(voterKey);
    } else {
      voters.splice(existingIndex, 1);
    }

    review.helpfulVoters = voters;
    review.helpfulCount = voters.length;
    await review.save();
    clearPublicProductCache();

    return res.json({
      status: true,
      helpful,
      helpfulCount: review.helpfulCount,
      reviewId: review._id,
    });
  } catch (error) {
    console.error("toggleReviewHelpful error:", error);
    return res.status(500).json({ status: false, message: "Failed to update helpful vote" });
  }
};

// --- Cart API ---
