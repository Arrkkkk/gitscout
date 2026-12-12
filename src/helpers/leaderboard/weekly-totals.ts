/** Number of weeks shown in the chart; 52 to match the "Last 1 year" heading. */
const CHART_WEEKS = 52

type Day = { date: string; count: number }

/**
 * Total contributions of the calendar's last `weeks` weeks, oldest to newest. Weeks start on Sunday
 * as on GitHub; the last week includes only the days up to today.
 */
export function weeklyTotals(calendar: Day[], weeks = CHART_WEEKS): number[] {
  const last = calendar.at(-1)
  if (!last) return []
  const lastWeekLength = new Date(`${last.date}T00:00:00Z`).getUTCDay() + 1
  const days = calendar.slice(-((weeks - 1) * 7 + lastWeekLength))
  const totals: number[] = []
  for (let start = 0; start < days.length; start += 7) {
    totals.push(days.slice(start, start + 7).reduce((sum, day) => sum + day.count, 0))
  }
  return totals
}
