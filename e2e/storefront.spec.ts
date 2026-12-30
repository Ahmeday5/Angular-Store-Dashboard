import { Page } from '@playwright/test';
import { expect, placeOrder, reachReview, test } from './support/test';

const cartIcon = (page: Page) => page.locator('app-count-link[appcarttarget] button');
const cartDrawer = (page: Page) => page.locator('app-cart-drawer dialog');

test('opens the side cart on adding, and changes the quantity on the card', async ({ page }) => {
  await page.goto('/shop/products');
  const card = page.locator('app-product-card').first();

  await card.getByRole('button', { name: /^Add .+ to cart$/ }).click();
  await expect(cartDrawer(page)).toBeVisible();
  await expect(cartDrawer(page)).toContainText('more for free shipping');
  await page.keyboard.press('Escape');
  await expect(cartDrawer(page)).toBeHidden();

  await expect(card.locator('output')).toHaveText('1');
  await card.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(card.locator('output')).toHaveText('2');
  await expect(cartIcon(page)).toHaveAccessibleName('Cart, 2 items');
  await page.reload();
  await expect(cartIcon(page)).toHaveAccessibleName('Cart, 2 items');

  await card.getByRole('button', { name: 'Decrease quantity' }).click();
  await card.getByRole('button', { name: 'Remove from cart' }).click();
  await expect(card.getByRole('button', { name: /^Add .+ to cart$/ })).toBeVisible();
  await expect(cartIcon(page)).toHaveAccessibleName('Cart, 0 items');
});

test('filters and sorts products through the address', async ({ page }) => {
  await page.goto('/shop/products?sort=price-asc');
  await expect(page.locator('app-product-card').first()).toContainText('$0.79');

  await page.goto('/shop/products?category=smartphones');
  await page.getByRole('button', { name: /^Filters/ }).click();
  const drawer = page.locator('app-filter-drawer');
  await drawer.getByLabel('Apple').check();
  await drawer.getByLabel('From', { exact: true }).fill('500');
  await drawer.getByLabel('From', { exact: true }).press('Tab');
  await drawer.getByRole('switch', { name: 'In stock' }).check();
  await expect(page).toHaveURL(/brand=Apple&minPrice=500&inStock=true/);
  await drawer.getByRole('button', { name: /^Show \d+ product/ }).click();

  const cards = page.locator('app-product-card');
  await expect(cards.first()).toContainText('iPhone');
  await page.getByRole('button', { name: 'Remove filter: Apple' }).click();
  await expect(page).not.toHaveURL(/brand/);
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Remove filter: Apple' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/shop\/products$/);
});

test('suggests products while typing, for the keyboard too', async ({ page }) => {
  await page.goto('/shop');
  const field = page.getByRole('combobox', { name: 'Search products' });
  await field.fill('airpods');
  const options = page.getByRole('option');
  await expect(options.first()).toContainText('Airpods');
  await field.press('ArrowDown');
  await expect(options.first()).toHaveAttribute('aria-selected', 'true');
  await field.press('Escape');
  await expect(options.first()).toBeHidden();
  await field.press('Enter');
  await expect(page).toHaveURL(/\/shop\/products\?q=airpods/);

  await field.fill('airpods');
  await expect(options.first()).toBeVisible();
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(page).toHaveURL(/\/shop\/product\/\d+$/);
});

test('shows a quick view, compares products and remembers what was opened', async ({ page }) => {
  await page.goto('/shop/products?category=laptops');
  const cards = page.locator('app-product-card');
  await cards.first().hover();
  await cards
    .first()
    .getByRole('button', { name: /^Quick view/ })
    .click();
  await page.locator('app-quick-view').getByRole('button', { name: 'Close' }).click();

  for (const index of [0, 1]) {
    await cards.nth(index).hover();
    await cards
      .nth(index)
      .getByRole('button', { name: /^Compare / })
      .click();
  }
  await page.getByRole('link', { name: 'Compare', exact: true }).click();
  await expect(page.locator('thead th.product')).toHaveCount(2);
  await page.locator('thead a').first().click();
  await expect(page).toHaveURL(/\/shop\/product\/\d+$/);
  const title = await page.locator('h1').innerText();
  await page.goto('/shop');
  await expect(page.locator('app-recently-viewed')).toContainText(title);
});

test('looks at photos full screen', async ({ page }) => {
  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'View full screen' }).click();
  const viewer = page.locator('app-image-viewer dialog');
  await expect(viewer).toContainText('1 / 3');
  await page.keyboard.press('ArrowRight');
  await expect(viewer).toContainText('2 / 3');
  await viewer.locator('.slide:not([inert])').click();
  await expect(viewer.locator('.slide:not([inert])')).toHaveAccessibleName('Zoom out');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(page.getByRole('button', { name: 'Show image 2 of 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('checks the delivery details before going on', async ({ page }) => {
  await page.goto('/shop/checkout');
  await expect(page).toHaveURL(/\/shop\/cart$/);

  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Add to cart' }).first().click();
  await expect(cartDrawer(page)).toBeVisible();
  // A link to a later step still starts with the address.
  await page.goto('/shop/checkout?step=review');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('.invalid-feedback')).toHaveCount(5);
  await expect(page.getByLabel('Full name')).toBeFocused();
  await page.getByLabel('Email').fill('not an email');
  await page.getByLabel('Phone').fill('12');
  await expect(page.locator('.invalid-feedback')).toHaveCount(5);
});

test('places an order with a coupon, that survives a reload', async ({ page }) => {
  await reachReview(page);
  const totals = page.locator('app-money-summary');
  await expect(totals).toContainText('$129.99');
  await page.getByLabel('Coupon code').fill('nonsense');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByText('There is no such coupon.')).toBeVisible();
  await page.getByLabel('Coupon code').fill('welcome10');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(totals).toContainText('$116.99');

  await page.getByRole('button', { name: 'Place demo order' }).click();
  await expect(page.locator('.thanks')).toBeVisible();
  await expect(totals).toContainText('$116.99');
  await page.reload();
  await expect(page.getByText('أحمد علي')).toBeVisible();
  await expect(page.locator('.thanks')).toBeHidden();
  await expect(cartIcon(page)).toHaveAccessibleName('Cart, 0 items');
});

test('a declined card leaves an order that can still be paid', async ({ page }) => {
  await reachReview(page);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('radio', { name: /^Test card/ }).check();
  await page.getByRole('radio', { name: /^Decline it/ }).check();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Place demo order' }).click();
  await expect(page.getByText('The payment was declined.')).toBeVisible();
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByText('Payment received')).toBeVisible();
  await expect(page.locator('app-customer-details')).toContainText('(paid)');
});

test('cancels an order, orders it again and opens the invoice', async ({ page }) => {
  const id = await placeOrder(page);
  await page.getByRole('link', { name: 'Invoice' }).click();
  await expect(page.locator('app-invoice')).toContainText(id.replace('HLD', 'INV'));
  await page.getByRole('link', { name: 'Back to the order' }).click();

  await page.getByRole('button', { name: 'Cancel order' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('app-order-status-badge')).toContainText('Cancelled');
  await page.getByRole('button', { name: 'Order again' }).click();
  await expect(cartDrawer(page)).toContainText('Apple Airpods');
  await page.goto('/shop/orders');
  await expect(page.getByText(id)).toBeVisible();
});

test('takes the cart, orders and addresses to another device', async ({
  page,
  browser,
  baseURL,
}) => {
  const email = `shopper-${Date.now()}@example.com`;
  const password = 'long enough';
  const id = await placeOrder(page);

  await page.goto('/shop/account');
  await page.getByRole('button', { name: 'New account' }).click();
  await page.getByLabel('Full name').fill('Sam Lee');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter at least 8 characters.')).toBeVisible();
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Sam Lee' })).toBeVisible();

  await page.getByRole('button', { name: 'Add address' }).click();
  await page.getByLabel('Address name, such as Home').fill('Office');
  await page.getByLabel('Full name').fill('Sam Lee');
  await page.getByLabel('Phone').fill('0100 123 4567');
  await page.getByLabel('Street address').fill('2 Work Street');
  await page.getByLabel('City').fill('Giza');
  await page.getByRole('button', { name: 'Save address' }).click();
  await expect(page.getByRole('heading', { name: 'Office' })).toBeVisible();

  const phone = await (await browser.newContext({ baseURL })).newPage();
  await phone.goto('/shop/account');
  const signIn = phone.locator('app-sign-in');
  await signIn.getByLabel('Email').fill(email);
  await signIn.getByLabel('Password').fill('not this one');
  await signIn.locator('[type=submit]').click();
  await expect(signIn.getByRole('alert')).toContainText('not right');
  await signIn.getByLabel('Password').fill(password);
  await signIn.locator('[type=submit]').click();
  await expect(phone.getByRole('heading', { name: 'Office' })).toBeVisible();
  await phone.goto('/shop/orders');
  await expect(phone.getByText(id)).toBeVisible();

  await phone.goto('/shop/account');
  await phone.getByRole('button', { name: 'Delete my data' }).click();
  await phone.getByRole('dialog').getByRole('button', { name: 'Delete my data' }).click();
  await expect(phone.getByText('No saved addresses yet.')).toBeVisible();
  await page.goto('/shop/orders');
  await expect(page.getByText('No orders yet')).toBeVisible();
  await phone.context().close();
});

test('marks a review by someone who bought the product', async ({ page }) => {
  await placeOrder(page);
  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Post review' }).click();
  await expect(page.getByText('Choose from one to five stars.')).toBeVisible();
  await page.locator('label[for=star-4]').click();
  await page.getByLabel('Your name').fill('Sam');
  await page.getByLabel('Your review').fill('Small and light.');
  await page.getByRole('button', { name: 'Post review' }).click();
  await expect(page.locator('.card', { hasText: 'Small and light.' })).toContainText(
    'Verified buyer',
  );
  await expect(page.getByRole('button', { name: 'Post review' })).toBeHidden();
});

test('keeps the wishlist and moves it to the cart', async ({ page }) => {
  await page.goto('/shop/products');
  await page.locator('app-product-card .heart').first().click();
  await expect(page.getByRole('link', { name: 'Wishlist, 1 item' })).toBeVisible();
  await page.goto('/shop/wishlist');
  await page.getByRole('button', { name: 'Move to cart' }).click();
  await expect(cartDrawer(page)).toBeVisible();
  await expect(page.getByText('Nothing saved yet')).toBeVisible();
});

test('explains unknown pages, products and orders', async ({ page }) => {
  await page.goto('/no/such/page');
  await expect(page.getByText('404')).toBeVisible();
  await page.goto('/shop/product/99999');
  await expect(page.getByText('Product not found')).toBeVisible();
  await page.goto('/shop/orders/NOPE');
  await expect(page.getByText('Order not found')).toBeVisible();
});

test('offers a retry when the server is down', async ({ page }) => {
  let down = true;
  await page.route('**/api/products?**', (route) =>
    down ? route.fulfill({ status: 404, json: {} }) : route.fallback(),
  );
  await page.goto('/shop/products');
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();
  down = false;
  await retry.click();
  await expect(page.locator('app-product-card').first()).toBeVisible();
});

test('the assistant recommends products, and says when it cannot', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Shopping assistant' }).click();
  const chat = page.getByRole('region', { name: 'Shopping assistant' });
  const field = chat.getByLabel('Ask about a product…');
  await expect(field).toBeFocused();

  // The model only runs on Cloudflare, so here the server says it is not available.
  await field.fill('Earphones under $150');
  await page.keyboard.press('Enter');
  await expect(chat.getByRole('alert')).toContainText('not available right now');

  let sent: unknown;
  await page.route('**/api/assistant', async (route) => {
    sent = route.request().postDataJSON();
    const { products } = await (await page.request.get('/api/products?ids=100')).json();
    await route.fulfill({ json: { reply: 'These <b>fit</b> your budget.', products } });
  });
  await chat.getByRole('button', { name: 'Try again' }).click();
  await expect(chat.getByText('These <b>fit</b> your budget.')).toBeVisible();
  expect(sent).toEqual({ messages: [{ role: 'user', content: 'Earphones under $150' }] });
  await chat.getByRole('link', { name: /Airpods/ }).click();
  await expect(page).toHaveURL(/\/shop\/product\/100$/);

  await field.press('Escape');
  await expect(chat).toBeHidden();
  await expect(page.getByRole('button', { name: 'Shopping assistant' })).toBeFocused();
});

test('shows prices in another currency, and charges dollars', async ({ page }) => {
  const { rates } = await (await page.request.get('/api/config')).json();
  await page.goto('/shop/product/100');
  await page.getByRole('button', { name: 'Appearance and language' }).click();
  await page.getByLabel('Currency').selectOption('SAR');
  await expect(page.getByRole('link', { name: 'ExchangeRate-API' })).toBeVisible();
  await page.keyboard.press('Escape');
  const local = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'SAR' });
  await expect(page.locator('.info app-price')).toContainText(local.format(129.99 * rates.SAR));

  await page.goto('/shop/products');
  await page.getByRole('button', { name: /^Filters/ }).click();
  await page.getByLabel('To', { exact: true }).fill('100');
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('button', { name: `Remove filter: Up to ${local.format(100)}` }),
  ).toBeAttached();
  expect(Number(new URL(page.url()).searchParams.get('maxPrice'))).toBeCloseTo(100 / rates.SAR, 4);

  await placeOrder(page);
  await expect(page.locator('app-money-summary')).toContainText('$129.99');
});

test('the tour points at each part of the page', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Take a tour' }).click();
  const tour = page.getByRole('dialog');
  for (const title of ['Search with suggestions', 'Make it yours', 'Your cart']) {
    await expect(tour.getByRole('heading', { name: title })).toBeVisible();
    await expect(tour).toBeInViewport();
    await tour.getByRole('button', { name: 'Next' }).click();
  }
  await tour.getByRole('button', { name: 'Back' }).click();
  await expect(tour.getByText('3 of 5')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tour).toBeHidden();
});
