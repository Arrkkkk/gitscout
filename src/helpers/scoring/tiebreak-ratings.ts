/**
 * The two overall ratings that settle a level duel, as the note under the score shows them: whole numbers, as
 * on the cards, when those already differ; two decimals with the locale's separator (89,64 / 89.64) only when
 * the whole numbers are equal, since then the decimals are what decided it.
 */
export function tiebreakRatings(
  left: number,
  right: number,
  locale: string
): { left: string; right: string } {
  const digits = Math.round(left) === Math.round(right) ? 2 : 0
  const format = new Intl.NumberFormat(locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })
  return { left: format.format(left), right: format.format(right) }
}
