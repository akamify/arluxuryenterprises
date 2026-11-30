import { registerTask } from '../tasks.mjs';
import { loadEnv } from "./env.js";
import Products from "../model/product.model.js";

loadEnv();

const brevoKey = process.env.BREVO_API_KEY || process.env.SIB_API_KEY || "";
const brevoSender = process.env.BREVO_SENDER || "";

const parseSender = (value) => {
  const match = value.match(/^(.*)<(.+)>$/);
  if (match) {
    return {
      name: match[1].trim().replace(/^"|"$/g, ""),
      email: match[2].trim(),
    };
  }
  return { name: "", email: value.trim() };
};

const requireBrevoConfig = () => {
  const sender = parseSender(brevoSender);
  if (!brevoKey) throw new Error("BREVO_API_KEY is required for OTP email");
  if (!sender.email) throw new Error("BREVO_SENDER is required for OTP email");
  return sender;
};

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");

const sendBrevoEmail = async ({ to, subject, text, html }) => {
  const sender = requireBrevoConfig();
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      "api-key": brevoKey,
    },
    body: JSON.stringify({
      sender,
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Brevo send failed: ${response.status} ${body}`);
  }
};

export const fireAndForgetEmail = (promise, label = 'email') => { registerTask(promise, label); };

const siteName = () => "AR CLEAN";
const supportEmail = () => process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";
const siteUrl = () => (process.env.FRONTEND_URL || process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");

const formatMoney = (paise) =>
  `INR ${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusLabel = (value) =>
  String(value || "pending")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const orderHref = (order) => {
  const root = siteUrl();
  const id = order?.order_id || order?._id || "";
  return root && id ? `${root}/orders/${encodeURIComponent(String(id))}` : "";
};

const productNameFromItem = (item, productMap = new Map()) => {
  const product = item?.product || {};
  const mapped = productMap.get(Number(item?.product_id));
  return (
    item?.product_name ||
    item?.productName ||
    product.name ||
    product.title ||
    mapped?.name ||
    mapped?.title ||
    "Product"
  );
};

const resolveOrderEmailData = async (order) => {
  const plainOrder = typeof order?.toObject === "function" ? order.toObject() : order;
  const items = Array.isArray(plainOrder?.items) ? plainOrder.items : [];
  const missingProductNames = items.some((item) => !item?.product_name && !item?.productName && !item?.product?.name && !item?.product?.title);
  const productIds = [
    ...new Set(items.map((item) => Number(item?.product_id)).filter(Boolean)),
  ];
  const products =
    missingProductNames && productIds.length
      ? await Products.find({ product_id: { $in: productIds } }).select("product_id name title").lean()
      : [];
  const productMap = new Map(products.map((product) => [Number(product.product_id), product]));
  const normalizedItems = items.map((item) => ({
    name: productNameFromItem(item, productMap),
    quantity: Number(item?.quantity) || 1,
    price: Number(item?.price) || 0,
    color: item?.color || "",
    size: item?.size || "",
  }));
  return { ...plainOrder, items: normalizedItems };
};

const orderItemsPreview = (order) =>
  (order?.items || [])
    .slice(0, 4)
    .map((item) => `${item.name || "Product"} x ${item.quantity || 1}`)
    .join(", ");

const productRows = (items = []) =>
  items.length
    ? items
        .map((item) => {
          const meta = [item.color, item.size].filter(Boolean).join(" / ");
          return `
            <tr>
              <td style="padding:12px 0;border-top:1px solid #edf1ec;color:#24322b;font-size:14px;font-weight:700;">
                ${escapeHtml(item.name || "Product")}
                ${meta ? `<div style="margin-top:4px;color:#87928a;font-size:12px;font-weight:400;">${escapeHtml(meta)}</div>` : ""}
              </td>
              <td align="center" style="padding:12px 8px;border-top:1px solid #edf1ec;color:#657269;font-size:13px;">${escapeHtml(item.quantity || 1)}</td>
              <td align="right" style="padding:12px 0;border-top:1px solid #edf1ec;color:#24322b;font-size:13px;font-weight:700;">${escapeHtml(formatMoney(Number(item.price || 0) * 100))}</td>
            </tr>
          `;
        })
        .join("")
    : `
      <tr>
        <td style="padding:12px 0;border-top:1px solid #edf1ec;color:#657269;font-size:13px;">Product details unavailable</td>
      </tr>
    `;

const productsTable = (items = []) => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 0;border-bottom:1px solid #edf1ec;">
    <tr>
      <td style="padding:0 0 10px;color:#657269;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;">Product</td>
      <td align="center" style="padding:0 8px 10px;color:#657269;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;">Qty</td>
      <td align="right" style="padding:0 0 10px;color:#657269;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;">Price</td>
    </tr>
    ${productRows(items)}
  </table>
`;

const trackingRows = (order) => {
  const rows = [];
  if (order?.courier_name) rows.push(detailRow("Courier Partner", order.courier_name));
  if (order?.tracking_number) rows.push(detailRow("Tracking Number", order.tracking_number));
  if (order?.tracking_url) {
    rows.push(`
      <tr>
        <td style="padding:10px 0;color:#657269;font-size:13px;">Tracking Link</td>
        <td align="right" style="padding:10px 0;font-size:13px;font-weight:700;">
          <a href="${escapeHtml(order.tracking_url)}" style="color:#173f32;text-decoration:underline;">Open tracking</a>
        </td>
      </tr>
    `);
  }
  return rows.join("");
};

const baseEmail = ({ preheader, title, eyebrow, bodyHtml, ctaLabel, ctaHref }) => {
  const safeSiteName = escapeHtml(siteName());
  const safePreheader = escapeHtml(preheader);
  const safeTitle = escapeHtml(title);
  const cta = ctaHref
    ? `
      <tr>
        <td style="padding:4px 32px 32px;">
          <a href="${escapeHtml(ctaHref)}" style="display:inline-block;background:#173f32;color:#ffffff;text-decoration:none;border-radius:999px;padding:14px 22px;font-size:14px;font-weight:700;">
            ${escapeHtml(ctaLabel || "View details")}
          </a>
        </td>
      </tr>
    `
    : "";

  return `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${safeTitle}</title>
      </head>
      <body style="margin:0;background:#f2f5f0;color:#24322b;font-family:Arial,Helvetica,sans-serif;">
        <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f5f0;">
          <tr>
            <td align="center" style="padding:28px 12px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:620px;background:#ffffff;border:1px solid #dce6dc;border-radius:18px;overflow:hidden;">
                <tr>
                  <td style="background:#173f32;padding:28px 32px;">
                    <div style="color:#d9b86c;font-size:12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">${escapeHtml(eyebrow || safeSiteName)}</div>
                    <div style="color:#ffffff;font-size:28px;line-height:1.2;font-weight:800;margin-top:10px;">${safeTitle}</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 32px 18px;">
                    ${bodyHtml}
                  </td>
                </tr>
                ${cta}
                <tr>
                  <td style="border-top:1px solid #edf1ec;padding:18px 32px;background:#fbfcfa;">
                    <p style="margin:0;color:#87928a;font-size:12px;line-height:1.6;">Need help? Contact ${escapeHtml(supportEmail())}. This is an automated message from ${safeSiteName}.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
};

const detailRow = (label, value) => `
  <tr>
    <td style="padding:10px 0;color:#657269;font-size:13px;">${escapeHtml(label)}</td>
    <td align="right" style="padding:10px 0;color:#24322b;font-size:13px;font-weight:700;">${escapeHtml(value || "-")}</td>
  </tr>
`;

export const sendUserWelcomeEmail = async ({ email, name }) => {
  const brand = siteName();
  const title = "Welcome to AR CLEAN";
  const firstName = String(name || "").trim().split(" ")[0] || "there";
  const html = baseEmail({
    title,
    eyebrow: brand,
    preheader: `Your ${brand} account is ready.`,
    ctaLabel: "Shop wellness products",
    ctaHref: siteUrl(),
    bodyHtml: `
      <p style="margin:0 0 14px;color:#24322b;font-size:16px;line-height:1.7;">Hi ${escapeHtml(firstName)},</p>
      <p style="margin:0;color:#657269;font-size:15px;line-height:1.7;">Your account has been created successfully. You can now track orders, manage addresses, and check your wellness purchases in one place.</p>
    `,
  });
  const text = `Welcome to ${brand}\n\nYour account has been created successfully.`;
  await sendBrevoEmail({ to: email, subject: title, text, html });
};

export const sendUserLoginEmail = async ({ email, name }) => {
  const brand = siteName();
  const title = "New login to your account";
  const html = baseEmail({
    title,
    eyebrow: brand,
    preheader: `A new login was completed for your ${brand} account.`,
    ctaLabel: "Open my account",
    ctaHref: siteUrl() ? `${siteUrl()}/profile` : "",
    bodyHtml: `
      <p style="margin:0 0 14px;color:#24322b;font-size:16px;line-height:1.7;">Hi ${escapeHtml(name || "there")},</p>
      <p style="margin:0;color:#657269;font-size:15px;line-height:1.7;">Your account was just signed in. If this was you, no action is needed.</p>
      <p style="margin:18px 0 0;color:#657269;font-size:14px;line-height:1.7;">If you did not sign in, please contact support immediately.</p>
    `,
  });
  const text = `${brand} login alert\n\nYour account was just signed in.`;
  await sendBrevoEmail({ to: email, subject: title, text, html });
};

export const sendOrderConfirmationEmail = async (order) => {
  if (!order?.user_email) return;
  const emailOrder = await resolveOrderEmailData(order);
  const id = emailOrder.order_id ? `#${String(emailOrder.order_id).padStart(6, "0")}` : "your order";
  const title = `Order ${id} confirmed`;
  const html = baseEmail({
    title,
    eyebrow: "Order confirmed",
    preheader: `Your ${siteName()} order ${id} has been confirmed.`,
    ctaLabel: "View order",
    ctaHref: orderHref(emailOrder),
    bodyHtml: `
      <p style="margin:0 0 18px;color:#24322b;font-size:16px;line-height:1.7;">Hi ${escapeHtml(emailOrder.FullName || "there")}, your order has been confirmed.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #edf1ec;border-bottom:1px solid #edf1ec;">
        ${detailRow("Order ID", id)}
        ${detailRow("Payment Method", emailOrder.payment_method || "Razorpay")}
        ${detailRow("Payment Status", statusLabel(emailOrder.payment_status))}
        ${detailRow("Total", formatMoney(emailOrder.amount))}
        ${detailRow("Items", orderItemsPreview(emailOrder))}
      </table>
      ${productsTable(emailOrder.items)}
      <p style="margin:18px 0 0;color:#657269;font-size:14px;line-height:1.7;">We will notify you when the order status changes.</p>
    `,
  });
  const text = `Order ${id} confirmed\n\nPayment: ${emailOrder.payment_method || "Razorpay"}\nTotal: ${formatMoney(emailOrder.amount)}\nItems: ${orderItemsPreview(emailOrder) || "Product"}`;
  await sendBrevoEmail({ to: emailOrder.user_email, subject: title, text, html });
};

export const sendOrderStatusEmail = async (order) => {
  if (!order?.user_email) return;
  const emailOrder = await resolveOrderEmailData(order);
  const id = emailOrder.order_id ? `#${String(emailOrder.order_id).padStart(6, "0")}` : "your order";
  const label = statusLabel(emailOrder.status);
  const trackingText = emailOrder.tracking_number ? ` Tracking number: ${emailOrder.tracking_number}.` : "";
  const title = `Order ${id}: ${label}`;
  const html = baseEmail({
    title,
    eyebrow: "Order update",
    preheader: `Your ${siteName()} order status is now ${label}.`,
    ctaLabel: "Track order",
    ctaHref: orderHref(emailOrder),
    bodyHtml: `
      <p style="margin:0 0 18px;color:#24322b;font-size:16px;line-height:1.7;">Hi ${escapeHtml(emailOrder.FullName || "there")}, your order status has been updated.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #edf1ec;border-bottom:1px solid #edf1ec;">
        ${detailRow("Order ID", id)}
        ${detailRow("Current Status", label)}
        ${detailRow("Payment Method", emailOrder.payment_method || "Razorpay")}
        ${detailRow("Payment Status", statusLabel(emailOrder.payment_status))}
        ${detailRow("Total", formatMoney(emailOrder.amount))}
        ${trackingRows(emailOrder)}
      </table>
      ${productsTable(emailOrder.items)}
    `,
  });
  const text = `Order ${id} update\n\nCurrent status: ${label}.${trackingText}\nItems: ${orderItemsPreview(emailOrder) || "Product"}`;
  await sendBrevoEmail({ to: emailOrder.user_email, subject: title, text, html });
};

export const sendOtpEmail = async (email, otp) => {
  const siteName = "AR CLEAN";
  const safeSiteName = escapeHtml(siteName);
  const safeOtp = escapeHtml(otp);
  const subject = `${siteName} sign-in code`;
  const text = `${siteName} sign-in code\n\nYour one-time password is: ${otp}\n\nThis code expires in 10 minutes. If you did not request it, you can safely ignore this email.`;
  const html = `
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${safeSiteName} sign-in code</title>
      </head>
      <body style="margin:0;background:#f2f5f0;color:#24322b;font-family:Arial,Helvetica,sans-serif;">
        <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
          Your ${safeSiteName} sign-in code expires in 10 minutes.
        </div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f2f5f0;">
          <tr>
            <td align="center" style="padding:32px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#ffffff;border:1px solid #dce6dc;border-radius:16px;overflow:hidden;">
                <tr>
                  <td style="background:#173f32;padding:28px 32px;">
                    <div style="color:#d9b86c;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">${safeSiteName}</div>
                    <div style="color:#ffffff;font-size:28px;line-height:1.2;font-weight:700;margin-top:12px;">Welcome back</div>
                  </td>
                </tr>
                <tr>
                  <td style="padding:32px;">
                    <p style="margin:0;color:#24322b;font-size:16px;line-height:1.6;">Use the secure sign-in code below to continue.</p>
                    <div style="margin:28px 0;text-align:center;background:#f7f4e9;border:1px solid #eadfbf;border-radius:12px;padding:22px 16px;">
                      <div style="color:#657269;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">Your one-time code</div>
                      <div style="color:#173f32;font-size:38px;line-height:1.2;font-weight:700;letter-spacing:10px;margin:12px 0 0 10px;">${safeOtp}</div>
                    </div>
                    <p style="margin:0;color:#657269;font-size:14px;line-height:1.6;">This code expires in <strong style="color:#24322b;">10 minutes</strong> and can be used only once.</p>
                    <p style="margin:20px 0 0;color:#657269;font-size:14px;line-height:1.6;">If you did not request this code, you can safely ignore this email. Never share your code with anyone.</p>
                  </td>
                </tr>
                <tr>
                  <td style="border-top:1px solid #edf1ec;padding:20px 32px;background:#fbfcfa;">
                    <p style="margin:0;color:#87928a;font-size:12px;line-height:1.6;">This is an automated message from ${safeSiteName}. Please do not reply to this email.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  await sendBrevoEmail({ to: email, subject, text, html });
};

export async function sendHiringEnquiryEmail(application,to){
 const fields=[['Reference',application.reference],['Name',application.name],['Email',application.email],['Phone',application.phone],['City',application.city],['Area of interest',application.interest],['Experience',application.experience],['Profile / resume link',application.profileUrl||'Not provided'],['About the applicant',application.message]];
 const text=fields.map(([label,value])=>label+': '+value).join('\n\n');
 const html='<div style="font-family:Arial,sans-serif;color:#0B234B;max-width:640px"><h2>New hiring application</h2>'+fields.map(([label,value])=>'<p><strong>'+escapeHtml(label)+'</strong><br>'+escapeHtml(value).replace(/\n/g,'<br>')+'</p>').join('')+'<p>Review this application in Administration &gt; Hiring applications.</p></div>';
 await sendBrevoEmail({to,subject:'Hiring application '+application.reference+' | AR CLEAN',text,html});
}
