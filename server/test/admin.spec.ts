import { beforeAll, describe, expect, it } from 'vitest';
import {
  AdminOrder,
  AdminOrderPage,
  AdminSummary,
  ApiFailure,
  Coupon,
  CustomerPage,
  Product,
  ProductPage,
  Quote,
  SalesReport,
} from '../../contract/api';
import { API, Visitor } from './support/client';

const PRODUCT = {
  title: 'كوباية',
  description: 'A mug.',
  category: 'kitchen-accessories',
  price: 12.5,
  stock: 4,
  warrantyInformation: 'No warranty',
  shippingInformation: 'Ships in 1 week',
  returnPolicy: 'No return policy',
  images: ['https://cdn.dummyjson.com/product-images/a/1.webp'],
};

const DAY_MS = 86_400_000;
const day = (daysAgo: number) => new Date(Date.now() - daysAgo * DAY_MS).toISOString().slice(0, 10);

let admin: Visitor;
beforeAll(async () => {
  admin = new Visitor();
  await admin.signIn();
});

describe('roles', () => {
  it('needs a sign-in, and the right role', async () => {
    const visitor = new Visitor();
    for (const path of ['/orders', '/summary', '/customers', '/coupons', '/reports/sales']) {
      expect((await visitor.get(`/admin${path}`)).status).toBe(401);
    }
    const staff = new Visitor();
    await staff.signIn('staff');
    expect((await staff.get('/admin/orders')).status).toBe(200);
    expect((await staff.get('/admin/coupons')).status).toBe(403);
    expect((await staff.send('POST', '/admin/products', PRODUCT)).status).toBe(403);
    const cancel = { ids: ['HLD-1001'], status: 'cancelled' };
    expect((await staff.send('POST', '/admin/orders/status', cancel)).status).toBe(403);

    await staff.send('POST', '/admin/logout');
    expect((await staff.get('/admin/orders')).status).toBe(401);
  });
});

describe('products', () => {
  it('adds, changes and deletes, only for this visitor', async () => {
    const added = await admin.send<Product>('POST', '/admin/products', PRODUCT);
    expect(added.status).toBe(201);
    const { id } = added.body;
    expect(id).toBeGreaterThan(194);
    expect(added.body).toMatchObject({ title: 'كوباية', price: 12.5, stock: 4, reviews: [] });

    const changed = await admin.send<Product>('PUT', `/admin/products/${id}`, {
      ...PRODUCT,
      price: 10.99,
    });
    expect(changed.body.price).toBe(10.99);
    expect((await new Visitor().get(`/products/${id}`)).status).toBe(404);

    expect((await admin.send('DELETE', `/admin/products/${id}`)).status).toBe(204);
    expect((await admin.get(`/products/${id}`)).status).toBe(404);
    const next = await admin.send<Product>('POST', '/admin/products', PRODUCT);
    expect(next.body.id).toBe(id + 1);
  });

  it('changes and deletes a starting product without touching the original', async () => {
    const visitor = new Visitor();
    await visitor.signIn();
    await visitor.send('PUT', '/admin/products/10', PRODUCT);
    expect((await visitor.get<Product>('/products/10')).body.title).toBe('كوباية');
    await visitor.send('DELETE', '/admin/products/11');
    expect((await visitor.get('/products/11')).status).toBe(404);
    expect((await visitor.get<ProductPage>('/products?limit=1')).body.total).toBe(193);

    const other = new Visitor();
    expect((await other.get<Product>('/products/10')).body.title).not.toBe('كوباية');
    expect((await other.get('/products/11')).status).toBe(200);
  });

  it('refuses pictures from anywhere else', async () => {
    for (const image of ['https://example.com/a.png', 'javascript:alert(1)', '/api/images/../x']) {
      const { status, body } = await admin.send<ApiFailure>('POST', '/admin/products', {
        ...PRODUCT,
        images: [image],
      });
      expect([status, body.fields]).toEqual([422, ['images.0']]);
    }
  });

  it('stores uploaded pictures, and nothing else', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
    const { status, body } = await admin.send<{ url: string }>(
      'POST',
      '/admin/products/images',
      png,
    );
    expect(status).toBe(201);
    const picture = await fetch(API.replace('/api', body.url));
    expect(picture.headers.get('Content-Type')).toBe('image/png');
    expect(new Uint8Array(await picture.arrayBuffer())).toEqual(png);

    const product = { ...PRODUCT, images: [body.url] };
    expect((await admin.send('POST', '/admin/products', product)).status).toBe(201);
    const html = new TextEncoder().encode('<script>alert(1)</script>');
    expect((await admin.send('POST', '/admin/products/images', html)).status).toBe(415);
    const large = new Uint8Array(320_000);
    expect((await admin.send('POST', '/admin/products/images', large)).status).toBe(413);
  });
});

describe('orders', () => {
  it('has sample orders up to today', async () => {
    const { body } = await admin.get<AdminOrderPage>('/admin/orders?limit=1000');
    expect(body.total).toBeGreaterThan(350);
    const dates = body.orders.map(({ placedAt }) => Date.parse(placedAt));
    expect(Math.max(...dates)).toBeLessThanOrEqual(Date.now());
    expect(Math.max(...dates)).toBeGreaterThan(Date.now() - 2 * DAY_MS);
    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it('moves many forward at once, and only one step', async () => {
    const pending = await admin.get<AdminOrderPage>('/admin/orders?status=pending&limit=2');
    const delivered = await admin.get<AdminOrderPage>('/admin/orders?status=delivered&limit=1');
    const ids = pending.body.orders.map(({ id }) => id);
    const move = (status: string) =>
      admin.send<{ updated: string[] }>('POST', '/admin/orders/status', {
        ids: [...ids, delivered.body.orders[0].id, 'HLD-NONE'],
        status,
      });
    expect((await move('delivered')).body.updated).toEqual([]);
    expect((await move('shipped')).body.updated.sort()).toEqual([...ids].sort());

    const before = pending.body.orders[0];
    const { body } = await admin.get<AdminOrder>(`/admin/orders/${before.id}`);
    expect(body).toMatchObject({ status: 'shipped', placedAt: before.placedAt, sample: true });
    expect(body.lines).toEqual(before.lines);
    expect(body.shippedAt).not.toBeNull();
  });

  it('does not send out an order whose card payment is missing', async () => {
    const visitor = new Visitor();
    await visitor.signIn();
    await visitor.send('PUT', '/cart/6', { quantity: 1 });
    const { id } = (await visitor.buy({ paymentMethod: 'card' })).body;
    const ship = () =>
      visitor.send<{ updated: string[] }>('POST', '/admin/orders/status', {
        ids: [id],
        status: 'shipped',
      });
    expect((await ship()).body.updated).toEqual([]);
    await visitor.send('POST', `/orders/${id}/pay`, { outcome: 'approve' });
    expect((await ship()).body.updated).toEqual([id]);
    expect((await visitor.send('POST', `/orders/${id}/cancel`)).status).toBe(409);
  });

  it('counts and lists customers', async () => {
    const visitor = new Visitor();
    await visitor.signIn();
    const { body: summary } = await visitor.get<AdminSummary>('/admin/summary');
    const { body: all } = await visitor.get<AdminOrderPage>('/admin/orders?limit=1000');
    expect(Object.values(summary.orders).reduce((a, b) => a + b)).toBe(all.total);
    expect(summary).toMatchObject({ products: 194, outOfStock: 4 });

    const { body } = await visitor.get<CustomerPage>('/admin/customers?sort=spent&limit=5');
    expect(body.total).toBe(24);
    const [best] = body.customers;
    const theirs = all.orders.filter(({ customer }) => customer.email === best.email);
    const spent = theirs
      .filter(({ status }) => status !== 'cancelled')
      .reduce((sum, { total }) => sum + total, 0);
    expect(best.orders).toBe(theirs.length);
    expect(best.spent).toBeCloseTo(spent, 2);
    expect(best.lastOrderAt).toBe(theirs[0].placedAt);
  });
});

describe('coupons', () => {
  const coupon = { kind: 'percent', value: 50, maxUses: 1 };

  it('adds, uses up, switches off and deletes', async () => {
    const visitor = new Visitor();
    await visitor.signIn();
    const added = await visitor.send<Coupon>('POST', '/admin/coupons/half', coupon);
    expect(added.body).toMatchObject({ code: 'HALF', value: 50, uses: 0, active: true });
    expect((await visitor.send('POST', '/admin/coupons/HALF', coupon)).status).toBe(409);

    await visitor.send('PUT', '/cart/1', { quantity: 1 });
    const bought = await visitor.buy({ couponCode: 'HALF' });
    expect(bought.body).toMatchObject({ couponCode: 'HALF', couponDiscount: 5 });
    const list = (await visitor.get<Coupon[]>('/admin/coupons')).body;
    expect(list.find(({ code }) => code === 'HALF')?.uses).toBe(1);

    await visitor.send('PUT', '/cart/1', { quantity: 1 });
    const quote = async (couponCode: string) =>
      (await visitor.send<ApiFailure & Quote>('POST', '/checkout/quote', { couponCode })).body;
    expect((await quote('HALF')).error).toBe('coupon_used_up');

    await visitor.send('PUT', '/admin/coupons/WELCOME10', { ...coupon, active: false });
    expect((await quote('WELCOME10')).error).toBe('coupon_unknown');
    await visitor.send('DELETE', '/admin/coupons/FREESHIP');
    expect((await quote('FREESHIP')).error).toBe('coupon_unknown');
    // A deleted code can be used again.
    expect((await visitor.send('POST', '/admin/coupons/FREESHIP', coupon)).status).toBe(201);
    expect((await admin.get<Coupon[]>('/admin/coupons')).body).toHaveLength(3);
  });

  it('refuses impossible values', async () => {
    for (const wrong of [{ value: 0 }, { value: 150 }, { expiresAt: 'soon' }, { extra: 1 }]) {
      const body = { ...coupon, ...wrong };
      expect((await admin.send('POST', '/admin/coupons/WRONG', body)).status).toBe(422);
    }
  });
});

describe('sales report', () => {
  it('adds up to the same figures as the orders', async () => {
    const visitor = new Visitor();
    await visitor.signIn();
    const { body } = await visitor.get<SalesReport>(
      `/admin/reports/sales?from=${day(29)}&to=${day(0)}`,
    );
    const { body: all } = await visitor.get<AdminOrderPage>('/admin/orders?limit=1000');
    const counted = all.orders.filter(
      ({ status, placedAt }) => status !== 'cancelled' && placedAt.slice(0, 10) >= day(29),
    );
    const revenue = counted.reduce((sum, { total }) => sum + total, 0);
    expect(body.days).toHaveLength(30);
    expect(body.days.at(-1)?.date).toBe(day(0));
    expect(body.totals.orders).toBe(counted.length);
    expect(body.totals.revenue).toBeCloseTo(revenue, 2);
    expect(body.days.reduce((sum, entry) => sum + entry.revenue, 0)).toBeCloseTo(revenue, 2);
    expect(body.previous.orders).toBeGreaterThan(0);
    const units = body.categories.reduce((sum, category) => sum + category.units, 0);
    expect(units).toBe(body.totals.units);
  });

  it('refuses a range that is backwards or too long', async () => {
    for (const [from, to] of [
      [day(0), day(5)],
      [day(500), day(0)],
    ]) {
      const { status } = await admin.get(`/admin/reports/sales?from=${from}&to=${to}`);
      expect(status).toBe(422);
    }
  });
});
