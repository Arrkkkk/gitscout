import { createServerOnlyFn } from "@tanstack/react-start"
import { z } from "zod"

import { FRIEND_LEAGUE_PUBLIC_MIN } from "@/constants/league.constants"

import { monthStart } from "@/helpers/league-month"

import { usesSampleData } from "@/env.server"
import { getFriendLeagueRows } from "@/server/company-store.server"
import type { FriendLeagueRow } from "@/server/company-store.server"
import { readShared, writeShared } from "@/server/shared-cache.server"

/**
 * Friend leagues are kept apart from the company data: a join or a leave rewrites only this small entry, so the
 * board shows a new member within a minute without reading every company again.
 */
const SHARED_KEY = "friend-leagues:v1"
/** Points come from calendars that refresh daily at best; membership changes rewrite the entry anyway. */
const DATA_MS = 30 * 60_000
/** How long a server trusts its own copy before asking the shared one, which a join elsewhere may have rewritten. */
const LOCAL_MS = 60_000
const SHARED_TTL_S = 24 * 60 * 60

const dataSchema = z.object({
  at: z.number(),
  month: z.string(),
  friends: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      members: z.array(z.object({ githubId: z.number(), login: z.string(), points: z.number() }))
    })
  )
})

type FriendData = z.infer<typeof dataSchema>

let local: { data: FriendData; checkedAt: number } | null = null
let loading: Promise<FriendData> | null = null
/** Bumped by every refresh, so a read that started before a join can't put the older rows back. */
let generation = 0

const isUsable = (data: FriendData, month: string) =>
  data.month === month && Date.now() - data.at < DATA_MS

async function loadFresh(month: string): Promise<FriendData> {
  const friends: FriendLeagueRow[] = await getFriendLeagueRows(month, FRIEND_LEAGUE_PUBLIC_MIN)
  return { at: Date.now(), month, friends }
}

/** The friend leagues big enough for the public board, with this month's points. */
export const cachedFriendLeagues = createServerOnlyFn(async (): Promise<FriendLeagueRow[]> => {
  const month = monthStart(new Date())
  if (local && local.data.month === month && Date.now() - local.checkedAt < LOCAL_MS) {
    return local.data.friends
  }
  const started = generation
  loading ??= (async () => {
    const shared = usesSampleData ? null : await readShared(SHARED_KEY, dataSchema)
    if (shared && isUsable(shared, month)) return shared
    try {
      const fresh = await loadFresh(month)
      if (!usesSampleData && started === generation)
        await writeShared(SHARED_KEY, fresh, SHARED_TTL_S)
      return fresh
    } catch (error) {
      const stale = [local?.data, shared].find((data) => data?.month === month)
      if (!stale) throw new Error("Could not load the friend leagues", { cause: error })
      console.error("[friend-leagues] load failed, serving an older copy", error)
      return stale
    }
  })().finally(() => {
    loading = null
  })
  const data = await loading
  // A refresh may have landed while this read was out: keep whichever copy is newer.
  if (!local || data.at >= local.data.at) local = { data, checkedAt: Date.now() }
  return data.friends
})

/**
 * Reads the friend leagues again after someone joins, leaves or deletes one, and hands the result to every
 * server through the shared cache. A failure is reported, never thrown: the membership change already happened.
 */
export const refreshFriendLeagues = createServerOnlyFn(async (): Promise<void> => {
  generation += 1
  try {
    const data = await loadFresh(monthStart(new Date()))
    local = { data, checkedAt: Date.now() }
    if (!usesSampleData) await writeShared(SHARED_KEY, data, SHARED_TTL_S)
  } catch (error) {
    local = null
    console.error("[friend-leagues] refresh failed", error)
  }
})
