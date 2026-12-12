/**
 * A rank as the top share of a list, in whole percent rounded up so the very top reads 1 and the last place 100.
 * Comparing shares stays fair while the list grows; comparing rank numbers would show everyone falling.
 */
export function topPercent(rank: number, total: number): number {
  if (total <= 0) return 100
  return Math.min(100, Math.max(1, Math.ceil((rank / total) * 100)))
}
