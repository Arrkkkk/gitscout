import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import type { YearCard } from "@/types/year-card.types"

import { getCurrentViewer } from "@/server/viewer.server"
import { getYearEndCards } from "@/server/year-card-store.server"

/** The signed-in person's kept year-end cards; never cached between people. */
export const getMyYearCards = createServerFn({ method: "GET" }).handler(
  async (): Promise<YearCard[]> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    return viewer ? getYearEndCards(viewer.githubId, viewer.login) : []
  }
)
