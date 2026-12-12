import { sampleAvatarWith } from "@/helpers/card/avatar-cells"
import type { AvatarCells } from "@/helpers/card/avatar-cells"

import { loadAvatar } from "@/features/og/server/og-image.server"

/** GitHub sends the avatar square at the size asked for. */
const AVATAR_PX = 160

/** Each cell is read from this many pixels across, then averaged. */
const SUPERSAMPLE = 4

/** RGBA pixels `size`×`size`, averaged over `factor`×`factor` blocks. */
function averageDown(pixels: Uint8Array, size: number, factor: number): Uint8ClampedArray {
  const out = size / factor
  const result = new Uint8ClampedArray(out * out * 4)
  for (let y = 0; y < out; y++) {
    for (let x = 0; x < out; x++) {
      for (let channel = 0; channel < 4; channel++) {
        let sum = 0
        for (let dy = 0; dy < factor; dy++) {
          for (let dx = 0; dx < factor; dx++) {
            sum += pixels[((y * factor + dy) * size + x * factor + dx) * 4 + channel] ?? 0
          }
        }
        result[(y * out + x) * 4 + channel] = sum / (factor * factor)
      }
    }
  }
  return result
}

/**
 * The profile photo as `size`×`size` cells on the server, the same way the browser reads it for the pixel and LEGO
 * cards: resvg draws the requested part of the photo at the cell count and hands back its pixels. `null` when the
 * photo can't be fetched or read; the card is then drawn without it.
 */
export async function loadAvatarCells(
  avatarUrl: string,
  size: number
): Promise<AvatarCells | null> {
  const href = await loadAvatar(avatarUrl, AVATAR_PX)
  if (!href) return null
  // Loaded here only: the other badges never pay for the renderer's start-up.
  const { Resvg } = await import("@resvg/resvg-js")
  try {
    return sampleAvatarWith(
      (rect, cells) => {
        // Drawn at four times the size and averaged down, like the browser's high-quality canvas scaling.
        const big = cells * SUPERSAMPLE
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${big}" height="${big}" viewBox="${rect.x} ${rect.y} ${rect.w} ${rect.h}" preserveAspectRatio="none"><image href="${href}" width="${AVATAR_PX}" height="${AVATAR_PX}" preserveAspectRatio="none"/></svg>`
        const pixels = new Resvg(svg, { font: { loadSystemFonts: false } }).render().pixels
        return averageDown(pixels, big, SUPERSAMPLE)
      },
      AVATAR_PX,
      AVATAR_PX,
      size
    )
  } catch (error) {
    console.error(
      "[badge] avatar could not be read",
      error instanceof Error ? error.message : error
    )
    return null
  }
}
