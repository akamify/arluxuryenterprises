import crypto from 'node:crypto';
import { readBytes } from './http/adapter.mjs';
import { connectDatabase } from './db.mjs';
import { finalizeCapturedPayment } from './controller/user/orders.controller.js';
import { withRequestTasks } from './tasks.mjs';

// Verify the unmodified body; signed server callbacks do not use browser CSRF checks.
export async function paymentWebhook(request) {
  return withRequestTasks(async () => {
    try {
      const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!secret) return Response.json({ status: false }, { status: 503 });
      const body = await readBytes(request, 256 * 1024);
      const signature = request.headers.get('x-razorpay-signature') || '';
      const expected = crypto.createHmac('sha256', secret).update(body).digest();
      if (!/^[a-f0-9]{64}$/i.test(signature) || !crypto.timingSafeEqual(expected, Buffer.from(signature, 'hex'))) {
        return Response.json({ status: false }, { status: 400 });
      }
      const event = JSON.parse(body.toString('utf8'));
      if (!['payment.captured', 'order.paid'].includes(event.event)) return Response.json({ status: true });
      const payment = event.payload?.payment?.entity;
      if (!payment?.order_id || !payment?.id) return Response.json({ status: false }, { status: 400 });
      await connectDatabase();
      try { await finalizeCapturedPayment(payment.order_id, payment.id); }
      catch (error) { if (error.statusCode !== 404) throw error; }
      return Response.json({ status: true }, { headers: { 'cache-control': 'no-store' } });
    } catch (error) {
      console.error('[AR CLEAN payment webhook]', error.name);
      return Response.json({ status: false }, { status: error.statusCode === 413 ? 413 : error instanceof SyntaxError ? 400 : 503 });
    }
  });
}
