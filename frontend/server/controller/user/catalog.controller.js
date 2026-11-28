import mongoose from 'mongoose';
import Products from '../../model/product.model.js';
import { httpError } from '../../http/security.mjs';
export async function showProducts(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
  const filter = { status: 'published' };
  const [products, total] = await Promise.all([
    Products.find(filter).sort({ product_id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Products.countDocuments(filter),
  ]);
  return res.json({ status: true, products, pagination: { page, limit, total } });
}
export async function getProductById(req, res) {
  const id = req.params.id;
  const identity = /^\d+$/.test(id) ? { product_id: Number(id) } : mongoose.isValidObjectId(id) ? { _id: id } : null;
  if (!identity) throw httpError(404, 'Product not found.');
  const product = await Products.findOne({ ...identity, status: 'published' }).lean();
  if (!product) throw httpError(404, 'Product not found.');
  return res.json({ status: 200, data: [product], promos: [] });
}
