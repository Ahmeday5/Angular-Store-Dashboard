import { expect, test } from './support/test';

// The browser logs every request that fails without a connection.
test.use({ serviceWorkers: 'allow', expectsBlocking: true });

test('opens without a connection once it has been visited', async ({ page, context }) => {
  await page.goto('/shop/products');
  // The first visit also downloads the offline copy, which slows it down.
  await expect(page.locator('app-product-card').first()).toBeVisible({ timeout: 15_000 });
  // The worker is ready once it has kept the whole app.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  // This visit goes through the worker, which keeps the products too.
  await page.reload();
  await expect(page.locator('app-product-card').first()).toBeVisible();

  await context.setOffline(true);
  await page.goto('/shop/products');
  await expect(page.locator('app-product-card').first()).toBeVisible();
  await page.goto('/shop/orders');
  await expect(page.getByText('Could not reach the server.')).toBeVisible();
});

test('can be installed', async ({ page }) => {
  await page.goto('/shop');
  const address = await page.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await (await page.request.get(`/${address}`)).json();
  expect(manifest).toMatchObject({ name: 'Halden', start_url: '/shop', display: 'standalone' });
  for (const { src } of manifest.icons) {
    expect((await page.request.get(src)).headers()['content-type']).toBe('image/png');
  }
});
