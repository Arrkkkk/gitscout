const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * Short relative time like "5 min ago". `now` comes from outside: the server and the browser produce
 * the same text if they use the same instant. Returns `null` for anything newer than a minute; the caller
 * writes its own text like "just now".
 */
export function formatRelative(from: string, now: string, locale: string): string | null {
  const elapsed = Math.max(0, new Date(now).getTime() - new Date(from).getTime())
  if (elapsed < MINUTE) return null
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "always", style: "short" })
  if (elapsed < HOUR) return format.format(-Math.floor(elapsed / MINUTE), "minute")
  if (elapsed < DAY) return format.format(-Math.floor(elapsed / HOUR), "hour")
  return format.format(-Math.floor(elapsed / DAY), "day")
}
