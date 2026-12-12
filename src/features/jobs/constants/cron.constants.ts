/**
 * When Vercel calls `/api/cron/refresh` (UTC); `vite.config.ts` writes these to the build output. Every two
 * minutes on the 1st for the month's refresh, then the snapshot, the year-end cards and the season freeze.
 * Every two minutes from 03:00 for verified owners' cards and any card the 1st missed; a run of this one on
 * the 1st stops at once, so the two never run side by side. Plain steps only: Vercel's docs confirm step values.
 */
export const CRON_SCHEDULES = { monthly: "*/2 * 1 * *", daily: "*/2 3 * * *" } as const
