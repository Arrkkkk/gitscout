import type { Rarity, StatKey } from "@/types/player.types"

/** Colors of the pixel card: a night sky, dark dialog boxes and a few bright game colors. */
export const PIXEL_COLORS = {
  sky: "#1d1b4b",
  window: "#2e2b6b",
  ink: "#14132e",
  white: "#f2f2f2",
  grey: "#a8a8c0",
  yellow: "#ffd23f",
  barEmpty: "#34324f"
} as const

/** Colors a portrait may use; each card keeps only the six it uses most. */
export const PIXEL_PALETTE = [
  PIXEL_COLORS.ink,
  "#34324f",
  "#6b6488",
  PIXEL_COLORS.grey,
  PIXEL_COLORS.white,
  "#ffe0bd",
  "#e0956a",
  "#8b5e3c",
  "#5a3a2a",
  "#d9534f",
  "#5b8def",
  "#8a8a2e"
] as const

export const PIXEL_STAT_COLORS = {
  act: "#d9534f",
  imp: "#5b8def",
  com: PIXEL_COLORS.yellow,
  rep: "#6cc46c",
  con: "#d9534f",
  exp: "#5b8def"
} as const satisfies Record<StatKey, string>

/** Frame, tag and sky by rarity: the card says how rare it is before anything is read. */
export const PIXEL_RARITY = {
  icon: { frame: PIXEL_COLORS.white, tag: "#9b6bff", sky: "#170f2e" },
  gold: { frame: PIXEL_COLORS.yellow, tag: "#d9534f", sky: PIXEL_COLORS.sky },
  silver: { frame: "#c3cad4", tag: "#5b8def", sky: "#1b2236" },
  bronze: { frame: "#e0955a", tag: "#8b5e3c", sky: "#231a2e" }
} as const satisfies Record<Rarity, { frame: string; tag: string; sky: string }>

/** Cells across the portrait, and each cell's size in px. */
export const PIXEL_GRID = 20
export const PIXEL_CELL = 8

/**
 * The evening scene behind the card. Each band mixes `glow` into the rarity's sky by its share, warming toward
 * the horizon.
 */
export const PIXEL_DUSK = {
  glow: "#e0788f",
  hillFar: "#4b4a9c",
  hillNear: "#100f26",
  cloud: "#e8d9f0",
  star: "#fff3c4",
  bands: [8, 18, 30, 46, 66]
} as const
