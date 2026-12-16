import { createServerOnlyFn } from "@tanstack/react-start"

import type { ListPlayer, Top, TopEntry, TopSubject } from "@/types/player.types"
import { COUNTRY_PAGE_MIN, TOP_PAGE_LIMIT } from "@/constants/country-pages.constants"
import { LANGUAGE_PAGE_MIN, LANGUAGE_SLUGS } from "@/constants/language.constants"

import { countryFromSlug, countrySlug, playersByCountry } from "@/helpers/leaderboard/country-pages"
import { countrySummary } from "@/helpers/leaderboard/country-summary"
import { languageFromSlug, playersByLanguage } from "@/helpers/player-language"

import { cachedPlayers } from "@/server/list-cache.server"

export type TopGroup = TopSubject & { slug: string; min: number; players: ListPlayer[] }

export const countryGroups = (players: ListPlayer[]): TopGroup[] =>
  [...playersByCountry(players)].map(([country, group]) => ({
    kind: "country",
    country,
    slug: countrySlug(country),
    min: COUNTRY_PAGE_MIN,
    players: group
  }))

export const languageGroups = (players: ListPlayer[]): TopGroup[] =>
  [...playersByLanguage(players)].map(([language, group]) => ({
    kind: "language",
    language,
    slug: LANGUAGE_SLUGS[language],
    min: LANGUAGE_PAGE_MIN,
    players: group
  }))

/** Groups big enough for a page, biggest first. */
const openGroups = (groups: TopGroup[]): TopGroup[] =>
  groups
    .filter((group) => group.players.length >= group.min)
    .sort((a, b) => b.players.length - a.players.length)

/** Open groups as hub entries: name, size and the number one. */
export const topEntries = (groups: TopGroup[]): TopEntry[] =>
  openGroups(groups).flatMap(({ players: group, min: _min, ...rest }) => {
    const [leader] = group
    return leader
      ? [{ ...rest, total: group.length, leader, rarityCounts: countrySummary(group).rarityCounts }]
      : []
  })

/** The country or language behind a `/top/…` segment; their segments never overlap. */
function topGroupFromSlug(slug: string, players: ListPlayer[]): TopGroup | null {
  const country = countryFromSlug(slug)
  if (country) {
    return {
      kind: "country",
      country,
      slug: countrySlug(country),
      min: COUNTRY_PAGE_MIN,
      players: playersByCountry(players).get(country) ?? []
    }
  }
  const language = languageFromSlug(slug)
  if (!language) return null
  return {
    kind: "language",
    language,
    slug: LANGUAGE_SLUGS[language],
    min: LANGUAGE_PAGE_MIN,
    players: playersByLanguage(players).get(language) ?? []
  }
}

/**
 * One top page's data by its URL segment, or null for an unknown segment. Server-only so the page and its
 * link preview image read the same cached list.
 */
export const findTop = createServerOnlyFn(async (slug: string): Promise<Top | null> => {
  const group = topGroupFromSlug(slug, await cachedPlayers())
  if (!group) return null
  const { players, ...rest } = group
  return {
    ...rest,
    unlocked: players.length >= group.min,
    ...countrySummary(players),
    players: players
      .slice(0, TOP_PAGE_LIMIT)
      .map((player, index) => ({ ...player, rank: index + 1 }))
  }
})

/** URL segments of the countries and languages that have a page, for the sitemap. */
export const getTopPageSlugs = createServerOnlyFn(async (): Promise<string[]> => {
  const players = await cachedPlayers()
  return openGroups([...countryGroups(players), ...languageGroups(players)]).map(
    (group) => group.slug
  )
})
