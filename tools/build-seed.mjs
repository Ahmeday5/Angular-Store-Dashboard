// Writes the starting data of the database as migrations: the DummyJSON catalogue and six months
// of made-up orders. Run it only before the first deployment. Applied migrations never run again.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const migrations = join(import.meta.dirname, '../server/migrations');
/** Sample orders are dated back from this day. The API moves them forward to today. */
const ANCHOR = Date.UTC(2026, 0, 1);
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const DAYS = 180;
const FIRST_NUMBER = 1001;
/** Without a limit, one luxury watch would flatten every other day in the chart. */
const MAX_PRICE = 250;
const SHIPPING_FEE = 599;
const FREE_SHIPPING_FROM = 7500;
/** Keeps each statement well below the 100 kB that D1 accepts. */
const ROWS_PER_INSERT = 40;

/** Made-up customers: the emails use a domain reserved for examples. */
const CUSTOMERS = [
  ['Mona Adel', 'Cairo'],
  ['Lucas Meyer', 'Berlin'],
  ['Priya Nair', 'Mumbai'],
  ['Omar Haddad', 'Amman'],
  ['Sofia Rossi', 'Milan'],
  ['Daniel Brooks', 'Leeds'],
  ['Yara Mansour', 'Alexandria'],
  ['Chloe Martin', 'Lyon'],
  ['Kenji Sato', 'Osaka'],
  ['Hana Farouk', 'Giza'],
  ['Mateo Garcia', 'Valencia'],
  ['Ingrid Larsen', 'Bergen'],
  ['Tariq Aziz', 'Dubai'],
  ['Grace Okafor', 'Lagos'],
  ['Noah Wilson', 'Toronto'],
  ['Salma Idris', 'Casablanca'],
  ['Peter Novak', 'Prague'],
  ['Aisha Rahman', 'Doha'],
  ['Emma Fischer', 'Vienna'],
  ['Karim Saleh', 'Tanta'],
  ['Julia Santos', 'Porto'],
  ['Ben Carter', 'Bristol'],
  ['Nadia Petrova', 'Sofia'],
  ['Ali Kamal', 'Mansoura'],
];

const response = await fetch('https://dummyjson.com/products?limit=0');
if (!response.ok) throw new Error(`DummyJSON answered ${response.status}`);
const { products } = await response.json();

write('0002_products.sql', [
  ...insert('products', products.map(productRow)),
  ...insert('reviews', products.flatMap(reviewRows)),
]);
const orders = sampleOrders(products);
write('0003_sample_orders.sql', [
  ...insert(
    'orders',
    orders.map(({ order }) => order),
  ),
  ...insert(
    'order_items',
    orders.flatMap(({ items }) => items),
  ),
]);

function productRow(product) {
  return {
    workspace_id: 'base',
    id: product.id,
    title: product.title,
    description: product.description,
    category: product.category,
    brand: product.brand ?? null,
    price: cents(product.price),
    discount: product.discountPercentage,
    rating: product.rating,
    review_count: product.reviews.length,
    stock: product.stock,
    sku: product.sku,
    weight: product.weight,
    width: product.dimensions.width,
    height: product.dimensions.height,
    depth: product.dimensions.depth,
    warranty: product.warrantyInformation,
    shipping: product.shippingInformation,
    returns: product.returnPolicy,
    min_order: product.minimumOrderQuantity,
    barcode: product.meta.barcode,
    qr_code: product.meta.qrCode,
    tags: JSON.stringify(product.tags),
    images: JSON.stringify(product.images),
    thumbnail: product.thumbnail,
    created_at: Date.parse(product.meta.createdAt),
    updated_at: Date.parse(product.meta.updatedAt),
  };
}

function reviewRows(product) {
  return product.reviews.map((review) => ({
    workspace_id: 'base',
    product_id: product.id,
    rating: review.rating,
    comment: review.comment,
    author: review.reviewerName,
    email: review.reviewerEmail,
    created_at: Date.parse(review.date),
  }));
}

/** The same orders on every run, for the same products. */
function sampleOrders(catalogue) {
  const choices = catalogue.filter(({ price, stock }) => price <= MAX_PRICE && stock > 0);
  const random = seededRandom(2026);
  const pick = (items) => items[Math.floor(random() * items.length)];
  const result = [];

  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
    // Slow growth over the half year, with some busier and quieter days.
    const growth = 1 - daysAgo / DAYS;
    const count = 1 + Math.floor(random() * (2 + 3 * growth));
    // In order, so that a later order always has a higher number.
    const times = Array.from({ length: count }, random).sort((a, b) => a - b);

    for (const time of times) {
      const customer = Math.floor(random() * CUSTOMERS.length);
      const [name, city] = CUSTOMERS[customer];
      const id = `HLD-${FIRST_NUMBER + result.length}`;
      const lines = new Map(
        Array.from({ length: 1 + Math.floor(random() * 3) }, () => [
          pick(choices),
          1 + Math.floor(random() * 2),
        ]),
      );
      const items = [...lines].map(([product, quantity]) => ({
        workspace_id: 'base',
        order_id: id,
        product_id: product.id,
        title: product.title,
        thumbnail: product.thumbnail,
        category: product.category,
        price: cents(product.price),
        quantity,
      }));
      const itemsTotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const fee = itemsTotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
      // Between 8:00 and 22:00.
      const placedAt = ANCHOR - daysAgo * DAY_MS + Math.round((8 + 14 * time) * HOUR_MS);
      const status = statusFor(daysAgo, random());
      const card = random() < 0.6;
      const shipped = status === 'shipped' || status === 'delivered';
      const paid = card || status === 'delivered';

      result.push({
        items,
        order: {
          workspace_id: 'base',
          id,
          sample: 1,
          status,
          placed_at: placedAt,
          shipped_at: shipped ? placedAt + 20 * HOUR_MS : null,
          delivered_at: status === 'delivered' ? placedAt + 75 * HOUR_MS : null,
          cancelled_at: status === 'cancelled' ? placedAt + 3 * HOUR_MS : null,
          name,
          email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
          phone: `555-01${String(customer).padStart(2, '0')}`,
          address: `${10 + customer} Example Street`,
          city,
          shipping_method: 'standard',
          payment_method: card ? 'card' : 'cash',
          payment_status: !paid ? 'unpaid' : status === 'cancelled' ? 'refunded' : 'paid',
          subtotal: [...lines].reduce((sum, [p, quantity]) => sum + listPrice(p) * quantity, 0),
          items_total: itemsTotal,
          shipping_fee: fee,
          total: itemsTotal + fee,
        },
      });
    }
  }
  return result;
}

function statusFor(daysAgo, chance) {
  if (daysAgo <= 1) return 'pending';
  if (chance < 0.07) return 'cancelled';
  return daysAgo <= 5 ? 'shipped' : 'delivered';
}

/** Mirrors `listPrice` in server/src/domain/pricing.ts. */
function listPrice({ price, discountPercentage: discount }) {
  return discount < 1 ? cents(price) : Math.round(cents(price) / (1 - discount / 100));
}

function cents(amount) {
  return Math.round(amount * 100);
}

/** Mulberry32: small, and gives the same numbers for the same seed. */
function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function insert(table, rows) {
  const columns = Object.keys(rows[0]);
  const statements = [];
  for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
    const values = rows
      .slice(start, start + ROWS_PER_INSERT)
      .map((row) => `(${columns.map((column) => literal(row[column])).join(', ')})`);
    statements.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES\n${values.join(',\n')};`);
  }
  return statements;
}

function literal(value) {
  if (value === null) return 'NULL';
  return typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "''")}'`;
}

function write(file, statements) {
  const header = '-- Generated by tools/build-seed.mjs. Do not edit.\n\n';
  writeFileSync(join(migrations, file), `${header}${statements.join('\n\n')}\n`);
  console.log(`${file}: ${statements.length} statements`);
}
