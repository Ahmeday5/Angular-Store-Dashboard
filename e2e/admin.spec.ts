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
