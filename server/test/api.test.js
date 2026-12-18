// Needs MongoDB. Uses its own database and drops it: TEST_MONGODB_URI=... npm test
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { after, before, test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/expolink_test';
const { default: mongoose } = await import('mongoose');
const { app } = await import('../src/app.js');
const { config } = await import('../src/config.js');
const { releaseExpired } = await import('../src/commerce.js');
const m = await import('../src/models.js');

let server, base;
const people = {};
const PASS = 'test-password-1';
function client() {
  let cookie = '';
  const call = async (method, path, body, headers = { 'x-expolink': '1' }) => {
    const json = !(body instanceof FormData);
    const res = await fetch(base + path, {
      method, headers: { ...(json && body && { 'content-type': 'application/json' }), cookie, ...headers },
      body: body && (json ? JSON.stringify(body) : body),
    });
    const set = res.headers.getSetCookie()[0];
    if (set) cookie = set.split(';')[0];
    const data = await res.json().catch(() => ({}));
    return { ...data, status: res.status };
  };
  call.upload = (path, form) => call('POST', path, form);
  return call;
}
const pdfBlob = () => new Blob([Buffer.from('%PDF-1.4\nkyc-test')], { type: 'application/pdf' });
const kycFields = {
  identity: { docType: 'masked_aadhaar', number: '1234' },
  pan: { pan: 'ABCDE1234F' },
  business: { docType: 'gst_certificate', number: '22AAAAA0000A1Z5' },
  bank: { docType: 'cancelled_cheque', holderName: 'Test Vendor', accountLast4: '4321', ifsc: 'HDFC0001234' },
};
async function uploadKyc(who, kind, extra = {}) {
  const form = new FormData();
  form.append('file', pdfBlob(), `${kind}.pdf`);
  for (const [k, v] of Object.entries({ ...kycFields[kind], ...extra })) form.append(k, v);
  return people[who].upload(`/vendor/kyc/documents/${kind}`, form);
}
async function submitKyc(who) { return people[who]('POST', '/vendor/kyc/submit', {}); }
async function verifyVendorKyc(vendorId) {
  for (const kind of ['identity', 'pan', 'business', 'bank']) {
    assert.equal((await people.boss('POST', `/admin/vendors/${vendorId}/kyc/documents/${kind}`, { status: 'accepted' })).status, 200);
  }
  return people.boss('POST', `/admin/vendors/${vendorId}/kyc/verify`, {});
}
async function join(key, role) {
  people[key] = client();
  const r = await people[key]('POST', '/auth/register', { name: key, email: `${key}@x.test`, phone: '9876543210', password: PASS, role, company: `${key} co` });
  assert.equal(r.status, 201, r.error);
  return r.user;
}
const today = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const delivery = () => ({ expoName: 'Fair', stall: 'A1', date: today(), contactName: 'Buyer', phone: '9876543210' });
let p1, p2, expo;
const product = { name: 'Carpet', category: 'carpets', price: 100, unit: 'sq ft', stock: 10, minQty: 2 };
const stock = async (id) => (await m.Product.findById(id)).stock;
const buy = (items, paymentMethod = 'cod') => people.buyer('POST', '/orders', { items, delivery: delivery(), paymentMethod });

before(async () => {
  await mongoose.connect(config.mongoUri);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((x) => x.createIndexes()));
  server = app.listen(0); base = `http://127.0.0.1:${server.address().port}/api`;
  await m.Category.create({ name: 'Carpets', slug: 'carpets' });
  await join('buyer', 'exhibitor'); await join('other', 'visitor'); await join('v1', 'vendor'); await join('v2', 'vendor');
  const admin = await join('boss', 'visitor');
  await m.User.updateOne({ _id: admin.id }, { role: 'admin' });
});
after(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); server.close(); server.closeAllConnections(); });

test('nobody can register as admin, and bad input is refused', async () => {
  const r = await client()('POST', '/auth/register', { name: 'x', email: 'x@x.test', phone: '9876543210', password: PASS, role: 'admin' });
  assert.equal(r.status, 400);
  assert.equal((await client()('POST', '/auth/login', { email: { $ne: null }, password: PASS })).status, 400);
  assert.equal((await client()('POST', '/auth/login', { email: 'buyer@x.test', password: 'wrong' })).status, 401);
});
test('writes without the custom header are refused', async () => assert.equal((await people.buyer('POST', '/auth/logout', {}, {})).status, 403));
test('roles are enforced', async () => {
  for (const path of ['/admin/summary', '/admin/users', '/vendor/summary']) {
    assert.equal((await client()('GET', path)).status, 401);
    assert.equal((await people.buyer('GET', path)).status, 403);
  }
});
test('products stay hidden until the vendor is approved', async () => {
  p1 = (await people.v1('POST', '/vendor/products', product)).item;
  p2 = (await people.v2('POST', '/vendor/products', { ...product, name: 'Lamp', price: 55, minQty: 1 })).item;
  assert.equal((await client()('GET', '/products')).total, 0);
  for (const v of (await people.boss('GET', '/admin/vendors')).items) assert.equal((await people.boss('POST', `/admin/vendors/${v._id}/status`, { status: 'approved' })).status, 409);
  for (const who of ['v1', 'v2']) {
    for (const kind of ['identity', 'pan', 'business', 'bank']) assert.equal((await uploadKyc(who, kind)).status, 201);
    assert.equal((await submitKyc(who)).status, 200);
  }
  for (const v of (await people.boss('GET', '/admin/vendors')).items) assert.equal((await verifyVendorKyc(v._id)).status, 200);
  assert.equal((await client()('GET', '/products')).total, 2);
  assert.equal((await client()('GET', '/products?max=60')).items[0].name, 'Lamp');
  assert.equal((await client()('GET', '/products?q=(')).total, 0);
  assert.equal((await people.v2('PUT', `/vendor/products/${p1._id}`, product)).status, 404);
});
test('checkout splits by vendor, uses server prices and takes stock', async () => {
  assert.equal((await buy([{ product: p1._id, qty: 1 }])).status, 400);
  const r = await buy([{ product: p1._id, qty: 3, price: 1 }, { product: p2._id, qty: 1 }]);
  assert.equal(r.status, 201, r.error);
  const orders = await m.Order.find().sort('total');
  assert.deepEqual(orders.map((o) => [o.total, o.commission]), [[55, 6], [300, 30]]);
  assert.equal(await stock(p1._id), 7);
  assert.equal((await people.other('GET', `/orders/${orders[0].id}`)).status, 404);
});
test('a failed line puts every reservation back', async () => {
  assert.equal((await buy([{ product: p1._id, qty: 5 }, { product: p2._id, qty: 50 }])).status, 409);
  assert.equal(await stock(p1._id), 7); assert.equal(await stock(p2._id), 9);
});
test('simultaneous buyers cannot oversell', async () => {
  const all = await Promise.all(Array.from({ length: 6 }, () => buy([{ product: p1._id, qty: 2 }])));
  assert.equal(all.filter((r) => r.status === 201).length, 3);
  assert.equal(await stock(p1._id), 1);
});
test('vendor moves an order forward one step at a time, own orders only', async () => {
  const o = (await people.v1('GET', '/vendor/orders')).items.at(-1);
  const step = (who, status) => people[who]('POST', `/vendor/orders/${o._id}/status`, { status });
  assert.equal((await step('v2', 'accepted')).status, 404);
  assert.equal((await step('v1', 'delivered')).status, 409);
  for (const s of ['accepted', 'dispatched', 'delivered']) assert.equal((await step('v1', s)).status, 200);
  assert.equal((await step('v1', 'cancelled')).status, 409);
  assert.equal((await m.Order.findById(o._id)).paymentStatus, 'paid');
});
test('cancelling restocks exactly once', async () => {
  const o = await m.Order.findOne({ status: 'placed', vendor: p1.vendor });
  const was = await stock(p1._id);
  const rs = await Promise.all([1, 2, 3].map(() => people.buyer('POST', `/orders/${o.id}/cancel`, {})));
  assert.equal(rs.filter((r) => r.status === 200).length, 1);
  assert.equal(await stock(p1._id), was + o.items[0].qty);
});
test('online payment: hidden from vendor until paid, then refundable', async () => {
  const was = (await people.v2('GET', '/vendor/orders')).total;
  const r = await buy([{ product: p2._id, qty: 1 }], 'online');
  assert.equal(r.status, 201, r.error);
  assert.equal((await people.v2('GET', '/vendor/orders')).total, was);
  assert.equal((await people.other('POST', `/payments/${r.payment.id}/test-pay`, {})).status, 404);
  assert.equal((await people.buyer('POST', `/payments/${r.payment.id}/test-pay`, {})).status, 200);
  assert.equal((await people.v2('GET', '/vendor/orders')).total, was + 1);
  await people.buyer('POST', `/orders/${r.orders[0]}/cancel`, {});
  const { items } = await people.boss('GET', '/admin/refunds');
  assert.equal(items.length, 1);
  assert.equal((await people.boss('POST', `/admin/refunds/${items[0].id}`, { kind: 'order' })).status, 200);
});
test('an abandoned payment releases stock, and late money is flagged', async () => {
  const was = await stock(p2._id);
  const r = await buy([{ product: p2._id, qty: 2 }], 'online');
  assert.equal(await stock(p2._id), was - 2);
  await m.Payment.collection.updateOne({ _id: new mongoose.Types.ObjectId(r.payment.id) }, { $set: { createdAt: new Date(Date.now() - 3600e3) } });
  await releaseExpired(); await releaseExpired();
  assert.equal(await stock(p2._id), was);
  assert.equal((await people.buyer('POST', `/payments/${r.payment.id}/test-pay`, {})).status, 409);
  assert.equal((await m.Payment.findById(r.payment.id)).status, 'refund_due');
});
test('Razorpay signatures: forged refused, genuine accepted', async () => {
  config.razorpay = { keyId: 'k', keySecret: 's3cret', webhookSecret: 'hook' };
  try {
    const user = await m.User.findOne({ email: 'buyer@x.test' });
    const pay = await m.Payment.create({ user, kind: 'order', amount: 5, provider: 'razorpay', providerOrderId: 'order_1' });
    const sign = (key, data) => createHmac('sha256', key).update(data).digest('hex');
    const verify = (sig) => people.buyer('POST', `/payments/${pay.id}/verify`, { razorpay_payment_id: 'pay_1', razorpay_signature: sig });
    assert.equal((await verify('00')).status, 400);
    const body = { event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1' } } } };
    const hook = (sig) => client()('POST', '/payments/webhook', body, { 'x-razorpay-signature': sig });
    assert.equal((await hook('bad')).status, 400);
    assert.equal((await hook(sign('hook', JSON.stringify(body)))).status, 200);
    assert.equal((await verify(sign('s3cret', 'order_1|pay_1'))).status, 200);
    assert.equal((await m.Payment.findById(pay.id)).status, 'paid');
  } finally { config.razorpay = null; }
});
test('tickets: quota holds, QR admits once, only at the right expo', async () => {
  const data = { title: 'Fair', venue: 'Hall', city: 'Delhi', startDate: today(), endDate: today(), status: 'published', ticketTypes: [{ name: 'Free', price: 0, quota: 3 }, { name: 'Paid', price: 50, quota: 5 }] };
  expo = (await people.boss('POST', '/admin/expos', data)).item;
  const second = (await people.boss('POST', '/admin/expos', data)).item;
  const book = (type, attendees) => people.buyer('POST', '/tickets', { expo: expo._id, ticketType: expo.ticketTypes[type]._id, attendees });
  const tries = await Promise.all([1, 2, 3].map(() => book(0, ['A', 'B'])));
  assert.equal(tries.filter((r) => r.status === 201).length, 1);
  const id = tries.find((r) => r.status === 201).tickets[0];
  const { code } = (await people.buyer('GET', `/tickets/${id}`)).item;
  const scan = (c, e = expo) => people.boss('POST', '/admin/tickets/scan', { code: c, expo: e._id });
  assert.equal((await scan(code, second)).admitted, false);
  const scans = await Promise.all([scan(code), scan(code), scan(code)]);
  assert.equal(scans.filter((s) => s.admitted).length, 1);
  const paid = await book(1, ['C']);
  assert.equal((await people.buyer('GET', `/tickets/${paid.tickets[0]}`)).item.code, undefined);
  assert.equal((await scan((await m.Ticket.findById(paid.tickets[0])).code)).admitted, false);
  assert.equal((await people.buyer('POST', `/payments/${paid.payment.id}/test-pay`, {})).status, 200);
});
test('cancelling an expo cancels its tickets and flags refunds', async () => {
  const item = (await people.boss('GET', '/admin/expos')).items.find((e) => e._id === expo._id);
  const body = { title: item.title, venue: item.venue, city: item.city, startDate: today(), endDate: today(), ticketTypes: item.ticketTypes.map(({ _id, name, price, quota }) => ({ _id, name, price, quota })) };
  assert.equal((await people.boss('PUT', `/admin/expos/${expo._id}`, { ...body, status: 'published', ticketTypes: [] })).status, 409);
  assert.equal((await people.boss('PUT', `/admin/expos/${expo._id}`, { ...body, status: 'cancelled' })).status, 200);
  assert.equal(await m.Ticket.countDocuments({ expo: expo._id, status: 'valid' }), 0);
  assert.equal(await m.Ticket.countDocuments({ expo: expo._id, paymentStatus: 'refund_due' }), 1);
});
test('blocking a user ends their session', async () => {
  const u = (await people.boss('GET', '/admin/users?q=other@')).items[0];
  await people.boss('POST', `/admin/users/${u._id}/status`, { status: 'blocked' });
  assert.equal((await people.other('GET', '/auth/me')).user, null);
});
test('account deletion waits for open orders, then erases the person', async () => {
  assert.equal((await people.buyer('POST', '/auth/delete-account', { password: PASS })).status, 409);
  await m.Order.updateMany({ status: { $ne: 'delivered' } }, { status: 'cancelled' });
  assert.equal((await people.buyer('POST', '/auth/delete-account', { password: PASS })).status, 200);
  assert.equal(await m.User.countDocuments({ email: 'buyer@x.test' }), 0);
});
test('uploads explain when Cloudinary is not set up', async () => assert.equal((await people.v1('POST', '/vendor/uploads', {})).status, 503));

test('vendor KYC: upload, review, and privacy rules', async () => {
  await join('v3', 'vendor');
  const leak = (obj) => JSON.stringify(obj);
  const vendors = (await people.boss('GET', '/admin/vendors')).items;
  const row = vendors.find((v) => v.businessName === 'v3 co');
  assert.ok(row);
  const kinds = ['identity', 'pan', 'business', 'bank'];

  assert.equal((await submitKyc('v3')).status, 400);
  const badAadhaar = new FormData();
  badAadhaar.append('file', pdfBlob(), 'id.pdf');
  badAadhaar.append('docType', 'masked_aadhaar');
  badAadhaar.append('number', '123456789012');
  assert.equal((await people.v3.upload('/vendor/kyc/documents/identity', badAadhaar)).status, 400);

  const badFile = new FormData();
  badFile.append('file', new Blob([Buffer.from('not-a-real-file')]), 'fake.pdf');
  badFile.append('docType', 'masked_aadhaar');
  badFile.append('number', '9999');
  assert.equal((await people.v3.upload('/vendor/kyc/documents/identity', badFile)).status, 400);

  const big = new FormData();
  big.append('file', new Blob([Buffer.alloc(5 * 1024 * 1024 + 1, 37)]), 'big.pdf');
  big.append('docType', 'masked_aadhaar');
  big.append('number', '1111');
  assert.equal((await people.v3.upload('/vendor/kyc/documents/identity', big)).status, 400);

  for (const kind of kinds) assert.equal((await uploadKyc('v3', kind)).status, 201);
  const peek = await people.v3('GET', '/vendor/kyc');
  assert.equal(peek.kyc.documents.find((d) => d.kind === 'identity').number, '1234');
  assert.doesNotMatch(leak(peek), /ABCDE1234F/);
  assert.doesNotMatch(leak(peek), /123456789012/);

  const p = (await people.v3('POST', '/vendor/products', { ...product, name: 'KYC rug' })).item;
  assert.equal(p.listed, false);
  assert.equal((await submitKyc('v3')).status, 200);

  const filePath = '/vendor/kyc/documents/identity/file';
  assert.equal((await people.v2('GET', `/admin/vendors/${row._id}/kyc/identity/file`)).status, 403);
  assert.equal((await client()('GET', filePath)).status, 401);
  assert.equal((await people.boss('GET', filePath)).status, 403);
  assert.equal((await people.v3('GET', filePath)).status, 200);
  assert.equal((await people.boss('GET', `/admin/vendors/${row._id}/kyc/identity/file`)).status, 200);

  assert.equal((await people.boss('POST', `/admin/vendors/${row._id}/status`, { status: 'approved' })).status, 409);
  assert.equal((await people.boss('POST', `/admin/vendors/${row._id}/kyc/documents/identity`, { status: 'rejected' })).status, 400);
  assert.equal((await verifyVendorKyc(row._id)).status, 200);
  assert.equal((await m.Vendor.findById(row._id)).status, 'approved');
  assert.equal((await m.Product.findById(p._id)).listed, true);

  assert.equal((await people.boss('POST', `/admin/vendors/${row._id}/kyc/reject`, { note: 'Please resend bank proof' })).status, 200);
  assert.equal((await uploadKyc('v3', 'bank')).status, 201);
  assert.equal((await submitKyc('v3')).status, 200);
  assert.equal((await people.boss('POST', `/admin/vendors/${row._id}/kyc/documents/bank`, { status: 'rejected', note: 'Blurry scan' })).status, 200);
  assert.equal((await uploadKyc('v3', 'bank')).status, 201);
  assert.equal((await submitKyc('v3')).status, 200);
});
