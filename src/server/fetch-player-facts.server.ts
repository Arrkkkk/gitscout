import type { ScoutingStage } from "@/types/add-player.types"
import type { CommitSample, PlayerFacts } from "@/types/player.types"
import { COMMIT_SAMPLE_SIZE, CON, IMP } from "@/constants/scoring.constants"
import type { ActiveRepoNode } from "@/schemas/github.schema"

import { buildFacts, pickActiveRepos } from "@/helpers/scoring/build-facts"
import { summarizeCommits } from "@/helpers/scoring/commit-summary"
import { orgCommitShare } from "@/helpers/scoring/compute-stats"

import {
  fetchActiveRepos,
  fetchCommitUtcOffset,
  fetchOrgPrCounts,
  fetchProfile,
  fetchStarredRepos,
  fetchYearlyContributions,
  GithubError
} from "@/server/get-github-data.server"

/**
 * Collects all of a player's data: profile, paginated repos, active repos and yearly contributions since the account's opening year.
 * `onStage` is called as each stage finishes; the UI shows the wait as real progress.
 */
export async function fetchPlayerFacts(
  login: string,
  now = new Date(),
  onStage?: (stage: ScoutingStage) => void
): Promise<PlayerFacts> {
  const profile = await fetchProfile(login)
  const user = profile.user
  if (!user) {
    throw new GithubError("Bu kullanıcı adıyla bir GitHub hesabı bulunamadı", "not-found")
  }
  onStage?.({
    stage: "profile",
    profile: { login: user.login, name: user.name, avatarUrl: user.avatarUrl }
  })

  const activeRefs = pickActiveRepos(user, now)
  const currentYear = now.getUTCFullYear()
  const firstYear = Math.min(
    new Date(user.createdAt).getUTCFullYear(),
    currentYear - CON.years.span + 1
  )
  const years = Array.from(
    { length: currentYear - firstYear + 1 },
    (_, index) => currentYear - index
  )
  const since = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString()

  const [activeNodes, yearlyResponse, starred] = await Promise.all([
    fetchActiveRepos(user.id, activeRefs, since),
    fetchYearlyContributions(user.login, years),
    fetchStarredRepos(user.login)
  ])
  onStage?.({ stage: "repos" })
  const ownOrgPrs = await fetchOrgPrCounts(user.login, maintainedOrgs(activeNodes))

  const yearly = years.map((year) => {
    const entry = yearlyResponse.user[`y${year}`]
    return {
      year,
      total: entry?.contributionCalendar.totalContributions ?? 0,
      reviews: entry?.totalPullRequestReviewContributions ?? 0
    }
  })

  const facts = buildFacts({
    user,
    mergedExternalPrs: profile.mergedPrs.issueCount,
    activeRefs,
    activeNodes,
    yearly,
    starredRepos: starred.map((repo) => ({
      name: repo.name,
      stars: repo.stargazerCount,
      forks: repo.forkCount,
      language: repo.primaryLanguage?.name ?? null
    })),
    ownOrgPrs,
    commitSampleSize: COMMIT_SAMPLE_SIZE
  })

  const { commits = [], ...kept } = facts
  const utcOffsetMinutes = await detectUtcOffset(commits)
  onStage?.({ stage: "activity" })
  // The sample is only counted: its times, messages and ids are not stored.
  const commitSummary = summarizeCommits(
    commits,
    utcOffsetMinutes === null ? null : { offsetMinutes: utcOffsetMinutes }
  )
  return { ...kept, commitSummary, utcOffsetMinutes }
}

/**
 * Organizations with a sufficient commit share: in Impact most stars are on repos the user
 * wrote to, i.e. places where the user is a maintainer. The share is computed the same way as the rule in Impact.
 */
function maintainedOrgs(nodes: Record<string, ActiveRepoNode>): string[] {
  const orgs = new Set<string>()
  for (const node of Object.values(nodes)) {
    if (node?.owner.__typename !== "Organization") continue
    const target = node.defaultBranchRef?.target
    const share = orgCommitShare({
      yearCommits: target?.yearTotal.totalCount ?? 0,
      userYearCommits: target?.mineYear.totalCount ?? 0,
      allCommits: target?.allTotal.totalCount ?? 0,
      userAllCommits: target?.mineAll.totalCount ?? 0,
      agentYearCommits: target?.agentsYear.totalCount ?? 0,
      agentAllCommits: target?.agentsAll.totalCount ?? 0
    })
    if (share >= IMP.maintainerShare) {
      const [owner] = node.nameWithOwner.split("/")
      if (owner) orgs.add(owner)
    }
  }
  return [...orgs]
}

const OFFSET_SAMPLE = 10

/** The most common time offset of recent commits; travel or a single outlier doesn't change the result. */
async function detectUtcOffset(commits: readonly CommitSample[]): Promise<number | null> {
  const sample = commits.filter((commit) => commit.sha && !commit.isMerge).slice(0, OFFSET_SAMPLE)
  const offsets = (
    await Promise.all(sample.map((commit) => fetchCommitUtcOffset(commit.repo, commit.sha)))
  ).filter((offset): offset is number => offset !== null)
  if (offsets.length === 0) return null

  // Merges and edits made in the GitHub UI are always recorded as +0000;
  // if a real local offset was seen, those zeros must not skew the result.
  const local = offsets.filter((offset) => offset !== 0)
  const candidates = local.length > 0 ? local : offsets

  const counts = new Map<number, number>()
  for (const offset of candidates) counts.set(offset, (counts.get(offset) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}
