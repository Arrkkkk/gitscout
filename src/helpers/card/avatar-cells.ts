/**
 * Turns a profile photo into a few big flat cells for the pixel and LEGO cards. The browser reads the photo through a
 * canvas; the server's README badges pass their own reader, so both draw the same portrait.
 */

export type Rgb = [number, number, number]

/** One entry per cell, row by row; `null` where the cell is background. */
export type AvatarCells = { size: number; colors: (Rgb | null)[] }

export type Rect = { x: number; y: number; w: number; h: number }

/** Reads `rect` of the photo scaled to `size`×`size` RGBA pixels; `null` when it can't. */
export type PixelReader = (rect: Rect, size: number) => Uint8ClampedArray | null

function readPixels(image: HTMLImageElement, size: number, rect: Rect): Uint8ClampedArray | null {
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (!context) return null
  context.imageSmoothingQuality = "high"
  context.drawImage(image, rect.x, rect.y, rect.w, rect.h, 0, 0, size, size)
  return context.getImageData(0, 0, size, size).data
}

/** Flood fill from the top and side edges through similar neighbours: the flat background. */
function backgroundMask(data: Uint8ClampedArray, size: number): Uint8Array {
  const count = size * size
  const at = (index: number, channel: number) => data[index * 4 + channel] ?? 0
  const distance = (a: number, c: number) =>
    Math.hypot(at(a, 0) - at(c, 0), at(a, 1) - at(c, 1), at(a, 2) - at(c, 2))
  const mask = new Uint8Array(count)
  const seed = new Int32Array(count)
  const queue: number[] = []
  for (let i = 0; i < size; i++) queue.push(i, i * size, i * size + size - 1)
  for (const start of queue) {
    mask[start] = 1
    seed[start] = start
  }
  // The array iterator also visits cells pushed while it runs, so this walks the whole fill.
  for (const current of queue) {
    const x = current % size
    const around = [
      x > 0 ? current - 1 : -1,
      x < size - 1 ? current + 1 : -1,
      current - size,
      current + size
    ]
    for (const next of around) {
      if (next < 0 || next >= count || mask[next]) continue
      const origin = seed[current] ?? current
      if (distance(current, next) < 40 && distance(origin, next) < 110) {
        mask[next] = 1
        seed[next] = origin
        queue.push(next)
      }
    }
  }
  let share = 0
  for (const bit of mask) share += bit
  share /= count
  // Logos and busy photos: keep everything.
  if (share < 0.15 || share > 0.6) mask.fill(0)
  return mask
}

/** The wide frame the background mask is worked out on. */ const BASE = 64

/**
 * Head and shoulders: with only a dozen cells a full-body photo leaves the face one cell wide, so the crop
 * follows the top of the subject. The background mask is worked out once on the wide frame, where it is
 * reliable, and looked up for each cell of the crop.
 */
export function sampleAvatar(image: HTMLImageElement, size: number): AvatarCells | null {
  return sampleAvatarWith(
    (rect, cells) => readPixels(image, cells, rect),
    image.naturalWidth,
    image.naturalHeight,
    size
  )
}

/** `sampleAvatar` for any pixel source: the photo is `w`×`h`, read through `read`. */
export function sampleAvatarWith(
  read: PixelReader,
  w: number,
  h: number,
  size: number
): AvatarCells | null {
  // Centre 80%, nudged up so the head gets the room.
  const base = { x: w * 0.1, y: h * 0.04, w: w * 0.8, h: h * 0.8 }
  const baseData = read(base, BASE)
  if (!baseData) return null
  const mask = backgroundMask(baseData, BASE)
  const hasMask = mask.some((bit) => bit === 1)

  let x0 = 0
  let y0 = 0
  let side = BASE
  if (hasMask) {
    let top = 0
    for (let y = 0; y < BASE; y++) {
      let subject = 0
      for (let x = 0; x < BASE; x++) subject += mask[y * BASE + x] ? 0 : 1
      if (subject > 2) {
        top = y
        break
      }
    }
    side = Math.max(24, Math.round((BASE - top) * 0.62))
    let sumX = 0
    let n = 0
    for (let y = top; y < Math.min(BASE, top + side * 0.4); y++) {
      for (let x = 0; x < BASE; x++) {
        if (!mask[y * BASE + x]) {
          sumX += x
          n++
        }
      }
    }
    const centreX = n ? sumX / n : BASE / 2
    x0 = Math.min(BASE - side, Math.max(0, centreX - side / 2))
    y0 = Math.min(BASE - side, Math.max(0, top - side * 0.08))
  }
  const unit = base.w / BASE
  const data = read(
    { x: base.x + x0 * unit, y: base.y + y0 * unit, w: side * unit, h: side * unit },
    size
  )
  if (!data) return null

  const boost = (value: number) => Math.min(255, Math.max(0, (value - 128) * 1.2 + 128))
  const colors: (Rgb | null)[] = []
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let masked = 0
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const bx = Math.floor(x0 + ((x + (i + 0.5) / 3) * side) / size)
          const by = Math.floor(y0 + ((y + (j + 0.5) / 3) * side) / size)
          masked += mask[by * BASE + bx] ?? 0
        }
      }
      const index = (y * size + x) * 4
      colors.push(
        masked >= 5
          ? null
          : [boost(data[index] ?? 0), boost(data[index + 1] ?? 0), boost(data[index + 2] ?? 0)]
      )
    }
  }
  return { size, colors }
}

function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function nearest(color: Rgb, palette: readonly string[]): string {
  let best = palette[0] ?? "#000000"
  let bestDistance = Number.POSITIVE_INFINITY
  for (const candidate of palette) {
    const [r, g, b] = hexToRgb(candidate)
    // Weighted: the eye is most sensitive to green.
    const distance = 2 * (color[0] - r) ** 2 + 4 * (color[1] - g) ** 2 + 3 * (color[2] - b) ** 2
    if (distance < bestDistance) {
      bestDistance = distance
      best = candidate
    }
  }
  return best
}

/**
 * Nearest palette colour, then only the portrait's `maxColors` most used swatches, then a 3×3 majority pass
 * that clears lone cells: big flat blocks instead of a speckled photo.
 */
export function flatten(
  cells: AvatarCells | null,
  palette: readonly string[],
  maxColors: number
): (string | null)[] {
  if (!cells) return []
  const { size } = cells
  const first = cells.colors.map((color) => (color ? nearest(color, palette) : null))
  const counts = new Map<string, number>()
  for (const color of first) if (color) counts.set(color, (counts.get(color) ?? 0) + 1)
  const kept = [...counts.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, maxColors)
    .map(([color]) => color)
  const reduced = cells.colors.map((color) => (color ? nearest(color, kept) : null))
  return reduced.map((color, index) => {
    if (!color) return null
    const x = index % size
    const y = Math.floor(index / size)
    const around = new Map<string, number>()
    let same = 0
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue
        const nx = x + dx
        const ny = y + dy
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue
        const neighbour = reduced[ny * size + nx]
        if (!neighbour) continue
        if (neighbour === color) same++
        around.set(neighbour, (around.get(neighbour) ?? 0) + 1)
      }
    }
    if (same > 0) return color
    // A lone cell with nothing like it around: take the colour that surrounds it, or drop it if it floats.
    const best = [...around.entries()].sort((left, right) => right[1] - left[1])[0]
    return best ? best[0] : null
  })
}
