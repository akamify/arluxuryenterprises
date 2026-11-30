import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Never load .env here. Every database and provider credential is disposable.
process.env.ADMIN_SESSION_SECRET = crypto.randomBytes(48).toString('hex');
process.env.OTP_SECRET = crypto.randomBytes(48).toString('hex');
process.env.RAZORPAY_KEY_ID = 'rzp_test_isolated';
process.env.RAZORPAY_KEY_SECRET = 'isolated-payment-secret';
process.env.RAZORPAY_WEBHOOK_SECRET = 'isolated-webhook-secret';
process.env.BREVO_API_KEY = 'isolated-mail-key';
process.env.ENQUIRY_EMAIL = 'careers@example.invalid';
process.env.BREVO_SENDER = 'AR CLEAN <test@example.invalid>';
process.env.MONGODB_DB = 'ar_clean_test';
process.env.NODE_ENV = 'test';
delete process.env.APP_ORIGIN;
let replica, dispatch, webhook, Product, Order, Address, Session, Admin, transitionOrder;
let adminCookie, contentCookie, otp, remoteAmount = 29900, remoteStatus = 'captured', remoteId = 0;
const realFetch = globalThis.fetch;
const requests = [];
const hiringEmails=[];let failHiringEmail=false;
globalThis.fetch = async (input, options = {}) => {
  const url = String(input);
  requests.push(url);
  if (url === 'https://api.brevo.com/v3/smtp/email') {
    const message = JSON.parse(options.body);
    if(message.subject.startsWith('Hiring application')){if(failHiringEmail)return Response.json({message:'Blocked test sender'},{status:401});hiringEmails.push(message);}
    if (/sign-in code/i.test(message.subject)) otp = message.textContent.match(/\b\d{4}\b/)?.[0];
    return Response.json({ messageId: 'test-only' });
  }
  if (url === 'https://api.razorpay.com/v1/orders' && options.method === 'POST') {
    const body = JSON.parse(options.body); remoteAmount = body.amount;
    return Response.json({ id: `order_test${++remoteId}`, amount: body.amount, currency: 'INR' });
  }
  if (url.startsWith('https://api.razorpay.com/v1/payments/')) {
    return Response.json({ id: 'pay_test', order_id: `order_test${remoteId}`, amount: remoteAmount, currency: 'INR', status: remoteStatus });
  }
  if (url.startsWith('https://api.razorpay.com/v1/orders/')) return Response.json({ status: 'paid', amount_paid: remoteAmount });
  throw new Error(`Unexpected outbound request blocked: ${url}`);
};

async function api(path, { method = 'POST', body = {}, token, cookie, headers = {} } = {}) {
  return dispatch(new Request('http://localhost:3000/api/' + path, {
    method,
    headers: { ...(method === 'GET' ? {} : { 'content-type': 'application/json' }), ...(token ? { 'x-user-token': token } : {}), ...(cookie ? { cookie } : {}), ...headers },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body) }),
  }));
}
const checkout = (key = crypto.randomUUID(), extra = {}) => ({ items: [{ product_id: 1, quantity: 1, price: 1 }], address_id: 1, payment_method: 'COD', idempotency_key: key, ...extra });

before(async () => {
  replica = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = replica.getUri();
  ({ dispatch } = await import('../server/dispatch.mjs'));
  ({ paymentWebhook: webhook } = await import('../server/webhook.mjs'));
  await (await import('../server/db.mjs')).connectDatabase();
  Product = mongoose.models.Products; Order = mongoose.models.Orders;
  Address = mongoose.models.Addresses; Session = mongoose.models.UserSession; Admin = mongoose.models.Admin;
  ({ transitionOrder } = await import('../server/services/admin/orderTransition.service.js'));
  for (const model of Object.values(mongoose.models)) { await model.createCollection(); await model.createIndexes(); }
  const { hashAdminPassword } = await import('../server/utils/adminPassword.js');
  const password = 'IsolatedTestOnly!123';
  await Admin.create([{ email: 'admin@example.invalid', name: 'Test Administrator', ...hashAdminPassword(password), role: 'SUPER_ADMIN' }, { email: 'content@example.invalid', ...hashAdminPassword(password), role: 'CONTENT' }]);
  await mongoose.models.Profile.create([{ email: 'alice@example.invalid' }, { email: 'bob@example.invalid' }]);
  await Session.create([{ email: 'alice@example.invalid', token: 'alice-session', expiresAt: new Date(Date.now() + 3600000) }, { email: 'bob@example.invalid', token: 'bob-session', expiresAt: new Date(Date.now() + 3600000) }]);
  await Address.create([{ address_id: 1, email: 'alice@example.invalid', FullName: 'Alice', address: 'Test address', pinCode: '110001' }, { address_id: 2, email: 'bob@example.invalid', FullName: 'Bob', address: 'Private address', pinCode: '110002' }]);
  await Product.create([{ product_id: 1, name: 'AR CLEAN Home Cleaning Combo Pack', sku: 'AR-CLEAN-COMBO', price: 299, selling_price: 299, status: 'published', quantity: 10 }, { product_id: 2, name: 'Private draft', status: 'draft', quantity: 0 }]);
  for (const [email, assign] of [['admin@example.invalid', value => { adminCookie = value; }], ['content@example.invalid', value => { contentCookie = value; }]]) {
    const response = await api('admin/auth/login', { body: { email, password } });
    assert.equal(response.status, 200, await response.clone().text());
    assert.match(response.headers.get('set-cookie'), /HttpOnly/);
    assign(response.headers.get('set-cookie').split(';')[0]);
  }
}, { timeout: 240000 });

after(async () => { globalThis.fetch = realFetch; await mongoose.disconnect(); if (replica) await replica.stop(); });

test('native routes enforce authentication, roles, origin, methods and input limits', async () => {
  assert.equal((await api('admin/auth/me', { method: 'GET', cookie: adminCookie })).status, 200);
  assert.equal((await api('admin/settings', { method: 'GET', cookie: contentCookie })).status, 403);
  assert.equal((await api('user/get-orders')).status, 401);
  assert.equal((await api('admin/auth/login', { headers: { origin: 'https://evil.invalid' } })).status, 403);
  assert.equal((await api('admin/auth/me')).status, 405);
  assert.equal((await api('missing')).status, 404);
  assert.equal((await api('user/get-orders', { body: { $where: 'anything' } })).status, 400);
  assert.equal((await api('user/get-orders', { body: { payload: 'x'.repeat(1024 * 1024) } })).status, 413);
  const catalog = await (await api('user/show-product', { method: 'GET' })).json();
  assert.equal(catalog.products.length, 1);
  assert.equal((await api('user/get-product-byid/2', { method: 'GET' })).status, 404);
});

test('customer identity cannot be spoofed to read or edit another customer', async () => {
  const result = await (await api('user/get-user-addresess', { token: 'alice-session', body: { email: 'bob@example.invalid' } })).json();
  assert.equal(result.addresses.length, 1); assert.equal(result.addresses[0].email, 'alice@example.invalid');
  assert.equal((await api('user/update-user-address', { method: 'PATCH', token: 'alice-session', body: { address_id: 2, FullName: 'Stolen' } })).status, 404);
  assert.equal((await Address.findOne({ address_id: 2 })).FullName, 'Bob');
  assert.equal((await api('user/create-order', { token: 'alice-session', body: checkout(undefined, { address_id: 2 }) })).status, 400);
});

test('commerce admin screens use working local read endpoints', async () => {
  const paths = ['dashboard','analytics/summary','products','products/limits','products/drafts','products/inventory','categories','categories/tree','orders','invoices','customers','reviews','coupons','settings','settings/product-options','settings/faqs','users','audit-logs','shipping','payments'];
  for (const path of paths) {
    const response = await api('admin/' + path, { method: 'GET', cookie: adminCookie });
    assert.equal(response.status, 200, path + ': ' + await response.clone().text());
  }
  assert.equal((await api('admin/products/1', { method: 'GET', cookie: adminCookie })).status, 200);
});

test('FAQ changes persist and public settings never contain private integration fields', async () => {
  const created = await api('admin/settings/faqs', { cookie: contentCookie, body: { question: 'What comes in the combo pack?', answer: 'The combo contains four cleaning products. Follow each bottle label before use.', order: 0, isActive: true } });
  assert.equal(created.status, 201, await created.clone().text());
  const list = await (await api('admin/settings/faqs', { method: 'GET', cookie: contentCookie })).json();
  assert.ok(JSON.stringify(list).includes('What comes in the combo pack?'));
  const settings = await (await api('site-settings', { method: 'GET' })).text();
  assert.ok(!/accessToken|metaAppSecret|appScriptUrl|passwordHash|isolated-mail-key/.test(settings));
});

test('admin can save the single-image combo at the real undiscounted price through multipart', async () => {
  await Product.updateOne({ product_id: 1 }, { product_image: ['/images/ar-clean-pack-800.webp'] });
  const form = new FormData();
  for (const [key, value] of Object.entries({ name: 'AR CLEAN Home Cleaning Combo Pack', price: '299', selling_price: '299', quantity: '10', sku: 'AR-CLEAN-COMBO', status: 'published', key_highlights: '[]' })) form.set(key, value);
  const result = await dispatch(new Request('http://localhost:3000/api/admin/products/1', { method: 'PATCH', headers: { cookie: adminCookie }, body: form }));
  assert.equal(result.status, 200, await result.clone().text());
  const product = await Product.findOne({ product_id: 1 });
  assert.equal(product.selling_price, 299); assert.equal(product.product_image.length, 1);
  assert.equal((await api('admin/products/1/inventory', { method: 'PATCH', cookie: adminCookie, body: { quantity: -1 } })).status, 400);
  const badUpload = new FormData(); badUpload.set('logo', new Blob(['invalid'], { type: 'text/html' }), 'bad.html');
  const upload = await dispatch(new Request('http://localhost:3000/api/admin/settings/logo', { method: 'POST', headers: { cookie: adminCookie }, body: badUpload }));
  assert.equal(upload.status, 415);
});

test('Razorpay order creation uses an updated catalog price instead of a stale client amount', async () => {
  const original = await Product.findOne({ product_id: 1 }).lean();
  try {
    await Product.updateOne({ product_id: 1 }, { $set: { selling_price: 349.5, quantity: 10 } });
    const response = await api('user/create-order', { token: 'alice-session', body: checkout(undefined, { payment_method: 'RAZORPAY' }) });
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.amount, 34950);
    assert.equal(data.order.amount, 34950);
  } finally {
    await Product.updateOne({ product_id: 1 }, { $set: { selling_price: original.selling_price, quantity: original.quantity } });
  }
});

test('COD uses saved price, decrements stock once, and isolates order/invoice access', async () => {
  const key = crypto.randomUUID();
  const response = await api('user/create-order', { token: 'alice-session', body: checkout(key, { email: 'bob@example.invalid' }) });
  assert.equal(response.status, 200, await response.clone().text());
  const data = await response.json(); assert.equal(data.amount, 29900);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, 9);
  const again = await (await api('user/create-order', { token: 'alice-session', body: checkout(key) })).json();
  assert.equal(again.order_id, data.order_id);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, 9);
  const bob = await (await api('user/get-orders', { token: 'bob-session', body: { email: 'alice@example.invalid' } })).json();
  assert.equal(bob.orders.length, 0);
  assert.equal((await api(`user/orders/${data.order_id}/invoice/download`, { method: 'GET', token: 'bob-session' })).status, 404);
  assert.equal((await api('user/cancel-order', { token: 'bob-session', body: { order_id: data.order_id } })).status, 404);
  assert.equal((await api('user/cancel-order', { token: 'alice-session', body: { order_id: data.order_id } })).status, 200);
  await transitionOrder({ orderId: data.order_id, nextStatus: 'CANCELLED' });
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, 10);
});

test('concurrent customers cannot oversell the last pack', async () => {
  await Product.updateOne({ product_id: 1 }, { quantity: 1 });
  const results = await Promise.all([api('user/create-order', { token: 'alice-session', body: checkout() }), api('user/create-order', { token: 'bob-session', body: checkout(undefined, { address_id: 2 }) })]);
  assert.deepEqual(results.map(row => row.status).sort(), [200, 409]);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, 0);
  await Product.updateOne({ product_id: 1 }, { quantity: 10 });
});

test('captured payment verification and signed webhook are idempotent after shipping', async () => {
  const response = await api('user/create-order', { token: 'alice-session', body: checkout(undefined, { payment_method: 'RAZORPAY' }) });
  assert.equal(response.status, 200, await response.clone().text());
  const data = await response.json();
  const payment = { razorpay_order_id: data.order.id, razorpay_payment_id: 'pay_test', razorpay_signature: '0'.repeat(64) };
  assert.equal((await api('user/payment-success', { token: 'alice-session', body: payment })).status, 400);
  payment.razorpay_signature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(data.order.id + '|pay_test').digest('hex');
  remoteStatus = 'authorized';
  assert.equal((await api('user/payment-success', { token: 'alice-session', body: payment })).status, 409);
  remoteStatus = 'captured';
  const paid = await api('user/payment-success', { token: 'alice-session', body: payment });
  assert.equal(paid.status, 200, await paid.clone().text()); const order = await paid.json();
  await transitionOrder({ orderId: order.order_id, nextStatus: 'SHIPPED' });
  assert.equal((await api('user/payment-success', { token: 'alice-session', body: payment })).status, 200);
  const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_test', order_id: data.order.id } } } });
  const signed = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(body).digest('hex');
  const call = signature => webhook(new Request('http://localhost:3000/api/payments/webhook', { method: 'POST', headers: { 'x-razorpay-signature': signature }, body }));
  assert.equal((await call('invalid')).status, 400);
  assert.equal((await call(signed)).status, 200);
  assert.equal((await Order.findOne({ order_id: order.order_id })).status, 'SHIPPED');
  assert.equal(await Order.countDocuments({ razorpay_order_id: data.order.id }), 1);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, 9);
});

test('OTP is emailed through a stub, consumed once, and rate limited', async () => {
  const email = 'otp@example.invalid';
  assert.equal((await api('auth/user/send-otp', { body: { email } })).status, 200);
  assert.match(otp, /^\d{4}$/);
  const responses = await Promise.all([api('auth/user/verify-otp', { body: { email, otp } }), api('auth/user/verify-otp', { body: { email, otp } })]);
  assert.deepEqual(responses.map(value => value.status).sort(), [200, 400]);
  assert.equal(await Session.countDocuments({ email }), 1);
  for (let i = 0; i < 4; i++) assert.equal((await api('auth/user/send-otp', { body: { email } })).status, 200);
  assert.equal((await api('auth/user/send-otp', { body: { email } })).status, 429);
});

test('delivered order generates a customer PDF and an admin ZIP locally', async () => {
  const order = await Order.findOne({ razorpay_order_id: `order_test${remoteId}` });
  await mongoose.models.StoreSetting.updateOne({ key: 'default' }, { storeName: 'AR CLEAN', address: 'Test company address', supportEmail: 'support@example.invalid' }, { upsert: true });
  await transitionOrder({ orderId: order.order_id, nextStatus: 'OUT_FOR_DELIVERY' });
  const delivered = await api(`admin/orders/${order.order_id}/transition`, { cookie: adminCookie, body: { status: 'DELIVERED' } });
  assert.equal(delivered.status, 200, await delivered.clone().text());
  const invoice = await mongoose.models.Invoice.findOne({ orderId: order._id });
  assert.ok(invoice); assert.equal(invoice.totals.grandTotal, 299);
  const { buildInvoiceSnapshot } = await import('../server/services/invoice.service.js');
  const historical = await buildInvoiceSnapshot({ ...order.toObject(), items: [{ product_name: 'Original combo name', quantity: 1, price: 299 }] });
  assert.equal(historical.items[0].productName, 'Original combo name');
  const pdf = await api(`user/orders/${order.order_id}/invoice/download`, { method: 'GET', token: 'alice-session' });
  assert.equal(pdf.status, 200, await pdf.clone().text());
  assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0, 4).toString(), '%PDF');
  const zip = await api('admin/invoices/bulk-download', { cookie: adminCookie, body: { ids: [String(invoice._id)] } });
  assert.equal(zip.status, 200, await zip.clone().text());
  assert.equal(Buffer.from(await zip.arrayBuffer()).subarray(0, 2).toString(), 'PK');
});

test('inventory rejects stale stock and preserves a zero low-stock threshold', async () => {
  const item = await Product.findOne({ product_id: 1 });
  const stale = await api('admin/products/1/inventory', { method: 'PATCH', cookie: adminCookie, body: { quantity: 99, expectedQuantity: item.quantity + 1 } });
  assert.equal(stale.status, 409);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, item.quantity);
  const saved = await api('admin/products/1/inventory', { method: 'PATCH', cookie: adminCookie, body: { quantity: item.quantity, expectedQuantity: item.quantity, lowStockThreshold: 0 } });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).data.lowStockThreshold, 0);
  const edit = await api('admin/products/1', { method: 'PATCH', cookie: adminCookie, body: { quantity: 99, expectedQuantity: item.quantity + 1 } });
  assert.equal(edit.status, 409);
  assert.equal((await Product.findOne({ product_id: 1 })).quantity, item.quantity);
});

test('team management protects self access and password resets revoke old sessions', async () => {
  const current = await Admin.findOne({ email: 'admin@example.invalid' });
  assert.equal((await api('admin/users/' + current._id, { method: 'PATCH', cookie: adminCookie, body: { role: 'CONTENT' } })).status, 409);
  assert.equal((await api('admin/users/' + current._id, { method: 'PATCH', cookie: adminCookie, body: { status: 'DISABLED' } })).status, 409);
  const created = await api('admin/users', { cookie: adminCookie, body: { name: 'Team Member', email: 'team@example.invalid', password: 'TemporaryTest!123', role: 'MANAGER' } });
  assert.equal(created.status, 201, await created.clone().text());
  const member = (await created.json()).data;
  const signed = (await import('../server/utils/adminSession.js')).signAdminSession({ adminId: member.id, passwordVersion: 1 });
  const cookie = 'arluxury_admin=' + signed;
  assert.equal((await api('admin/auth/me', { method: 'GET', cookie })).status, 200);
  assert.equal((await api('admin/users/' + member.id + '/reset-password', { cookie: adminCookie, body: { password: 'AnotherTestOnly!123' } })).status, 200);
  assert.equal((await api('admin/auth/me', { method: 'GET', cookie })).status, 401);
  assert.equal((await api('admin/users', { cookie: contentCookie, body: { name: 'Unauthorized' } })).status, 403);
});

test('saved drafts can be recovered and reviews can be moderated and searched by product', async () => {
  const draft = await api('admin/products/drafts', { cookie: adminCookie, body: { name: 'Recoverable combo draft', description: 'A temporary draft used for isolated validation.', sku: 'AR-DRAFT', key_highlights: '[]' } });
  assert.ok(draft.ok, await draft.clone().text());
  const saved = await mongoose.models.DraftProducts.findOne({ name: 'Recoverable combo draft' });
  assert.ok(saved);
  const fetched = await api('admin/products/drafts/' + saved.draft_id, { method: 'GET', cookie: adminCookie });
  assert.equal(fetched.status, 200);
  assert.equal((await fetched.json()).data.name, saved.name);
  assert.equal((await api('admin/products/drafts/' + saved.draft_id, { method: 'DELETE', cookie: adminCookie })).status, 200);
  const review = await mongoose.models.Reviews.create({ product_id: 1, rating: 4, user: 'Test Customer', comment: 'This is an isolated review.' });
  assert.equal((await api('admin/reviews/' + review._id + '/status', { method: 'PATCH', cookie: contentCookie, body: { status: 'APPROVED' } })).status, 200);
  const list = await (await api('admin/reviews?q=AR%20CLEAN&status=APPROVED', { method: 'GET', cookie: adminCookie })).json();
  assert.equal(list.data.length, 1);
  assert.equal(list.data[0].status, 'APPROVED');
});

test('cash collection is restricted, idempotent and counted only after payment', async () => {
  const order = await Order.create({ order_id: 900, user_email: 'alice@example.invalid', status: 'DELIVERED', payment_method: 'COD', payment_status: 'pending', amount: 29900, items: [] });
  const before = await (await api('admin/dashboard', { method: 'GET', cookie: adminCookie })).json();
  const paidOrders = await Order.find({ payment_status: 'paid', status: { $nin: ['CANCELLED', 'cancelled'] } }).lean();
  assert.equal(before.data.metrics.totalRevenue, paidOrders.reduce((sum, item) => sum + item.amount, 0));
  const valid = { amount: 29900, reference: 'Courier receipt TEST-001' };
  assert.equal((await api('admin/payments/900/collect', { cookie: contentCookie, body: valid })).status, 403);
  assert.equal((await api('admin/payments/900/collect', { cookie: adminCookie, body: { ...valid, amount: 1 } })).status, 400);
  assert.equal((await api('admin/payments/900/collect', { cookie: adminCookie, body: valid })).status, 200);
  assert.equal((await api('admin/payments/900/collect', { cookie: adminCookie, body: valid })).status, 200);
  const saved = await Order.findById(order._id);
  assert.equal(saved.timeline.filter(event => event.status === 'PAYMENT_RECEIVED').length, 1);
  const after = await (await api('admin/dashboard', { method: 'GET', cookie: adminCookie })).json();
  assert.equal(after.data.metrics.totalRevenue, before.data.metrics.totalRevenue + 29900);
  const unsafe = await api('admin/orders/900/shipping', { method: 'PATCH', cookie: adminCookie, body: { tracking_url: 'javascript:alert(1)' } });
  assert.equal(unsafe.status, 400);
  const shipped = await api('admin/orders/900/shipping', { method: 'PATCH', cookie: adminCookie, body: { courier_name: 'Test Courier', tracking_number: 'TEST-001', tracking_url: 'https://example.invalid/tracking/TEST-001' } });
  assert.equal(shipped.status, 200);
});

test('India business dates and twelve-month charts include the current month', async () => {
  const { indiaDateKey, indiaDayStart } = await import('../server/utils/adminDates.js');
  assert.equal(indiaDateKey('2026-11-26T20:00:00Z'), '2026-11-27');
  assert.equal(indiaDayStart('2026-11-26T20:00:00Z').toISOString(), '2026-11-26T18:30:00.000Z');
  const { dateRangeFilter } = await import('../server/utils/adminQuery.js');
  const dates = dateRangeFilter({ from: '2026-11-26', to: '2026-11-26' });
  assert.equal(dates.createdAt.$gte.toISOString(), '2026-11-25T18:30:00.000Z');
  assert.equal(dates.createdAt.$lte.toISOString(), '2026-11-26T18:29:59.999Z');
  const result = await api('admin/analytics/summary?range=12m', { method: 'GET', cookie: adminCookie });
  assert.equal(result.status, 200);
  const { data } = await result.json();
  assert.equal(data.revenueSeries.length, 12);
  assert.equal(data.revenueSeries.at(-1).date, indiaDateKey().slice(0, 7));
});

const hiringBody=(extra={})=>({submissionId:crypto.randomUUID(),name:'Test Applicant',email:'candidate@example.invalid',phone:'+91 90000 00001',city:'Delhi',interest:'Operations & logistics',experience:'1-3 years',profileUrl:'https://example.invalid/profile',message:'I have experience coordinating daily operations and supporting a team.',consent:true,...extra});
test('hiring applications are saved, emailed and deduplicated on a retried submission',async()=>{
 const body=hiringBody();const response=await api('hiring',{body});assert.equal(response.status,201);const result=await response.json();assert.match(result.reference,/^ARH-/);
 const row=await mongoose.models.HiringApplication.findOne({submissionId:body.submissionId}).lean();assert.equal(row.status,'NEW');assert.equal(row.emailStatus,'SENT');assert.ok(row.consentAt);assert.equal(hiringEmails.length,1);assert.equal(hiringEmails[0].to[0].email,'careers@example.invalid');
 const repeat=await api('hiring',{body});assert.equal(repeat.status,200);assert.equal((await repeat.json()).reference,result.reference);assert.equal(hiringEmails.length,1);assert.equal(await mongoose.models.HiringApplication.countDocuments({submissionId:body.submissionId}),1);
});
test('hiring email failures preserve the application and administrators can retry',async()=>{
 failHiringEmail=true;const body=hiringBody({email:'email-failure@example.invalid'});const response=await api('hiring',{body});assert.equal(response.status,201);let row=await mongoose.models.HiringApplication.findOne({submissionId:body.submissionId}).lean();assert.equal(row.emailStatus,'FAILED');
 failHiringEmail=false;const retried=await api('admin/hiring/'+row._id+'/retry-email',{cookie:adminCookie});assert.equal(retried.status,200);row=await mongoose.models.HiringApplication.findById(row._id).lean();assert.equal(row.emailStatus,'SENT');const count=hiringEmails.length;
 await api('admin/hiring/'+row._id+'/retry-email',{cookie:adminCookie});assert.equal(hiringEmails.length,count);
});
test('hiring management requires permission, supports filters and stores private notes',async()=>{
 assert.equal((await api('admin/hiring',{method:'GET'})).status,401);assert.equal((await api('admin/hiring',{method:'GET',cookie:contentCookie})).status,403);
 const list=await (await api('admin/hiring?q=Test%20Applicant',{method:'GET',cookie:adminCookie})).json();assert.ok(list.data.length);assert.ok(!('submissionId' in list.data[0]));const id=list.data[0]._id;
 const saved=await api('admin/hiring/'+id,{method:'PATCH',cookie:adminCookie,body:{status:'SHORTLISTED',notes:'Arrange an introductory call.'}});assert.equal(saved.status,200);assert.equal((await saved.json()).data.notes,'Arrange an introductory call.');
 const filtered=await (await api('admin/hiring?status=SHORTLISTED',{method:'GET',cookie:adminCookie})).json();assert.equal(filtered.pagination.total,1);
 assert.equal((await api('admin/hiring/'+id,{method:'PATCH',cookie:adminCookie,body:{status:'INVALID',notes:''}})).status,400);
});
test('hiring validates consent, safe links, spam and request origin',async()=>{
 assert.equal((await api('hiring',{body:hiringBody({consent:false})})).status,400);
 assert.equal((await api('hiring',{body:hiringBody({profileUrl:'javascript:alert(1)'})})).status,400);
 assert.equal((await api('hiring',{body:hiringBody(),headers:{origin:'https://evil.invalid'}})).status,403);
 const before=await mongoose.models.HiringApplication.countDocuments();await api('hiring',{body:hiringBody({website:'spam.invalid'}),headers:{'x-forwarded-for':'203.0.113.8'}});assert.equal(await mongoose.models.HiringApplication.countDocuments(),before);
 let last;for(let i=0;i<6;i++)last=await api('hiring',{body:hiringBody({email:'rate-test@example.invalid',consent:false}),headers:{'x-forwarded-for':'203.0.113.9'}});assert.equal(last.status,429);
});
