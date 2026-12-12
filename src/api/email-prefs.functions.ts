import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"

import { emailPrefsInputSchema } from "@/schemas/email-prefs.schema"
import type { EmailPrefs } from "@/schemas/email-prefs.schema"

import { getAccountEmailPrefs, setAccountEmailPrefs } from "@/server/account-store.server"
import { requireViewer } from "@/server/viewer-guard.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** The signed-in owner's email choices; null when signed out. */
export const getEmailPrefs = createServerFn({ method: "GET" }).handler(
  async (): Promise<EmailPrefs | null> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    if (!viewer) return null
    return getAccountEmailPrefs(viewer.githubId)
  }
)

/** Saves the signed-in owner's email choices; any signed-in account may choose, verified or not. */
export const updateEmailPrefs = createServerFn({ method: "POST" })
  .validator(emailPrefsInputSchema)
  .handler(async ({ data }): Promise<void> => {
    const viewer = await requireViewer()
    await setAccountEmailPrefs(viewer.githubId, data)
  })
