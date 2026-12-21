import type { ListPlayer, ScoredPlayer } from "@/types/player.types"
import { SAMPLE_LEAGUE, SAMPLE_PLAYERS } from "@/constants/sample-players.constants"
import type { SamplePlayer } from "@/constants/sample-players.constants"

import { monthDays, monthStart } from "@/helpers/league-month"
import { toListPlayer } from "@/helpers/list-player"
import { listLanguages } from "@/helpers/player-language"
import { sampleFacts } from "@/helpers/sample-facts"
import { scorePlayer } from "@/helpers/scoring/score-player"

/**
 * What the stores answer without a database (`usesSampleData`): a handful of made-up players, so the pages
 * open for anyone who clones the repository. Nothing can be written.
 */

const HOUR_MS = 60 * 60_000

/** Ranks before, for the second sample onwards. */
const SAMPLE_BASELINE_RANKS = [3, 1, 2]

const findSample = (login: string): SamplePlayer | undefined =>
  SAMPLE_PLAYERS.find((sample) => sample.login === login.toLowerCase())

function scoredSample(sample: SamplePlayer): ScoredPlayer {
  const stored = sampleFacts(sample, new Date())
  const { socialLinks, company } = stored.facts
  return {
    ...scorePlayer(stored, new Date(stored.fetchedAt)),
    ...(sample.verified ? { verified: true } : {}),
    ...(socialLinks ? { socialLinks } : {}),
    ...(company ? { company } : {})
  }
}

/** The samples as the list carries them, best first. */
export function sampleListPlayers(): ListPlayer[] {
  return SAMPLE_PLAYERS.map((sample) => {
    const { socialLinks: _links, company: _company, ...player } = scoredSample(sample)
    return { ...toListPlayer(player), ...listLanguages(player) }
  }).sort((a, b) => b.ovrExact - a.ovrExact)
}

export function sampleProfile(
  login: string
): { player: ScoredPlayer; dreamTeam: string[]; seasons: number[] } | null {
  const sample = findSample(login)
  if (!sample) return null
  return {
    player: scoredSample(sample),
    dreamTeam: sample.verified
      ? SAMPLE_PLAYERS.filter((other) => other !== sample).map((other) => other.login)
      : [],
    seasons: []
  }
}

/** The calendar and yearly totals behind the season page. */
export function sampleSeasonFacts(login: string) {
  const sample = findSample(login)
  if (!sample) return null
  const { calendar, yearly, repoCommits, ownedRepos } = sampleFacts(sample, new Date()).facts
  // Sample players have no active repos, so their own repos stand in for the year's code.
  const yearRepos = ownedRepos.map((repo) => ({ languages: repo.languages, commits: 1 }))
  return { calendar, yearly, repoCommits, yearRepos }
}

/** One sample added every hour, the newest first. */
export function sampleAdditions(): { login: string; addedAt: string }[] {
  const now = Date.now()
  return SAMPLE_PLAYERS.map((sample, index) => ({
    login: sample.login,
    addedAt: new Date(now - (index + 1) * HOUR_MS).toISOString()
  }))
}

export function sampleTrends(weeks: number): Map<string, number[]> {
  return new Map(
    SAMPLE_PLAYERS.map((sample) => [
      sample.login,
      (scoredSample(sample).year.weeklyTotals ?? []).slice(-weeks - 1, -1)
    ])
  )
}

export function sampleLeagueRow(code: string) {
  if (code !== SAMPLE_LEAGUE.code) return null
  // Joined long ago, so everyone competes for last month's title too.
  const joinedAt = new Date(0)
  return {
    name: SAMPLE_LEAGUE.name,
    ownerLogin: SAMPLE_LEAGUE.ownerLogin,
    members: SAMPLE_PLAYERS.map(({ githubId, login }) => ({ githubId, login, joinedAt }))
  }
}

/** Two recorded months before last month, so the sample league shows its history. */
export function sampleLeagueChampions(code: string) {
  if (code !== SAMPLE_LEAGUE.code) return []
  const now = new Date()
  return [2, 3].flatMap((back, index) => {
    const winner = SAMPLE_PLAYERS[index]
    return winner
      ? [
          {
            month: monthStart(now, -back),
            githubId: winner.githubId,
            login: winner.login,
            points: 200 - index * 10
          }
        ]
      : []
  })
}

/**
 * The sample players' daily contributions for last month and this one, so their league points read as
 * `leaguePoints`: full days from the 1st, the rest on the next day, as far as the month has gone.
 */
export function sampleLeagueCalendars(
  githubIds: readonly number[],
  now: Date
): Map<number, { date: string; count: number }[]> {
  const spread = (month: string, points: number) =>
    monthDays([], month, now).map((_, index) => {
      const date = new Date(Date.parse(`${month}T00:00:00Z`) + index * 86_400_000)
      return {
        date: date.toISOString().slice(0, 10),
        count: Math.max(0, Math.min(10, points - index * 10))
      }
    })
  return new Map(
    SAMPLE_PLAYERS.filter((sample) => githubIds.includes(sample.githubId)).map((sample) => [
      sample.githubId,
      [
        ...spread(monthStart(now, -1), sample.leaguePoints.last),
        ...spread(monthStart(now), sample.leaguePoints.current)
      ]
    ])
  )
}

/** Last week's ranks: the best sample is new, and the others' old order shows a rise, a fall and no change. */
export function sampleRankBaseline(): Record<string, number> {
  const [, ...others] = sampleListPlayers().map((player) => player.login)
  return Object.fromEntries(
    others.map((login, index) => [login, SAMPLE_BASELINE_RANKS[index] ?? index + 1])
  )
}

/** Two sample cards that rose last week, so the risers strip has something to draw without a database. */
export function sampleRisers(): {
  rises: { login: string; before: number; after: number }[]
  takenAt: Date | null
  previousAt: Date | null
} {
  const players = sampleListPlayers().slice(0, 2)
  const takenAt = new Date(Date.UTC(2026, 11, 14, 10))
  return {
    rises: players.map((player, index) => ({
      login: player.login,
      before: player.ovr - (index + 2),
      after: player.ovr
    })),
    takenAt,
    previousAt: new Date(takenAt.getTime() - 7 * 24 * HOUR_MS)
  }
}
