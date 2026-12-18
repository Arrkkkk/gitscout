import { createServerFn } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { z } from "zod"

import { documenterNeed, repoChecks } from "@/helpers/repo-checks"
import type { RepoReport } from "@/helpers/repo-checks"
import { sameLogin } from "@/helpers/same-login"

import { getOwnedRepoFields } from "@/server/player-store.server"
import { getCurrentViewer } from "@/server/viewer.server"

/** The repo checklist, only for the profile's signed-in owner; anyone else gets an empty report. */
export const getRepoChecks = createServerFn({ method: "GET" })
  .validator(z.object({ login: z.string() }))
  .handler(async ({ data }): Promise<RepoReport> => {
    setResponseHeader("Cache-Control", "private, no-store")
    const viewer = await getCurrentViewer()
    const own = viewer?.playerLogin
    if (!own || !sameLogin(own, data.login)) return { repos: [], documenterNeed: null }
    const repos = await getOwnedRepoFields(own)
    return {
      repos: repoChecks(own, repos, new Date()),
      documenterNeed: documenterNeed(repos)
    }
  })
