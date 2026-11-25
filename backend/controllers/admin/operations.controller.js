import Orders from "../../model/orders.model.js";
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
