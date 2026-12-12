import { yearEndDue } from "@/helpers/year-end"

import { pendingCatchUp } from "@/server/catch-up.server"
import { hasYearEndCards, insertYearEndCards } from "@/server/year-card-store.server"

type YearEndResult =
  | {
      status:
        | "not-due"
        | "kept-already"
        | "pending-rescore"
        | "pending-refresh"
        | "dev-skipped"
        | "failed"
    }
  | { status: "kept"; year: number; players: number }

/**
 * Local development runs against the live database and no role can delete a row, so a dev server never
 * writes the year's cards.
 */
const PERSIST_YEAR_END = !import.meta.env.DEV

/**
 * Keeps every player's card once their year ends. Called by the hourly job; costs a single date check for
 * all but one day a year. While some card still carries an older formula it waits for the next run, so the
 * year is never kept with mixed formulas; while the month-end refresh still has cards to go it waits for them. A failure is logged and retried on the next run.
 */
export async function captureYearEndCards(
  clock: () => number = Date.now,
  persist: boolean = PERSIST_YEAR_END
): Promise<YearEndResult> {
  const now = new Date(clock())
  const year = yearEndDue(now)
  if (year === null) return { status: "not-due" }
  if (!persist) return { status: "dev-skipped" }
  try {
    if (await hasYearEndCards(year)) return { status: "kept-already" }
    if ((await pendingCatchUp(now)) > 0) return { status: "pending-refresh" }
    const players = await insertYearEndCards(year, now)
    return players > 0 ? { status: "kept", year, players } : { status: "pending-rescore" }
  } catch (error) {
    console.error("[year-end] not kept", error instanceof Error ? error.message : error)
    return { status: "failed" }
  }
}
