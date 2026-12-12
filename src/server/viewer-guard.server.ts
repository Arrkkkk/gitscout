import { createServerOnlyFn } from "@tanstack/react-start"

import type { Viewer } from "@/server/session.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** Who is asking, read only from the session cookie; throws `account:signed-out` without one. */
export const requireViewer = createServerOnlyFn(async (): Promise<Viewer> => {
  const viewer = await getCurrentViewer()
  if (!viewer) throw new Error("account:signed-out")
  return viewer
})

/** A signed-in and verified viewer; throws `account:signed-out` first, then `account:not-eligible`. */
export const requireEligibleViewer = createServerOnlyFn(async (): Promise<Viewer> => {
  const viewer = await requireViewer()
  if (!viewer.eligible) throw new Error("account:not-eligible")
  return viewer
})
