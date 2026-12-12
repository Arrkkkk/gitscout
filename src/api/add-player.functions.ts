import { createServerFn } from "@tanstack/react-start"
import { getRequestIP } from "@tanstack/react-start/server"

import type { AddPlayerEvent, ScoutingStage } from "@/types/add-player.types"
import type { ScoredPlayer } from "@/types/player.types"
import {
  NEW_LOOKUPS_PER_IP,
  NEW_PLAYERS_PER_HOUR,
  NOT_FOUND_TTL_MS
} from "@/constants/scoring.constants"
import { addPlayerSchema } from "@/schemas/player.schema"

import { ipBucket, UNKNOWN_IP_BUCKET } from "@/helpers/ip-bucket"

import { usesSampleData } from "@/env.server"
import { requestIsBot } from "@/server/bot-id.server"
import { purgePlayerPages } from "@/server/cdn-cache.server"
import { fetchPlayerFacts } from "@/server/fetch-player-facts.server"
import { GithubError } from "@/server/get-github-data.server"
import { cachedList, markListStale } from "@/server/list-cache.server"
import { createLookupGuard } from "@/server/lookup-guard.server"
import type { LookupFailure } from "@/server/lookup-guard.server"
import { countRecentPlayers } from "@/server/player-activity-store.server"
import { getScoredPlayer } from "@/server/player-store.server"
import { insertPlayer, takeLookup } from "@/server/player-write-store.server"
import { cachedProfile } from "@/server/profile-cache.server"

const HOUR_MS = 60 * 60_000

/**
 * GitHub errors reach the client as a fixed code (`github:not-found`); the message is written in the UI per language.
 * Server-side detail stays in `cause` and the log.
 */
async function fetchFacts(login: string, onStage?: (stage: ScoutingStage) => void) {
  try {
    return await fetchPlayerFacts(login, new Date(), onStage)
  } catch (error) {
    if (error instanceof GithubError) throw new Error(`github:${error.kind}`, { cause: error })
    throw error
  }
}

/**
 * When the limit is reached or there's no token, GitHub isn't called and no quota is spent. For other errors the lookup
 * has reached GitHub; the name that wasn't found is also remembered.
 */
function classifyLookupFailure(error: unknown): LookupFailure {
  if (!(error instanceof Error)) return "costly"
  // Errors from the hourly limit and the IP limit themselves: no reason, GitHub wasn't called.
  if (error.message === "github:rate-limit" && error.cause === undefined) return "free"
  if (error.message === "limit:ip-lookups" || error.message === "bot:blocked") return "free"
  const { cause } = error
  if (!(cause instanceof GithubError)) return "costly"
  if (cause.kind === "not-found") return "not-found"
  if (cause.kind === "rate-limit" || cause.kind === "missing-token") return "free"
  return "costly"
}

const lookups = createLookupGuard({
  windowMs: HOUR_MS,
  notFoundTtlMs: NOT_FOUND_TTL_MS,
  classify: classifyLookupFailure
})

/**
 * The requester's IP bucket. Vercel writes the X-Forwarded-For header itself; a client-sent value
 * isn't used. Read at the start of the handler because the request context can be lost later in a streamed response.
 */
function requestIpBucket(): string {
  return ipBucket(getRequestIP({ xForwardedFor: true }))
}

/**
 * A listed player comes from the cached profile, as on the profile page; the database is asked only for names
 * the list doesn't have yet, which may have been added in the last few minutes.
 */
async function findPlayer(username: string): Promise<ScoredPlayer | null> {
  const list = await cachedList()
  const key = username.toLowerCase()
  if (list.players.some((player) => player.login.toLowerCase() === key)) {
    const profile = await cachedProfile(username, list)
    if (profile) return profile.player
  }
  return await getScoredPlayer(username)
}

/**
 * If the player is registered, returns without calling GitHub. Otherwise fetched once and saved;
 * saved data can't be changed later. Failed lookups also count toward the hourly limit: otherwise the GitHub quota
 * could be burned endlessly with nonexistent names, stopping new cards and refreshes.
 */
async function createPlayer(
  username: string,
  lookupBucket: string,
  isBot: Promise<boolean>,
  onStage?: (stage: ScoutingStage) => void
): Promise<ScoredPlayer> {
  const existing = await findPlayer(username)
  if (existing) return existing
  if (usesSampleData) throw new Error("sample:read-only")

  // A request joining an in-flight lookup for the same name gets no stage notifications; it only waits for the result.
  return lookups.run(username.toLowerCase(), async () => {
    // Opening a card that exists never needs the browser check; only a new GitHub lookup does, so a blocked
    // check script at worst stops someone adding a card, not reading one.
    if (await isBot) throw new Error("bot:blocked")
    if ((await countRecentPlayers()) + lookups.recentFailures() >= NEW_PLAYERS_PER_HOUR) {
      throw new Error("github:rate-limit")
    }
    // The allowance is spent only when GitHub will really be called: a registered card, an in-flight lookup and a name just
    // not found never reach here.
    // If the IP can't be read, everyone would fall into the same bucket and lock the whole site; then only the shared limit applies.
    if (lookupBucket === UNKNOWN_IP_BUCKET) {
      console.warn("[limit] istek IP'si okunamadı; kişi başı sınır atlandı")
    } else if (!(await takeLookup(lookupBucket, NEW_LOOKUPS_PER_IP))) {
      throw new Error("limit:ip-lookups")
    }

    const facts = await fetchFacts(username, onStage)
    const player = await insertPlayer({
      login: facts.login,
      fetchedAt: new Date().toISOString(),
      facts
    })
    markListStale()
    // A visit before the card existed may have left a cached "not found" page under this name.
    await purgePlayerPages([player.login], "delete")
    return player
  })
}

export const addPlayer = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(
    async ({ data }): Promise<ScoredPlayer> =>
      await createPlayer(data.username, requestIpBucket(), requestIsBot())
  )

/**
 * Does the same job as `addPlayer`; reports each stage finished while collecting GitHub data through the stream.
 * A registered player gets no stages, `done` returns directly. The error is thrown while the stream is read.
 */
export const addPlayerStream = createServerFn({ method: "POST" })
  .validator(addPlayerSchema)
  .handler(async function* ({ data }): AsyncGenerator<AddPlayerEvent> {
    // Stages arrive via callback; the queue passes them to the stream in order.
    const queue: AddPlayerEvent[] = []
    // Callbacks mutate this object; separate variables would always show their first value in the loop.
    const signal: { finished: boolean; wake?: () => void } = { finished: false }
    const push = (event: AddPlayerEvent) => {
      queue.push(event)
      signal.wake?.()
    }

    const task = createPlayer(data.username, requestIpBucket(), requestIsBot(), (stage) =>
      push({ type: "stage", ...stage })
    )
      .then((player) => push({ type: "done", player }))
      .finally(() => {
        signal.finished = true
        signal.wake?.()
      })

    for (;;) {
      const next = queue.shift()
      if (next) {
        yield next
        continue
      }
      if (signal.finished) break
      await new Promise<void>((resolve) => {
        signal.wake = resolve
      })
      signal.wake = undefined
    }
    // If there's an error it's rethrown here and reaches the loop reading the stream on the client.
    await task
  })
