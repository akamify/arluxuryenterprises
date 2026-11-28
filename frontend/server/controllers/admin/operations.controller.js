import Orders from "../../model/orders.model.js";
import { writeAdminAudit } from "../../utils/adminAudit.js";
import { httpError } from "../../http/security.mjs";
import {
  dateRangeFilter,
  escapeRegex,
  paginationPayload,
  parsePagination,
} from "../../utils/adminQuery.js";

const paginatedOrders = async (req, extraFilter = {}) => {
  const { page, limit, skip } = parsePagination(req.query);
  const q = String(req.query.q || "").trim();
  const filter = { ...dateRangeFilter(req.query), ...extraFilter };
  if (q) {
    const regex = new RegExp(escapeRegex(q), "i");
    filter.$or = [
      { user_email: regex },
      { FullName: regex },
      { phone1: regex },
      ...(Number.isFinite(Number(q)) ? [{ order_id: Number(q) }] : []),
    ];
  }
  const [data, total] = await Promise.all([
    Orders.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Orders.countDocuments(filter),
  ]);
  return { data, pagination: paginationPayload({ page, limit, total }) };
};

export const listShipping = async (req, res) => {
  const result = await paginatedOrders(req, {
    status: { $regex: /confirmed|shipped|out_for_delivery|delivered/i },
  });
  return res.json(result);
};

export const listPayments = async (req, res) => {
  const filter = {};
  if (req.query.paymentStatus) {
    filter.payment_status = new RegExp(`^${escapeRegex(req.query.paymentStatus)}$`, "i");
  }
  const result = await paginatedOrders(req, filter);
  return res.json(result);
};

// Records money already collected manually. This never initiates a gateway charge.
export const recordCodPayment = async (req, res) => {
  const order = await Orders.findOne({ order_id: Number(req.params.id) });
  if (!order) throw httpError(404, "Order not found.");
  if (String(order.payment_method).toUpperCase() !== "COD") throw httpError(409, "Only cash on delivery payments can be recorded manually.");
  if (String(order.status).toUpperCase() !== "DELIVERED") throw httpError(409, "Record collection only after the order is delivered.");
  if (!Number.isInteger(req.body.amount) || req.body.amount !== order.amount) throw httpError(400, "Collected amount must match the order total.");
  const reference = String(req.body.reference || "").trim();
  if (reference.length < 3 || reference.length > 300) throw httpError(400, "Enter a collection reference or note (3–300 characters).");
  if (order.payment_status === "paid") return res.json({ status: true, data: order, message: "Payment was already recorded." });
  const updated = await Orders.findOneAndUpdate({ _id: order._id, payment_status: { $ne: "paid" }, status: /^delivered$/i }, {
    $set: { payment_status: "paid", payment_collected_at: new Date(), payment_collection_reference: reference },
    $push: { timeline: { status: "PAYMENT_RECEIVED", note: reference, adminId: req.admin._id, createdAt: new Date() } },
  }, { returnDocument: "after" });
  if (!updated) throw httpError(409, "Order changed. Refresh and try again.");
  await writeAdminAudit(req, { action: "COD_PAYMENT_COLLECTED", entityType: "ORDER", entityId: order.order_id, metadata: { amount: order.amount, reference } });
  return res.json({ status: true, data: updated, message: "Cash collection recorded." });
};
