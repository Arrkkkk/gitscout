import type { Rarity } from "@/types/player.types"

/** Shared brick colors of the LEGO card. */
export const LEGO_COLORS = {
  /** The sky behind the portrait, where the photo's background was. */
  sky: "#4aa8e8",
  /** Print on the tiles. */
  ink: "#1b1b1b",
  /** The big rating, built from black bricks. */
  number: "#161616"
} as const

/**
 * Each rarity is built in its own brick color: the frame and badge in the full color, the baseplate in a pale
 * version of it, the tiles a touch lighter than the plate.
 */
export const LEGO_RARITY: Record<Rarity, { frame: string; plate: string; tile: string }> = {
  bronze: { frame: "#c9782f", plate: "#f1d9bf", tile: "#f6e4cf" },
  silver: { frame: "#a3acb8", plate: "#e3e7ec", tile: "#eef1f4" },
  gold: { frame: "#f5c518", plate: "#f8e9b0", tile: "#fbf1c9" },
  icon: { frame: "#8a5cf0", plate: "#e6dcfb", tile: "#f0eafd" }
}

/** Colors a portrait may be built from; each card keeps only the ones it uses most. */
export const LEGO_PALETTE = [
  "#f4f4f4",
  "#c8302b",
  "#2152b5",
  "#f2d34a",
  "#4f9a4a",
  "#161616",
  "#454a52",
  "#8a9099",
  "#7a4a2a",
  "#b5835a",
  "#e3c99a",
  "#f0c08a",
  "#1f2f5a",
  "#4aa8e8"
] as const

/** Colors kept for one portrait. */
export const LEGO_PORTRAIT_COLORS = 9

/** One stud's square on the frame and the baseplate, in px. */
export const STUD = 16

/** Cells across the portrait, and each cell's size in px. */
export const LEGO_GRID = 24
export const MOSAIC_CELL = 8
