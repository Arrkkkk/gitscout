import type {
  ListPlayer,
  PlayerFacts,
  PlayerRanking,
  Position,
  PositionBreakdown,
  Rarity,
  RoleGroup,
  ScoredPlayer,
  Stat,
  StatKey,
  StoredPlayer,
  TitleRef,
  TopRepo
} from "@/types/player.types"
import {
  FULL_STACK_MIN_SHARE,
  LANGUAGE_GROUPS,
  RARITY_THRESHOLDS,
  STAT_ORDER,
  STAT_WEIGHTS,
  TITLE_BANDS,
  TITLE_MIN_SENIORITY_YEARS
} from "@/constants/scoring.constants"

import { weeklyTotals } from "@/helpers/leaderboard/weekly-totals"
import { countryFromLocation } from "@/helpers/location-country"
import { playerCountry } from "@/helpers/player-country"
import { computeArchetype } from "@/helpers/scoring/archetype"
import type { BadgeClock } from "@/helpers/scoring/commit-summary"
import { computeBadges } from "@/helpers/scoring/compute-badges"
import {
  computeStats,
  creditedStars,
  longestStreak,
  toExactDisplayScore
} from "@/helpers/scoring/compute-stats"

/** How many title options each stat and rarity has; the texts are in the message files. */
const TITLE_VARIANTS = 3

/** Stats this close to the highest stat count as equal for the title. */
const TITLE_TIE_MARGIN = 1

/** If Python is in the same repo as these languages, it's data/AI work. */
const DATA_MARKERS = new Set(["Jupyter Notebook", "Cuda"])
/** If the repo name contains one of these, Python is still data/AI work (e.g. nanoGPT, turkish-llm). */
const DATA_NAME =
  /gpt|llm|nlp|neural|learning|keras|torch|tensorflow|transformer|diffusion|bert|analy[sz]|predict|forecast|(^|[-_.])(ml|ai|rag|data)([-_.]|$)/i
/** If C# is in the same repo as these languages, it's game-engine work (Unity, Godot); otherwise .NET backend. */
const GAME_MARKERS = new Set(["ShaderLab", "HLSL", "GLSL", "GDScript"])
/** If this much of a player's Python repos (weighted) is marked as data, all of the player's Python counts as Data. */
const DATA_PROFILE_SHARE = 0.3

/** Starless practice repos barely count; popular repos weigh more logarithmically. */
const repoWeight = (stars: number) => 0.1 + Math.log10(1 + stars)

/**
 * Each repo contributes with its own language distribution, weighted by its stars.
 * Looking at total bytes let a single repo with a huge generated HTML file take over the whole profile.
 */
export function computePositionBreakdown(facts: PlayerFacts): PositionBreakdown {
  const ownedNames = new Set(
    facts.ownedRepos.map((repo) => `${facts.login}/${repo.name}`.toLowerCase())
  )
  const repos = [
    ...facts.ownedRepos,
    ...facts.activeRepos.filter(
      (repo) => repo.isOrg && !ownedNames.has(repo.nameWithOwner.toLowerCase())
    )
  ].filter((repo) => repo.languages.some((language) => language.size > 0))
  type Repo = (typeof repos)[number]
  const repoName = (repo: Repo) => ("name" in repo ? repo.name : repo.nameWithOwner)
  const hasData = (repo: Repo) =>
    repo.languages.some((language) => DATA_MARKERS.has(language.name)) ||
    DATA_NAME.test(repoName(repo))
  const hasGame = (repo: Repo) => repo.languages.some((language) => GAME_MARKERS.has(language.name))
  const pythonRepos = repos.filter((repo) =>
    repo.languages.some((language) => language.name === "Python")
  )
  const pythonWeight = pythonRepos.reduce((sum, repo) => sum + repoWeight(repo.stars), 0)
  const dataWeight = pythonRepos
    .filter(hasData)
    .reduce((sum, repo) => sum + repoWeight(repo.stars), 0)
  const isDataProfile = pythonWeight > 0 && dataWeight / pythonWeight >= DATA_PROFILE_SHARE

  const roles = new Map<RoleGroup, number>()
  const languages = new Map<string, { group: RoleGroup | null; weight: number; repos: number }>()
  let total = 0
  for (const repo of repos) {
    const size = repo.languages.reduce((sum, language) => sum + language.size, 0)
    const weight = repoWeight(repo.stars)
    const pythonIsData = isDataProfile || hasData(repo)
    const csharpIsGame = hasGame(repo)
    for (const language of repo.languages) {
      if (language.size === 0) continue
      const group =
        (language.name === "Python" && pythonIsData
          ? "Data"
          : language.name === "C#" && csharpIsGame
            ? "Game Dev"
            : LANGUAGE_GROUPS[language.name]) ?? null
      const value = (language.size / size) * weight
      total += value
      const entry = languages.get(language.name) ?? { group, weight: 0, repos: 0 }
      entry.weight += value
      entry.repos += 1
      if (group) {
        entry.group = group
        roles.set(group, (roles.get(group) ?? 0) + value)
      }
      languages.set(language.name, entry)
    }
  }

  const known = [...roles.values()].reduce((sum, value) => sum + value, 0)
  return {
    repoCount: repos.length,
    pythonAsData: isDataProfile,
    roles: [...roles.entries()]
      .map(([group, value]) => ({ group, share: known === 0 ? 0 : value / known }))
      .sort((a, b) => b.share - a.share),
    languages: [...languages.entries()]
      .map(([name, entry]) => ({
        name,
        group: entry.group,
        share: total === 0 ? 0 : entry.weight / total,
        repos: entry.repos
      }))
      .sort((a, b) => b.share - a.share)
  }
}

function positionFrom(breakdown: PositionBreakdown): Position {
  const [top] = breakdown.roles
  if (!top) return "Full Stack"
  const share = (group: RoleGroup) =>
    breakdown.roles.find((role) => role.group === group)?.share ?? 0
  if (share("Frontend") >= FULL_STACK_MIN_SHARE && share("Backend") >= FULL_STACK_MIN_SHARE) {
    return "Full Stack"
  }
  return top.group
}

export function computePosition(facts: PlayerFacts): Position {
  return positionFrom(computePositionBreakdown(facts))
}

const TOP_REPO_COUNT = 3

const mainLanguage = (languages: { name: string; size: number }[]) =>
  languages.reduce<{ name: string; size: number } | null>(
    (best, language) => (best && best.size >= language.size ? best : language),
    null
  )?.name ?? null

/** The most-starred repos among own repos and the organization repos the player contributed to. */
export function computeTopRepos(facts: PlayerFacts): TopRepo[] {
  const owned = facts.ownedRepos.map((repo) => ({
    fullName: `${facts.login}/${repo.name}`,
    stars: repo.stars,
    forks: repo.forks,
    language: mainLanguage(repo.languages),
    isOrg: false
  }))
  const ownedNames = new Set(owned.map((repo) => repo.fullName.toLowerCase()))
  // Old but popular repos that aren't in the detailed list.
  for (const repo of facts.starredRepos ?? []) {
    const fullName = `${facts.login}/${repo.name}`
    if (ownedNames.has(fullName.toLowerCase())) continue
    ownedNames.add(fullName.toLowerCase())
    owned.push({
      fullName,
      stars: repo.stars,
      forks: repo.forks,
      language: repo.language,
      isOrg: false
    })
  }
  const org = facts.activeRepos
    .filter((repo) => repo.isOrg && !ownedNames.has(repo.nameWithOwner.toLowerCase()))
    .map((repo) => ({
      fullName: repo.nameWithOwner,
      stars: repo.stars,
      forks: repo.forks,
      language: mainLanguage(repo.languages),
      isOrg: true
    }))
  return [...owned, ...org].sort((a, b) => b.stars - a.stars).slice(0, TOP_REPO_COUNT)
}

function computeClub(facts: PlayerFacts): string | null {
  const company = facts.company?.trim().replace(/^@/, "").split(/[\s,]/)[0]
  if (company) return company
  return facts.topOrg
}

/**
 * The unrounded overall score (two decimals). Not visible on the card; stored to order players who
 * meet at the same integer and to see who is really ahead.
 */
function computeOvrExact(stats: Record<StatKey, Stat>): number {
  const keys = Object.keys(STAT_WEIGHTS).filter((key): key is StatKey => key in stats)
  const raw = keys.reduce((sum, key) => sum + stats[key].raw * STAT_WEIGHTS[key], 0)
  return Math.round(toExactDisplayScore(raw) * 100) / 100
}

export function computeOvr(stats: Record<StatKey, Stat>): number {
  return Math.round(computeOvrExact(stats))
}

export function computeRarity(ovr: number): Rarity {
  return RARITY_THRESHOLDS.find((threshold) => ovr >= threshold.min)?.rarity ?? "bronze"
}

/** A simple, stable hash so the same user always gets the same pick. */
function hash(text: string): number {
  let value = 0
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0
  return value
}

/** The strongest stats among `keys`, within the tie margin of the best. */
function strongestStats(stats: Record<StatKey, Stat>, keys: StatKey[]): StatKey[] {
  const top = Math.max(...keys.map((key) => stats[key].raw))
  return keys.filter((key) => stats[key].raw >= top - TITLE_TIE_MARGIN)
}

function seniorityYears(stats: Record<StatKey, Stat>): number {
  const { summary } = stats.exp
  return summary.key === "exp" ? summary.years : 0
}

/** The title's strength inside its rarity: icon titles by username, the others by the overall score. */
function titleVariant(rarity: Rarity, ovr: number, seed: number): number {
  if (rarity === "icon") return (seed >>> 4) % TITLE_VARIANTS
  const [middle, high] = TITLE_BANDS[rarity]
  return ovr >= high ? 2 : ovr >= middle ? 1 : 0
}

/**
 * The title comes from the strongest stat. For top players several stats hit the cap, so
 * ties are broken stably by username; that way legends don't pile up on the same title.
 * A young account whose stats all sit near the floor can still have Seniority on top; it gets
 * a Seniority title only once it has the years to back it.
 */
export function computeTitle(
  login: string,
  stats: Record<StatKey, Stat>,
  rarity: Rarity,
  ovr: number
): TitleRef {
  const seed = hash(login)
  let tied = strongestStats(stats, STAT_ORDER)
  let stat = tied[seed % tied.length] ?? "act"
  if (stat === "exp" && seniorityYears(stats) < TITLE_MIN_SENIORITY_YEARS) {
    tied = strongestStats(
      stats,
      STAT_ORDER.filter((key) => key !== "exp")
    )
    stat = tied[seed % tied.length] ?? "act"
  }
  return { stat, rarity, variant: titleVariant(rarity, ovr, seed) }
}

/**
 * The player's overall rank, rank in their own position and rank in their own country. Counted by the decimal
 * score; only those whose decimal score is also equal share the same rank.
 */
export function computeRanking(player: ListPlayer, all: ListPlayer[]): PlayerRanking {
  const samePosition = all.filter((other) => other.position === player.position)
  const ahead = (other: ListPlayer) => other.ovrExact > player.ovrExact
  const country = playerCountry(player)
  const sameCountry = country ? all.filter((other) => playerCountry(other) === country) : []
  return {
    overall: 1 + all.filter(ahead).length,
    total: all.length,
    inPosition: 1 + samePosition.filter(ahead).length,
    positionTotal: samePosition.length,
    inCountry: country
      ? { country, rank: 1 + sameCountry.filter(ahead).length, total: sameCountry.length }
      : null
  }
}

/** Produces the whole card from the stored facts. A pure function: same input, same card. */
export function scorePlayer(player: StoredPlayer, now = new Date()): ScoredPlayer {
  const { facts } = player
  const stats = computeStats(facts, now)
  const ovrExact = computeOvrExact(stats)
  const ovr = Math.round(ovrExact)
  const rarity = computeRarity(ovr)
  // Without a known local time, no hour badges are given at all; a default time zone would produce a wrong badge.
  const clock: BadgeClock | null = player.timezone
    ? { timeZone: player.timezone }
    : facts.utcOffsetMinutes != null
      ? { offsetMinutes: facts.utcOffsetMinutes }
      : null
  const badges = computeBadges(facts, clock, now)
  const positionBreakdown = computePositionBreakdown(facts)

  return {
    login: facts.login,
    name: facts.name?.trim() || facts.login,
    avatarUrl: facts.avatarUrl,
    club: computeClub(facts),
    country: countryFromLocation(facts.location),
    position: positionFrom(positionBreakdown),
    positionBreakdown,
    topRepos: computeTopRepos(facts),
    ovr,
    ovrExact,
    rarity,
    title: computeTitle(facts.login, stats, rarity, ovr),
    archetype: computeArchetype(stats, rarity),
    stats,
    year: {
      commits: facts.lastYear.commits,
      prs: facts.lastYear.prs,
      reviews: facts.lastYear.reviews,
      issues: facts.lastYear.issues,
      activeDays: facts.calendar.filter((day) => day.count > 0).length,
      longestStreak: longestStreak(facts.calendar),
      weeklyTotals: weeklyTotals(facts.calendar)
    },
    career: {
      followers: facts.followers,
      stars: Math.round(creditedStars(facts)),
      contributions: facts.yearly.reduce((sum, year) => sum + year.total, 0)
    },
    badges,
    fetchedAt: player.fetchedAt
  }
}
