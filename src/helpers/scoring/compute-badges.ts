import type { Badge, PlayerFacts } from "@/types/player.types"
import { DOCUMENTED_README_BYTES } from "@/constants/scoring.constants"

import type { BadgeClock } from "@/helpers/scoring/commit-summary"
import { summarizeCommits } from "@/helpers/scoring/commit-summary"
import {
  activeWeeks,
  automatedCommits,
  checkSuccessRate,
  creditedStars,
  externalPrs,
  longestStreak,
  significantLanguages
} from "@/helpers/scoring/compute-stats"

/** Converts a 0-1 ratio to a 0-100 integer; the UI chooses the format (`%45` or `45%`). */
const percent = (value: number) => Math.round(value * 100)
const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000
const TEAM_MIN_COMMITS = 10

/**
 * Rule-based badges; they only reward achievements and don't affect the overall score. Texts are written in the UI by language.
 * Hour-based badges are computed in the player's time zone.
 */
export function computeBadges(facts: PlayerFacts, clock: BadgeClock | null, now: Date): Badge[] {
  const badges: Badge[] = []
  // Records fetched before the summary still carry their commits; those are counted here until they refresh.
  const summary = facts.commitSummary ?? summarizeCommits(facts.commits ?? [], clock)
  const n = summary.sampled
  if (summary.timed && n >= 30) {
    const night = summary.night / n
    if (night >= 0.2) {
      badges.push({
        id: "night-owl",
        values: { pct: percent(night) }
      })
    }
    const early = summary.early / n
    if (early >= 0.2) {
      badges.push({
        id: "early-bird",
        values: { pct: percent(early) }
      })
    }
    const weekend = summary.weekend / n
    if (weekend >= 0.3) {
      badges.push({
        id: "weekend-warrior",
        values: { pct: percent(weekend) }
      })
    }
  }

  const streak = longestStreak(facts.calendar)
  if (streak >= 30) {
    badges.push({
      id: "marathon",
      values: { days: streak }
    })
  }

  const checks = checkSuccessRate(facts)
  if (checks.total >= 10 && checks.rate >= 0.9) {
    badges.push({
      id: "green-tick",
      values: { total: checks.total, pct: percent(checks.rate) }
    })
  }

  const languages = significantLanguages(facts)
  if (languages.length >= 5) {
    badges.push({
      id: "polyglot",
      values: {
        count: languages.length,
        languages: languages.map((language) => language.name).join(", ")
      }
    })
  }

  if (n >= 30) {
    const conventional = summary.conventional / n
    if (conventional >= 0.8) {
      badges.push({
        id: "conventional-disciple",
        values: { pct: percent(conventional) }
      })
    }
  }

  const stars = Math.round(creditedStars(facts))
  if (stars >= 1000) {
    badges.push({
      id: "star-collector",
      values: { stars }
    })
  }

  const prs = externalPrs(facts)
  if (prs >= 20) {
    badges.push({
      id: "oss-ambassador",
      values: { prs }
    })
  }

  const active = facts.activeRepos.length
  const tested = facts.activeRepos.filter((repo) => repo.hasTests).length
  if (active >= 3 && tested / active >= 0.9) {
    badges.push({
      id: "test-obsessed",
      values: { active, tested }
    })
  }

  const humanCommits = facts.lastYear.commits - automatedCommits(facts)
  if (humanCommits >= 1000) {
    badges.push({
      id: "commit-machine",
      values: { commits: humanCommits }
    })
  }

  if (facts.lastYear.prs >= 100) {
    badges.push({
      id: "pr-machine",
      values: { prs: facts.lastYear.prs }
    })
  }

  if (facts.lastYear.reviews >= 100) {
    badges.push({
      id: "code-reviewer",
      values: { reviews: facts.lastYear.reviews }
    })
  }

  if (facts.followers >= 1000) {
    badges.push({
      id: "community-leader",
      values: { followers: facts.followers }
    })
  }

  const orgRepos = facts.activeRepos.filter(
    (repo) => repo.isOrg && repo.userYearCommits >= TEAM_MIN_COMMITS
  ).length
  if (orgRepos >= 2) {
    badges.push({
      id: "team-player",
      values: { repos: orgRepos, min: TEAM_MIN_COMMITS }
    })
  }

  const liveRepos = facts.ownedRepos.filter((repo) => !repo.isArchived)
  const documented = liveRepos.filter(
    (repo) => repo.hasDescription && repo.readmeBytes >= DOCUMENTED_README_BYTES
  ).length
  if (liveRepos.length >= 5 && documented / liveRepos.length >= 0.8) {
    badges.push({
      id: "documenter",
      values: { total: liveRepos.length, documented }
    })
  }

  const years = Math.floor((now.getTime() - new Date(facts.createdAt).getTime()) / YEAR_MS)
  if (years >= 10) {
    badges.push({
      id: "veteran",
      values: { years }
    })
  }

  const weeks = activeWeeks(facts.calendar)
  if (weeks >= 40) {
    badges.push({
      id: "regular",
      values: { weeks }
    })
  }

  return badges
}
