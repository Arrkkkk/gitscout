import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import { topPercent } from "@/features/players/helpers/top-percent"
import { getOwnerActivity } from "@/server/player-activity-store.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** What the owner's panel on their profile compares with: the last stored measurement and recent views. */
export type OwnerProgress = {
  /** When the last measurement was taken (ISO); `null` before the first one. */
  since: string | null
  /** The overall rank then, as a top share in percent (1 is the very top). */
  topBefore: number | null
  views: number
}

/** The signed-in person's own progress; null when signed out. Read for the session's account only, never by login. */
export const getOwnerProgress = createServerFn({ method: "GET" }).handler(
  async (): Promise<OwnerProgress | null> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return null
    const { snapshot, views } = await getOwnerActivity(viewer.login)
    return {
      since: snapshot?.takenAt.toISOString() ?? null,
      topBefore: snapshot ? topPercent(snapshot.rank, snapshot.total) : null,
      views
    }
  }
)
