import { createServerFn } from "@tanstack/react-start"
import { z } from "zod"

import { siteConfig } from "@/config/site.config"

import { cacheServerFnAnswer } from "@/server/cdn-cache.server"
import { githubApi } from "@/server/github.server"

/** The star count changes slowly; the server instance caches it for this long to avoid calling GitHub on every visit. */
const STARS_CACHE_MS = 10 * 60_000

const repoSchema = z.object({ stargazers_count: z.number() })

const repoPath = () => new URL(siteConfig.links.github).pathname

let starsCache: { at: number; stars: number } | null = null

/**
 * The star count of the site's GitHub repo. Returns `null` if GitHub does not respond:
 * the button works without a count, and an error must not break the page.
 */
export const getRepoStars = createServerFn({ method: "GET" }).handler(async () => {
  // One answer per CDN region every ten minutes instead of one per visit; the header asks on every page.
  cacheServerFnAnswer({ maxAgeSeconds: STARS_CACHE_MS / 1000 })
  if (starsCache && Date.now() - starsCache.at < STARS_CACHE_MS) return starsCache.stars

  try {
    const repo = await githubApi.get(`/repos${repoPath()}`, {
      schema: repoSchema,
      timeoutMs: 5000
    })
    starsCache = { at: Date.now(), stars: repo.stargazers_count }
    return repo.stargazers_count
  } catch (error) {
    console.error("Could not fetch repository stars", error)
    return starsCache?.stars ?? null
  }
})
