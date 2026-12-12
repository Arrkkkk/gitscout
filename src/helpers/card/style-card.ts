import type { AvatarCells } from "@/helpers/card/avatar-cells"
import { flatten } from "@/helpers/card/avatar-cells"

/**
 * Shared by the pixel and LEGO cards and their README badges, so the page and the badge draw the same card.
 */

/** A stable number from a login: each player's scene is the same on every visit. */
export function loginSeed(text: string): number {
  let value = 2166136261
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return value >>> 0
}

/** Names keep their own case rules: Turkish ones uppercase i to İ, every other name the English way. */
export const nameLocale = (name: string) => (/[çğıöşüÇĞİÖŞÜ]/.test(name) ? "tr" : "en")

/** Room for the name inside the pixel card's dialog, in px. */
const NAME_ROOM = 236

/** The largest block size the name fits at; a name too long even at the smallest is cut short. */
export function fitPixelName(name: string): { text: string; scale: number } {
  const chars = Array.from(name)
  for (const scale of [4, 3, 2]) {
    if ((chars.length * 4 - 1) * scale <= NAME_ROOM) return { text: name, scale }
  }
  const max = Math.floor((NAME_ROOM / 2 + 1) / 4)
  return { text: `${chars.slice(0, max - 1).join("")}.`, scale: 2 }
}

/**
 * The pixel card's portrait: the photo in a few flat colours, with a light rim around the figure so dark clothes
 * stop melting into the sky and it reads as a sprite. `null` cells show the window behind.
 */
export function pixelPortrait(
  cells: AvatarCells | null,
  palette: readonly string[],
  rim: string
): (string | null)[] {
  const flat = flatten(cells, palette, 6)
  const size = cells?.size ?? 0
  const masked = flat.some((color) => color === null)
  return flat.map((color, index) => {
    if (color || !masked) return color
    const x = index % size
    const around = [
      x > 0 ? flat[index - 1] : null,
      x < size - 1 ? flat[index + 1] : null,
      flat[index - size],
      flat[index + size]
    ]
    return around.some(Boolean) ? rim : null
  })
}

export type PortraitCell = { x: number; y: number; color: string }

/**
 * The LEGO card's round portrait: the photo's cells inside the circle (its background turned to sky), a ring in
 * the frame's colour around it, nothing outside.
 */
export function legoPortrait(
  cells: AvatarCells | null,
  options: { grid: number; palette: readonly string[]; colors: number; ring: string; sky: string }
): PortraitCell[] {
  const { grid, ring, sky } = options
  const colors = flatten(cells, options.palette, options.colors)
  const center = (grid - 1) / 2
  const outer = grid / 2
  const result: PortraitCell[] = []
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const distance = Math.hypot(x - center, y - center)
      if (distance >= outer) continue
      const color = distance >= outer - 1.6 ? ring : (colors[y * grid + x] ?? sky)
      result.push({ x, y, color })
    }
  }
  return result
}
