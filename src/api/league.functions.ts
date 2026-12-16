import { notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import type { League, MyLeague } from "@/types/league.types"
import { createLeagueSchema, leagueCodeSchema } from "@/schemas/league.schema"

import { daysLeft, monthStart } from "@/helpers/league-month"

import { refreshFriendLeagues } from "@/server/friend-leagues.server"
import {
  getLeaguesOf,
  insertLeague,
  insertLeagueMember,
  removeLeague,
  removeLeagueMember
} from "@/server/league-store.server"
import { findLeague } from "@/server/leagues.server"
import { requireViewer } from "@/server/viewer-guard.server"
import { getCurrentViewer } from "@/server/viewer.server"

const codeInput = z.object({ code: z.string() })

/** A league for anyone with its link. The result never depends on who is looking. */
export const getLeague = createServerFn({ method: "GET" })
  .validator(codeInput)
  .handler(async ({ data }): Promise<League> => {
    const league = await findLeague(data.code)
    if (!league) throw notFound()
    return league
  })

/** The signed-in person's own leagues; never cached between people. */
export const getMyLeagues = createServerFn({ method: "GET" }).handler(
  async (): Promise<MyLeague[]> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return []
    const now = new Date()
    const month = monthStart(now)
    const leagues = await getLeaguesOf(viewer.githubId, month)
    return leagues.map((league) => ({ ...league, daysLeft: daysLeft(month, now) }))
  }
)

export const createLeague = createServerFn({ method: "POST" })
  .validator(createLeagueSchema)
  .handler(async ({ data }): Promise<{ code: string }> => {
    const viewer = await requireViewer()
    const code = await insertLeague(viewer.githubId, data.name)
    if (!code) throw new Error("league:too-many")
    return { code }
  })

export const joinLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await insertLeagueMember(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
    await refreshFriendLeagues()
  })

export const leaveLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    if (!(await removeLeagueMember(viewer.githubId, data.code))) throw new Error("league:not-found")
    await refreshFriendLeagues()
  })

export const deleteLeague = createServerFn({ method: "POST" })
  .validator(z.object({ code: leagueCodeSchema }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    const result = await removeLeague(viewer.githubId, data.code)
    if (result !== "ok") throw new Error(`league:${result}`)
    await refreshFriendLeagues()
  })
