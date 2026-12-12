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

type FreezeRunResult = {
  frozen: string[]
  failed: string[]
  skipped: number
  /** Cards the month-end refresh still has to go; nothing is frozen until it is done. */
  waiting?: number
}

type FreezeRunOptions = {
  /** The job's first run of the hour; outside the first day after the season closes only these freeze. */
  hourly: boolean
  clock?: () => number
}

const isFatal = (error: unknown) =>
  error instanceof GithubError && (error.kind === "rate-limit" || error.kind === "missing-token")

/**
 * The job's share of freezing closed seasons, several players to a GitHub request. On the first day after
 * the season closes every run freezes as many as its time allows, so the whole field is frozen within
 * about an hour of midnight UTC; for the rest of January only the hourly run picks up the stragglers.
 * Costs a single date check for the rest of the year.
 */
export async function freezeClosedSeasons(
  year: number,
  { hourly, clock = Date.now }: FreezeRunOptions
): Promise<FreezeRunResult> {
  const result: FreezeRunResult = { frozen: [], failed: [], skipped: 0 }
  const startedAt = clock()
  const now = new Date(startedAt)
  if (!isFreezeWindow(year, now)) return result
  const rush = isFreezeRush(year, now)
  if (!rush && !hourly) return result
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
