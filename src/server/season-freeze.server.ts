import type { FrozenSeason } from "@/types/season.types"
import { SEASON_FREEZE } from "@/constants/scoring.constants"

import { toListPlayer } from "@/helpers/list-player"
import { isFreezeRush, isFreezeWindow, seasonCounts } from "@/helpers/season/season-freeze"

import { pendingCatchUp } from "@/server/catch-up.server"
import {
  fetchSeasonCalendar,
  fetchSeasonCalendars,
  GithubError
} from "@/server/get-github-data.server"
import type { SeasonCalendar } from "@/server/get-github-data.server"
import {
  getFreezeInputs,
  getUnfrozenLogins,
  insertFrozenSeason
} from "@/server/season-store.server"
import type { FreezeInputs } from "@/server/season-store.server"

/**
 * Local development runs against the live database and neither role can delete a row, so a season is
 * never written from a dev server; it is built and returned only.
 */
const PERSIST_SEASONS = !import.meta.env.DEV

/** The season row for one player, or null when GitHub's calendar doesn't cover the whole year. */
function frozenRow(
  inputs: FreezeInputs,
  calendar: SeasonCalendar,
  year: number
): FrozenSeason | null {
  const counts = seasonCounts(calendar.days, year)
  if (!counts) return null
  // Read-time extras describe the day the card is viewed, not the season.
  const {
    verified: _verified,
    birthdayToday: _birthday,
    womensDayToday: _womensDay,
    cardFace: _cardFace,
    ...card
  } = toListPlayer(inputs.scored)
  return {
    format: 1,
    login: inputs.login,
    githubId: calendar.githubId,
    year,
    counts,
    total: calendar.total,
    reviews: calendar.reviews,
    yearly: inputs.yearly,
    // GitHub's rolling last-year window as of the card's last refresh; frozen right after the year ends,
    // it is as close to the calendar year as GitHub's per-repo counts get.
    repoCommits: inputs.repoCommits,
    languages: inputs.languages,
    card
  }
}

type FreezeOptions = { now: Date; db: "app" | "refresh" }

/**
 * Freezes one player's closed season from GitHub's calendar for that exact year; the season page calls it
 * when it opens a season that isn't frozen yet. Null outside the freezing window (January of the next
 * year), when the player isn't stored, or when GitHub's calendar doesn't cover the whole year.
 */
export async function freezeSeason(
  login: string,
  year: number,
  { now, db }: FreezeOptions
): Promise<FrozenSeason | null> {
  if (!isFreezeWindow(year, now)) return null
  const [inputs] = await getFreezeInputs([login], year, db)
  if (!inputs) return null
  const row = frozenRow(inputs, await fetchSeasonCalendar(inputs.login, year), year)
  if (row && PERSIST_SEASONS) await insertFrozenSeason(row, db)
  return row
}

/** A season that couldn't be frozen on view is left to the hourly job for this long. */
const VIEW_RETRY_MS = 30 * 60_000
/** After GitHub's rate limit no page freezes anything for this long; the job's batches need the quota. */
const VIEW_PAUSE_MS = 15 * 60_000
/** How long the answer to "is the year's last refresh done?" is reused. */
const CATCH_UP_CHECK_MS = 5 * 60_000

type ViewFreezerOptions = {
  freeze?: typeof freezeSeason
  pending?: typeof pendingCatchUp
  clock?: () => number
}

/**
 * Guards the season page's freeze so visits can't spend the GitHub quota: a freeze in flight for the same
 * season is shared, a season isn't asked about again for a while after a try, a rate limit pauses
 * every page's freeze, and nothing freezes before the year's last refresh is done (the job waits for it
 * too). State lives in the server instance's memory, so it is per instance.
 */
export function createViewFreezer({
  freeze = freezeSeason,
  pending = pendingCatchUp,
  clock = Date.now
}: ViewFreezerOptions = {}) {
  const inFlight = new Map<string, Promise<FrozenSeason | null>>()
  const retryAfter = new Map<string, number>()
  let pausedUntil = 0
  let catchUp: { checkedAt: number; waiting: Promise<boolean> } | null = null

  // The check itself is shared too, and a failed one is kept as long as an answer: either way visits
  // don't run the count each time.
  const refreshPending = (now: Date): Promise<boolean> => {
    const at = clock()
    if (!catchUp || at - catchUp.checkedAt >= CATCH_UP_CHECK_MS) {
      catchUp = { checkedAt: at, waiting: pending(now).then((count) => count > 0) }
    }
    return catchUp.waiting
  }

  const attempt = async (key: string, login: string, year: number, now: Date) => {
    if (await refreshPending(now)) return null
    try {
      const row = await freeze(login, year, { now, db: "app" })
      // Also after a freeze: if the stored row can't be read back for this card, visits mustn't keep asking.
      retryAfter.set(key, clock() + VIEW_RETRY_MS)
      return row
    } catch (error) {
      retryAfter.set(key, clock() + VIEW_RETRY_MS)
      if (isFatal(error)) pausedUntil = clock() + VIEW_PAUSE_MS
      throw error
    }
  }

  /** The frozen season, or null when it isn't frozen on this view; the page then shows the rolling calendar. */
  return async (login: string, year: number, now: Date): Promise<FrozenSeason | null> => {
    if (!isFreezeWindow(year, now)) return null
    const at = clock()
    if (at < pausedUntil) return null
    const key = `${login.toLowerCase()}:${year}`
    const pendingRun = inFlight.get(key)
    if (pendingRun) return pendingRun
    const until = retryAfter.get(key)
    if (until !== undefined) {
      if (at < until) return null
      retryAfter.delete(key)
    }
    // Registered before the first await, so a visit arriving meanwhile joins this run.
    const run = attempt(key, login, year, now).finally(() => inFlight.delete(key))
    inFlight.set(key, run)
    return run
  }
}

/** The season page's freeze, guarded by `createViewFreezer`. */
export const freezeSeasonOnView = createViewFreezer()

type FreezeRunResult = {
  frozen: string[]
  failed: string[]
  skipped: number
  /** Cards the month-end refresh still has to go; nothing is frozen until it is done. */
  waiting?: number
}

type FreezeRunOptions = {
  clock?: () => number
}

const isFatal = (error: unknown) =>
  error instanceof GithubError && (error.kind === "rate-limit" || error.kind === "missing-token")

/**
 * The job's share of freezing closed seasons, several players to a GitHub request. On the first day after
 * the season closes every run freezes as many as its time allows, so the whole field is frozen within about
 * an hour of the year's refresh ending; for the rest of January smaller runs pick up the stragglers.
 * Costs a single date check for the rest of the year.
 */
export async function freezeClosedSeasons(
  year: number,
  { clock = Date.now }: FreezeRunOptions = {}
): Promise<FreezeRunResult> {
  const result: FreezeRunResult = { frozen: [], failed: [], skipped: 0 }
  const startedAt = clock()
  const now = new Date(startedAt)
  if (!isFreezeWindow(year, now)) return result
  const rush = isFreezeRush(year, now)
  // A season is frozen with the card, so it waits for the refresh on the year's last day.
  const waiting = await pendingCatchUp(now)
  if (waiting > 0) return { ...result, waiting }
  const limits = rush ? SEASON_FREEZE.rush : SEASON_FREEZE
  const logins = await getUnfrozenLogins(year, limits.maxPerRun)

  for (let index = 0; index < logins.length; index += SEASON_FREEZE.batchSize) {
    if (clock() - startedAt >= limits.timeBudgetMs) {
      result.skipped = logins.length - index
      break
    }
    const batch = logins.slice(index, index + SEASON_FREEZE.batchSize)
    try {
      const [inputs, calendars] = await Promise.all([
        getFreezeInputs(batch, year, "refresh"),
        fetchSeasonCalendars(batch, year)
      ])
      const byLogin = new Map(inputs.map((entry) => [entry.login.toLowerCase(), entry]))
      for (const login of batch) {
        const entry = byLogin.get(login.toLowerCase())
        const calendar = calendars.get(login.toLowerCase())
        const row = entry && calendar ? frozenRow(entry, calendar, year) : null
        if (!row) {
          result.failed.push(login)
          continue
        }
        if (PERSIST_SEASONS) await insertFrozenSeason(row, "refresh")
        result.frozen.push(login)
      }
    } catch (error) {
      console.error("[season] not frozen", batch, error instanceof Error ? error.message : error)
      result.failed.push(...batch)
      if (isFatal(error)) {
        result.skipped = logins.length - index - batch.length
        break
      }
    }
  }
  return result
}
