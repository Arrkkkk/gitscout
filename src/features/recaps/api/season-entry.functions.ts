import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import type { ListPlayer } from "@/types/player.types"

import { toListPlayer } from "@/helpers/list-player"

import { cachedPlayers } from "@/server/list-cache.server"
import { getScoredPlayer } from "@/server/player-store.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** Who is looking at the recap link: nobody, or the signed-in person with their card when they have one. */
export type SeasonEntry = { login: string; card: ListPlayer | null } | null

/**
 * The signed-in person and their card, for the recap link's landing page. The card comes from the cached list;
 * only a card too new for the list is read from the database. Personal, so never cached.
 */
export const getSeasonEntry = createServerFn({ method: "GET" }).handler(
  async (): Promise<SeasonEntry> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return null
    const login = viewer.login.toLowerCase()
    const listed = (await cachedPlayers()).find((player) => player.login.toLowerCase() === login)
    if (listed) return { login: viewer.login, card: listed }
    const scored = await getScoredPlayer(viewer.login)
    return { login: viewer.login, card: scored ? toListPlayer(scored) : null }
  }
)
