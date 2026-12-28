import { mockApi, SHOPPER } from './support/api';
import { expect, signIn, test } from './support/test';

const SCRIPT = '<img src=x onerror="window.hacked=true"><script>window.hacked=true</script>';

test('sends the security headers', async ({ request }) => {
  const headers = (await request.get('/shop')).headers();
  expect(headers['content-security-policy']).toContain("script-src 'self';");
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['strict-transport-security']).toBeTruthy();
});

test.describe('attacks', () => {
  test.use({ expectsBlocking: true });

  test('the browser refuses inline scripts and unknown hosts', async ({ page }) => {
    await page.goto('/shop');
    const blocked = await page.evaluate(async () => {
      const seen: string[] = [];
      document.addEventListener('securitypolicyviolation', (event) => {
        seen.push(event.effectiveDirective);
        event.stopPropagation();
      });
      const button = document.createElement('button');
      try {
        button.setAttribute('onclick', 'window.hacked = true');
        button.click();
      } catch {
        seen.push('script-src-attr');
      }
      await fetch('https://evil.example/steal').catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 200));
      return seen;
    });
    expect(blocked).toContain('connect-src');
    expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  });

  test('survives saved data that was tampered with', async ({ page }) => {
    await page.goto('/shop');
    await page.evaluate((script) => {
      const product = {
        id: 1,
        title: script,
        category: 'beauty',
        price: 10,
        discountPercentage: 0,
        rating: 4,
        stock: 5,
        thumbnail: 'javascript:window.hacked=true',
      };
      localStorage.setItem(
        'halden.cart',
        JSON.stringify([
          { product, quantity: 2 },
          { product: { ...product, id: 2, price: -999 }, quantity: 1 },
          { product, quantity: 1e9 },
        ]),
      );
      localStorage.setItem('halden.wishlist', '{broken');
      localStorage.setItem('halden.orders', '[{"id":"HLD-FAKE"}]');
      localStorage.setItem('halden.brand', 'red;} body{display:none');
      localStorage.setItem('halden.theme', '"><script>');
      localStorage.setItem('halden.language', '../../secret');
    }, SCRIPT);
    await page.goto('/shop/cart');
    await expect(page.locator('app-product-line')).toHaveCount(1);
    await expect(page.locator('app-money-summary')).toContainText('$20.00');
    await page.goto('/shop/orders');
    await expect(page.getByText('No orders yet')).toBeVisible();
    expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
  });
});

test('shows markup from the API, the address and forms as plain text', async ({ page }) => {
  await mockApi(page, { title: SCRIPT, description: SCRIPT, brand: SCRIPT });
  await page.goto('/shop/product/100');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(SCRIPT);
  await page.goto(
    `/shop/products?q=${encodeURIComponent(SCRIPT)}&category=${encodeURIComponent(SCRIPT)}`,
  );
  await expect(page.locator('h1')).toBeVisible();
  await page.goto('/shop');
  await expect(page.locator('app-product-card').first()).toContainText('<script>');
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test('keeps the admin area closed without a valid admin session', async ({ page }) => {
  for (const path of ['/admin', '/admin/orders', '/admin/products/100']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?returnUrl=/);
  }
  for (const session of [
    '{"name":"Eve","expiresAt":1}',
    '{"name":"Eve"}',
    '{"name":"Eve","expiresAt":"9999999999999"}',
    'true',
  ]) {
    await page.evaluate((value) => sessionStorage.setItem('halden.session', value), session);
    await page.goto('/admin/orders');
    await expect(page).toHaveURL(/\/login\?returnUrl=/);
  }
});

test('refuses wrong passwords and accounts that are not admins', async ({ page }) => {
  await page.goto('/login');
  const submit = page.getByRole('button', { name: 'Sign in', exact: true });
  await submit.click();
  await expect(page.getByText('Enter a username and password.')).toBeVisible();
  await expect(page.getByLabel('Username')).toHaveAttribute('aria-invalid', 'true');
  await page.getByLabel('Username').fill("' OR 1=1 --");
  await page.getByLabel('Password', { exact: true }).fill('x');
  await submit.click();
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await expect(page.getByText('Wrong username or password.')).toBeVisible();
  await page.getByLabel('Username').fill(SHOPPER.username);
  await page.getByLabel('Password', { exact: true }).fill(SHOPPER.password);
  await submit.click();
  await expect(page.getByText('does not have access')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

for (const target of [
  'https://evil.example',
  '//evil.example',
  '/\\evil.example',
  'javascript:alert(1)',
]) {
  test(`does not follow returnUrl=${target} after signing in`, async ({ page }) => {
    await page.goto(`/login?returnUrl=${encodeURIComponent(target)}`);
    await page.getByRole('button', { name: 'Sign in as demo admin' }).click();
    await page.waitForURL('**/admin/dashboard');
    expect(new URL(page.url()).hostname).toBe('localhost');
  });
}

test('signing out closes the admin area', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Profile menu' }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/login\?returnUrl=/);
});
