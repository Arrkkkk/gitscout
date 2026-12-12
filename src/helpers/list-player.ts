import type { ListPlayer, ScoredPlayer, StatKey } from "@/types/player.types"

/**
 * Reduces the full card to the light format that list screens carry. The database produces this format directly
 * in SQL; this function is used only for records that are being rescored at that moment.
 */
export function toListPlayer(player: ScoredPlayer): ListPlayer {
  const {
    positionBreakdown: _breakdown,
    topRepos: _repos,
    archetype: _archetype,
    stats,
    ...rest
  } = player
  const listStats = Object.fromEntries(
    Object.entries(stats).map(([key, stat]) => [key, { key: stat.key, value: stat.value }])
  ) as Record<StatKey, ListPlayer["stats"][StatKey]>
  return { ...rest, stats: listStats }
}

/**
 * The list with one player's entry taken from their live card. The shared list can be minutes behind an
 * owner's edit, and a page drawn from it stays in the CDN until the card changes again. Read-time fields
 * (languages) stay from the list. `entry` is undefined when the player isn't listed.
 */
export function withLiveEntry(
  players: ListPlayer[],
  player: ScoredPlayer
): { players: ListPlayer[]; entry: ListPlayer | undefined } {
  const key = player.login.toLowerCase()
  const index = players.findIndex((listed) => listed.login.toLowerCase() === key)
  const listed = players[index]
  if (!listed) return { players, entry: undefined }
  const entry = { ...listed, ...toListPlayer(player) }
  return { players: players.map((other, at) => (at === index ? entry : other)), entry }
}
