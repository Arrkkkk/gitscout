import type { Rarity } from "@/types/player.types"

/** The background's tint, taken from the card's rarity so every image matches its card. */
export const SEASON_SHARE_TIER: Record<Rarity, string> = {
  gold: "#e9bf55",
  silver: "#c9d1da",
  bronze: "#d08a55",
  icon: "#d9c27a"
}

/** The one accent colour: the headline's emphasis, the badge and the link. */
export const SEASON_SHARE_ACCENT = "#4ade80"
