import { PIXEL_DUSK } from "@/constants/pixel-card.constants"

import { mixHex } from "@/helpers/card/color-mix"

/** The scene is drawn on a coarse grid; each unit is this many px on the card. */
export const SCENE_UNIT = 4
export const SCENE_W = 76
export const SCENE_H = 116
/** Where the far hills meet the sky, in units from the top. */
const HORIZON = 54

/** A small deterministic random stream, so a player's scene is the same on every visit. */
function random(seed: number) {
  let state = seed || 1
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) >>> 0
    state = Math.imul(state ^ (state >>> 13), 3266489917) >>> 0
    state ^= state >>> 16
    return (state >>> 0) / 4294967296
  }
}

/** A hill line in steps of two units, rising to a peak at each centre. */
function ridge(next: () => number, base: number, height: number, centres: number[]): number[] {
  const tops: number[] = []
  for (let x = 0; x < SCENE_W; x += 2) {
    const lift = Math.max(
      ...centres.map((centre) => height - Math.abs(x - centre) * (0.7 + next() * 0.25))
    )
    tops.push(Math.round(base - Math.max(0, lift)))
  }
  return tops
}

/** A cloud as rows of blocks: a wide base and a narrower, offset top. */
function cloud(x: number, y: number, width: number): { x: number; y: number; w: number }[] {
  return [
    { x: x + 2, y, w: Math.max(2, width - 6) },
    { x, y: y + 1, w: width },
    { x: x + 1, y: y + 2, w: width - 2 }
  ]
}

export type SceneRect = { x: number; y: number; w: number; h: number; fill: string }

/**
 * An evening landscape in big pixels for the pixel card: banded dusk sky, a few clouds and two ranges of hills,
 * different for each player. Rects in scene units, back to front, shared by the card and its README badge.
 */
export function pixelScenery(sky: string, seed: number): SceneRect[] {
  const next = random(seed)
  // Peaks sit at the sides, where the portrait and the boxes leave the scene in view.
  const far = ridge(next, HORIZON, 24, [5 + next() * 6, 71 - next() * 6])
  const near = ridge(next, HORIZON + 10, 14, [next() * 8, 76 - next() * 8, 38])
  const clouds = [
    ...cloud(2 + Math.floor(next() * 4), 26 + Math.floor(next() * 6), 10),
    ...cloud(60 + Math.floor(next() * 4), 20 + Math.floor(next() * 8), 12),
    ...cloud(3 + Math.floor(next() * 6), 38 + Math.floor(next() * 4), 8),
    ...cloud(63 + Math.floor(next() * 4), 34 + Math.floor(next() * 4), 9)
  ]
  const stars = Array.from({ length: 12 }, () => ({
    x: next() < 0.5 ? 1 + Math.floor(next() * 13) : 62 + Math.floor(next() * 13),
    y: 18 + Math.floor(next() * 26),
    big: next() < 0.25
  }))
  const bandHeight = Math.ceil(HORIZON / PIXEL_DUSK.bands.length)
  const star = PIXEL_DUSK.star
  return [
    { x: 0, y: 0, w: SCENE_W, h: SCENE_H, fill: sky },
    // The sky warms toward the horizon in flat bands, the way old games drew dusk.
    ...PIXEL_DUSK.bands.map((share, index) => ({
      x: 0,
      y: index * bandHeight + 8,
      w: SCENE_W,
      h: SCENE_H,
      fill: mixHex(PIXEL_DUSK.glow, share, sky)
    })),
    ...stars.flatMap((item) =>
      item.big
        ? [
            { x: item.x, y: item.y - 1, w: 0.5, h: 2, fill: star },
            { x: item.x - 0.75, y: item.y - 0.25, w: 2, h: 0.5, fill: star }
          ]
        : [{ x: item.x, y: item.y, w: 0.5, h: 0.5, fill: star }]
    ),
    ...clouds.map((block) => ({ ...block, h: 1, fill: mixHex(PIXEL_DUSK.cloud, 85, sky) })),
    ...far.map((top, index) => ({
      x: index * 2,
      y: top,
      w: 2,
      h: SCENE_H - top,
      fill: mixHex(PIXEL_DUSK.hillFar, 55, sky)
    })),
    ...near.map((top, index) => ({
      x: index * 2,
      y: top,
      w: 2,
      h: SCENE_H - top,
      fill: mixHex(PIXEL_DUSK.hillNear, 80, sky)
    }))
  ]
}
