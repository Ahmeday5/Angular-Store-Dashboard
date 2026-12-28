import { Order, OrderStatus } from '../../../core/models/order.model';
import { ProductSummary } from '../../../core/models/product.model';
import { orderContents } from '../../../core/utils/order-contents';

interface Seed {
  name: string;
  city: string;
  status: OrderStatus;
  daysAgo: number;
  /** Product ID and quantity. */
  items: [number, number][];
}

/** Made-up customers, newest first, so the admin area has something to show on a first visit. */
const SEEDS: readonly Seed[] = [
  {
    name: 'Mona Adel',
    city: 'Cairo',
    status: 'pending',
    daysAgo: 1,
    items: [
      [100, 1],
      [108, 2],
    ],
  },
  { name: 'Lucas Meyer', city: 'Berlin', status: 'pending', daysAgo: 1, items: [[14, 2]] },
  {
    name: 'Priya Nair',
    city: 'Mumbai',
    status: 'pending',
    daysAgo: 2,
    items: [
      [66, 1],
      [68, 1],
      [73, 1],
    ],
  },
  { name: 'Omar Haddad', city: 'Amman', status: 'shipped', daysAgo: 3, items: [[133, 1]] },
  {
    name: 'Sofia Rossi',
    city: 'Milan',
    status: 'pending',
    daysAgo: 3,
    items: [
      [173, 1],
      [158, 1],
    ],
  },
  {
    name: 'Daniel Brooks',
    city: 'Leeds',
    status: 'shipped',
    daysAgo: 4,
    items: [
      [152, 2],
      [151, 6],
    ],
  },
  {
    name: 'Yara Mansour',
    city: 'Alexandria',
    status: 'shipped',
    daysAgo: 5,
    items: [
      [47, 2],
      [45, 1],
    ],
  },
  { name: 'Chloe Martin', city: 'Lyon', status: 'cancelled', daysAgo: 6, items: [[7, 1]] },
  { name: 'Kenji Sato', city: 'Osaka', status: 'delivered', daysAgo: 7, items: [[159, 1]] },
  {
    name: 'Hana Farouk',
    city: 'Giza',
    status: 'shipped',
    daysAgo: 8,
    items: [
      [36, 2],
      [27, 3],
      [34, 1],
    ],
  },
  { name: 'Mateo Garcia', city: 'Valencia', status: 'delivered', daysAgo: 9, items: [[88, 1]] },
  {
    name: 'Ingrid Larsen',
    city: 'Bergen',
    status: 'delivered',
    daysAgo: 11,
    items: [
      [13, 2],
      [46, 3],
    ],
  },
  {
    name: 'Tariq Aziz',
    city: 'Dubai',
    status: 'delivered',
    daysAgo: 12,
    items: [
      [78, 1],
      [104, 1],
    ],
  },
  {
    name: 'Grace Okafor',
    city: 'Lagos',
    status: 'delivered',
    daysAgo: 14,
    items: [
      [177, 1],
      [182, 1],
    ],
  },
  { name: 'Noah Wilson', city: 'Toronto', status: 'cancelled', daysAgo: 15, items: [[101, 1]] },
  {
    name: 'Salma Idris',
    city: 'Casablanca',
    status: 'delivered',
    daysAgo: 17,
    items: [
      [3, 2],
      [4, 1],
      [1, 1],
    ],
  },
  {
    name: 'Peter Novak',
    city: 'Prague',
    status: 'delivered',
    daysAgo: 19,
    items: [
      [52, 1],
      [53, 1],
      [64, 2],
    ],
  },
  { name: 'Aisha Rahman', city: 'Doha', status: 'delivered', daysAgo: 21, items: [[194, 1]] },
  {
    name: 'Emma Fischer',
    city: 'Vienna',
    status: 'delivered',
    daysAgo: 22,
    items: [
      [189, 1],
      [166, 1],
    ],
  },
  {
    name: 'Karim Saleh',
    city: 'Tanta',
    status: 'delivered',
    daysAgo: 24,
    items: [
      [147, 2],
      [140, 1],
    ],
  },
  { name: 'Julia Santos', city: 'Porto', status: 'cancelled', daysAgo: 26, items: [[12, 1]] },
  {
    name: 'Ben Carter',
    city: 'Bristol',
    status: 'delivered',
    daysAgo: 27,
    items: [
      [107, 1],
      [109, 1],
    ],
  },
  {
    name: 'Nadia Petrova',
    city: 'Sofia',
    status: 'delivered',
    daysAgo: 28,
    items: [
      [172, 1],
      [184, 2],
    ],
  },
  {
    name: 'Ali Kamal',
    city: 'Mansoura',
    status: 'delivered',
    daysAgo: 30,
    items: [
      [125, 1],
      [105, 1],
    ],
  },
];

const FIRST_NUMBER = 1001;

/** Dates count back from today, so the samples never look out of date. */
export function buildSampleOrders(products: readonly ProductSummary[]): Order[] {
  const byId = new Map(products.map((product) => [product.id, product]));

  return SEEDS.map(({ name, city, status, daysAgo, items }, index) => {
    const number = FIRST_NUMBER + SEEDS.length - 1 - index;
    const placedAt = new Date();
    placedAt.setDate(placedAt.getDate() - daysAgo);
    placedAt.setHours(20 - (index % 12), (index * 17) % 60, 0, 0);

    return {
      id: `HLD-${number}`,
      placedAt: placedAt.toISOString(),
      status,
      customer: {
        name,
        city,
        email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
        phone: `555-01${String(index).padStart(2, '0')}`,
        address: `${10 + index * 3} Example Street`,
      },
      ...orderContents(
        items.flatMap(([id, quantity]) => {
          const product = byId.get(id);
          return product ? [{ product, quantity }] : [];
        }),
      ),
    };
  });
}
