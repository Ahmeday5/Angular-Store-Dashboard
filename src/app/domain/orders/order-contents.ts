import { listPrice } from '@domain/catalog/pricing';
import { ProductSummary } from '@domain/catalog/product.model';
import { Order } from './order.model';

/** Turns products and quantities into order lines, with totals rounded to cents. */
export function orderContents(
  items: readonly { product: ProductSummary; quantity: number }[],
): Pick<Order, 'lines' | 'subtotal' | 'total'> {
  let subtotal = 0;
  let total = 0;
  const lines = items.map(({ product, quantity }) => {
    subtotal += listPrice(product.price, product.discountPercentage) * quantity;
    total += product.price * quantity;
    const { id: productId, title, thumbnail, price } = product;
    return { productId, title, thumbnail, price, quantity };
  });
  return { lines, subtotal: toCents(subtotal), total: toCents(total) };
}

function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}
