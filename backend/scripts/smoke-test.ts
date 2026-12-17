/**
 * End-to-end API smoke test. Run against a running API:  npm run test:smoke
 * Requires the seed (admin + demo products). Uses ADMIN_EMAIL / ADMIN_PASSWORD from .env.
 */
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });
const API = process.env.SMOKE_API_URL || `http://localhost:${process.env.PORT || 4000}`;
const ORIGIN = process.env.FRONTEND_URL || 'http://localhost:5173';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    passed++;
    console.log(`  ✔ ${name}`);
  } else {
    failed++;
    console.log(`  ✘ ${name}`, extra ?? '');
  }
}

class Client {
  cookie = '';
  async req(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
    const res = await fetch(API + url, {
      method,
      headers: {
        Origin: ORIGIN,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) if (c.startsWith('ip_session=')) this.cookie = c.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data: data as any, headers: res.headers };
  }
}

async function main() {
  console.log(`Smoke testing ${API}\n`);
  const anon = new Client();
  const cust = new Client();
  const other = new Client();
  const admin = new Client();
  const stamp = Date.now();
  const pw = 'Str0ngPass!';

  check('health', (await anon.req('GET', '/api/health')).status === 200);

  // --- Registration & roles
  let r = await cust.req('POST', '/api/auth/register', {
    name: 'Mallory', email: `m${stamp}@test.dev`, phone: '+15550001', address: '12 Test Street, Cairo', password: pw, confirmPassword: pw, role: 'ADMIN',
  });
  check('register rejects a role field (no self-promotion)', r.status === 400, r.data);
  r = await cust.req('POST', '/api/auth/register', { name: 'Test', email: `bad`, phone: 'x', password: 'weak', confirmPassword: 'nope' });
  check('register validates input', r.status === 400 && r.data.error.details.fields.email);
  r = await cust.req('POST', '/api/auth/register', { name: 'Test Customer', email: `c${stamp}@test.dev`, phone: '+1 555 0100', address: '12 Test Street, Cairo', password: pw, confirmPassword: pw });
  check('register customer', r.status === 201 && r.data.user.role === 'CUSTOMER', r.data);
  check('session cookie is set', cust.cookie.length > 20);
  r = await anon.req('POST', '/api/auth/register', { name: 'Dup', email: `c${stamp}@test.dev`, phone: '+15550100', address: '12 Test Street, Cairo', password: pw, confirmPassword: pw });
  check('duplicate email rejected', r.status === 409);
  await other.req('POST', '/api/auth/register', { name: 'Other Customer', email: `o${stamp}@test.dev`, phone: '+15550200', address: '12 Test Street, Cairo', password: pw, confirmPassword: pw });

  // --- Authorization
  check('anonymous cannot read cart', (await anon.req('GET', '/api/cart')).status === 401);
  check('customer blocked from admin stats', (await cust.req('GET', '/api/admin/stats')).status === 403);
  check('customer blocked from creating products', (await cust.req('POST', '/api/admin/products', { name: 'x', description: 'hacked', price: 1 })).status === 403);
  check('CSRF: foreign Origin rejected', (await cust.req('POST', '/api/cart/items', {}, { Origin: 'https://evil.example' })).status === 403);

  // --- Catalog
  r = await anon.req('GET', '/api/products?limit=48');
  const products = r.data.products as any[];
  check('list products', r.status === 200 && products.length > 0);
  const avail = products.filter((p) => p.isAvailable);
  const unavailable = products.find((p) => !p.isAvailable);
  check('search works', (await anon.req('GET', '/api/products?search=hoodie')).data.products.every((p: any) => /hoodie/i.test(p.name + p.description)));
  r = await anon.req('GET', `/api/products/${avail[0].id}`);
  check('product details + related', r.status === 200 && Array.isArray(r.data.related));

  // --- Cart
  r = await cust.req('POST', '/api/cart/items', { productId: avail[0].id, quantity: 2 });
  check('add to cart', r.status === 200 && r.data.cart.items.length === 1);
  r = await cust.req('POST', '/api/cart/items', { productId: avail[1].id, quantity: 1, price: 0.01 });
  check('cart rejects client-sent price', r.status === 400);
  await cust.req('POST', '/api/cart/items', { productId: avail[1].id, quantity: 1 });
  r = await cust.req('PATCH', `/api/cart/items/${avail[1].id}`, { quantity: 3 });
  const expected = Math.round((avail[0].price * 2 + avail[1].price * 3) * 100) / 100;
  check('update quantity + server total', r.data.cart.total === expected, { got: r.data.cart.total, expected });
  if (unavailable) check('unavailable product cannot be added', (await cust.req('POST', '/api/cart/items', { productId: unavailable.id, quantity: 1 })).status === 400);

  // --- Order
  const before = (await anon.req('GET', `/api/products/${avail[0].id}`)).data.product;
  r = await cust.req('POST', '/api/orders', { customerName: 'Test Customer', customerPhone: '+15550100', customerAddress: '12 Test Street, Cairo', total: 1 });
  check('order rejects client-sent totals', r.status === 400);
  r = await cust.req('POST', '/api/orders', { customerName: 'Test Customer', customerPhone: '+15550100', customerAddress: '12 Test Street, Cairo', customerEmail: 'attacker@evil.dev' });
  check('order rejects a client-chosen receipt email', r.status === 400);
  r = await cust.req('POST', '/api/orders', { customerName: 'Test Customer', customerPhone: '+15550100' });
  check('order requires an address', r.status === 400 && Boolean(r.data?.error?.details?.fields?.customerAddress), r.data);
  r = await cust.req('POST', '/api/orders', { customerName: 'Test Customer', customerPhone: '+15550100', customerAddress: 'شارع التحرير 12، الدقي، الجيزة', saveToProfile: true });
  check('create order', r.status === 201, r.data);
  const order = r.data.order;
  check('order reference format', /^IP-\d{8}-[A-Z2-9]{6}$/.test(order.orderReference), order.orderReference);
  check('order total computed by server', order.total === expected, { got: order.total, expected });
  check('order status PENDING', order.status === 'PENDING');
  check('receipt email is the account email', order.customerEmail === `c${stamp}@test.dev`, order.customerEmail);
  check('order stores the delivery address', order.customerAddress === 'شارع التحرير 12، الدقي، الجيزة', order.customerAddress);
  check('address saved to profile when asked', (await cust.req('GET', '/api/auth/me')).data.user.address === order.customerAddress);
  check('whatsapp url uses wa.me', !order.whatsappUrl || order.whatsappUrl.startsWith('https://wa.me/'));
  console.log(`    email: ${JSON.stringify(r.data.email)}`);
  check('cart cleared after order', (await cust.req('GET', '/api/cart')).data.cart.items.length === 0);
  const after = (await anon.req('GET', `/api/products/${avail[0].id}`)).data.product;
  check('product untouched by order (no inventory change)', after.updatedAt === before.updatedAt && after.isAvailable === before.isAvailable);
  check('empty cart cannot be ordered', (await cust.req('POST', '/api/orders', { customerName: 'Test Customer', customerPhone: '+15550100', customerAddress: 'شارع التحرير 12، الدقي، الجيزة', saveToProfile: true })).status === 400);

  r = await cust.req('GET', `/api/orders/${order.id}/pdf`);
  check('owner downloads PDF', r.status === 200 && Buffer.isBuffer(r.data) && r.data.subarray(0, 4).toString() === '%PDF');
  check('other customer cannot view order', (await other.req('GET', `/api/orders/${order.id}`)).status === 404);
  check('other customer cannot download PDF', (await other.req('GET', `/api/orders/${order.id}/pdf`)).status === 404);
  check('anonymous cannot download PDF', (await anon.req('GET', `/api/orders/${order.id}/pdf`)).status === 401);
  check('my orders lists it', (await cust.req('GET', '/api/orders')).data.orders.some((o: any) => o.id === order.id));

  // --- Admin
  r = await admin.req('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: 'wrong-Passw0rd' });
  check('wrong admin password rejected', r.status === 401);
  r = await admin.req('POST', '/api/auth/login', { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  check('admin login', r.status === 200 && r.data.user.role === 'ADMIN', r.data);
  r = await admin.req('GET', '/api/admin/stats');
  check('admin stats', r.status === 200 && r.data.stats.orders >= 1);
  r = await admin.req('GET', `/api/admin/orders?search=${order.orderReference}`);
  check('admin search order by reference', r.data.orders.length === 1);
  r = await admin.req('PATCH', `/api/admin/orders/${order.id}/status`, { status: 'CONTACTED' });
  check('admin updates status', r.data.order.status === 'CONTACTED');
  check('admin downloads any PDF', (await admin.req('GET', `/api/orders/${order.id}/pdf`)).status === 200);

  // Snapshot: changing a product price does not change historical orders
  const p = (await admin.req('GET', `/api/products/${avail[0].id}`)).data.product;
  await admin.req('PUT', `/api/admin/products/${p.id}`, { name: p.name, description: p.description, price: p.price + 10, categoryId: p.categoryId, isAvailable: p.isAvailable, isFeatured: p.isFeatured });
  r = await cust.req('GET', `/api/orders/${order.id}`);
  const line = r.data.order.items.find((i: any) => i.productId === p.id);
  check('order item price is a snapshot', line.unitPrice === p.price, line);
  await admin.req('PUT', `/api/admin/products/${p.id}`, { name: p.name, description: p.description, price: p.price, categoryId: p.categoryId, isAvailable: p.isAvailable, isFeatured: p.isFeatured });

  // Category + product CRUD
  r = await admin.req('POST', '/api/admin/categories', { name: `Smoke ${stamp}`, description: 'temp' });
  check('create category', r.status === 201);
  const catId = r.data.category.id;
  r = await admin.req('POST', '/api/admin/products', { name: 'Smoke Product', description: 'Temporary product', price: '19.50', categoryId: catId, isAvailable: true });
  check('create product', r.status === 201 && r.data.product.price === 19.5);
  const pid = r.data.product.id;
  // upload a tiny valid PNG
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  const form = new FormData();
  form.append('image', new Blob([png], { type: 'image/png' }), 'x.png');
  let up = await fetch(`${API}/api/admin/products/${pid}/image`, { method: 'POST', headers: { Origin: ORIGIN, Cookie: admin.cookie }, body: form });
  check('upload product image', up.status === 200);
  const fake = new FormData();
  fake.append('image', new Blob([Buffer.from('<svg onload=alert(1)>')], { type: 'image/png' }), 'evil.png');
  up = await fetch(`${API}/api/admin/products/${pid}/image`, { method: 'POST', headers: { Origin: ORIGIN, Cookie: admin.cookie }, body: fake });
  check('reject spoofed image (magic bytes)', up.status === 400);
  check('delete product', (await admin.req('DELETE', `/api/admin/products/${pid}`)).status === 200);
  check('delete category', (await admin.req('DELETE', `/api/admin/categories/${catId}`)).status === 200);

  r = await admin.req('GET', '/api/admin/customers?search=' + stamp);
  check('admin lists customers', r.data.customers.length >= 2);
  check('logout', (await cust.req('POST', '/api/auth/logout')).status === 200);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
