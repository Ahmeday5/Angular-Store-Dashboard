import { readFile } from 'node:fs/promises';
import { mockPhotos } from './support/api';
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
  await mockPhotos(shop);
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
  await expect(page.locator('app-order-timeline')).toContainText('Cancelled');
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
  await expect(page.locator('tbody tr')).toHaveCount(Math.min(Number(count), 10));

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

test('adds a product with a picture, changes it and deletes it', async ({ page }) => {
  await signIn(page, '/admin/products');
  await page.getByRole('link', { name: 'Add product' }).click();
  await page.getByRole('button', { name: 'Add product' }).click();
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
  await expect(page.getByText('Add at least one picture.')).toBeVisible();

  await page.getByLabel('Name', { exact: true }).fill('Oak shelf');
  await page.getByLabel('Description').fill('Three boards of solid oak.');
  await page.getByLabel('Category').selectOption('furniture');
  await page.getByLabel('Price ($)').fill('80');
  await page.getByLabel('Discount (%)').fill('20');
  await page.getByRole('spinbutton', { name: 'Stock' }).fill('7');
  await page.getByLabel('Choose or drop pictures').setInputFiles('public/og-image.png');
  await expect(page.getByRole('img', { name: 'Picture 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Add product' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oak shelf');
  const id = page.url().split('/').at(-1);

  await page.goto(`/shop/product/${id}`);
  await expect(page.locator('.info app-price')).toContainText('$80.00');
  await expect(page.locator('.info app-price')).toContainText('$100.00');
  // Made smaller before it was sent.
  const photo = page.getByRole('img', { name: 'Oak shelf' });
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1000);

  await page.goto(`/admin/products/${id}/edit`);
  await page.getByLabel('Price ($)').fill('60');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oak shelf');
  await expect(page.locator('app-price').first()).toContainText('$60.00');

  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page).toHaveURL(/\/admin\/products$/);
  await page.goto(`/shop/product/${id}`);
  await expect(page.getByText('Product not found')).toBeVisible();
});

test('prints an invoice for a sample order', async ({ page }) => {
  await signIn(page, '/admin/orders');
  await page
    .getByRole('link', { name: /^Open HLD-/ })
    .first()
    .click();
  await page.getByRole('link', { name: 'Invoice' }).click();
  await expect(page.locator('app-invoice')).toContainText(/INV-/);
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeHidden();
  await expect(page.locator('app-invoice article')).toBeVisible();
});

test('staff handle orders and customers, and nothing else', async ({ page }) => {
  await page.goto('/admin/coupons');
  await page.getByRole('button', { name: /^Or as staff/ }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
  const sections = page.getByRole('navigation', { name: 'Admin sections' });
  await expect(sections.getByRole('link', { name: 'Customers' })).toBeVisible();
  await expect(sections.getByRole('link', { name: 'Coupons' })).toBeHidden();
  await expect(sections.getByRole('link', { name: 'Overview' })).toBeHidden();

  await page.goto('/admin/products/new');
  await expect(page).toHaveURL(/\/admin\/orders$/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/orders$/);

  await page.getByLabel('Status').selectOption('pending');
  await page
    .getByRole('link', { name: /^Open HLD-/ })
    .first()
    .click();
  await expect(page.getByRole('button', { name: 'Mark as shipped' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel order' })).toBeHidden();
});

test('finds a customer and opens their orders', async ({ page }) => {
  await signIn(page, '/admin/customers');
  await page.getByLabel('Sort by').selectOption('spent');
  await expect(page).toHaveURL(/sort=spent/);
  const first = page.locator('tbody tr').first();
  const email = (await first.locator('.small').innerText()).trim();
  await page.getByRole('searchbox', { name: 'Search customers' }).fill(email);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: /^Open / }).click();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText(email);
  await panel.getByRole('link', { name: /^HLD-/ }).first().click();
  await expect(page.locator('app-customer-details')).toContainText(email);
});

test('a new coupon works at checkout until it is paused', async ({ page }) => {
  await signIn(page, '/admin/coupons');
  await page.getByRole('button', { name: 'Add coupon' }).click();
  const form = page.getByRole('dialog');
  await form.getByRole('button', { name: 'Add coupon' }).click();
  await expect(form.getByLabel('Code')).toBeFocused();
  await expect(form.getByText('Enter a whole number from 1 to 100.')).toBeVisible();

  await form.getByLabel('Code').fill('spring25');
  await form.getByLabel('Percent (%)').fill('25');
  await form.getByRole('button', { name: 'Add coupon' }).click();
  const row = page.getByRole('row', { name: /SPRING25/ });
  await expect(row).toContainText('25% off');
  await expect(row).toContainText('Active');

  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.goto('/shop/cart');
  await page.getByLabel('Coupon code').fill('SPRING25');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('app-cart-totals')).toContainText('-$32.50');

  await page.goto('/admin/coupons');
  await row.getByRole('switch').click();
  await expect(row).toContainText('Paused');
  await page.goto('/shop/cart');
  await page.getByLabel('Coupon code').fill('SPRING25');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('app-coupon-field')).toContainText('There is no such coupon.');
});

test('changes several orders at once, and exports what the filter shows', async ({ page }) => {
  await signIn(page, '/admin/orders?status=pending');
  const rows = page.locator('tbody tr');
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  await rows.nth(0).getByRole('checkbox').check();
  await rows.nth(1).getByRole('checkbox').check();
  await expect(page.getByText('Selected: 2 orders')).toBeVisible();

  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export for Excel' }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toMatch(/^orders-\d{4}-\d\d-\d\d\.csv$/);
  const lines = (await readFile(await file.path(), 'utf8')).split('\r\n');
  expect(lines[0]).toContain('Order,Date,Customer');
  expect(lines).toHaveLength(before + 1);
  expect(lines.slice(1).every((line) => line.includes('Pending'))).toBe(true);

  await page.getByRole('button', { name: 'Mark as shipped' }).click();
  await expect(page.getByText('2 orders: Shipped')).toBeVisible();
  await expect(rows).toHaveCount(before - 2);
  await expect(page.getByText(/^Selected:/)).toBeHidden();
});

test('moves an order by dragging it to the next column', async ({ page }) => {
  await signIn(page, '/admin/orders/board');
  const column = (name: string) => page.getByRole('region', { name });
  const card = column('Pending').getByRole('listitem').first();
  const id = await card.getByRole('link').innerText();
  const drag = async (to: string) => {
    const [from, target] = [await card.boundingBox(), await column(to).boundingBox()];
    if (!from || !target) throw new Error('The board is not on screen');
    await page.mouse.move(from.x + 40, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y + from.height / 2, { steps: 4 });
    await page.mouse.move(target.x + target.width / 2, target.y + 150, { steps: 12 });
    await page.mouse.up();
  };

  // Delivered comes after shipped, so the card goes back.
  await drag('Delivered');
  await expect(column('Pending').getByRole('link', { name: id })).toBeVisible();
  await drag('Shipped');
  await expect(page.getByText(`${id}: Shipped`)).toBeVisible();
  await expect(column('Shipped').getByRole('link', { name: id })).toBeVisible();
  await page.reload();
  await expect(column('Shipped').getByRole('link', { name: id })).toBeVisible();
});

test('reports on dates of your own', async ({ page }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Custom' }).click();
  const [from, to] = [page.getByLabel('From'), page.getByLabel('To', { exact: true })];
  const last = await to.inputValue();
  const day = new Date(`${last}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - 4);
  await from.fill(day.toISOString().slice(0, 10));
  await expect(page).toHaveURL(/from=.+&to=/);
  await page.getByText('Show as a table').click();
  await expect(page.locator('app-sales-chart tbody tr')).toHaveCount(5);
  await expect(page.getByRole('heading', { name: 'Sales by category' })).toBeVisible();

  await from.fill('2020-01-01');
  await expect(page.getByText('Pick two dates in order, up to a year apart.')).toBeVisible();
  await page.goto(`/admin/dashboard?from=${last}&to=${last}`);
  await expect(page.locator('app-sales-chart path').last()).toHaveAttribute('d', /^M0 /);
});
