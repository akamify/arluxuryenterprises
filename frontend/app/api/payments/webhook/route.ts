import { paymentWebhook } from '../../../../server/webhook.mjs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export const POST = paymentWebhook;
