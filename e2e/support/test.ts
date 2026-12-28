import { test as base, expect, Page } from '@playwright/test';
import { mockApi } from './api';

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
    const problems: string[] = [];
    context.on('weberror', (error) => problems.push(error.error().message));
    context.on('console', (message) => {
      // Refused sign-ins and unknown products are expected to log their status code.
      if (message.type() === 'error' && !/status of 40[04]/.test(message.text())) {
        problems.push(message.text());
      }
    });
    await use(context);
    if (!expectsBlocking) expect(problems).toEqual([]);
  },

  page: async ({ page }, use) => {
    await mockApi(page);
    await use(page);
  },
});

export { expect };

export async function signIn(page: Page, path = '/admin/dashboard'): Promise<void> {
  await page.goto(`/login?returnUrl=${encodeURIComponent(path)}`);
  await page.locator('app-login button.btn-primary').click();
  await page.waitForURL(`**${path}`);
}

export async function placeOrder(page: Page): Promise<string> {
  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await page.getByRole('link', { name: 'Checkout' }).click();
  await page.getByLabel('Full name').fill('أحمد علي');
  await page.getByLabel('Email').fill('ahmed@example.com');
  await page.getByLabel('Phone').fill('+20 100 123 4567');
  await page.getByLabel('Street address').fill('1 Example Street');
  await page.getByLabel('City').fill('Cairo');
  await page.getByRole('button', { name: 'Place demo order' }).click();
  await page.waitForURL('**/shop/orders/HLD-*');
  return page.url().split('/').at(-1) ?? '';
}
