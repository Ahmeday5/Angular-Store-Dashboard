import { describe, expect, it } from 'vitest';
import {
  Address,
  ApiFailure,
  Cart,
  Order,
  Product,
  ProductFacets,
  ProductPage,
  Quote,
  SessionInfo,
  ShopConfig,
} from '../../contract/api';
import { Visitor } from './support/client';

describe('catalogue', () => {
  it('filters, sorts and pages', async () => {
    const visitor = new Visitor();
    const { body } = await visitor.get<ProductPage>(
      '/products?category=smartphones&minPrice=200&maxPrice=1000&inStock=true&sort=price-desc&limit=3',
    );
    const prices = body.products.map(({ price }) => price);
    expect(body.products).toHaveLength(3);
    expect(body.total).toBeGreaterThan(3);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
    expect(body.products.every((p) => p.category === 'smartphones' && p.stock > 0)).toBe(true);
    expect(prices.every((price) => price >= 200 && price <= 1000)).toBe(true);

    const past = await visitor.get<ProductPage>('/products?category=smartphones&skip=500');
    expect(past.body.products).toEqual([]);
    expect(past.body.total).toBeGreaterThan(3);
  });

  it('searches with any characters and long Arabic text', async () => {
    const visitor = new Visitor();
    const found = await visitor.get<ProductPage>('/products?q=IPHONE&limit=0');
    expect(found.body.total).toBeGreaterThan(1);
    for (const term of ["%' OR 1=1 --", 'موبايل كويس للتصوير وبطاريته تعيش يوم كامل']) {
      const { status, body } = await visitor.get<ProductPage>(
        `/products?q=${encodeURIComponent(term)}`,
      );
      expect([status, body.total]).toEqual([200, 0]);
    }
  });

  it('lists the brands and prices to filter by', async () => {
    const { body } = await new Visitor().get<ProductFacets>('/products/facets?category=laptops');
    expect(body.brands).toContain('Apple');
    expect(body.minPrice).toBeLessThan(body.maxPrice);
    const apple = await new Visitor().get<ProductPage>('/products?category=laptops&brand=Apple');
    expect(apple.body.products.every(({ brand }) => brand === 'Apple')).toBe(true);
  });

  it('answers wrong requests clearly', async () => {
    const visitor = new Visitor();
    expect((await visitor.get('/products/99999')).status).toBe(404);
    expect((await visitor.get('/nothing')).status).toBe(404);
    const wrong = await visitor.get<ApiFailure>('/products?sort=password-asc');
    expect([wrong.status, wrong.body.fields]).toEqual([422, ['sort']]);
  });

  it('does not set a cookie for reading', async () => {
    const visitor = new Visitor();
    await visitor.get('/products');
    await visitor.get('/cart');
    expect(visitor.cookie).toBe('');
  });
});

describe('cart and checkout', () => {
  it('limits the cart to the stock', async () => {
    const visitor = new Visitor();
    const { body: product } = await visitor.get<Product>('/products/1');
    const { body } = await visitor.send<Cart>('PUT', '/cart/1', { quantity: 9999 });
    expect(body.lines[0].quantity).toBe(product.stock);
    expect((await visitor.send<Cart>('PUT', '/cart/1', { quantity: 0 })).body.lines).toEqual([]);
  });

  it('applies coupons and shipping', async () => {
    const visitor = new Visitor();
    await visitor.send('PUT', '/cart/1', { quantity: 2 });
    const quote = (choices: object) => visitor.send<Quote>('POST', '/checkout/quote', choices);

    const plain = (await quote({})).body;
    expect(plain.itemsTotal).toBe(19.98);
    expect(plain.shippingFee).toBe(5.99);
    expect(plain.total).toBe(25.97);
    const coupon = (await quote({ couponCode: 'welcome10' })).body;
    expect([coupon.couponDiscount, coupon.couponCode]).toEqual([2, 'WELCOME10']);

    const failed = async (couponCode: string) => {
      const { status, body } = await quote({ couponCode });
      return [status, (body as unknown as ApiFailure).error];
    };
    expect(await failed('SAVE20')).toEqual([422, 'coupon_below_minimum']);
    expect(await failed('NOPE')).toEqual([422, 'coupon_unknown']);

    const { body: config } = await visitor.get<ShopConfig>('/config');
    expect(config.shipping.standard).toBe(5.99);
    expect(config.rates['EGP']).toBeGreaterThan(1);
  });

  it('places an order once, and takes it from the stock', async () => {
    const visitor = new Visitor();
    const before = (await visitor.get<Product>('/products/2')).body.stock;
    await visitor.send('PUT', '/cart/2', { quantity: 3 });
    const requestId = crypto.randomUUID();
    const first = await visitor.buy({ requestId });
    expect(first.status).toBe(201);
    expect(first.body.customer.email).toBe('mona@example.com');
    expect(first.body.lines).toMatchObject([{ productId: 2, quantity: 3 }]);

    const again = await visitor.buy({ requestId, expectedTotal: 0 });
    expect([again.status, again.body.id]).toEqual([200, first.body.id]);
    expect((await visitor.get<Order[]>('/orders')).body).toHaveLength(1);
    expect((await visitor.get<Product>('/products/2')).body.stock).toBe(before - 3);
    expect((await visitor.get<Cart>('/cart')).body.lines).toEqual([]);
  });

  it('places it once even when sent twice at the same moment', async () => {
    const visitor = new Visitor();
    await visitor.send('PUT', '/cart/2', { quantity: 1 });
    const requestId = crypto.randomUUID();
    await Promise.all([visitor.buy({ requestId }), visitor.buy({ requestId })]);
    expect((await visitor.get<Order[]>('/orders')).body).toHaveLength(1);
  });

  it('refuses a total the customer did not see', async () => {
    const visitor = new Visitor();
    await visitor.send('PUT', '/cart/1', { quantity: 1 });
    const { status, body } = await visitor.buy({ expectedTotal: 0.01 });
    expect([status, (body as unknown as ApiFailure).error]).toEqual([409, 'price_changed']);
  });

  it('cancels, refunds, restocks and reorders', async () => {
    const visitor = new Visitor();
    const before = (await visitor.get<Product>('/products/3')).body.stock;
    await visitor.send('PUT', '/cart/3', { quantity: 2 });
    const { id } = (await visitor.buy({ paymentMethod: 'card' })).body;

    const declined = await visitor.send('POST', `/orders/${id}/pay`, { outcome: 'decline' });
    expect(declined.status).toBe(402);
    const paid = await visitor.send<Order>('POST', `/orders/${id}/pay`, { outcome: 'approve' });
    expect(paid.body.paymentStatus).toBe('paid');

    const cancelled = await visitor.send<Order>('POST', `/orders/${id}/cancel`);
    expect(cancelled.body).toMatchObject({ status: 'cancelled', paymentStatus: 'refunded' });
    expect(cancelled.body.cancelledAt).not.toBeNull();
    expect((await visitor.get<Product>('/products/3')).body.stock).toBe(before);
    expect((await visitor.send('POST', `/orders/${id}/cancel`)).status).toBe(409);

    await visitor.send('POST', `/orders/${id}/reorder`);
    expect((await visitor.get<Cart>('/cart')).body.lines).toMatchObject([{ quantity: 2 }]);
  });

  it('marks reviews of buyers, and takes one for each product', async () => {
    const visitor = new Visitor();
    await visitor.send('PUT', '/cart/4', { quantity: 1 });
    await visitor.buy();
    const review = { rating: 5, comment: '<b>Good</b>', name: 'Mona' };
    const added = await visitor.send<Product>('POST', '/products/4/reviews', review);
    expect(added.status).toBe(201);
    expect(added.body.reviews).toHaveLength(4);
    expect(added.body.reviews[0]).toMatchObject({ comment: '<b>Good</b>', verified: true });
    expect((await visitor.send('POST', '/products/4/reviews', review)).status).toBe(409);

    const other = await new Visitor().send<Product>('POST', '/products/4/reviews', review);
    expect(other.body.reviews[0].verified).toBe(false);
  });
});

describe('visitors and accounts', () => {
  it('keeps visitors apart', async () => {
    const [one, two] = [new Visitor(), new Visitor()];
    await one.send('PUT', '/cart/5', { quantity: 1 });
    const { id } = (await one.buy()).body;
    await two.send('PUT', '/cart/5', { quantity: 1 });
    expect((await two.get<Order[]>('/orders')).body).toEqual([]);
    expect((await two.get(`/orders/${id}`)).status).toBe(404);
    expect((await two.send('POST', `/orders/${id}/cancel`)).status).toBe(404);
  });

  it('brings an account to another device, with the cart picked before signing in', async () => {
    const email = `${crypto.randomUUID()}@example.com`;
    const password = 'long enough';
    const phone = new Visitor();
    await phone.send('PUT', '/cart/1', { quantity: 1 });
    const registered = await phone.send<SessionInfo>('POST', '/account/register', {
      name: 'Mona',
      email,
      password,
    });
    expect([registered.status, registered.body.account?.email]).toEqual([201, email]);

    const laptop = new Visitor();
    await laptop.send('PUT', '/cart/2', { quantity: 1 });
    const planted = laptop.cookie;
    const wrong = await laptop.send('POST', '/account/login', { email, password: 'wrong' });
    expect(wrong.status).toBe(401);
    const right = { email: email.toUpperCase(), password };
    expect((await laptop.send('POST', '/account/login', right)).status).toBe(200);
    expect(laptop.cookie).not.toBe(planted);
    const cart = (await laptop.get<Cart>('/cart')).body.lines.map(({ product }) => product.id);
    expect(cart.sort()).toEqual([1, 2]);

    const taken = await new Visitor().send('POST', '/account/register', {
      name: 'Other',
      email,
      password,
    });
    expect(taken.status).toBe(409);

    const signedIn = laptop.cookie;
    await laptop.send('POST', '/account/logout');
    laptop.cookie = signedIn;
    expect((await laptop.get<SessionInfo>('/session')).body.account).toBeNull();
  });

  it('saves addresses and wishes', async () => {
    const visitor = new Visitor();
    const address = {
      label: 'البيت',
      name: 'Mona',
      phone: '0100 000 0000',
      address: '1 Example Street',
      city: 'Cairo',
    };
    const { body } = await visitor.send<Address>('POST', '/addresses', address);
    const changed = { ...address, label: 'الشغل' };
    await visitor.send('PUT', `/addresses/${body.id}`, changed);
    expect((await visitor.get<Address[]>('/addresses')).body).toEqual([
      { id: body.id, ...changed },
    ]);
    const stranger = await new Visitor().send('PUT', `/addresses/${body.id}`, changed);
    expect(stranger.status).toBe(404);

    await visitor.send('PUT', '/wishlist/7');
    expect((await visitor.get<object[]>('/wishlist')).body).toMatchObject([{ id: 7 }]);
    await visitor.send('DELETE', '/wishlist/7');
    expect((await visitor.get<object[]>('/wishlist')).body).toEqual([]);
  });

  it('forgets everything on request', async () => {
    const visitor = new Visitor();
    await visitor.send('PUT', '/cart/1', { quantity: 1 });
    await visitor.buy();
    const old = visitor.cookie;
    expect((await visitor.send('DELETE', '/session')).status).toBe(204);
    visitor.cookie = old;
    expect((await visitor.get<Order[]>('/orders')).body).toEqual([]);
    expect((await new Visitor().get<ProductPage>('/products?limit=1')).body.total).toBe(194);
  });
});

describe('protection', () => {
  it('refuses other sites, and bodies that are not JSON', async () => {
    const visitor = new Visitor();
    const crossSite = { 'Sec-Fetch-Site': 'cross-site' };
    const forged = await visitor.send('PUT', '/cart/1', { quantity: 1 }, crossSite);
    expect(forged.status).toBe(403);
    const plain = { 'Content-Type': 'text/plain' };
    expect((await visitor.send('PUT', '/cart/1', { quantity: 1 }, plain)).status).toBe(415);
  });

  it('hides the cookie from scripts, and is never cached', async () => {
    const { headers } = await new Visitor().send('PUT', '/cart/1', { quantity: 1 });
    expect(headers.get('Set-Cookie')).toMatch(/HttpOnly.*SameSite=Lax/);
    expect(headers.get('Cache-Control')).toBe('private, no-store');
  });

  it('slows down password guessing', async () => {
    const visitor = new Visitor();
    const statuses: number[] = [];
    for (let attempt = 0; attempt < 12; attempt++) {
      const guess = { username: 'admin', password: String(attempt) };
      statuses.push((await visitor.send('POST', '/admin/login', guess)).status);
    }
    expect(statuses[0]).toBe(401);
    expect(statuses.at(-1)).toBe(429);
  });
});
