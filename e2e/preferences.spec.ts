import { expect, signIn, test } from './support/test';

test('switches to Arabic, right to left, and remembers it', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'التبديل إلى العربية' }).click();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('link', { name: 'الأقسام', exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(html).toHaveAttribute('lang', 'ar');
  await signIn(page);
  await expect(page.getByRole('heading', { name: 'نظرة عامة' })).toBeVisible();
});

test('switches the theme and remembers it in the admin area', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-bs-theme', 'dark');
  await signIn(page);
  await expect(page.getByRole('button', { name: 'Use light theme' })).toBeVisible();
});

test('takes on a brand color, and restores it before the first paint', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Appearance and language' }).click();
  await page.getByRole('button', { name: 'Plum' }).click();
  const brand = () =>
    page.evaluate(() => document.documentElement.style.getPropertyValue('--app-brand'));
  const plum = await brand();
  expect(plum).toMatch(/^#[0-9a-f]{6}$/);
  await page.reload({ waitUntil: 'commit' });
  await expect.poll(brand).toBe(plum);
  await page.getByRole('button', { name: 'Appearance and language' }).click();
  await page.getByRole('button', { name: 'Reset to default' }).click();
  await expect.poll(brand).toBe('#0f5c4a');
});

for (const language of ['en', 'ar'] as const) {
  test.describe(`small screens in ${language}`, () => {
    test.use({ language });

    test('nothing overflows', async ({ page }) => {
      await signIn(page);
      for (const width of [360, 768]) {
        await page.setViewportSize({ width, height: 780 });
        for (const path of [
          '/shop',
          '/shop/products',
          '/shop/product/100',
          '/shop/categories',
          '/admin/dashboard',
          '/admin/orders',
          '/admin/products/100',
        ]) {
          await page.goto(path);
          await expect(page.locator('h1')).toBeVisible();
          const extra = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          );
          expect(extra, `${path} at ${width}px`).toBeLessThanOrEqual(0);
        }
      }
    });
  });
}

test('works without motion when the visitor prefers that', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await signIn(page);
  await expect(page.locator('app-kpi-card').first()).toContainText('$');
  await expect(page.locator('#splash')).toHaveCount(0);
});
