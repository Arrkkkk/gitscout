import { isBirthdayToday } from "@/helpers/birthday"

/** Türkiye time (UTC+3, no daylight saving since 2016). Republic Day is celebrated by Türkiye's day. */
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000

const isMonthDay = (date: Date, month: number, day: number) =>
  date.getUTCMonth() + 1 === month && date.getUTCDate() === day

/** Is the moment `now` 29 October in Türkiye time? */
export function isRepublicDay(now: Date): boolean {
  return isMonthDay(new Date(now.getTime() + TURKEY_OFFSET_MS), 10, 29)
}

/** Is the moment `now` (UTC) 31 October? The same day for everyone. */
export function isHalloween(now: Date): boolean {
  return isMonthDay(now, 10, 31)
}

/** The New Year card's first day in December (UTC); it runs through 1 January. */
const NEW_YEAR_FROM_DAY = 15

/**
 * Is `now` (UTC) in the New Year season? From 15 December 00:00 until 1 January ends, the same for everyone,
 * so the season card is on show for the last weeks of the year.
 */
export function isNewYear(now: Date): boolean {
  const month = now.getUTCMonth() + 1
  return (month === 12 && now.getUTCDate() >= NEW_YEAR_FROM_DAY) || isMonthDay(now, 1, 1)
}

/** Is the moment `now` (UTC) 8 March? The Women's Day card appears only for those who chose female as their gender. */
export function isWomensDay(now: Date): boolean {
  return isMonthDay(now, 3, 8)
}

/** What a card's day-dependent look is derived from; the birth date and gender themselves never leave the server. */
export type DayInputs = {
  birthMonthDay: string | null
  utcOffsetMinutes: number | null
  female: boolean
}

/** The special-day flags a card shows at `now`; a flag that does not apply is left out rather than set to false. */
export function specialDayFlags(
  day: DayInputs,
  now: Date
): { birthdayToday?: true; womensDayToday?: true } {
  const birthday =
    day.birthMonthDay !== null && isBirthdayToday(day.birthMonthDay, now, day.utcOffsetMinutes)
  const womensDay = day.female && isWomensDay(now)
  return {
    ...(birthday ? { birthdayToday: true } : {}),
    ...(womensDay ? { womensDayToday: true } : {})
  }
}
