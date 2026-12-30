import { test as base, expect, Page } from '@playwright/test';
import { mockPhotos } from './api';

interface Options {
  language: 'en' | 'ar';
  theme: 'light' | 'dark';
  /** For tests that attack the page: the browser reports what it blocked. */
  expectsBlocking: boolean;
}

/** Any page error or blocked request fails a test, unless it expects some. */
export const test = base.extend<Options>({
  language: ['en', { option: true }],
  theme: ['light', { option: true }],
  expectsBlocking: [false, { option: true }],

  storageState: ({ baseURL, language, theme }, use) =>
    use({
      cookies: [],
      origins: [
        {
          origin: baseURL ?? '',
          localStorage: [
            { name: 'halden.language', value: language },
            { name: 'halden.theme', value: theme },
          ],
        },
      ],
    }),

  context: async ({ context, expectsBlocking }, use) => {
    // Every test counts as another visitor, so they do not use up each other's requests.
    const part = () => Math.floor(Math.random() * 250) + 1;
    await context.setExtraHTTPHeaders({
      'CF-Connecting-IP': `10.${part()}.${part()}.${part()}`,
    });
    const problems: string[] = [];
    context.on('weberror', (error) => problems.push(error.error().message));
    context.on('console', (message) => {
      // The browser logs every refusal, such as a wrong password or an unknown product.
      if (message.type() !== 'error' || /status of 4\d\d/.test(message.text())) return;
      // Its model is not on this computer, and the page says so.
      if (message.location().url.endsWith('/api/assistant')) return;
      problems.push(message.text());
    });
    await use(context);
    if (!expectsBlocking) expect(problems).toEqual([]);
  },

  page: async ({ page }, use) => {
    await mockPhotos(page);
    await use(page);
  },
});

export { expect };

/** As the demo admin, or as the demo staff with its own button. */
export async function signIn(page: Page, path = '/admin/dashboard'): Promise<void> {
  await page.goto(`/login?returnUrl=${encodeURIComponent(path)}`);
  await page.locator('app-login button.btn-primary').click();
  await page.waitForURL(`**${path}`);
}

const ADDRESS = {
  'Full name': 'أحمد علي',
  Email: 'ahmed@example.com',
  Phone: '+20 100 123 4567',
  'Street address': '1 Example Street',
  City: 'Cairo',
};

/** From the product page to the last step of the checkout. */
export async function reachReview(page: Page, product = 100): Promise<void> {
  await page.goto(`/shop/product/${product}`);
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('dialog').getByRole('link', { name: 'Checkout' }).click();
  for (const [label, value] of Object.entries(ADDRESS)) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  for (const next of ['Shipping', 'Payment', 'Review']) {
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: next, exact: true })).toBeVisible();
  }
}

export async function placeOrder(page: Page): Promise<string> {
  await reachReview(page);
  await page.getByRole('button', { name: 'Place demo order' }).click();
  await page.waitForURL('**/shop/orders/HLD-*');
  return page.url().split('/').at(-1) ?? '';
}
