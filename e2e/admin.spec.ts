import { mockApi } from './support/api';
import { expect, placeOrder, signIn, test } from './support/test';

test('shows sales figures that change with the period', async ({ page }) => {
  await signIn(page);
  const revenue = page.locator('app-kpi-card').first();
  await expect(revenue).toContainText(/\$[\d,]+\.\d\d/);
  const line = page.locator('app-sales-chart path').last();
  await expect(line).toHaveAttribute('d', /^M/);
  await page.getByRole('button', { name: '7 days' }).click();
  await expect(page.getByText('Sales for the last 7 days')).toBeVisible();
  await page.getByText('Show as a table').click();
  await expect(page.locator('app-sales-chart tbody tr')).toHaveCount(7);
});

test('announces an order placed in another tab, and shares its status', async ({
  page,
  context,
}) => {
  await signIn(page);
  await expect(page.locator('app-recent-orders')).toBeVisible();

  const shop = await context.newPage();
  await mockApi(shop);
  const id = await placeOrder(shop);

  await page.bringToFront();
  await expect(page.getByText(`New order ${id}, $129.99`)).toBeVisible();
  await expect(page.locator('app-recent-orders li').first()).toContainText(id);
  await page.getByRole('link', { name: 'View order' }).click();
  await page.getByRole('button', { name: 'Mark as shipped' }).click();
  await shop.bringToFront();
  await expect(shop.locator('app-order-status-badge')).toContainText('Shipped');
});

test('cancels an order only after confirming', async ({ page }) => {
  await signIn(page, '/admin/orders');
  await page.getByLabel('Status').selectOption('pending');
  await page
    .getByRole('link', { name: /^Open HLD-/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('app-order-status-badge')).toContainText('Cancelled');
  await page.reload();
  await expect(page.locator('app-order-status-badge')).toContainText('Cancelled');
  await expect(page.getByRole('button', { name: 'Mark as shipped' })).toBeHidden();
});

test('finds pages, orders and products with Ctrl+K', async ({ page }) => {
  await signIn(page);
  await page.keyboard.press('Control+k');
  const field = page.getByRole('combobox', { name: /^Search pages/ });
  await expect(field).toBeFocused();
  await field.fill('airpods');
  await expect(page.getByRole('option').first()).toContainText('Airpods');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/admin\/products\/\d+$/);

  await page.keyboard.press('Control+k');
  await field.fill('zzzz');
  await expect(page.getByText('Nothing matches “zzzz”')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(field).toBeHidden();
});

test('pages through orders with links, a page field and a page size', async ({ page }) => {
  await signIn(page, '/admin/orders');
  const pages = page.getByRole('navigation', { name: 'Pagination' });
  const rows = page.locator('tbody tr');
  await expect(rows).toHaveCount(10);

  await pages.getByRole('link', { name: 'Page 3' }).click();
  await expect(page).toHaveURL(/page=3/);
  await expect(pages.getByText(/Showing 21 to 30 of/)).toBeVisible();
  await expect(pages.locator('[aria-current=page]')).toHaveText(/3/);

  await pages.getByLabel('Page', { exact: true }).fill('9999');
  await page.keyboard.press('Enter');
  await expect(pages.getByRole('link', { name: 'Next page' })).toHaveCount(0);

  await page.goto('/admin/orders?page=3');
  await pages.getByLabel('Per page').selectOption('25');
  await expect(rows).toHaveCount(25);
  // Row 21 was first on screen, and it is on the first page of 25.
  await expect(pages.getByText(/Showing 1 to 25 of/)).toBeVisible();

  await page.goto('/admin/orders?page=-4&size=100000');
  await expect(rows).toHaveCount(10);
});

test('the sidebar counts orders, filters them, and opens while collapsed', async ({ page }) => {
  await signIn(page);
  const sidebar = page.locator('app-admin-sidebar');
  await sidebar.getByRole('button', { name: 'Orders shortcuts' }).click();
  const pending = sidebar.getByRole('link', { name: /^Pending \d+$/ });
  const count = (await pending.innerText()).match(/\d+/)?.[0];
  await pending.click();
  await expect(page).toHaveURL(/\/admin\/orders\?status=pending/);
  await expect(page.locator('tbody tr')).toHaveCount(Number(count));

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await expect(sidebar).toHaveClass(/compact/);
  await sidebar.hover();
  await expect(sidebar).not.toHaveClass(/compact/);
  await page.mouse.move(900, 400);
  await expect(sidebar).toHaveClass(/compact/);
});

for (const language of ['en', 'ar'] as const) {
  test.describe(`sidebar edge, ${language}`, () => {
    test.use({ language });

    test('resizes the page, collapses to icons, and is remembered', async ({ page }) => {
      await signIn(page);
      const sidebar = page.locator('#admin-sidebar');
      const content = page.locator('.content');
      const edge = page.getByRole('separator');
      const size = async (part: typeof sidebar) =>
        part.evaluate((element) => Math.round(element.getBoundingClientRect().width));
      const screen = await page.evaluate(() => document.documentElement.clientWidth);
      /** Pixels from the side the sidebar is on. */
      const x = (distance: number) => (language === 'ar' ? screen - distance : distance);
      const drag = async (from: number, to: number) => {
        await page.mouse.move(x(from), 300);
        await page.mouse.down();
        await page.mouse.move(x(to), 320, { steps: 8 });
        await page.mouse.up();
      };

      // Waits for the page transition after signing in, which covers the page.
      await edge.hover();
      await drag(264, 340);
      await expect.poll(() => size(sidebar)).toBe(340);
      await expect.poll(() => size(content)).toBe(screen - 340);

      // The pointer ends over the bar, which must not open it again.
      await drag(340, 30);
      await expect.poll(() => size(sidebar)).toBe(64);
      await expect.poll(() => size(content)).toBe(screen - 64);
      await expect(page.locator('app-admin-sidebar')).toHaveClass(/compact/);

      await page.reload();
      await expect.poll(() => size(sidebar)).toBe(64);
      await edge.dblclick();
      await expect.poll(() => size(content)).toBe(screen - 340);

      await edge.press(language === 'ar' ? 'ArrowRight' : 'ArrowLeft');
      await expect.poll(() => size(sidebar)).toBe(324);
    });
  });
}
