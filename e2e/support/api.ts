import { Page, Route } from '@playwright/test';
import catalogue from '../fixtures/products.json' with { type: 'json' };

type FixtureProduct = (typeof catalogue)[number];

export const ADMIN = { username: 'emilys', password: 'emilyspass' };
export const SHOPPER = { username: 'oliviaw', password: 'oliviawpass' };

/** Stands in for DummyJSON, so tests do not depend on its uptime or its data. */
export async function mockApi(page: Page, changes: Partial<FixtureProduct> = {}): Promise<void> {
  const products = catalogue.map((product) => ({ ...product, ...changes }));

  await page.route('https://cdn.dummyjson.com/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle cx="4" cy="4" r="4"/></svg>',
    }),
  );
  await page.route('https://dummyjson.com/**', (route) => {
    const url = new URL(route.request().url());
    const [resource, id, category] = url.pathname.split('/').filter(Boolean);
    if (resource === 'auth') return answerAuth(route, id);
    if (id === 'categories') {
      const slugs = [...new Set(products.map((product) => product.category))];
      return json(
        route,
        slugs.map((slug) => ({ slug, name: slug, url: '' })),
      );
    }
    if (id && !Number.isNaN(Number(id))) {
      const product = products.find((item) => item.id === Number(id));
      return product ? json(route, product) : json(route, { message: 'Not found' }, 404);
    }
    let matches = products;
    if (id === 'search') {
      const term = url.searchParams.get('q')?.toLowerCase() ?? '';
      matches = products.filter(({ title }) => title.toLowerCase().includes(term));
    } else if (id === 'category') {
      matches = products.filter((product) => product.category === category);
    }
    return json(route, pageOf(matches, url.searchParams));
  });
}

function pageOf(matches: FixtureProduct[], params: URLSearchParams) {
  const skip = Number(params.get('skip'));
  const limit = Number(params.get('limit')) || matches.length;
  const sortBy = params.get('sortBy') as 'price' | 'rating' | null;
  const direction = params.get('order') === 'desc' ? -1 : 1;
  const sorted = sortBy
    ? [...matches].sort((a, b) => (Number(a[sortBy]) - Number(b[sortBy])) * direction)
    : matches;
  return { products: sorted.slice(skip, skip + limit), total: matches.length, skip, limit };
}

function answerAuth(route: Route, action: string): Promise<void> {
  const request = route.request();
  if (action === 'login' && request.method() === 'POST') {
    const { username, password } = request.postDataJSON() as typeof ADMIN;
    const known = [ADMIN, SHOPPER].some(
      (user) => user.username === username && user.password === password,
    );
    return known
      ? json(route, { accessToken: username })
      : json(route, { message: 'Invalid credentials' }, 400);
  }
  if (action === 'me') {
    const isAdmin = request.headers()['authorization'] === `Bearer ${ADMIN.username}`;
    return json(route, {
      firstName: isAdmin ? 'Emily' : 'Olivia',
      lastName: 'Johnson',
      role: isAdmin ? 'admin' : 'user',
    });
  }
  return route.fulfill({ status: 204, headers: CORS });
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
};

function json(route: Route, body: unknown, status = 200): Promise<void> {
  // The browser asks for permission before sending JSON to another site.
  if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
  return route.fulfill({ status, json: body, headers: CORS });
}
