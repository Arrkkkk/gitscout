const HOUR_MS = 3_600_000

/** The first year with a kept year-end card; the history page starts here. */
const FIRST_CARD_YEAR = 2026

/**
 * The year ends at midnight in Istanbul (UTC+3, no daylight saving), 31 December 21:00 UTC. The job next runs
 * on 1 January and keeps the cards once that day's refresh is done; the capture stays open through the
 * morning runs of 2 January so a failed or waiting run is retried. After that the year is skipped rather than
 * kept with a card from another day.
 */
const CAPTURE_WINDOW_MS = 48 * HOUR_MS

/** When `year` ends, in UTC. */
function yearEndCutoff(year: number): Date {
  return new Date(Date.UTC(year, 11, 31, 21))
}

/** The year whose card should be kept now, or null outside the day after a year's cutoff. */
export function yearEndDue(now: Date): number | null {
  const time = now.getTime()
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() - 1]) {
    const cutoff = yearEndCutoff(year).getTime()
    if (year >= FIRST_CARD_YEAR && time >= cutoff && time < cutoff + CAPTURE_WINDOW_MS) return year
  }
  return null
}

/** True once the first year's card has been kept, so the history page has more than today's card to show. */
export function historyOpen(now: Date): boolean {
  return now.getTime() >= yearEndCutoff(FIRST_CARD_YEAR).getTime()
}

/** How long the home page announces a freshly kept card. */
const ANNOUNCE_WINDOW_MS = 31 * 24 * HOUR_MS

/** The year whose card was kept within the last month, for the home page's announcement; null otherwise. */
export function historyAnnounced(now: Date): number | null {
  const time = now.getTime()
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() - 1]) {
    const cutoff = yearEndCutoff(year).getTime()
    if (year >= FIRST_CARD_YEAR && time >= cutoff && time < cutoff + ANNOUNCE_WINDOW_MS) return year
  }
  return null
}

/** True while `year`'s card may still be on its way: before its cutoff or inside the capture window. */
export function yearCardPending(year: number, now: Date): boolean {
  return now.getTime() < yearEndCutoff(year).getTime() + CAPTURE_WINDOW_MS
}

/**
 * The years the history page lists, newest first: every year that has ended since the first kept one. Before
 * the first year ends, only that year, so the page shows the slot its card will fill. A year still running
 * is left out once a card has been kept: today's card already stands for it.
 */
export function historyYears(now: Date): number[] {
  const time = now.getTime()
  const years: number[] = []
  for (let year = now.getUTCFullYear(); year >= FIRST_CARD_YEAR; year -= 1) {
    if (time >= yearEndCutoff(year).getTime()) years.push(year)
  }
  return years.length > 0 ? years : [FIRST_CARD_YEAR]
}
