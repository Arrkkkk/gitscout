import type { ListPlayer } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { playerCountry } from "@/helpers/player-country"
import { cleanMix, languageFit, shapeMatch } from "@/helpers/season/season-mentors"
import type { LanguageMix } from "@/helpers/season/season-mentors"

/** One similar developer on a profile, and how alike they are. */
export type SimilarMatch = {
  player: ListPlayer
  /** Languages both write, the most shared first; at most three. */
  shared: string[]
  /** How alike, 0 to 1; null when the profile has no language data to compare. */
  match: number | null
}

const SIMILAR_LIMIT = 4
const MAX_CHIPS = 3
/** Candidates are at most this many points from the player's rating; closeness fades to nothing here. */
const MAX_APART = 8
/**
 * The match is the language overlap (Σ min of the two cleaned mixes, so a language only one of them writes
 * counts against it), scaled by how close the rating and the stat shape are. Without shared languages there
 * is no match, however close the card.
 */
const LANGUAGE_BASE = 0.7
const CLOSENESS_WEIGHT = 0.15
const SHAPE_WEIGHT = 0.15
/** Under this a local developer gives way to a better match from anywhere. */
const LOCAL_FLOOR = 0.6

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

/** Everyone in the position near `player`'s rating, the best match first. */
function rankMatches(
  player: ListPlayer,
  players: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>
): SimilarMatch[] {
  const self = player.login.toLowerCase()
  const nearest = players
    .map((candidate, index) => ({
      candidate,
      index,
      apart: Math.abs(candidate.ovrExact - player.ovrExact)
    }))
    .filter(
      ({ candidate }) =>
        candidate.position === player.position && candidate.login.toLowerCase() !== self
    )
    .sort((a, b) => a.apart - b.apart || a.index - b.index)

  const mine = cleanMix(mixes[player.login] ?? [], player.position)
  if (mine.size === 0) {
    return nearest.map(({ candidate }) => ({ player: candidate, shared: [], match: null }))
  }

  // Someone always answers: with nobody that close, the nearest few are matched instead.
  const near = nearest.filter(({ apart }) => apart <= MAX_APART)
  return (
    (near.length > 0 ? near : nearest.slice(0, SIMILAR_LIMIT))
      .map(({ candidate, apart }) => {
        const theirs = cleanMix(mixes[candidate.login] ?? [], candidate.position)
        const fit = theirs.size > 0 ? languageFit(mine, theirs) : null
        const scale =
          LANGUAGE_BASE +
          CLOSENESS_WEIGHT * (1 - clamp01(apart / MAX_APART)) +
          SHAPE_WEIGHT * shapeMatch(player, candidate)
        const score = (fit?.overlap ?? 0) * scale
        return { candidate, score, shared: fit?.shared.slice(0, MAX_CHIPS) ?? [] }
      })
      // Stable, so equal matches stay closest in rating first.
      .sort((a, b) => b.score - a.score)
      .map(({ candidate, score, shared }) => ({
        player: candidate,
        shared,
        match: Math.round(clamp01(score) * 100) / 100
      }))
  )
}

/**
 * Same-position developers within a few points of `player`'s rating who write the same languages in the same
 * proportions, the best match first. Without language data for `player` they are simply the closest in rating,
 * with no match.
 */
export function similarMatches(
  player: ListPlayer,
  players: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>,
  limit: number = SIMILAR_LIMIT
): SimilarMatch[] {
  return rankMatches(player, players, mixes).slice(0, limit)
}

/**
 * Like {@link similarMatches}, but developers from `country` first while they match well (60% or more); the
 * rest are the best matches from anywhere.
 */
export function similarMatchesFrom(
  player: ListPlayer,
  players: readonly ListPlayer[],
  mixes: Readonly<Record<string, LanguageMix>>,
  country: CountryCode,
  limit: number = SIMILAR_LIMIT
): SimilarMatch[] {
  const ranked = rankMatches(player, players, mixes)
  const local = ranked
    .filter(
      ({ player: other, match }) =>
        playerCountry(other) === country && (match === null || match >= LOCAL_FLOOR)
    )
    .slice(0, limit)
  const picked = new Set(local.map(({ player: other }) => other.login.toLowerCase()))
  const rest = ranked.filter(({ player: other }) => !picked.has(other.login.toLowerCase()))
  return [...local, ...rest].slice(0, limit)
}
