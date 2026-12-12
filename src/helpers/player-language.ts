import type { ListPlayer, ScoredPlayer } from "@/types/player.types"
import { LANGUAGE_MIN_SHARE, LANGUAGE_SLUGS } from "@/constants/language.constants"
import type { Language } from "@/constants/language.constants"

export const LANGUAGES = Object.keys(LANGUAGE_SLUGS) as Language[]

const bySlug = new Map<string, Language>(
  LANGUAGES.map((language) => [LANGUAGE_SLUGS[language], language])
)

export function languageFromSlug(slug: string): Language | undefined {
  return bySlug.get(slug.trim().toLowerCase())
}

/**
 * Names of the languages with a big enough share. The list query works out the same in SQL; this one is
 * only for cards rescored during that read.
 */
export function mainLanguageNames(player: Pick<ScoredPlayer, "positionBreakdown">): string[] {
  return player.positionBreakdown.languages
    .filter((language) => language.share >= LANGUAGE_MIN_SHARE)
    .map((language) => language.name)
}

/** What the list carries about a player's languages; like `mainLanguageNames`, the query does the same in SQL. */
export function listLanguages(
  player: Pick<ScoredPlayer, "positionBreakdown">
): Pick<ListPlayer, "languages" | "topLanguage"> {
  const languages = mainLanguageNames(player)
  const top = player.positionBreakdown.languages[0]?.name
  return languages.length === 0 && top !== undefined
    ? { languages, topLanguage: top }
    : { languages }
}

/** The player's main languages that have a filter; markup and unknown languages are skipped. */
export function playerLanguages(player: Pick<ListPlayer, "languages">): Language[] {
  const names = new Set(player.languages)
  return LANGUAGES.filter((language) => names.has(language))
}

/** The same languages with the biggest share first, as the stored names are ordered. */
export function rankedLanguages(player: Pick<ListPlayer, "languages">): Language[] {
  const known = new Set<string>(LANGUAGES)
  return (player.languages ?? []).filter((name): name is Language => known.has(name))
}

/**
 * The languages to show for a player, biggest share first. Those with a filter come alone; without any, the
 * player's biggest languages show whatever they are (Shell, HTML), so the column is empty only when nothing is known.
 */
export function shownLanguages(player: Pick<ListPlayer, "languages" | "topLanguage">): string[] {
  const ranked = rankedLanguages(player)
  if (ranked.length > 0) return ranked
  if (player.languages && player.languages.length > 0) return player.languages
  return player.topLanguage === undefined ? [] : [player.topLanguage]
}

/** Players grouped by language, each group in leaderboard order; a player can be in several groups. */
export function playersByLanguage(players: readonly ListPlayer[]): Map<Language, ListPlayer[]> {
  const groups = new Map<Language, ListPlayer[]>()
  for (const player of players) {
    for (const language of playerLanguages(player)) {
      const group = groups.get(language)
      if (group) group.push(player)
      else groups.set(language, [player])
    }
  }
  return groups
}

/** How many players each language has, most players first. */
export function countPlayerLanguages(
  players: readonly ListPlayer[]
): { language: Language; count: number }[] {
  return [...playersByLanguage(players)]
    .map(([language, group]) => ({ language, count: group.length }))
    .sort((a, b) => b.count - a.count)
}
