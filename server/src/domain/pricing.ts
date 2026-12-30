import { CouponKind, ShippingMethod } from '../../../contract/api';

/** All amounts here are in cents. */
export const SHIPPING_FEES: Record<ShippingMethod, number> = { standard: 599, express: 1499 };
export const FREE_SHIPPING_FROM = 7500;

export interface PricedLine {
  price: number;
  discount: number;
  quantity: number;
}

export interface CouponRule {
  code: string;
  kind: CouponKind;
  value: number;
  min_total: number;
  max_uses: number | null;
  expires_at: number | null;
  active: number;
  uses: number;
}

export interface Amounts {
  subtotal: number;
  itemsTotal: number;
  couponDiscount: number;
  shippingFee: number;
  total: number;
  untilFreeShipping: number;
}

/** Price before the discount. Below 1% it is not worth showing. */
export function listPrice(price: number, discount: number): number {
  return discount < 1 ? price : Math.round(price / (1 - discount / 100));
}

/** Why a coupon cannot be used, or null when it can. */
export function couponProblem(
  coupon: CouponRule | null,
  itemsTotal: number,
  now: number,
): string | null {
  if (!coupon?.active) return 'coupon_unknown';
  if (coupon.expires_at !== null && coupon.expires_at <= now) return 'coupon_expired';
  if (coupon.max_uses !== null && coupon.uses >= coupon.max_uses) return 'coupon_used_up';
  return itemsTotal < coupon.min_total ? 'coupon_below_minimum' : null;
}

export function priceOrder(
  lines: readonly PricedLine[],
  method: ShippingMethod,
  coupon: CouponRule | null,
): Amounts {
  const sum = (amount: (line: PricedLine) => number) =>
    lines.reduce((total, line) => total + amount(line) * line.quantity, 0);
  const subtotal = sum(({ price, discount }) => listPrice(price, discount));
  const itemsTotal = sum(({ price }) => price);
  const couponDiscount = Math.min(itemsTotal, discountOf(coupon, itemsTotal));
  const afterCoupon = itemsTotal - couponDiscount;

  // Only standard shipping becomes free by spending more. A shipping coupon covers both.
  const reached = method === 'standard' && afterCoupon >= FREE_SHIPPING_FROM;
  const shippingFee = reached || coupon?.kind === 'shipping' ? 0 : SHIPPING_FEES[method];
  return {
    subtotal,
    itemsTotal,
    couponDiscount,
    shippingFee,
    total: afterCoupon + shippingFee,
    untilFreeShipping: Math.max(0, FREE_SHIPPING_FROM - afterCoupon),
  };
}

function discountOf(coupon: CouponRule | null, itemsTotal: number): number {
  if (coupon?.kind === 'percent') return Math.round((itemsTotal * coupon.value) / 100);
  return coupon?.kind === 'fixed' ? coupon.value : 0;
}
