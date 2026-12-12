import { timingSafeEqual } from "node:crypto"

import { fetchPlayerFacts } from "@/features/scout/api/fetch-player-facts.api"
import { fetchRateLimit, GithubError } from "@/features/scout/api/get-github-data.api"
import {
  getStaleLogins,
  postponePlayer,
  replacePlayerFacts
} from "@/features/scout/api/player-write-store"
import { REFRESH } from "@/features/scout/constants/scoring.constants"
import { serverEnv } from "@/env.server"

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`; the comparison is constant-time. */
export function isAuthorizedCron(header: string | null): boolean {
  const secret = serverEnv.CRON_SECRET
  if (!secret || !header) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const received = Buffer.from(header)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

type RefreshResult = {
  refreshed: string[]
  postponed: string[]
  failed: string[]
  /** Those not attempted in this run because time ran out or the GitHub quota ended; they're next in line in the following run. */
  skipped: string[]
  /** True when the run stopped to keep the visitors' share of the GitHub limit. */
  reserved: boolean
}

/** Whether both GitHub limits still hold more than the visitors' reserve. */
async function hasRoomForRefresh(): Promise<boolean> {
  const left = await fetchRateLimit()
  return left.core > REFRESH.reserve.core && left.graphql > REFRESH.reserve.graphql
}

const DAY_MS = 24 * 60 * 60_000

/** Midnight UTC `days` days before the day of `time`. */
const utcDayStart = (time: number, days: number) =>
  Math.floor(time / DAY_MS) * DAY_MS - days * DAY_MS

/** A quota or token error repeats on the next card too; the run stops there. */
const isFatal = (error: unknown) =>
  error instanceof GithubError && (error.kind === "rate-limit" || error.kind === "missing-token")

/**
 * Stale cards (verified owners' after `verifiedMaxAgeDays` UTC days, the rest after `maxAgeDays`), Türkiye first and then the oldest, fetched again from GitHub `concurrency` at a time; stops when
 * the time budget is spent. One card's error doesn't stop the others; a quota or token error, or reaching the
 * visitors' reserve, ends the run.
 */
export async function refreshStalePlayers(
  clock: () => number = Date.now,
  timeBudgetMs: number = REFRESH.timeBudgetMs,
  concurrency: number = REFRESH.concurrency,
  /** Cards fetched before this are stale; `maxAgeDays` ago by default, later before the monthly snapshot. */
  staleBefore: Date = new Date(clock() - REFRESH.maxAgeDays * DAY_MS)
): Promise<RefreshResult> {
  const result: RefreshResult = {
    refreshed: [],
    postponed: [],
    failed: [],
    skipped: [],
    reserved: false
  }
  const startedAt = clock()
  // On the 1st `staleBefore` is later than the verified cutoff; verified cards follow it then too.
  const verifiedBefore = new Date(
    Math.max(staleBefore.getTime(), utcDayStart(clock(), REFRESH.verifiedMaxAgeDays - 1))
  )
  const logins = await getStaleLogins(REFRESH.maxPerRun, staleBefore, verifiedBefore)
  let next = 0
  let stopped = false

  // A function, not inline checks: other workers change these while this one awaits.
  const done = () => stopped || next >= logins.length

  const stop = () => {
    stopped = true
    result.skipped.push(...logins.slice(next))
    next = logins.length
  }

  const refreshOne = async (login: string) => {
    try {
      const facts = await fetchPlayerFacts(login)
      await replacePlayerFacts(login, {
        login: facts.login,
        fetchedAt: new Date().toISOString(),
        facts
      })
      result.refreshed.push(login)
    } catch (error) {
      if (error instanceof GithubError && error.kind === "not-found") {
        await postponePlayer(login)
        result.postponed.push(login)
        return
      }
      console.error("[refresh] yenilenemedi", login, error instanceof Error ? error.message : error)
      result.failed.push(login)
      if (isFatal(error) && !stopped) stop()
    }
  }

  const worker = async () => {
    while (!done()) {
      if (clock() - startedAt >= timeBudgetMs) return stop()
      // Checked before every card: visitors share the same token and may be spending it meanwhile.
      try {
        if (!(await hasRoomForRefresh())) {
          result.reserved = true
          return stop()
        }
      } catch (error) {
        console.error("[refresh] kota okunamadı", error instanceof Error ? error.message : error)
        return stop()
      }
      // A worker that waited on the quota check may find the queue already stopped or emptied.
      if (done()) return
      const login = logins[next++]
      if (login) await refreshOne(login)
    }
  }

  await Promise.all(Array.from({ length: Math.max(1, concurrency) }, worker))
  return result
}
