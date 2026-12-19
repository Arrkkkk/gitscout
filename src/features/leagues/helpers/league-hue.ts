import { FRIEND_LEAGUE_HUES } from "@/constants/league.constants"

/**
 * The hue of a friend league's mark, from its stable ranking key: the same league gets the same colour every
 * month, and no colour has to be stored.
 */
export function leagueHue(key: string): number {
  // FNV-1a: a plain multiply-and-add hash put the first live leagues all on one hue.
  let hash = 2166136261
  for (const char of key) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619) >>> 0
  }
  return FRIEND_LEAGUE_HUES[hash % FRIEND_LEAGUE_HUES.length] ?? 0
}
