import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import { getAccountAiToolsHidden, setAccountAiToolsHidden } from "@/server/account-store.server"
import { purgePlayerPages } from "@/server/cdn-cache.server"
import { markListStale } from "@/server/list-cache.server"
import { requireEligibleViewer } from "@/server/viewer-guard.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** Whether the signed-in, verified owner hid the AI assist card; null when signed out or not verified. */
export const getAiToolsHidden = createServerFn({ method: "GET" }).handler(
  async (): Promise<boolean | null> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer?.eligible) return null
    return getAccountAiToolsHidden(viewer.githubId)
  }
)

/**
 * Hides or shows the signed-in, verified owner's AI assist card. The person is read only from the session
 * cookie, so nobody can change another profile.
 */
export const updateAiToolsHidden = createServerFn({ method: "POST" })
  .validator(z.object({ hidden: z.boolean() }))
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireEligibleViewer()
    const updated = await setAccountAiToolsHidden(viewer.githubId, data.hidden)
    if (!updated) throw new Error("account:not-eligible")
    markListStale()
    // The AI card shows on the public profile: the owner sees the change on the next load.
    await purgePlayerPages([viewer.login], "delete")
  })
