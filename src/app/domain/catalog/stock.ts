export type StockLevel = 'out' | 'low' | 'healthy';

const LOW_STOCK_MAX = 10;

export function stockLevel(stock: number): StockLevel {
  if (stock <= 0) return 'out';
  return stock <= LOW_STOCK_MAX ? 'low' : 'healthy';
}
