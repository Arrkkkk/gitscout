import { DOCUMENTED_README_BYTES } from "@/constants/scoring.constants"

export type RepoCheckId = "description" | "readme" | "license" | "homepage" | "topics"

/** The few fields of an owned repo the checklist reads. */
export type RepoCheckInput = {
  name: string
  stars: number
  isArchived: boolean
  pushedAt: string
  hasDescription: boolean
  hasHomepage: boolean
  topicCount: number
  license: string | null
  readmeBytes: number
}

export type RepoCheck = { name: string; stars: number; missing: RepoCheckId[] }

/** How many of the owner's repos the checklist looks at, most starred first. */
const CHECKED_REPOS = 10

/** A repo with no push for longer than this is left alone: a README or license there helps nobody. */
const MAX_IDLE_MS = 365 * 24 * 60 * 60 * 1000

/**
 * What the owner's most starred live repos lack, as plain facts read from GitHub. Repos without a push in
 * the last year drop out before the ten are picked, so they don't take the place of repos still worked on.
 * Tests and CI stay out: their detection reads only the repo root, so a "missing" there could be wrong.
 */
export function repoChecks(login: string, repos: RepoCheckInput[], now: Date): RepoCheck[] {
  const special = new Set([login.toLowerCase(), ".github"])
  const pushedSince = now.getTime() - MAX_IDLE_MS
  return repos
    .filter((repo) => !repo.isArchived && !special.has(repo.name.toLowerCase()))
    .filter((repo) => new Date(repo.pushedAt).getTime() >= pushedSince)
    .sort((a, b) => b.stars - a.stars)
    .slice(0, CHECKED_REPOS)
    .map((repo) => ({
      name: repo.name,
      stars: repo.stars,
      missing: [
        ...(repo.hasDescription ? [] : ["description" as const]),
        ...(repo.readmeBytes >= DOCUMENTED_README_BYTES ? [] : ["readme" as const]),
        ...(repo.license ? [] : ["license" as const]),
        ...(repo.hasHomepage ? [] : ["homepage" as const]),
        ...(repo.topicCount > 0 ? [] : ["topics" as const])
      ]
    }))
    .filter((repo) => repo.missing.length > 0)
}

/** The documenter badge's rule, as `computeBadges` applies it: at least five live repos, 80% documented. */
const DOCUMENTER = { minRepos: 5, share: 0.8 }

/**
 * How many more live repos need a description and a README of at least 1 KB for the documenter badge; null
 * when the badge is already earned or out of reach (fewer than five live repos). Counts every owned repo, as
 * the badge does, not only the checklist's ten, and whatever their last push.
 */
export function documenterNeed(repos: RepoCheckInput[]): number | null {
  const live = repos.filter((repo) => !repo.isArchived)
  if (live.length < DOCUMENTER.minRepos) return null
  const documented = live.filter(
    (repo) => repo.hasDescription && repo.readmeBytes >= DOCUMENTED_README_BYTES
  ).length
  const need = Math.ceil(live.length * DOCUMENTER.share) - documented
  return need > 0 ? need : null
}

/** The owner's checklist: what the top repos lack, and what the documenter badge still needs. */
export type RepoReport = { repos: RepoCheck[]; documenterNeed: number | null }
