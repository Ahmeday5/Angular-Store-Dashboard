import { Order, Quote } from '../../../contract/api';

export const API = 'http://127.0.0.1:8799/api';

export interface Answer<T> {
  status: number;
  body: T;
  headers: Headers;
}

/** One browser: keeps its cookie, and has an address of its own for the rate limits. */
export class Visitor {
  cookie = '';
  private readonly address = Array.from({ length: 4 }, () => Math.floor(Math.random() * 255)).join(
    '.',
  );

  get<T>(path: string): Promise<Answer<T>> {
    return this.send<T>('GET', path);
  }

  async send<T>(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Answer<T>> {
    const raw = body instanceof Uint8Array;
    const response = await fetch(API + path, {
      method,
      headers: {
        'CF-Connecting-IP': this.address,
        ...(this.cookie && { Cookie: this.cookie }),
        ...(body !== undefined && !raw && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      ...(body !== undefined && { body: raw ? new Uint8Array(body) : JSON.stringify(body) }),
    });
    const cookie = response.headers.get('Set-Cookie');
    // Two values would be joined by a comma, and every answer should set one at most.
    if (cookie?.split('halden_session=').length !== 2 && cookie) throw new Error(cookie);
    if (cookie) this.cookie = cookie.includes('Max-Age=0') ? '' : cookie.split(';')[0];
    const text = await response.text();
    const isJson = response.headers.get('Content-Type')?.includes('json');
    return {
      status: response.status,
      body: (isJson ? JSON.parse(text) : text) as T,
      headers: response.headers,
    };
  }

  signIn(username: 'admin' | 'staff' = 'admin'): Promise<Answer<unknown>> {
    return this.send('POST', '/admin/login', { username, password: `demo-${username}` });
  }

  /** Buys what is in the cart. */
  async buy(options: Record<string, unknown> = {}): Promise<Answer<Order>> {
    const { couponCode = null, shippingMethod = 'standard', ...rest } = options;
    const choices = { couponCode, shippingMethod };
    const quote = await this.send<Quote>('POST', '/checkout/quote', choices);
    return this.send<Order>('POST', '/orders', {
      ...choices,
      requestId: crypto.randomUUID(),
      paymentMethod: 'cash',
      expectedTotal: quote.body.total,
      customer: {
        name: 'Mona Adel',
        email: 'Mona@Example.com',
        phone: '+20 100 000 0000',
        address: '1 Example Street',
        city: 'Cairo',
      },
      ...rest,
    });
  }
}
