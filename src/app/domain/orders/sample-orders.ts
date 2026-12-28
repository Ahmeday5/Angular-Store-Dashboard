import { ProductSummary } from '@domain/catalog/product.model';
import { orderContents } from './order-contents';
import { Order, OrderStatus } from './order.model';

/** Enough history to compare the last 90 days with the 90 before them. */
const DAYS = 180;
const FIRST_NUMBER = 1001;
/** Without a limit, one luxury watch would flatten every other day in the chart. */
const MAX_PRICE = 250;
const DAY_MS = 86_400_000;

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
] as const;

/**
 * Orders so the admin area has something to show on a first visit. They are the same on every
 * visit, except that their dates count back from `now`, so they never look out of date.
 */
export function buildSampleOrders(products: readonly ProductSummary[], now = new Date()): Order[] {
  const choices = products.filter(({ price, stock }) => price <= MAX_PRICE && stock > 0);
  if (choices.length === 0) return [];

  const random = seededRandom(2026);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)];
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const orders: Order[] = [];

  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
    // Slow growth over the half year, with some busier and quieter days.
    const growth = 1 - daysAgo / DAYS;
    const count = 1 + Math.floor(random() * (2 + 3 * growth));
    // In order, so that a later order always has a higher number.
    const times = Array.from({ length: count }, random).sort((a, b) => a - b);

    for (const time of times) {
      const [name, city] = pick(CUSTOMERS);
      const number = orders.length;
      const items = new Map(
        Array.from({ length: 1 + Math.floor(random() * 3) }, () => [
          pick(choices),
          1 + Math.floor(random() * 2),
        ]),
      );
      orders.push({
        id: `HLD-${FIRST_NUMBER + number}`,
        placedAt: placedAt(midnight, daysAgo, time, now).toISOString(),
        status: statusFor(daysAgo, random()),
        customer: {
          name,
          city,
          email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
          phone: `555-01${String(number % 100).padStart(2, '0')}`,
          address: `${10 + (number % 90)} Example Street`,
        },
        ...orderContents([...items].map(([product, quantity]) => ({ product, quantity }))),
      });
    }
  }
  return orders;
}

/** Between 8:00 and 22:00, or already past when it is today. */
function placedAt(midnight: number, daysAgo: number, point: number, now: Date): Date {
  if (daysAgo === 0) return new Date(midnight + (now.getTime() - midnight) * point);
  return new Date(midnight - daysAgo * DAY_MS + (8 + 14 * point) * 3_600_000);
}

function statusFor(daysAgo: number, chance: number): OrderStatus {
  if (daysAgo <= 1) return 'pending';
  if (chance < 0.07) return 'cancelled';
  return daysAgo <= 5 ? 'shipped' : 'delivered';
}

/** Mulberry32: small, and gives the same numbers for the same seed. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}
