/** Programmers' Day is the 256th day of the year (2⁸): 13 September in normal years, 12 September in leap years. */
const PROGRAMMERS_DAY_OF_YEAR = 256
const DAY_MS = 86_400_000

/** The 256th day of the given year (UTC midnight). */
const programmersDayOf = (year: number) =>
  new Date(Date.UTC(year, 0, 1) + (PROGRAMMERS_DAY_OF_YEAR - 1) * DAY_MS)

const startOfUtcDay = (date: Date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

/** Is the moment `now` (UTC) Programmers' Day? The same day for everyone; the person doesn't need to enter anything. */
export function isProgrammersDay(now: Date): boolean {
  return startOfUtcDay(now) === programmersDayOf(now.getUTCFullYear()).getTime()
}

/** Today or the next Programmers' Day; shown to the user instead of hard-coding the date. */
export function nextProgrammersDay(now: Date): Date {
  const thisYear = programmersDayOf(now.getUTCFullYear())
  return startOfUtcDay(now) <= thisYear.getTime()
    ? thisYear
    : programmersDayOf(now.getUTCFullYear() + 1)
}
