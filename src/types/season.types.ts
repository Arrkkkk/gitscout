import type { ListPlayer, ScoredPlayer } from "@/types/player.types"

import type { Season, SeasonStanding } from "@/helpers/season/season"
import type { SeasonFieldRank, SeasonLanguageRank } from "@/helpers/season/season-highlight"
import type { LanguageShare } from "@/helpers/season/season-languages"
import type { SeasonMentors } from "@/helpers/season/season-mentors"

export type YearlyTotal = { year: number; total: number; reviews?: number }

/** Commits to one public repo over GitHub's last-year window. */
export type RepoCommitCount = { repo: string; commits: number }

/**
 * A closed season as stored in `gitscout.seasons`. Only raw figures are kept: the season's numbers are
 * computed again on read, so a formula fix reaches frozen seasons too. Rows are never updated.
 */
export type FrozenSeason = {
  /** Bumped when the stored shape changes; readers handle every version ever written. */
  format: 1
  login: string
  githubId: number
  year: number
  /** Daily contributions from 1 January, one entry per day of the year. */
  counts: number[]
  /** GitHub's own total and review count for the year. */
  total: number
  reviews: number
  /** Totals for every year since the account opened, as stored with the card when frozen. */
  yearly: YearlyTotal[]
  /**
   * Public repos with commits over the last year as stored with the card when frozen; the summary's
   * repo line. Added after the first rows were written, so it is optional rather than a format bump:
   * older rows simply show no repo line.
   */
  repoCommits?: RepoCommitCount[]
  /**
   * The languages of the code the player wrote over the year, as worked out when frozen. Optional like
   * `repoCommits`: rows frozen before it existed fall back to the card's all-time languages.
   */
  languages?: LanguageShare[]
  /**
   * The card as it stood at freezing time: rating, six stats, tier, position, title and country. Fields
   * added at read time (verified, special days, chosen card face) are left out.
   */
  card: ListPlayer
}

/** Everything the season page renders for one player. */
export type SeasonReport = {
  player: ScoredPlayer
  /** The card the season shows: the frozen one once the season closes, the live one until then. */
  card: ListPlayer
  season: Season
  /** True once the season is frozen; until then the numbers move with every refresh. */
  final: boolean
  /** When the server built the report (ISO); the calendar marks its step from this. */
  generatedAt: string
  /** Totals for every year since the account opened, oldest first; the career chart's bars. */
  career: YearlyTotal[]
  standing: SeasonStanding
  /** The card's place by rating in its own field, in its country when that country has enough of them. */
  fieldRank: SeasonFieldRank
  /**
   * The closest same-position developer by overall score; the season's suggested duel. Picked among players
   * in Türkiye on a Turkish page (`rivalLocal`), among everyone otherwise.
   */
  rival: ListPlayer | null
  rivalLocal: boolean
  /** How alike the rival is by languages, 0 to 1, as on the profile's similar cards; null without data. */
  rivalMatch: number | null
  /** People to follow: further along for bronze and silver, strong in a gold card's clear gap; often none. */
  mentors: SeasonMentors
  /** The card's place among the developers of its main language; null when that says nothing. */
  languageRank: SeasonLanguageRank | null
  /** Public repos the player committed to most over the last year, most first, by short name. */
  repos: string[]
  /** The languages of the code the player wrote over the year, largest first. */
  languages: LanguageShare[]
}
