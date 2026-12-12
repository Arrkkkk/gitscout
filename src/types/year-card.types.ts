import type { ListPlayer } from "@/types/player.types"

/** A card kept as it stood when its year ended; never updated or rescored. */
export type YearCard = {
  year: number
  /** Leaderboard place at the cutoff. */
  rank: number
  /** When the card was kept (ISO). */
  capturedAt: string
  card: ListPlayer
}
