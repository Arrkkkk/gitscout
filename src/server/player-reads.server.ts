import { notFound } from "@tanstack/react-router"
import { createServerOnlyFn } from "@tanstack/react-start"

import type { ListPlayer, ScoredPlayer } from "@/types/player.types"
import type { SeasonReport } from "@/types/season.types"
import { usernameSchema } from "@/schemas/player.schema"

import { toListPlayer, withLiveEntry } from "@/helpers/list-player"
import { computeSeason, SEASON_YEAR, seasonStanding } from "@/helpers/season/season"
import { frozenSeasonFacts, isFreezeWindow, isSeasonClosed } from "@/helpers/season/season-freeze"
import type { SeasonRival } from "@/helpers/season/season-highlight"
import { seasonFieldRank, seasonLanguageRank, seasonRival } from "@/helpers/season/season-highlight"
import { seasonLanguages } from "@/helpers/season/season-languages"
import type { LanguageShare } from "@/helpers/season/season-languages"
import { seasonMentors } from "@/helpers/season/season-mentors"
import { seasonRepos } from "@/helpers/season/season-story"

import { cachedLanguageMixes, cachedList, cachedPlayers } from "@/server/list-cache.server"
import { cachedProfile } from "@/server/profile-cache.server"
import { cachedFrozenSeason, cachedSeasonFacts } from "@/server/season-cache.server"
import { freezeSeason } from "@/server/season-freeze.server"
import { getSeasonFacts } from "@/server/season-store.server"

/**
 * The first `limit` players of the cached list and the data's timestamp; for the public `/api/top.json`.
 * `createServerOnlyFn` is required: a plain function pulled the database client into the browser
 * bundle via the route file and the page crashed on load.
 */
export const getTopPlayers = createServerOnlyFn(
  async (limit: number): Promise<{ generatedAt: string; players: ListPlayer[] }> => {
    const { at, players } = await cachedList()
    return { generatedAt: new Date(at).toISOString(), players: players.slice(0, limit) }
  }
)

/**
 * A player's place in the overall ranking for the README badge; `null` if not registered. Read from the cached
 * list, so requests coming from GitHub's image proxy don't load the database.
 */
export const getBadgePlayer = createServerOnlyFn(
  async (login: string): Promise<{ rank: number; player: ListPlayer } | null> => {
    const key = login.toLowerCase()
    const players = await cachedPlayers()
    const index = players.findIndex((player) => player.login.toLowerCase() === key)
    const player = players[index]
    return player ? { rank: index + 1, player } : null
  }
)

/**
 * One player's season report, for the page and for its link preview. Throws `notFound` when the player or
 * the season can't be shown.
 */
export const loadSeasonReport = createServerOnlyFn(
  async (data: { username: string; year?: number; locale: "en" | "tr" }): Promise<SeasonReport> => {
    const username = usernameSchema.safeParse(data.username)
    if (!username.success) throw notFound()
    const year = data.year ?? SEASON_YEAR
    const now = new Date()
    const closed = isSeasonClosed(year, now)
    // A past season exists only as a frozen row; only the current season can be shown live.
    if (year !== SEASON_YEAR && !closed) throw notFound()
    // The list and the profile groups are shared copies: a listed player costs no card read here.
    const list = await cachedList()
    const [profile, stored] = await Promise.all([
      cachedProfile(username.data, list),
      closed ? cachedFrozenSeason(username.data, year) : null
    ])
    const player = profile?.player
    if (!player) throw notFound()
    const { players: all, entry: self } = withLiveEntry(list.players, player)
    let frozen = stored
    if (closed && !frozen) {
      try {
        frozen = await freezeSeason(player.login, year, { now, db: "app" })
      } catch (error) {
        // The page still opens from the rolling calendar; the hourly job freezes the season later.
        console.error("[season] freeze on view failed", player.login, error)
      }
    }
    // The rolling calendar is ~14 KB, so it is read only when no frozen row answers for the season. Once the
    // freezing window has passed, a season without a row stays unknown.
    const live = !frozen && year === SEASON_YEAR && (!closed || isFreezeWindow(year, now))
    const facts = !live
      ? null
      : self
        ? await cachedSeasonFacts(username.data, self.fetchedAt)
        : await getSeasonFacts(username.data)
    const source = frozen ? frozenSeasonFacts(frozen) : facts
    const season = source ? computeSeason(source, year) : null
    if (!source || !season) throw notFound()
    // Everyone's biggest languages with their shares, shared and read every few hours: the mentor match.
    const mixes = await cachedLanguageMixes()
    const fieldRank = seasonFieldRank(self ?? toListPlayer(player), all)
    return {
      player,
      card: frozen?.card ?? toListPlayer(player),
      season,
      final: frozen !== null,
      generatedAt: now.toISOString(),
      career: source.yearly.filter((entry) => entry.year <= year).sort((a, b) => a.year - b.year),
      standing: seasonStanding(self ?? player, all),
      fieldRank,
      ...rivalOf(seasonRival(self ?? toListPlayer(player), all, mixes, data.locale)),
      // Matched on the season's card, so a frozen bronze season keeps its mentors after the card moves up.
      mentors: seasonMentors(
        {
          ...(self ?? toListPlayer(player)),
          ...(frozen ? { rarity: frozen.card.rarity, ovrExact: frozen.card.ovrExact } : {})
        },
        all,
        mixes
      ),
      // From the same cached list as the rest: no extra query.
      languageRank: seasonLanguageRank(self ?? toListPlayer(player), all, fieldRank.country),
      // A frozen season keeps the repos it was frozen with; the live window would drift into the next year.
      repos: seasonRepos((frozen ? frozen.repoCommits : facts?.repoCommits) ?? [], player.login),
      languages: seasonLanguagesOrCard(
        frozen ? frozen.languages : seasonLanguages(facts?.yearRepos ?? []),
        player
      )
    }
  }
)

/**
 * The year's own languages, or the card's all-time ones when the year has none to show: a season frozen
 * before they were kept, or a year whose commits all went to other people's repos, whose languages aren't
 * stored (about one card in five).
 */
function seasonLanguagesOrCard(
  year: LanguageShare[] | undefined,
  player: ScoredPlayer
): LanguageShare[] {
  if (year && year.length > 0) return year
  return player.positionBreakdown.languages.map(({ name, share }) => ({ name, share }))
}

/** Cached list data for the given logins, keyed by lower-case login; for other server code. */
export const findListPlayers = createServerOnlyFn(
  async (logins: readonly string[]): Promise<Map<string, ListPlayer>> => {
    const wanted = new Set(logins.map((login) => login.toLowerCase()))
    return new Map(
      (await cachedPlayers()).flatMap((player) =>
        wanted.has(player.login.toLowerCase())
          ? [[player.login.toLowerCase(), player] as const]
          : []
      )
    )
  }
)

/**
 * The season page. A closed season is read from its frozen row (frozen on first view if the hourly job
 * hasn't reached the player yet); an open one is computed from the card's rolling calendar.
 */
const rivalOf = (rival: SeasonRival | null) => ({
  rival: rival?.player ?? null,
  rivalLocal: rival?.local ?? false,
  rivalMatch: rival?.match ?? null
})
