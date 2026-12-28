/** Total in whole cents after the several-courses discount. */
export function bundleTotal(prices: number[], discountPercent: number): { total: number; discount: number } {
  const sum = prices.reduce((a, b) => a + b, 0);
  const discount = prices.length > 1 ? discountPercent : 0;
  return { total: Math.round((sum * (100 - discount)) / 100), discount };
}
