import Orders from "../../model/orders.model.js";

const buildFallbackDeliveryEstimate = (pin, days = 4) => {
  const eta = new Date();
  eta.setDate(eta.getDate() + days);
  const dd = eta.getDate();
  const mm = eta.getMonth() + 1;
  const yyyy = eta.getFullYear();
  return {
    status: true,
    pin,
    courier: {
      id: null,
      name: "Standard Delivery",
      rate: 0,
      etd: days,
    },
    etd_days: days,
    eta: `${dd}-${mm}-${yyyy}`,
    fallback: true,
    manual: true,
  };
};

export const cancelOrder = async (req, res) => {
  try {
    const { order_id, id } = req.body || {};
    const idStr = order_id || id;
    if (!idStr) {
      return res.status(400).json({ status: false, message: "order_id required" });
    }

    // Match either numeric order_id or Mongo _id
    const query =
      !Number.isNaN(Number(idStr)) && Number.isFinite(Number(idStr))
        ? { order_id: Number(idStr) }
        : { _id: idStr };

    const order = await Orders.findOne(query);
    if (!order) {
      return res.status(404).json({ status: false, message: "Order not found" });
    }

    const finalStatuses = ["CANCELLED", "REJECTED", "DELIVERED", "RTO", "RETURN_REQUESTED", "RETURN_ACCEPTED", "OUT_FOR_PICKUP", "PICKED_UP", "REFUNDED"];
    if (finalStatuses.includes(String(order.status || "").trim().toUpperCase())) {
      return res
        .status(400)
        .json({ status: false, message: `Order already ${order.status}` });
    }

    order.status = "cancelled";
    order.payment_status = "cancelled";
    order.timeline.push({
      status: "CANCELLED",
      note: req.body?.reason || "Order cancelled by customer",
      createdAt: new Date(),
    });
    await order.save();

    return res.status(200).json({
      status: true,
      message: "Order cancelled",
      order,
    });
  } catch (error) {
    console.error("cancelOrder error:", error);
    return res
      .status(500)
      .json({ status: false, message: "Failed to cancel order" });
  }
};
export const lookupPincode = async (req, res) => {
  try {
    const pin = String(req.params.pin || "").trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ status: false, message: "Valid 6-digit pincode required" });
    }

    const resp = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
    if (!resp.ok) {
      return res.status(502).json({ status: false, message: "Pincode service unavailable" });
    }
    const data = await resp.json();
    const entry = Array.isArray(data) ? data[0] : null;
    const offices = entry?.PostOffice || [];
    if (!offices.length) {
      return res.status(404).json({ status: false, message: "Pincode not found" });
    }
    const pick = offices[0];
    return res.status(200).json({
      status: true,
      pin,
      district: pick?.District || "",
      state: pick?.State || "",
      country: pick?.Country || "India",
    });
  } catch (error) {
    console.error("lookupPincode error:", error);
    return res.status(500).json({ status: false, message: "Pincode lookup failed" });
  }
};
export const estimateDelivery = async (req, res) => {
  try {
    const pin = String(req.query.pin || req.body?.pin || "").trim();
    if (!/^\d{6}$/.test(pin)) {
      return res.status(400).json({ status: false, message: "Valid 6-digit pincode required" });
    }
    return res.status(200).json(buildFallbackDeliveryEstimate(pin));
  } catch (error) {
    console.error("estimateDelivery error:", error);
    const pin = String(req.query.pin || req.body?.pin || "").trim();
    if (/^\d{6}$/.test(pin)) {
      return res.status(200).json(buildFallbackDeliveryEstimate(pin));
    }
    return res.status(500).json({ status: false, message: "Failed to estimate delivery" });
  }
};
