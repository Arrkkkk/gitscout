import type { ListPlayer, Position, Rarity, StatKey } from "@/types/player.types"
import type { CountryCode } from "@/constants/player-country.constants"

import { playerCountry } from "@/helpers/player-country"

/** A single player in `/api/top.json`: a plain, stable format for the README table and external tools. */
export type TopPlayer = {
  rank: number
  login: string
  name: string
  avatarUrl: string
  ovr: number
  rarity: Rarity
  position: Position
  country: CountryCode | null
  stats: Record<StatKey, number>
}

/** Converts a player in the ranked list to the public format; `index` starts at zero. */
export function toTopPlayer(player: ListPlayer, index: number): TopPlayer {
  const { stats } = player
  return {
    rank: index + 1,
    login: player.login,
    name: player.name,
    avatarUrl: player.avatarUrl,
    ovr: player.ovr,
    rarity: player.rarity,
    position: player.position,
    country: playerCountry(player) ?? null,
    stats: {
      act: stats.act.value,
      imp: stats.imp.value,
      com: stats.com.value,
      rep: stats.rep.value,
      con: stats.con.value,
      exp: stats.exp.value
    }
  }
}
