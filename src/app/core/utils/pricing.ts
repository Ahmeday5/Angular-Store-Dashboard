/** Smallest discount worth showing. Below this the rounded badge would read "0% off". */
const MIN_DISCOUNT = 1;

/** Price before the discount, rounded to cents so totals match what is displayed. */
export function listPrice(price: number, discountPercentage: number): number {
  if (discountPercentage < MIN_DISCOUNT || discountPercentage >= 100) return price;
  return Math.round((price / (1 - discountPercentage / 100)) * 100) / 100;
}
