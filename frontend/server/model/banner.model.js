import mongoose from "mongoose";

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true, default: "" },
    badgeText: { type: String, trim: true, default: "" },
    productId: { type: Number, required: true, index: true },
    imageUrl: { type: String, required: true, trim: true },
    imagePublicId: { type: String, trim: true },
    mobileImageUrl: { type: String, trim: true, default: "" },
    mobileImagePublicId: { type: String, trim: true, default: "" },
    targetUrl: { type: String, required: true, trim: true },
    width: { type: Number, default: 1600 },
    height: { type: Number, default: 560 },
    mobileWidth: { type: Number, default: 800 },
    mobileHeight: { type: Number, default: 450 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

bannerSchema.index({ order: 1, createdAt: -1 });
bannerSchema.index({ productId: 1, isActive: 1 });

const Banner = (mongoose.models.Banner || mongoose.model('Banner', bannerSchema));

export default Banner;
export { Banner };
