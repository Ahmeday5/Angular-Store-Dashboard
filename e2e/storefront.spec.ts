import { expect, placeOrder, test } from './support/test';

test('changes the quantity on the card itself', async ({ page }) => {
  await page.goto('/shop/products');
  const card = page.locator('app-product-card').first();
  const cart = page.locator('app-count-link[appcarttarget] a');

  await card.getByRole('button', { name: /^Add .+ to cart$/ }).click();
  await expect(card.locator('output')).toHaveText('1');
  await card.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(card.locator('output')).toHaveText('2');
  await expect(cart).toHaveAccessibleName('Cart, 2 items');

  await card.getByRole('button', { name: 'Decrease quantity' }).click();
  await card.getByRole('button', { name: 'Remove from cart' }).click();
  await expect(card.getByRole('button', { name: /^Add .+ to cart$/ })).toBeVisible();
  await expect(cart).toHaveAccessibleName('Cart, 0 items');
});

test('filters, sorts and searches products through the address', async ({ page }) => {
  await page.goto('/shop/products?category=smartphones');
  await expect(page.locator('app-product-card')).toHaveCount(4);
  await page.goto('/shop/products?sort=price-asc');
  await expect(page.locator('app-product-card').first()).toContainText('$1.99');
  await page.getByRole('searchbox', { name: 'Search products' }).first().fill('airpods');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/q=airpods/);
  await expect(page.locator('app-product-card').first()).toContainText('Airpods');
});

test('checks the delivery details before ordering', async ({ page }) => {
  await page.goto('/shop/checkout');
  await expect(page).toHaveURL(/\/shop\/cart$/);

  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await page.goto('/shop/checkout');
  await page.getByRole('button', { name: 'Place demo order' }).click();
  await expect(page.locator('.invalid-feedback')).toHaveCount(5);
  await expect(page.getByLabel('Full name')).toBeFocused();
  await page.getByLabel('Email').fill('not an email');
  await page.getByLabel('Phone').fill('12');
  await expect(page.locator('.invalid-feedback')).toHaveCount(5);
});

test('places an order that survives a reload and empties the cart', async ({ page }) => {
  const id = await placeOrder(page);
  await expect(page.locator('.thanks')).toBeVisible();
  await expect(page.locator('app-money-summary')).toContainText('$129.99');
  await page.reload();
  await expect(page.getByText('أحمد علي')).toBeVisible();
  await expect(page.locator('.thanks')).toBeHidden();
  await expect(page.locator('app-count-link[appcarttarget] a')).toHaveAccessibleName(
    'Cart, 0 items',
  );
  await page.goto('/shop/orders');
  await expect(page.getByText(id)).toBeVisible();
});

test('keeps the wishlist and moves it to the cart', async ({ page }) => {
  await page.goto('/shop/products');
  await page.locator('app-product-card .heart').first().click();
  await page.goto('/shop/wishlist');
  await page.getByRole('button', { name: 'Move to cart' }).click();
  await expect(page.locator('app-count-link[appcarttarget] a')).toHaveAccessibleName(
    'Cart, 1 item',
  );
});

test('explains unknown pages, products and orders', async ({ page }) => {
  await page.goto('/no/such/page');
  await expect(page.getByText('404')).toBeVisible();
  await page.goto('/shop/product/99999');
  await expect(page.getByText('Product not found')).toBeVisible();
  await page.goto('/shop/orders/NOPE');
  await expect(page.getByText('Order not found')).toBeVisible();
});

test('offers a retry when the product service is down', async ({ page }) => {
  let down = true;
  await page.route('https://dummyjson.com/products?**', (route) =>
    down ? route.fulfill({ status: 404, json: {} }) : route.fallback(),
  );
  await page.goto('/shop/products');
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  down = false;
  await retry.click();
  await expect(page.locator('app-product-card').first()).toBeVisible();
});
